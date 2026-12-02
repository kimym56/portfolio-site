# Circular head tracking: medium

Attach [the neutral reference image](../../../public/frames/character-circular/center.webp) to the video generator, then copy the entire prompt below. Generate this as a separate clip using the same reference and settings as the other strengths.

```text
Create one continuous 8-second reference video for extracting frames for an interactive cursor-following portrait. Movement strength: medium. Maximum horizontal head turn: ±14 degrees. Maximum vertical head turn: ±8 degrees.

GAZE ALIGNMENT
The eyes look in the same world-space direction that the face and nose point. When the head turns toward image-right, the gaze turns toward image-right; when it turns toward image-left, the gaze turns toward image-left. When the head looks up or down, the gaze follows up or down. Do not maintain eye contact with the camera while the head turns away. Do not counter-rotate the eyeballs to keep looking at the viewer. Keep both eyes naturally aligned with the head's forward direction, with normal pupil placement and no independent wandering, crossing, or exaggerated eye rolling. Camera eye contact occurs only when the head returns to neutral.

REFERENCE, FRAMING, AND SCALE LOCK
Treat the attached ORIGINAL neutral image as the authoritative visual reference, not as loose inspiration. Use that same original image for every clip; do not reinterpret or redesign the character. Change only the requested head orientation and coordinated eye direction. The reference specifies the neutral composition and appearance; the circular clip still begins in its prescribed upward-looking pose, not in a neutral hold.

Use the entire reference canvas, including its empty margins. The original reference is 640 × 360; map its full canvas uniformly to 1920 × 1080 at exactly 3× scale. Do not crop the reference, auto-fit the subject, add padding, stretch an axis, or change the camera distance. Preserve perspective, lens appearance, head-to-body proportions, neck length, shoulder width, and the exact lower-edge torso crop. No push-in, pull-out, reframing, stabilization crop, or automatic subject resizing.

Measured neutral-composition targets from the reference's visible silhouette (alpha ≥ 128): left boundary x = 17.66% of frame width; right boundary x = 82.19%; top of hair y = 7.22% of frame height; bottom of the visible torso y = 100%, cropped by the bottom frame edge. The visible character spans approximately 64.53% of frame width and 92.78% of frame height. In a 1920 × 1080 output, the neutral bounds correspond approximately to x = 339–1578 pixels and y = 78–1080 pixels. These are neutral-reference framing targets, not a requirement to stretch or rescale the moving head to fit a fixed box. Small natural silhouette changes from head rotation are allowed; torso, shoulder placement, overall scale, and camera remain fixed.

COLOR AND MATERIAL LOCK
Preserve the reference's exact skin tone, hair color, iris color, lip color, jacket color, shirt color, material texture, and rendered style. Match their hue, saturation, and brightness to the original reference. Do not substitute a warmer, cooler, lighter, darker, more saturated, or more contrasty interpretation. Preserve the same light direction, light softness, intensity, highlights, shadow character, ambient illumination, and material reflectance. Natural shading changes caused by the requested head rotation are allowed, but illumination and material colors do not change.

Target standard sRGB / Rec.709 appearance with the same color handling for every output. Keep exposure, white balance, contrast, saturation, and tone mapping fixed for the entire clip and across all strengths. Disable automatic exposure, automatic white balance, dynamic contrast, beauty filters, relighting, style presets, cinematic grading, and HDR treatment when those controls are available. Do not introduce temporal brightness shifts, flicker, color breathing, skin smoothing, or changing hair and clothing highlights unrelated to the head pose.

The full background is a uniform, opaque RGB (240, 240, 239), hex #F0F0EF. Do not interpret transparent areas in the reference as black surroundings or black lighting. Use the specified background behind the character, without a gradient, vignette, texture, horizon, environmental details, or cast background shadow. Keep character-edge colors consistent with the reference; do not add a colored outline or halo.

OUTPUT AND CROSS-CLIP CONSISTENCY
Use the same generator, exact model version, original reference, reference strength, style settings, output resolution, and frame rate for every strength and neutral capture. Target 1920 × 1080, 16:9, 24 fps for every video. If these settings cannot be selected, use the same available settings for all clips. Preserve the original reference's appearance instead of inventing detail through enhancement. The only intended differences between the mild, medium, and full clips are their specified head-turn amplitudes.

Preserve the attached reference character's identity, hairstyle, clothing, proportions, and neutral closed-mouth expression. Use a locked front-facing camera, fixed framing, constant lighting, and a uniform opaque background of RGB (240, 240, 239) suitable for removal. Output a full 16:9 frame at 1920 × 1080, at 24 fps. Keep the character's size, placement, and crop identical to the reference. Keep the torso and shoulders stationary.

Only the head and eyes move, following an imaginary target traveling clockwise around a circle centered on the camera lens. All directions are from the viewer's perspective: right means image-right, left means image-left, up means looking upward, and down means looking downward. This is a small head-and-gaze tracking motion, not a full rotation of the character.

Begin looking toward 12 o'clock. Follow the target continuously through upper-right, right, lower-right, down, lower-left, left, upper-left, and return to exactly the starting pose. Complete one revolution in eight seconds at constant target angular speed. Move through every intermediate orientation without pose jumps.

Direction timing:
0 seconds: up, horizontal turn 0 degrees, vertical turn 8 degrees upward.
1 second: upper-right.
2 seconds: right, horizontal turn 14 degrees toward image-right, vertical turn 0 degrees.
3 seconds: lower-right.
4 seconds: down, horizontal turn 0 degrees, vertical turn 8 degrees downward.
5 seconds: lower-left.
6 seconds: left, horizontal turn 14 degrees toward image-left, vertical turn 0 degrees.
7 seconds: upper-left.
8 seconds: up, exactly matching the initial pose.

Vary horizontal and vertical head orientation smoothly together, following an elliptical path in head-orientation space within the specified limits. Do not exaggerate diagonal poses beyond those limits.

Make this a seamless cyclic motion: head orientation, gaze, expression, body position, lighting, and motion speed must match across the loop boundary. Maintain continuous movement through the boundary without stopping, holding, accelerating, or easing. Do not insert a neutral pose at the beginning or end of this circular clip.

Use subtle, natural head turns and coordinated eye movement. No full-body rotation, sideways head roll, blinking, talking, breathing motion, shoulder motion, camera movement, zoom, cuts, crossfades, morphing, motion blur, appearance changes, text, or logos. Every frame must be sharp enough for independent image extraction.
```
