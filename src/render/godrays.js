// Godrays (Lichtstrahlen) als günstiger Screen-Space-Effekt, nur auf Hoch (docs/OPTIK.md).
// Verfahren nach GPU Gems 3, Kap. 13 („Volumetric Light Scattering as a Post-Process“):
// 1. Maske in Viertelauflösung: Himmel (Tiefe = leer) in Sonnennähe hell, alles Feste (Bäume, Fels, Figur) schwarz.
// 2. Radiale Unschärfe dieser Maske zur Sonne hin, ebenfalls in Viertelauflösung.
// 3. Ergebnis mal Sonnenfarbe nach dem Tonemapping per Screen-Überblendung auf das Bild legen.
// Auf Mittel und Niedrig wird nichts davon gebaut, die Stufen zahlen also nichts.
import * as THREE from 'three/webgpu';
import { Fn, uniform, vec2, vec3, vec4, float, int, Loop, screenUV, uv, smoothstep, max, dot, pow, step, interleavedGradientNoise, screenCoordinate, rtt } from 'three/tsl';

const SCALE = .25, COUNT = 24;
const uSunUV = uniform(new THREE.Vector2(.5, .5)); // Sonne in Bild-UV (darf außerhalb liegen)
const uSunDir = uniform(new THREE.Vector3(0, 1, 0)); // Richtung zur Sonne (Welt)
const uProjInv = uniform(new THREE.Matrix4()), uCamWorld = uniform(new THREE.Matrix4());
export const uRayCol = uniform(new THREE.Color(0, 0, 0)); // Sonnenfarbe mal Stärke, 0 = aus
export const RAYS = { k: 1.6 }; // Grundstärke, zum Abstimmen über window.__g

export function godrays(depthTex) {
  // Maske: nur leere Pixel (Himmel, Wolkenebene, offenes Meer am Horizont schreiben keine Tiefe) über dem Horizont,
  // gewichtet mit dem Winkel zur Sonne: enger Kern plus breiter Hof.
  const mask = Fn(() => {
    const sky = step(.99999, depthTex.sample(screenUV).r);
    const ndc = vec2(screenUV.x.mul(2).sub(1), screenUV.y.mul(-2).add(1));
    const v = uProjInv.mul(vec4(ndc, 1, 1));
    const dir = uCamWorld.mul(vec4(v.xyz.div(v.w), 0)).xyz.normalize();
    const d = max(dot(dir, uSunDir), 0);
    const w = pow(d, 900).mul(1.5).add(pow(d, 24).mul(.5));
    return vec4(vec3(sky.mul(w).mul(smoothstep(-.01, .04, dir.y))), 1);
  })();
  const maskTex = rtt(mask, null, null, { resolutionScale: SCALE });

  // Radiale Unschärfe zur Sonne. Zufallsversatz je Pixel gegen Streifen.
  const blur = Fn(() => {
    const p = uv().toVar();
    const step_ = uSunUV.sub(p).div(COUNT).toConst();
    p.addAssign(step_.mul(interleavedGradientNoise(screenCoordinate)));
    const sum = float(0).toVar(), w = float(1).toVar();
    Loop({ start: int(0), end: int(COUNT), type: 'int', condition: '<' }, () => {
      sum.addAssign(maskTex.sample(p).r.mul(w));
      w.mulAssign(.93);
      p.addAssign(step_);
    });
    return vec4(vec3(sum.mul(.12)), 1);
  })();
  const rays = rtt(blur, null, null, { resolutionScale: SCALE });
  // Über dem Himmel selbst nur halb so stark: dort ist es um die Sonne schon fast weiß. Sichtbar werden die
  // Strahlen vor Stämmen, Kronen und Boden, wo Licht im Dunst gestreut wird.
  const onSky = step(.99999, depthTex.sample(screenUV).r);
  return rays.sample(screenUV).rgb.mul(uRayCol).mul(onSky.mul(-.5).add(1)).min(1);
}

const _v = new THREE.Vector3(), _f = new THREE.Vector3();
// Jedes Bild aus der Hauptschleife: Sonnenrichtung, Farbe und Sichtbarkeit (0 bis 1, Wolken, Regen, Nacht).
export function updGodrays(camera, sunDir, col, vis) {
  uSunDir.value.copy(sunDir);
  uProjInv.value.copy(camera.projectionMatrixInverse);
  uCamWorld.value.copy(camera.matrixWorld);
  camera.getWorldDirection(_f);
  // Sonne hinter der Kamera: Projektion kippt, Strahlen ausblenden.
  const facing = THREE.MathUtils.smoothstep(_f.dot(sunDir), .05, .45);
  _v.copy(camera.position).addScaledVector(sunDir, 1000).project(camera);
  uSunUV.value.set(_v.x * .5 + .5, .5 - _v.y * .5);
  uRayCol.value.copy(col).multiplyScalar(vis * facing * RAYS.k);
}
