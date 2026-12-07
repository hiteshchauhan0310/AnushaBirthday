# Design system

**Read:** an intimate luxury film for one person. Dark theme only (it lives in the dark). Dials: variance 8, motion 7, density 3.

## Palette
Midnight `#07040a`, burgundy `#3d0c1a / #5c0f22`, champagne gold `#d8b878 / #ecd7a6`, ivory `#f1e7d6`, muted rose `#b98a92`, violet `#8e7ab5` (accent in tunnel, prism and violet cards only). Each scene weights them differently: cake = warm candlelight on wine; tunnel = gold dust in black; theatre = velvet and brass; memories = chapter-tinted dark; letter = quiet lamp-lit paper; finale = indigo night, gold light.

## Type
Cormorant Garamond for display and reading (serif justified: this is a luxury / manuscript register, and the letter is literally a letter). DM Sans for UI, tracked uppercase at 0.2em+. Emphasis is italic of the same family. Descenders get `padding-bottom` reserve. Fonts are self-hosted via Fontsource.

## Shape
Frames, buttons, inputs: 2px radius. Collectible cards (16px) and the wax seal are physical objects and keep their own curves.

## Motion (one engine per element)
- **GSAP**: camera and scene timelines (plain `rig` numbers), ScrollTrigger pins and scrubs.
- **Anime.js v4**: typographic reveals (glyph and word stagger).
- **CSS**: card flip, hover, button feedback.
- **R3F frame loop**: shaders (flame, light shafts, particles), fireworks.
All motion animates transform / opacity (or shader uniforms). Timelines return `kill()`; effects clean up. Reduced motion collapses to short fades.

## Interaction principles
No autoplay with sound. Mic only after a click, with tap fallback always visible. Scroll is never hijacked on touch; the intro is gated by interaction and has "Skip intro".

## z-index scale
base 1, HUD 70, modal 90, grain 95, gate 100.

## Performance tiers (`utils/env.ts`)
Mobile: DPR 1-1.5, no DoF, no reflector, half particles, lower-poly curtains. Heavy scenes are lazy chunks; the finale canvas mounts only near the viewport; the intro canvas unmounts once off-screen.
