# One-shot circular head-and-eye tracking

Attach [the original neutral image](../../../public/frames/character-circular/center.webp) as the single start image. Set the generation controls to **16:9 landscape** and the supported **10-second duration**. Submit the entire block below once. The prompt describes continuous motion without timestamps, equations, or a pose table.

```text
Create one uninterrupted landscape animation from the supplied image. Use the image as the exact starting frame. Keep the full 16:9 composition, including the empty space on both sides of the character. Use a supported landscape resolution such as 1920 × 1080 or 1280 × 720. Keep the camera completely still and preserve the character's original size, position, proportions, colors, materials, lighting, and background throughout.

Animate only the head and eyes. The shoulders, torso, arms, clothing, collar, and base of the neck remain completely motionless in their original positions, as though the body were a still photograph. The shoulders must not rise, drop, rotate, sway, shrug, or follow the head. There is no breathing motion, body balancing, clothing movement, or camera movement. The head turns around its fixed neck joint; the character does not lean or move across the frame.

Starting from the original forward-looking neutral pose, the character tracks an unseen point traveling clockwise around a circle in front of the camera. The head and eyes follow that point together. Make THREE COMPLETE CIRCLES: a small circle, a medium circle, and a larger circle. Each circle goes all the way around, covering every direction, with a fixed movement strength throughout that revolution.

For the small circle, first look slightly upward. Then smoothly look upper-right, right, lower-right, down, lower-left, left, upper-left, and upward again. Complete this entire clockwise route without reversing or skipping a direction. Once the small circle closes, widen the movement and repeat the entire route for the medium circle. Once the medium circle closes, widen again and repeat the entire route for the larger circle. Each revolution must include both sides, the top, the bottom, and all four diagonals. Move continuously through the directions with a steady, brisk pace, not as separate held poses. The larger circle uses clearer head turns while remaining comfortable and natural. After completing the last circle, smoothly return to the exact original neutral pose.

The eyes always look in the direction that the face and nose point. When the head looks right, both eyes look right; when the head looks left, both eyes look left. Upward and downward head turns have matching upward and downward gaze. The eyes do not stay focused on the camera while the head turns away. Keep the gaze naturally aligned with the turned face, without independent glances, crossed eyes, or exaggerated eye rolling. Return to camera eye contact only when the head returns to neutral. Right and left refer to the viewer's image-right and image-left.

These are circular looking movements, not a full spin of the head or body. Keep sideways head roll absent. Maintain the same open eyes and neutral closed-mouth expression. Preserve the original hair, skin, iris, lip, jacket, and shirt colors without changes in brightness, saturation, or lighting. Keep every frame sharp. No blinking, talking, cuts, scene transitions, zoom, reframing, motion blur, visible target, text, or logos. All three circles and the neutral start and finish belong to this single continuous shot.
```

If the generator needs an opaque start image, prepare the same reference on the approved uniform background, RGB (240, 240, 239), through its image preparation controls. Preserve the full canvas and reuse that exact prepared image.

Removing the timing table may make the intended action easier to interpret, but it does not guarantee adherence. Review all three complete circles, coordinated gaze, stationary shoulders, and consistent appearance before extracting frames. Use actual reviewed poses for frame labels, not assumed movement or elapsed time.
