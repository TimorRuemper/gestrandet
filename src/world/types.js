// Objekttypen der Insel. n: Name, r: Reichweite zum Arbeiten, blk: Kollisionsradius, ph: Höhe, bis zu der ein
// Treffer im Modell noch zählt, lod: bis zu welcher LOD-Stufe gezeichnet wird, res: Ressourcen [Maximum, Nachwuchs pro Tag].
// Die Zeichenfunktionen liegen getrennt in render/draw.js, damit dieses Modul ohne three.js testbar bleibt.
export const ET = {
  palm: { n: 'Kokospalme', r: .8, blk: .35, ph: 12, lod: 2, res: { coco: [3, .4], frond: [4, 2] } },
  cocog: { n: 'Kokosnuss', r: .5, small: 1, res: { cnt: [1, 0] } },
  pandanus: { n: 'Schraubenbaum', r: .9, blk: .3, ph: 6, lod: 2, res: { leaf: [6, 3], fruit: [1, .15] } },
  hibiscus: { n: 'Strandeibisch', r: 1.3, blk: .3, lod: 2, res: { bark: [2, .3], bend: [3, 1] } },
  tree: { n: 'Regenwaldbaum', r: .9, blk: .45, lod: 2, res: { branch: [3, 1] } },
  giant: { n: 'Urwaldriese', r: 1.9, blk: 1.1, lod: 2, res: { branch: [2, 1] } },
  sapling: { n: 'Jungbaum', r: .6, blk: .12, lod: 1, res: { pole: [1, .06] } },
  shrub: { n: 'Strandgebüsch', r: 1.2, lod: 1, res: { branch: [2, 1] } },
  brush: { n: 'Dickicht', r: 2, pick: false, lod: 1, res: { dense: [1, .004] } },
  fern: { n: 'Farn', r: .7, res: { frond: [3, 1.5] } },
  fiber: { n: 'Faserpflanze', r: .6, res: { fiber: [3, 1] } },
  bamboo: { n: 'Bambushain', r: 1.3, blk: .9, lod: 2, res: { stalk: [7, .5] } },
  banana: { n: 'Wilde Banane', r: .9, blk: .15, lod: 1, res: { bunch: [1, .1], leaf: [4, 2] } },
  liana: { n: 'Lianen', r: .8, lod: 1, res: { vine: [4, 1] } },
  deadlog: { n: 'Umgestürzter Stamm', r: 1.6, lod: 1, res: { wood: [5, .5] } },
  drift: { n: 'Treibholz', r: 1, small: 1, res: { wood: [2, .3] } },
  rock: { n: 'Felsen', r: 1, blk: .8, lod: 2, res: { stone: [4, 0] } },
  basalt: { n: 'Basaltsäulen', r: 1.1, blk: .9, lod: 2, res: { core: [3, 0] } },
  obsid: { n: 'Obsidianader', r: .8, small: 1, res: { cnt: [2, 0] } },
  pool: { n: 'Gezeitentümpel', r: 1.2, small: 1, res: { shell: [3, 3] } },
  nest: { n: 'Vogelnest', r: .6, small: 1, res: { egg: [3, .5] } },
  burrow: { n: 'Rattenspuren', r: .8, small: 1, res: {} },
  clay: { n: 'Lehmufer', r: 1.1, small: 1, res: { clay: [6, .5] } },
  spring: { n: 'Quelle', r: 1.4, small: 1, res: {} },
  crab: { n: 'Krabbe', r: .5, res: { alive: [1, 1] } },
  grass: { pick: false, lod: -1, res: {} }, reed: { pick: false, res: {} }, pebbles: { pick: false, res: {} },
  // Tiere (Phase 3, nicht in E): r ist hier die Wurfweite, bis zu der die Figur herangeht.
  pig: { n: 'Wildschwein', r: 9.3, res: {} }, fowl: { n: 'Wildhuhn', r: 8, res: {} }, carcass: { n: 'Erlegtes Tier', r: 1.2, res: {} },
  drop: { n: 'Abgelegt', r: .6, res: {} },
  stream: { n: 'Bach', r: 2.5 }, lake: { n: 'Kratersee', r: 3 }, sea: { n: 'Lagune', r: 5 }
};
export const blkR = e => { const b = ET[e.t].blk; if (!b) return 0; if (e.t === 'sapling' && !e.res.pole) return 0; if (e.t === 'bamboo' && !e.res.stalk) return 0; if (e.res.cut) return .22 * e.s; return b * e.s };
