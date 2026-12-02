"""Extract reviewed atlas cells, matte at native resolution, and export fixed canvases."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from character_export import CANONICAL, matte, sha


def load_source(source, annotations):
    expected = annotations['source']
    if sha(source) != expected['sha256']:
        raise ValueError('Source hash mismatch')
    with Image.open(source) as image:
        if image.size != (expected['width'], expected['height']) or image.mode != 'RGB':
            raise ValueError('Source dimensions/mode mismatch')
        rgb = np.array(image)
    return rgb


def cells(rgb, annotations):
    for row in range(annotations['source']['rows']):
        for column in range(annotations['source']['columns']):
            x0, x1 = annotations['xCuts'][column:column+2]
            y0, y1 = annotations['yCuts'][row:row+2]
            yield f'r{row+1}c{column+1}', row+1, column+1, [x0,y0,x1,y1], rgb[y0:y1,x0:x1].copy()


def sample_background(crops, patch):
    samples = []
    for crop in crops:
        samples.extend([crop[:patch,:patch].reshape(-1,3), crop[:patch,-patch:].reshape(-1,3)])
    samples = np.concatenate(samples)
    return np.rint(np.median(samples,axis=0)).astype(int).tolist(), samples.min(axis=0).tolist(), samples.max(axis=0).tolist()


def pad(rgba, annotations):
    canvas = annotations['canvas']; x,y = canvas['cropOrigin']
    height,width = rgba.shape[:2]
    if x < 0 or y < 0 or x+width > canvas['width'] or y+height > canvas['height']:
        raise ValueError('Crop exceeds fixed canvas')
    padded = np.zeros((canvas['height'],canvas['width'],4),np.uint8)
    padded[y:y+height,x:x+width] = rgba
    return padded


def validate_manifest(manifest, output, annotations):
    source = manifest['source']; expected = annotations['source']
    if source != {k:v for k,v in expected.items() if k != 'path'}:
        raise ValueError('Atlas provenance mismatch')
    if any(k in source for k in ('fps','frameCount')):
        raise ValueError('Video provenance is invalid for atlas')
    frames = manifest['frames']; by_id = {f['id']:f for f in frames}
    if len(frames) != 72 or len(by_id) != 72 or len({f['src'] for f in frames}) != 72:
        raise ValueError('Expected 72 unique atlas poses')
    if set(manifest['canonical']) != CANONICAL or len(set(manifest['canonical'].values())) != 9:
        raise ValueError('Canonical coverage mismatch')
    named = {cell:name for name,cell in annotations['canonical'].items()}
    expected_frames = []
    for cell,row,column,box,_ in cells(np.zeros((941,1672,3),np.uint8),annotations):
        name = named.get(cell,cell)
        expected_frames.append({'id':name,'src':'/frames/character-atlas/'+name+'.webp',
                               'sourceRow':row,'sourceColumn':column,'sourceBox':box,
                               'yaw':annotations['yawByColumn'][column-1],
                               'pitch':annotations['pitchByRow'][row-1]})
    if frames != expected_frames or manifest['canonical'] != {name:name for name in annotations['canonical']}:
        raise ValueError('Frame coordinates/crops/canonical identity mismatch')
    canvas = annotations['canvas']
    if (manifest['width'],manifest['height']) != (canvas['width'],canvas['height']) or manifest['width']*9 != manifest['height']*16:
        raise ValueError('Common 16:9 canvas mismatch')
    if {p.name for p in output.glob('*.webp')} != {Path(f['src']).name for f in frames}:
        raise ValueError('Asset coverage mismatch')
    for frame in frames:
        with Image.open(output/Path(frame['src']).name) as image:
            image.load()
            if image.format != 'WEBP' or image.mode != 'RGBA' or image.size != (manifest['width'],manifest['height']):
                raise ValueError('Encoded common dimensions/alpha mismatch')


def diagnostics(images, frames, cache):
    width,height = images[0].size
    for theme,color in [('light',(250,250,250)),('dark',(23,23,23))]:
        sheet = Image.new('RGB',(9*width,8*(height+22)),color)
        draw = ImageDraw.Draw(sheet)
        for index,(image,frame) in enumerate(zip(images,frames)):
            x,y=(index%9)*width,(index//9)*(height+22)
            sheet.paste(image,(x,y),image)
            draw.text((x+4,y+height+3),f"r{frame['sourceRow']}c{frame['sourceColumn']} / {frame['id']}",fill=(120,120,120))
        sheet.save(cache/f'contact-{theme}.png')
        # Enlarge the central row and column only for honest 480 CSS px diagnostics.
        axis = Image.new('RGB',(9*480,2*298),color)
        draw = ImageDraw.Draw(axis)
        for slot,index in enumerate(list(range(27,36))+[r*9+4 for r in range(8)]):
            x,y=(slot%9)*480,(slot//9)*298
            image=images[index].resize((480,270),Image.Resampling.LANCZOS)
            axis.paste(image,(x,y),image)
            draw.text((x+4,y+274),frames[index]['id'],fill=(120,120,120))
        axis.save(cache/f'axis-{theme}-480.png')


def export(source, poses, output, cache):
    annotations = json.loads(poses.read_text())
    rgb = load_source(source,annotations)
    for path in (output,cache):
        if path.exists() and any(path.iterdir()):
            raise ValueError('Output/cache must be fresh empty directories')
    records = list(cells(rgb,annotations))
    background,minimum,maximum=sample_background([c[4] for c in records],annotations['matte']['cornerPatchPixels'])
    output.mkdir(parents=True,exist_ok=True); cache.mkdir(parents=True,exist_ok=True)
    raw=cache/'native'; raw.mkdir()
    names={cell:name for name,cell in annotations['canonical'].items()}
    frames=[]; images=[]; inventory=[]; hashes={}
    for cell,row,column,box,crop in records:
        raw_path=raw/(cell+'.png'); Image.fromarray(crop).save(raw_path); raw_path.chmod(0o444)
        rgba=matte(crop,background,annotations['matte']['tolerance'],annotations['matte']['edgeBandNativePixels'])
        padded=pad(rgba,annotations); image=Image.fromarray(padded)
        name=names.get(cell,cell); filename=name+'.webp'
        image.save(output/filename,'WEBP',lossless=True,method=6,exact=True)
        # Lossless opaque-interior verification checks actual encoded pixels.
        decoded=np.array(Image.open(output/filename).convert('RGBA'))
        opaque=padded[:,:,3]==255
        if not np.array_equal(decoded[opaque],padded[opaque]):
            raise ValueError('WebP changed opaque interior pixels')
        frames.append({'id':name,'src':'/frames/character-atlas/'+filename,'sourceRow':row,'sourceColumn':column,'sourceBox':box,'yaw':annotations['yawByColumn'][column-1],'pitch':annotations['pitchByRow'][row-1]})
        images.append(Image.fromarray(decoded)); hashes[filename]=sha(output/filename)
        inventory.append({'cell':cell,'sourceBox':box,'rawSha256':sha(raw_path),'nativeDimensions':[crop.shape[1],crop.shape[0]],'transparentPixels':int((rgba[:,:,3]==0).sum()),'partialPixels':int(((rgba[:,:,3]>0)&(rgba[:,:,3]<255)).sum())})
    canvas=annotations['canvas']; eye=annotations['faceReference']['paddedEyeMidpoint']
    manifest={'schemaVersion':1,'width':canvas['width'],'height':canvas['height'],'source':{k:v for k,v in annotations['source'].items() if k!='path'},'faceCenter':{'x':eye[0]/canvas['width'],'y':eye[1]/canvas['height']},'sampledBackgroundRgb':background,'coordinateMeaning':annotations['coordinateMeaning'],'canonical':{name:name for name in annotations['canonical']},'frames':frames}
    (output/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    validate_manifest(manifest,output,annotations)
    diagnostics(images,frames,cache)
    report={'sourceSha256':sha(source),'frameCount':72,'width':canvas['width'],'height':canvas['height'],'cropOrigin':canvas['cropOrigin'],'scale':1,'encoding':'lossless WebP, method 6, exact true','faceReference':annotations['faceReference'],'faceCenter':manifest['faceCenter'],'watermark':annotations['watermark'],'matte':dict(annotations['matte'],background=background,cornerMinimum=minimum,cornerMaximum=maximum),'transferBytes':sum(p.stat().st_size for p in output.iterdir()),'decodedBytes':72*canvas['width']*canvas['height']*4,'canvasBytesAt480Dpr2':960*540*4,'fourDecodeTransientBytes':4*canvas['width']*canvas['height']*4,'assetHashes':hashes,'frames':inventory}
    (cache/'export-report.json').write_text(json.dumps(report,indent=2)+'\n')
    return report


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',type=Path,required=True)
    parser.add_argument('--poses',type=Path,default=Path('scripts/character/atlas-poses.json'))
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--cache',type=Path,required=True)
    args=parser.parse_args()
    try:
        report=export(args.source,args.poses,args.output,args.cache)
    except (ValueError,OSError) as error:
        parser.exit(1,f'Atlas preparation failed: {error}\n')
    print(json.dumps({k:v for k,v in report.items() if k not in ('assetHashes','frames')},indent=2))


if __name__=='__main__':
    main()
