import { store } from './core/util.js';

// Speicher-Schlüssel wie im Prototyp, damit alte Spielstände weiter laden.
export const SAVE = 'gestrandet_save_v2', BEST = 'gestrandet_best_v2', SPD = 'gestrandet_speed_v2', QK = 'gestrandet_quality_v1', AUTO = 'gestrandet_autoload';
export const RESC = 'gestrandet_rescue_v1', MODEK = 'gestrandet_mode_v1';
export const ACT_SPEED = 12, SLEEP_SPEED = 120;

// Grafikstufen. pr: Pixeldichte, sh: Schattenauflösung, br: Sichtweite der Chunks,
// rays: Godrays (render/godrays.js), l0/l1: LOD-Grenzen, gn: Grashalme, gs: Grasfenster in m, gv: Ecken je Halm.
export const QS = {
  hoch: { pr: 2, sh: 2048, bloom: 1, rays: 1, br: 230, shadow: 1, l0: 85, l1: 155, gn: 150000, gs: 70, gv: 5 },
  mittel: { pr: 1.5, sh: 1024, bloom: 0, br: 200, shadow: 1, l0: 66, l1: 130, gn: 72000, gs: 52, gv: 3 },
  niedrig: { pr: 1, sh: 1024, bloom: 0, br: 165, shadow: 0, l0: 50, l1: 110, gn: 26000, gs: 40, gv: 3 }
};
export const QN = { hoch: 'Hoch', mittel: 'Mittel', niedrig: 'Niedrig' };

function pickQuality() {
  let q = store.get(QK) || (matchMedia('(pointer:coarse)').matches ? 'mittel' : 'hoch');
  if (!QS[q]) q = 'mittel';
  return q;
}
export const quality = pickQuality();
export const BUILD_R = QS[quality].br;

// ?gl=1 erzwingt den WebGL-2-Pfad (zum Testen des Fallbacks).
export const FORCE_WEBGL = new URLSearchParams(location.search).has('gl');
// ?nopause schaltet die automatische Pause beim Tab-Wechsel ab (nur für Tests im unsichtbaren Browser-Panel).
export const NO_AUTOPAUSE = new URLSearchParams(location.search).has('nopause');
