# Head-and-gaze alignment check

Use this diagnostic capture before trying the multi-circle sequence again. Attach the same [original neutral image](../../../public/frames/character-circular/center.webp) as the literal first frame. Select 16:9 landscape and a supported duration up to 10 seconds in the tool. This checks one horizontal head turn, not complete cursor-tracking pose coverage.

```text
Animate the supplied image as one continuous 16:9 landscape shot. Preserve the full image canvas, character identity, size, colors, lighting, clothing, and background. Keep the camera, torso, and shoulders still.

Begin in the original neutral pose. Gently turn the head toward image-right, then smoothly return to the original neutral pose. Only one modest head turn and return; no circles or other movements.

The gaze turns with the head. While the face and nose point toward image-right, both eyes also look toward image-right, straight ahead relative to the turned face. The character stops looking at the camera during the turn. Do not counter-rotate the eyeballs to maintain eye contact with the viewer. Keep normal pupil placement and both eyes aligned; no sideways eye glance independent of the head. Look at the camera again only when the head returns to neutral.

Keep the neutral closed-mouth expression. No blinking, talking, head roll, body movement, zoom, reframing, cuts, relighting, motion blur, or appearance changes. Capture clear intermediate poses.
```

## What to check

Watch the turn frame by frame. The gaze should follow the face's forward direction, rather than remain fixed on the camera. Pupil movement within the eye openings can be small when eyes remain aligned with the turning head; large pupil shifts are not required evidence of correct gaze. Also check that both eyes remain naturally aligned and that eye shape and iris appearance remain consistent.

If this simple capture still has camera-locked eyes or distorted eye movement, adding a longer storyboard is unlikely to solve that behavior. Use a generator with explicit gaze or motion controls, or a rigged character with head and gaze coordinated, before producing the full pose library. Do not export a failed check as approved tracking assets.
