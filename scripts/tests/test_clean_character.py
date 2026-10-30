"""Clean native PNG contracts; only the unavailable external executable is mocked."""
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location('prepare', Path(__file__).parents[1] / 'prepare_character.py')
prepare = importlib.util.module_from_spec(spec)
spec.loader.exec_module(prepare)


class CleanTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name); self.raw = self.root/'raw'; self.raw.mkdir()
        self.out = self.root/'clean'; self.tool = self.root/'tool'; self.tool.write_bytes(b'tool')
        self.pixels = np.full((12,16,3), 240, dtype=np.uint8)
        Image.fromarray(self.pixels).save(self.raw/'frame-0001.png')
        self.original = (self.raw/'frame-0001.png').read_bytes()
        self.inventory = {'sourceSha256':'source', 'retainedFrameCount':1,
                          'faceReference':{'sourcePixels':[3,4]},
                          'frames':[{'sourceFrame':1, 'yaw':.3, 'pitch':-.2, 'file':'frame-0001.png',
                          'width':16,'height':12,'sha256':hashlib.sha256(self.original).hexdigest()}]}
        (self.raw/'inventory.json').write_text(json.dumps(self.inventory))

    def run_clean(self, effect, **kwargs):
        self.assertTrue(callable(getattr(prepare, 'clean', None)), 'clean command is missing')
        with patch('subprocess.run', side_effect=effect):
            return prepare.clean(self.raw, self.out, self.tool, roi=(8,6,16,12), **kwargs)

    def process(self, args, **kwargs):
        pixels = self.pixels.copy(); pixels[8,10] = 239
        Image.fromarray(pixels).save(args[args.index('-o')+1])
        return subprocess.CompletedProcess(args, 0, 'processed', '')

    def test_processed_preserves_metadata_and_pixels_outside_roi(self):
        report = self.run_clean(self.process)
        self.assertEqual(report['frames'][0]['yaw'], .3)
        self.assertEqual(report['faceReference'], self.inventory['faceReference'])
        outcome = report['frames'][0]['cleaning']
        self.assertEqual(outcome['status'], 'processed')
        self.assertEqual(outcome['outsideRoiChangedPixels'], 0)
        self.assertEqual(outcome['inputSha256'], self.inventory['frames'][0]['sha256'])
        self.assertNotEqual(outcome['outputSha256'], outcome['inputSha256'])
        self.assertEqual((self.raw/'frame-0001.png').read_bytes(), self.original)
        self.assertTrue((self.out/outcome['differenceImage']).is_file())
        self.assertFalse(report['cleaning']['promotionReady'])  # human ROI review still required
        self.assertEqual(report['cleaning']['pendingVisualReview'], ['frame-0001.png'])

    def test_video_recipe_repairs_background_after_recorded_tool_skip(self):
        report=self.run_clean(lambda args, **kw: subprocess.CompletedProcess(args,1,'skip',''),
                              recipe='video-snap-ns')
        outcome=report['frames'][0]['cleaning']
        self.assertEqual(outcome['toolStatus'], 'skipped')
        self.assertEqual(outcome['status'], 'repaired-after-skip')
        self.assertTrue(report['cleaning']['complete'])
        self.assertFalse(report['cleaning']['promotionReady'])
        self.assertEqual(outcome['outsideRoiChangedPixels'],0)
        self.assertIsNone(outcome['toolOutputSha256'])

    def test_unmarked_skip_approval_cannot_approve_repaired_video_pixels(self):
        self.pixels[8:11,10:13] = 242
        Image.fromarray(self.pixels).save(self.raw/'frame-0001.png')
        self.original = (self.raw/'frame-0001.png').read_bytes()
        self.inventory['frames'][0]['sha256'] = hashlib.sha256(self.original).hexdigest()
        (self.raw/'inventory.json').write_text(json.dumps(self.inventory))
        skip = lambda args, **kw: subprocess.CompletedProcess(args,1,'skip','')
        report = self.run_clean(skip, recipe='video-snap-ns',
                                reviewed_unmarked={'frame-0001.png'})
        outcome = report['frames'][0]['cleaning']
        self.assertGreater(outcome['changedPixels'], 0)
        self.assertFalse(report['cleaning']['promotionReady'])
        self.assertEqual(outcome['toolStatus'], 'skipped')
        self.assertEqual(outcome['status'], 'repaired-after-skip')
        self.assertEqual(outcome['visualReview'], 'pending')
        self.assertEqual(report['cleaning']['reviewedOutputHashes'], {})
        self.assertEqual(report['cleaning']['pendingVisualReview'], ['frame-0001.png'])
        self.assertEqual((self.raw/'frame-0001.png').read_bytes(), self.original)
        # A review of those exact final pixels can independently authorize them.
        self.out = self.root/'reviewed-clean'
        approved = self.run_clean(skip, recipe='video-snap-ns',
                                 reviewed_unmarked={'frame-0001.png'},
                                 reviewed_clean={'frame-0001.png': outcome['outputSha256']})
        self.assertTrue(approved['cleaning']['promotionReady'])
        self.assertEqual(approved['frames'][0]['cleaning']['visualReview'], 'reviewed-clean')

    def test_video_recipe_preserves_pre_repair_output(self):
        report=self.run_clean(self.process, recipe='video-snap-ns')
        outcome=report['frames'][0]['cleaning']
        self.assertTrue((self.out/'tool-output'/'frame-0001.png').exists())
        self.assertEqual(outcome['toolStatus'],'processed')
        self.assertEqual(outcome['residualRepair']['method'],'opencv-ns')
        self.assertEqual(outcome['outsideRoiChangedPixels'],0)

    def test_reviewed_clean_output_can_pass_promotion_gate(self):
        pixels=self.pixels.copy();pixels[8,10]=239
        Image.fromarray(pixels).save(self.root/'expected.png')
        digest=hashlib.sha256((self.root/'expected.png').read_bytes()).hexdigest()
        report = self.run_clean(self.process, reviewed_clean={'frame-0001.png':digest})
        self.assertTrue(report['cleaning']['promotionReady'])

    def test_clean_review_is_bound_to_final_output_hash(self):
        report=self.run_clean(self.process, reviewed_clean={'frame-0001.png':'wrong'})
        self.assertFalse(report['cleaning']['promotionReady'])
        self.assertEqual(report['frames'][0]['cleaning']['visualReview'],'hash-mismatch')

    def test_tool_input_mutation_blocks_completeness(self):
        def external(args, **kw):
            result=self.process(args, **kw)
            Image.new('RGB',(16,12),'black').save(self.raw/'frame-0001.png')
            return result
        report=self.run_clean(external)
        self.assertEqual(report['frames'][0]['cleaning']['status'], 'failed')
        self.assertFalse(report['cleaning']['complete'])

    def test_skip_is_blocked_without_review_and_not_copied(self):
        report = self.run_clean(lambda args, **kw: subprocess.CompletedProcess(args,1,'skip',''))
        self.assertEqual(report['frames'][0]['cleaning']['status'], 'skipped')
        self.assertFalse((self.out/'frame-0001.png').exists())
        self.assertFalse(report['cleaning']['complete'])
        self.assertFalse(report['cleaning']['promotionReady'])

    def test_reviewed_unmarked_skip_is_lossless(self):
        report = self.run_clean(lambda args, **kw: subprocess.CompletedProcess(args,1,'skip',''),
                                reviewed_unmarked={'frame-0001.png'})
        self.assertEqual(report['frames'][0]['cleaning']['status'], 'reviewed-unmarked')
        self.assertEqual(report['frames'][0]['cleaning']['toolStatus'], 'skipped')
        self.assertEqual((self.out/'frame-0001.png').read_bytes(), self.original)

    def test_failure_is_not_treated_as_unmarked(self):
        report = self.run_clean(lambda args, **kw: subprocess.CompletedProcess(args,2,'','error'),
                               reviewed_unmarked={'frame-0001.png'})
        self.assertEqual(report['frames'][0]['cleaning']['status'], 'failed')
        self.assertFalse((self.out/'frame-0001.png').exists())

    def test_tool_launch_error_is_recorded_without_output(self):
        def external(args, **kw): raise OSError('launch failed')
        report=self.run_clean(external)
        outcome=report['frames'][0]['cleaning']
        self.assertEqual(outcome['status'],'failed')
        self.assertIsNone(outcome['exitCode'])
        self.assertIn('launch failed',outcome['error'])
        self.assertFalse(report['cleaning']['complete'])

    def test_success_without_output_is_failure(self):
        report = self.run_clean(lambda args, **kw: subprocess.CompletedProcess(args,0,'ok',''))
        self.assertEqual(report['frames'][0]['cleaning']['status'], 'failed')
        self.assertIn('output', report['frames'][0]['cleaning']['error'])

    def test_wrong_dimensions_bad_png_and_outside_changes_are_rejected(self):
        for mode in ['dimensions','invalid','outside']:
            with self.subTest(mode=mode):
                self.out = self.root/mode
                def external(args, **kw):
                    dest = Path(args[args.index('-o')+1])
                    if mode == 'invalid': dest.write_bytes(b'bad PNG')
                    elif mode == 'dimensions': Image.new('RGB',(8,6)).save(dest)
                    else:
                        px=self.pixels.copy();px[0,0]=0;Image.fromarray(px).save(dest)
                    return subprocess.CompletedProcess(args,0,'ok','')
                report=self.run_clean(external)
                self.assertEqual(report['frames'][0]['cleaning']['status'], 'failed')
                self.assertFalse(report['cleaning']['complete'])
                self.assertIsNotNone(report['frames'][0]['cleaning']['outputSha256'])
                if mode == 'dimensions':
                    self.assertEqual(report['frames'][0]['cleaning']['outputDimensions'],[8,6])

    def test_rejects_existing_output_and_tampered_input(self):
        self.out.mkdir(); (self.out/'stale.png').write_bytes(b'stale')
        with self.assertRaises(ValueError): self.run_clean(self.process)
        self.out=self.root/'new'
        (self.raw/'frame-0001.png').write_bytes(b'tampered')
        with self.assertRaises(ValueError): self.run_clean(self.process)

    def test_raw_diagnostic_images_are_not_treated_as_pose_frames(self):
        Image.new('RGB',(2,2)).save(self.raw/'coverage-heatmap.png')
        report = self.run_clean(self.process)
        self.assertTrue(report['cleaning']['complete'])

    def test_process_command_cannot_overwrite_input(self):
        def external(args, **kw):
            self.assertEqual(args[1:3], ['-i', str(self.raw/'frame-0001.png')])
            self.assertEqual(args[3:5], ['-o', str(self.out/'frame-0001.png')])
            self.assertNotIn('shell',kw)
            return self.process(args, **kw)
        self.run_clean(external)


if __name__ == '__main__': unittest.main()
