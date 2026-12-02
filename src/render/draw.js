// Zeichenfunktionen je Objekttyp: backen die passende Vorlage (und Früchte, je nach Ressourcenstand) in die Chunk-Geometrie.
// l ist die LOD-Stufe (0 nah, 1 mittel, 2 fern). Aus dem Prototyp (Teil 03), dort lagen sie direkt in ET.
import { TPL, bake } from './templates.js';

const D = tn => (e, o, l) => bake(TPL[l && TPL[tn + 'L'] ? tn + 'L' : tn], o, e.x, e.y, e.z, e.ry, e.s, e.sh, e.tint);
const none = () => { };

export const DRAW = {
  palm(e, o, l) { const T = TPL['palm' + e.v + (l ? 'L' : '')]; bake(T, o, e.x, e.y, e.z, e.ry, e.s, 1, e.tint); if (e.res.coco > 0 && l < 2) bake(TPL['coco' + Math.min(3, e.res.coco)], o, e.x, e.y, e.z, e.ry, e.s, 1, 1, T.top[0], T.top[1], T.top[2]) },
  cocog(e, o) { if (e.res.cnt > 0) D('cocog')(e, o) },
  pandanus(e, o, l) { D('pandanus')(e, o, l); if (e.res.fruit > 0 && !l) { const t = TPL.pandanus.top; bake(TPL.pfruit, o, e.x, e.y, e.z, e.ry, e.s, 1, 1, t[0], t[1], t[2]) } },
  hibiscus: D('hibiscus'),
  tree(e, o, l) { if (e.res.cut) { if (l < 2) D('tstump')(e, o, l); return } bake(TPL['tree' + e.v + (l ? 'L' : '')], o, e.x, e.y, e.z, e.ry, e.s, 1, e.tint) },
  giant: D('giant'),
  sapling(e, o, l) { D(e.res.pole > 0 ? 'sapling' : 'stump')(e, o, l) },
  shrub: D('shrub'),
  brush(e, o, l) { if (e.res.dense > 0) D('brush')(e, o, l) },
  fern: D('fern'),
  fiber: D('fiber'),
  bamboo(e, o, l) { for (let k = 0; k < Math.min(e.res.stalk, l ? 3 : 7); k++) { const a = k * 2.4 + e.ry, rr = k ? .45 + (k % 3) * .25 : 0; bake(TPL['bam' + (k % 3)], o, e.x + Math.cos(a) * rr, e.y, e.z + Math.sin(a) * rr, a, e.s, 1, e.tint) } },
  banana(e, o, l) { D('banana')(e, o); if (e.res.bunch > 0 && !l) D('bunch')(e, o) },
  liana: D('liana'),
  deadlog: D('deadlog'),
  drift(e, o) { if (e.res.wood > 0) D('drift')(e, o) },
  rock: D('rock'),
  basalt: D('basalt'),
  obsid: D('obsid'),
  pool: D('pool'),
  nest(e, o) { D('nest')(e, o); if (e.res.egg > 0) D('eggs')(e, o) },
  burrow: D('burrow'),
  clay: D('clay'),
  spring: D('spring'),
  crab: none,
  grass: D('grass'), reed: D('reed'), pebbles: D('pebbles')
};
