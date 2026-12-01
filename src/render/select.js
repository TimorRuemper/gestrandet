// Rückmeldung beim Antippen: Zielpunkt auf dem Boden leuchtet kurz auf; ein gewähltes Objekt wird leicht heller.
// Pflanzen und Steine sind in die Chunk-Geometrie gebacken. Für die Hervorhebung wird der Eckbereich des Objekts
// aus dem Chunk kopiert und mit einem aufgehellten Vegetationsmaterial genau darüber gezeichnet (gleicher Wind, gleiche
// Tiefe). Bauten, Tiere und Krabben bekommen eine leichte additive Überlagerung.
import * as THREE from 'three/webgpu';
import { H } from '../world/terrain.js';
import { scene, RAW } from './renderer.js';
import { vegHlMat } from './materials.js';
import { chunks, chunkOf } from './chunks.js';

let ring = null, ringT = 1, hl = null, hlObj = null;
const overlayMat = new THREE.MeshBasicMaterial({ color: RAW(0xfff2d0), transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.LessEqualDepth, fog: false });

export function markTarget(x, z) {
  if (!ring) {
    ring = new THREE.Mesh(new THREE.RingGeometry(.32, .46, 32), new THREE.MeshBasicMaterial({ color: RAW(0xffd9a8), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.renderOrder = 5; scene.add(ring);
  }
  ring.position.set(x, Math.max(H(x, z), 0) + .06, z); ringT = 0; ring.visible = true;
}

export function highlight(o) {
  clearHighlight();
  if (!o) return;
  hlObj = o;
  if (o.g) { // Bau, Tier, Krabbe: Kopie jedes Meshes mit additiver Aufhellung
    hl = []; o.g.traverse(m => { if (m.isMesh && m.visible && m.material !== overlayMat) { const c = new THREE.Mesh(m.geometry, overlayMat); c.renderOrder = 4; m.add(c); hl.push(c) } });
    return;
  }
  const c = chunks.get(chunkOf(o.x, o.z)); if (!c || !c.vm) return;
  const r = c.vm.userData.ranges.find(r => r[2] === o); if (!r) return;
  const src = c.vm.geometry, g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color', 'uv', 'aw']) { const a = src.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(a.array.slice(r[0] * a.itemSize, r[1] * a.itemSize), a.itemSize)) }
  hl = new THREE.Mesh(g, vegHlMat); hl.renderOrder = 4; scene.add(hl);
}
export function clearHighlight() {
  if (Array.isArray(hl)) hl.forEach(c => c.parent && c.parent.remove(c));
  else if (hl) { scene.remove(hl); hl.geometry.dispose() }
  hl = null; hlObj = null;
}
export const highlighted = () => hlObj;

export function updSelect(dt) {
  if (ring && ring.visible) {
    ringT += dt / .8;
    const k = Math.min(1, ringT), s = .7 + k * .9;
    ring.scale.set(s, s, s); ring.material.opacity = (1 - k) * .95;
    if (k >= 1) ring.visible = false;
  }
}
