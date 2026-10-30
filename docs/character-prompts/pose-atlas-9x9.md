# Single-image 9 × 9 head-pose atlas

Attach [the neutral reference image](../../public/frames/character/center.webp) to the image generator, then copy the entire prompt below.

```text
Create one single image containing exactly 81 distinct head poses of the attached reference character, arranged in a strict 9-row × 9-column atlas. Use the attached image as the exact character identity, canonical CENTER pose, composition, framing, lighting, and camera reference.

Output one 16:9 atlas, ideally 6912 × 3888 pixels at native generation resolution if supported. This gives 81 equal 768 × 432 pixel cells, each with full 16:9 framing. Otherwise use the highest native 16:9 output resolution supported. Do not claim that upscaling adds native facial detail. Divide the entire canvas into exactly nine equal-width columns and nine equal-height rows: cell width = canvas width / 9; cell height = canvas height / 9. Place every cell on that exact grid. No borders, gutters, padding, labels, captions, text, numbers, logos, or watermarks. Do not draw visible grid lines.

Every cell is a complete head-and-shoulders frame matching the reference's character scale, placement, crop, and composition. Include the full head and shoulders as shown in the reference; do not crop to the face. Keep the torso, shoulders, clothing, body position, body silhouette, and neck pivot identical and stationary across all 81 cells. Rotate only the head around the same neck pivot, with corresponding natural eye direction. Keep the same exact identity, hairstyle, hair color, skin color, eye color, facial proportions, neutral closed-mouth expression, and eye openness in every cell. No blinking, squinting, smiles, mouth movement, expression changes, outfit changes, hair changes, body rotation, shoulder rotation, or changes in body position.

Keep the same camera, focal length, framing, scale, lighting, and focus across all cells. Keep head roll at 0°. Render actual three-dimensional views of the same head: facial features, visible ear, silhouette, and occlusion must correspond naturally to the requested yaw and pitch. Do not fake head rotation by tilting, skewing, stretching, or applying perspective to a flat copy of the reference picture. No camera movement, zoom, camera-angle changes, or alternate character designs.

Use image coordinates, referring to the viewer's image rather than the character's left and right. Negative yaw turns toward image-left; positive yaw turns toward image-right. Negative pitch looks upward; positive pitch looks downward. Yaw 0° and pitch 0° are the reference's canonical CENTER pose.

Columns from image-left to image-right set yaw:
column 1 = -24°
column 2 = -18°
column 3 = -12°
column 4 = -6°
column 5 = 0°
column 6 = +6°
column 7 = +12°
column 8 = +18°
column 9 = +24°

Rows from top to bottom set pitch:
row 1 = -16°
row 2 = -12°
row 3 = -8°
row 4 = -4°
row 5 = 0°
row 6 = +4°
row 7 = +8°
row 8 = +12°
row 9 = +16°

Each cell combines BOTH its row's pitch and its column's yaw. For row r and column c, using 1-based indices, yaw = (c - 5) × 6° and pitch = (r - 5) × 4°. Populate every one of these 81 unique combinations, including the interior combinations. For example: row 1 column 1 is yaw -24°, pitch -16°; row 1 column 9 is yaw +24°, pitch -16°; row 9 column 1 is yaw -24°, pitch +16°; row 9 column 9 is yaw +24°, pitch +16°. Row 5 column 5 must match the attached reference's exact canonical CENTER pose, identity, expression, eyes, body, and framing.

This is a spatial matrix of independent still poses, not a transition sequence, storyboard, circular perimeter, or set of repeated copies. Do not omit cells, duplicate poses, insert extra poses, or substitute a yaw-only sweep for the combined yaw-and-pitch grid.

Use a perfectly uniform opaque background of RGB (240, 240, 239), hex #F0F0EF, in every cell. Keep the background flat and seamless across the atlas, with no gradient, texture, shadow on the background, or illumination variation. Keep character lighting stationary and edges crisp. No motion blur, crossfades, morphing, or blended intermediate faces. Deliver only the single complete 81-pose atlas image.
```

One atlas may reduce variation between separate generations, but it does not guarantee consistent identity, exact angles, or equal grid geometry. The requested resolution may exceed the generator's native limits; at lower resolutions, individual faces can become too small for useful crops.

Inspect all 81 actual cells before cropping or preprocessing. Check the center against the reference, body and framing consistency, cell geometry, and distinct dense coverage of both yaw and pitch. These are discrete poses; an atlas does not guarantee an ultrasmooth animation between them.
