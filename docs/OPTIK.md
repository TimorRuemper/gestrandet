# Optik (Phase 2): Visual Brief

```
Role:            Stimmung und Orientierung: die Insel soll man sehen wollen, das Wasser zeigt Tiefe und Riff
Objective:       auf den ersten Blick tropisch, warm, gefährlich still; Flachwasser, Riff und offenes Meer klar lesbar
Audience:        Spieler am iPhone (Hochformat) und am Mac, oft minutenlang am Strand
Emotion:         Wärme, Weite, Einsamkeit
Concept:         eine echte Saumriff-Insel bei klarem Wetter, leicht stilisiert
Subject:         Lagune, Riffbrandung, Strand, Kokospalmen, Regenwald, Vulkan
Visual language: realistisch, leicht stilisiert (Referenzen: Palm Cove von 3ditions, Elysium)
Form:            organisch, weiche Formen, keine harten Polygonkanten an Palmen
Method:          prozedural in three.js (TSL, Compute), keine fremden Modelle ohne Lizenzprüfung (docs/ASSETS.md)
Color, light:    fast weißer Sand, helles Türkis bis Tiefblau, sattes Grün; Sonne warm, Schatten leicht blau;
                 Glühen (Bloom) auf Hoch, nachts Mondglitzern auf dem Wasser
Motion:          Wellen, Brandung, Wind in Kronen und Gras; nichts, das vom Spiel ablenkt
Output:          Echtzeit, Hochformat 390×844 und Querformat; Grafikstufen Hoch, Mittel, Niedrig
Avoid:           Postkarten-Übersättigung, Plastikwasser, flimmernde Wellen in der Ferne, Kosten auf dem Handy
Sources:         Palm-Cove-Vorschauvideo (3ditions.com/notify/palm-cove), Phase-1-Bilder in shots/p1_*
```

## Was die Referenz ausmacht (beobachtet im Vorschauvideo)

- Flachwasser sehr klar, hell türkis bis cyan, Grund sichtbar mit dunklen Fels- und Seegrasflecken.
- Sand fast weiß, nasser Streifen an der Wasserkante, weiche weiße Schaumlinie.
- Palmen mit geschwungenen, schlanken Stämmen und sehr vollen, hängenden Kronen.
- Kräftiges Glühen und leichter Dunst, warme Lichter; nachts ein Glitzerpfad des Mondes.

## Umsetzung

| Punkt | Wo | Wie |
|---|---|---|
| Wellengeometrie | `render/water.js` | radiales Netz um die Kamera, Höhe aus dem Compute-Wellenfeld, nach Tiefe und Riff gewichtet |
| Brechende Brandung | `render/ocean.js`, `water.js` | Dünungskämme laufen radial aufs Riff, steilen auf, brechen in Schaum |
| Schaumspuren | `water.js` | Schaum hinter der Brandung, Blasentextur, treibt Richtung Strand |
| Strandbrandung | `ocean.js`, `water.js` | Wasserspiegel am Ufer hebt und senkt sich, Schaumkante |
| Kaustiken | `render/materials.js` | zwei Lagen Kaustiktextur auf dem Grund unter Wasser, nach Tiefe abgeschwächt |
| Nasser Sand | `materials.js` | dunkler und glänzend bis zur Höhe der Strandbrandung |
| Lagunengrund | `render/chunks.js` (tsplat) | dunkle Flecken (Fels, Seegras) im Flachwasser |
| Palmen | `render/templates.js` | geschwungene glatte Stämme mit Ringwülsten, volle Kronen, hängende tote Wedel |
| Stimmung | `render/renderer.js` | Farbkorrektur (Hoch, Mittel), Höhennebel, Sonnen- und Mondglitzern |
| Godrays | `render/godrays.js`, `renderer.js` | nur auf Hoch (`rays` in `QS`): Himmelsmaske (leere Tiefe, über dem Horizont, nach Sonnenwinkel gewichtet) und radiale Unschärfe zur Sonne mit 24 Proben, beides in Viertelauflösung; nach dem Tonemapping als Screen-Überblendung, über dem Himmel selbst halb so stark. Aus bei Nacht, Regen, Sturm, gedämpft bei Wolken, ausgeblendet, wenn die Sonne hinter der Kamera steht. Mittel und Niedrig bauen nichts davon. Prüfung: `tools/godrays.mjs` |
