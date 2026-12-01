// Rettungs-Modus (Phase 3). Im Spielziel „Gerettet werden“ fährt tagsüber ab und zu ein Schiff am Horizont vorbei
// (etwa alle zweieinhalb Tage, nie im Sturm). Brennt währenddessen ein Signalfeuer, sieht die Besatzung den Rauch:
// am Strand oder hoch oben fast sicher, versteckt im Wald kaum. Nachts reicht notfalls ein Lagerfeuer am Strand.
import * as THREE from 'three/webgpu';
import { H, eOf } from '../world/terrain.js';
import { scene, RAW } from '../render/renderer.js';
import { S, isDay, hourOf } from './state.js';
import { structs } from './structures.js';
import { toast } from '../ui/hud.js';
import { winGame } from './save.js';

const R = 1150; // Abstand des Schiffs von der Inselmitte in m
let ship = null;

export function initShip() {
  // Silhouette ohne Nebel: auf 1,1 km wäre sie sonst vollständig im Dunst verschwunden.
  const m = c => new THREE.MeshBasicMaterial({ color: RAW(c), fog: false });
  ship = new THREE.Group();
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); ship.add(o); return o };
  add(new THREE.BoxGeometry(64, 7, 11), m(0x2b3138), 0, 3.5, 0);
  add(new THREE.BoxGeometry(14, 9, 9), m(0xd6d2c8), -20, 11, 0);
  add(new THREE.CylinderGeometry(1.6, 1.8, 7, 8), m(0x8a2a22), -14, 16.5, 0);
  add(new THREE.CylinderGeometry(.5, .5, 16, 6), m(0x3a3a3a), 14, 15, 0);
  ship.visible = false; scene.add(ship);
}

const signalVis = s => (eOf(s.x, s.z) > .9 || H(s.x, s.z) > 60) ? 1 : .4;

// Einmal pro Spielstunde aus der Simulation.
export function rescueHour() {
  if (!S || S.mode !== 'rettung') return;
  const sh = S.ship || (S.ship = { ph: 0, t0: 0, t1: 0, a0: 0 });
  if (sh.ph === 0) {
    const h = hourOf(S.t), storm = S.storm && S.storm.ph === 2;
    if (h >= 7 && h <= 16 && !storm && Math.random() < .045) {
      Object.assign(sh, { ph: 1, t0: S.t, t1: S.t + 150, a0: Math.random() * Math.PI * 2 });
      toast('Am Horizont taucht ein Schiff auf! Entzünde jetzt ein Signalfeuer.');
    }
    return;
  }
  let p = 0;
  for (const s of structs) if (s.t === 'signal' && s.burning) p = Math.max(p, (isDay() ? .55 : .25) * signalVis(s));
  if (!p && !isDay() && structs.some(s => s.t === 'fire' && s.burning && eOf(s.x, s.z) > .9)) p = .05;
  if (Math.random() < p) { sh.ph = 0; winGame(); return }
  if (S.t >= sh.t1) { sh.ph = 0; toast('Das Schiff verschwindet am Horizont. Niemand hat dich gesehen.') }
}
export const shipInSight = () => !!(S && S.mode === 'rettung' && S.ship && S.ship.ph === 1);

// Schiff fährt langsam entlang eines Kreises um die Insel (nur Darstellung).
export function updShip() {
  if (!ship) return;
  ship.visible = shipInSight();
  if (!ship.visible) return;
  const sh = S.ship, f = Math.min(1, (S.t - sh.t0) / (sh.t1 - sh.t0)), a = sh.a0 - .3 + f * .6;
  ship.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
  ship.rotation.y = -a;
}
