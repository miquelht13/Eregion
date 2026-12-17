// Captures the portfolio's screenshots and GIF frames from the running app.
//
//   app/node_modules/.bin/electron app_portfolio/tools/capture.cjs <scene> <out-dir>
//
// The backend must be serving the app at http://localhost:8000 (scripts/serve_web.sh,
// or uvicorn backend.main:app --port 8000). The window renders offscreen, so nothing
// appears on screen. Each scene is a list of steps: click through the app, wait, then
// save a PNG or a run of frames (assembled into GIFs by make_gifs.py).
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const [scene, outDir] = process.argv.slice(-2);
const WIDTH = 1600;
const HEIGHT = 960;
const URL = 'http://localhost:8000/';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  fs.mkdirSync(outDir, { recursive: true });
  const win = new BrowserWindow({
    width: WIDTH, height: HEIGHT, show: false,
    webPreferences: { offscreen: true, backgroundThrottling: false },
  });
  win.webContents.setFrameRate(30);
  await win.loadURL(URL);

  const js = (code) => win.webContents.executeJavaScript(code, true);
  const click = (selector) => js(`(() => { const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('missing ' + ${JSON.stringify(selector)}); el.click(); })()`);
  const nav = async (moduleId, tabId) => {
    await click(`[data-module-id="${moduleId}"]`);
    if (tabId) await click(`[data-tab-id="${tabId}"]`);
  };
  const shot = async (name) => {
    const image = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, `${name}.png`), image.toPNG());
    console.log(`saved ${name}.png ${image.getSize().width}x${image.getSize().height}`);
  };
  const frames = async (name, count, intervalMs) => {
    const dir = path.join(outDir, name);
    fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < count; i += 1) {
      const started = Date.now();
      const image = await win.webContents.capturePage();
      fs.writeFileSync(path.join(dir, `${String(i).padStart(4, '0')}.png`), image.toPNG());
      await sleep(Math.max(0, intervalMs - (Date.now() - started)));
    }
    console.log(`saved ${count} frames in ${name}/`);
  };
  const select = (selector, value) => js(`(() => { const s = document.querySelector(${JSON.stringify(selector)});
    s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);

  await sleep(4000);
  const scenes = {
    // Screens that need no simulation.
    async static() {
      await nav('model'); await sleep(6000); await shot('model');
      await nav('world'); await sleep(9000); await shot('world');
      await nav('flight', 'mission'); await sleep(3000);
      await select('select[title="Open a saved mission"]', 'Exclusion_test'); await sleep(6000); await shot('mission');
    },
    // With a simulation flying a mission (started through the API beforehand).
    async flight() {
      await nav('flight', 'simulate'); await sleep(8000);
      await frames('hero', 90, 333);
      await nav('flight', 'pid'); await sleep(4000); await shot('pid');
      await nav('operations', 'live'); await sleep(5000);
      await frames('live', 45, 333);
    },
    // One frame of each, to check the window renders.
    async probe() {
      await nav('world'); await sleep(8000); await shot('probe-world');
    },
  };
  if (!scenes[scene]) throw new Error(`unknown scene ${scene}`);
  await scenes[scene]();
  win.destroy(); // destroy, not close: the app's leave guard would cancel a close
}

app.whenReady().then(run).then(() => app.quit(), (err) => { console.error(err); app.exit(1); });
