# One-shot character capture

Use [the rewritten one-shot prompt](combined-video.md). Attach the same [original neutral image](../../../public/frames/character-circular/center.webp) as the single start image and submit the entire prompt block once.

Set the tool controls to **16:9 landscape** and its supported **10-second duration**. Use a supported landscape resolution such as 1920 × 1080 or 1280 × 720, preserving the full reference canvas.

The prompt describes one continuous action: neutral → complete small clockwise circle → complete medium clockwise circle → complete larger clockwise circle → neutral. It contains no timestamps, equations, numerical head angles, or pose tables. Head and eyes move together; shoulders, torso, arms, clothing, and camera remain fixed.

Review the actual video for complete directional coverage, aligned gaze, stationary shoulders, consistent appearance, and correct exported aspect ratio. Natural-language instructions still do not guarantee the model follows the motion. Label extracted frames from reviewed poses rather than assumed timing.
