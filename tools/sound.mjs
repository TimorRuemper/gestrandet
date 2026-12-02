// Tontest (Playwright, Chromium headless): nimmt den Ton in mehreren Szenen auf, schreibt WAV-Dateien nach shots/
// und misst das Spektrum. Ein Pfeifen zeigt sich als schmale Spitze weit über dem Umfeld (Tonalität) oder als viel
// Energie über 4 kHz. Vorher `npm run dev`. Der Abgriff hängt sich an alles, was in den Ausgang geht, und funktioniert
// daher mit jeder Fassung des Spiels; --dir spielt einen fertigen Build ab (z. B. eine ältere Fassung zum Vergleich).
//
// Nutzung: node tools/sound.mjs [url] [--sec=6] [--only=strand,wald] [--dir=pfad/zu/dist --name=alt]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';

const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [k, v] = a.slice(2).split('='); return [k, v ?? true] }));
let url = flags.dir ? 'http://alt.test/index.html' : args.find(a => !a.startsWith('--')) || 'http://localhost:5173/';
const name = flags.name || 'snd';
url += (url.includes('?') ? '&' : '?') + 'gl=1&nopause';
const SEC = +(flags.sec || 6);

// Szenen: JavaScript im Spiel, danach wird aufgenommen.
const near = k => `g.E.filter(e=>e.t==='${k}').sort((a,b)=>Math.hypot(a.x-g.SPAWN.x,a.z-g.SPAWN.z)-Math.hypot(b.x-g.SPAWN.x,b.z-g.SPAWN.z))`;
const SC = {
  strand: `g.S.t=10*60`,
  laufen: `g.S.t=10*60;const p=g.player.position;g.G.moveTo={x:p.x+Math.sin(g.G.yaw+2)*30,z:p.z+Math.cos(g.G.yaw+2)*30}`,
  wald: `const e=${near('giant')}[3];const x=e.x+5,z=e.z+2;g.player.position.set(x,g.H(x,z),z);g.S.t=11*60;g.snap();g.ENV.shade=true`,
  nacht: `g.S.t=23*60`,
  feuer: `g.S.t=21*60;const p=g.player.position;g.makeStruct({t:'fire',x:p.x+2,z:p.z+1,stage:1,burning:true,fuel:500})`,
  regen: `g.S.t=13*60;g.S.rain=true;g.S.cloudy=true;g.S.rainUntil=g.S.t+600`,
  sturm: `g.S.t=13*60;g.S.rain=true;g.S.cloudy=true;g.S.rainUntil=g.S.t+600;g.S.storm={ph:2,until:g.S.t+600}`
};
const only = flags.only ? String(flags.only).split(',') : Object.keys(SC);

mkdirSync('shots', { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
const errs = []; page.on('pageerror', e => errs.push(String(e)));
if (flags.dir) await page.route('http://alt.test/**', r => { const p = new URL(r.request().url()).pathname; r.fulfill({ body: readFileSync(join(flags.dir, p)), contentType: { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[extname(p)] || 'application/octet-stream' }) });
// Abgriff: alles, was das Spiel an den Ausgang hängt, geht zusätzlich in einen Sammelknoten.
await page.addInitScript(() => {
  const AC = window.AudioContext; if (!AC) return;
  window.AudioContext = class extends AC { constructor(...a) { super(...a); window.__actx = this; this.__tap = this.createGain() } };
  const oc = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (d, ...r) { if (d instanceof AudioDestinationNode && !this.__noTap && this.context.__tap) oc.call(this, this.context.__tap); return oc.call(this, d, ...r) };
});
await page.goto(url);
await page.waitForSelector('#intro:not([hidden])', { timeout: 180000 });
await page.click('#go-new');
await page.waitForTimeout(6000); // Pegel laufen erst an

function wav(L, Rr, sr) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(Rr[i] * 32767))), 46 + i * 4) }
  return b;
}

for (const k of only) {
  await page.evaluate(`(()=>{const g=__g;${SC[k]}})()`);
  await page.waitForTimeout(1200);
  const r = await page.evaluate(async sec => {
    const ctx = window.__actx, out = ctx.__tap;
    const an = ctx.createAnalyser(); an.fftSize = 8192; an.smoothingTimeConstant = 0; out.connect(an);
    const sp = ctx.createScriptProcessor(4096, 2, 2); sp.__noTap = true; const L = [], R = [], sum = new Float64Array(an.frequencyBinCount); let frames = 0;
    const fd = new Float32Array(an.frequencyBinCount);
    sp.onaudioprocess = e => { L.push(...e.inputBuffer.getChannelData(0)); R.push(...e.inputBuffer.getChannelData(1)); an.getFloatFrequencyData(fd); for (let i = 0; i < fd.length; i++) sum[i] += Math.pow(10, fd[i] / 10); frames++ };
    out.connect(sp); sp.connect(ctx.destination);
    await new Promise(res => setTimeout(res, sec * 1000));
    out.disconnect(sp); out.disconnect(an); sp.disconnect();
    return { sr: ctx.sampleRate, L, R, spec: Array.from(sum, v => v / frames), state: ctx.state };
  }, SEC);
  writeFileSync(`shots/${name}_${k}.wav`, wav(r.L, r.R, r.sr));
  // Auswertung: Pegel, Anteil der Energie je Band, stärkste schmale Spitze über 1,5 kHz relativ zum Median ihres Umfelds.
  const bin = r.sr / 8192, sp = r.spec, band = (a, b) => sp.reduce((s, v, i) => s + (i * bin >= a && i * bin < b ? v : 0), 0), tot = band(20, 24000) || 1e-12;
  const top = Math.max(...sp); let peak = { f: 0, db: -99, abs: 0 };
  for (let i = Math.ceil(1500 / bin); i < Math.min(sp.length - 40, 16000 / bin); i++) {
    const nb = sp.slice(i - 40, i + 40).sort((a, b) => a - b), med = nb[40], db = 10 * Math.log10(sp[i] / (med || 1e-12));
    if (db > peak.db) peak = { f: Math.round(i * bin), db: +db.toFixed(1), abs: +(10 * Math.log10(sp[i] / top)).toFixed(0) };
  }
  const rms = Math.sqrt(r.L.reduce((s, v) => s + v * v, 0) / r.L.length), pk = r.L.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const pct = (a, b) => (100 * band(a, b) / tot).toFixed(1) + '%';
  console.log(k.padEnd(7), 'Pegel', (20 * Math.log10(rms || 1e-9)).toFixed(1), 'dBFS, Spitze', pk.toFixed(2), '| <500', pct(20, 500), '500-2k', pct(500, 2000), '2-4k', pct(2000, 4000), '4-8k', pct(4000, 8000), '>8k', pct(8000, 24000), '| Spitze', peak.f, 'Hz', peak.db, 'dB über Umfeld,', peak.abs, 'dB unter Maximum');
}
console.log('Fehler', errs.slice(0, 5));
await browser.close();
