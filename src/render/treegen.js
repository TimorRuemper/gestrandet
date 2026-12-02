// Baumgenerator nach EZ-Tree von Dan Greenheck (MIT, Artikel „Fractals to Forests“, Codrops 27.1.2025), nachgebaut für
// unsere Vorlagen: Stamm und Äste rekursiv aus Abschnitten, verjüngt (taper), knorrig (gnarl, bei dünnen Ästen stärker),
// zum Licht gezogen (force), Kinder rund um den Elternast verteilt. An der letzten Stufe sitzen Blattzweige als zwei
// gekreuzte Flächen mit einer Zweig-Kachel aus dem Atlas. Alles geht über add() aus templates.js in eine Vorlage,
// läuft also durch dieselbe Pipeline (Chunk-Backen, Wind, Schatten) wie bisher.
import * as THREE from 'three/webgpu';

const UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), D2R = Math.PI / 180;
const clamp01 = v => Math.max(0, Math.min(1, v));

// P: Stufenwerte je Ebene (0 Stamm, 1, 2 ...). rnd: eigener Zufall, damit jede Vorlage stabil bleibt.
// Rückgabe: Kronenmitte und -radius für die Kamera-Kollision.
export function growTree(add, P, rnd) {
  const R = (a, b) => a + (b - a) * rnd(), L = P.levels;
  const force = new THREE.Quaternion().setFromUnitVectors(UP, P.forceDir || UP);
  const segsOut = [], leaves = [];
  const queue = [{ o: new THREE.Vector3(0, P.base ?? -.3, 0), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(R(-P.lean, P.lean), 0, R(-P.lean, P.lean))), len: P.len[0], rad: P.rad[0], lvl: 0 }];
  while (queue.length) {
    const b = queue.shift(), sec = P.sec[b.lvl], sl = b.len / sec, o = b.o.clone(), q = b.q.clone(), rings = [];
    for (let i = 0; i <= sec; i++) {
      let r = i === sec ? b.rad * .18 : b.rad * (1 - P.taper[b.lvl] * (i / sec));
      if (b.lvl === 0 && P.flare) r *= 1 + P.flare * Math.exp(-i * 1.6);
      rings.push({ o: o.clone(), q: q.clone(), r });
      o.addScaledVector(UP.clone().applyQuaternion(q), sl);
      const gn = Math.max(1, 1 / Math.sqrt(Math.max(r, .01))) * P.gnarl[b.lvl];
      q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(R(-gn, gn), 0, R(-gn, gn))));
      q.rotateTowards(force, P.force / Math.max(r, .03));
    }
    segsOut.push({ rings, lvl: b.lvl });
    // Punkt, Lage und Radius bei Anteil t des Astes (zwischen zwei Abschnitten interpoliert)
    const at = t => { const f = t * sec, i = Math.min(sec - 1, Math.floor(f)), a = f - i, A = rings[i], B = rings[i + 1]; return { o: A.o.clone().lerp(B.o, a), q: A.q.clone().slerp(B.q, a), r: A.r + (B.r - A.r) * a } };
    const kidQ = (pq, radial, ang) => pq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, radial).multiply(new THREE.Quaternion().setFromAxisAngle(X, ang * D2R)));
    if (b.lvl < L) {
      const n = P.kids[b.lvl], lv = b.lvl + 1, off = rnd();
      for (let i = 0; i < n; i++) {
        const t = R(P.start[lv], 1), s = at(t);
        queue.push({ o: s.o, q: kidQ(s.q, 2 * Math.PI * (off + i / n) + R(-.3, .3), P.angle[lv] + R(-8, 8)), len: P.len[lv] * R(.8, 1.15) * (1 - (P.shrink || 0) * (t - P.start[lv])), rad: P.rad[lv] * s.r, lvl: lv });
      }
    }
    if (b.lvl >= (P.leafFrom ?? L)) {
      const n = b.lvl === L ? P.leafN : P.leafN2 || 0, off = rnd();
      for (let i = 0; i < n; i++) {
        const t = i === n - 1 ? 1 : R(P.leafStart, 1), s = at(Math.min(t, .999));
        leaves.push({ o: s.o, q: kidQ(s.q, 2 * Math.PI * (off + i / n), i === n - 1 ? R(0, 15) : P.leafAngle + R(-10, 10)), s: P.leafSize * R(.75, 1.2), tile: P.leafTiles[i % P.leafTiles.length] });
      }
    }
  }
  // Kronenmitte aus den Blattzweigen (Kugelnormalen für weiches Licht in der Krone, wie bei den alten Kronen)
  const top = segsOut[0].rings[segsOut[0].rings.length - 1].o.y, c = new THREE.Vector3();
  leaves.forEach(l => c.add(l.o)); if (leaves.length) c.divideScalar(leaves.length); else c.set(0, top, 0);
  let cr = 0; leaves.forEach(l => cr = Math.max(cr, Math.hypot(l.o.x - c.x, l.o.z - c.z)));
  const H = Math.max(top, c.y + 1), wfn = lvl => (x, y) => clamp01(y / H) ** 2 * (.18 + lvl * .2);
  // Äste: Ringe mit seg Seiten, Naht doppelt für die Textur. v springt je Abschnitt 0/1 (gespiegelt, wie im Artikel),
  // so kachelt die Rinde ohne Naht. Normalen radial, damit die Äste rund wirken.
  for (const { rings, lvl } of segsOut) {
    const seg = P.seg[lvl], pos = [], nor = [], uv = [], idx = [], n = new THREE.Vector3(), v = new THREE.Vector3();
    rings.forEach((rg, i) => {
      for (let j = 0; j <= seg; j++) {
        const a = 2 * Math.PI * j / seg; n.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(rg.q); v.copy(n).multiplyScalar(rg.r).add(rg.o);
        pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(j / seg, i % 2);
      }
    });
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b2 = a + 1, c2 = a + seg + 1, d = c2 + 1; idx.push(a, c2, b2, b2, c2, d) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    add(g, P.bark, null, { t: P.barkTile, keepN: true, v: .06, wfn: wfn(lvl) });
  }
  // Blattzweige: zwei gekreuzte Flächen, am Ansatz verankert, entlang der Zweigrichtung
  const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), nc = [c.x, c.y, c.z];
  for (const l of leaves) for (let k = 0; k < 2; k++) {
    const g = new THREE.PlaneGeometry(l.s * .8, l.s); g.translate(0, l.s / 2 - .05, 0); if (k) g.rotateY(Math.PI / 2);
    add(g, P.leaf, m.compose(l.o, l.q, one), { t: l.tile, nc, v: .3, wfn: () => .5 + clamp01(l.o.y / H) * .4 });
  }
  return { crown: [c.y, Math.max(cr, 2) + .6] };
}
