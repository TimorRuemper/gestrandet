// Regen: 1000 Linien in einem Würfel um die Figur, fallen im Hauptschleifen-Takt.
import * as THREE from 'three/webgpu';
import { scene, RAW } from './renderer.js';

export const RN = 1000;
export const rainPos = new Float32Array(RN * 6);
for (let i = 0; i < RN; i++) { const x = (Math.random() - .5) * 50, y = Math.random() * 26, z = (Math.random() - .5) * 50; rainPos.set([x, y, z, x + .05, y + .6, z], i * 6) }
export const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
export let rain = null;
export function buildRain() {
  rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: RAW(0xcfe3ee), transparent: true, opacity: .42 }));
  rain.frustumCulled = false; scene.add(rain);
}
