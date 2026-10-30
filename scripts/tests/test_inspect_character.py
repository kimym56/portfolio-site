import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import cv2
import numpy as np

spec = importlib.util.spec_from_file_location('prepare_character', Path(__file__).parents[1] / 'prepare_character.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class InspectTests(unittest.TestCase):
    def test_missing_source_is_actionable(self):
        with self.assertRaisesRegex(ValueError, 'Video does not exist'):
            module.inspect(Path('/missing-character-source.mp4'), Path('/unused'))

    def test_releases_unreadable_capture(self):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / 'bad.mp4'
            source.write_bytes(b'not video')
            with patch.object(module.cv2, 'VideoCapture') as constructor:
                constructor.return_value.isOpened.return_value = False
                with self.assertRaisesRegex(ValueError, 'Cannot open video'):
                    module.inspect(source, Path(folder) / 'output')
                constructor.return_value.release.assert_called_once()

    def test_releases_invalid_metadata_and_empty_video(self):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / 'bad.mp4'
            source.write_bytes(b'not video')
            for metadata, message in [([0, 108, 24, 0], 'Invalid video'), ([192,108,24,0], 'No frames decoded')]:
                with self.subTest(message=message), patch.object(module.cv2, 'VideoCapture') as constructor:
                    capture = constructor.return_value
                    capture.isOpened.return_value = True
                    capture.get.side_effect = metadata
                    capture.read.return_value = (False, None)
                    with self.assertRaisesRegex(ValueError, message):
                        module.inspect(source, Path(folder) / 'output')
                    capture.release.assert_called_once()

    def test_small_real_video_reports_decoded_count_and_rgb(self):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / 'sample.avi'
            writer = cv2.VideoWriter(str(source), cv2.VideoWriter_fourcc(*'MJPG'), 24, (192,108))
            self.assertTrue(writer.isOpened())
            try:
                for _ in range(3):
                    writer.write(np.full((108,192,3), (10,40,90), dtype=np.uint8))
            finally:
                writer.release()
            report = module.inspect(source, Path(folder) / 'output')
            self.assertEqual(report['decodedFrameCount'], 3)
            self.assertEqual(report['durationSeconds'], 3/24)
            self.assertEqual(len(report['timestamps']), 3)
            self.assertGreater(report['backgroundMedianRGB'][0], report['backgroundMedianRGB'][2])
            self.assertEqual(len(report['sha256']),64)
            self.assertTrue((Path(folder)/'output'/'overview.jpg').exists())


if __name__ == '__main__':
    unittest.main()
