import sys
import json
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parents[1]))
from prepare_character_tracking import interpolate_poses, freeze_body, validate_annotations, select_tracking_rows


class TrackingExportTests(unittest.TestCase):
    def test_reviewed_loop_preserves_the_continuous_head_turn_through_the_blink(self):
        data = json.loads((Path(__file__).parents[1] / 'character/tracking-poses.json').read_text())
        rows = interpolate_poses(data['anchors'], data['source']['frameCount'])
        selected = select_tracking_rows(rows, data)
        self.assertEqual([row['sourceFrame'] for row in selected], [0, *range(20, 192)])

    def test_export_retains_all_reviewed_loop_frames_without_the_upward_lead_in(self):
        # Sampling must not drop frames or deduplicate two source poses.
        data = {
            'loopStartFrame': 20,
            'canonical': {'center': 0},
            'excludedFrames': [25, 26],
        }
        rows = [{'sourceFrame': i, 'yaw': 0, 'pitch': -1} for i in range(32)]
        selected = select_tracking_rows(rows, data)
        self.assertEqual([row['sourceFrame'] for row in selected],
                         [0, 20, 21, 22, 23, 24, 27, 28, 29, 30, 31])

    def test_pose_labels_interpolate_actual_reviewed_anchors(self):
        anchors = [
            {'sourceFrame': 0, 'yaw': 0, 'pitch': 0},
            {'sourceFrame': 4, 'yaw': 1, 'pitch': -0.5},
            {'sourceFrame': 8, 'yaw': -1, 'pitch': 1},
        ]
        poses = interpolate_poses(anchors, 9)
        self.assertEqual((poses[2]['yaw'], poses[2]['pitch']), (0.5, -0.25))
        self.assertEqual((poses[6]['yaw'], poses[6]['pitch']), (0.0, 0.25))
        self.assertEqual([pose['sourceFrame'] for pose in poses], list(range(9)))

    def test_body_pixels_outside_head_region_are_unchanged(self):
        reference = np.full((10, 10, 3), 20, dtype=np.uint8)
        moving = np.full((10, 10, 3), 180, dtype=np.uint8)
        mask = np.zeros((10, 10), dtype=np.float32)
        mask[:5, 2:8] = 1
        mask[4, 2:8] = 0.5
        result = freeze_body(moving, reference, mask)
        self.assertTrue(np.array_equal(result[mask == 0], reference[mask == 0]))
        self.assertTrue(np.all(result[mask == 1] == 180))
        self.assertTrue(np.all(result[4, 2:8] == 100))

    def test_feathered_transparent_boundary_preserves_foreground_color(self):
        reference = np.zeros((1, 1, 4), dtype=np.uint8)
        moving = np.array([[[200, 100, 50, 255]]], dtype=np.uint8)
        result = freeze_body(moving, reference, np.full((1, 1), 0.5, dtype=np.float32))
        self.assertEqual(result.tolist(), [[[200, 100, 50, 128]]])

    def test_invalid_pose_sequence_is_rejected(self):
        valid = {
            'source': {'sha256': 'a' * 64, 'width': 1920, 'height': 1080, 'fps': 24, 'frameCount': 9},
            'faceCenter': {'x': 0.5, 'y': 0.4},
            'headRegion': [[0.3, 0], [0.7, 0], [0.7, 0.7], [0.3, 0.7]],
            'anchors': [{'sourceFrame': 0, 'yaw': 0, 'pitch': 0}, {'sourceFrame': 8, 'yaw': 1, 'pitch': 0}],
            'loopStartFrame': 2,
        }
        validate_annotations(valid)
        for anchors in [
            [valid['anchors'][0], valid['anchors'][0], valid['anchors'][1]],
            [valid['anchors'][1], valid['anchors'][0]],
            [{'sourceFrame': 0, 'yaw': 2, 'pitch': 0}, valid['anchors'][1]],
            [valid['anchors'][0], {'sourceFrame': 9, 'yaw': 0, 'pitch': 0}],
        ]:
            with self.subTest(anchors=anchors), self.assertRaises(ValueError):
                validate_annotations({**valid, 'anchors': anchors})
        for loop_start in [0, -1, 8, 9, 2.5]:
            with self.subTest(loop_start=loop_start), self.assertRaises(ValueError):
                validate_annotations({**valid, 'loopStartFrame': loop_start})


if __name__ == '__main__':
    unittest.main()
