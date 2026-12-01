// Screenshot-Test (Playwright, Chromium headless). Startet den Vite-Server nicht selbst: vorher `npm run dev` oder `npm run preview`.
//
// Nutzung:
//   node tools/shot.mjs [url] [js] [breite höhe] [--gl] [--name=präfix] [--wait=ms]
//   node tools/shot.mjs http://localhost:5173/ "(()=>{window.__g.S.t=18*60;return 1})()" 390 844
//
// --gl erzwingt den WebGL-2-Pfad (?gl=1). Ohne --gl versucht Chromium WebGPU (über SwiftShader/Vulkan, langsam).
// Bilder landen in ./shots/. SwiftShader rendert ohne echte GPU: für Leistungsmessung immer echte Geräte nutzen.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [k, v] = a.slice(2).split('='); return [k, v ?? true] }));
const pos = args.filter(a => !a.startsWith('--'));
let url = pos[0] || 'http://localhost:5173/';
const js = pos[1] && pos[1] !== '-' ? pos[1] : null;
const W = +(pos[2] || 390), H = +(pos[3] || 844);
if (flags.gl) url += (url.includes('?') ? '&' : '?') + 'gl=1';
const name = flags.name || (flags.gl ? 'gl' : 'gpu');
const wait = +(flags.wait || 3000);

mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=swiftshader', '--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: W < 600 ? 2 : 1, hasTouch: W < 600 });
const errs = [], logs = [];
page.on('pageerror', e => errs.push(String(e)));
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()) });
const t0 = Date.now();
await page.goto(url);
await page.waitForSelector('#intro:not([hidden])', { timeout: 180000 });
console.log('geladen in', ((Date.now() - t0) / 1000).toFixed(1), 's, Backend:', await page.evaluate(() => window.__g && window.__g.backend));
await page.screenshot({ path: `shots/${name}_1_intro.png` });
await page.click('#go-new');
await page.waitForTimeout(wait);
await page.screenshot({ path: `shots/${name}_2_start.png` });
if (js) {
  console.log('Ergebnis', await page.evaluate(js));
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `shots/${name}_3_nach_js.png` });
}
console.log('Fehler', errs.slice(0, 10));
console.log('Konsole', logs.slice(0, 15));
await browser.close();
