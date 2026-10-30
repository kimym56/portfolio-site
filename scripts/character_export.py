"""Verified offline alpha/WebP export. No pose synthesis or coordinate transforms."""
import hashlib
import json
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

CANONICAL = {'center', 'up', 'upper-right', 'right', 'lower-right', 'down',
             'lower-left', 'left', 'upper-left'}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check_approval(row, cleaning, actual):
    name = row['file']
    if actual != row['sha256'] or actual != row['cleaning']['outputSha256']:
        raise ValueError(f'Clean output hash mismatch: {name}')
    if cleaning['reviewedOutputHashes'].get(name) != actual:
        raise ValueError(f'Missing final reviewed hash: {name}')
    if cleaning['approval']['outputHashes'].get(name) != actual:
        raise ValueError(f'Final approval hash mismatch: {name}')
    if row['cleaning']['visualReview'] != 'reviewed-clean':
        raise ValueError(f'Clean visual review missing: {name}')


def verify_inputs(input_dir, poses, raw_dir):
    inventory = json.loads((input_dir/'inventory.json').read_text())
    raw = json.loads((raw_dir/'inventory.json').read_text())
    annotations = json.loads(poses.read_text())
    clean = inventory['cleaning']
    raw_hash = sha(raw_dir/'inventory.json')
    if clean['rawInventorySha256'] != raw_hash or clean['approval']['rawInventorySha256'] != raw_hash:
        raise ValueError('Raw inventory approval hash mismatch')
    source = annotations['source']
    if sha(Path(source['path'])) != source['sha256'] or inventory['sourceSha256'] != source['sha256'] or raw['sourceSha256'] != source['sha256']:
        raise ValueError('Source provenance hash mismatch')
    if inventory['decodedFrameCount'] != source['decodedFrameCount'] or inventory['fps'] != source['fps']:
        raise ValueError('Source timing provenance mismatch')
    if inventory['faceReference'] != annotations['faceReference']:
        raise ValueError('Fixed face reference differs from reviewed annotations')
    rows = inventory['frames']; originals = {r['file']: r for r in raw['frames']}
    names = {r['file'] for r in rows}
    if len(rows) != inventory['retainedFrameCount'] or len(originals) != raw['retainedFrameCount']:
        raise ValueError('Inventory retained counts mismatch')
    if len(names) != len(rows) or names != set(originals) or names != {p.name for p in input_dir.glob('*.png')}:
        raise ValueError('Clean/raw inventory coverage mismatch')
    for hashes in (clean['reviewedOutputHashes'], clean['approval']['outputHashes']):
        if set(hashes) != names:
            raise ValueError('Final review hash coverage mismatch')
    named_anchors = [a for a in annotations['anchors'] if a.get('name')]
    anchors_by_name = {a['name']: a for a in named_anchors}
    if len(named_anchors) != 9 or set(anchors_by_name) != CANONICAL:
        raise ValueError('Nine unique reviewed canonical anchors required')
    for row in rows:
        name = row['file']
        if Path(name).name != name:
            raise ValueError('Unsafe source filename')
        check_approval(row, clean, sha(input_dir/name))
        original = originals[name]
        if row.get('name') != original.get('name'):
            raise ValueError(f'Clean canonical label differs from approved raw row: {name}')
        if row.get('name'):
            anchor = anchors_by_name[row['name']]
            if any(row[key] != anchor[key] for key in ('name','sourceFrame','yaw','pitch')):
                raise ValueError(f'Clean canonical pose differs from reviewed anchor: {name}')
        if sha(raw_dir/name) != original['sha256'] or row['cleaning']['inputSha256'] != original['sha256']:
            raise ValueError(f'Raw source frame hash mismatch: {name}')
        for key in ('sourceFrame','yaw','pitch','width','height'):
            if row[key] != original[key]:
                raise ValueError(f'Clean pose/native dimensions differ: {name}')
        with Image.open(input_dir/name) as image:
            image.load()
            if image.format != 'PNG' or image.size != (source['width'], source['height']):
                raise ValueError(f'Clean native PNG invalid: {name}')
    named_rows = [r for r in rows if r.get('name')]
    if len(named_rows) != 9 or {r['name'] for r in named_rows} != CANONICAL:
        raise ValueError('Nine reviewed canonical names required')
    return inventory, annotations


def matte(rgb, background, tolerance, edge_band=8):
    """Flood only border-connected background; enclosed pale pixels stay opaque.

    The configurable native-pixel edge band (default eight) estimates coverage against nearest interior
    color. All opaque interior RGB bytes stay unchanged. Alpha is coverage of
    this one source frame, never blending of two poses.
    """
    bg = np.array(background, np.float32)
    candidate = (np.max(np.abs(rgb.astype(np.float32)-bg), axis=2) <= tolerance).astype(np.uint8)
    _, labels = cv2.connectedComponents(candidate, connectivity=4)
    border_labels = np.unique(np.concatenate((labels[0],labels[-1],labels[:,0],labels[:,-1])))
    border_labels = border_labels[border_labels != 0]
    exterior = np.isin(labels, border_labels)
    foreground = (~exterior).astype(np.uint8)
    distance = cv2.distanceTransform(foreground, cv2.DIST_L2, 5)
    core = distance > edge_band
    # Nearest solid foreground color for edge unmixing; label map supplies
    # source coordinates without moving any image pixels.
    _, nearest = cv2.distanceTransformWithLabels((~core).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    colors = np.zeros((int(nearest.max())+1,3),np.float32)
    colors[nearest[core]] = rgb[core]
    edge = (distance > 0) & (distance <= edge_band) & ~((candidate != 0) & ~exterior)
    observed = rgb[edge].astype(np.float32)
    solid = colors[nearest[edge]]
    vector = solid-bg
    denominator = np.sum(vector*vector,axis=1)
    alpha_edge = np.clip(np.sum((observed-bg)*vector,axis=1)/np.maximum(denominator,1),0,1)
    alpha_edge[denominator < 100] = 1  # ambiguous pale foreground stays opaque
    alpha = np.where(exterior,0,255).astype(np.uint8)
    alpha[edge] = np.rint(alpha_edge*255).astype(np.uint8)
    corrected = rgb.copy()
    corrected[edge] = np.clip(np.rint((observed-(1-alpha_edge[:,None])*bg)/np.maximum(alpha_edge[:,None],1/255)),0,255).astype(np.uint8)
    corrected[exterior] = 0
    return np.dstack((corrected,alpha))


def select_frames(rows, count):
    # Prefer canonical239 over every redundant neutral coordinate.
    unique = {}
    for row in sorted(rows, key=lambda r: (bool(r.get('name')),r['sourceFrame'])):
        unique[(row['yaw'],row['pitch'])] = row
    candidates = list(unique.values())
    selected = [r for r in candidates if r.get('name')]
    if count < len(selected) or count > len(candidates):
        raise ValueError('Frame count cannot preserve canonical poses/unique coverage')
    # Greedy farthest-point sampling in reviewed 2D coordinates preserves
    # actual coverage rather than inventing missing radial poses.
    while len(selected) < count:
        remaining = [r for r in candidates if r not in selected]
        selected.append(max(remaining,key=lambda r: min((r['yaw']-s['yaw'])**2+(r['pitch']-s['pitch'])**2 for s in selected)))
    return sorted(selected,key=lambda r:r['sourceFrame'])


def validate_manifest(manifest, output, hashes=None):
    if set(manifest['canonical']) != CANONICAL:
        raise ValueError('Manifest must map nine canonical names')
    source = manifest['source']
    if (source['width'] * 9 != source['height'] * 16 or
            type(source['frameCount']) is not int or source['frameCount'] <= 0 or
            not math.isfinite(source['fps']) or source['fps'] <= 0 or
            len(source['sha256']) != 64 or any(c not in '0123456789abcdef' for c in source['sha256'])):
        raise ValueError('Invalid source provenance')
    width,height = manifest['width'],manifest['height']
    if width*9 != height*16:
        raise ValueError('Export must preserve source 16:9 ratio')
    if not all(math.isfinite(manifest['faceCenter'][k]) and 0<=manifest['faceCenter'][k]<=1 for k in ('x','y')):
        raise ValueError('Invalid normalized face center')
    frames = manifest['frames']; ids = {f['id'] for f in frames}
    if len(ids) != len(frames) or len({f['src'] for f in frames}) != len(frames):
        raise ValueError('Duplicate frame ID/path')
    if len(set(manifest['canonical'].values())) != 9 or not set(manifest['canonical'].values()) <= ids:
        raise ValueError('Invalid canonical mappings')
    by_id = {row['id']: row for row in frames}
    for name, frame_id in manifest['canonical'].items():
        if by_id[frame_id]['src'] != '/frames/character/'+name+'.webp':
            raise ValueError('Canonical asset filename mismatch')
    for row in frames:
        name = Path(row['src']).name
        if row['src'] != '/frames/character/'+name or not name.endswith('.webp'):
            raise ValueError('Unsafe asset path')
        if type(row['sourceFrame']) is not int or not 0<=row['sourceFrame']<manifest['source']['frameCount']:
            raise ValueError('Invalid source frame')
        if any(not math.isfinite(row[k]) or not -1<=row[k]<=1 for k in ('yaw','pitch')):
            raise ValueError('Invalid pose coordinate')
        with Image.open(output/name) as image:
            image.load()
            if image.format != 'WEBP' or image.size != (width,height) or image.mode != 'RGBA':
                raise ValueError(f'Invalid WebP dimensions/alpha: {name}')
        if hashes is not None and sha(output/name) != hashes[name]:
            raise ValueError('Encoded asset hash mismatch')
    if {p.name for p in output.glob('*.webp')} != {Path(f['src']).name for f in frames}:
        raise ValueError('Asset file coverage mismatch')


def export(input_dir, poses, output, raw_dir, inspection, count=64, width=960, quality=90):
    if output.exists() and any(output.iterdir()):
        raise ValueError('Export staging directory must be empty')
    if width % 16:
        raise ValueError('Width must preserve integer 16:9 dimensions')
    inventory, annotations = verify_inputs(input_dir, poses, raw_dir)
    sample = json.loads(inspection.read_text())
    if sample['sha256'] != annotations['source']['sha256']:
        raise ValueError('Background sampling belongs to another source')
    background = [round(v) for v in sample['backgroundMedianRGB']]
    tolerance = sample['backgroundMaxChannelTolerance']
    rows = select_frames(inventory['frames'],count); height=width*9//16
    output.mkdir(parents=True,exist_ok=True)
    frames=[]; canonical={}; hashes={}; stats=[]
    for row in rows:
        image = np.array(Image.open(input_dir/row['file']).convert('RGB'))
        rgba = matte(image,background,tolerance)
        name = row.get('name', f"pose-{row['sourceFrame']}")
        filename=name+'.webp'
        native=Image.fromarray(rgba)
        reduced=native.resize((width,height),Image.Resampling.LANCZOS)
        reduced.save(output/filename,format='WEBP',quality=quality,method=6,exact=True)
        frames.append({k:row[k] for k in ('sourceFrame','yaw','pitch')} | {'id':name,'src':'/frames/character/'+filename})
        if row.get('name'): canonical[name]=name
        hashes[filename]=sha(output/filename)
        stats.append({'sourceFrame':row['sourceFrame'],'cleanSha256':row['sha256'],'transparentPixels':int((rgba[:,:,3]==0).sum()),'partialPixels':int(((rgba[:,:,3]>0)&(rgba[:,:,3]<255)).sum())})
    source=annotations['source']
    manifest={'schemaVersion':1,'width':width,'height':height,'source':{'sha256':source['sha256'],'width':source['width'],'height':source['height'],'fps':source['fps'],'frameCount':source['decodedFrameCount']},'faceCenter':{k:annotations['faceReference'][k] for k in ('x','y')},'sampledBackgroundRgb':background,'canonical':canonical,'frames':frames}
    (output/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    validate_manifest(manifest,output,hashes)
    transfer=sum((output/n).stat().st_size for n in hashes)+(output/'manifest.json').stat().st_size
    report={'frameCount':len(frames),'width':width,'height':height,'quality':quality,'transferBytes':transfer,'decodedBytes':len(frames)*width*height*4,'canvasBytesAt480Dpr2':960*540*4,'fourDecodeTransientBytes':4*width*height*4,'sourceSha256':source['sha256'],'rawInventorySha256':sha(raw_dir/'inventory.json'),'cleanInventorySha256':sha(input_dir/'inventory.json'),'assetHashes':hashes,'matte':{'background':background,'tolerance':tolerance,'connectivity':4,'edgeBandNativePixels':8},'frames':stats,'sourceCoverageExpanded':False,'sourceBodyMotionAccepted':True,'sourceRadialGapsUnresolved':True}
    (output/'export-report.json').write_text(json.dumps(report,indent=2)+'\n')
    return report
