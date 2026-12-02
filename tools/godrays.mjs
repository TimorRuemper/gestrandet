// Godrays prüfen: Morgen und Abend gegen die Sonne, im Wald und am Strand, jeweils mit und ohne Strahlen.
// Braucht `npm run dev`. Nutzung: node tools/godrays.mjs [--gl] [--w=1280 --h=720] [--fps]
// Bilder: shots/gr_<szene>_<an|aus>[_gl].png. --fps misst die Bildrate mit und ohne Strahlen (SwiftShader: nur relativ).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const flags = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const [k, v] = a.slice(2).split('='); return [k, v ?? true] }));
const W = +(flags.w || 1280), H = +(flags.h || 720), sfx = flags.gl ? '_gl' : '';
// Blick zur Sonne: Sonnenrichtung wie in loop.js, Kamera schaut entgegen yaw.
const look = (min, pitch, zoom) => `for(const e of document.body.children)if(e.tagName!=='CANVAS')e.style.visibility='hidden';const ang=(${min}/60-6)/12*Math.PI,sx=Math.cos(ang)*.82,sz=.42;g.S.t=${min};g.S.rain=false;g.S.cloudy=false;g.setView(Math.atan2(-sx,-sz),${pitch},${zoom});`;
const wald = `const e=g.E.filter(e=>e.t==='giant').sort((a,b)=>Math.hypot(a.x-g.SPAWN.x,a.z-g.SPAWN.z)-Math.hypot(b.x-g.SPAWN.x,b.z-g.SPAWN.z))[3];const x=e.x+5,z=e.z+2;g.player.position.set(x,g.H(x,z),z);g.snap();g.rebuildAll();`;
const strand = `g.player.position.set(g.SPAWN.x,g.H(g.SPAWN.x,g.SPAWN.z),g.SPAWN.z);g.snap();`;
const SCENES = {
  morgen_wald: `(()=>{const g=__g;${wald}${look(6 * 60 + 45, -.1, 1.6)}})()`,
  abend_wald: `(()=>{const g=__g;${wald}${look(17 * 60 + 20, -.1, 1.6)}})()`,
  morgen_strand: `(()=>{const g=__g;${strand}${look(6 * 60 + 45, -.08, 1.2)}})()`,
  abend_strand: `(()=>{const g=__g;${strand}${look(17 * 60 + 20, -.08, 1.2)}})()`
};
const url = 'http://localhost:5173/?nopause' + (flags.gl ? '&gl=1' : '');
mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=swiftshader', '--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const errs = [];
page.on('pageerror', e => errs.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()) });
await page.goto(url);
await page.waitForSelector('#intro:not([hidden])', { timeout: 180000 });
console.log('Backend', await page.evaluate(() => __g.backend));
await page.evaluate(() => document.querySelector('#go-new').click()); // click() wartet auf ein ruhiges Bild, unter SwiftShader zu langsam
await page.waitForTimeout(+(flags.wait || 3500) * 2);
const fps = () => page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 15000) requestAnimationFrame(f); else r(n / (performance.now() - t0) * 1000) }; requestAnimationFrame(f) }));
for (const [sc, js] of Object.entries(SCENES)) {
  if (flags.only && !sc.includes(flags.only)) continue;
  await page.evaluate(js);
  await page.evaluate(() => { document.querySelector('#toasts').innerHTML = '' });
  for (const [tag, k] of [['an', null], ['aus', 0]]) {
    await page.evaluate(k => { if (!__g.RAYS) return; if (k === null) __g.RAYS.k = __g.RAYS.k0 ?? __g.RAYS.k; else { __g.RAYS.k0 ??= __g.RAYS.k; __g.RAYS.k = k } }, k);
    await page.waitForTimeout(+(flags.wait || 3500));
    await page.screenshot({ path: `shots/gr_${sc}_${tag}${sfx}.png`, timeout: 180000 });
    if (flags.fps) console.log(sc, tag, (await fps()).toFixed(2), 'fps');
  }
  console.log(sc, 'ok');
}
console.log('Fehler', errs.slice(0, 8));
await browser.close();
