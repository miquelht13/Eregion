# Eregion portfolio site

A static page that shows what the app does, with screenshots and GIFs captured from the
running app. No build step: open `index.html`, or serve the folder.

## Publishing on GitHub Pages

`.github/workflows/portfolio-pages.yml` publishes this folder (without `tools/`) on every
push to `main` that touches it. Once, in the repository on GitHub: Settings > Pages >
Source: GitHub Actions. A private repository needs a paid GitHub plan for Pages.

## Logo

Two marks, both in `assets/`: `logo-anvil.svg` (in use) and `logo-rings.svg` (two rings
crossed in an X). `index.html` has the anvil inline in the header and the rings commented
out beside it: swap the comment to switch. The footer and the favicon use the anvil too.

## Refreshing the media

1. Serve the app on port 8000 (`scripts/serve_web.sh`).
2. `app/node_modules/.bin/electron app_portfolio/tools/capture.cjs static <dir>`
   captures Model, World and Mission (opens `Exclusion_test`).
3. Start a simulation with a mission and press Start Mission, then
   `... capture.cjs flight <dir>` captures the Simulate frames, PID Tuning and Live.
4. Render a flight report's pages: `pdftoppm -r 110 -png <report.pdf> <pages>/report`.
5. `python app_portfolio/tools/make_media.py <dir> <pages>` writes `media/`.

`tools/shot.cjs <url> <out.png> [width] [height|full]` screenshots the page itself.

## Licences

Inter Tight is under the SIL Open Font License (`assets/fonts/OFL.txt`). The 3D views use
Cesium ion and MapTiler imagery, and the maps OpenStreetMap data; their attributions are
in the captures.
