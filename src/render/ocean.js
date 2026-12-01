// Gemeinsame Meeresdaten für Wasser und Gelände: Tiefen- und Rifftextur sowie die Funktionen für Dünung und
// Strandbrandung. Wasser (Wellenhöhe, Schaum) und Gelände (nasser Sand, Kaustiken) rechnen mit denselben Formeln,
// damit Schaumkante und nasser Streifen zusammenpassen.
import * as THREE from 'three/webgpu';
import { texture, uniform, sin, atan } from 'three/tsl';
import { TX } from './textures.js';
import { clamp } from '../core/util.js';
import { H, eOf, inCrater, LAKE_Y } from '../world/terrain.js';
import { T0 } from './renderer.js';

let tex = null;
// r: Meerestiefe/12 m, g: Seetiefe/12 m, b: Riffband (Brandungszone), a: radiale Inselkoordinate e (0,8 … 1,4).
// e ist der Abstand zur Mitte geteilt durch den Küstenradius in dieser Richtung (1 = Küste, 1,12 = Riff).
export function oceanTex() {
  if (tex) return tex;
  const N = 384, d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -700 + (i + .5) / N * 1400, z = -700 + (j + .5) / N * 1400, h = H(x, z), o = (j * N + i) * 4, e = eOf(x, z);
    d[o] = clamp(-h / 12, 0, 1) * 255; d[o + 1] = inCrater(x, z) ? clamp((LAKE_Y - h) / 12, 0, 1) * 255 : 0;
    d[o + 2] = Math.exp(-Math.pow((e - 1.12) / .014, 2)) * 255; d[o + 3] = clamp((e - .8) / .6, 0, 1) * 255
  }
  tex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return tex;
}
export const oceanAt = q => texture(oceanTex(), q.add(700).div(1400));
export const eFrom = oc => oc.a.mul(.6).add(.8);

// Licht für Glanz und Glitzern auf dem Wasser: tags die Sonne, nachts der Mond (in der Hauptschleife gesetzt).
export const uSpecDir = uniform(new THREE.Vector3(0, 1, 0)), uSpecCol = uniform(new THREE.Color(1, 1, 1));
// Stärke der Kaustiken auf dem Grund (Sonnenstand, Bewölkung, Regen).
export const uCaustic = uniform(1);
// Sturmstärke 0 … 1 (Hauptschleife, weich überblendet): höhere Wellen, Schaumkronen.
export const uStorm = uniform(0);

// Dünung: Kämme laufen von außen aufs Riff zu. Wellenlänge 0,04 in e (gut 20 m an der Küste), Periode 9 s.
// Winkelterm und großräumiges Rauschen verbiegen die Kämme, damit sie nicht exakt parallel zur Küste laufen
// und nicht alle Strände gleichzeitig Brandung haben. Erst nach buildTextures aufrufen (Rauschtextur).
export const SWELL_K = 2 * Math.PI / .04, SWELL_W = 2 * Math.PI / 9;
export const swellPhase = (e, q) => e.mul(SWELL_K).add(T0.mul(SWELL_W)).add(sin(atan(q.y, q.x).mul(3)).mul(2)).add(texture(TX.foam, q.mul(.0035)).r.sub(.5).mul(6));

// Strandbrandung: Der Wasserspiegel am Ufer hebt sich periodisch um bis zu SWASH_H (Periode 7 s).
export const SWASH_H = .22;
export const swash = (e, q) => sin(T0.mul(2 * Math.PI / 7).sub(e.mul(140)).add(atan(q.y, q.x).mul(7))).mul(.5).add(.5).mul(SWASH_H);
