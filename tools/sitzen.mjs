// Prüft Sitzen, Liegen und die Liegestatt im Unterstand (3.12.2026). Vorher `npm run dev`.
// node tools/sitzen.mjs [url] [--gl]  → shots/sitz_*.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const args = process.argv.slice(2), gl = args.includes('--gl');
let url = args.find(a => !a.startsWith('--')) || 'http://localhost:5173/'; if (gl) url += '?gl=1';
mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--enable-unsafe-webgpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const errs = []; page.on('pageerror', e => errs.push(String(e)));
await page.goto(url); await page.waitForSelector('#intro:not([hidden])', { timeout: 180000 });
await page.click('#go-new'); await page.waitForTimeout(2500);
// Bauten fertig um die Figur aufstellen.
console.log(await page.evaluate(async () => {
  const g = window.__g, p = g.player.position, { SD } = await import('/src/game/structures.js');
  const { placeOK } = await import('/src/ui/place.js'), { bedSlot } = await import('/src/game/pose.js');
  g.S.t = 10 * 60; const r = g.player.rotation.y, fx = Math.sin(r), fz = Math.cos(r), sx = Math.cos(r), sz = -Math.sin(r);
  const at = (t, a, b, rot = r) => g.makeStruct({ t, x: p.x + fx * a + sx * b, z: p.z + fz * a + sz * b, rot, stage: SD[t].stages.length });
  window.__T = { chair: at('chair', 3, -2.2, r + Math.PI), stool: at('stool', 3, 0), bench: at('bench', 3, 2.4, r + Math.PI) };
  const lt = at('leanto', 9, -3), lt2 = at('leanto', 9, 3.5); const b = bedSlot(lt), why = placeOK(SD.bed, b.x, b.z);
  window.__T.bed = g.makeStruct({ t: 'bed', x: b.x, z: b.z, rot: b.rot, stage: 2 }); window.__T.lt2 = lt2;
  return 'Bett im Unterstand: ' + (why || 'erlaubt') + ', neben Hocker: ' + (placeOK(SD.bed, window.__T.stool.x + .5, window.__T.stool.z) || 'erlaubt');
}));
const run = async (name, js, yaw, pitch, zoom) => {
  await page.evaluate(js); await page.waitForTimeout(700);
  await page.evaluate(([y, pi, z]) => { const g = window.__g; g.G.speed = 1; g.setView(y, pi, z); g.snap() }, [yaw, pitch, zoom]);
  await page.evaluate(() => document.querySelector('#act').style.visibility = 'hidden');
  await page.waitForTimeout(900); await page.screenshot({ path: `shots/sitz_${name}.png` });
  console.log(name, await page.evaluate(() => { const g = window.__g, p = g.player.position; return [g.act && g.act.label, p.y.toFixed(2), g.H(p.x, p.z).toFixed(2)].join(' ') }));
  await page.evaluate(() => { document.querySelector('#act').style.visibility = ''; document.querySelector('#act-x').click() }); await page.waitForTimeout(300);
};
const rest = (k, i = 0) => `(()=>{const g=window.__g,s=window.__T['${k}'];const L=g.structActs(s)[1].filter(r=>/ausruhen/.test(r.label));L[${i}].run()})()`;
const yaw = await page.evaluate(() => window.__g.player.rotation.y);
await run('stuhl', rest('chair'), yaw + 1.3, .15, .42);
await run('hocker', rest('stool'), yaw + 1.6, .15, .42);
await run('bank', rest('bench'), yaw + 1.3, .15, .42);
await run('boden', `(async()=>{const {startRest}=await import('/src/game/actions.js'),{onGround}=await import('/src/game/pose.js');startRest('Sitzt',30,4,onGround())})()`, yaw + 1.5, .15, .42);
await run('bett_im_unterstand', rest('bed'), yaw + Math.PI/2, .2, .45);
await run('lager_unterstand', rest('lt2'), yaw - Math.PI/2, .2, .45);
await page.evaluate(() => { const g = window.__g, p = g.player.position; p.x += 1.5 }); await page.waitForTimeout(500);
await run('schlafen_boden', `(async()=>{const {openSleep}=await import('/src/ui/sheets.js');openSleep();document.querySelectorAll('#sh-b .row')[0].querySelector('button').click()})()`, yaw + 1.3, .3, .35);
console.log('Fehler:', errs.length ? errs : 'keine'); await browser.close();
