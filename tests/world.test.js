// Prüft, dass die portierte Weltgenerierung exakt dieselbe Welt erzeugt wie der Prototyp.
// Spielstände speichern veränderte Objekte per Index in E. Weicht auch nur ein Objekt ab, passen alte Stände nicht mehr.
// Der Prototyp-Code wird dafür direkt aus prototype/parts gelesen und in einer VM ausgeführt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { E, SPAWN, generate } from '../src/world/generate.js';
import { H, STREAM } from '../src/world/terrain.js';
import { ET, blkR } from '../src/world/types.js';

const part = f => readFileSync(new URL('../prototype/parts/' + f, import.meta.url), 'utf8');

function prototypeWorld() {
  const head = part('head.html');
  const prelude = head.slice(head.indexOf('const clamp='), head.indexOf('const fbm='));
  const fbmLine = head.slice(head.indexOf('const fbm='), head.indexOf('\n', head.indexOf('const fbm=')));
  const gen = part('04.js');
  const code = [prelude, fbmLine, part('00.js'), part('03.js'), gen.slice(0, gen.indexOf('/* ================= Gelände'))].join('\n')
    + '\ngenerate();globalThis.__w={E,SPAWN,H,STREAM,ET};';
  const ctx = vm.createContext({ Math, Uint8Array, Map, Set, Array, Object });
  vm.runInContext(code, ctx);
  return ctx.__w;
}

const old = prototypeWorld();
generate();

test('Höhenfunktion H ist identisch', () => {
  for (let x = -700; x <= 700; x += 37.3) for (let z = -700; z <= 700; z += 41.7) assert.equal(H(x, z), old.H(x, z));
});

test('Startpunkt und Bachverlauf sind identisch', () => {
  // JSON-Vergleich, weil Arrays aus der VM einen anderen Prototyp haben als die eigenen.
  assert.equal(JSON.stringify(SPAWN), JSON.stringify(old.SPAWN));
  assert.equal(JSON.stringify(STREAM), JSON.stringify(old.STREAM));
});

test('gleiche Anzahl Objekte', () => {
  assert.ok(E.length > 20000, 'Welt zu klein: ' + E.length);
  assert.equal(E.length, old.E.length);
});

test('jedes Objekt hat denselben Index, Typ, Ort, Drehung, Größe und dieselben Ressourcen', () => {
  for (let i = 0; i < E.length; i++) {
    const a = E[i], b = old.E[i];
    if (a.t !== b.t || a.x !== b.x || a.z !== b.z || a.ry !== b.ry || a.s !== b.s || a.v !== b.v || a.tint !== b.tint || a.i !== b.i)
      assert.fail(`Objekt ${i} weicht ab: ${a.t}@${a.x},${a.z} statt ${b.t}@${b.x},${b.z}`);
    assert.equal(JSON.stringify(a.res), JSON.stringify(b.res), 'Ressourcen von Objekt ' + i);
  }
});

test('Objekttypen haben dieselben Werte wie im Prototyp', () => {
  for (const [k, v] of Object.entries(old.ET)) {
    const { draw, ...data } = v;
    assert.deepEqual(JSON.parse(JSON.stringify(ET[k])), JSON.parse(JSON.stringify(data)), k);
  }
});

test('Kollisionsradius: gefällte Jungbäume und leere Bambushaine blockieren nicht', () => {
  assert.equal(blkR({ t: 'sapling', s: 1, res: { pole: 0 } }), 0);
  assert.equal(blkR({ t: 'bamboo', s: 1, res: { stalk: 0 } }), 0);
  assert.equal(blkR({ t: 'rock', s: 2, res: {} }), 1.6);
  assert.equal(blkR({ t: 'fern', s: 1, res: {} }), 0);
});
