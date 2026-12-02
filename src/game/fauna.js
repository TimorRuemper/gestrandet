// Tiere und Jagd (Phase 3): Wildschweine im Regenwald, Wildhühner am Waldrand.
// Die Tiere liegen bewusst nicht in der Objektliste E (deren Indizes referenzieren die Spielstände) und werden nicht
// gespeichert: nach dem Laden ist die Insel wieder voll. Verhalten: grasen, umherziehen, fliehen; ein angeschossenes
// Schwein greift manchmal an. Gejagt wird mit dem Speerwurf, erlegte Tiere werden zerlegt.
import * as THREE from 'three/webgpu';
import { mulberry, clamp } from '../core/util.js';
import { H, RIM, slopeAt, inCrater } from '../world/terrain.js';
import { SPAWN, gi, near } from '../world/generate.js';
import { blkR } from '../world/types.js';
import { scene } from '../render/renderer.js';
import { M } from '../render/materials.js';
import { S, ENV } from './state.js';
import { player } from './player.js';
import { sfx } from '../render/audio.js';

// Werte je Art. flee: Fluchtabstand beim Gehen, fleeRun beim Rennen der Figur. zone: wo die Art lebt.
export const SPEC = {
  pig: { n: 'Wildschwein', count: 14, walk: 1.1, run: 4.4, flee: 7, fleeRun: 15, hp: 2, meat: { fleisch: 4 }, butcher: 60, charge: .35, zone: i => i.h > 6 && i.h < 95 && i.e < .86 && i.vd > RIM * 1.05 },
  fowl: { n: 'Wildhuhn', count: 18, walk: .7, run: 3.6, flee: 6, fleeRun: 12, hp: 1, meat: { huhn: 1 }, butcher: 20, charge: 0, zone: i => i.h > 2 && i.h < 60 && i.e > .78 && i.e < .93 }
};
export const animals = [];
const rnd = mulberry(9001);

function zonePoint(k, minFromPlayer, px, pz) {
  for (let tries = 0; tries < 400; tries++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 560, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x - SPAWN.x, z - SPAWN.z) < 40 || Math.hypot(x - px, z - pz) < minFromPlayer) continue;
    if (SPEC[k].zone(gi(x, z)) && slopeAt(x, z) < .6 && canWalk(x, z)) return { x, z };
  }
  return null;
}

export function canWalk(x, z) {
  const h = H(x, z);
  if (h < .4 || slopeAt(x, z) > .95 || (inCrater(x, z) && h < 6)) return false;
  return !near(x, z, 2.4, e => { const b = blkR(e); return b > 0 && Math.hypot(e.x - x, e.z - z) < b + .35 }).length;
}

// Einfache Modelle aus Grundkörpern, im Stil der Spielfigur.
function pigModel() {
  const g = new THREE.Group(), body = M(0x4a3d34, .9), dark = M(0x2e2620, .9), snout = M(0x7a5a4c, .8);
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m };
  add(new THREE.SphereGeometry(.32, 12, 8), body, 0, .5, 0, 1, .82, 1.55);
  add(new THREE.SphereGeometry(.2, 10, 8), body, 0, .55, .5, 1, .95, 1.1);
  add(new THREE.CylinderGeometry(.07, .09, .16, 8), snout, 0, .5, .7, 1, 1, 1).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) add(new THREE.ConeGeometry(.06, .13, 5), dark, s * .11, .73, .45);
  add(new THREE.CylinderGeometry(.03, .015, .2, 5), dark, 0, .6, -.52).rotation.x = -.8;
  const legs = [];
  for (const [x, z] of [[-.15, .32], [.15, .32], [-.15, -.3], [.15, -.3]]) { const L = new THREE.Group(); L.position.set(x, .4, z); add(new THREE.CylinderGeometry(.05, .04, .4, 6), dark, 0, -.2, 0, 1, 1, 1, L); g.add(L); legs.push(L) }
  g.userData.legs = legs; return g;
}
function fowlModel() {
  const g = new THREE.Group(), body = M(0x8a3b1e, .8), tail = M(0x1e3a2c, .6), comb = M(0xc0281e, .7), leg = M(0xc9a24a, .8);
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m };
  add(new THREE.SphereGeometry(.13, 10, 8), body, 0, .3, 0, .9, 1, 1.25);
  add(new THREE.SphereGeometry(.07, 8, 6), body, 0, .45, .13);
  add(new THREE.ConeGeometry(.02, .05, 4), leg, 0, .45, .21).rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(.015, .06, .06), comb, 0, .53, .13);
  add(new THREE.ConeGeometry(.08, .28, 5), tail, 0, .42, -.18).rotation.x = -.9;
  const legs = [];
  for (const x of [-.05, .05]) { const L = new THREE.Group(); L.position.set(x, .2, 0); add(new THREE.CylinderGeometry(.012, .012, .2, 4), leg, 0, -.1, 0, 1, 1, 1, L); g.add(L); legs.push(L) }
  g.userData.legs = legs; return g;
}

function spawn(a) {
  const p = zonePoint(a.k, 60, player.position.x, player.position.z) || { x: a.home.x, z: a.home.z };
  Object.assign(a, { x: p.x, z: p.z, home: p, state: 'idle', timer: rnd() * 5, hp: SPEC[a.k].hp, dead: false, t: a.k, respawnAt: 0, gone: false });
  a.g.rotation.set(0, rnd() * 6.28, 0); a.g.visible = false;
}

export function initFauna() {
  for (const k of Object.keys(SPEC)) for (let i = 0; i < SPEC[k].count; i++) {
    const g = k === 'pig' ? pigModel() : fowlModel(), a = { k, g, mobile: true, home: { x: 0, z: 0 } };
    g.userData.obj = a; scene.add(g); spawn(a); animals.push(a);
  }
}

// Speerwurf: Trefferchance nach Speer, Abstand und ob das Tier rennt. Gibt eine Meldung zurück.
export function throwSpear(a, spearLevel) {
  const pp = player.position, d = Math.hypot(a.x - pp.x, a.z - pp.z);
  const base = spearLevel > 1 ? .62 : .48, chance = base * clamp(1.6 - d / 12, .25, 1.2) * (a.state === 'flee' || a.state === 'charge' ? .6 : 1) * (a.k === 'fowl' ? .75 : 1);
  const hit = Math.random() < chance;
  sfx('spear'); sfx(hit ? 'hit' : 'miss');
  flights.push({ from: new THREE.Vector3(pp.x, pp.y + 1.5, pp.z), to: hit ? new THREE.Vector3(a.x, H(a.x, a.z) + .4, a.z) : new THREE.Vector3(a.x + (Math.random() - .5) * 3, H(a.x, a.z), a.z + (Math.random() - .5) * 3), t: 0 });
  if (!hit) { a.state = 'flee'; a.timer = 4; return d > 12 ? 'Zu weit. Der Speer fällt ins Gras.' : 'Daneben. Das Tier springt davon.' }
  // Ein Treffer erlegt meist sofort; sonst ist das Tier verwundet und der nächste Treffer reicht.
  a.hp--;
  if (a.hp <= 0 || Math.random() < .65) { kill(a); return a.k === 'pig' ? 'Treffer! Das Wildschwein bricht zusammen.' : 'Treffer! Das Huhn rührt sich nicht mehr.' }
  if (Math.random() < SPEC[a.k].charge) { a.state = 'charge'; a.timer = 6; return 'Getroffen, aber das Schwein dreht um und stürmt auf dich zu!' }
  a.state = 'flee'; a.timer = 8; return 'Getroffen! Das Tier flieht verwundet.';
}

function kill(a) {
  a.dead = true; a.state = 'dead'; a.t = 'carcass';
  a.g.rotation.z = Math.PI / 2; a.g.position.y = H(a.x, a.z) + (a.k === 'pig' ? .3 : .12);
  a.respawnAt = S.t + 48 * 60;
}
// Nach dem Zerlegen bleibt nichts liegen; das Tier kommt nach zwei Tagen an anderer Stelle wieder.
export function butchered(a) { a.gone = true; a.g.visible = false }

const flights = [];
let spearMesh = null;
// Ergebnis eines Angriffs für die Hauptschleife (Verletzung und Meldung macht der Aufrufer).
export let lastCharge = null;
export const clearCharge = () => { lastCharge = null };

export function updFauna(dt, now) {
  const pp = player.position;
  for (const a of animals) {
    if (a.dead) {
      if (a.gone || S.t > a.respawnAt - 24 * 60) { a.g.visible = false; if (S.t >= a.respawnAt && Math.hypot(a.x - pp.x, a.z - pp.z) > 80) spawn(a) }
      else a.g.visible = Math.hypot(a.x - pp.x, a.z - pp.z) < 120;
      continue;
    }
    const sp = SPEC[a.k], dx = a.x - pp.x, dz = a.z - pp.z, d = Math.hypot(dx, dz);
    a.g.visible = d < 140;
    if (!a.g.visible) continue;
    if (a.state !== 'charge' && d < (ENV.run ? sp.fleeRun : sp.flee)) { a.state = 'flee'; a.timer = Math.max(a.timer, 2.5) }
    let vx = 0, vz = 0, speed = 0;
    if (a.state === 'idle') { a.timer -= dt; if (a.timer <= 0) { const r = 4 + rnd() * 9, an = rnd() * 6.28; a.tx = a.home.x + Math.cos(an) * r; a.tz = a.home.z + Math.sin(an) * r; a.state = 'walk' } }
    else if (a.state === 'walk') { const ex = a.tx - a.x, ez = a.tz - a.z, l = Math.hypot(ex, ez); if (l < .4) { a.state = 'idle'; a.timer = 2 + rnd() * 6 } else { vx = ex / l; vz = ez / l; speed = sp.walk } }
    else if (a.state === 'flee') { a.timer -= dt; const l = d || 1; vx = dx / l + Math.sin(now * .001 + a.home.x) * .35; vz = dz / l + Math.cos(now * .0013 + a.home.z) * .35; speed = sp.run; if (a.timer <= 0 && d > sp.fleeRun * 1.2) { a.state = 'idle'; a.timer = 1 + rnd() * 3; a.home = { x: a.x, z: a.z } } }
    else if (a.state === 'charge') { a.timer -= dt; const l = d || 1; vx = -dx / l; vz = -dz / l; speed = sp.run * 1.1; if (d < 1.3) { lastCharge = a.k; a.state = 'flee'; a.timer = 6 } else if (a.timer <= 0) { a.state = 'flee'; a.timer = 4 } }
    if (speed > 0) {
      const l = Math.hypot(vx, vz) || 1, nx = a.x + vx / l * speed * dt, nz = a.z + vz / l * speed * dt;
      if (canWalk(nx, nz)) { a.x = nx; a.z = nz } else if (a.state === 'walk') { a.state = 'idle'; a.timer = 1 + rnd() * 3 } else { a.home = { x: a.x, z: a.z }; a.x += (rnd() - .5) * .2; a.z += (rnd() - .5) * .2 }
      a.g.rotation.y = Math.atan2(vx, vz);
    }
    a.g.position.set(a.x, H(a.x, a.z), a.z);
    const ph = now * .001 * speed * (a.k === 'pig' ? 3.2 : 6), legs = a.g.userData.legs;
    legs.forEach((L, i) => { L.rotation.x = speed > 0 ? Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * .6 : 0 });
  }
  // fliegende Speere (nur Darstellung)
  if (flights.length) {
    if (!spearMesh) { spearMesh = new THREE.Mesh(new THREE.CylinderGeometry(.02, .025, 1.8, 5), M(0x7a5a3a)); scene.add(spearMesh) }
    const f = flights[0]; f.t += dt / .45;
    const p = f.from.clone().lerp(f.to, Math.min(1, f.t)); p.y += Math.sin(Math.min(1, f.t) * Math.PI) * 1.2;
    spearMesh.position.copy(p); spearMesh.lookAt(f.to); spearMesh.rotateX(Math.PI / 2); spearMesh.visible = true;
    if (f.t >= 1.6) { flights.shift(); spearMesh.visible = false }
  }
}
