// Vorher/Nachher-Bilder zweier Fassungen bei 390 x 844 (iPhone hoch). Jede Fassung über einen eigenen Server, z. B.
//   npx vite preview --port 4001 --outDir dist_alt   und   npx vite preview --bypass-lock --port 4002
//   node tools/vorher_nachher.mjs http://localhost:4001/ vorher strand,nass --gl
// Szenen: strand, linie, nass, palmen, palmnah, meer, abend. Bilder: shots/<szene>_<tag>[_gl].png (Ordner per OUT=…).
// SwiftShader-WebGPU verliert hier beim Rendern das Gerät, daher für Bilder --gl (WebGL 2) nehmen.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const OUT = process.env.OUT || 'shots'; mkdirSync(OUT, { recursive: true });
const [base, tag, pick] = process.argv.slice(2); const gl = process.argv.includes('--gl');
const yaw = 'Math.atan2(g.SPAWN.x,g.SPAWN.z)';
const S = {
  strand: `(()=>{const g=__g;g.S.t=10*60;g.setView(${yaw}+2.6,.75,.7);})()`,
  linie: `(()=>{const g=__g;g.S.t=10*60;g.setView(${yaw}+3.1,.45,1.0);})()`,
  palmen: `(()=>{const g=__g;g.S.t=10*60;g.setView(${yaw}+1.6,.22,1.7);})()`,
  palmnah: `(()=>{const g=__g;const e=g.E.filter(e=>e.t&&e.t.startsWith('palm')).sort((a,b)=>Math.hypot(a.x-g.SPAWN.x,a.z-g.SPAWN.z)-Math.hypot(b.x-g.SPAWN.x,b.z-g.SPAWN.z))[0];const x=e.x+2.2,z=e.z+1.2;g.player.position.set(x,g.H(x,z),z);g.S.t=10*60;g.snap();g.setView(Math.atan2(x-e.x,z-e.z)+Math.PI,.12,.9);})()`,
  nass: `(()=>{const g=__g;let x=g.SPAWN.x,z=g.SPAWN.z;const l=Math.hypot(x,z),dx=x/l,dz=z/l;for(let i=0;i<400&&g.H(x,z)>.35;i++){x+=dx*.5;z+=dz*.5}x-=dx*1.5;z-=dz*1.5;g.player.position.set(x,g.H(x,z),z);g.S.t=10*60;g.snap();g.setView(Math.atan2(dx,dz)+Math.PI+.5,.6,.6);})()`,
  meer: `(()=>{const g=__g;g.S.t=9*60;g.setView(${yaw}+2.6,.2,1.6);})()`,
  abend: `(()=>{const g=__g;g.S.t=18*60+15;g.setView(${yaw}+2.2,.15,1.4);})()`,
};
const names = pick ? pick.split(',') : Object.keys(S);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=swiftshader', '--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const sc of names) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()) });
  await page.goto(base + (base.includes('?')?'&':'?') + 'nopause' + (gl ? '&gl=1' : ''));
  await page.waitForSelector('#intro:not([hidden])', { timeout: 240000 });
  page.setDefaultTimeout(240000); await page.evaluate(() => document.querySelector('#go-new').click()); await page.waitForTimeout(1500);
  await page.evaluate(S[sc]); await page.evaluate(() => { document.querySelector('#toasts').innerHTML = '' });
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/${sc}_${tag}${gl ? '_gl' : ''}.png` });
  console.log(tag, sc, await page.evaluate(() => __g.backend), errs.length ? errs.slice(0, 3) : 'ok'); await page.close();
}
await browser.close();
