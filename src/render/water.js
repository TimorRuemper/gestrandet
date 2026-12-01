// Wasser: Meer mit Riffbrandung, Kratersee, Bach. TSL-Port des Prototyp-Shaders.
// Neu: Die großen Wellen kommen aus einem Compute-Shader. Er rechnet jedes Bild ein kachelbares Wellenfeld
// (Summe gerichteter Wellenzüge mit Tiefwasser-Dispersion) in einen Speicherpuffer, das Wassermaterial liest ihn.
// Das Feld ist die Grundlage für echte Wellengeometrie in Phase 2.
import * as THREE from 'three/webgpu';
import {
  Fn, instancedArray, storage, instanceIndex, uniform, uint, int, float, vec2, vec3, vec4, sin, cos, floor, fract, mix,
  smoothstep, normalize, dot, reflect, max, pow, clamp, texture, positionWorld, cameraPosition
} from 'three/tsl';
import { clamp as clampN } from '../core/util.js';
import { H, eOf, inCrater, LAKE_Y, RIM, VX, VZ, STREAM } from '../world/terrain.js';
import { scene, T0 } from './renderer.js';
import { TX } from './textures.js';

export let sea, lake, streamMesh, waveCompute;
export const WU = { uSun: uniform(new THREE.Vector3(0, 1, 0)), uSunCol: uniform(new THREE.Color(1, 1, 1)), uHor: uniform(new THREE.Color(.6, .7, .8)), uZen: uniform(new THREE.Color(.2, .4, .7)), uLight: uniform(1) };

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

// Tiefen- und Brandungstextur aus H: r Meerestiefe, g Seetiefe, b Riffbrandung.
function buildDepthTex() {
  const N = 384, d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -700 + (i + .5) / N * 1400, z = -700 + (j + .5) / N * 1400, h = H(x, z), o = (j * N + i) * 4, e = eOf(x, z);
    d[o] = clampN(-h / 12, 0, 1) * 255; d[o + 1] = inCrater(x, z) ? clampN((LAKE_Y - h) / 12, 0, 1) * 255 : 0; d[o + 2] = Math.exp(-Math.pow((e - 1.12) / .014, 2)) * 255; d[o + 3] = 255
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t
}

// mode 0 Meer, 1 Kratersee, 2 Bach. Die Verzweigung passiert beim Bauen des Shaders, nicht pro Pixel.
function waterMat(mode, depthTex) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.forceSinglePass = true;
  const t = T0, q = positionWorld.xz;
  // Große Wellen aus dem Compute-Feld (ersetzt die gröbste der drei Normalen-Texturebenen des Prototyps).
  // Die beiden feineren Ebenen bleiben Textur: Ihr Rauschen bricht die Himmelsspiegelung wie im Prototyp.
  const w1 = waveAt(q.div(WL));
  const Bb = texture(TX.wn, q.mul(.083).sub(t.mul(vec2(.004, .008)))), b = Bb.xyz.mul(2).sub(1);
  const Cc = texture(TX.wn, q.mul(.23).add(t.mul(vec2(.012, -.006)))), c = Cc.xyz.mul(2).sub(1);
  const fn = mix(.35, 1, w1.w).mul(.5).add(Bb.a.mul(.5));
  // Steilheit der Compute-Wellen, abgestimmt per Pixelvergleich mit dem Prototyp (tools/compare.mjs). In der Ferne
  // ausgeblendet, wie es das Mipmapping bei der Textur im Prototyp tat; das verhindert auch Flimmern.
  const S = smoothstep(260, 50, cameraPosition.sub(positionWorld).length()).mul(5);
  const n = normalize(vec3(w1.x.mul(S.negate()).add(b.x).add(c.x.mul(.6)), mode === 2 ? 2.2 : 3.4, w1.y.mul(S.negate()).add(b.y).add(c.y.mul(.6))));
  const dt = texture(depthTex, q.add(700).div(1400));
  const depth = mode === 0 ? dt.r.mul(12) : mode === 1 ? dt.g.mul(12) : float(.3);
  const V = normalize(cameraPosition.sub(positionWorld));
  const fr = pow(float(1).sub(clamp(dot(n, V), 0, 1)), 5).mul(.98).add(.02);
  const sh = mode === 1 ? vec3(.07, .2, .13) : vec3(.10, .52, .50), dp = mode === 1 ? vec3(.015, .06, .045) : vec3(.004, .05, .12);
  const wc = mix(sh, dp, smoothstep(0, 9, depth)).mul(WU.uLight);
  const R = reflect(V.negate(), n);
  const sky = mix(WU.uHor, WU.uZen, clamp(R.y.mul(1.6), 0, 1)), sd = max(dot(R, WU.uSun), 0);
  let col = mix(wc, sky, fr.mul(.85)).add(WU.uSunCol.mul(pow(sd, 700).mul(7).add(pow(sd, 70).mul(.22))));
  let foam = float(0);
  if (mode === 0) {
    const sh0 = smoothstep(1, 0, depth);
    foam = sh0.mul(smoothstep(.45, .85, fract(depth.mul(1.6).sub(t.mul(.22))).add(fn.mul(.55)).sub(.25))).add(smoothstep(.25, 0, depth).mul(.6))
      .add(dt.b.mul(smoothstep(.35, .8, fn.add(sin(t.mul(1.1).add(q.x.mul(.03)).add(q.y.mul(.02))).mul(.35)))).mul(.9));
  }
  if (mode === 2) foam = smoothstep(.62, .8, fn.add(sin(t.mul(3).add(q.x.mul(.5))).mul(.15))).mul(.35);
  foam = clamp(foam, 0, 1);
  col = mix(col, vec3(.92, .95, .95).mul(WU.uLight), foam.mul(.8));
  const al = mode === 2 ? float(.5) : mix(.18, .97, smoothstep(0, 5.5, depth));
  m.colorNode = col;
  m.opacityNode = clamp(max(al, fr.mul(.92)).add(foam.mul(.7)), 0, 1);
  return m;
}

export function buildWater() {
  waveCompute = buildWaveCompute();
  const depthTex = buildDepthTex();
  sea = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000), waterMat(0, depthTex)); sea.rotation.x = -Math.PI / 2; sea.renderOrder = 1; scene.add(sea);
  lake = new THREE.Mesh(new THREE.CircleGeometry(RIM * .86, 64), waterMat(1, depthTex)); lake.rotation.x = -Math.PI / 2; lake.position.set(VX, LAKE_Y, VZ); lake.renderOrder = 1; scene.add(lake);
  // Bach als Band entlang der Polylinie, leicht über dem eingegrabenen Bett.
  const pts = []; for (let i = 0; i < STREAM.length - 1; i++) { const a = STREAM[i], b = STREAM[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 3); for (let k = 0; k < n; k++)pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]) } pts.push(STREAM[STREAM.length - 1]);
  const pos = []; const side = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, w = 1.6 + Math.min(1.4, i * .02), y = Math.max(.05, H(pts[i][0], pts[i][1]) + .4); return [pts[i][0] - dz / l * w, y, pts[i][1] + dx / l * w, pts[i][0] + dz / l * w, y, pts[i][1] - dx / l * w] };
  for (let i = 0; i < pts.length - 1; i++) { const a = side(i), b = side(i + 1); pos.push(a[0], a[1], a[2], a[3], a[4], a[5], b[0], b[1], b[2], a[3], a[4], a[5], b[3], b[4], b[5], b[0], b[1], b[2]) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); streamMesh = new THREE.Mesh(g, waterMat(2, depthTex)); streamMesh.renderOrder = 1; scene.add(streamMesh);
}
