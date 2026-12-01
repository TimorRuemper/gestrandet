// Ton (Phase 3), komplett prozedural mit WebAudio, ohne Audiodateien: Brandung (im Takt der Strandbrandung), Wind,
// Regen, Feuerknistern, Vögel am Tag, Grillen nachts, Donner. Startet mit dem ersten Klick (Browser verlangen eine
// Nutzergeste), pausiert mit dem Spiel und lässt sich im Pausenmenü abschalten (Einstellung bleibt gespeichert).
import { store } from '../core/util.js';

const SNDK = 'gestrandet_sound_v1';
let ctx = null, master = null, noise = null, L = null;
export let soundOn = store.get(SNDK) !== '0';

function noiseBuffer() {
  const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
// Dauerrauschen durch einen Filter, mit eigener Lautstärke.
function layer(type, freq, q = .7) {
  const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true; src.playbackRate.value = .5 + Math.random();
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.value = 0;
  src.connect(f).connect(g).connect(master); src.start(Math.random() * 2);
  return { f, g };
}

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return; // kein WebAudio: Spiel läuft stumm
  ctx = new AC(); master = ctx.createGain(); master.gain.value = soundOn ? .8 : 0; master.connect(ctx.destination);
  noise = noiseBuffer();
  L = { surf: layer('lowpass', 520), reef: layer('lowpass', 260), wind: layer('bandpass', 600, .9), rain: layer('highpass', 1400), rumble: layer('lowpass', 160) };
  // Grillen: hoher Ton, schnell und langsam pulsiert.
  const osc = ctx.createOscillator(); osc.frequency.value = 4700;
  const am = ctx.createGain(); am.gain.value = 0; const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 28;
  const lfoG = ctx.createGain(); lfoG.gain.value = .5; lfo.connect(lfoG).connect(am.gain);
  const cg = ctx.createGain(); cg.gain.value = 0; osc.connect(am).connect(cg).connect(master); osc.start(); lfo.start();
  L.crickets = { g: cg };
}

export function setSound(on) { soundOn = on; store.set(SNDK, on ? '1' : '0'); if (master) master.gain.setTargetAtTime(on ? .8 : 0, ctx.currentTime, .1) }
export function pauseAudio(p) { if (!ctx) return; if (p) ctx.suspend(); else ctx.resume() }

const set = (l, v, tc = .4) => l.g.gain.setTargetAtTime(v, ctx.currentTime, tc);

function chirp() {
  const t0 = ctx.currentTime, n = 2 + Math.floor(Math.random() * 4), f0 = 1900 + Math.random() * 2600, pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - .8; pan.connect(master);
  for (let i = 0; i < n; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * (.1 + Math.random() * .06);
    o.frequency.setValueAtTime(f0 * (1 + (Math.random() - .5) * .2), t); o.frequency.exponentialRampToValueAtTime(f0 * (.75 + Math.random() * .6), t + .08);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + .09);
    o.connect(g).connect(pan); o.start(t); o.stop(t + .1);
  }
}
function crackle(vol) {
  const t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise; s.playbackRate.value = 1.5 + Math.random();
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 3500; f.Q.value = 1.2;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .03 + Math.random() * .05);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 3, .1);
}
export function thunder() {
  if (!ctx || !soundOn) return;
  const t = ctx.currentTime + .4 + Math.random() * 2.5, s = ctx.createBufferSource(); s.buffer = noise; s.playbackRate.value = .35;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180 + Math.random() * 160;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9, t + .08); g.gain.exponentialRampToValueAtTime(.001, t + 3.5);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 2, 3.6);
}

// Jedes Bild aus der Hauptschleife. e: radiale Inselkoordinate der Figur (1 = Küste), h: Höhe, rn: Regen, storm: 0…1,
// day: 0…1, fireD: Abstand zum nächsten Feuer, shade: unter Bäumen, swim: im Wasser, now: Zeit in ms.
export function updAudio(dt, { e, h, rn, storm, day, fireD, shade, swim, now }) {
  if (!ctx || ctx.state !== 'running') return;
  const near = Math.max(0, Math.min(1, (e - .9) / .1)), pulse = .5 + .5 * Math.sin(now * .001 * 2 * Math.PI / 7);
  set(L.surf, (swim ? .5 : near * near * (.1 + .3 * pulse * pulse)) * (1 + storm * .8), .3);
  set(L.reef, (.05 + near * .1) * (1 + storm * 1.5));
  L.wind.f.frequency.setTargetAtTime(450 + 250 * Math.sin(now * .00023) + storm * 300, ctx.currentTime, .8);
  set(L.wind, .02 + Math.max(0, h) * .0006 + storm * .22 + rn * .03, 1);
  set(L.rain, rn * (.12 + storm * .2), .6);
  set(L.rumble, fireD < 12 ? (1 - fireD / 12) * .12 : 0);
  set(L.crickets, (1 - day) * (shade ? .03 : .015) * (1 - rn));
  if (fireD < 10 && Math.random() < dt * 9) crackle((1 - fireD / 10) * .25);
  if (day > .35 && shade && !rn && Math.random() < dt * .22) chirp();
}
