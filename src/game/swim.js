// Schwimmen und Floß (Phase 3).
// Schwimmen: in tiefem Wasser (über 1,1 m) langsam, teuer, kühlt aus; nicht mit mehr als 8 kg Gepäck und nicht über
// das Riff hinaus (dort zieht die Strömung). Floß: Bau im Flachwasser; besteigen, paddeln (nur auf dem Wasser, bis zum
// Riff), an Land absteigen. Das Floß bleibt liegen, wo man absteigt.
import { H, LAKE_Y, inCrater, eOf } from '../world/terrain.js';
import { S, G, wt, ppos } from './state.js';
import { structs } from './structures.js';
import { player } from './player.js';
import { toast } from '../ui/hud.js';

export const SWIM_MAX_KG = 8, REEF_E = 1.125;
export const waterLevel = (x, z) => inCrater(x, z) ? LAKE_Y : 0;
export const depthAt = (x, z) => waterLevel(x, z) - H(x, z);

// Hinweise höchstens alle 4 Sekunden, sonst käme bei jedem Bild ein neuer Toast.
let hintAt = 0;
export function hint(msg) { const n = performance.now(); if (n - hintAt > 4000) { hintAt = n; toast(msg) } }

// Darf die Figur zu Fuß in tiefes Wasser bei (x, z)?
export function canSwimTo(x, z) {
  if (eOf(x, z) > REEF_E && !inCrater(x, z)) { hint('Hinter dem Riff ist die Strömung zu stark.'); return false }
  if (wt() > SWIM_MAX_KG) { hint(`Mit so viel Gepäck gehst du unter. Schwimmen geht bis ${SWIM_MAX_KG} kg.`); return false }
  if (S.energy < 5) { hint('Du bist zu erschöpft zum Schwimmen.'); return false }
  return true;
}
// Darf das Floß nach (x, z)?
export function raftCanGo(x, z) {
  if (depthAt(x, z) < .25) return false;
  if (eOf(x, z) > REEF_E && !inCrater(x, z)) { hint('In der Brandung am Riff würde das Floß zerbrechen.'); return false }
  return true;
}

export function mountRaft(s) {
  G.raft = s; G.moveTo = null; G.pending = null;
  player.position.set(s.x, waterLevel(s.x, s.z) + .35, s.z);
  if (S.torch > 0) toast('Halt die Fackel hoch, das Floß schwankt.');
}
// Landpunkt neben dem Floß suchen (12 Richtungen, 1,5 bis 4 m).
export function landNear(p = ppos()) {
  for (let r = 1.5; r <= 4; r += .8) for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
    if (H(x, z) > waterLevel(x, z) + .15) return { x, z };
  }
  return null;
}
export function dismountRaft() {
  const s = G.raft, land = landNear();
  if (!s || !land) { hint('Kein Ufer in Reichweite.'); return false }
  s.x = player.position.x; s.z = player.position.z;
  G.raft = null; player.position.set(land.x, H(land.x, land.z), land.z);
  toast('Du ziehst das Floß ans Ufer und steigst ab.');
  return true;
}
export const raftIndex = () => G.raft ? structs.indexOf(G.raft) : -1;
