// Wasser: Meer mit Wellengeometrie und Riffbrandung, Kratersee, Bach.
// Ein Compute-Shader rechnet jedes Bild ein kachelbares Wellenfeld (Summe gerichteter Wellenzüge mit
// Tiefwasser-Dispersion) in einen Speicherpuffer. Das Meer liest daraus Höhe (Vertex) und Neigung (Pixel).
// Dazu kommen Dünung, die aufs Riff läuft und dort bricht, Schaum dahinter, Strandbrandung und Glitzern (ocean.js).
import * as THREE from 'three/webgpu';
import {
  Fn, instancedArray, storage, instanceIndex, uniform, uint, int, float, vec2, vec3, vec4, sin, cos, floor, fract, mix, step,
  smoothstep, normalize, dot, reflect, max, pow, exp, clamp, length, texture, positionWorld, positionLocal, cameraPosition
} from 'three/tsl';
import { QS, quality } from '../config.js';
import { H, LAKE_Y, RIM, VX, VZ, STREAM } from '../world/terrain.js';
import { scene, T0 } from './renderer.js';
import { TX } from './textures.js';
import { oceanTex, oceanAt, eFrom, uSpecDir, uSpecCol, uStorm, swellPhase, swash, SWASH_H, SWELL_K } from './ocean.js';

export let sea, lake, streamMesh, waveCompute;
export const WU = { uHor: uniform(new THREE.Color(.6, .7, .8)), uZen: uniform(new THREE.Color(.2, .4, .7)), uLight: uniform(1) };
const uOrigin = uniform(new THREE.Vector3());

// Wellenfeld: WN x WN Punkte über WL Meter, kachelbar, weil alle Wellenvektoren ganzzahlige Vielfache von 2π/WL sind.
const WN = 128, WL = 40;
// [m, n, Amplitude in m, Phase]; Hauptrichtung grob aus Osten (Passat), dazu kreuzende Dünung.
const WAVES = [[3, 1, .07, 0], [2, -2, .05, 1.3], [5, 2, .035, 2.1], [-1, 4, .03, .4], [7, -3, .02, 5.2], [4, 6, .016, 3.3], [-6, 5, .012, 1.7], [9, 1, .01, 4.4], [11, -7, .007, .9], [-3, 12, .006, 2.6]];
const AMP = WAVES.reduce((s, w) => s + w[2], 0);
const waveBuf = instancedArray(WN * WN, 'vec4'); // (dh/dx, dh/dz, h, Kamm 0..1)

function buildWaveCompute() {
  return Fn(() => {
    const i = instanceIndex;
    const x = float(i.mod(uint(WN))).add(.5).mul(WL / WN), z = float(i.div(uint(WN))).add(.5).mul(WL / WN);
    const gx = float(0).toVar(), gz = float(0).toVar(), h = float(0).toVar();
    for (const [m, n, A, p0] of WAVES) {
      const kx = 2 * Math.PI * m / WL, kz = 2 * Math.PI * n / WL, w = Math.sqrt(9.81 * Math.hypot(kx, kz));
      const ph = x.mul(kx).add(z.mul(kz)).sub(T0.mul(w)).add(p0);
      const s = sin(ph), c = cos(ph);
      h.addAssign(s.mul(A)); gx.addAssign(c.mul(A * kx)); gz.addAssign(c.mul(A * kz));
    }
    waveBuf.element(i).assign(vec4(gx, gz, h, h.div(AMP).mul(.5).add(.5)));
  })().compute(WN * WN);
}

// Bilineares Lesen aus dem Wellenpuffer (Puffer haben keine Hardware-Filterung). Eigener Knoten nur zum Lesen;
// im WebGL-Fallback liest three ihn über eine Textur (PBO).
const waveRead = storage(waveBuf.value, 'vec4', WN * WN).setPBO(true).toReadOnly();
const waveAt = uvIn => {
  const g = fract(uvIn).mul(WN).sub(.5), i0 = floor(g), f = g.sub(i0);
  const x0 = i0.x.add(WN).mod(WN), y0 = i0.y.add(WN).mod(WN), x1 = x0.add(1).mod(WN), y1 = y0.add(1).mod(WN);
  const at = (x, y) => waveRead.element(int(y.mul(WN).add(x)));
  return mix(mix(at(x0, y0), at(x1, y0), f.x), mix(at(x0, y1), at(x1, y1), f.x), f.y);
};

// Form des Meeres an einer Stelle. Gilt für Vertex (Höhe) und Pixel (Neigung der Dünung).
// Lagune ruhig, außerhalb des Riffs volle Wellen; die Dünung steilt am Riff auf (shoal) und ist dahinter verbraucht.
function seaShape(q, e, depth) {
  const ampBase = mix(.35, 1.8, smoothstep(1.07, 1.14, e)).mul(smoothstep(.3, 3, depth)).mul(uStorm.mul(1.3).add(1));
  const ph = swellPhase(e, q), c = cos(ph).mul(.5).add(.5);
  const outer = smoothstep(1.105, 1.125, e);
  const shoal = exp(e.sub(1.124).div(.014).pow(2).negate());
  const swellAmp = outer.mul(shoal.mul(.55).add(.3)).add(float(1).sub(outer).mul(.05)).mul(uStorm.mul(.9).add(1));
  return { ampBase, ph, c, swellAmp };
}

// Radiales Netz um die Kamera: Ringabstand wächst exponentiell (nah etwa 0,5 m, am Rand über 4 km).
function seaGeometry() {
  const hi = QS[quality].gv === 5, NR = hi ? 140 : 118, NS = hi ? 128 : 88, a = 11.66, b = .042 * 140 / NR;
  const pos = [0, 0, 0];
  for (let i = 1; i <= NR; i++) { const r = a * (Math.exp(b * i) - 1); for (let s = 0; s < NS; s++) { const t = s / NS * Math.PI * 2; pos.push(Math.cos(t) * r, 0, Math.sin(t) * r) } }
  const idx = [];
  for (let s = 0; s < NS; s++) idx.push(0, 1 + (s + 1) % NS, 1 + s);
  for (let i = 1; i < NR; i++) for (let s = 0; s < NS; s++) {
    const a0 = 1 + (i - 1) * NS + s, a1 = 1 + (i - 1) * NS + (s + 1) % NS, b0 = a0 + NS, b1 = a1 + NS;
    idx.push(a0, a1, b0, a1, b1, b0);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
}

function seaMat() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.forceSinglePass = true;
  const t = T0;

  // Vertex: Höhe aus Wellenfeld und Dünung, in der Ferne flach (dort ist das Netz zu grob), am Ufer Strandbrandung.
  {
    const pl = positionLocal, wq = pl.xz.add(uOrigin.xz), oc = oceanAt(wq), e = eFrom(oc), depth = oc.r.mul(12);
    const far = smoothstep(700, 250, length(wq.sub(cameraPosition.xz)));
    const { ampBase, c, swellAmp } = seaShape(wq, e, depth);
    const hw = waveAt(wq.div(WL)).z.mul(ampBase).add(swellAmp.mul(pow(c, 3).sub(.25)));
    const hs = swash(e, wq).mul(smoothstep(2.5, .3, depth)).mul(step(.95, e));
    m.positionNode = vec3(pl.x, hw.mul(far).add(hs), pl.z);
  }

  const q = positionWorld.xz, oc = oceanAt(q), e = eFrom(oc), depth = oc.r.mul(12), reef = oc.b;
  const dist = length(cameraPosition.sub(positionWorld));
  const { ampBase, ph, c, swellAmp } = seaShape(q, e, depth);

  // Neigung: Wellenfeld (gewichtet wie die Höhe, in der Ferne ausgeblendet), Dünung, zwei feine Texturebenen.
  const w1 = waveAt(q.div(WL)), fade = smoothstep(260, 50, dist);
  const S = fade.mul(ampBase).mul(4.2);
  const radial = normalize(q), dSw = swellAmp.mul(pow(c, 2)).mul(sin(ph)).mul(-1.5 * SWELL_K / 560);
  const Bb = texture(TX.wn, q.mul(.083).sub(t.mul(vec2(.004, .008)))), b = Bb.xyz.mul(2).sub(1);
  const Cc = texture(TX.wn, q.mul(.23).add(t.mul(vec2(.012, -.006)))), cc = Cc.xyz.mul(2).sub(1);
  const gx = w1.x.mul(S).add(radial.x.mul(dSw).mul(3)), gz = w1.y.mul(S).add(radial.y.mul(dSw).mul(3));
  const lagoonCalm = mix(.55, 1, smoothstep(1.05, 1.12, e));
  const n = normalize(vec3(gx.negate().add(b.x.mul(lagoonCalm)).add(cc.x.mul(.6)), 3.4, gz.negate().add(b.y.mul(lagoonCalm)).add(cc.y.mul(.6))));
  const fn = mix(.35, 1, w1.w).mul(.5).add(Bb.a.mul(.5));

  const V = normalize(cameraPosition.sub(positionWorld));
  const fr = pow(float(1).sub(clamp(dot(n, V), 0, 1)), 5).mul(.98).add(.02);
  // Flachwasser hell und klar (der Grund scheint durch), dann Türkis, Tiefe dunkelblau.
  const shallow = vec3(.16, .62, .58), mid = vec3(.03, .30, .36), deep = vec3(.004, .05, .12);
  const wc = mix(mix(shallow, mid, smoothstep(0, 4, depth)), deep, smoothstep(4, 14, depth)).mul(WU.uLight);
  const R = reflect(V.negate(), n);
  const sky = mix(WU.uHor, WU.uZen, clamp(R.y.mul(2.5).add(.15), 0, 1)), sd = max(dot(R, uSpecDir), 0);
  let col = mix(wc, sky, fr.mul(.8)).add(uSpecCol.mul(pow(sd, 700).mul(7).add(pow(sd, 70).mul(.22))));

  // Glitzern: sehr feine Normalen, sehr enges Glanzlicht. Mit Bloom (Hoch) leuchten die Funken.
  const gT = texture(TX.wn, q.mul(.9).add(t.mul(vec2(.05, .031)))).xyz.mul(2).sub(1);
  const nG = normalize(vec3(gT.x.add(n.x.mul(3)), 1.2, gT.y.add(n.z.mul(3))));
  const sg = max(dot(reflect(V.negate(), nG), uSpecDir), 0);
  col = col.add(uSpecCol.mul(pow(sg, 1800).mul(26)));

  // Brandung am Riff: der Kamm bricht, dahinter bleibt Schaum, der abklingt und Richtung Strand treibt.
  // Das Riff bricht abschnittsweise (Rauschen entlang der Küste), nicht als durchgehende Bahn.
  const breakup = smoothstep(.3, .6, texture(TX.foam, q.mul(.018).add(t.mul(vec2(.004, .003)))).r);
  const breaking = reef.mul(smoothstep(.6, .96, c)).mul(breakup.mul(.8).add(.2));
  const inside = smoothstep(1.128, 1.115, e).mul(smoothstep(1.085, 1.112, e));
  const trail = exp(fract(ph.div(2 * Math.PI)).mul(-4.5)).mul(inside);
  const foamAmt = clamp(breaking.mul(1.1).add(trail.mul(.75).mul(breakup.mul(.6).add(.4))), 0, .92);
  const flowUV = q.mul(.06).add(radial.mul(t.mul(-.035)));
  const P = texture(TX.foam, flowUV).r.mul(.7).add(texture(TX.foam, q.mul(.17).add(t.mul(vec2(.01, .007)))).r.mul(.3));
  // Weicher Rand, innen Blasen und Spitzenmuster, dazu ein milchiger Schleier um den Schaum.
  const lace = texture(TX.foam, q.mul(.45).add(t.mul(vec2(-.02, .015)))).r;
  let foam = smoothstep(float(1).sub(foamAmt), float(1.35).sub(foamAmt), P).mul(lace.mul(.55).add(.45)).mul(foamAmt.pow(.4)).add(foamAmt.mul(.18));
  // Schaumkante am Strand, im Takt der Strandbrandung.
  const sw = swash(e, q).div(SWASH_H);
  const edge = smoothstep(.7, .05, depth).mul(sw.mul(.6).add(.4)).mul(smoothstep(.95, .99, e));
  foam = foam.add(smoothstep(float(1).sub(edge), float(1.2).sub(edge), P).mul(edge)).add(smoothstep(.25, 0, depth).mul(.35).mul(step(.95, e)));
  // Im Sturm Schaumkronen auf dem ganzen Wasser.
  foam = clamp(foam.add(fn.sub(.85).max(0).mul(reef)).add(smoothstep(.7, .93, fn).mul(uStorm).mul(.75)), 0, 1);
  col = mix(col, vec3(1.25, 1.28, 1.3).mul(WU.uLight), foam.mul(.9));

  const al = mix(.12, .96, smoothstep(0, 8, depth));
  m.colorNode = col;
  m.opacityNode = clamp(max(al, fr.mul(.9)).add(foam.mul(.75)), 0, 1);
  return m;
}

// Kratersee (mode 1) und Bach (mode 2): flache Netze, Shading wie in Phase 1, Glanz jetzt auch vom Mond.
function waterMat(mode) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.forceSinglePass = true;
  const t = T0, q = positionWorld.xz;
  const w1 = waveAt(q.div(WL));
  const Bb = texture(TX.wn, q.mul(.083).sub(t.mul(vec2(.004, .008)))), b = Bb.xyz.mul(2).sub(1);
  const Cc = texture(TX.wn, q.mul(.23).add(t.mul(vec2(.012, -.006)))), c = Cc.xyz.mul(2).sub(1);
  const fn = mix(.35, 1, w1.w).mul(.5).add(Bb.a.mul(.5));
  const S = smoothstep(260, 50, cameraPosition.sub(positionWorld).length()).mul(mode === 1 ? 2.5 : 1.5);
  const n = normalize(vec3(w1.x.mul(S.negate()).add(b.x).add(c.x.mul(.6)), mode === 2 ? 2.2 : 3.4, w1.y.mul(S.negate()).add(b.y).add(c.y.mul(.6))));
  const depth = mode === 1 ? oceanAt(q).g.mul(12) : float(.3);
  const V = normalize(cameraPosition.sub(positionWorld));
  const fr = pow(float(1).sub(clamp(dot(n, V), 0, 1)), 5).mul(.98).add(.02);
  const sh = mode === 1 ? vec3(.07, .2, .13) : vec3(.10, .52, .50), dp = mode === 1 ? vec3(.015, .06, .045) : vec3(.004, .05, .12);
  const wc = mix(sh, dp, smoothstep(0, 9, depth)).mul(WU.uLight);
  const R = reflect(V.negate(), n);
  const sky = mix(WU.uHor, WU.uZen, clamp(R.y.mul(1.6), 0, 1)), sd = max(dot(R, uSpecDir), 0);
  let col = mix(wc, sky, fr.mul(.85)).add(uSpecCol.mul(pow(sd, 700).mul(7).add(pow(sd, 70).mul(.22))));
  const foam = mode === 2 ? clamp(smoothstep(.62, .8, fn.add(sin(t.mul(3).add(q.x.mul(.5))).mul(.15))).mul(.35), 0, 1) : float(0);
  col = mix(col, vec3(.92, .95, .95).mul(WU.uLight), foam.mul(.8));
  const al = mode === 2 ? float(.5) : mix(.18, .97, smoothstep(0, 5.5, depth));
  m.colorNode = col;
  m.opacityNode = clamp(max(al, fr.mul(.92)).add(foam.mul(.7)), 0, 1);
  return m;
}

export function buildWater() {
  waveCompute = buildWaveCompute();
  oceanTex();
  sea = new THREE.Mesh(seaGeometry(), seaMat()); sea.frustumCulled = false; sea.renderOrder = 1; scene.add(sea);
  lake = new THREE.Mesh(new THREE.CircleGeometry(RIM * .86, 64), waterMat(1)); lake.rotation.x = -Math.PI / 2; lake.position.set(VX, LAKE_Y, VZ); lake.renderOrder = 1; scene.add(lake);
  // Bach als Band entlang der Polylinie, leicht über dem eingegrabenen Bett.
  const pts = []; for (let i = 0; i < STREAM.length - 1; i++) { const a = STREAM[i], b = STREAM[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 3); for (let k = 0; k < n; k++)pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]) } pts.push(STREAM[STREAM.length - 1]);
  const pos = []; const side = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, w = 1.6 + Math.min(1.4, i * .02), y = Math.max(.05, H(pts[i][0], pts[i][1]) + .4); return [pts[i][0] - dz / l * w, y, pts[i][1] + dx / l * w, pts[i][0] + dz / l * w, y, pts[i][1] - dx / l * w] };
  for (let i = 0; i < pts.length - 1; i++) { const a = side(i), b = side(i + 1); pos.push(a[0], a[1], a[2], a[3], a[4], a[5], b[0], b[1], b[2], a[3], a[4], a[5], b[3], b[4], b[5], b[0], b[1], b[2]) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); streamMesh = new THREE.Mesh(g, waterMat(2)); streamMesh.renderOrder = 1; scene.add(streamMesh);
}

// Das Meeresnetz folgt der Kamera in 4-m-Schritten, damit die Ecken nicht sichtbar über die Wellen wandern.
export function updSea(cam) {
  if (!sea) return;
  sea.position.set(Math.round(cam.x / 4) * 4, 0, Math.round(cam.z / 4) * 4);
  uOrigin.value.copy(sea.position);
}
