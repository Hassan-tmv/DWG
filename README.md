# Digital Wizard Group — Website

Single-page marketing site for Digital Wizard Group, built with [Astro](https://astro.build) and Tailwind CSS v4.

## Commands

| Command           | Action                                  |
| ----------------- | --------------------------------------- |
| `npm install`     | Install dependencies                    |
| `npm run dev`     | Start dev server at `localhost:4321`    |
| `npm run build`   | Build the static site to `./dist/`      |
| `npm run preview` | Preview the production build locally    |

## Structure

- `src/pages/index.astro` — the page, assembled from section components
- `src/components/` — one component per section (Header, HeroSlider, … Footer)
- `src/styles/global.css` — brand theme (colors from the logo: navy `#021232`, blue `#1B4DD3`)
- `src/scripts/main.js` — slider, mobile menu, counters, FAQ accordion, form handling
- `public/` — logo (webp/png, plus white variant) and favicon
- `scripts/logo.mjs` — regenerates the logo assets from the source logo PNG
