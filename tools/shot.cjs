// Screenshots a page of the portfolio, to check it by eye.
//   app/node_modules/.bin/electron app_portfolio/tools/shot.cjs <url> <out.png> [width] [height|full]
const { app, BrowserWindow } = require('electron');
const fs = require('fs');

const [url, out, w = '1440', h = '900'] = process.argv.slice(2).filter((a) => !a.endsWith('shot.cjs') && a !== '.');
app.whenReady().then(async () => {
  const width = Number(w);
  const win = new BrowserWindow({ width, height: h === 'full' ? 900 : Number(h), show: false,
    webPreferences: { offscreen: true } });
  await win.loadURL(url);
  await new Promise((r) => setTimeout(r, 2500));
  if (h === 'full') {
    const height = await win.webContents.executeJavaScript('document.documentElement.scrollHeight');
    win.setContentSize(width, Math.min(height, 16000));
    await new Promise((r) => setTimeout(r, 2500));
  }
  fs.writeFileSync(out, (await win.webContents.capturePage()).toPNG());
  console.log('saved', out);
  app.quit();
});
