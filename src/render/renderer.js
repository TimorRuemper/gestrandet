// Renderer, Szene, Kamera, Licht, globale Uniforms, Nachbearbeitung.
// WebGPURenderer fällt ohne WebGPU (oder ohne sicheren Kontext, z. B. http im WLAN) automatisch auf WebGL 2 zurück.
import * as THREE from 'three/webgpu';
import { uniform, pass, renderOutput, Fn, vec3, vec4, float, mix, smoothstep, clamp, exp, luminance, screenUV, positionView, positionWorld, cameraPosition, fog } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { QS, quality, BUILD_R, FORCE_WEBGL } from '../config.js';
import { godrays } from './godrays.js';

// Farben: three.js rechnet heute mit Farbmanagement. new Color(hex) liefert schon lineare Werte
// (im Prototyp brauchte es dafür CL()). RAW(hex) übernimmt die Hex-Werte ohne Umrechnung, so wie r128
// sie bei Licht- und Effektfarben benutzt hat. Damit bleibt der Look des Prototyps erhalten.
export const C = h => new THREE.Color(h);
export const RAW = h => new THREE.Color().setHex(h, THREE.LinearSRGBColorSpace);

// r128 nutzte das alte Lichtmodell, das direkte Lichter intern mit PI multiplizierte.
// Heute ist das Modell physikalisch, deshalb werden die Prototyp-Intensitäten mit PI skaliert.
export const LEGACY = Math.PI;

export const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xbfd8e6, .0045);
export const camera = new THREE.PerspectiveCamera(42, 1, .3, 3500);
export const hemi = new THREE.HemisphereLight(RAW(0xdfefff), RAW(0x6a5c40), .35 * LEGACY);
export const sun = new THREE.DirectionalLight(RAW(0xfff1d6), 2.5 * LEGACY);
// Punktlichter: r128 nutzte einen linearen Abfall bis zur Reichweite. Ein Abfall mit decay 1 und höherer
// Intensität kommt dem Bild im Prototyp im Bereich 1 bis 10 m am nächsten.
export const fireLight = new THREE.PointLight(RAW(0xff8a3d), 0, 22, 1), torchLight = new THREE.PointLight(RAW(0xffa850), 0, 16, 1);
export const POINT_GAIN = 6.8;

// Gemeinsame Uniforms für alle Shader.
export const uP = uniform(new THREE.Vector3());   // Position der Figur
export const uR = uniform(BUILD_R - 55);           // Radius, ab dem das Ferngelände sichtbar wird
export const T0 = uniform(0);                      // Zeit in Sekunden
export const WIND = uniform(1);                    // Windstärke

export let renderer = null, pipeline = null, isWebGPU = false, maxAniso = 1;

export async function initRenderer(canvas) {
  const q = QS[quality];
  renderer = new THREE.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance', forceWebGL: FORCE_WEBGL });
  await renderer.init();
  isWebGPU = !!renderer.backend.isWebGPUBackend;
  renderer.setPixelRatio(Math.min(devicePixelRatio, q.pr));
  renderer.shadowMap.enabled = !!q.shadow;
  renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoft gibt es im WebGPURenderer nicht mehr, PCF filtert dort selbst weich
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  maxAniso = renderer.getMaxAnisotropy();

  scene.add(hemi);
  sun.castShadow = !!q.shadow;
  sun.shadow.mapSize.set(q.sh, q.sh);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 340 });
  sun.shadow.bias = -.0005; sun.shadow.normalBias = .04;
  scene.add(sun, sun.target, fireLight, torchLight);
  return renderer;
}

// Bloom und Godrays nur auf Hoch. Die Schwelle liegt höher als im Prototyp, weil der Pass heute vor dem Tonemapping
// auf HDR-Werten arbeitet (r128: danach, auf Werten bis 1).
export function setupPost() {
  if (quality === 'niedrig') return;
  pipeline = new THREE.RenderPipeline(renderer);
  pipeline.outputColorTransform = false;
  const scenePass = pass(scene, camera);
  let col = scenePass.getTextureNode('output');
  if (QS[quality].bloom) col = col.add(bloom(col, .26, .5, 1.4));
  let out = renderOutput(col);
  // Godrays nach dem Tonemapping als Screen-Überblendung: vor HDR-Werten um die tiefe Sonne gingen sie unter.
  if (QS[quality].rays) { const r = godrays(scenePass.getTextureNode('depth')); out = vec4(vec3(1).sub(vec3(1).sub(out.rgb).mul(vec3(1).sub(r))), 1) }
  pipeline.outputNode = grade(out);
}

// Farbkorrektur (Phase 2, Hoch und Mittel) nach Tonemapping im Anzeige-Farbraum: etwas mehr Sättigung und Kontrast,
// Schatten leicht kühl, Lichter leicht warm, sanfte Vignette. Richtung: Palm Cove (docs/OPTIK.md).
export const GRADE = { sat: uniform(1.14), con: uniform(1.06), vig: uniform(.2) };
const grade = Fn(([c]) => {
  const l = luminance(c.rgb);
  let x = mix(vec3(l), c.rgb, GRADE.sat);
  x = x.sub(.5).mul(GRADE.con).add(.5);
  x = x.add(vec3(-.012, .004, .016).mul(smoothstep(.55, 0, l))).add(vec3(.022, .01, -.012).mul(smoothstep(.45, 1, l)));
  x = x.mul(float(1).sub(smoothstep(.45, .95, screenUV.sub(.5).length()).mul(GRADE.vig)));
  return vec4(clamp(x, 0, 1), 1);
});

// Höhennebel (Phase 2): dicht über dem Meer, dünner in den Bergen, so bleibt der Vulkan klarer und die Ferne dunstig.
// Farbe und Grunddichte setzt die Hauptschleife über scene.fog (wie bisher), dieser Knoten liest sie.
export const uFogCol = uniform(new THREE.Color(.75, .85, .9)), uFogD = uniform(.0045);
scene.fogNode = fog(uFogCol, Fn(() => {
  const d = positionView.z.negate(), hAvg = positionWorld.y.add(cameraPosition.y).mul(.5).max(0);
  const dens = uFogD.mul(exp(hAvg.div(-90)).mul(.75).add(.25));
  return float(1).sub(exp(dens.mul(d).pow(2).negate()));
})());

export function render() {
  // Bei Leinwandgröße 0 (eingeklapptes Fenster) nicht rendern, sonst meldet WebGPU ungültige Texturen.
  if (!innerWidth || !innerHeight) return;
  if (pipeline) pipeline.render(); else renderer.render(scene, camera);
}

export function resize() {
  const w = innerWidth, h = innerHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
