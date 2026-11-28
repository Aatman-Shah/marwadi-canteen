# Third-party notices (local UI prototype)

The glass UI prototype uses/draws inspiration from the following public work.
Nothing here is deployed yet.

## `@shayxo.dev/liquidglass` v1.0.0 (used directly)

- Source: https://github.com/shayann07/liquidglass/tree/main/ports/npm
- Docs: https://github.com/shayann07/liquidglass/blob/main/docs/web-component.md
- License: Apache-2.0, Copyright 2026 Shayan
- Full license and notice are shipped inside `node_modules/@shayxo.dev/liquidglass`
  (`LICENSE` and `NOTICE`).

We import the element for its side effect (`import '@shayxo.dev/liquidglass'`)
and render `<liquid-glass>` wrappers. No source files from the package were
modified or copied into this app.

## `mkj0kjay/vue-web-liquid-glass` (technique reference only)

- Source: https://github.com/mkj0kjay/vue-web-liquid-glass
- Its README states MIT, but GitHub reports no detected LICENSE file, so no
  source code from that repository was copied. We only followed the general
  approach described in its README: CSS translucency plus SVG filters.
- That README credits: https://kube.io/blog/liquid-glass-css-svg/

`src/components/LiquidBackdrop.jsx` is an original implementation written for
Marwadi Canteen.

## `liquidglassdesign.com` (visual reference only)

- Source: https://liquidglassdesign.com/
- Used as a mood board for rounded, translucent, specular surfaces. The site
  provides gallery images and AI prompts, not reusable source code; none of its
  images, prompts or paid "Liqui React" product are included here.

## `exodeui.com` free liquid-gallery (visual reference only)

- Source: https://www.exodeui.com/exode-galleries/best/free-liquid-glass/
- Used as a design checklist: glass should bend what moves behind it, text must
  stay readable on any backdrop, controls need a press state, and the look must
  hold at small sizes. No `.bexode` assets, images, or ExodeUI runtime code were
  copied into this app.
