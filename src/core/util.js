// Kleine Helfer ohne Abhängigkeiten. Bewusst unverändert aus dem Prototyp,
// denn Rauschen und Zufall bestimmen die Weltgenerierung und damit die Objekt-Indizes der Spielstände.
export const $ = s => document.querySelector(s);
export const store = {
  get(k) { try { return localStorage.getItem(k) } catch (e) { return null } },
  set(k, v) { try { localStorage.setItem(k, v); return true } catch (e) { return false } },
  del(k) { try { localStorage.removeItem(k) } catch (e) { /* Speicher gesperrt (privater Modus): nichts zu löschen */ } }
};
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t,
  smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export const PERM = new Uint8Array(512); { const r = mulberry(7), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1));[p[i], p[j]] = [p[j], p[i]] } for (let i = 0; i < 512; i++)PERM[i] = p[i & 255] }
export function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, h = (a, b) => PERM[(PERM[a & 255] + b) & 255] / 255, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v }
export const fbm = (x, y) => vn(x, y) * .6 + vn(x * 2.1, y * 2.1) * .3 + vn(x * 4.3, y * 4.3) * .1;
