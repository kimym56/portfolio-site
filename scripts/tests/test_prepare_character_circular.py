import copy
import json
import sys
import tempfile
import unittest
from PIL import Image
from pathlib import Path

SCRIPTS = Path(__file__).parents[1]
sys.path.insert(0, str(SCRIPTS))
import prepare_character_circular as circular


class CircularTests(unittest.TestCase):
    def rows(self):
        excluded = set(range(132,141)) | set(range(162,170)) | set(range(190,197))
        return [{'sourceFrame':i,'yaw':0,'pitch':0} for i in range(24,240) if i not in excluded]

    def test_reviewed_ring_is_unique_and_reference_phase_order(self):
        rows = circular.select_ring(self.rows())
        sequence = [r['sourceFrame'] for r in rows]
        self.assertEqual(len(sequence),128)
        self.assertEqual(len(set(sequence)),128)
        self.assertEqual(sequence[::16],[36,60,80,100,124,160,184,208])
        self.assertEqual(sequence[80:96],[160,161,*range(170,184)])
        self.assertEqual(sequence[112:],[208,209,211,212,214,215,217,218,220,24,25,27,28,30,31,33])
        self.assertFalse(circular.EXCLUDED & set(sequence))

    def test_insufficient_or_duplicate_source_coverage_rejected(self):
        rows=self.rows()
        with self.assertRaisesRegex(ValueError,'16'):
            circular.select_ring([r for r in rows if r['sourceFrame'] != 183])
        with self.assertRaisesRegex(ValueError,'Duplicate'):
            circular.select_ring(rows+[rows[0]])

    def test_nonempty_output_is_never_overwritten(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp); (root/'keep').write_text('immutable')
            with self.assertRaisesRegex(ValueError,'empty'):
                circular.export(root,root,root,root,root,root/'diagnostics')
            self.assertEqual((root/'keep').read_text(),'immutable')

    @unittest.skipUnless(all(Path(p).exists() for p in ('.cache/character/clean/inventory.json','.cache/character/raw/inventory.json','scripts/character/poses.json','public/character.mp4')), 'Optional approved local video/clean/raw cache absent')
    def test_actual_manifest_matches_approved_source_and_metadata(self):
        manifest_path=Path('public/frames/character-circular/manifest.json')
        if not manifest_path.exists(): self.skipTest('Circular assets not exported yet')
        inventory, annotations=circular.verify_inputs(Path('.cache/character/clean'),Path('scripts/character/poses.json'),Path('.cache/character/raw'))
        manifest=json.loads(manifest_path.read_text())
        circular.validate_manifest(manifest,manifest_path.parent)
        originals={r['sourceFrame']:r for r in inventory['frames']}
        self.assertEqual([f['sourceFrame'] for f in manifest['frames']], [r['sourceFrame'] for r in circular.select_ring(inventory['frames'])]+[239])
        self.assertEqual(manifest['source']['sha256'],annotations['source']['sha256'])
        self.assertEqual(manifest['faceCenter'],{k:annotations['faceReference'][k] for k in ('x','y')})
        self.assertEqual(manifest['sampledBackgroundRgb'],[240,240,239])
        for frame in manifest['frames']:
            for key in ('yaw','pitch'):
                self.assertEqual(frame[key],originals[frame['sourceFrame']][key])
        hashes={Path(f['src']).name:circular.sha(manifest_path.parent/Path(f['src']).name) for f in manifest['frames']}
        hashes['frame_000.webp']='tampered'
        with self.assertRaisesRegex(ValueError,'hash'):
            circular.validate_manifest(manifest,manifest_path.parent,hashes)
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            Image.new('RGBA',(320,180),(40,50,60,180)).save(root/'frame_000.webp','WEBP')
            with self.assertRaisesRegex(ValueError,'dimensions'):
                circular.validate_manifest(manifest,root)
        for change in ('ringIndex','canonical','sourceFrame','src'):
            invalid=copy.deepcopy(manifest)
            if change=='canonical': invalid['canonical']['up']='frame-001'
            elif change=='ringIndex': invalid['frames'][0][change]=1
            elif change=='sourceFrame': invalid['frames'][0][change]=invalid['frames'][1][change]
            else: invalid['frames'][0][change]='/frames/character/frame_000.webp'
            with self.subTest(change=change), self.assertRaises(ValueError):
                circular.validate_manifest(invalid,manifest_path.parent)

if __name__=='__main__': unittest.main()
