// Vergleich Prototyp gegen neue Version: dieselben Szenen, gleiche Kamera, gleiche Tageszeit.
// Braucht einen laufenden Vite-Server (npm run dev). Bilder: shots/cmp_<szene>_<proto|neu>.png
//
// Nutzung: node tools/compare.mjs [szene,szene,...] [--only=neu|proto] [--gl] [--w=390 --h=844]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [k, v] = a.slice(2).split('='); return [k, v ?? true] }));
const pick = (args.find(a => !a.startsWith('--')) || '').split(',').filter(Boolean);
const W = +(flags.w || 390), H = +(flags.h || 844);

// Jede Szene läuft im Seitenkontext. Nutzt nur __g-Funktionen, die Prototyp und neue Version gemeinsam haben.
const SCENES = {
  start: `(()=>{})()`,
  palmen: `(()=>{const g=__g;g.S.t=10*60;g.setView(Math.atan2(g.SPAWN.x,g.SPAWN.z)+1.6,.22,1.7);})()`,
  lagune: `(()=>{const g=__g;g.S.t=10*60;g.setView(Math.atan2(g.SPAWN.x,g.SPAWN.z)+2.6,.5,1.6);})()`,
  meer: `(()=>{const g=__g;g.S.t=9*60;g.setView(Math.atan2(g.SPAWN.x,g.SPAWN.z)+2.6,.2,1.6);})()`,
  wald: `(()=>{const g=__g;const e=g.E.filter(e=>e.t==='giant').sort((a,b)=>Math.hypot(a.x-g.SPAWN.x,a.z-g.SPAWN.z)-Math.hypot(b.x-g.SPAWN.x,b.z-g.SPAWN.z))[3];const x=e.x+5,z=e.z+2;g.player.position.set(x,g.H(x,z),z);g.S.t=11*60;g.snap();g.rebuildAll();g.setView(.8,.3,1);})()`,
  abend: `(()=>{const g=__g;g.S.t=18*60+15;g.setView(Math.atan2(g.SPAWN.x,g.SPAWN.z)+2.2,.15,1.4);})()`,
  nacht: `(()=>{const g=__g;g.S.t=22*60;const p=g.player.position;g.makeStruct({t:'fire',x:p.x+2,z:p.z+1,stage:1,burning:true,fuel:500});g.setView(Math.atan2(g.SPAWN.x,g.SPAWN.z)+.4,.35,.8);})()`,
  krater: `(()=>{const g=__g;const x=-70+Math.cos(2.9)*150,z=-90+Math.sin(2.9)*150;g.player.position.set(x,g.H(x,z),z);g.S.t=10*60;g.snap();g.rebuildAll();g.setView(Math.atan2(x+70,z+90),.25,1.5);})()`,
  regen: `(()=>{const g=__g;g.S.t=13*60;g.S.rain=true;g.S.cloudy=true;g.S.rainUntil=g.S.t+600;g.setView(Math.atan2(g.SPAWN.x,g.SPAWN.z)+1.2,.3,1);})()`
};
const names = pick.length ? pick : Object.keys(SCENES);
const targets = { proto: 'http://localhost:5173/prototype/index.html', neu: (flags.base || 'http://localhost:5173/') + '?nopause' + (flags.gl ? '&gl=1' : '') };

mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=swiftshader', '--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [tag, url] of Object.entries(targets)) {
  if (flags.only && flags.only !== tag) continue;
  for (const sc of names) {
    // Für jede Szene frisch laden, damit Feuer, Regen und Teleports sich nicht gegenseitig beeinflussen.
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto(url);
    await page.waitForSelector('#intro:not([hidden])', { timeout: 180000 });
    await page.click('#go-new');
    await page.waitForTimeout(1500);
    await page.evaluate(SCENES[sc]);
    // Sicherstellen, dass der Toast-Bereich leer ist und die Szene ein paar Bilder hatte.
    await page.evaluate(() => { document.querySelector('#toasts').innerHTML = '' });
    await page.waitForTimeout(+(flags.wait || 4000));
    await page.screenshot({ path: `shots/cmp_${sc}_${tag}.png` });
    console.log(tag, sc, errs.length ? errs.slice(0, 3) : 'ok');
    await page.close();
  }
}
await browser.close();
