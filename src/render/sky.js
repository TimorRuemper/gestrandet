// Himmel (Preetham, SkyMesh in TSL), Umgebungslicht per PMREM aus einem zweiten Himmel, Wolkenebene, Sterne.
import * as THREE from 'three/webgpu';
import { uniform, uv, texture, instancedArray, vec3, vec4, pow } from 'three/tsl';
import { SkyMesh } from 'three/addons/objects/SkyMesh.js';
import { mulberry } from '../core/util.js';
import { renderer, scene } from './renderer.js';
import { TX } from './textures.js';

export let sky = null, clouds = null, stars = null;
let sky2 = null, envScene = null, pmrem = null, envRT = null, envT = -1e9, envAng = -99;
export const cloudOfs = uniform(new THREE.Vector2()), cloudCol = uniform(new THREE.Color(1, 1, 1)), cloudOp = uniform(.8), starOp = uniform(0);

function makeSky(scale) {
  const s = new SkyMesh();
  s.scale.setScalar(scale);
  s.turbidity.value = 5; s.rayleigh.value = 1.4; s.mieCoefficient.value = .004; s.mieDirectionalG.value = .82;
  s.cloudCoverage.value = 0; // eigene Wolkenebene wie im Prototyp
  // Der Sky.js von r128 gab die Farbe mit pow(farbe, 1/2,4) aus, SkyMesh liefert rohe HDR-Werte. Ohne diese Kurve
  // wäre der Himmel anders und das Umgebungslicht etwa dreimal so stark wie im Prototyp.
  const base = s.material.colorNode;
  s.material.colorNode = vec4(pow(base.rgb, vec3(1 / 2.4)), 1);
  return s;
}

export function buildSky() {
  sky = makeSky(3000); sky.frustumCulled = false; scene.add(sky);
  // Zweiter Himmel nur für das Umgebungslicht, ohne Sonnenscheibe (sonst harte Glanzpunkte im PMREM).
  sky2 = makeSky(80); sky2.showSunDisc.value = 0; envScene = new THREE.Scene(); envScene.add(sky2);
  pmrem = new THREE.PMREMGenerator(renderer);

  // Wolken: große Ebene in 520 m Höhe, Textur 5-fach gekachelt und langsam verschoben.
  const cm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const ct = texture(TX.cloud, uv().mul(5).add(cloudOfs));
  cm.colorNode = ct.rgb.mul(cloudCol); cm.opacityNode = ct.a.mul(cloudOp);
  clouds = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), cm); clouds.rotation.x = Math.PI / 2; clouds.position.y = 520; scene.add(clouds);

  // Sterne: WebGPU zeichnet Punkte nur 1 px groß. Deshalb instanzierte Sprites mit fester Pixelgröße (PointsNodeMaterial auf Sprite).
  const sp = [], sr = mulberry(5); for (let i = 0; i < 900; i++) { const u = sr() * 2 - 1, t = sr() * 6.283, r = Math.sqrt(1 - u * u); if (u < .04) continue; sp.push(Math.cos(t) * r * 1200, u * 1200, Math.sin(t) * r * 1200) }
  const buf = instancedArray(new Float32Array(sp), 'vec3');
  const sm = new THREE.PointsNodeMaterial({ size: 1.6, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false });
  sm.positionNode = buf.toAttribute(); sm.opacityNode = starOp;
  stars = new THREE.Sprite(sm); stars.count = sp.length / 3; stars.frustumCulled = false; scene.add(stars);
}

// Umgebungslicht neu rechnen, wenn sich die Sonne merklich bewegt hat (spätestens alle 30 s, frühestens alle 1,5 s).
export function updEnv(now, ang, force) {
  if (!pmrem) return;
  if (!force && (now - envT < 1500 || (Math.abs(ang - envAng) < .025 && now - envT < 30000))) return;
  envAng = ang; envT = now;
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) sky2[k].value = sky[k].value;
  sky2.sunPosition.value.copy(sky.sunPosition.value);
  const rt = pmrem.fromScene(envScene, 0, .1, 200);
  if (envRT) envRT.dispose();
  envRT = rt; scene.environment = rt.texture;
}
