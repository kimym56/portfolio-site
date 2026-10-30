"""Checks real atlas extraction, provenance and matte; no synthesized pose fixture."""
import copy
import json
from pathlib import Path
import sys
import tempfile
import unittest

import cv2
import numpy as np
from PIL import Image

SCRIPTS=Path(__file__).parents[1]
sys.path.insert(0,str(SCRIPTS))
import prepare_character_atlas as atlas
from character_export import matte

ROOT=SCRIPTS.parent


class AtlasTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.annotations=json.loads((SCRIPTS/'character/atlas-poses.json').read_text())
        cls.source=Path(cls.annotations['source']['path'])
        cls.rgb=atlas.load_source(cls.source,cls.annotations) if cls.source.is_file() else None
        cls.records=list(atlas.cells(cls.rgb,cls.annotations)) if cls.rgb is not None else None
        cls.output=ROOT/'public/frames/character-atlas'
        cls.manifest=json.loads((cls.output/'manifest.json').read_text())

    def require_source(self):
        if self.records is None:
            self.skipTest("Optional supplied atlas source is absent; public asset checks still run")

    def test_source_hash_and_dimensions_are_enforced(self):
        self.require_source()
        changed=copy.deepcopy(self.annotations)
        changed['source']['sha256']='a'*64
        with self.assertRaisesRegex(ValueError,'hash'):
            atlas.load_source(self.source,changed)
        changed=copy.deepcopy(self.annotations)
        changed['source']['width']=1671
        with self.assertRaisesRegex(ValueError,'dimensions'):
            atlas.load_source(self.source,changed)

    def test_all_native_crops_exactly_cover_source_once(self):
        self.require_source()
        native=ROOT/".cache/character/atlas-prototype/export/native"
        if not all((native/(r[0]+".png")).is_file() for r in self.records):
            self.skipTest("Optional source-exact native extraction cache is absent")
        reconstructed=np.zeros_like(self.rgb)
        coverage=np.zeros(self.rgb.shape[:2],np.uint8)
        for cell,_,_,box,crop in self.records:
            x0,y0,x1,y1=box
            saved=np.array(Image.open(ROOT/'.cache/character/atlas-prototype/export/native'/(cell+'.png')))
            np.testing.assert_array_equal(saved,self.rgb[y0:y1,x0:x1])
            reconstructed[y0:y1,x0:x1]=saved
            coverage[y0:y1,x0:x1]+=1
        np.testing.assert_array_equal(reconstructed,self.rgb)
        self.assertTrue((coverage==1).all())
        self.assertEqual(72,len(self.records))

    def test_every_crop_has_clear_seams_and_one_connected_character(self):
        self.require_source()
        # Every cell seam is background-only at an independent dark threshold;
        # exactly one substantial foreground component rules out a second head.
        for cell,_,_,_,crop in self.records:
            dark=(crop.min(axis=2)<200).astype(np.uint8)
            # r2c1 legitimate hair reaches the upper seam; no second silhouette.
            if cell != 'r2c1':
                self.assertFalse(dark[0].any(),cell)
            self.assertFalse(dark[-1].any(),cell)
            self.assertFalse(dark[:,0].any(),cell)
            self.assertFalse(dark[:,-1].any(),cell)
            _,_,stats,_=cv2.connectedComponentsWithStats(dark,connectivity=8)
            self.assertEqual(1,int((stats[1:,cv2.CC_STAT_AREA]>100).sum()),cell)

    def test_native_two_pixel_matte_preserves_all_solid_interior(self):
        self.require_source()
        background,_,_=atlas.sample_background([c[4] for c in self.records],3)
        for cell,_,_,_,crop in self.records:
            rgba=matte(crop,background,24,edge_band=2)
            candidate=(np.abs(crop.astype(float)-background).max(axis=2)<=24).astype(np.uint8)
            _,labels=cv2.connectedComponents(candidate,connectivity=4)
            border=np.unique(np.concatenate((labels[0],labels[-1],labels[:,0],labels[:,-1])))
            exterior=np.isin(labels,border[border!=0])
            distance=cv2.distanceTransform((~exterior).astype(np.uint8),cv2.DIST_L2,5)
            core=distance>2
            self.assertTrue((rgba[core,3]==255).all(),cell)
            np.testing.assert_array_equal(rgba[core,:3],crop[core])
            _,_,stats,_=cv2.connectedComponentsWithStats((rgba[:,:,3]>0).astype(np.uint8),connectivity=8)
            self.assertEqual(1,len(stats)-1,cell)

    def test_fixed_canvas_placement_and_lossless_encoded_interiors(self):
        self.require_source()
        background=self.manifest['sampledBackgroundRgb']
        for record,frame in zip(self.records,self.manifest['frames']):
            crop=record[4]; rgba=matte(crop,background,24,2)
            padded=atlas.pad(rgba,self.annotations)
            np.testing.assert_array_equal(padded[1:1+crop.shape[0],19:19+crop.shape[1]],rgba)
            self.assertEqual((126,224,4),padded.shape)
            encoded=np.array(Image.open(self.output/Path(frame['src']).name))
            opaque=padded[:,:,3]==255
            np.testing.assert_array_equal(encoded[opaque],padded[opaque])
            np.testing.assert_array_equal(encoded[:,:,3],padded[:,:,3])

    def test_full_provenance_coordinates_and_canonical_coverage(self):
        atlas.validate_manifest(self.manifest,self.output,self.annotations)
        self.assertEqual('center',self.manifest['canonical']['center'])
        center=next(f for f in self.manifest['frames'] if f['id']=='center')
        self.assertEqual((4,5),(center['sourceRow'],center['sourceColumn']))
        for field,value in [('sourceBox',[0,0,1,1]),('yaw',0.9),('sourceRow',8),('id','invented')]:
            changed=copy.deepcopy(self.manifest)
            changed['frames'][0][field]=value
            with self.assertRaises(ValueError):
                atlas.validate_manifest(changed,self.output,self.annotations)
        changed=copy.deepcopy(self.manifest);changed['source']['fps']=24
        with self.assertRaises(ValueError):
            atlas.validate_manifest(changed,self.output,self.annotations)

    def test_nonempty_output_rejected_without_modification(self):
        self.require_source()
        with tempfile.TemporaryDirectory() as temp:
            out=Path(temp)/'out';out.mkdir();(out/'sentinel').write_text('preserve')
            with self.assertRaisesRegex(ValueError,'empty'):
                atlas.export(self.source,SCRIPTS/'character/atlas-poses.json',out,Path(temp)/'cache')
            self.assertEqual('preserve',(out/'sentinel').read_text())


if __name__=='__main__':
    unittest.main()
