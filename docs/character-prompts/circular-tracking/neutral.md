# Neutral head-tracking reference

Attach [the neutral reference image](../../../public/frames/character-circular/center.webp) to the generator, then copy the entire prompt below. Use the same reference and settings as the three circular clips. Reuse the existing neutral image directly whenever possible; this prompt is only for a required new neutral capture.

```text
Create a neutral reference portrait for an interactive cursor-following character, using the attached image as the exact character, composition, and pose reference.

REFERENCE, FRAMING, AND SCALE LOCK
Treat the attached ORIGINAL neutral image as the authoritative visual reference, not as loose inspiration. Use that same original image for every clip; do not reinterpret or redesign the character. Change only the requested head orientation and coordinated eye direction. The output must match the original neutral pose and composition exactly.

Use the entire reference canvas, including its empty margins. The original reference is 640 × 360; map its full canvas uniformly to 1920 × 1080 at exactly 3× scale. Do not crop the reference, auto-fit the subject, add padding, stretch an axis, or change the camera distance. Preserve perspective, lens appearance, head-to-body proportions, neck length, shoulder width, and the exact lower-edge torso crop. No push-in, pull-out, reframing, stabilization crop, or automatic subject resizing.

Measured neutral-composition targets from the reference's visible silhouette (alpha ≥ 128): left boundary x = 17.66% of frame width; right boundary x = 82.19%; top of hair y = 7.22% of frame height; bottom of the visible torso y = 100%, cropped by the bottom frame edge. The visible character spans approximately 64.53% of frame width and 92.78% of frame height. In a 1920 × 1080 output, the neutral bounds correspond approximately to x = 339–1578 pixels and y = 78–1080 pixels. These are neutral-reference framing targets, not a requirement to stretch or rescale the moving head to fit a fixed box. Small natural silhouette changes from head rotation are allowed; torso, shoulder placement, overall scale, and camera remain fixed.

COLOR AND MATERIAL LOCK
Preserve the reference's exact skin tone, hair color, iris color, lip color, jacket color, shirt color, material texture, and rendered style. Match their hue, saturation, and brightness to the original reference. Do not substitute a warmer, cooler, lighter, darker, more saturated, or more contrasty interpretation. Preserve the same light direction, light softness, intensity, highlights, shadow character, ambient illumination, and material reflectance. Natural shading changes caused by the requested head rotation are allowed, but illumination and material colors do not change.

Target standard sRGB / Rec.709 appearance with the same color handling for every output. Keep exposure, white balance, contrast, saturation, and tone mapping fixed for the entire clip and across all strengths. Disable automatic exposure, automatic white balance, dynamic contrast, beauty filters, relighting, style presets, cinematic grading, and HDR treatment when those controls are available. Do not introduce temporal brightness shifts, flicker, color breathing, skin smoothing, or changing hair and clothing highlights unrelated to the head pose.

The full background is a uniform, opaque RGB (240, 240, 239), hex #F0F0EF. Do not interpret transparent areas in the reference as black surroundings or black lighting. Use the specified background behind the character, without a gradient, vignette, texture, horizon, environmental details, or cast background shadow. Keep character-edge colors consistent with the reference; do not add a colored outline or halo.

OUTPUT AND CROSS-CLIP CONSISTENCY
Use the same generator, exact model version, original reference, reference strength, style settings, output resolution, and frame rate for every strength and neutral capture. Target 1920 × 1080, 16:9, 24 fps for every video. If these settings cannot be selected, use the same available settings for all clips. Preserve the original reference's appearance instead of inventing detail through enhancement. The only intended differences between the mild, medium, and full clips are their specified head-turn amplitudes.

Preserve the reference character's identity, hairstyle, clothing, proportions, and neutral closed-mouth expression. The character looks directly into the camera lens with horizontal head turn 0 degrees, vertical head turn 0 degrees, and sideways head roll 0 degrees. Keep both eyes open and naturally aligned toward the lens.

Match the circular tracking clips exactly: locked front-facing camera, fixed framing, constant lighting, identical character size, placement, crop, torso, shoulders, and clothing. Use a full 16:9 frame at 1920 × 1080 and a perfectly uniform opaque background of RGB (240, 240, 239) suitable for removal. Do not crop or reframe to the face.

Produce one crisp still image. No head movement, body movement, expression changes, blinking, talking, motion blur, appearance changes, text, or logos.

If the tool only generates video, hold this exact neutral pose throughout the entire clip with no movement or changes, so a sharp neutral frame can be extracted.
```
