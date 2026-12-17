# Marwadi Canteen Promo (Remotion)

A Remotion promo video for Marwadi Canteen, styled after modern SaaS product demos (clean motion graphics, app-screen reveals, cursor hover/click animations) using the project's real screenshots.

## What's included
- `src/MarwadiCanteenPromo.tsx` — main composition (30s, 1920x1080, 30fps)
- `src/scenes/*` — Intro, Menu (hover + click + add-to-cart), Dashboard (hover + status update), Outro
- `public/` — app screenshots used in the video
- `scripts/make-audio.mjs` — generates a royalty-free ambient promo track (`public/music.wav`)

## Setup
```powershell
cd video
npm install
node scripts/make-audio.mjs public/music.wav
```

## Preview
```powershell
npm run dev
```
Opens Remotion Studio.

## Render MP4
Requires `ffmpeg` available on PATH.
```powershell
npm run render
```
Output: `video/out/marwadi-canteen-promo.mp4`

## Notes
- Replace `public/music.wav` with any licensed track you prefer (keep the same name or update `MarwadiCanteenPromo.tsx`).
- Edit scene timing in `src/MarwadiCanteenPromo.tsx` and `src/Root.tsx`.
