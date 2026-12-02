import json
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parents[1]))
from pack_character_tracking import pack


class PackedCharacterTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.public = self.root / 'public'
        self.source = self.public / 'frames/character-tracking'
        self.source.mkdir(parents=True)
        self.output = self.root / 'packed'
        base = np.full((12, 16, 4), [30, 60, 90, 255], dtype=np.uint8)
        one = base.copy()
        one[3:7, 5:9] = [180, 40, 90, 128]
        two = base.copy()
        two[3:7, 5:9] = [0, 0, 0, 0]
        self.originals = {'center': base, 'one': one, 'two': two}
        for name, pixels in self.originals.items():
            Image.fromarray(pixels).save(self.source / f'{name}.webp', lossless=True, exact=True)
        self.manifest = {
            'width': 16, 'height': 12, 'canonical': {'center': 'center'},
            'frames': [{'id': name, 'src': f'/frames/character-tracking/{name}.webp'}
                       for name in self.originals],
        }
        self.manifest_path = self.source / 'manifest.json'
        self.write_manifest()

    def write_manifest(self):
        self.manifest_path.write_text(json.dumps(self.manifest))

    def test_lossless_reconstruction_preserves_every_rgba_pixel_and_pose(self):
        result = pack(self.manifest_path, self.output, quality=None)
        self.assertEqual({f['id'] for f in result['frames']}, {'one', 'two'})
        base = np.array(Image.open(self.output / Path(result['base']['src']).relative_to('/frames/character-tracking-packed')).convert('RGBA'))
        for entry in result['frames']:
            atlas = next(a for a in result['atlases'] if a['id'] == entry['atlasId'])
            image = np.array(Image.open(self.output / Path(atlas['src']).relative_to('/frames/character-tracking-packed')).convert('RGBA'))
            p = result['patch']
            rebuilt = base.copy()
            rebuilt[p['y']:p['y']+p['height'], p['x']:p['x']+p['width']] = image[
                entry['sy']:entry['sy']+p['height'], entry['sx']:entry['sx']+p['width']]
            self.assertTrue(np.array_equal(rebuilt, self.originals[entry['id']]))

    def test_identical_inputs_produce_the_same_version_and_bytes(self):
        first = pack(self.manifest_path, self.output, quality=None)
        other = self.root / 'other'
        second = pack(self.manifest_path, other, quality=None)
        self.assertEqual(first, second)
        for path in self.output.rglob('*'):
            if path.is_file():
                self.assertEqual(path.read_bytes(), (other / path.relative_to(self.output)).read_bytes())

    def test_refuses_to_overwrite_an_existing_export(self):
        self.output.mkdir()
        (self.output / 'keep.txt').write_text('keep')
        with self.assertRaises(ValueError):
            pack(self.manifest_path, self.output)
        self.assertEqual((self.output / 'keep.txt').read_text(), 'keep')

    def test_rejects_missing_duplicate_unsafe_and_mismatched_frames(self):
        cases = [
            [*self.manifest['frames'], self.manifest['frames'][1]],
            [{'id': 'center', 'src': '/frames/character-tracking/missing.webp'}, *self.manifest['frames'][1:]],
            [{'id': 'center', 'src': '/../outside.webp'}, *self.manifest['frames'][1:]],
        ]
        for frames in cases:
            with self.subTest(frames=frames):
                self.manifest_path.write_text(json.dumps({**self.manifest, 'frames': frames}))
                with self.assertRaises(ValueError):
                    pack(self.manifest_path, self.output)
        self.write_manifest()
        Image.new('RGBA', (8, 8)).save(self.source / 'one.webp', lossless=True)
        with self.assertRaises(ValueError):
            pack(self.manifest_path, self.output)


if __name__ == '__main__':
    unittest.main()
