# Fixed-pitch sweep: level, neither upward nor downward

Attach [the neutral reference image](../../public/frames/character/center.webp) to the video generator, then copy the entire prompt below. This clip targets pitch 0°.

```text
Create one continuous 8-second video using the attached neutral reference image as the exact character, composition, and neutral-pose reference. This is a controlled pose-capture video for a dense two-dimensional head-orientation frame library, including intermediate interior poses.

Output: full 16:9 frame, 1920 × 1080, at the highest native frame rate available. Use a perfectly uniform, opaque background of RGB (240, 240, 239) across the full frame behind the character. Keep the exact character size, placement, crop, lighting, clothing, and camera framing of the reference. Do not reframe or crop to the face.

Maintain the same identity, facial proportions, hair, skin, eyes, and neutral closed-mouth expression throughout. Keep the torso, shoulders, clothing, body position, and body silhouette absolutely fixed. Only the head orientation and eyes may move; the eyes should follow the head's viewing direction naturally. No blinking, eyelid transitions, mouth movement, smiles, breathing, body motion, shoulder motion, camera movement, zoom, roll, text, logos, motion blur, crossfades, or morphing. Keep lighting and focus constant, with crisp individual frames.

Use image coordinates: negative yaw turns toward image-left; positive yaw turns toward image-right. Negative pitch looks upward; positive pitch looks downward. These directions refer to the viewer's image, not the character's left and right. Yaw 0° and pitch 0° mean the exact neutral reference pose. Keep head roll at 0° throughout.

The fixed pitch for the horizontal sweep is 0°: look level, neither upward nor downward. Hold that exact pitch through the entire horizontal sweep from 1.0 to 6.5 seconds. Move continuously through every intermediate orientation, without pose jumps. The timings and angles below are generation targets.

Timeline:
0.0–0.5 seconds: Hold the exact neutral reference pose, yaw 0°, pitch 0°, with neutral closed mouth and open eyes.
0.5–1.0 seconds: Smoothly move pitch from 0° to 0° (level, neither upward nor downward), keeping yaw at 0°. For pitch 0°, remain level.
1.0–2.0 seconds: Smoothly turn yaw from 0° to −24° toward image-left, keeping pitch fixed at 0° (level, neither upward nor downward).
2.0–5.5 seconds: Sweep yaw continuously from −24° at image-left through 0° to +24° at image-right, at nearly constant angular speed, keeping pitch fixed at 0° (level, neither upward nor downward). Capture all intermediate orientations clearly.
5.5–6.5 seconds: Smoothly return yaw from +24° to 0°, keeping pitch fixed at 0° (level, neither upward nor downward).
6.5–7.0 seconds: Smoothly return pitch from 0° (level, neither upward nor downward) to 0°, keeping yaw at 0°. For pitch 0°, remain level.
7.0–8.0 seconds: Hold the exact original neutral reference pose, yaw 0°, pitch 0°. Match the initial reference's face, eyes, expression, head position, shoulders, clothing, framing, and background exactly.

Produce a single continuous shot. Do not invent cuts, transitions, changes of expression, or alternate camera views.
```
