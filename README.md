# ANUSHA: a cinematic birthday experience

React + Vite + TypeScript + Tailwind v4, Three.js via React Three Fiber, GSAP + ScrollTrigger, Lenis, Anime.js v4.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build to dist/
npm run preview
npm run media      # photos, videos, video posters and the voice note from ./media into public/memories
```

Dev shortcuts: `?skip` jumps past the intro; `?skip=cards` (or `memories`, `letter`, `finale`) jumps to a scene; `?demoVoice` (dev only) attaches a synthesised voice note to the first two memories so audio ducking can be tried.

## Deploy

`npm run build`, then upload `dist/` to any static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages). No server required. Microphone access needs HTTPS (or localhost).

## Structure

```
src/
  data/        siteConfig, memories, chapters, audioConfig   <- everything you edit
  scenes/      Opening (cake, tunnel, theatre), Memories, Collectible, Letter, Finale
  components/  3d/, audio/, cards/, typography/, ui/
  utils/       store, rig (shared 3D state), scroll (Lenis+GSAP), env, validateMedia
```

## Notes

- Blender is not required: all 3D (cake, candles, curtains, stage) is procedural Three.js geometry with PBR materials, so there are no GLB downloads and the first paint is fast. `public/models` and `public/textures` are ready if you later export GLBs.
- Audio always starts from the "Enter experience" click (browser autoplay rules). "Continue without sound" is offered.
- Respects `prefers-reduced-motion`; falls back to DOM-only flow if WebGL is unavailable; mobile gets lower DPR, no depth-of-field, fewer particles, no reflections.

See `DESIGN.md`, `MEDIA_GUIDE.md`, and `TEST_LOG.md`.
