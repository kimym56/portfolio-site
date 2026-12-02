"""Pack existing character frames as a shared base and native-resolution head patches."""

import argparse
import hashlib
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image


def pack(source_manifest: Path, output: Path, quality=95):
    if output.exists() and any(output.iterdir()):
        raise ValueError('Export destination must be empty')
    if quality is not None and (type(quality) is not int or not 1 <= quality <= 100):
        raise ValueError('Quality must be 1–100 or lossless')
    source_bytes = source_manifest.read_bytes()
    source = json.loads(source_bytes)
    public = source_manifest.resolve().parents[2]
    width, height = source['width'], source['height']
    frames = source['frames']
    if not frames or len({f['id'] for f in frames}) != len(frames):
        raise ValueError('Frame IDs must be nonempty and unique')
    images = {}
    paths = {}
    for frame in frames:
        src = frame['src']
        path = (public / src.lstrip('/')).resolve()
        if not src.startswith('/') or not path.is_relative_to(public) or not path.is_file():
            raise ValueError('Frame source must be an existing public asset')
        with Image.open(path) as image:
            if image.size != (width, height):
                raise ValueError('Every frame must have the declared dimensions')
            images[frame['id']] = np.array(image.convert('RGBA'))
        paths[frame['id']] = path
    center = source['canonical']['center']
    if center not in images or len(images) < 2:
        raise ValueError('A center and directional frames are required')
    base = images[center]
    changed = np.any(np.stack([pixels != base for pixels in images.values()]), axis=(0, 3))
    ys, xs = np.where(changed)
    if not len(xs):
        raise ValueError('Directional frames must contain changing pixels')
    # Include a shared reference border so image filtering never meets a hard crop edge.
    x, y = max(0, int(xs.min()) - 2), max(0, int(ys.min()) - 2)
    right, bottom = min(width, int(xs.max()) + 3), min(height, int(ys.max()) + 3)
    w, h = right - x, bottom - y
    directional = [f for f in frames if f['id'] != center]
    blobs = {'center.webp': paths[center].read_bytes()}
    atlases, entries = [], []
    for start in range(0, len(directional), 48):
        group = directional[start:start + 48]
        cols = min(8, len(group))
        gutter = 2
        cell_w, cell_h = w + gutter * 2, h + gutter * 2
        atlas = Image.new('RGBA', (cols * cell_w, ((len(group) + cols - 1) // cols) * cell_h))
        atlas_id = f'atlas-{len(atlases)}'
        for index, frame in enumerate(group):
            patch = images[frame['id']][y:bottom, x:right]
            # Duplicated edge texels isolate compression/filtering at cell boundaries.
            padded = np.pad(patch, ((gutter, gutter), (gutter, gutter), (0, 0)), mode='edge')
            sx, sy = index % cols * cell_w, index // cols * cell_h
            atlas.paste(Image.fromarray(padded), (sx, sy))
            entries.append({'id': frame['id'], 'atlasId': atlas_id, 'sx': sx + gutter, 'sy': sy + gutter})
        encoded = io.BytesIO()
        atlas.save(encoded, 'WEBP', lossless=quality is None, quality=quality or 100,
                   method=6, exact=True, alpha_quality=100)
        blobs[f'{atlas_id}.webp'] = encoded.getvalue()
        atlases.append({'id': atlas_id, 'width': atlas.width, 'height': atlas.height})
    digest = hashlib.sha256()
    for name, data in sorted(blobs.items()):
        digest.update(name.encode())
        digest.update(data)
    version = digest.hexdigest()[:20]
    prefix = f'/frames/character-tracking-packed/{version}'
    result = {
        'schemaVersion': 1,
        'sourceManifestSha256': hashlib.sha256(source_bytes).hexdigest(),
        'width': width, 'height': height,
        'base': {'src': f'{prefix}/center.webp', 'width': width, 'height': height},
        'patch': {'x': x, 'y': y, 'width': w, 'height': h},
        'atlases': [{**a, 'src': f"{prefix}/{a['id']}.webp"} for a in atlases],
        'frames': entries,
    }
    # Verify encoded inventory before publishing any output, including alpha replacement.
    decoded = {a['id']: np.array(Image.open(io.BytesIO(blobs[f"{a['id']}.webp"])).convert('RGBA')) for a in atlases}
    for entry in entries:
        reconstructed = base.copy()
        sx, sy = entry['sx'], entry['sy']
        reconstructed[y:bottom, x:right] = decoded[entry['atlasId']][sy:sy+h, sx:sx+w]
        original = images[entry['id']]
        if not np.array_equal(reconstructed[..., 3], original[..., 3]):
            raise ValueError('Encoding changed transparency')
        if quality is None and not np.array_equal(reconstructed, original):
            raise ValueError('Lossless reconstruction differs from source pixels')
    version_dir = output / version
    version_dir.mkdir(parents=True)
    for name, data in blobs.items():
        (version_dir / name).write_bytes(data)
    (output / 'manifest.json').write_text(json.dumps(result, indent=2) + '\n')
    report = {
        'encoding': 'lossless' if quality is None else f'WebP quality {quality}',
        'frameCount': len(frames), 'transferBytes': sum(map(len, blobs.values())),
        'decodedBytes': base.nbytes + sum(a.size for a in decoded.values()),
        'sourceBytes': sum(path.stat().st_size for path in paths.values()),
        'patch': result['patch'], 'version': version,
        'assetHashes': {name: hashlib.sha256(data).hexdigest() for name, data in blobs.items()},
    }
    (output / 'report.json').write_text(json.dumps(report, indent=2) + '\n')
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=Path('public/frames/character-tracking/manifest.json'))
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--quality', type=int, default=95)
    parser.add_argument('--lossless', action='store_true')
    args = parser.parse_args()
    pack(args.source, args.output, quality=None if args.lossless else args.quality)
    print((args.output / 'report.json').read_text())
