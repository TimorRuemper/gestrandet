// Verderbliche Nahrung (Phase 3). Je Gegenstand eine aufsteigend sortierte Liste von Verfallszeitpunkten in Spielminuten.
// Verbraucht und abgelegt wird immer das älteste Stück zuerst. Reine Funktionen ohne three.js, in Node getestet.

// n Stücke von k mit Haltbarkeit lifeH (Stunden) zur Zeit t hinzufügen. Ohne Haltbarkeit passiert nichts.
export function addFresh(fresh, k, n, t, lifeH) {
  if (!lifeH || n <= 0) return;
  const a = fresh[k] || (fresh[k] = []);
  for (let i = 0; i < n; i++) a.push(t + lifeH * 60);
  a.sort((x, y) => x - y);
}

// Die n ältesten Stücke von k entnehmen. Gibt ihre Verfallszeiten zurück (zum Umlagern, z. B. in die Vorratsablage).
export function takeFresh(fresh, k, n) {
  const a = fresh[k];
  if (!a || n <= 0) return [];
  const out = a.splice(0, n);
  if (!a.length) delete fresh[k];
  return out;
}

// Stücke mit bekannten Verfallszeiten einlagern (Gegenstück zu takeFresh).
export function putFresh(fresh, k, times) {
  if (!times || !times.length) return;
  const a = fresh[k] || (fresh[k] = []);
  a.push(...times);
  a.sort((x, y) => x - y);
}

// Alles bis zur Zeit t Verdorbene aus Inventar und Liste entfernen. Gibt {gegenstand: anzahl} zurück.
export function expire(fresh, inv, t) {
  const gone = {};
  for (const k of Object.keys(fresh)) {
    const a = fresh[k];
    let n = 0;
    while (n < a.length && a[n] <= t) n++;
    if (!n) continue;
    a.splice(0, n);
    if (!a.length) delete fresh[k];
    const had = inv[k] || 0, lost = Math.min(n, had);
    if (lost) { inv[k] = had - lost; if (inv[k] <= 0) delete inv[k]; gone[k] = lost }
  }
  return gone;
}

// Listen an die Mengen im Inventar angleichen: alte Spielstände ohne Haltbarkeit, Lager aus Phase 1 und 2.
// Fehlende Stücke gelten ab t als frisch, überzählige Einträge (ältere zuerst) fallen weg.
export function syncFresh(fresh, inv, t, lifeOf) {
  for (const k of Object.keys(inv)) {
    const L = lifeOf(k);
    if (!L) continue;
    const a = fresh[k] || (fresh[k] = []);
    while (a.length < inv[k]) a.push(t + L * 60);
    if (a.length > inv[k]) a.splice(0, a.length - inv[k]);
    a.sort((x, y) => x - y);
  }
  for (const k of Object.keys(fresh)) if (!inv[k] || !lifeOf(k)) delete fresh[k];
}

// Stunden bis das älteste Stück von k verdirbt, oder null.
export const hoursLeft = (fresh, k, t) => fresh[k] && fresh[k].length ? Math.max(0, (fresh[k][0] - t) / 60) : null;
