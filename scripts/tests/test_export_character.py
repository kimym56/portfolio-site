import importlib.util
from pathlib import Path
import unittest
import tempfile
import json
import copy
from PIL import Image
import numpy as np

spec = importlib.util.spec_from_file_location('character_export', Path(__file__).parents[1] / 'character_export.py')
export = importlib.util.module_from_spec(spec)
spec.loader.exec_module(export)

class ExportTests(unittest.TestCase):
    def test_enclosed_pale_foreground_is_opaque(self):
        rgb = np.full((32, 48, 3), 240, np.uint8)
        rgb[8:24, 14:34] = 50
        rgb[12:20, 18:30] = 240
        rgba = export.matte(rgb, [240,240,240], 4)
        self.assertTrue((rgba[12:20,18:30,3] == 255).all())
        self.assertTrue((rgba[0,:,3] == 0).all())
        np.testing.assert_array_equal(rgba[12:20,18:30,:3], rgb[12:20,18:30])

    def test_selection_canonical_center_and_unique_coordinates(self):
        rows = [{'sourceFrame':i,'yaw':i/100,'pitch':0} for i in range(40)]
        rows += [{'sourceFrame':239,'yaw':0,'pitch':0,'name':'center'}]
        result = export.select_frames(rows, 20)
        self.assertIn(239, [r['sourceFrame'] for r in result])
        self.assertNotIn(0, [r['sourceFrame'] for r in result])
        self.assertEqual(20, len(result))

    def test_hash_approval_is_required_even_with_promotion_flag(self):
        row = {'file':'frame.png','sha256':'a','cleaning':{'outputSha256':'a','visualReview':'reviewed-clean'}}
        clean = {'promotionReady':True, 'reviewedOutputHashes':{'frame.png':'a'}, 'approval':{'outputHashes':{'frame.png':'b'}}}
        with self.assertRaisesRegex(ValueError, 'approval'):
            export.check_approval(row, clean, 'a')

    def test_asset_bytes_must_match_review(self):
        row = {'file':'frame.png','sha256':'a','cleaning':{'outputSha256':'a','visualReview':'reviewed-clean'}}
        clean = {'reviewedOutputHashes':{'frame.png':'a'},'approval':{'outputHashes':{'frame.png':'a'}}}
        with self.assertRaisesRegex(ValueError, 'hash'):
            export.check_approval(row, clean, 'changed')

    def test_raw_inventory_approval_is_verified(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp); raw = root/'raw'; clean = root/'clean'
            raw.mkdir(); clean.mkdir()
            (raw/'inventory.json').write_text('{}')
            (root/'poses.json').write_text('{}')
            (clean/'inventory.json').write_text(json.dumps({'cleaning': {
                'rawInventorySha256': export.sha(raw/'inventory.json'),
                'approval': {'rawInventorySha256': 'stale'}}}))
            with self.assertRaisesRegex(ValueError, 'Raw inventory approval'):
                export.verify_inputs(clean, root/'poses.json', raw)

    def test_complete_manifest_dimensions_hash_and_coordinates(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            frames = []
            for index, name in enumerate(sorted(export.CANONICAL)):
                Image.new('RGBA',(16,9),(30,40,50,180)).save(root/(name+'.webp'),'WEBP')
                frames.append({'id':name,'src':'/frames/character/'+name+'.webp',
                               'sourceFrame':index,'yaw':0,'pitch':0})
            manifest = {'canonical': {name:name for name in export.CANONICAL},
                        'width':16,'height':9,'faceCenter':{'x':.5,'y':.5},
                        'source':{'frameCount':240,'width':1920,'height':1080,'fps':24,'sha256':'a'*64},'frames':frames}
            hashes = {p.name:export.sha(p) for p in root.glob('*.webp')}
            export.validate_manifest(manifest,root,hashes)
            frames[0]['pitch'] = 2
            with self.assertRaisesRegex(ValueError,'coordinate'):
                export.validate_manifest(manifest,root,hashes)
            frames[0]['pitch'] = 0
            hashes[frames[0]['id']+'.webp'] = 'tampered'
            with self.assertRaisesRegex(ValueError,'hash'):
                export.validate_manifest(manifest,root,hashes)
            Image.new('RGBA',(32,18),(30,40,50,180)).save(root/(frames[0]['id']+'.webp'),'WEBP')
            with self.assertRaisesRegex(ValueError,'dimensions'):
                export.validate_manifest(manifest,root)

    def canonical_fixture(self, root):
        raw, clean = root/'raw', root/'clean'
        raw.mkdir(); clean.mkdir()
        source = root/'source.mp4'; source.write_bytes(b'unchanged source fixture')
        rows = []
        for index, name in enumerate(sorted(export.CANONICAL)):
            filename = f'frame-{index:04d}.png'
            Image.new('RGB',(16,9),(40+index,50,60)).save(raw/filename)
            (clean/filename).write_bytes((raw/filename).read_bytes())
            digest = export.sha(raw/filename)
            rows.append({'file':filename,'sourceFrame':index,'yaw':index/10,'pitch':0,
                         'name':name,'width':16,'height':9,'sha256':digest})
        base = {'sourceSha256':export.sha(source),'decodedFrameCount':240,'fps':24,
                'retainedFrameCount':9,'faceReference':{'x':.5,'y':.5},'frames':rows}
        (raw/'inventory.json').write_text(json.dumps(base))
        hashes = {r['file']:r['sha256'] for r in rows}
        inventory = copy.deepcopy(base)
        for row in inventory['frames']:
            row['cleaning'] = {'inputSha256':row['sha256'],'outputSha256':row['sha256'],
                               'visualReview':'reviewed-clean'}
        inventory['cleaning'] = {'reviewedOutputHashes':hashes,'rawInventorySha256':export.sha(raw/'inventory.json'),
                                'approval':{'outputHashes':hashes,'rawInventorySha256':export.sha(raw/'inventory.json')}}
        annotations = {'source':{'path':str(source),'sha256':export.sha(source),'width':16,'height':9,'fps':24,'decodedFrameCount':240},
                       'faceReference':base['faceReference'],
                       'anchors':[{k:r[k] for k in ('name','sourceFrame','yaw','pitch')} for r in rows]}
        poses = root/'poses.json'
        (clean/'inventory.json').write_text(json.dumps(inventory));poses.write_text(json.dumps(annotations))
        return raw, clean, poses, inventory, annotations

    def test_unchanged_hash_canonical_label_swap_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            raw, clean, poses, inventory, _ = self.canonical_fixture(Path(temp))
            export.verify_inputs(clean,poses,raw)  # fully valid actual PNG byte hashes
            center = next(r for r in inventory['frames'] if r['name']=='center')
            right = next(r for r in inventory['frames'] if r['name']=='right')
            center['name'],right['name'] = right['name'],center['name']
            (clean/'inventory.json').write_text(json.dumps(inventory))
            # No PNG, raw inventory, row hash, or final review hash changed.
            with self.assertRaisesRegex(ValueError,'canonical'):
                export.verify_inputs(clean,poses,raw)

    def test_named_reviewed_anchor_mismatches_are_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            raw, clean, poses, _, approved = self.canonical_fixture(Path(temp))
            for field, value in [('name','right'),('sourceFrame',239),('yaw',.9),('pitch',.9)]:
                with self.subTest(field=field):
                    changed = copy.deepcopy(approved)
                    changed['anchors'][0][field] = value
                    poses.write_text(json.dumps(changed))
                    with self.assertRaisesRegex(ValueError,'canonical'):
                        export.verify_inputs(clean,poses,raw)
            for mutation in ('missing','duplicate'):
                with self.subTest(mutation=mutation):
                    changed = copy.deepcopy(approved)
                    if mutation=='missing':changed['anchors'].pop(0)
                    else:changed['anchors'].append(copy.deepcopy(changed['anchors'][0]))
                    poses.write_text(json.dumps(changed))
                    with self.assertRaisesRegex(ValueError,'canonical'):
                        export.verify_inputs(clean,poses,raw)

    def test_manifest_rejects_missing_canonical(self):
        with self.assertRaises(ValueError):
            export.validate_manifest({'canonical':{}, 'frames':[]}, Path('.'))

if __name__ == '__main__':
    unittest.main()
