// Kreis-Optionen am gewählten Objekt (statt des Blatts von unten). Bis zu sechs Aktionen als runde Knöpfe um das Objekt,
// darüber Name und Hinweis. Die Knöpfe folgen dem Objekt auf dem Bildschirm. Nicht verfügbare Aktionen sind gedimmt;
// antippen sagt, was fehlt. Mehr als sechs Aktionen (z. B. Kochen am Feuer) zeigt weiter das Blatt.
import * as THREE from 'three/webgpu';
import { $ } from '../core/util.js';
import { camera } from '../render/renderer.js';
import { highlight, clearHighlight } from '../render/select.js';
import { IT, SOURCE } from '../game/items.js';
import { S } from '../game/state.js';
import { toast } from './hud.js';

const box = $('#radial'), v = new THREE.Vector3();
let cur = null, rows = [];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const MAX_RADIAL = 6;
export const radialOpen = () => !!cur;

export function openRadial(o, title, info, list) {
  rows = list.filter(r => !r.sec && (r.run || r.btn));
  cur = { o, y: o.g ? 1 : (o.t === 'palm' || o.t === 'tree' || o.t === 'giant' ? 1.6 : .9) };
  highlight(o.t === 'stream' || o.t === 'lake' || o.t === 'sea' ? null : o);
  box.innerHTML = `<div class="rhead"><b>${esc(title)}</b>${info ? `<small>${esc(info)}</small>` : ''}</div>`
    + rows.map((r, i) => `<button class="ropt${r.ok ? '' : ' off'}" data-i="${i}" aria-disabled="${!r.ok}"><span>${esc(r.label)}</span><small>${esc(r.min ? (r.btn || r.min + ' min') : (r.btn || ''))}</small></button>`).join('')
    + `<button class="rclose" aria-label="Auswahl schließen">×</button>`;
  box.hidden = false;
  updRadial();
}
export function closeRadial() {
  if (!cur) return;
  cur = null; rows = []; box.hidden = true; box.innerHTML = ''; clearHighlight();
}

const missing = r => Object.entries(r.req || {}).filter(([k, n]) => (S.inv[k] || 0) < n).map(([k, n]) => `${IT[k].n} ${S.inv[k] || 0}/${n}` + (SOURCE[k] ? ` (${SOURCE[k]})` : '')).join(', ');
box.addEventListener('click', e => {
  if (e.target.closest('.rclose')) { closeRadial(); return }
  const b = e.target.closest('.ropt'); if (!b) return;
  const r = rows[+b.dataset.i];
  if (!r.ok) { const m = missing(r); toast(r.why || (m ? 'Dir fehlt: ' + m : 'Geht gerade nicht.')); return }
  closeRadial(); r.run();
});

// Jedes Bild: Knöpfe kreisförmig um die Bildschirmposition des Objekts, am Rand gehalten.
export function updRadial() {
  if (!cur) return;
  const o = cur.o, x = o.g ? o.g.position.x : o.x, z = o.g ? o.g.position.z : o.z, y = (o.g ? o.g.position.y : (o.y ?? 0)) + cur.y;
  v.set(x, y, z).project(camera);
  if (v.z > 1) { box.style.visibility = 'hidden'; return }
  box.style.visibility = '';
  const W = innerWidth, Hh = innerHeight, n = rows.length, R = n <= 1 ? 0 : n <= 3 ? 96 : 104, m = R + 50;
  const cx = Math.min(W - m, Math.max(m, (v.x * .5 + .5) * W)), cy = Math.min(Hh - m - 70, Math.max(m + 60, (-v.y * .5 + .5) * Hh));
  // bis drei Knöpfe als Bogen über dem Objekt, mehr im ganzen Kreis
  const ang = i => n <= 3 ? -Math.PI / 2 + (i - (n - 1) / 2) * .95 : -Math.PI / 2 + i / n * Math.PI * 2;
  box.querySelectorAll('.ropt').forEach((b, i) => { b.style.left = (cx + Math.cos(ang(i)) * (n === 1 ? 0 : R)) + 'px'; b.style.top = (cy + Math.sin(ang(i)) * (n === 1 ? 0 : R) - (n === 1 ? 70 : 0)) + 'px' });
  const c = box.querySelector('.rclose'); c.style.left = cx + 'px'; c.style.top = cy + 'px';
  const h = box.querySelector('.rhead'); h.style.left = cx + 'px'; h.style.top = (cy + (n <= 3 ? 34 : R + 50)) + 'px';
}
