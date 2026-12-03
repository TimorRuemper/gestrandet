// Spielfigur (aus Primitiven), Silhouette hinter Verdeckungen, Krabben. Aus dem Prototyp (Teil 08).
import * as THREE from 'three/webgpu';
import { scene, RAW } from '../render/renderer.js';
import { M } from '../render/materials.js';
import { TX } from '../render/textures.js';
import { E } from '../world/generate.js';

export const player = new THREE.Group();
export let torchM = null, MAT = null;
export const crabs = [];

// Erst nach den Texturen aufrufen (Fackelflamme).
export function initPlayer() {
MAT={skin:M(0xa86c48,.62),shirt:new THREE.MeshStandardMaterial({color:new THREE.Color(0xb9ab8a),roughness:.95,side:THREE.DoubleSide}),shorts:new THREE.MeshStandardMaterial({color:new THREE.Color(0x5a5140),roughness:.95,side:THREE.DoubleSide}),hair:M(0x3b2a1c,.85),beard:M(0x4a3524,.9),rope:M(0x9c8257,.95),eye:M(0x1a1410,.4),crab:M(0xd2562c,.5),knife:new THREE.MeshStandardMaterial({color:RAW(0xc8ccd0),roughness:.3,metalness:.8}),stick:M(0x7a5a3a)};
buildCastaway();
scene.add(player);
// Silhouette: jede Figurfläche bekommt eine Kopie, die nur dort zeichnet, wo etwas davor steht (Tiefentest "größer").
{const sil=new THREE.MeshBasicMaterial({color:RAW(0xe8c99a),depthWrite:false,depthFunc:THREE.GreaterDepth,fog:false,toneMapped:false}),L=[];player.traverse(m=>{if(m.isMesh)L.push(m)});for(const m of L){m.renderOrder=2;const s=new THREE.Mesh(m.geometry,sil);s.renderOrder=1;s.castShadow=false;m.add(s)}}
}

export function makeCrabs(){for(const e of E)if(e.t==='crab'){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(.17,10,6),MAT.crab);b.scale.set(1,.45,.8);b.position.y=.09;b.castShadow=true;g.add(b);for(const z of[.12,-.12]){const c=new THREE.Mesh(new THREE.SphereGeometry(.06,8,6),MAT.crab);c.position.set(.19,.1,z);c.scale.set(1.3,.8,1);g.add(c)}for(let i=0;i<6;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.18,4),MAT.crab);l.position.set(-.06+(i%3)*.06,.05,i<3?.15:-.15);l.rotation.x=i<3?.9:-.9;g.add(l)}g.userData.obj=e;e.g=g;g.visible=false;scene.add(g);crabs.push(e)}}


// Schiffbrüchiger (Phase 3+): eigene Figur, kein Nachbau einer Filmfigur. Sonnengebräunt, zottelige Haare, Bart, der mit den
// Tagen auf der Insel wächst, offenes zerrissenes Hemd, abgerissene Hose als Shorts, Strick als Gürtel, barfuß.
// Aufbau und Gelenke wie zuvor (legL/legR an der Hüfte, armL/armR an der Schulter), damit Laufen, Schwimmen, Floß und
// Fackel unverändert funktionieren.
let beard = null, hairBack = null, chin = null, stache = null;
const rag = (geo, amt, seed) => { // untere Kante ausfransen
  const p = geo.attributes.position; let minY = Infinity; for (let i = 0; i < p.count; i++) minY = Math.min(minY, p.getY(i));
  for (let i = 0; i < p.count; i++) if (p.getY(i) < minY + 1e-4) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) - amt * (.5 + .5 * Math.sin(a * 7 + seed) * Math.sin(a * 3.3 + seed * 2))) }
  geo.computeVertexNormals(); return geo;
};
function buildCastaway() {
  const add = (geo, mat, x, y, z, parent = player, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m };
  const cap = (r, l, s = 8) => new THREE.CapsuleGeometry(r, l, 4, s);
  const lathe = (pts, seg = 14, ph0 = 0, phL = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, ph0, phL);
  const legL = new THREE.Group(), legR = new THREE.Group(), armL = new THREE.Group(), armR = new THREE.Group();

  // Rumpf: nackte, sehnige Brust unter dem offenen Hemd
  const torso = [[.001, .8], [.15, .82], [.155, .92], [.15, 1.02], [.175, 1.18], [.185, 1.28], [.16, 1.38], [.09, 1.44], [.055, 1.47], [.001, 1.48]];
  add(lathe(torso), MAT.skin, 0, 0, 0, player, 0, 0, 0, 1, 1, .74);
  // Hemd: vorne offen (Lücke um die Blickrichtung), unten zerfranst, hängt etwas weiter als der Rumpf
  const shirtPts = [[.175, .9], [.172, 1.0], [.19, 1.18], [.2, 1.29], [.175, 1.39], [.1, 1.45]];
  add(rag(lathe(shirtPts, 18, .55, Math.PI * 2 - 1.1), .07, 1.3), MAT.shirt, 0, 0, 0, player, 0, 0, 0, 1, 1, .8);
  // Kragen-Reste
  for (const sx of [-1, 1]) add(new THREE.PlaneGeometry(.07, .12), MAT.shirt, sx * .07, 1.41, .1, player, -.5, sx * .5, sx * .3);
  // Hüfte, Strick als Gürtel
  add(new THREE.CylinderGeometry(.165, .16, .14, 14), MAT.shorts, 0, .83, 0, player, 0, 0, 0, 1, 1, .78);
  add(new THREE.TorusGeometry(.163, .014, 5, 18), MAT.rope, 0, .9, 0, player, Math.PI / 2, 0, 0, 1, .78, 1);
  add(cap(.012, .12, 4), MAT.rope, .06, .82, .12, player, .2, 0, .25);

  // Beine: abgerissene Hose bis knapp übers Knie, darunter nackte Waden, barfuß
  for (const [L, sx] of [[legL, -1], [legR, 1]]) {
    add(rag(new THREE.CylinderGeometry(.088, .078, .38, 12, 1, true), .05, sx * 2), MAT.shorts, 0, -.18, 0, L);
    add(cap(.062, .3), MAT.skin, 0, -.24, 0, L);
    const knee = new THREE.Group(); knee.position.set(0, -.42, 0); knee.rotation.x = .08; L.add(knee); L.userData.knee = knee;
    add(cap(.05, .28), MAT.skin, 0, -.18, -.005, knee);
    add(new THREE.SphereGeometry(.05, 10, 6), MAT.skin, 0, -.36, .045, knee, 0, 0, 0, .95, .55, 2.1);
  }
  legL.position.set(-.095, .8, 0); legR.position.set(.095, .8, 0);

  // Arme: Ärmel abgerissen, braungebrannte Arme, leicht gebeugte Ellbogen
  for (const [A, sx] of [[armL, -1], [armR, 1]]) {
    add(new THREE.SphereGeometry(.068, 10, 8), MAT.shirt, 0, 0, 0, A);
    add(rag(new THREE.CylinderGeometry(.07, .066, .16, 10, 1, true), .04, sx * 3), MAT.shirt, 0, -.08, 0, A);
    add(cap(.05, .2), MAT.skin, 0, -.16, 0, A);
    const el = new THREE.Group(); el.position.set(0, -.3, 0); el.rotation.x = -.18; A.add(el);
    add(cap(.042, .22), MAT.skin, 0, -.14, 0, el);
    add(new THREE.SphereGeometry(.045, 8, 6), MAT.skin, 0, -.29, .01, el, 0, 0, 0, .85, 1.15, .7);
  }
  armL.position.set(-.235, 1.36, 0); armR.position.set(.235, 1.36, 0);
  player.add(legL, legR, armL, armR);

  // Kopf: Hals, Gesicht mit Augen, Nase, Ohren; zottelige Haare; Bart wächst mit den Tagen (growHair)
  add(new THREE.CylinderGeometry(.05, .058, .1, 10), MAT.skin, 0, 1.47, 0);
  const head = new THREE.Group(); head.position.set(0, 1.6, 0); player.add(head);
  add(new THREE.SphereGeometry(.118, 18, 14), MAT.skin, 0, 0, 0, head, 0, 0, 0, .95, 1.12, 1.02);
  add(new THREE.ConeGeometry(.022, .055, 6), MAT.skin, 0, -.01, .118, head, Math.PI / 2, 0, 0);
  for (const sx of [-1, 1]) {
    add(new THREE.SphereGeometry(.013, 6, 4), MAT.eye, sx * .042, .02, .103, head);
    add(new THREE.BoxGeometry(.045, .01, .015), MAT.hair, sx * .043, .045, .108, head, 0, 0, sx * -.12);
    add(new THREE.SphereGeometry(.026, 8, 6), MAT.skin, sx * .113, 0, 0, head, 0, 0, 0, .5, 1, .8);
  }
  add(new THREE.SphereGeometry(.127, 16, 10, 0, Math.PI * 2, 0, Math.PI * .5), MAT.hair, 0, .02, -.008, head, -.15, 0, 0, 1, 1.05, 1.05);
  hairBack = new THREE.Group(); head.add(hairBack);
  for (let i = 0; i < 11; i++) {
    const a = -1.55 + i / 10 * 3.1, r = .11;
    add(new THREE.ConeGeometry(.04, .2, 5), MAT.hair, Math.sin(a) * r, -.04, -Math.cos(a) * r * .95, hairBack, -.25 + Math.cos(a) * .1, a, Math.sin(a) * .25 + Math.PI);
  }
  for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(.03, .09, 4), MAT.hair, -.06 + i * .03, .1, .08, head, -1.9 + (i % 2) * .3, 0, (i - 2) * .2);
  beard = new THREE.Group(); head.add(beard);
  // Bart sitzt unter der Nase auf Kinn und Wangen (Kugelsegment knapp über der Kopfoberfläche), Schnurrbart darüber.
  add(new THREE.SphereGeometry(.121, 14, 8, Math.PI * .05, Math.PI * .9, Math.PI * .55, Math.PI * .37), MAT.beard, 0, 0, 0, beard, 0, 0, 0, .97, 1.12, 1.03);
  chin = add(new THREE.ConeGeometry(.05, .09, 8), MAT.beard, 0, -.12, .07, beard, Math.PI + .5, 0, 0);
  stache = add(new THREE.BoxGeometry(.06, .013, .018), MAT.beard, 0, .0, .112, beard);

  // Messer in der rechten Hand, Fackel an der linken (wie bisher)
  armR.children[3].add(add(new THREE.BoxGeometry(.022, .032, .24), MAT.knife, 0, -.3, .1, armR.children[3]));
  torchM = new THREE.Group(); add(new THREE.CylinderGeometry(.025, .03, .6, 6), MAT.stick, 0, -.55, .18, torchM, .9);
  const tf = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.flame, color: RAW(0xffb050), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  tf.position.set(0, -.33, .42); tf.scale.set(.4, .6, 1); torchM.add(tf); torchM.userData.f = tf; torchM.visible = false; armL.add(torchM);
  player.userData = { legL, legR, armL, armR, kneeL: legL.userData.knee, kneeR: legR.userData.knee };
  growHair(0);
}

// Bart und Haare wachsen über die ersten 30 Tage (Kinn-Stoppeln am ersten Tag).
export function growHair(days) {
  if (!beard) return;
  const g = Math.min(1, days / 30);
  // Tag 1: dünne Stoppeln (Schale knapp über der Haut), danach wachsen Kinnbart und Schnurrbart dazu.
  beard.scale.set(1 + g * .06, .72 + g * .43, 1 + g * .12); beard.position.y = -.02 - g * .02;
  chin.scale.setScalar(Math.max(.01, g)); chin.visible = g > .08; stache.visible = g > .12;
  hairBack.scale.set(1, .8 + g * 1.1, 1); hairBack.position.y = -g * .05;
}
