# Geist Sans Typography Design

## Scope

Replace the portfolio’s current Manrope body font and Cormorant Garamond display font with Geist Sans across the entire site.

## Approach

Use `Geist` from `next/font/google` in `app/layout.tsx`. Assign the loaded font’s CSS variable to both existing typography roles (`--font-regular` and `--font-bold`) so current component styles continue to work without selector-by-selector changes.

Remove the Cormorant Garamond font configuration and preserve the existing CSS fallbacks and typography sizing.

## Verification

Run the typography unit test and a production build to confirm the font variables and application remain valid.
