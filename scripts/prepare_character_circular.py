#!/usr/bin/env python3
"""Export approved native video poses as a transparent, clockwise circular ring."""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from character_export import CANONICAL, verify_inputs, matte, sha

PREFIX = '/frames/character-circular/'
DIRECTIONS = ['up','upper-right','right','lower-right','down','lower-left','left','upper-left']
EXCLUDED = set(range(132,141)) | set(range(162,170)) | set(range(190,197))
SEGMENTS = [list(range(a,b)) for a,b in [(36,60),(60,80),(80,100),(100,124),(124,160),(160,184),(184,208)]] + [list(range(208,222))+list(range(24,36))]


def select_ring(rows):
    by_source = {r['sourceFrame']:r for r in rows}
    if len(by_source) != len(rows): raise ValueError('Duplicate source frames')
    selected=[]
    for segment in SEGMENTS:
        valid=[f for f in segment if f in by_source and f not in EXCLUDED]
        if len(valid)<16: raise ValueError('Each segment requires at least16 approved unique frames')
        # Reference's len-1 endpoint=False formula duplicates a slot when only
        # sixteen candidates remain. Use the whole approved segment in that case.
        indices = (np.arange(16) if len(valid)==16 else
                   np.linspace(0,len(valid)-1,16,endpoint=False,dtype=int))
        selected.extend(by_source[valid[i]] for i in indices)
    if len({r['sourceFrame'] for r in selected})!=128: raise ValueError('Ring must contain128 unique approved frames')
    return selected


def validate_manifest(manifest, output, hashes=None):
    if manifest['trackingModel']!='circular' or manifest['ringFrameCount']!=128 or (manifest['width'],manifest['height'])!=(640,360):
        raise ValueError('Circular model/count/dimensions invalid')
    expected={name:f'frame-{i*16:03d}' for i,name in enumerate(DIRECTIONS)} | {'center':'center'}
    if manifest['canonical']!=expected or set(expected)!=CANONICAL: raise ValueError('Invalid canonical phase mappings')
    source=manifest['source']
    if (source['width'],source['height'],source['fps'],source['frameCount'])!=(1920,1080,24,240) or source['sha256']!='0fd062f25fcf13ec48f97786e434df1100c0649a1c87623b6ff8349ffee4511e':
        raise ValueError('Invalid source provenance')
    if not all(math.isfinite(manifest['faceCenter'][k]) and 0<=manifest['faceCenter'][k]<=1 for k in ('x','y')): raise ValueError('Invalid face reference')
    frames=manifest['frames']
    if len(frames)!=129 or len({f['sourceFrame'] for f in frames})!=129: raise ValueError('Invalid unique frame count')
    for i,row in enumerate(frames):
        center=i==128
        name='center.webp' if center else f'frame_{i:03d}.webp'
        if row['id']!=('center' if center else f'frame-{i:03d}') or row['src']!=PREFIX+name or row['ringIndex']!=(None if center else i):
            raise ValueError('Invalid ordered ID/path/ring index')
        if type(row['sourceFrame']) is not int or not 0<=row['sourceFrame']<source['frameCount'] or row['sourceFrame'] in EXCLUDED or (center and row['sourceFrame']!=239): raise ValueError('Invalid source frame')
        if not center and row['sourceFrame'] not in SEGMENTS[i//16]: raise ValueError('Source frame outside phase segment')
        if any(not math.isfinite(row[k]) or not -1<=row[k]<=1 for k in ('yaw','pitch')): raise ValueError('Invalid pose coordinate')
        with Image.open(output/name) as image:
            image.load()
            if image.format!='WEBP' or image.size!=(640,360) or image.mode!='RGBA': raise ValueError('Invalid WebP dimensions/alpha')
        if hashes is not None and sha(output/name)!=hashes[name]: raise ValueError('Encoded asset hash mismatch')
    if {p.name for p in output.glob('*.webp')}!={Path(f['src']).name for f in frames}: raise ValueError('Asset coverage mismatch')


def contact_sheet(output,frames,background,destination,roi=False):
    size=(180,180) if roi else (160,90)
    columns=8; cell=(size[0],size[1]+20)
    sheet=Image.new('RGB',(columns*cell[0],math.ceil(len(frames)/columns)*cell[1]),background)
    draw=ImageDraw.Draw(sheet)
    for index,row in enumerate(frames):
        with Image.open(output/Path(row['src']).name) as frame:
            image=frame.convert('RGBA')
            if roi: image=image.crop((550,270,610,330))
            image=image.resize(size,Image.Resampling.LANCZOS)
        x=(index%columns)*cell[0]; y=(index//columns)*cell[1]
        sheet.paste(image,(x,y),image)
        draw.text((x+2,y+size[1]+2),f"{row['id']} / {row['sourceFrame']}",fill='white' if sum(background)<400 else 'black')
    sheet.save(destination)


def export(input_dir,poses,output,raw_dir,inspection,diagnostics):
    if output.exists() and any(output.iterdir()): raise ValueError('Export staging directory must be empty')
    inventory,annotations=verify_inputs(input_dir,poses,raw_dir)
    sample=json.loads(inspection.read_text())
    if sample['sha256']!=annotations['source']['sha256']: raise ValueError('Background sampling source mismatch')
    rows=select_ring(inventory['frames'])
    center=next(r for r in inventory['frames'] if r['sourceFrame']==239 and r.get('name')=='center')
    rows.append(center)
    background=[round(v) for v in sample['backgroundMedianRGB']]
    tolerance=sample['backgroundMaxChannelTolerance']
    output.mkdir(parents=True,exist_ok=True); diagnostics.mkdir(parents=True,exist_ok=True)
    frames=[]; hashes={}; stats=[]
    for index,row in enumerate(rows):
        is_center=index==128; name='center.webp' if is_center else f'frame_{index:03d}.webp'
        with Image.open(input_dir/row['file']) as image: rgb=np.array(image.convert('RGB'))
        rgba=matte(rgb,background,tolerance,edge_band=8)
        Image.fromarray(rgba).resize((640,360),Image.Resampling.LANCZOS).save(output/name,'WEBP',quality=90,method=6,exact=True)
        frames.append({k:row[k] for k in ('sourceFrame','yaw','pitch')} | {'id':'center' if is_center else f'frame-{index:03d}','src':PREFIX+name,'ringIndex':None if is_center else index})
        hashes[name]=sha(output/name)
        opaque=rgba[:,:,3]==255
        if not np.array_equal(rgba[:,:,:3][opaque],rgb[opaque]): raise ValueError('Opaque native pixels changed')
        stats.append({'sourceFrame':row['sourceFrame'],'cleanSha256':row['sha256'],'opaqueNativePixelsPreserved':True,'transparentPixels':int((rgba[:,:,3]==0).sum()),'watermarkRoiMaxAlpha':int(rgba[810:990,1650:1830,3].max())})
    source=annotations['source']
    manifest={'schemaVersion':1,'width':640,'height':360,'trackingModel':'circular','ringFrameCount':128,'source':{'sha256':source['sha256'],'width':source['width'],'height':source['height'],'fps':source['fps'],'frameCount':source['decodedFrameCount']},'faceCenter':{k:annotations['faceReference'][k] for k in ('x','y')},'sampledBackgroundRgb':background,'canonical':{name:f'frame-{i*16:03d}' for i,name in enumerate(DIRECTIONS)} | {'center':'center'},'frames':frames}
    (output/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    validate_manifest(manifest,output,hashes)
    report={'frameCount':129,'width':640,'height':360,'quality':90,'transferBytes':sum(p.stat().st_size for p in output.iterdir()),'decodedBytes':129*640*360*4,'fourDecodeTransientBytes':4*640*360*4,'canvasBytesAt480Dpr2':960*540*4,'sourceSha256':source['sha256'],'rawInventorySha256':sha(raw_dir/'inventory.json'),'cleanInventorySha256':sha(input_dir/'inventory.json'),'assetHashes':hashes,'sourceSequence':[r['sourceFrame'] for r in rows],'matte':{'background':background,'tolerance':tolerance,'edgeBandNativePixels':8},'frames':stats,'samplingException':'segment5 uses all16 approved candidates; reference formula would duplicate160 and omit183','sourceBodyMotionAccepted':True,'sourceRadialGapsUnresolved':True}
    (diagnostics/'export-report.json').write_text(json.dumps(report,indent=2)+'\n')
    for theme,color in [('light',(248,248,247)),('dark',(20,20,20))]:
        contact_sheet(output,frames,color,diagnostics/f'all-{theme}.jpg')
        contact_sheet(output,frames,color,diagnostics/f'watermark-{theme}.jpg',roi=True)
        contact_sheet(output,frames[112:128]+frames[:16],color,diagnostics/f'wrap-{theme}.jpg')
    return report


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for flag,default in [('input','.cache/character/clean'),('poses','scripts/character/poses.json'),('output','public/frames/character-circular'),('raw','.cache/character/raw'),('inspection','.cache/character/inspection/report.json'),('diagnostics','.cache/character/circular-reference')]:
        parser.add_argument('--'+flag,type=Path,default=Path(default))
    args=parser.parse_args()
    report=export(args.input,args.poses,args.output,args.raw,args.inspection,args.diagnostics)
    print(json.dumps({k:v for k,v in report.items() if k not in ('frames','assetHashes','sourceSequence')},indent=2))

if __name__=='__main__': main()
