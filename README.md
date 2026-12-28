# Ignitor Configurator

A web-based guitar configurator. Pick a body, headstock, fretboard, finish, pickups and hardware in the sidebar and see the guitar update live. Two panels sit side by side so you can compare configurations; click a panel to edit it, then download the active one as a PNG.

Built with React and Vite. The preview is made of layered PNGs (2133 × 4000) from `public/images/`, tinted and masked with CSS; the download redraws the same layers onto a canvas.

## Run it

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build into dist/
npm run preview  # serve the production build
npm run lint     # ESLint
```

## Layout

- `src/guitarLayers.js` holds the option lists and `buildLayers()`, the one layer stack that both the preview and the PNG export draw
- `src/Configurator.jsx` contains the sidebar, the two preview panels and the download button
- `src/index.css` holds the styles (plain CSS)
- `public/images/` holds the image layers, named `<part>-<variant>.png`; the Warlock body has its own set, `warlock-body-*`, and the 7-string parts are in `7-string/` under the same names
- `public/images-small/` holds half-size WebP copies for the phone layout, made by `python scripts/make-small-images.py`. Run it after adding or changing a PNG; until then phones load the full-size one

## Phone layout

Small screens, and narrow browser windows, show one guitar with an A/B switch and the menus below it (beside it when the screen is wider than tall). The condition is in `src/index.css` and `src/Configurator.jsx`; change both together.
