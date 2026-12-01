// Gras: bis 150.000 Halme in einem Fenster um die Figur.
// Neu: Ein Compute-Shader rechnet pro Halm Position, Höhe (aus der Höhentextur), Dichte, Ausblendung, Bauten-Aussparung,
// Wind und das Niedertreten durch die Figur. Der Vertex-Shader liest nur noch das Ergebnis. Im Prototyp lief das alles
// pro Ecke (5 Ecken, je 4 Texturzugriffe). Neu ist auch, dass niedergetretenes Gras sich langsam wieder aufrichtet.
import * as THREE from 'three/webgpu';
import {
  Fn, Loop, If, instancedArray, instanceIndex, uniform, uniformArray, textureLoad, ivec2, float, vec2, vec3, vec4,
  floor, fract, mix, mod, step, smoothstep, length, sin, cos, min, exp, select, clamp, positionGeometry, normalViewGeometry
} from 'three/tsl';
import { clamp as clampN, mulberry } from '../core/util.js';
import { QS, quality } from '../config.js';
import { H, HALF } from '../world/terrain.js';
import { scene, T0, WIND, C } from './renderer.js';
import { tsplat } from './chunks.js';
import { structs, SD } from '../game/structures.js';

export let grass = null, grassCompute = null;
const HT_ST = 64 / 24, HT_N = 576;
export const GU = { uCenter: uniform(new THREE.Vector3()), uPlayer: uniform(new THREE.Vector3()), uS: uniform(52), uDT: uniform(0), uStr: uniformArray(Array.from({ length: 16 }, () => new THREE.Vector4(0, 0, -1, 0)), 'vec4') };

// Höhe (r) und Grasdichte (g) im Raster der Chunk-Geometrie, als Float-Textur (im Prototyp in 8 bit gepackt).
function buildHeightTex() {
  const N = HT_N, st = HT_ST, hs = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) hs[j * N + i] = H(-HALF + i * st, -HALF + j * st);
  const d = new Float32Array(N * N * 2), c = new THREE.Color(), w = [0, 0, 0, 0];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, h = hs[k], x = -HALF + i * st, z = -HALF + j * st; let dn = 0;
    if (h > .6 && Math.abs(x) < 720 && Math.abs(z) < 720) { const hx = (hs[k + (i < N - 1 ? 1 : 0)] - hs[k - (i > 0 ? 1 : 0)]) / (2 * st), hz = (hs[k + (j < N - 1 ? N : 0)] - hs[k - (j > 0 ? N : 0)]) / (2 * st); tsplat(x, z, h, 1 / Math.hypot(hx, hz, 1), c, w, false); dn = clampN(w[1] + w[3] * .32, 0, 1) }
    d[k * 2] = h; d[k * 2 + 1] = dn
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t
}

export function buildGrass() {
  const q = QS[quality], five = q.gv === 5, n = q.gn;
  GU.uS.value = q.gs;
  const ht = buildHeightTex();

  // Je Halm: Lage im Fenster (x, z), Drehung, Zufallswert (bestimmt Höhe, Breite, Helligkeit und ob er bei der Dichte überlebt).
  const ofs = new Float32Array(n * 4), r = mulberry(55); for (let i = 0; i < n; i++) { ofs[i * 4] = r() * q.gs; ofs[i * 4 + 1] = r() * q.gs; ofs[i * 4 + 2] = r() * 6.283; ofs[i * 4 + 3] = r() }
  const ofsBuf = instancedArray(ofs, 'vec4');
  const posBuf = instancedArray(n, 'vec4'); // Fußpunkt x, Boden y, z, Halmhöhe (0 = ausgeblendet)
  const dynBuf = instancedArray(n, 'vec4'); // Biegung durch die Figur (xy, bleibt über Bilder erhalten), Wind (zw)

  const hgt = Fn(([wp]) => {
    const g = wp.add(HALF).div(HT_ST), i = floor(g), f = g.sub(i);
    const tc = ivec2(clamp(i, 0, HT_N - 2));
    const A = textureLoad(ht, tc), B = textureLoad(ht, tc.add(ivec2(1, 0))), Cc = textureLoad(ht, tc.add(ivec2(0, 1))), D = textureLoad(ht, tc.add(ivec2(1, 1)));
    return mix(mix(A.xy, B.xy, f.x), mix(Cc.xy, D.xy, f.x), f.y);
  });

  grassCompute = Fn(() => {
    const o = ofsBuf.element(instanceIndex);
    const S = GU.uS, org = GU.uCenter.xz.sub(S.mul(.5));
    const wp = org.add(mod(o.xy.sub(org), S));
    const hd = hgt(wp);
    const pd = length(wp.sub(GU.uPlayer.xz));
    const keep = step(o.w, hd.y.mul(1.05)).mul(smoothstep(S.mul(.5), S.mul(.5).sub(14), pd)).toVar();
    // Unter Bauten und Feuerstellen kein Gras.
    Loop(16, ({ i }) => { const s = GU.uStr.element(i); If(s.z.greaterThan(0).and(length(wp.sub(s.xy)).lessThan(s.z)), () => { keep.assign(0) }) });
    const bh = fract(o.w.mul(13.7)).mul(.3).add(.2).mul(keep);
    posBuf.element(instanceIndex).assign(vec4(wp.x, hd.x.sub(.04), wp.y, bh));
    const t = T0;
    const wv = vec2(sin(t.mul(1.25).add(wp.x.mul(.19)).add(wp.y.mul(.13))), cos(t.mul(1.05).add(wp.x.mul(.15)).sub(wp.y.mul(.11)))).mul(WIND.mul(.24))
      .add(sin(t.mul(3.1).add(wp.x.mul(1.7)).add(wp.y.mul(1.3))).mul(WIND.mul(.06)));
    const dp = wp.sub(GU.uPlayer.xz), dl = length(dp);
    const tgt = select(dl.lessThan(1.5), dp.div(dl.add(.001)).mul(float(1).sub(dl.div(1.5))).mul(.95), vec2(0));
    const d = dynBuf.element(instanceIndex), bend = d.xy;
    // Runtergedrückt wird sofort, das Aufrichten dauert etwa zwei Sekunden.
    const nb = select(length(tgt).greaterThan(length(bend)), mix(bend, tgt, min(GU.uDT.mul(20), 1)), mix(bend, tgt, float(1).sub(exp(GU.uDT.mul(-1.5)))));
    d.assign(vec4(nb, wv));
  })().compute(n);

  const g = new THREE.InstancedBufferGeometry();
  const P = five ? [-1, 0, 0, 1, 0, 0, -.62, .5, 0, .62, .5, 0, 0, 1, 0] : [-1, 0, 0, 1, 0, 0, 0, 1, 0], cb = C(0x46652a), cm = C(0x6e973b), ct = C(0xa9cd66), Cl = [], Nn = [];
  (five ? [cb, cb, cm, cm, ct] : [cb, cb, ct]).forEach(c => { Cl.push(c.r, c.g, c.b); Nn.push(0, 1, 0) });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); g.setIndex(five ? [0, 1, 2, 1, 3, 2, 2, 3, 4] : [0, 1, 2]);
  g.instanceCount = n;

  const m = new THREE.MeshLambertNodeMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const Pa = posBuf.toAttribute(), Da = dynBuf.toAttribute(), Oa = ofsBuf.toAttribute(), pg = positionGeometry;
  const bh = Pa.w, bw = fract(Oa.w.mul(7.3)).mul(.5).add(.8).mul(.085);
  const ca = cos(Oa.z), sa = sin(Oa.z), px = pg.x.mul(bw), tt = pg.y.mul(pg.y);
  const off = Da.zw.add(Da.xy).mul(tt.mul(bh).mul(1.6));
  const py = pg.y.mul(bh).mul(float(1).sub(length(Da.xy).mul(tt).mul(.5)));
  m.positionNode = vec3(Pa.x.add(px.mul(ca)).add(off.x), Pa.y.add(py), Pa.z.add(px.mul(sa)).add(off.y));
  m.colorNode = vec3(fract(Oa.w.mul(31.7)).mul(.34).add(.82));
  m.normalNode = normalViewGeometry; // Halme sind beidseitig gleich hell, wie im Prototyp
  grass = new THREE.Mesh(g, m); grass.frustumCulled = false; grass.renderOrder = 3; grass.receiveShadow = true; scene.add(grass);
}

export function updGrass(pp, dt) {
  if (!grass) return;
  GU.uPlayer.value.copy(pp); GU.uCenter.value.copy(pp); GU.uDT.value = dt;
  const A = GU.uStr.array; let k = 0;
  for (const s of structs) { if (k >= 16) break; if (s.stage > 0 || s.t === 'fire') { A[k].set(s.x, s.z, SD[s.t].r * (s.t === 'hut' ? 1.1 : .85), 0); k++ } }
  for (; k < 16; k++)A[k].z = -1;
}
