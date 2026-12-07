# Browser test record (Playwright CLI, Chromium, headless, software WebGL)

Dev server: `npm run dev`. Viewport 1440x900 unless noted. "Pass" means observed in a real browser session; screenshots live in `shots/`.

| # | Check | Result |
|---|---|---|
| 1 | Initial loading, gate, preloader | Pass. Gate renders, button enables once fonts/photos/3D chunk load |
| 2 | Enter experience | Pass. Audio unlocked, music pad starts, intro begins |
| 3 | Candle countdown (3-2-1) and prompt | Pass |
| 4 | Candle extinguish (tap) | Pass. Flicker, smoke, embers, then darkness |
| 5 | Microphone denial | Pass (390x844). Shows "No microphone, no problem." and a primary "Blow the candles" button |
| 6 | Tap-to-blow fallback | Pass |
| 7 | Darkness / tunnel / light expansion | Pass |
| 8 | Theatre curtains open, stage, text, Continue | Pass (lighting tuned after first review) |
| 9 | Memory film, chapter pins, viewer | Pass |
| 12-14 | Card tilt, flip, deck | Pass (foil intensity reduced after review) |
| 15 | Letter reveal | Pass |
| 16 | Finale | Pass after fixing a NaN in firework fade that blanked the bloom pass |
| 11 | Audio ducking | Pass. Duck gain 1.0 -> 0.28 (music 18% -> ~5%) while a voice note plays, tokens released and gain restored on end (measured via Web Audio gain values, dev `?demoVoice`) |
| 17 | Replay | Not exercised in a browser run; wired to store reset |

Console: 0 errors. Warnings: three.js deprecation notices only.
Network: all 27 configured media files resolve (reported by `validateMedia`).

## Bugs found and fixed during testing
- Depth-of-field used normalised focus and blurred the whole cake: switched to world-unit focus.
- Theatre camera too close (proscenium outside frame) and stage nearly black: camera, lights and curtain albedo retuned.
- Sky dome culled by mirrored scale: removed.
- Fireworks: `pow(negative, 1.4)` produced NaN, bloom spread it across the frame (canvas rendered black). Clamped.
- Progress rail never wired because scenes are lazy: now waits for all anchors.
- Foils washed out card photographs: opacity reduced; strength rises on hover.

## Viewports exercised
1440x900 (full flow, screenshots), 390x844 (cake, mic denial, theatre, cards, finale; scrollWidth == clientWidth, no horizontal overflow).

## Not yet verified (please check on your hardware)
- 1920x1080 and 768x1024 screenshots
- Video playback and the voice-note visualiser with real files
- Real breath detection with a physical microphone (threshold is in `audioConfig.blow`; tune if too sensitive or too stubborn)
- Replay button end-to-end
- Real-device frame rate on phones (headless software rendering ran 26-54 fps)
- Mobile Safari specifics (audio unlock, 100dvh)

## Second pass (polish)
Added 12 photos and 1 video from `media/` (photo-19 to photo-30, video-10 = `Hitesh.mp4`, placed in Beautiful Chaos; move it in `memories.ts` if it belongs elsewhere). Added: cake stand, piped buttercream with bump-mapped texture, velvet runner with petals and gold flecks, flame halos, layered triptych in the film, typographic interlude, voice scene (hidden until a voice note exists), stronger easing curves, compositor-only selective-focus veil, gate entrance choreography, stage-to-film seam. Checked in 1440x900: cake, triptych, interlude. Not re-run after this pass: mobile, replay, theatre.

## Third pass (storytelling redesign)
- Voice note: `Hitesh.mp4` is audio-only (2:20, AAC). The media script now detects picture-less mp4s as audio, converts to `voice-01.mp3`, and the "Listen" scene appears. Removed it from the video list.
- Audio flow verified in a browser: music-box Happy Birthday (about 14s) -> note starts -> soothing bed ('voice' track) under it at about 5% -> main score restored afterwards. Found and fixed a bug where a scroll trigger swapped the score mid-note (music changes now wait while a note is live).
- Visual checks at 1440x900: backdrop of her photos (low opacity, crossfading per chapter) with cursor lens, hover states, written captions, voice scene. At 390x844: voice scene and film frame, no horizontal overflow.
- Not verified: listening to the real recording end to end on speakers, iPhone Safari, replay.

## Live browser test (headed Chrome via Playwright CLI, full run)
Run end to end on http://localhost:5173/ with real clicks and timed polling.

| Step | Result |
|---|---|
| Gate, preload, Enter experience | Pass. Audio unlocks, music starts |
| Captions, 3-2-1 countdown, blow prompt | Pass (timed: caption 3s, countdown ~12s, prompt ~15s, waits for the user) |
| Tap to blow -> darkness -> flash -> theatre -> two lines -> Continue | Pass |
| Continue / Skip intro glide to the film | **Bug found, fixed**: glide stalled at 540px because ScrollTrigger.refresh interrupted it, and it fired before lazy scenes existed. Now waits for `storyReady` |
| Film, backdrop photos, captions | Pass |
| Memory viewer: open, next, Escape | Pass |
| Cards: flip, enlarge, close | Pass. Prism foil too strong on hover: reduced |
| Video play, poster, controls, replay, ducking | Pass |
| Scroll jump to video frames | **Bug found, fixed**: `e.currentTarget` read inside a setState updater (null) threw in CinemaVideo and crashed the whole film scene (React removeChild errors). Fixed |
| Letter opens and types the new text; rail tracks it | Pass (rail fixed to rewire after scenes mount) |
| Finale, then Watch it again | Pass. Returns to the cake at scrollY 0 |
| Caption width in cake/theatre | **Bug found, fixed**: `ch` units resolved against 16px body font, wrapping to 4 narrow lines |
| Console | 0 errors after fixes |

Still not verified: real GPU smoothness (headless runs software WebGL), real microphone blowing, iPhone Safari, listening to the voice note on speakers.

## Mobile responsive pass (Pixel emulation with touch, 360x732; plus 844x390 landscape and 768x1024 tablet)
- Pass, no horizontal overflow at any size: gate, cake and prompt, theatre, film frames, triptych (2-column on phones), interlude, cards (native swipe, enlarge button moved to the card's bottom-right), voice scene, letter, finale.
- Fixed: interlude lines overlapped when they wrapped to several lines (offsets now measured from real heights); voice-note play icon was invisible on every screen size (CSS rule stretched it); audio control on phones is mute plus what is playing only; landscape phones got short-screen rules (gate, caption, continue button, finale and voice headings scale by height); cake framed a little lower on portrait screens so the caption clears the candles.
- Not tested on a physical phone: iOS Safari audio unlock, real touch tilt/gyro, microphone blowing.

## Copy pass (friend voice)
All written text rewritten as a plain, friendly note from a friend: no romantic wording, no work references, no per-photo headings (only a few short lines), gate title "Happiest Birthday, Anusha". Checked in browser: gate, film (no headings), no console errors.
