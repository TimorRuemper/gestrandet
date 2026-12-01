// Materialien. Vegetation und Gelände sind in TSL geschrieben (ersetzt die onBeforeCompile-Shader des Prototyps)
// und laufen damit unter WebGPU und WebGL 2 gleich.
import * as THREE from 'three/webgpu';
import { Fn, If, Discard, attribute, texture, positionLocal, positionWorld, normalViewGeometry, materialColor, vec3, sin, cos } from 'three/tsl';
import { TX } from './textures.js';
import { C, uP, uR, T0, WIND } from './renderer.js';

export let vegMat, terrainMat, farMat, SMAT;

// Vegetation: ein Material für alle Pflanzen eines Chunks. Wind verschiebt jede Ecke nach ihrem Windgewicht aw
// (Stamm 0, Blattspitzen bis 1). Der Schattenpass übernimmt positionNode, Karte und alphaTest automatisch,
// Schatten wehen also mit und haben die Blattform (im Prototyp brauchte es dafür ein eigenes Tiefenmaterial).
function vegetationMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, map: TX.atlas, alphaTest: .45, side: THREE.DoubleSide, roughness: .95, metalness: 0, envMapIntensity: .7 });
  const aw = attribute('aw', 'float');
  const p = positionLocal;
  const ph = T0.mul(1.6).add(p.x.mul(.33)).add(p.z.mul(.27));
  m.positionNode = p.add(vec3(sin(ph), sin(ph.mul(1.31)).mul(.35), cos(ph.mul(.83))).mul(aw.mul(.07).mul(WIND)));
  // Kronen nutzen Kugelnormalen. Auf Rückseiten nicht umdrehen, sonst werden Blätter fleckig (wie im Prototyp).
  m.normalNode = normalViewGeometry;
  return m;
}

// Gelände: Grundfarbe aus Vertex-Farben, darüber vier Detailtexturen nach Splat-Gewichten (Sand, Gras, Fels, Laubstreu)
// und eine großräumige Helligkeitsvariation. Das Ferngelände verwirft alles innerhalb des Chunk-Radius um die Figur.
function terrainMaterial(far) {
  const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .96, metalness: 0, normalMap: TX.gn, normalScale: new THREE.Vector2(.38, .38) });
  const sp = attribute('splat', 'vec4');
  const q = positionWorld.xz;
  const det = texture(TX.sand, q.mul(.22)).rgb.mul(sp.x)
    .add(texture(TX.grass, q.mul(.17)).rgb.mul(sp.y))
    .add(texture(TX.rock, q.mul(.11)).rgb.mul(sp.z))
    .add(texture(TX.litter, q.mul(.19)).rgb.mul(sp.w));
  const macro = texture(TX.grass, q.mul(.0123)).g.mul(.32).add(.84);
  // materialColor bleibt drin, damit material.color (Nässe dunkelt den Boden) weiter wirkt.
  const col = materialColor.mul(det).mul(macro.mul(1.05));
  m.colorNode = far ? Fn(() => { If(q.sub(uP.xz).length().lessThan(uR), () => { Discard() }); return col })() : col;
  return m;
}

export function initMaterials() {
  vegMat = vegetationMaterial();
  terrainMat = terrainMaterial(false);
  farMat = terrainMaterial(true);
  const S_ = (c, map, o = {}) => new THREE.MeshStandardMaterial({ color: C(c), map: map || null, roughness: o.r ?? .9, metalness: 0, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.tr, opacity: o.op ?? 1 });
  SMAT = { wood: S_(0x9a7a55, TX.wood), bam: S_(0xbdb474, TX.wood), thatch: S_(0xd8bf80, TX.thatch, { ds: 1 }), leaf: S_(0x8fae5a, TX.thatch, { ds: 1 }), stone: S_(0x8b877a, TX.rock, { r: .95 }), wall: S_(0xa08860, TX.wattle), mat: S_(0xd8bd80, TX.wattle), fern: S_(0x5d9a46, TX.thatch), dark: S_(0x3a2f25), rat: S_(0x6a5a50), fish: S_(0x9fb3b8, null, { r: .35 }), funnel: S_(0x6aa043, TX.thatch, { ds: 1 }), basket: S_(0xbdb474, TX.wattle, { ds: 1 }), water: S_(0x3f8ea0, null, { r: .08 }), char: S_(0x2a2420, null, { r: 1 }) };
}

export const M = (c, r = .8) => new THREE.MeshStandardMaterial({ color: C(c), roughness: r, metalness: 0 });
