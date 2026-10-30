#!/usr/bin/env python3
"""Offline source inspection/extraction; never alters the source or synthesizes a pose."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import sys
import subprocess
import shutil

import cv2
import numpy as np
from PIL import Image, ImageDraw

WINDOWS = {'beginning': (0, 17), 'up': (17, 36), 'upper-right': (36, 58),
           'right': (58, 77), 'lower-right': (77, 108), 'down': (108, 134),
           'lower-left': (134, 163), 'left': (163, 187),
           'upper-left': (187, 211), 'return-to-center': (211, 223), 'center': (223, 239)}


def sheet(items, path, columns=6):
    width, height = 320, 202
    canvas = Image.new('RGB', (columns * width, math.ceil(len(items) / columns) * height), '#ddd')
    draw = ImageDraw.Draw(canvas)
    for slot, (index, timestamp, thumb) in enumerate(items):
        x, y = slot % columns * width, slot // columns * height
        canvas.paste(thumb, (x, y))
        draw.text((x + 5, y + 182), f'frame {index:04d} | {timestamp:.4f}s', fill='black')
    canvas.save(path)


def inspect(source, output):
    if not source.is_file():
        raise ValueError(f'Video does not exist: {source}; pass --source to a readable video')
    digest = hashlib.sha256()
    with source.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(chunk)
    capture = cv2.VideoCapture(str(source))
    try:
        if not capture.isOpened():
            raise ValueError(f'Cannot open video: {source}; verify video encoding and path')
        width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = float(capture.get(cv2.CAP_PROP_FPS))
        reported_count = int(capture.get(cv2.CAP_PROP_FRAME_COUNT))
        if width <= 0 or height <= 0 or not math.isfinite(fps) or fps <= 0:
            raise ValueError('Invalid video dimensions or FPS; re-encode a valid source video')
        output.mkdir(parents=True, exist_ok=True)
        overview, details, timestamps, patches = [], {key: [] for key in WINDOWS}, [], []
        patch_rects = {name: (round(x0*width/1920), round(y0*height/1080),
                             round(x1*width/1920), round(y1*height/1080))
                       for name, (x0,y0,x1,y1) in {
                           'top-left': (20,20,100,100), 'top-right': (1820,20,1900,100),
                           'left': (20,500,100,580), 'right': (1820,500,1900,580),
                           'bottom-left': (20,980,100,1060)}.items()}
        # Clamp normalized patch bounds so even a small valid input has nonempty samples.
        patch_rects = {name: (min(x0,width-1), min(y0,height-1),
                              max(min(x1,width),min(x0,width-1)+1),
                              max(min(y1,height),min(y0,height-1)+1))
                       for name, (x0,y0,x1,y1) in patch_rects.items()}
        index = 0
        center = None
        while True:
            ok, bgr = capture.read()
            if not ok:
                break
            rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
            timestamp = float(capture.get(cv2.CAP_PROP_POS_MSEC)) / 1000
            timestamps.append({'sourceFrame': index, 'decodedTimestampSeconds': timestamp,
                               'nominalTimestampSeconds': index / fps})
            thumb = Image.fromarray(rgb).resize((320, 180), Image.Resampling.LANCZOS)
            item = (index, timestamp, thumb)
            if index % 6 == 0:
                overview.append(item)
            for name, (start, end) in WINDOWS.items():
                if start <= index <= end:
                    details[name].append(item)
            if index % 6 == 0 or index >= 223:
                Image.fromarray(rgb).save(output / f'candidate-{index:04d}.png')
            if index % 24 == 0 or index == 239:
                for name, (x0, y0, x1, y1) in patch_rects.items():
                    pixels = rgb[y0:y1, x0:x1].reshape(-1, 3)
                    colors, counts = np.unique(pixels, axis=0, return_counts=True)
                    patches.append({'sourceFrame': index, 'patch': name, 'rect': [x0,y0,x1,y1],
                                    'modalRGB': colors[counts.argmax()].tolist(),
                                    'medianRGB': np.median(pixels, axis=0).tolist(),
                                    'minRGB': pixels.min(axis=0).tolist(), 'maxRGB': pixels.max(axis=0).tolist()})
            center = rgb
            index += 1
        if not index:
            raise ValueError('No frames decoded; verify the video is complete and supported')
    finally:
        capture.release()
    sheet(overview, output / 'overview.jpg')
    for name, items in details.items():
        if items:
            sheet(items, output / f'detail-{name}.jpg')
    background = np.median(np.array([p['medianRGB'] for p in patches]), axis=0)
    # Derived from measured patch variation. This is a diagnostic, not a production matte.
    tolerance = int(max(np.max(np.abs(np.array(p['minRGB']) - background)) for p in patches))
    tolerance = max(tolerance, int(max(np.max(np.abs(np.array(p['maxRGB']) - background)) for p in patches)))
    possible_background = (np.max(np.abs(center.astype(float) - background), axis=2) <= tolerance).astype('uint8')
    _, labels = cv2.connectedComponents(possible_background, connectivity=4)
    border_labels = np.unique(np.concatenate([labels[0], labels[-1], labels[:,0], labels[:,-1]]))
    border_labels = border_labels[border_labels != 0]
    connected = np.isin(labels, border_labels)
    Image.fromarray((connected * 255).astype('uint8')).save(output / 'border-connected-background.png')
    report = {'source': str(source), 'sha256': digest.hexdigest(), 'width': width, 'height': height,
              'fps': fps, 'reportedFrameCount': reported_count, 'decodedFrameCount': index,
              'durationSeconds': index/fps, 'timestamps': timestamps, 'backgroundPatches': patches,
              'backgroundMedianRGB': background.tolist(), 'backgroundMaxChannelTolerance': tolerance,
              'borderConnectedRegion': {'sourceFrame': index-1, 'pixels': int(connected.sum()),
                                        'fraction': float(connected.mean()), 'connectivity': 4},
              'contactSheetStride': 6, 'searchWindows': WINDOWS}
    (output / 'report.json').write_text(json.dumps(report, indent=2) + '\n')
    return report


def measure_reviewed_candidates(root, poses):
    """Diagnostic source-specific landmarks; no image registration or editing."""
    annotations = json.loads(poses.read_text())
    indices = [a['sourceFrame'] for a in annotations['anchors'] if 'name' in a]
    center_index = next(a['sourceFrame'] for a in annotations['anchors'] if a.get('name') == 'center')
    base=np.array(Image.open(root/f'candidate-{center_index:04d}.png'))
    if base.shape[:2] != (1080,1920):
        raise ValueError('Reviewed landmark diagnostics require this 1920x1080 source')
    patches={'left-lapel':(590,925,690,990),'right-lapel':(1250,925,1350,990)}
    rows=[]
    canvas=Image.new('RGB',(960,len(indices)*294),'#ddd'); draw=ImageDraw.Draw(canvas)
    for slot,i in enumerate(indices):
        rgb=np.array(Image.open(root/f'candidate-{i:04d}.png'))
        row={'sourceFrame':i,'landmarks':{}}
        for name,(x0,y0,x1,y1) in patches.items():
            template=cv2.cvtColor(base[y0:y1,x0:x1],cv2.COLOR_RGB2GRAY)
            search=cv2.cvtColor(rgb[y0-40:y1+40,x0-40:x1+40],cv2.COLOR_RGB2GRAY)
            _,score,_,location=cv2.minMaxLoc(cv2.matchTemplate(search,template,cv2.TM_CCOEFF_NORMED))
            dx,dy=location[0]-40,location[1]-40
            row['landmarks'][name]={'sourceDx':dx,'sourceDy':dy,'cssDisplacementAt480':float(np.hypot(dx,dy)/4),'matchScore':score,'centerTemplateRect':[x0,y0,x1,y1]}
        for y in [960,1000,1040]:
            x=np.where(np.max(rgb[y],axis=1)<160)[0]; bx=np.where(np.max(base[y],axis=1)<160)[0]
            row.setdefault('shoulderEdges',[]).append({'sourceY':y,'leftX':int(x.min()),'rightX':int(x.max()),'cssLeftDx':float((int(x.min())-int(bx.min()))/4),'cssRightDx':float((int(x.max())-int(bx.max()))/4)})
        rows.append(row)
        canvas.paste(Image.fromarray(rgb).resize((480,270)),(0,slot*294))
        difference=np.clip(np.abs(rgb.astype(float)-base)*4,0,255).astype('uint8')
        canvas.paste(Image.fromarray(difference).resize((480,270)),(480,slot*294))
        draw.text((0,slot*294+274),f'frame {i}, left: source at 480px, right: amplified absolute difference vs 239',fill='black')
    canvas.save(root/'body-differences.jpg')
    (root/'body-drift.json').write_text(json.dumps({'renderWidthCss':480,'sourceWidth':1920,'method':'Fixed-center grayscale template matching +/-40 source px; shoulder silhouette threshold max RGB<160 at fixed rows. No registration/warping.', 'frames':rows, 'referenceSourceFrame':center_index},indent=2))
    reference = Image.fromarray(base.copy())
    draw = ImageDraw.Draw(reference)
    x, y = annotations['faceReference']['sourcePixels']
    draw.ellipse((x-12,y-12,x+12,y+12), outline='red', width=3)
    reference.save(root/'face-reference.png')


CANONICAL = {'center', 'up', 'upper-right', 'right', 'lower-right', 'down',
             'lower-left', 'left', 'upper-left'}


def validate_poses(data, digest, count):
    if data['source']['sha256'] != digest:
        raise ValueError('Pose annotations refer to a different source SHA-256')
    if data['source']['decodedFrameCount'] != count:
        raise ValueError('Annotated frame count differs from decoded source')
    anchors = data['anchors']
    if not anchors:
        raise ValueError('No reviewed pose anchors')
    ids, names = set(), set()
    for anchor in anchors:
        index = anchor['sourceFrame']
        if type(index) is not int or not 0 <= index < count:
            raise ValueError(f'Invalid source frame index: {index}')
        if index in ids:
            raise ValueError(f'Duplicate source frame index: {index}')
        ids.add(index)
        for key in ('yaw', 'pitch'):
            value = anchor[key]
            if type(value) not in (int, float) or not math.isfinite(value) or not -1 <= value <= 1:
                raise ValueError(f'Invalid {key} at source frame {index}')
        if 'name' in anchor:
            if anchor['name'] not in CANONICAL or anchor['name'] in names:
                raise ValueError('Unknown or duplicate canonical pose label')
            names.add(anchor['name'])
    if names != CANONICAL:
        raise ValueError(f'Missing canonical pose labels: {sorted(CANONICAL - names)}')
    excluded = set()
    for interval in data.get('excludedRanges', []):
        start, end = interval['start'], interval['end']
        if type(start) is not int or type(end) is not int or not 0 <= start <= end < count:
            raise ValueError('Invalid excluded frame range')
        excluded.update(range(start, end + 1))
    if ids & excluded:
        raise ValueError('Reviewed anchor lies inside an excluded range')
    return sorted(anchors, key=lambda a: a['sourceFrame'])


def frame_poses(anchors, excluded):
    """Interpolate metadata only; each resulting image remains a decoded source frame."""
    rows = []
    segment = 0
    by_index = {a['sourceFrame']: a for a in anchors}
    for index in range(anchors[0]['sourceFrame'], anchors[-1]['sourceFrame'] + 1):
        if index in excluded:
            continue
        while segment + 1 < len(anchors) - 1 and index > anchors[segment + 1]['sourceFrame']:
            segment += 1
        left, right = anchors[segment:segment + 2]
        fraction = (index - left['sourceFrame']) / (right['sourceFrame'] - left['sourceFrame'])
        row = {'sourceFrame': index, 'yaw': left['yaw'] + fraction * (right['yaw'] - left['yaw']),
               'pitch': left['pitch'] + fraction * (right['pitch'] - left['pitch']),
               'poseProvenance': 'reviewed-anchor' if index in by_index else 'interpolated-metadata',
               'metadataAnchorFrames': [left['sourceFrame'], right['sourceFrame']]}
        if 'name' in by_index.get(index, {}):
            row['name'] = by_index[index]['name']
        rows.append(row)
    return rows


def coverage_report(rows, output):
    observed = np.array([[r['yaw'], r['pitch']] for r in rows])
    axis = np.linspace(-1, 1, 201)
    xx, yy = np.meshgrid(axis, axis)
    grid = np.stack([xx.ravel(), yy.ravel()], axis=1)
    distances = np.linalg.norm(grid[:, None, :] - observed[None, :, :], axis=2)
    nearest = distances.argmin(axis=1)
    minimum = distances.min(axis=1)
    worst = np.argsort(-minimum, kind='stable')[:10]
    # Color encodes absolute pose distance from 0 (blue) to sqrt(2) (red).
    colors = np.zeros((201, 201, 3), dtype=np.uint8)
    t = np.clip(minimum.reshape(201, 201) / math.sqrt(2), 0, 1)
    colors[:, :, 0] = (255 * t).astype('uint8')
    colors[:, :, 1] = (200 * (1 - t)).astype('uint8')
    colors[:, :, 2] = (255 * (1 - t)).astype('uint8')
    for filename in ['coverage-scatter.png', 'coverage-heatmap.png']:
        canvas = Image.new('RGB', (660, 640), 'white'); draw = ImageDraw.Draw(canvas)
        if 'heatmap' in filename:
            canvas.paste(Image.fromarray(colors).resize((560, 560), Image.Resampling.NEAREST), (50, 40))
        draw.rectangle((50, 40, 610, 600), outline='black')
        draw.line((330, 40, 330, 600), fill='#888'); draw.line((50, 320, 610, 320), fill='#888')
        draw.text((50, 10), filename + ' | pitch -1 top; yaw -1 left', fill='black')
        draw.text((50, 612), 'Nearest distance: blue=0, red=1.414; dots are actual source poses', fill='black')
        for row in rows:
            x, y = 50 + (row['yaw'] + 1) * 280, 40 + (row['pitch'] + 1) * 280
            radius = 5 if 'name' in row else 2
            draw.ellipse((x-radius, y-radius, x+radius, y+radius), fill='black')
            if 'name' in row:
                draw.text((min(x+6, 550), max(y-14, 42)), row['name'], fill='black')
        canvas.save(output / filename)
    paths = {}
    for yaw, pitch in [(0,-1),(1,-1),(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1)]:
        paths[f'radial-{yaw}-{pitch}'] = np.linspace([0,0], [yaw,pitch], 101)
    for offset in [-0.5, 0, 0.5]:
        paths[f'horizontal-{offset}'] = np.stack([axis, np.full_like(axis, offset)], axis=1)
        paths[f'vertical-{offset}'] = np.stack([np.full_like(axis, offset), axis], axis=1)
    evaluations = {}
    thumbnails = {}

    def thumbnail(index):
        if index not in thumbnails:
            with Image.open(output / rows[index]['file']) as image:
                thumbnails[index] = np.array(image.resize((160, 90)), dtype=float)
        return thumbnails[index]

    for name, path in paths.items():
        d = np.linalg.norm(path[:,None,:] - observed[None,:,:], axis=2)
        chosen = d.argmin(axis=1)
        changes = np.flatnonzero(chosen[1:] != chosen[:-1]) + 1
        jumps = []
        for slot in changes:
            old, new = int(chosen[slot-1]), int(chosen[slot])
            jumps.append({'at': path[slot].tolist(), 'fromSourceFrame': rows[old]['sourceFrame'],
                          'toSourceFrame': rows[new]['sourceFrame'],
                          'poseDistance': float(np.linalg.norm(observed[old]-observed[new])),
                          'fixedCoordinateThumbnailMeanAbsoluteDifference': float(np.abs(
                              thumbnail(old) - thumbnail(new)).mean())})
        evaluations[name] = {'worstNearestDistance': float(d.min(axis=1).max()),
                             'selectionChanges': len(jumps),
                             'largestJumps': sorted(jumps, key=lambda j: -j['poseDistance'])[:5]}
    return {'gridSize': 201, 'distanceMetric': 'Euclidean yaw/pitch',
            'worstNearestDistance': float(minimum.max()),
            'fractionWithin0_1': float((minimum <= .1).mean()),
            'worstGridSamples': [{'yaw': float(grid[i,0]), 'pitch': float(grid[i,1]),
                                  'nearestDistance': float(minimum[i]),
                                  'nearestSourceFrame': rows[int(nearest[i])]['sourceFrame']} for i in worst],
            'paths': evaluations,
            'limitations': ['Perimeter plus upper-left return: most interior positions are unobserved.',
                            'Metadata interpolation estimates orientation, not new image pixels or measured angles.',
                            'No appearance deduplication applied; all nonexcluded source transition frames retained.',
                            'Nearest selection has abrupt center-to-perimeter jumps. Source cannot supply smooth full-domain tracking.',
                            'Thumbnail absolute differences are diagnostics, not a perceptual smoothness guarantee.']}


def extract(source, poses, output):
    if output.exists() and (not output.is_dir() or any(output.iterdir())):
        raise ValueError('Extraction output must be empty; use a fresh staging directory')
    if output.resolve() in (source.resolve(), poses.resolve()):
        raise ValueError('Output must not replace inputs')
    digest = hashlib.sha256(source.read_bytes()).hexdigest()
    data = json.loads(poses.read_text())
    capture = cv2.VideoCapture(str(source))
    try:
        if not capture.isOpened():
            raise ValueError(f'Cannot open video: {source}')
        fps = float(capture.get(cv2.CAP_PROP_FPS))
        if not math.isfinite(fps) or fps <= 0:
            raise ValueError('Invalid source FPS')
        # Validate actual decoded count before creating any output.
        count = 0
        while capture.read()[0]:
            count += 1
    finally:
        capture.release()
    anchors = validate_poses(data, digest, count)
    excluded = {i for r in data.get('excludedRanges', []) for i in range(r['start'], r['end']+1)}
    rows = frame_poses(anchors, excluded)
    lookup = {r['sourceFrame']: r for r in rows}
    output.mkdir(parents=True, exist_ok=True)
    capture = cv2.VideoCapture(str(source))
    previous = None
    try:
        for index in range(count):
            ok, bgr = capture.read()
            if not ok:
                raise ValueError(f'Decode stopped unexpectedly at source frame {index}')
            if index not in lookup:
                continue
            if bgr.shape[:2] != (data['source']['height'], data['source']['width']):
                raise ValueError('Decoded dimensions differ from annotated native dimensions')
            row = lookup[index]; filename = f'frame-{index:04d}.png'; path = output / filename
            if not cv2.imwrite(str(path), bgr, [cv2.IMWRITE_PNG_COMPRESSION, 3]):
                raise OSError(f'Image write failed: {path}')
            if not np.array_equal(cv2.imread(str(path)), bgr):
                raise OSError(f'PNG pixels differ from decoded source: {path}')
            path.chmod(0o444)
            row.update({'file': filename, 'decodedTimestampSeconds': float(capture.get(cv2.CAP_PROP_POS_MSEC))/1000,
                        'nominalTimestampSeconds': index/fps, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
                        'width': bgr.shape[1], 'height': bgr.shape[0]})
            thumbnail = cv2.resize(bgr, (160,90), interpolation=cv2.INTER_AREA).astype(float)
            if previous is not None:
                row['previousRetainedFrameAppearanceMAE'] = float(np.abs(thumbnail-previous).mean())
            previous = thumbnail
    finally:
        capture.release()
    report = {'schemaVersion': 1, 'sourceSha256': digest, 'decodedFrameCount': count,
              'retainedFrameCount': len(rows), 'reviewedAnchorCount': len(anchors),
              'excludedFrameCount': len(excluded), 'fps': fps, 'frames': rows,
              'faceReference': data.get('faceReference'),
              'coverage': coverage_report(rows, output)}
    (output / 'inventory.json').write_text(json.dumps(report, indent=2, allow_nan=False)+'\n')
    (output / 'inventory.json').chmod(0o444)
    return report


CLEAN_ROI = (1650, 810, 1830, 990)
CLEAN_RECIPES = {
    'auto': [],
    'video-snap-ns': ['--fallback-region', '1650,810,180,180', '--snap', '--denoise', 'ns'],
}


def clean(input_dir, output, tool, recipe='auto', roi=CLEAN_ROI,
          reviewed_unmarked=(), reviewed_clean=None):
    """Run pinned CLI on native PNGs; skipped/error frames never silently pass."""
    reviewed_clean = {} if reviewed_clean is None else reviewed_clean
    if not isinstance(reviewed_clean, dict):
        raise ValueError('Clean review must map frame filenames to final PNG SHA-256')
    if recipe not in CLEAN_RECIPES:
        raise ValueError('Unknown watermark recipe')
    if output.resolve() == input_dir.resolve() or input_dir.resolve() in output.resolve().parents:
        raise ValueError('Clean output must be separate from immutable raw input')
    if output.exists() and (not output.is_dir() or any(output.iterdir())):
        raise ValueError('Clean output must be empty; use a fresh staging directory')
    if not tool.is_file():
        raise ValueError(f'Watermark executable does not exist: {tool}')
    inventory_path = input_dir / 'inventory.json'
    inventory_hash = hashlib.sha256(inventory_path.read_bytes()).hexdigest()
    inventory = json.loads(inventory_path.read_text())
    frames = inventory['frames']
    names = [r['file'] for r in frames]
    if not names or len(set(names)) != len(names) or len(names) != inventory['retainedFrameCount']:
        raise ValueError('Incomplete or duplicate raw inventory')
    if any(Path(n).name != n or not n.endswith('.png') for n in names):
        raise ValueError('Inventory contains unsafe frame paths')
    if set(names) != {p.name for p in input_dir.glob('frame-*.png')}:
        raise ValueError('Raw PNG coverage differs from inventory')
    if not (set(reviewed_unmarked) | set(reviewed_clean)) <= set(names):
        raise ValueError('Review contains unknown frames')
    x0, y0, x1, y1 = roi
    for row in frames:
        source = input_dir / row['file']
        if hashlib.sha256(source.read_bytes()).hexdigest() != row['sha256']:
            raise ValueError(f'Raw input hash mismatch: {source}')
        with Image.open(source) as image:
            image.load()
            if image.format != 'PNG' or image.size != (row['width'], row['height']):
                raise ValueError(f'Raw PNG dimensions/format mismatch: {source}')
        if not (0 <= x0 < x1 <= row['width'] and 0 <= y0 < y1 <= row['height']):
            raise ValueError('Watermark ROI is outside native dimensions')
    output.mkdir(parents=True, exist_ok=True)
    (output/'differences').mkdir()
    if recipe == 'video-snap-ns':
        (output/'tool-output').mkdir()
    report = {**inventory, 'frames': []}
    for row in frames:
        source, dest = input_dir / row['file'], output / row['file']
        command = [str(tool), '-i', str(source), '-o', str(dest), *CLEAN_RECIPES[recipe]]
        outcome = {'command': command, 'inputSha256': row['sha256'], 'status': 'failed',
                   'exitCode': None, 'stdout': '', 'stderr': '',
                   'outputDimensions': None, 'outputSha256': None, 'dimensions': [row['width'], row['height']],
                   'differenceImage': f"differences/{row['file']}", 'visualReview': 'pending'}
        with Image.open(source) as image:
            before = np.array(image.convert('RGB'))
        difference = np.zeros((y1-y0, x1-x0, 3), dtype=np.uint8)
        try:
            process = subprocess.run(command, capture_output=True, text=True, check=False)
            outcome.update({'exitCode': process.returncode, 'stdout': process.stdout,
                            'stderr': process.stderr})
            if process.returncode == 1:
                outcome['status'] = 'skipped'
                # Unmarked approval authorizes only a lossless copy, never later repair.
                if recipe == 'auto' and row['file'] in reviewed_unmarked:
                    shutil.copyfile(source, dest)
                    outcome.update(status='reviewed-unmarked', visualReview='reviewed-unmarked')
            elif process.returncode != 0:
                outcome['error'] = f'Tool failed with exit {process.returncode}'
            else:
                outcome['status'] = 'processed'
            outcome['toolStatus'] = {0: 'processed', 1: 'skipped'}.get(process.returncode, 'failed')
            outcome['toolOutputSha256'] = None
            if recipe == 'video-snap-ns' and outcome['status'] == 'skipped':
                # The video logo animates; low-confidence skips are never declared unmarked.
                # A reviewed background-only local repair remains pending visual approval.
                shutil.copyfile(source, dest)
                outcome['status'] = 'repaired-after-skip'
            if outcome['status'] in ('processed', 'reviewed-unmarked', 'repaired-after-skip'):
                if not dest.is_file():
                    raise ValueError('Tool success missing output PNG')
                with Image.open(dest) as image:
                    outcome['outputDimensions'] = list(image.size)
                    image.load()
                    if image.format != 'PNG' or image.size != (row['width'], row['height']):
                        raise ValueError('Clean output dimensions/format differ from native input')
                    after = np.array(image.convert('RGB'))
                preliminary = np.any(after != before, axis=2)
                preliminary[y0:y1,x0:x1] = False
                if preliminary.any():
                    raise ValueError('Tool changed pixels outside reviewed watermark ROI')
                if recipe == 'video-snap-ns':
                    if outcome['toolStatus'] == 'processed':
                        shutil.copyfile(dest, output/'tool-output'/row['file'])
                        outcome['toolOutputSha256'] = hashlib.sha256(dest.read_bytes()).hexdigest()
                    mask = np.zeros(before.shape[:2], dtype=np.uint8)
                    mask[y0:y1,x0:x1] = 255
                    after = cv2.inpaint(after, mask, 5, cv2.INPAINT_NS)
                    Image.fromarray(after).save(dest)
                    outcome['residualRepair'] = {'method': 'opencv-ns', 'radius': 5,
                                                 'roi': list(roi), 'backgroundOnly': True}
                delta = np.abs(after.astype(np.int16) - before.astype(np.int16))
                changed = np.any(delta != 0, axis=2)
                outside = changed.copy(); outside[y0:y1,x0:x1] = False
                outcome['outsideRoiChangedPixels'] = int(outside.sum())
                outcome['changedPixels'] = int(changed.sum())
                outcome['outputSha256'] = hashlib.sha256(dest.read_bytes()).hexdigest()
                difference = np.minimum(delta[y0:y1,x0:x1] * 8, 255).astype(np.uint8)
                if outside.any():
                    raise ValueError('Tool changed pixels outside reviewed watermark ROI')
                if row['file'] in reviewed_clean:
                    outcome['visualReview'] = ('reviewed-clean' if reviewed_clean[row['file']] ==
                                               outcome['outputSha256'] else 'hash-mismatch')
        except (OSError, ValueError) as error:
            outcome.update(status='failed', error=str(error))
        if dest.is_file():
            outcome['outputSha256'] = hashlib.sha256(dest.read_bytes()).hexdigest()
        if hashlib.sha256(source.read_bytes()).hexdigest() != row['sha256']:
            outcome.update(status='failed', error='External tool altered immutable raw input')
        outcome['differenceAvailable'] = outcome['status'] in ('processed','reviewed-unmarked','repaired-after-skip')
        Image.fromarray(difference).save(output / outcome['differenceImage'])
        report['frames'].append({**row, 'sha256': outcome['outputSha256'], 'cleaning': outcome})
    accepted = {'processed','reviewed-unmarked','repaired-after-skip'}
    complete = all(r['cleaning']['status'] in accepted for r in report['frames'])
    complete = complete and set(names) == {p.name for p in output.glob('*.png')}
    pending = [r['file'] for r in report['frames'] if r['cleaning']['visualReview'] not in ('reviewed-clean','reviewed-unmarked')]
    report['cleaning'] = {'recipe': recipe, 'flags': CLEAN_RECIPES[recipe], 'roi': list(roi),
                          'tool': str(tool.resolve()),
                          'toolSha256': hashlib.sha256(tool.read_bytes()).hexdigest(),
                          'rawInventorySha256': inventory_hash, 'complete': complete,
                          'pendingVisualReview': pending, 'promotionReady': complete and not pending,
                          'reviewedOutputHashes': reviewed_clean, 'differenceAmplification': 8}
    if hashlib.sha256(inventory_path.read_bytes()).hexdigest() != inventory_hash:
        report['cleaning'].update(complete=False, promotionReady=False)
        report['cleaning']['error'] = 'Raw inventory changed during cleaning'
    (output/'inventory.json').write_text(json.dumps(report, indent=2, allow_nan=False)+'\n')
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    command = commands.add_parser('inspect', help='Decode source and create indexed contact sheets')
    command.add_argument('--source', type=Path, required=True)
    command.add_argument('--output', type=Path, required=True)
    command.add_argument('--poses', type=Path, help='Optional reviewed annotations for 480 CSS pixel body diagnostics')
    command = commands.add_parser('extract', help='Extract lossless source frames and coverage diagnostics')
    command.add_argument('--source', type=Path, required=True)
    command.add_argument('--poses', type=Path, required=True)
    command.add_argument('--output', type=Path, required=True)
    command = commands.add_parser('clean', help='Remove visible watermark from native extracted PNGs')
    command.add_argument('--input', type=Path, required=True)
    command.add_argument('--output', type=Path, required=True)
    command.add_argument('--tool', type=Path, required=True)
    command.add_argument('--recipe', choices=sorted(CLEAN_RECIPES), default='auto')
    command.add_argument('--review', type=Path, help='JSON binding raw inventory hash and reviewedClean output hashes')
    command = commands.add_parser('export', help='Verify reviewed native PNGs and stage transparent WebP assets')
    command.add_argument('--input', type=Path, required=True)
    command.add_argument('--poses', type=Path, required=True)
    command.add_argument('--output', type=Path, required=True)
    command.add_argument('--raw', type=Path, default=Path('.cache/character/raw'))
    command.add_argument('--inspection', type=Path, default=Path('.cache/character/inspection/report.json'))
    command.add_argument('--count', type=int, default=64)
    command.add_argument('--width', type=int, default=960)
    command.add_argument('--quality', type=int, default=90)
    args = parser.parse_args()
    try:
        if args.command == 'export':
            from character_export import export
            result = export(args.input, args.poses, args.output, args.raw, args.inspection, args.count, args.width, args.quality)
            print(json.dumps({k:v for k,v in result.items() if k not in ('frames','assetHashes')}, indent=2))
            return
        if args.command == 'clean':
            review = json.loads(args.review.read_text()) if args.review else {}
            if review and review.get('rawInventorySha256') != hashlib.sha256(
                    (args.input/'inventory.json').read_bytes()).hexdigest():
                raise ValueError('Visual review refers to a different raw inventory')
            result = clean(args.input, args.output, args.tool, args.recipe,
                           reviewed_unmarked=review.get('reviewedUnmarked', []),
                           reviewed_clean=review.get('reviewedClean', {}))
            print(json.dumps(result['cleaning'], indent=2))
            if not result['cleaning']['complete']:
                parser.exit(1, 'Clean inventory incomplete; skips/errors block promotion\n')
            return
        if args.command == 'extract':
            result = extract(args.source, args.poses, args.output)
            print(f"Extracted {result['retainedFrameCount']} source frames; inventory: {args.output / 'inventory.json'}")
            return
        result = inspect(args.source, args.output)
        if args.poses:
            annotations = json.loads(args.poses.read_text())
            if annotations['source']['sha256'] != result['sha256']:
                raise ValueError('Pose annotations refer to a different source SHA-256')
            measure_reviewed_candidates(args.output, args.poses)
    except (ValueError, OSError, KeyError, TypeError, cv2.error) as error:
        parser.exit(1, f'Character preparation failed: {error}\n')
    print(f"Decoded {result['decodedFrameCount']} frames; report: {args.output / 'report.json'}")


if __name__ == '__main__':
    main()
