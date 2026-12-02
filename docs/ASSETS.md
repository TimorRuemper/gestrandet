# Fremde Assets (CC0): Prüfung Phase 2, Stand 1.12.2026

Diese Liste prüft, welche freien Assets die Optik in Richtung Palm Cove heben könnten, ohne den Stil zu brechen oder das Handy zu überlasten. Seit 2.12.2026 sind die drei Texturen mit „testen“ eingebaut (Abschnitt „Eingebaut“), alles andere bleibt prozedural.

## Lizenzen (auf den Originalseiten geprüft)

| Quelle | Lizenz laut Seite | Namensnennung nötig |
|---|---|---|
| Poly Haven (polyhaven.com/license) | CC0, für jeden Zweck, auch kommerziell und weiterverbreitet | nein |
| Quaternius, Ultimate Nature Pack (quaternius.com/packs/ultimatenature.html) | CC0 | nein |
| Kenney, Nature Kit (kenney.nl/assets/nature-kit) | CC0 | nein |

Wir nennen die Quellen trotzdem in den Credits, sobald etwas eingebaut ist.

## Kandidaten

| Asset | Quelle | Was es bringt | Passt zum Stil? | Kosten fürs Handy | Empfehlung |
|---|---|---|---|---|---|
| Aerial Beach 01 (Sand mit Windrippeln) | polyhaven.com/a/aerial_beach_01 | echter Sandkorn- und Rippelcharakter am Strand | ja, realistisch | 1K-JPG: Farbe, Normalen, Rauheit, je etwa 0,3 bis 1 MB | testen |
| Damp Beach Sand 02 (nasser Sand) | polyhaven.com/a/damp_beach_sand_02 | glaubwürdiger nasser Streifen an der Wasserlinie | ja | wie oben | testen |
| Palm Tree Bark (Palmrinde mit Ringen) | polyhaven.com/a/palm_tree_bark | echte Rinde mit Ringen statt gemalter Streifen | ja | eine 256er-Kachel im Blatt-Atlas, fast kostenlos | testen |
| Coast Sand Rocks 02 (Küstenfels) | polyhaven.com/a/coast_sand_rocks_02 | Felsen an Klippen und Riffkante | ja | 1K-JPG | später |
| Island Tree 02 (Modell) | polyhaven.com/a/island_tree_02 | sehr detaillierter Küstenbaum | Detailgrad weit über dem Rest | Fotoscan, müsste stark reduziert werden | nein |
| Strand-HDRIs (z. B. Witsand Rocky Beach) | polyhaven.com | fotografischer Himmel | nein: starres Licht passt nicht zum Tageslauf | groß | nein |
| Ultimate Nature Pack, 150 Modelle (FBX, OBJ, Blend) | Quaternius | Bäume, Büsche, Steine | nein: Low-Poly, flach schattiert; Palmen auf der Seite nicht genannt | klein | nein |
| Nature Kit, 330 Assets | Kenney | Natur-Bausteine | nein: Spielzeug-Low-Poly; Palmen auf der Seite nicht genannt | klein | nein |

## Eingebaut (2.12.2026)

Alle drei von Poly Haven, Lizenz CC0 (polyhaven.com/license), kostenloser Download in 1K-JPG. Keine Namensnennung nötig, wir nennen die Quelle trotzdem.

| Datei in `public/tex/` | Asset | Autor laut Poly Haven | Karte, Bearbeitung | Größe |
|---|---|---|---|---|
| `sand_diff.jpg` | Aerial Beach 01, polyhaven.com/a/aerial_beach_01 | Poly Haven | Farbe 1K, unverändert | 115 KB |
| `sand_nor.jpg` | Aerial Beach 01 | Poly Haven | Normalen (OpenGL) 1K, JPG-Qualität 82 | 246 KB |
| `nasssand_diff.jpg` | Damp Beach Sand 02, polyhaven.com/a/damp_beach_sand_02 | Poly Haven | Farbe 1K, JPG-Qualität 80 | 151 KB |
| `nasssand_nor.jpg` | Damp Beach Sand 02 | Poly Haven | Normalen (OpenGL) 1K, JPG-Qualität 80 | 79 KB |
| `palmrinde.jpg` | Palm Tree Bark, polyhaven.com/a/palm_tree_bark | Poly Haven | Farbe, obere Hälfte (1 × 1 m) auf 256 × 256 verkleinert, Helligkeit × 1,27 an die alte Kachel angeglichen | 32 KB |

Zusammen 623 KB, auf Niedrig nur die Rinde (32 KB). Einbau: `loadPhotos()` in `src/render/textures.js` (fehlt eine Datei, bleibt die gemalte Fassung), Sand und nasser Streifen im Gelände-Shader (`src/render/materials.js`), Rinde als Kachel 11 im Blatt-Atlas. Neu laden: Poly-Haven-API `api.polyhaven.com/files/<name>`, Datei von `dl.polyhaven.org`, dann wie in der Tabelle bearbeiten (ImageMagick).

## Empfehlung (Stand 1.12.2026)

Nur Texturen von Poly Haven, in 1K, und nur dort, wo die prozeduralen Texturen am schwächsten sind: Sand, nasser Sand, Palmrinde. Modelle von Quaternius und Kenney passen stilistisch nicht zu „realistisch, leicht stilisiert“; die Palmen und Bäume bleiben prozedural (Phase 2 hat sie bereits neu modelliert).

Geschätzter Umfang: 3 Texturen × 3 Karten × etwa 0,5 MB, zusammen 4 bis 5 MB im Repo und beim ersten Laden. Download und Einbau nur nach Freigabe.

## Ton (eingebaut 2.12.2026)

| Quelle | Lizenz | Dateien |
|---|---|---|
| ElevenLabs Sound Effects (Modell eleven_text_to_sound_v3), erzeugt im Flow „Gestrandet Sound“ auf Timors Bezahlkonto | Nutzungsrechte hängen am ElevenLabs-Plan (Bezahlplan); Bedingungen nicht im Einzelnen geprüft | `public/sfx/*.mp3`: surf, reef, wind, storm, rain, jungle_day, night, fire, swim, steps, work, thunder, spear, pig |

Neu erzeugen: im Flow den Knoten neu laufen lassen, MP3 unter gleichem Namen nach `public/sfx/` legen. Längen: Schleifen 20 bis 25 s (Feuer 15, Schwimmen 10, Arbeit 8, Schritte 6), Donner 7, Speer 1,5, Schwein 3 s.
