#!/usr/bin/env python3
"""Export reviewed video poses, keeping the reference body fixed."""
import argparse
import json
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

from character_export import CANONICAL, matte, sha


def validate_annotations(data):
    source = data['source']
    if (source['width'] * 9 != source['height'] * 16 or
            not math.isfinite(source['fps']) or source['fps'] <= 0 or
            type(source['frameCount']) is not int or source['frameCount'] < 2 or
            len(source['sha256']) != 64 or any(c not in '0123456789abcdef' for c in source['sha256'])):
        raise ValueError('Invalid source provenance or aspect ratio')
    loop_start = data['loopStartFrame']
    if type(loop_start) is not int or not 1 <= loop_start < source['frameCount'] - 1:
        raise ValueError('Loop start must leave a complete source sequence after the lead-in')
    excluded = data.get('excludedFrames', [])
    if len(set(excluded)) != len(excluded) or any(type(i) is not int or not 0 <= i < source['frameCount'] for i in excluded):
        raise ValueError('Invalid excluded source frames')
    anchors = data['anchors']
    indices = [a['sourceFrame'] for a in anchors]
    if (not indices or indices[0] != 0 or indices[-1] != source['frameCount'] - 1 or
            any(type(i) is not int for i in indices) or
            any(a >= b for a, b in zip(indices, indices[1:]))):
        raise ValueError('Anchors must be ordered, unique, and cover the source endpoints')
    if any(not math.isfinite(a[k]) or not -1 <= a[k] <= 1 for a in anchors for k in ('yaw', 'pitch')):
        raise ValueError('Invalid normalized pose coordinate')
    if any(not math.isfinite(data['faceCenter'][k]) or not 0 <= data['faceCenter'][k] <= 1 for k in ('x', 'y')):
        raise ValueError('Invalid face center')
    if len(data['headRegion']) < 3 or any(len(p) != 2 or any(not math.isfinite(v) or not 0 <= v <= 1 for v in p) for p in data['headRegion']):
        raise ValueError('Invalid head-only region')


def interpolate_poses(anchors, count):
    """Interpolate reviewed source orientation labels, never prompted timestamps."""
    indices = [a['sourceFrame'] for a in anchors]
    yaw = np.interp(np.arange(count), indices, [a['yaw'] for a in anchors])
    pitch = np.interp(np.arange(count), indices, [a['pitch'] for a in anchors])
    return [{'sourceFrame': i, 'yaw': float(yaw[i]), 'pitch': float(pitch[i])} for i in range(count)]


def select_tracking_rows(rows, data):
    """Retain every reviewed loop frame, plus the separate neutral still."""
    excluded = set(data.get('excludedFrames', []))
    center = data['canonical']['center']
    return [row for row in rows if row['sourceFrame'] not in excluded and
            (row['sourceFrame'] == center or row['sourceFrame'] >= data['loopStartFrame'])]


def freeze_body(moving, reference, mask):
    if moving.shape != reference.shape or moving.shape[:2] != mask.shape:
        raise ValueError('Head mask and source dimensions must match')
    if not np.isfinite(mask).all() or np.any((mask < 0) | (mask > 1)):
        raise ValueError('Head mask must contain finite coverage between zero and one')
    weight = mask[..., None]
    if moving.shape[-1] != 4:
        return np.rint(moving * weight + reference * (1 - weight)).astype(np.uint8)
    # Blend coverage in premultiplied space so transparent feather edges retain
    # the foreground color instead of acquiring a dark fringe.
    moving_alpha = moving[..., 3:4].astype(np.float32) * weight
    reference_alpha = reference[..., 3:4].astype(np.float32) * (1 - weight)
    alpha = moving_alpha + reference_alpha
    premultiplied = moving[..., :3] * moving_alpha + reference[..., :3] * reference_alpha
    rgb = np.divide(premultiplied, alpha, out=np.zeros_like(premultiplied), where=alpha > 0)
    result = np.rint(np.concatenate([rgb, alpha], axis=-1)).astype(np.uint8)
    result[mask == 0] = reference[mask == 0]
    result[mask == 1] = moving[mask == 1]
    return result


def foreground(rgb, background):
    rgba = matte(rgb, background, tolerance=12, edge_band=3)
    # Keep the connected character; disconnected bright background marks are
    # outside the subject and must not appear over the site's theme color.
    _, labels, stats, _ = cv2.connectedComponentsWithStats((rgba[:, :, 3] > 0).astype(np.uint8), connectivity=8)
    if len(stats) < 2:
        raise ValueError('No foreground character detected')
    label = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    rgba[labels != label] = 0
    return rgba


def export(video, annotations, output, diagnostics, width=576):
    if output.exists() and any(output.iterdir()):
        raise ValueError('Export staging directory must be empty')
    if width <= 0 or width % 16:
        raise ValueError('Export width must preserve integer 16:9 dimensions')
    data = json.loads(annotations.read_text())
    validate_annotations(data)
    if sha(video) != data['source']['sha256']:
        raise ValueError('Video differs from reviewed source hash')
    if set(data['canonical']) != CANONICAL or len(set(data['canonical'].values())) != 9:
        raise ValueError('Nine distinct canonical source frames required')
    capture = cv2.VideoCapture(str(video))
    source = data['source']
    actual = [int(capture.get(k)) for k in (cv2.CAP_PROP_FRAME_WIDTH, cv2.CAP_PROP_FRAME_HEIGHT, cv2.CAP_PROP_FRAME_COUNT)]
    if actual != [source['width'], source['height'], source['frameCount']] or not math.isclose(capture.get(cv2.CAP_PROP_FPS), source['fps']):
        capture.release()
        raise ValueError('Video dimensions or timing differ from reviewed annotations')
    height = width * 9 // 16
    images = []
    try:
        while True:
            ok, bgr = capture.read()
            if not ok:
                break
            images.append(cv2.resize(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB), (width, height), interpolation=cv2.INTER_AREA))
    finally:
        capture.release()
    if len(images) != source['frameCount']:
        raise ValueError('Incomplete source decode')
    rows = interpolate_poses(data['anchors'], len(images))
    for name, index in data['canonical'].items():
        if type(index) is not int or not 0 <= index < len(rows):
            raise ValueError('Canonical source frame outside video')
        rows[index]['name'] = name
    if set(data['canonical'].values()) & set(data.get('excludedFrames', [])):
        raise ValueError('Canonical poses cannot be excluded')
    selected = select_tracking_rows(rows, data)
    if {row.get('name') for row in selected if row.get('name')} != CANONICAL:
        raise ValueError('Loop trimming cannot discard a canonical pose')
    count = len(selected)
    if count * width * height * 4 > 128 * 1024 * 1024:
        raise ValueError('Complete frame sequence exceeds the decoded-image memory budget')
    first = images[data['canonical']['center']]
    background = np.median(np.concatenate([first[:8].reshape(-1, 3), first[-8:, :8].reshape(-1, 3)]), axis=0).astype(int).tolist()
    reference = foreground(first, background)
    region = np.zeros((height, width), np.uint8)
    points = np.rint(np.array(data['headRegion']) * [width - 1, height - 1]).astype(np.int32)
    cv2.fillPoly(region, [points], 1)
    mask = np.clip(cv2.distanceTransform(region, cv2.DIST_L2, 5) / 3, 0, 1)
    output.mkdir(parents=True, exist_ok=True)
    diagnostics.mkdir(parents=True, exist_ok=True)
    frames = []
    hashes = {}
    sheet = Image.new('RGB', (8 * 200, math.ceil(count / 8) * 135), (32, 32, 32))
    draw = ImageDraw.Draw(sheet)
    for slot, row in enumerate(selected):
        rgba = freeze_body(foreground(images[row['sourceFrame']], background), reference, mask)
        if not np.array_equal(rgba[mask == 0], reference[mask == 0]):
            raise ValueError('Stationary reference pixels changed')
        name = row.get('name', f"pose-{row['sourceFrame']:03d}")
        filename = name + '.webp'
        # Lossless encoding preserves identical body pixels across every pose.
        Image.fromarray(rgba).save(output / filename, 'WEBP', lossless=True, method=6, exact=True)
        with Image.open(output / filename) as decoded:
            if not np.array_equal(np.array(decoded), rgba):
                raise ValueError('Encoded frame did not preserve reference pixels')
        hashes[filename] = sha(output / filename)
        frames.append({k: row[k] for k in ('sourceFrame', 'yaw', 'pitch')} | {'id': name, 'src': f'/frames/character-tracking/{filename}'})
        preview = Image.fromarray(rgba).resize((200, 112), Image.Resampling.LANCZOS)
        x, y = (slot % 8) * 200, (slot // 8) * 135
        sheet.paste(preview, (x, y), preview)
        draw.text((x + 2, y + 114), f"{name} / {row['sourceFrame']}", fill='white')
    manifest = {
        'schemaVersion': 1, 'trackingModel': 'pose-field', 'width': width, 'height': height,
        'source': source, 'faceCenter': data['faceCenter'], 'sampledBackgroundRgb': background,
        'canonical': {name: name for name in data['canonical']}, 'frames': frames,
        'bodyReferenceFrame': data['canonical']['center'],
        'loopStartFrame': data['loopStartFrame'],
    }
    (output / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    sheet.save(diagnostics / 'poses-dark.jpg')
    Image.fromarray(reference).save(diagnostics / 'center.png')
    report = {
        'source': str(video), 'sourceSha256': sha(video), 'annotationsSha256': sha(annotations),
        'frameCount': len(frames), 'width': width, 'height': height,
        'transferBytes': sum(p.stat().st_size for p in output.iterdir()),
        'decodedBytes': len(frames) * width * height * 4,
        'assetHashes': hashes, 'bodyPixelsPreserved': True,
        'coverageNote': data['coverageNote'],
        'loopStartFrame': data['loopStartFrame'],
        'excludedFrames': data.get('excludedFrames', []),
    }
    (diagnostics / 'export-report.json').write_text(json.dumps(report, indent=2) + '\n')
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--video', type=Path, required=True)
    parser.add_argument('--annotations', type=Path, default=Path('scripts/character/tracking-poses.json'))
    parser.add_argument('--output', type=Path, default=Path('public/frames/character-tracking'))
    parser.add_argument('--diagnostics', type=Path, default=Path('.cache/character/new-source/export'))
    args = parser.parse_args()
    report = export(args.video, args.annotations, args.output, args.diagnostics)
    print(json.dumps({k: v for k, v in report.items() if k != 'assetHashes'}, indent=2))


if __name__ == '__main__':
    main()
