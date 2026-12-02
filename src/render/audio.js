// Ton mit WebAudio. Seit 2.12.2026 Aufnahmen aus ElevenLabs (public/sfx, Flow „Gestrandet Sound“): Brandung, Riff, Wind,
// Sturm, Regen, Regenwald am Tag, Nacht, Feuer, Schwimmen, Schritte, Arbeit, Donner, Speer, Wildschwein. Sie werden nach
// dem Start geladen; bis dahin und als Rückfall läuft der prozedurale Ton von vorher (unten), ohne Audiodateien und ohne Dauertöne. Der alte Grillen-Ton (Oszillator bei 4,7 kHz)
// war das Pfeifen im Hintergrund; Klangteppiche entstehen jetzt nur noch aus rosa und braunem Rauschen, nahtlos geschleift.
// Schichten: Brandung (einzelne Wellen mit Anlauf, Brechen, Rücklauf), Riff, Wind in Böen, Blätterrauschen, Regen mit
// Tropfen, Feuer, Wasser. Ereignisse: Schritte je nach Boden, Arbeit, Schwimmzüge, Speerwurf, Grunzen der Schweine,
// Tauben und kleine Vögel am Tag, Donner. Startet mit dem ersten Klick (Browser verlangen eine Nutzergeste), pausiert mit
// dem Spiel und lässt sich im Pausenmenü abschalten (Einstellung bleibt gespeichert, abgeschaltet ruht das Audiosystem).
import { store } from '../core/util.js';

const SNDK = 'gestrandet_sound_v1', VOL = 2;
let ctx = null, master = null, duck = null, pink = null, brown = null, white = null, L = null;
export let soundOn = store.get(SNDK) !== '0';

const R = Math.random, rr = (a, b) => a + R() * (b - a), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// Rauschpuffer, stereo mit unabhängigen Kanälen. Die ersten 0,4 s sind mit dem Stück hinter dem Ende überblendet,
// so läuft die Schleife ohne Knacks weiter. Lautheit auf gleichen Effektivwert gebracht.
function noiseBuf(kind, sec) {
  const sr = ctx.sampleRate, n = Math.floor(sr * sec), F = Math.floor(sr * .4), b = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const a = new Float32Array(n + F); let b0 = 0, b1 = 0, b2 = 0, br = 0, m = 0, q = 0;
    for (let i = 0; i < n + F; i++) {
      const w = R() * 2 - 1;
      if (kind === 'pink') { b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; a[i] = b0 + b1 + b2 + w * .1848 }
      else if (kind === 'brown') { br = (br + .02 * w) / 1.02; a[i] = br }
      else a[i] = w;
      m += a[i];
    }
    m /= n + F;
    for (let i = 0; i < n + F; i++) { a[i] -= m; q += a[i] * a[i] }
    const k0 = .2 / Math.sqrt(q / (n + F)), d = b.getChannelData(c);
    for (let i = F; i < n; i++) d[i] = a[i] * k0;
    for (let i = 0; i < F; i++) { const k = i / F; d[i] = (a[i] * Math.sqrt(k) + a[n + i] * Math.sqrt(1 - k)) * k0 }
  }
  return b;
}

const gainTo = (dest, v = 0) => { const g = ctx.createGain(); g.gain.value = v; g.connect(dest); return g };
// Dauerschleife eines Rauschpuffers durch eine Filterkette in einen eigenen Lautstärkeregler.
function bed(buf, filters, dest = master, rate = 1) {
  const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate;
  const g = gainTo(dest); let n = s;
  const f = filters.map(([type, freq, q = .7]) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = freq; b.Q.value = q; n.connect(b); n = b; return b });
  n.connect(g); s.start(0, R() * buf.duration);
  return { s, f, g };
}
function panner(p) { if (!ctx.createStereoPanner) return master; const n = ctx.createStereoPanner(); n.pan.value = cl(p, -1, 1); n.connect(master); return n }

// Kurzes Rauschkorn: Grundbaustein für Schritte, Knistern, Tropfen, Spritzer, Schläge.
function grain(buf, { type = 'bandpass', f = 1000, q = .7, dur = .1, att = .005, vol = .05, rate = 1, pan = 0, at = 0, sweep = 0 }) {
  const t = ctx.currentTime + at, s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
  const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q;
  if (sweep) b.frequency.setTargetAtTime(f * sweep, t, dur / 2);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setTargetAtTime(0, t + att, dur / 3);
  s.connect(b).connect(g).connect(pan ? panner(pan) : master);
  s.start(t, R() * (buf.duration - dur - 1), att + dur * 1.6);
}
// Kurzer Ton mit Tonhöhenverlauf (Vögel, Grunzen). Nur Ereignisse, nie ein Dauerton.
function note({ wave = 'sine', f0, f1 = f0, t = 0, dur = .3, att = .05, vol = .02, lp = 2000, pan = 0, vib = 0, vibF = 20 }) {
  const t0 = ctx.currentTime + t, o = ctx.createOscillator(); o.type = wave;
  o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vibF; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t0); l.stop(t0 + dur + .05) }
  const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; b.Q.value = .5;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + att); g.gain.setTargetAtTime(0, t0 + dur - att, att + .03);
  o.connect(b).connect(g).connect(panner(pan)); o.start(t0); o.stop(t0 + dur + .2);
}

// ---- Aufnahmen -------------------------------------------------------------------------------------------------
// Schleifen: Anfang und Ende von Stille befreit (MP3-Polster), das Ende in den Anfang überblendet, damit die Schleife
// nahtlos läuft. Alle auf gleichen Effektivwert gebracht, die Pegel stehen dann allein in updAudio.
const SFX = ['surf', 'reef', 'wind', 'storm', 'rain', 'jungle_day', 'night', 'fire', 'swim', 'work', 'steps', 'thunder', 'spear', 'pig'];
const LOOPS = { surf: 1, reef: 1, wind: 1, storm: 1, rain: 1, jungle_day: 1, night: 1, fire: 1, swim: 1, work: 1 };
const B = {}; let SL = null, stepCuts = [];
const FILT = { night: [['peaking', 2050, 2.5, -18], ['peaking', 4100, 3, -10], ['lowpass', 3000, .5]] };
function trim(buf) {
  const n = buf.length, ch = [...Array(buf.numberOfChannels)].map((_, c) => buf.getChannelData(c)), loud = i => ch.some(d => Math.abs(d[i]) > 1e-3);
  let a = 0, b = n - 1; while (a < n * .05 && !loud(a)) a++; while (b > n * .95 && !loud(b)) b--;
  return [a, b + 1, ch];
}
function prep(buf, loop) {
  const [a, b, ch] = trim(buf), sr = buf.sampleRate, F = loop ? Math.min(Math.floor(sr * .35), Math.floor((b - a) / 4)) : 0, n = b - a - F;
  let q = 0, m = 0; for (const d of ch) for (let i = a; i < b; i++) { q += d[i] * d[i]; m++ }
  const k = .12 / Math.max(1e-4, Math.sqrt(q / m)), out = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = ch[Math.min(c, ch.length - 1)], o = out.getChannelData(c);
    for (let i = 0; i < n; i++) o[i] = d[a + i] * k;
    for (let i = 0; i < F; i++) { const t = i / F; o[i] = (d[a + i] * Math.sqrt(t) + d[a + n + i] * Math.sqrt(1 - t)) * k }
  }
  return out;
}
// Einzelne Tritte aus der Schritte-Aufnahme: Hüllkurve in 10-ms-Fenstern, Spitzen über dem Mittel mit mindestens 0,25 s Abstand.
function cutSteps(buf) {
  const d = buf.getChannelData(0), sr = buf.sampleRate, W = Math.floor(sr * .01), env = [];
  for (let i = 0; i + W < d.length; i += W) { let s = 0; for (let j = 0; j < W; j++) s += d[i + j] * d[i + j]; env.push(Math.sqrt(s / W)) }
  const avg = env.reduce((p, q) => p + q, 0) / env.length, cuts = []; let last = -99;
  for (let i = 1; i < env.length - 1; i++) if (env[i] > avg * 1.6 && env[i] >= env[i - 1] && env[i] >= env[i + 1] && i - last > 25) { cuts.push(Math.max(0, i * .01 - .04)); last = i }
  return cuts.filter(t => t + .32 < buf.duration);
}
async function loadSfx() {
  const base = import.meta.env.BASE_URL || './';
  await Promise.all(SFX.map(async k => {
    try { const r = await fetch(base + 'sfx/' + k + '.mp3'); if (!r.ok) return; const raw = await ctx.decodeAudioData(await r.arrayBuffer()); B[k] = prep(raw, !!LOOPS[k]) }
    catch (e) { /* Datei fehlt oder Format unbekannt: diese Schicht bleibt prozedural */ }
  }));
  if (B.steps) stepCuts = cutSteps(B.steps);
  SL = {};
  for (const k in LOOPS) if (B[k]) {
    const s = ctx.createBufferSource(); s.buffer = B[k]; s.loop = true; const g = gainTo(master); let n = s;
    // Nacht: Grillen um 2 kHz klingen auf Dauer wie ein Pfeifen (siehe tools/sound.mjs), also Kerbe dort und sanft obenrum ab.
    for (const [type, f, q, gain] of FILT[k] || []) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (gain != null) b.gain.value = gain; n.connect(b); n = b }
    n.connect(g); s.start(0, R() * B[k].duration); SL[k] = { s, g };
  }
}
function shot(k, { vol = 1, rate = 1, pan = 0, at = 0, off = 0, dur, lp } = {}) {
  if (!B[k]) return false;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(); s.buffer = B[k]; s.playbackRate.value = rate;
  const g = ctx.createGain(); g.gain.value = vol; let n = s;
  if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; n.connect(f); n = f }
  if (dur) { g.gain.setValueAtTime(vol, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur) }
  n.connect(g).connect(pan ? panner(pan) : master); s.start(t, off, dur); return true;
}
function stepShot(ground, k) {
  if (!stepCuts.length || ground === 'water' || ground === 'rock') return false;
  const lp = ground === 'sand' ? 5000 : ground === 'litter' ? 7000 : 3500;
  return shot('steps', { vol: .55 * k, rate: rr(.92, 1.08) * (ground === 'litter' ? 1.1 : 1), off: stepCuts[Math.floor(R() * stepCuts.length)], dur: .3, lp });
}

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended' && soundOn) ctx.resume(); return }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return; // kein WebAudio: Spiel läuft stumm
  // iOS: ohne diese Angabe schaltet der Lautlos-Schalter WebAudio stumm (Safari 17+).
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) { }
  ctx = new AC();
  // iOS hält den Kontext nach Anruf, Sperrbildschirm oder App-Wechsel an ('interrupted'); erst eine Berührung darf ihn wieder starten.
  const wake = () => { if (ctx.state !== 'running' && soundOn && !paused) ctx.resume() };
  addEventListener('pointerdown', wake); addEventListener('touchend', wake); addEventListener('keydown', wake);
  // Kette: alles → master (an/aus) → duck (Schlaf) → Kompressor (glättet Häufungen) → Begrenzer (Donner) → Ausgang
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = .01; comp.release.value = .25;
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .1;
  comp.connect(lim).connect(ctx.destination);
  duck = gainTo(comp, 1); master = gainTo(duck, soundOn ? VOL : 0);
  pink = noiseBuf('pink', 7); brown = noiseBuf('brown', 6); white = noiseBuf('white', 2);
  const surf = gainTo(master);
  L = {
    surf, body: bed(brown, [['lowpass', 420, .5]], surf, .95), foam: bed(pink, [['highpass', 700, .5], ['lowpass', 3600, .5]], surf, 1.04), next: ctx.currentTime + .5,
    reef: bed(brown, [['lowpass', 170, .5]], master, .8),
    wind: bed(pink, [['bandpass', 380, .55]], master, .85), leaves: bed(pink, [['highpass', 1600, .5], ['lowpass', 5000, .5]], master, 1.1),
    rain: bed(pink, [['highpass', 450, .5], ['lowpass', 4200, .5]], master, .97), rainLow: bed(brown, [['lowpass', 650, .5]], master, 1.1),
    fire: bed(pink, [['lowpass', 900, .5]], master, .6), water: bed(brown, [['bandpass', 520, .6]], master, 1.2)
  };
  loadSfx();
  if (!soundOn) ctx.suspend();
}

export function setSound(on) {
  soundOn = on; store.set(SNDK, on ? '1' : '0'); if (!ctx) return;
  if (on) ctx.resume();
  master.gain.setTargetAtTime(on ? VOL : 0, ctx.currentTime, .08);
  if (!on) setTimeout(() => { if (!soundOn) ctx.suspend() }, 400);
}
let paused = false;
export function pauseAudio(p) { paused = p; if (!ctx) return; if (p) ctx.suspend(); else if (soundOn) ctx.resume() }

const set = (p, v, tc = .4) => p.setTargetAtTime(v, ctx.currentTime, tc);

// Eine Welle der Strandbrandung: Anlauf (anschwellend, heller), Brechen, dann klingt das Tiefe ab und der Schaum
// zischt beim Rücklauf noch nach.
function wave(t, big) {
  const bg = L.body.g.gain, bf = L.body.f[0].frequency, fg = L.foam.g.gain;
  [bg, bf, fg].forEach(p => p.cancelScheduledValues(t));
  bg.setTargetAtTime(.35 * big, t, .5); bf.setTargetAtTime(650, t, .5);
  bg.setTargetAtTime(big, t + 1.2, .12); bf.setTargetAtTime(1200, t + 1.2, .15); fg.setTargetAtTime(.55 * big, t + 1.3, .2);
  bg.setTargetAtTime(.16, t + 1.8, 1.1); bf.setTargetAtTime(420, t + 1.8, 1.2); fg.setTargetAtTime(.06, t + 3.3, 1.4);
}

export function thunder() {
  if (!ctx || !soundOn || ctx.state !== 'running') return;
  const d = rr(.4, 3), near = d < 1.2, t = ctx.currentTime + d;
  if (B.thunder) { if (near) grain(white, { type: 'highpass', f: 900, q: .5, dur: .25, att: .003, vol: .3, at: d }); shot('thunder', { vol: near ? 1.6 : 1, rate: rr(.8, 1.05), at: d, lp: near ? 9000 : 2500 }); return }
  // naher Einschlag: trockener Schlag vorweg
  if (near) grain(white, { type: 'highpass', f: 900, q: .5, dur: .25, att: .003, vol: .35, at: d });
  // Grollen: tiefes Rauschen, das in zwei, drei Wellen rollt und dumpfer wird
  const s = ctx.createBufferSource(); s.buffer = brown; s.playbackRate.value = .6;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(near ? 700 : 380, t); f.frequency.setTargetAtTime(110, t, 1.4);
  const g = ctx.createGain(), v = near ? 1.4 : .9; g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + (near ? .05 : .4)); g.gain.setTargetAtTime(v * .45, t + .5, .4);
  g.gain.setTargetAtTime(v * .8, t + rr(1, 1.6), .3); g.gain.setTargetAtTime(0, t + 2.2, 1.1);
  s.connect(f).connect(g).connect(master); s.start(t, R() * 2, 7);
}

// Einzelne Geräusche aus dem Spiel (Jagd).
export function sfx(name) {
  if (!ctx || !soundOn || ctx.state !== 'running') return;
  if (name === 'spear') shot('spear', { vol: 1.2, rate: rr(.95, 1.08) }) || grain(pink, { f: 500, q: 1.2, dur: .35, att: .12, vol: .18, sweep: 3 });
  else if (name === 'hit') { grain(brown, { type: 'lowpass', f: 320, dur: .14, att: .004, vol: 1, at: .35 }); grain(pink, { f: 900, dur: .06, att: .002, vol: .08, at: .35 }) }
  else if (name === 'miss') grain(pink, { type: 'lowpass', f: 700, dur: .12, att: .01, vol: .12, at: .45 });
}

function step(ground, k) {
  const v = k * rr(.8, 1.15);
  if (ground === 'water') { grain(pink, { f: rr(700, 1100), q: .5, dur: .28, att: .02, vol: .16 * v }); grain(white, { type: 'highpass', f: 2600, dur: .12, att: .01, vol: .02 * v }) }
  else if (ground === 'sand') { grain(pink, { type: 'lowpass', f: rr(700, 1000), q: .5, dur: .14, att: .02, vol: .12 * v }); grain(white, { f: 2400, q: .8, dur: .05, att: .01, vol: .012 * v }) }
  else if (ground === 'litter') { grain(pink, { f: rr(1100, 1800), q: .6, dur: .12, att: .008, vol: .09 * v }); for (let i = 0; i < 3; i++) grain(white, { f: rr(1800, 3600), q: 1, dur: .012, att: .001, vol: .025 * v, at: rr(0, .08) }) }
  else if (ground === 'rock') { grain(pink, { f: rr(500, 750), q: 1.2, dur: .05, att: .002, vol: .1 * v }); grain(white, { f: 2800, q: 1, dur: .01, att: .001, vol: .02 * v }) }
  else grain(pink, { f: rr(800, 1300), q: .5, dur: .15, att: .03, vol: .07 * v });
}
function splash(vol) { grain(pink, { f: rr(600, 1000), q: .5, dur: .35, att: .03, vol }); grain(brown, { f: 380, q: .6, dur: .3, att: .02, vol: vol * 1.6 }) }
function knock() { grain(brown, { type: 'lowpass', f: 480, dur: .08, att: .002, vol: .7 }); grain(white, { f: rr(900, 1700), q: 1.4, dur: .03, att: .001, vol: .05 }) }
function crackle(k) {
  if (R() < .15) grain(pink, { f: rr(300, 650), q: 1, dur: .045, att: .002, vol: .22 * k });
  else grain(white, { f: rr(900, 3000), q: .8, dur: rr(.004, .02), att: .001, vol: rr(.03, .09) * k });
}
// Tauben (tiefes Gurren) und kleine Vögel. Bewusst selten, leise und unterhalb von 2,6 kHz.
function coo() {
  const f = rr(280, 360), n = 2 + Math.floor(R() * 3), p = rr(-.8, .8);
  for (let i = 0; i < n; i++) note({ f0: f * 1.06, f1: f * .9, t: i * rr(.55, .75), dur: i === n - 1 ? .7 : .42, att: .09, vol: .03, lp: 900, pan: p });
}
function warble() {
  const f = rr(1400, 2300), n = 3 + Math.floor(R() * 4), p = rr(-.9, .9); let t = 0;
  for (let i = 0; i < n; i++) { const d = rr(.07, .14); note({ f0: f * rr(.92, 1.1), f1: f * rr(.85, 1.15), t, dur: d, att: .015, vol: .011, lp: 3200, pan: p, vib: rr(40, 110), vibF: rr(18, 30) }); t += d + rr(.04, .09) }
}
function grunt(k, pan) {
  if (shot('pig', { vol: 1.3 * k, rate: rr(.9, 1.1), pan })) return;
  const n = 2 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) { const t = i * rr(.18, .3), f = rr(75, 105); note({ wave: 'sawtooth', f0: f, f1: f * .85, t, dur: rr(.1, .17), att: .02, vol: .07 * k, lp: 520, pan }); }
  grain(pink, { f: 420, q: 1, dur: .2, att: .02, vol: .04 * k, pan });
}

let acc = 0, gust = .5, gustT = .5, gustN = 0, lastStep = 0, strokeT = 0, workT = 0, birdT = 6, warbT = 20, pigT = 5;
// Jedes Bild aus der Hauptschleife. e: radiale Inselkoordinate der Figur (1 = Küste), h: Höhe, rn: Regen 0…1,
// storm: 0…1, day: 0…1, fireD: Abstand zum nächsten Feuer, shade: unter Bäumen, swim/wade/raft/brush/run/moving:
// Bewegungszustand, walkT: Schrittphase der Figur, act: laufende Tätigkeit (Modus), pig: nächstes Schwein {d, pan}.
export function updAudio(dt, { e, h, rn, storm, day, fireD, shade, swim, wade, raft, brush, run, moving, walkT, act, pig, now }) {
  if (!ctx || ctx.state !== 'running') return;
  const T = ctx.currentTime;

  // Ereignisse jedes Bild
  const st = Math.floor(walkT / Math.PI);
  if (st !== lastStep) {
    lastStep = st;
    if (moving && !swim && !raft) {
      const ground = wade ? 'water' : h > 60 && !shade ? 'rock' : e > .92 && h < 4 ? 'sand' : shade ? 'litter' : 'grass';
      stepShot(ground, run ? 1.25 : 1) || step(ground, run ? 1.35 : 1);
      if (brush) grain(pink, { type: 'highpass', f: 1500, q: .5, dur: .35, att: .08, vol: .07 });
    }
  }
  if ((swim && !SL?.swim || raft) && moving) { strokeT -= dt; if (strokeT <= 0) { strokeT = raft ? .8 : .78; splash(raft ? .07 : .1) } } else strokeT = .2;
  if (act === 'action' && !SL?.work) { workT -= dt; if (workT <= 0) { workT = rr(.45, .8); R() < .75 ? knock() : grain(pink, { type: 'highpass', f: 1200, q: .5, dur: .25, att: .05, vol: .05 }) } }
  if (!SL?.fire && fireD < 12 && R() < dt * 14 * (1 - fireD / 12)) crackle(1 - fireD / 12);
  if (!SL?.rain && rn > .05 && R() < dt * rn * (shade ? 5 : 12)) shade ? grain(pink, { type: 'lowpass', f: rr(900, 1500), dur: .05, att: .002, vol: rr(.04, .09) }) : grain(white, { f: rr(1500, 3200), q: 2, dur: rr(.01, .025), att: .001, vol: rr(.01, .035), pan: rr(-.8, .8) });
  const quiet = rn < .3 && storm < .2;
  birdT -= dt; if (birdT <= 0) { birdT = rr(7, 18); if (day > .3 && quiet && h < 120 && !swim && !SL?.jungle_day) coo() }
  warbT -= dt; if (warbT <= 0) { warbT = rr(14, 34); if (day > .35 && quiet && shade && !SL?.jungle_day) warble() }
  pigT -= dt; if (pigT <= 0) { pigT = rr(4, 11); if (pig && pig.d < 32) grunt(1 - pig.d / 32, pig.pan) }

  // Lautstärken zehnmal pro Sekunde (spart Automationsereignisse, vor allem in Safari)
  acc += dt; if (acc < .1) return; acc = 0;
  gustN -= .1; if (gustN <= 0) { gustN = rr(2, 6); gustT = rr(.15, 1) }
  gust += (gustT - gust) * .06;
  if (L.next < T) L.next = T + .05;
  if (!SL?.surf && L.next - T < .3) { wave(L.next, rr(.6, 1)); L.next += rr(6.5, 11) * (1 - storm * .35) }
  const near = cl((e - .78) / .22) ** 2, sleep = act === 'sleep';
  set(duck.gain, sleep ? .45 : 1, .5);
  set(L.surf.gain, (swim || raft ? .55 : near * .55 + .01) * (1 + storm * .6), .5);
  set(L.reef.g.gain, (.05 + near * .12) * (1 + storm * 1.5) * (.85 + .15 * Math.sin(now * .0004)), 1);
  set(L.wind.f[0].frequency, 260 + gust * 300 + storm * 160, .8);
  set(L.wind.g.gain, (.05 + cl(h, 0, 200) * .0012 + storm * .32 + rn * .03) * (.4 + .6 * gust), .6);
  set(L.leaves.g.gain, (shade ? .016 + .05 * gust * gust : .004 * gust) * (1 + storm * 1.5), .6);
  set(L.rain.g.gain, rn * (.2 + storm * .12) * (shade ? .7 : 1), .6);
  set(L.rainLow.g.gain, rn * (.04 + storm * .2), .8);
  set(L.fire.g.gain, fireD < 14 ? (1 - fireD / 14) ** 2 * .12 * rr(.7, 1.15) : 0, .15);
  set(L.water.g.gain, swim && SL?.swim ? 0 : swim ? (moving ? .16 : .1) : raft ? .08 : wade ? .05 : 0, .3);
  if (!SL) return;
  // Aufnahmen: jede Schicht ersetzt ihr prozedurales Gegenstück (das dann stumm bleibt).
  const A = (k, v, tc = .6, ...off) => { if (SL[k]) { set(SL[k].g.gain, v, tc); off.forEach(p => set(p, 0, .4)) } };
  const inner = 1 - near, dayK = cl((day - .15) / .3), nightK = 1 - cl((day - .05) / .25), calm = 1 - cl(rn * .6 + storm);
  A('surf', (swim || raft ? .7 : near * .9 + .02) * (1 + storm * .5), .5, L.surf.gain);
  A('reef', (.1 + near * .3) * (1 + storm * 1.2), 1, L.reef.g.gain);
  A('wind', (.12 + cl(h, 0, 200) * .002 + rn * .05) * (.45 + .55 * gust) * (shade ? 1.2 : .8) * (1 - storm * .6), .6, L.wind.g.gain, L.leaves.g.gain);
  A('storm', storm * (.7 + .3 * gust), .8);
  A('rain', rn * (.55 + storm * .3) * (shade ? .75 : 1), .6, L.rain.g.gain, L.rainLow.g.gain);
  A('jungle_day', dayK * calm * (shade ? .55 : .12 + inner * .25) * (h > 120 ? .4 : 1) * (swim ? .2 : 1), 1.5);
  A('night', nightK * calm * (shade ? .5 : .32) * (swim ? .3 : 1), 1.5);
  A('fire', fireD < 14 ? (1 - fireD / 14) ** 2 * .75 : 0, .3, L.fire.g.gain);
  A('swim', swim ? (moving ? .6 : .18) : 0, .25);
  A('work', act === 'action' ? .45 : 0, .15);
}
