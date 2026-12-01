// Verderbliche Nahrung: Verbrauch des Ältesten zuerst, Verfall, Umlagern, alte Spielstände.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addFresh, takeFresh, putFresh, expire, syncFresh, hoursLeft } from '../src/game/fresh.js';

test('ohne Haltbarkeit wird nichts verfolgt', () => {
  const f = {};
  addFresh(f, 'stein', 3, 0, undefined);
  assert.deepEqual(f, {});
});

test('älteste Stücke werden zuerst entnommen', () => {
  const f = {};
  addFresh(f, 'fisch', 1, 0, 10);      // verdirbt bei 600
  addFresh(f, 'fisch', 1, 300, 10);    // verdirbt bei 900
  assert.deepEqual(takeFresh(f, 'fisch', 1), [600]);
  assert.deepEqual(f.fisch, [900]);
  assert.deepEqual(takeFresh(f, 'fisch', 5), [900]);
  assert.equal(f.fisch, undefined);
});

test('Verfall entfernt genau die abgelaufenen Stücke aus dem Inventar', () => {
  const f = {}, inv = { fisch: 3, banane: 1 };
  addFresh(f, 'fisch', 2, 0, 10);       // 600, 600
  addFresh(f, 'fisch', 1, 500, 10);     // 1100
  addFresh(f, 'banane', 1, 0, 96);
  assert.deepEqual(expire(f, inv, 599), {});
  assert.deepEqual(expire(f, inv, 600), { fisch: 2 });
  assert.deepEqual(inv, { fisch: 1, banane: 1 });
  assert.deepEqual(expire(f, inv, 2000), { fisch: 1 });
  assert.deepEqual(inv, { banane: 1 });
  assert.equal(f.fisch, undefined);
});

test('Verfall kann nicht mehr entfernen als vorhanden ist', () => {
  const f = { fisch: [10, 20] }, inv = { fisch: 1 };
  assert.deepEqual(expire(f, inv, 100), { fisch: 1 });
  assert.deepEqual(inv, {});
});

test('Umlagern behält die Verfallszeiten', () => {
  const a = {}, b = {};
  addFresh(a, 'fisch', 2, 0, 10);
  putFresh(b, 'fisch', takeFresh(a, 'fisch', 2));
  assert.deepEqual(b.fisch, [600, 600]);
  assert.equal(a.fisch, undefined);
});

test('alte Spielstände bekommen frische Stücke, Überzähliges fällt weg', () => {
  const f = { stein: [5], fisch: [100, 200, 300] }, inv = { fisch: 2, banane: 2, stein: 1 };
  const life = k => ({ fisch: 10, banane: 96 })[k];
  syncFresh(f, inv, 1000, life);
  assert.deepEqual(f.fisch, [200, 300]);
  assert.deepEqual(f.banane, [1000 + 96 * 60, 1000 + 96 * 60]);
  assert.equal(f.stein, undefined);
});

test('Resthaltbarkeit in Stunden', () => {
  const f = {};
  assert.equal(hoursLeft(f, 'fisch', 0), null);
  addFresh(f, 'fisch', 1, 0, 10);
  assert.equal(hoursLeft(f, 'fisch', 120), 8);
  assert.equal(hoursLeft(f, 'fisch', 9999), 0);
});
