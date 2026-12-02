// Ziel-Leiste für den Anfang (beschlossen 2.12.2026): Trinken, Notdach, Feuer, Unterstand. Zeigt das nächste offene Ziel
// und was dafür noch fehlt. Antippen sagt, wie es geht. Verschwindet, wenn alles erledigt ist, spätestens ab Tag 4.
import { $ } from '../core/util.js';
import { S, dayOf, invN } from '../game/state.js';
import { IT } from '../game/items.js';
import { SD, structs, useOf, baseReq } from '../game/structures.js';
import { toast } from './hud.js';

const box = $('#goal');
const roofed = t => structs.some(s => (t ? s.t === t : SD[s.t].roof) && SD[s.t].roof && s.stage >= SD[s.t].roof);
// Was für einen Bau noch fehlt: beim angefangenen Bauplan der Rest, sonst alles bis zur Nutzbarkeit.
function remaining(t) {
  const s = structs.find(x => x.t === t && x.stage < useOf(t));
  if (!s) return baseReq(t);
  const r = {};
  SD[t].stages.slice(s.stage, useOf(t)).forEach((st, i) => { for (const [k, v] of Object.entries(st.req)) r[k] = (r[k] || 0) + v - (i === 0 ? Math.min(v, s.got[k] || 0) : 0) });
  return r;
}
const counts = req => Object.entries(req).filter(([, v]) => v > 0).map(([k, v]) => `${IT[k].n} ${Math.min(invN(k), v)}/${v}`).join(' · ');
const GOALS = [
  { n: 'Trinken', ok: () => S.flags.drank, info: () => '', hint: 'Eine Kokosnuss unter einer Palme aufheben und in der Tasche öffnen. Oder eine Quelle finden.' },
  { n: 'Notdach bauen', ok: () => roofed(), info: () => counts(remaining('lean')), hint: 'Bauen, Notdach. Äste gibt es am Strandgebüsch, Palmwedel an jeder Kokospalme.' },
  { n: 'Feuer machen', ok: () => S.flags.fire, info: () => !S.inv.feuerbohrer ? 'Feuerbohrer fehlt' : !S.inv.zunder ? 'Zunder fehlt' : structs.some(s => s.t === 'fire' && s.stage >= 1) ? 'Feuerstelle antippen, entfachen' : counts(remaining('fire')), hint: 'Werken: Schnur, Feuerbohrer und Zunder aus Kokosfasern. Bauen: Feuerstelle. Dann die Feuerstelle antippen und entfachen.' },
  { n: 'Unterstand bauen', ok: () => roofed('leanto') || roofed('hut') || roofed('cabin'), info: () => counts(remaining('leanto')), hint: 'Bauen, Unterstand. Stangen vom Jungbaum im Regenwald. Binden mit Lianen, Schnur oder Pflanzenfasern.' }
];
let cur = null, last = '';
export function updGoal() {
  cur = S && !S.dead && S.flags && dayOf(S.t) <= 3 ? GOALS.find(g => !g.ok()) : null;
  const html = cur ? `<b>Ziel</b> ${cur.n}${cur.info() ? ' <span>' + cur.info() + '</span>' : ''}` : '';
  if (html === last) return;
  last = html; box.hidden = !cur; box.innerHTML = html;
  if (cur) box.setAttribute('aria-label', 'Ziel: ' + cur.n + '. Antippen für einen Hinweis.');
}
box.addEventListener('click', () => { if (cur) toast(cur.hint) });
