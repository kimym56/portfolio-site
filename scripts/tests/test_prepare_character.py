"""Extraction contracts: reject unsafe annotations and preserve decoded pixels."""
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import cv2
import numpy as np

spec = importlib.util.spec_from_file_location('prepare', Path(__file__).parents[1] / 'prepare_character.py')
prepare = importlib.util.module_from_spec(spec)
spec.loader.exec_module(prepare)
NAMES = ['up', 'upper-right', 'right', 'lower-right', 'down', 'lower-left', 'left', 'upper-left', 'center']


def annotations():
    return {'source': {'sha256': 'abc', 'decodedFrameCount': 12, 'width': 32, 'height': 24},
            'anchors': [{'sourceFrame': i, 'yaw': 0, 'pitch': 0, 'name': name} for i, name in enumerate(NAMES)],
            'excludedRanges': []}


class ValidationTests(unittest.TestCase):
    def validate(self, data):
        return prepare.validate_poses(data, 'abc', 12)

    def test_invalid_indices(self):
        for index in [-1, 12, 1.5, True, '3']:
            with self.subTest(index=index):
                data = annotations(); data['anchors'][0]['sourceFrame'] = index
                with self.assertRaises(ValueError): self.validate(data)

    def test_missing_canonical(self):
        data = annotations(); del data['anchors'][0]['name']
        with self.assertRaises(ValueError): self.validate(data)

    def test_invalid_coordinates(self):
        for value in [float('nan'), float('inf'), -1.01, 1.01, True, '0']:
            for key in ['yaw', 'pitch']:
                with self.subTest(value=value, key=key):
                    data = annotations(); data['anchors'][0][key] = value
                    with self.assertRaises(ValueError): self.validate(data)

    def test_source_hash(self):
        data = annotations(); data['source']['sha256'] = 'different'
        with self.assertRaises(ValueError): self.validate(data)

    def test_duplicate_ids(self):
        data = annotations(); data['anchors'][1]['sourceFrame'] = 0
        with self.assertRaises(ValueError): self.validate(data)

    def test_excluded_canonical_and_invalid_ranges(self):
        for bounds in [(0, 0), (-1, 2), (4, 3), (10, 12)]:
            data = annotations(); data['excludedRanges'] = [{'start': bounds[0], 'end': bounds[1]}]
            with self.assertRaises(ValueError): self.validate(data)


class ExtractionTests(unittest.TestCase):
    def test_exact_pixels_inventory_exclusions_and_immutable_output(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory); source = root / 'source.avi'
            writer = cv2.VideoWriter(str(source), cv2.VideoWriter_fourcc(*'FFV1'), 12, (32, 24))
            self.assertTrue(writer.isOpened())
            for i in range(12): writer.write(np.full((24, 32, 3), i * 17, dtype=np.uint8))
            writer.release()
            data = annotations(); data['source']['sha256'] = hashlib.sha256(source.read_bytes()).hexdigest()
            data['anchors'].append({'sourceFrame': 11, 'yaw': 1, 'pitch': 1})
            data['excludedRanges'] = [{'start': 10, 'end': 10}]
            poses = root / 'poses.json'; poses.write_text(json.dumps(data))
            output = root / 'raw'
            result = prepare.extract(source, poses, output)
            self.assertEqual([row['sourceFrame'] for row in result['frames']], list(range(10)) + [11])
            self.assertTrue((output / 'coverage-scatter.png').is_file())
            self.assertTrue((output / 'coverage-heatmap.png').is_file())
            capture = cv2.VideoCapture(str(source))
            for i in range(12):
                ok, decoded = capture.read(); self.assertTrue(ok)
                if i != 10:
                    saved = cv2.imread(str(output / f'frame-{i:04d}.png'))
                    self.assertTrue(np.array_equal(decoded, saved))
            capture.release()
            self.assertEqual(result['frames'][-1]['nominalTimestampSeconds'], 11 / 12)
            self.assertEqual(result['frames'][9]['yaw'], 1 / 3)
            self.assertEqual((output / 'frame-0000.png').stat().st_mode & 0o222, 0)
            before = (output / 'inventory.json').read_bytes()
            with self.assertRaises(ValueError): prepare.extract(source, poses, output)
            self.assertEqual(before, (output / 'inventory.json').read_bytes())
            with patch.object(prepare.cv2, 'imwrite', return_value=False):
                with self.assertRaises(OSError): prepare.extract(source, poses, root / 'write-failure')
