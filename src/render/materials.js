// Materialien. Vegetation und Gelände sind in TSL geschrieben (ersetzt die onBeforeCompile-Shader des Prototyps)
// und laufen damit unter WebGPU und WebGL 2 gleich.
import * as THREE from 'three/webgpu';
import { Fn, If, Discard, attribute, texture, normalMap, positionLocal, positionWorld, normalViewGeometry, materialColor, materialRoughness, uv, vertexColor, vec2, vec3, sin, cos, mix, min, exp, smoothstep } from 'three/tsl';
import { TX, PH } from './textures.js';
import { C, uP, uR, T0, WIND } from './renderer.js';
import { oceanAt, eFrom, SWASH_H, uCaustic } from './ocean.js';

export let vegMat, vegHlMat, terrainMat, farMat, SMAT;

// Vegetation: ein Material für alle Pflanzen eines Chunks. Wind verschiebt jede Ecke nach ihrem Windgewicht aw
// (Stamm 0, Blattspitzen bis 1). Der Schattenpass übernimmt positionNode, Karte und alphaTest automatisch,
// Schatten wehen also mit und haben die Blattform (im Prototyp brauchte es dafür ein eigenes Tiefenmaterial).
function vegetationMaterial(hl = false) {
  const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, map: TX.atlas, alphaTest: .45, side: THREE.DoubleSide, roughness: .95, metalness: 0, envMapIntensity: .7 });
  const aw = attribute('aw', 'float');
  const p = positionLocal;
  const ph = T0.mul(1.6).add(p.x.mul(.33)).add(p.z.mul(.27));
  m.positionNode = p.add(vec3(sin(ph), sin(ph.mul(1.31)).mul(.35), cos(ph.mul(.83))).mul(aw.mul(.07).mul(WIND)));
  // Kronen nutzen Kugelnormalen. Auf Rückseiten nicht umdrehen, sonst werden Blätter fleckig (wie im Prototyp).
  m.normalNode = normalViewGeometry;
  // Hervorhebung eines gewählten Objekts (render/select.js): gleiche Form und gleicher Wind, aber aufgehellt.
  if (hl) { m.emissiveNode = texture(TX.atlas, uv()).rgb.mul(vertexColor()).mul(.5); m.depthFunc = THREE.LessEqualDepth }
  return m;
}

// Gelände: Grundfarbe aus Vertex-Farben, darüber vier Detailtexturen nach Splat-Gewichten (Sand, Gras, Fels, Laubstreu)
// und eine großräumige Helligkeitsvariation. Das Ferngelände verwirft alles innerhalb des Chunk-Radius um die Figur.
function terrainMaterial(far) {
  const photo = !!PH.sand;
  const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .96, metalness: 0, normalMap: TX.gn, normalScale: new THREE.Vector2(.38, .38) });
  const sp = attribute('splat', 'vec4');
  const q = positionWorld.xz;
  // Phase 2: nasser Sand bis über die Höhe der Strandbrandung (dunkel, glänzend) und Kaustiken auf dem Grund unter Wasser.
  const y = positionWorld.y, oc = oceanAt(q), e = eFrom(oc), seaSide = smoothstep(.93, .97, e);
  const wet = smoothstep(SWASH_H + .38, SWASH_H + .02, y).mul(seaSide);
  // Sand: Foto (Aerial Beach 01) statt gemalter Textur. Das Foto ist sehr gleichmäßig, daher Kontrast verstärkt und auf
  // die Helligkeit der alten Detailtextur (0,84) gebracht; die Farbe kommt weiter aus den Vertex-Farben.
  // Nasser Streifen: Damp Beach Sand 02, bezogen auf den Mittelwert des trockenen Fotos, dunkelt also von selbst ab (etwa 0,6).
  // Gelände-UV ist xz/7, Sand also alle 3 m (uv * 2,33), nasser Sand alle 2,5 m.
  let sandDet;
  if (photo) {
    const k = .84 / .524;
    const st = texture(PH.sand, uv().mul(2.33)).rgb, stl = st.r.add(st.g).add(st.b).div(3);
    const dry = mix(vec3(stl, stl, stl), st, .5).mul(2.6 * k).sub(1.6 * .524 * k);
    const wt = texture(PH.wet, uv().mul(2.8)).rgb, wl = wt.r.add(wt.g).add(wt.b).div(3);
    const wetC = mix(vec3(wl, wl, wl), wt, .55).mul(k);
    sandDet = mix(dry, wetC, wet);
  } else sandDet = texture(TX.sand, q.mul(.22)).rgb;
  const det = sandDet.mul(sp.x)
    .add(texture(TX.grass, q.mul(.17)).rgb.mul(sp.y))
    .add(texture(TX.rock, q.mul(.11)).rgb.mul(sp.z))
    .add(texture(TX.litter, q.mul(.19)).rgb.mul(sp.w));
  const macro = texture(TX.grass, q.mul(.0123)).g.mul(.32).add(.84);
  const under = smoothstep(.05, .6, y.negate()).mul(seaSide).mul(exp(y.mul(.12)));
  const rq = vec2(q.x.mul(.8).sub(q.y.mul(.6)), q.x.mul(.6).add(q.y.mul(.8)));
  const caus = min(texture(TX.caus, q.mul(.09).add(T0.mul(vec2(.021, .013)))).r, texture(TX.caus, rq.mul(.115).sub(T0.mul(vec2(.016, -.012)))).r).mul(3.2);
  // materialColor bleibt drin, damit material.color (Regen dunkelt den Boden) weiter wirkt.
  // Unter Wasser schluckt die Wassersäule zuerst Rot, dann Grün: heller Sand wird türkis, tiefer Grund blau.
  // Mit Foto dunkelt der nasse Sand schon über die Textur, die pauschale Abdunklung gilt dann nur für den Rest.
  const wetDark = photo ? wet.mul(sp.x.oneMinus()) : wet;
  const wd = y.negate().max(0).mul(seaSide), absorb = exp(vec3(wd.mul(-.55), wd.mul(-.11), wd.mul(-.08)));
  const col = materialColor.mul(det).mul(macro.mul(1.05)).mul(mix(1, .6, wetDark)).mul(caus.mul(under).mul(uCaustic).add(1)).mul(absorb);
  m.roughnessNode = mix(materialRoughness, .2, wet.mul(.85));
  // Normalen: auf Sand die Rippel aus dem Foto (trocken stärker, nass flacher), sonst die gemalte Normalenkarte.
  // Gemischt wird im Tangentenraum, beide Karten laufen über dieselbe UV, also eine TBN-Rechnung.
  if (photo && !far) {
    const nS = mix(texture(PH.sandN, uv().mul(2.33)).rgb, texture(PH.wetN, uv().mul(2.8)).rgb, wet);
    const packed = mix(texture(TX.gn, uv()).rgb, nS, sp.x), s_ = mix(.38, mix(1.1, .7, wet), sp.x);
    m.normalNode = normalMap(packed, vec2(s_, s_));
  }
  m.colorNode = far ? Fn(() => { If(q.sub(uP.xz).length().lessThan(uR), () => { Discard() }); return col })() : col;
  return m;
}

export function initMaterials() {
  vegMat = vegetationMaterial(); vegHlMat = vegetationMaterial(true);
  terrainMat = terrainMaterial(false);
  farMat = terrainMaterial(true);
  const S_ = (c, map, o = {}) => new THREE.MeshStandardMaterial({ color: C(c), map: map || null, roughness: o.r ?? .9, metalness: 0, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.tr, opacity: o.op ?? 1 });
  SMAT = { wood: S_(0x9a7a55, TX.wood), bam: S_(0xbdb474, TX.wood), thatch: S_(0xd8bf80, TX.thatch, { ds: 1 }), leaf: S_(0x8fae5a, TX.thatch, { ds: 1 }), stone: S_(0x8b877a, TX.rock, { r: .95 }), wall: S_(0xa08860, TX.wattle), mat: S_(0xd8bd80, TX.wattle), fern: S_(0x5d9a46, TX.thatch), dark: S_(0x3a2f25), rat: S_(0x6a5a50), fish: S_(0x9fb3b8, null, { r: .35 }), funnel: S_(0x6aa043, TX.thatch, { ds: 1 }), basket: S_(0xbdb474, TX.wattle, { ds: 1 }), water: S_(0x3f8ea0, null, { r: .08 }), char: S_(0x2a2420, null, { r: 1 }) };
}

export const M = (c, r = .8) => new THREE.MeshStandardMaterial({ color: C(c), roughness: r, metalness: 0 });
