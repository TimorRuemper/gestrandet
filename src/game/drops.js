// Abgelegte Gegenstände: Haufen am Boden, wie in Sons of the Forest. Daten in S.drops (werden mit dem Stand gespeichert),
// Modelle hier. Gleiches stapelt sich auf einem Haufen in der Nähe. Nahrung verdirbt am Boden weiter (fr: Verfallszeiten).
// Beim Bauen zählt Material, das in der Nähe eines Bauplans liegt, mit (actions.js).
import * as THREE from 'three/webgpu';
import { H } from '../world/terrain.js';
import { scene } from '../render/renderer.js';
import { SMAT } from '../render/materials.js';
import { rockGeo } from '../render/templates.js';
import { IT, lifeOf } from './items.js';
import { S, dist } from './state.js';
import { takeFresh, putFresh, syncFresh, expire } from './fresh.js';
import { mm, stk } from './structures.js';

export const piles = [];
const LEAF = { palmwedel: 'leaf', farnwedel: 'fern', bananenblatt: 'leaf', pandanusblatt: 'thatch' };
const ROCK = { stein: 1, steinklinge: 1, obsidian: 1 };

// Modell je Art: Stämme gestapelt, Stangen und Bambus nebeneinander, Äste als Bündel, Steine, Blätter flach, sonst ein Bündel.
function model(k, n) {
  const g = new THREE.Group(), c = Math.min(n, 6);
  if (k === 'stamm') { for (let i = 0; i < Math.min(n, 6); i++) { const row = i < 3 ? 0 : i < 5 ? 1 : 2, col = i < 3 ? i - 1 : i < 5 ? i - 3.5 : 0; stk(g, 2.1, col * .31, .15 + row * .27, 0, Math.PI / 2, 0, 0, .15) } }
  else if (k === 'stange' || k === 'bambus') for (let i = 0; i < c; i++) stk(g, k === 'stange' ? 2.6 : 1.8, (i - (c - 1) / 2) * .11, .05, 0, Math.PI / 2, 0, 0, k === 'stange' ? .05 : .045, k === 'bambus' ? SMAT.bam : SMAT.wood);
  // Äste als Fächer: rz kippt den Stock vor dem Hinlegen (rx), also liegt er danach schräg in der Ebene.
  else if (k === 'ast' || k === 'pflock' || k === 'fackel') { const m = Math.max(2, c); for (let i = 0; i < m; i++) stk(g, k === 'ast' ? .9 : .5, (i % 2 ? .05 : -.05), .03 + (i >> 1) * .045, 0, Math.PI / 2, 0, (i - (m - 1) / 2) * .38, .025) }
  else if (ROCK[k]) for (let i = 0; i < Math.min(n, 5); i++) mm(g, rockGeo(.11, 1, .3, i + 3), k === 'obsidian' ? SMAT.dark : SMAT.stone, Math.cos(i * 2.4) * .16, .06, Math.sin(i * 2.4) * .16);
  else if (LEAF[k]) for (let i = 0; i < Math.min(n, 4); i++) { const m = mm(g, new THREE.BoxGeometry(.4, .02, k === 'farnwedel' ? .7 : 1.2), SMAT[LEAF[k]], 0, .02 + i * .025, 0, 0, i * .5, 0); m.castShadow = false }
  else { const m = mm(g, new THREE.SphereGeometry(.17, 7, 5), SMAT.basket, 0, .1, 0); m.scale.set(1, .6, .8) }
  return g;
}
function show(d) {
  const o = { t: 'drop', d, x: d.x, z: d.z, mobile: 0 }, g = model(d.k, d.n);
  g.position.set(d.x, H(d.x, d.z), d.z); g.rotation.y = (d.x * 7.13 + d.z * 3.7) % 6.283; g.userData.obj = o; o.g = g; scene.add(g); piles.push(o); return o;
}
function hide(o) { scene.remove(o.g); piles.splice(piles.indexOf(o), 1) }
function redraw(o) { const i = piles.indexOf(o); hide(o); const n = show(o.d); piles.splice(piles.indexOf(n), 1); piles.splice(i, 0, n); return n }

// Nach Laden oder neuem Spiel: alle Haufen aus S.drops neu aufbauen.
export function rebuildPiles() { while (piles.length) hide(piles[0]); if (!S) return; S.drops = (S.drops || []).filter(d => IT[d.k] && d.n > 0); S.drops.forEach(show) }
export const pileName = o => IT[o.d.k].n + (o.d.n > 1 ? ' ×' + o.d.n : '');

// n Stück von k (mit Verfallszeiten tm) bei x,z ablegen. Liegt Gleiches in 1,2 m, wandert es auf diesen Haufen.
export function addPile(k, n, x, z, tm = []) {
  if (n <= 0) return null;
  let o = piles.find(p => p.d.k === k && dist(p, { x, z }) < 1.2);
  if (o) { o.d.n += n; if (tm.length) { o.d.fr = o.d.fr || {}; putFresh(o.d.fr, k, tm) } return redraw(o) }
  // Anderes Zeug liegt schon da: daneben legen statt hinein.
  const free = (a, b) => !piles.some(p => dist(p, { x: a, z: b }) < .7);
  if (!free(x, z)) for (let i = 0; i < 18; i++) { const r = i < 6 ? .75 : 1.45, a = i * 1.047 + (i < 6 ? 0 : .5), nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; if (free(nx, nz) && H(nx, nz) > .05) { x = nx; z = nz; break } }
  const d = { k, n, x, z };
  if (tm.length) { d.fr = {}; putFresh(d.fr, k, tm) }
  S.drops.push(d); return show(d);
}
// Aus der Tasche ablegen: vor die Figur. Gibt eine Meldung zurück, wenn es nicht geht.
export function dropItem(k, n, x, z) {
  if (!S.inv[k] || k === 'messer') return 'Das behältst du.';
  if (H(x, z) < .05) return 'Im Wasser kannst du nichts ablegen.';
  n = Math.min(n, S.inv[k]); const tm = takeFresh(S.fresh, k, n);
  S.inv[k] -= n; if (S.inv[k] <= 0) delete S.inv[k];
  addPile(k, n, x, z, tm); return '';
}
// n Stück vom Haufen nehmen (in die Tasche oder in einen Bau). Gibt die Verfallszeiten zurück.
export function takePile(o, n) {
  n = Math.min(n, o.d.n); const tm = o.d.fr ? takeFresh(o.d.fr, o.d.k, n) : [];
  o.d.n -= n;
  if (o.d.n <= 0) { S.drops.splice(S.drops.indexOf(o.d), 1); hide(o) } else redraw(o);
  return tm;
}
export function pickUp(o, n) { const k = o.d.k, tm = takePile(o, n); S.inv[k] = (S.inv[k] || 0) + n; putFresh(S.fresh, k, tm); syncFresh(S.fresh, S.inv, S.t, lifeOf) }
// Material in Reichweite eines Baus (für Bauplan und Einlegen).
export const pilesNear = (p, r = 6) => piles.filter(o => dist(o, p) < r);

// Einmal pro Spielstunde: Verdorbenes am Boden verschwindet. Gibt die Namen zurück.
export function spoilPiles() {
  const out = [];
  for (const o of piles.slice()) {
    if (!lifeOf(o.d.k)) continue;
    o.d.fr = o.d.fr || {}; const inv = { [o.d.k]: o.d.n };
    syncFresh(o.d.fr, inv, S.t, lifeOf); const g = expire(o.d.fr, inv, S.t);
    if (g[o.d.k]) { out.push(g[o.d.k] + '× ' + IT[o.d.k].n); o.d.n = inv[o.d.k] || 0; if (o.d.n <= 0) { S.drops.splice(S.drops.indexOf(o.d), 1); hide(o) } else redraw(o) }
  }
  return out;
}
