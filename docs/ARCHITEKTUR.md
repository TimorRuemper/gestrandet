# Architektur

## Prototyp: Aufbau von `prototype/index.html`

Die Datei ist aus Abschnitten zusammengesetzt, die einzeln in `prototype/parts/` liegen (zusammengesetzt: `head.html` + `00.js` … `19.js` + `tail.html`).

| Teil | Inhalt | Wichtige Funktionen |
|---|---|---|
| head.html | HTML, CSS, HUD, Overlays, Skript-Tags (three r128 + examples/js), Prelude (Speicher-Schlüssel, Noise) | `vn`, `fbm`, `mulberry` |
| 00 | Inselform | `coastR`, `cliffF`, `STREAM`, `H0`, `H`, `streamDist` |
| 01 | Renderer, Grafikstufen, prozedurale Texturen, Blatt-Atlas, Materialien | `buildTextures`, `buildAtlas`, `vegShader`, `terrainMaterial`, `initMaterials` |
| 02 | Pflanzen- und Stein-Vorlagen | `mk`, `seg`, `lobe`, `leaf`, `rockGeo`, `bake`, `buildTemplates` |
| 03 | Objekttypen (Name, Reichweite, Kollision, Ressourcen, Zeichnen, LOD) | `ET`, `blkR` |
| 04 | Weltgenerierung | `scatter`, `addE`, `near`, `generate`, `SPAWN` |
| 05 | Gelände-Chunks, LOD | `tsplat`, `terrainGeo`, `buildChunk`, `updChunks`, `rebuildAll` |
| 06 | Wasser, Himmel, Wolken, Umgebungslicht, Bloom, Gras | `waterMat`, `buildWorldMeshes`, `updEnv`, `setupComposer`, `buildGrass`, `updGrass` |
| 07 | Bauten | `SD` (Definitionen), `STB` (Modelle je Abschnitt), `makeStruct` |
| 08 | Spielfigur, Silhouette, Krabben | `player`, `makeCrabs` |
| 09 | Gegenstände, Rezepte | `IT`, `CONT`, `RECIPES` |
| 10 | Zustand, Simulation | `simulate`, `hourly`, `daily` |
| 11 | Aktionen | `EA`, `ACTS`, `structActs` |
| 12 | UI-Blätter | `openSheet`, `openInv`, `openCraft`, `openBuild`, `hud` |
| 13 | Bau-Platzierung | `startPlace`, `placeOK` |
| 14 | Karte | `renderMapBase`, `reveal`, `openMap` |
| 15 | Speichern, Laden, Pause, Grafikstufe | `saveGame`, `loadGame`, `setPause` |
| 16 | Steuerung | `pick`, `goTo`, Zeiger- und Tastatur-Events |
| 17 | Regen | |
| 18 | Hauptschleife | `frame`, Bewegung mit Kollision, Licht, Kamera mit `camHit` |
| 19 | Start | Ladeablauf, `window.__g` |

## Neues Projekt (Phase 1, umgesetzt)

Vite, three.js 0.187 über npm, `WebGPURenderer` mit automatischem WebGL-2-Fallback. Alle eigenen Shader in TSL.
Plain JavaScript (ES-Module), kein TypeScript: Der Prototyp-Code ist so übernommen, dass er Zeile für Zeile mit `prototype/parts` vergleichbar bleibt. TypeScript lässt sich später Modul für Modul nachziehen.

```
index.html                Markup (HUD, Blätter, Overlays), unverändert aus dem Prototyp
src/
  main.js                 Start, Ladeablauf, window.__g (Debug)
  config.js               Grafikstufen, Speicher-Schlüssel, ?gl=1
  loop.js                 Hauptschleife: Bewegung, Simulation, Tageslauf, Kamera, Compute, Rendern   (Teil 18)
  core/util.js            Rauschen, Zufall, clamp/lerp/smooth, localStorage                         (head)
  world/                  reine Funktionen ohne three.js, in Node testbar
    terrain.js            H, Küste, Vulkan, Bach                                                    (00)
    types.js              Objekttypen ET (Daten), blkR                                              (03)
    generate.js           scatter, Objektliste E, Raster, SPAWN                                     (04)
  render/
    renderer.js           WebGPURenderer, Szene, Kamera, Licht, globale Uniforms, Bloom
    godrays.js            Lichtstrahlen als Screen-Space-Effekt, nur auf Hoch (Prüfung: tools/godrays.mjs)
    textures.js           prozedurale Texturen, Blatt-Atlas                                         (01)
    materials.js          Vegetation (Wind) und Gelände-Splatting in TSL, Baumaterialien            (01)
    templates.js          Pflanzen- und Steinvorlagen                                               (02)
    treegen.js            Baumgenerator nach EZ-Tree (Äste rekursiv, Blattzweige), für templates.js
    draw.js               Zeichenfunktionen je Objekttyp                                            (03)
    chunks.js             Chunk-Streaming, LOD, Ferngelände                                         (05)
    ocean.js              Meeresdaten: Tiefen-/Rifftextur, Dünung, Strandbrandung (Phase 2)
    water.js              Meer (Wellengeometrie, Brandung, Schaum), See, Bach; Wellenfeld per Compute  (06)
    sky.js                SkyMesh, PMREM-Umgebungslicht, Wolken, Sterne                             (06)
    grass.js              Gras per Compute                                                          (06)
    rain.js               Regen                                                                     (17)
    audio.js              Ton per WebAudio, prozedural aus Rauschen (Prüfung: tools/sound.mjs)
  game/
    state.js              S (Spielstand), G (Sitzung), Inventar-Helfer                              (10)
    simulate.js           Werte, Temperatur, Krankheiten, Wetter, Nachwachsen                       (10)
    items.js              Gegenstände, Gefäße, Rezepte                                              (09)
    structures.js         Bauten: Stufen, Abschnitte, Bauplan-Vorschau, Stabilität, Dichtheit       (07)
    player.js             Figur, Silhouette, Krabben                                                (08)
    actions.js            Aktionen an Objekten und Bauten                                           (11)
    save.js               Speichern, Laden, neues Spiel, Spielende                                  (15)
    fresh.js              verderbliche Nahrung (Phase 3, getestet)
    fauna.js              Tiere und Jagd (Phase 3, nicht in E, nicht gespeichert)
    swim.js               Schwimmen und Floß (Phase 3)
    rescue.js             Rettungs-Modus, Schiffe (Phase 3)
    drops.js              abgelegte Gegenstände als Haufen am Boden (S.drops, gespeichert)
  ui/                     hud.js, sheets.js, place.js, map.js, pause.js, goal.js (Ziel-Leiste)      (12–15)
  input/                  controls.js (Zeiger, Tastatur, Picking), camera.js (Kamera-Kollision)     (16, 18)
tests/world.test.js       Weltgenerierung identisch mit dem Prototyp (node --test)
tools/shot.mjs            Screenshot-Test, tools/compare.mjs Szenenvergleich Prototyp gegen neu
```

### Regeln

- **Sitzungswerte**: `S` (speicherbarer Zustand) wird nur über `setS` gesetzt, andere Module lesen ihn als Live-Binding. Werte, die mehrere Module ändern (laufende Arbeit, Pause, Kamera, Laufziel), liegen in `G` (`game/state.js`).
- **Weltgenerierung**: muss deterministisch bleiben (gleicher Seed, gleiche Reihenfolge der `scatter`-Aufrufe), sonst passen gespeicherte Objekt-Indizes nicht mehr. `npm test` vergleicht jede Änderung mit dem Prototyp. Spielstände tragen seit Phase 1 die Objektzahl (`wn`); passt sie nicht, lehnt `loadGame` den Stand ab, statt Ressourcen an falsche Objekte zu hängen.
- **Farben**: three.js rechnet mit Farbmanagement. `C(hex)` (= `new Color(hex)`) ist schon linear (früher `CL()`), `RAW(hex)` übernimmt Hex-Werte ungewandelt, so wie r128 Licht- und Effektfarben benutzt hat.
- **Licht**: Intensitäten aus dem Prototyp mal `LEGACY` (π), weil r128 das alte Lichtmodell nutzte. Punktlichter mit `decay 1` und `POINT_GAIN`.
- **Himmel**: SkyMesh mit derselben Ausgabekurve wie der alte Sky.js (`pow(farbe, 1/2,4)`), sonst stimmen Himmel und Umgebungslicht nicht.
- **Compute**: Wellen (`render/water.js`) und Gras (`render/grass.js`) laufen in Compute-Shadern. Unter WebGL 2 emuliert three das per Transform Feedback; Puffer, die ein Fragment-Shader liest, brauchen dort `setPBO(true)`.
- **Schatten**: Der Schattenpass übernimmt `positionNode`, Karte und `alphaTest` des Materials automatisch (Wind und Blattform im Schatten ohne eigenes Tiefenmaterial).
