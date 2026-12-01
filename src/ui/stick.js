// Bewegungs-Joystick für Touch-Geräte (links unten). Daumen ziehen: laufen relativ zur Kamera, wie WASD.
// Ganz ausgelenkt rennt die Figur nicht von selbst; dafür bleibt der Renn-Knopf. Tippen zum Hinlaufen funktioniert weiter.
import { $ } from '../core/util.js';
import { G } from '../game/state.js';

export const stick = { x: 0, y: 0, on: false };
const R = 44; // maximale Auslenkung des Knopfs in px

export function initStick() {
  if (!matchMedia('(pointer:coarse)').matches) return;
  const base = $('#stick'), knob = $('#stick i');
  base.hidden = false;
  let id = null, cx = 0, cy = 0;
  const move = e => {
    let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy);
    if (l > R) { dx *= R / l; dy *= R / l }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const m = Math.min(1, l / R), dead = .12; // kleiner Totbereich gegen Zittern
    stick.on = m > dead; stick.x = stick.on ? dx / R : 0; stick.y = stick.on ? dy / R : 0;
    if (stick.on) { G.moveTo = null; G.pending = null }
  };
  base.addEventListener('pointerdown', e => { id = e.pointerId; base.setPointerCapture(id); const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; base.classList.add('on'); move(e) });
  base.addEventListener('pointermove', e => { if (e.pointerId === id) move(e) });
  const end = e => { if (e.pointerId !== id) return; id = null; stick.on = false; stick.x = stick.y = 0; knob.style.transform = ''; base.classList.remove('on') };
  base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
}
