# meting space (v4)

Personal site of Ting Chen: life design, The Board cohort, field notes.

Static multi-page site built with Vite, GSAP + ScrollTrigger and plain HTML/CSS. No framework, no WebGL.

```bash
npm install
npm run dev       # http://localhost:5173/
npm run build     # outputs dist/
npm run preview   # serves dist/ at http://localhost:4173/
```

## Pages

| Path | Source |
| --- | --- |
| `/` | `index.html` |
| `/cohort` | `cohort/index.html` |
| `/minutes` | `minutes/index.html` |
| `/log` | `log/index.html` (posts in `content/log/*.md`) |
| `/zh/cohort` | `zh/cohort/index.html` |

Shared nav, footer and forms live in `src/partials/` and are inlined at build time by the plugin in `vite.config.js`.

## Illustrations

Paths and sizes are set in `illustrations.json`. Drop a file with the listed name into `public/illustrations/` and it replaces the placeholder automatically on the next reload or build.

## Deploy

Vercel builds this branch with the settings in `vercel.json` (framework `vite`, output `dist`).
