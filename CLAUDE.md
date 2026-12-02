# Gestrandet (Arbeitstitel „Stranded“)

Realistisches 3D-Survival-Spiel im Browser. Eine kleine Vulkaninsel im Pazifik, ein Messer, sonst nichts. Ziel: so lange wie möglich überleben. Hardcore-Survival im Stil von Green Hell, The Long Dark, The Forest, aber kleiner, detaillierter und mit kleinteiligem Basteln.

Das Spiel ist ein Vite-Projekt mit three.js 0.187, `WebGPURenderer` (automatischer WebGL-2-Fallback) und TSL-Shadern (Phase 1 der Roadmap, Stand 1.12.2026). Aufbau und Regeln: `docs/ARCHITEKTUR.md`. Öffentlich unter https://timorruemper.github.io/gestrandet/ (Repo https://github.com/TimorRuemper/gestrandet, jeder Push auf `main` veröffentlicht neu). Der alte Einzeldatei-Prototyp (three.js r128) liegt als Referenz in `prototype/`; `npm test` prüft, dass die Weltgenerierung identisch bleibt.

## Arbeitsweise mit dem Owner (Timor)

- Sprache: Deutsch. UI-Texte komplett deutsch.
- Antworten kurz und direkt, ohne Lob und Meta-Kommentare, keine Gedankenstriche, kurze Absätze.
- Struktur bei Entscheidungen: Zusammenfassung, Optionen mit Abwägungen, nächste Schritte.
- Annahmen minimal halten und in einem Satz nennen.
- Timor testet vor allem am iPhone (Hochformat) und am Mac. Mobile-Leistung ist Pflicht, nicht Kür.
- Er gibt Feedback per Screenshot. Visuelle Änderungen immer selbst per Screenshot prüfen (Playwright, siehe `tools/`).

## Getroffene Entscheidungen (nicht ohne Rückfrage ändern)

- **Kein Unreal, Browser-Spiel mit three.js.** Grund: Claude kann alles selbst bauen und testen.
- **Grafikstil:** „so realistisch wie mit three.js möglich, leicht stilisiert“. Referenzen: Elysium (https://elysium.thebenezer.com/, Forum: https://discourse.threejs.org/t/elysium-the-most-beautiful-stylized-world-on-the-web/55541) und Palm Cove von 3ditions (https://3ditions.com/notify/palm-cove/): türkises Flachwasser, brechende Brandung, schräge Palmen, Strohhütte auf Steg, Tageslauf bis Mondlicht.
- **Keine Ausblendung von Objekten um die Figur.** Ein früherer „Cutaway“-Shader wurde ausdrücklich abgelehnt. Stattdessen: tiefe Third-Person-Kamera, Kamera rückt bei dichten Baumkronen näher (Kugel-Kollision gegen Kronen), Figur-Silhouette scheint durch Verdeckungen.
- **Echtzeit als Standard-Zeitfluss** (1 Spieltag = 24 h). Wählbar: Echtzeit, 2x, 3x, 4x (geändert auf Timors Wunsch, 1.12.2026: vorher 6x, 12x, 30x). Die Figur läuft proportional zum Zeitfluss schneller. Arbeiten und Schlaf werden immer vorgespult (12 bzw. 120 Spielminuten pro Sekunde).
- **Touch-Steuerung** (1.12.2026): Bewegungs-Joystick links unten, Tippen zum Hinlaufen mit kurz aufleuchtendem Zielpunkt, gewählte Objekte werden heller, Aktionen erscheinen als Kreise um das Objekt (über sechs Aktionen weiter als Blatt).
- **Pause** jederzeit, automatisch beim Tab-Wechsel.
- **Bauen wie Sons of the Forest** (2.12.2026): drei Stufen, Äste (Notdach, Feuerstelle, Hocker), Stangen (Unterstand, Stuhl, Pfahlhütte), Baumstämme (Blockhütte, Bank; Fällen nur mit Steinbeil). Platzieren stellt einen durchscheinenden Bauplan hin, Material wird schrittweise eingelegt, auch von Haufen in 6 m Umkreis. Stabilität bestimmt den Sturmschaden, Dichtheit den Regenschutz, Wedeldächer trocknen aus. Seit 2.12.2026 abgemildert: Sturm nutzt Bauten ab (Zustand, Ausbessern), höchstens eine Böe je Sturm reißt einen Abschnitt ab. Binden geht mit Liane, Schnur oder Pflanzenfasern (weniger stabil). Den Biegsamen Ast gibt es nicht mehr. Kein Werkzeugverschleiß (vorerst).
- **Ablegen statt Wegwerfen** (2.12.2026): Gegenstände landen als Haufen am Boden und lassen sich wieder aufheben.
- **Inselmaßstab real:** ca. 1,2 km breit, Gehen 1,5 m/s, Rennen 3,6 m/s, Dickicht bremst auf 35 %.
- **Vorbild Tikopia (Salomonen):** erloschener Vulkan mit brackigem Kratersee, Saumriff, Klippen. Maßstäblich verkleinert (Original 4,6 km², ca. 380 m hoch).
- **Grafikstufen** Hoch, Mittel, Niedrig (Handy startet auf Mittel). Wechsel speichert und lädt neu.
- **Speichern** im localStorage (Schlüssel `gestrandet_save_v2`), Autosave jeden Morgen 6:00. Permadeath: Tod löscht den Stand, Bestwert bleibt.

## Spielwelt (aktueller Stand im Prototyp)

- Höhenfunktion `H(x,z)` (deterministisch, Value-Noise mit festem Seed): Küstenradius ca. 560 m mit Variation, Klippen im Norden, Vulkan bei (-70, -90) mit Kraterrand ca. 150–180 m, Kratersee auf 5 m (brackig, nicht trinkbar), Einbruch im Westen (einziger Weg zum See). Saumriff mit Lagune und Brandung. Ein Bach von einer Quelle an der Vulkanflanke zur Südostküste (Polylinie `STREAM`, eingegraben in `H`).
- Rund 25.000 Objekte, nach Zonen verteilt (Seed `20261201`, Reihenfolge der `scatter`-Aufrufe ist Teil des Seeds, daher Indizes stabil halten, Spielstände referenzieren Objekte per Index):
  - Küste: Kokospalmen (zum Meer geneigt), Kokosnüsse am Boden, Strandgebüsch, Schraubenbaum (Pandanus), Strandeibisch (Bast), Treibholz, Krabben, Gezeitentümpel.
  - Regenwald: Bäume, Urwaldriesen mit Brettwurzeln, Lianen, Jungbäume (Stangen), umgestürzte Stämme, Dickicht (bremst, freischlagbar), Farne, Faserpflanzen, Rattenspuren.
  - Bach: Bambus, wilde Bananen, Lehmufer, Quelle (sicheres Wasser).
  - Vulkan: Basaltsäulen (Steinklingen), Obsidian, Felsen. Klippen: Vogelnester (Eier).
- Weltgenerierung, Chunks (64 m, LOD 0/1/2 nach Entfernung), Fernsicht-Gelände mit Discard im Nahbereich.

## Spielsysteme

- **Werte:** Nahrung, Wasser, Energie, Gesundheit (0–100), Körpertemperatur, Nässe. Verbrauch pro Spielstunde: Nahrung 1,25, Wasser 2,4 (mehr bei Hitze, Rennen, Krankheit), Energie 4,2. Faktoren: Arbeit 1,6, Gehen 1,3, Rennen 2,6, Schlaf 0,6.
- **Temperatur:** Lufttemperatur 24–31 °C im Tagesgang, minus Regen, minus Höhe (6,5 °C/km). Nässe kühlt, Feuer (+11), Windschutz (+3), Unterstand/Hütte wärmen. Unterkühlung unter 35,5 °C, Hitze/Fieber über 38,6 °C.
- **Krankheiten:** Magen-Darm-Infekt (rohes Fleisch, Rohwasser), Wunden aus Arbeitsunfällen, die sich ohne Auswaschen entzünden und Fieber auslösen.
- **Tragegewicht:** 15 kg, mit Tragekorb 25 kg. Überladen bremst. Ein Baumstamm wiegt 10 kg, also eher ablegen und neben dem Bauplan stapeln.
- **Bauen:** Stufen, Werte, Sturm- und Regenregeln in `docs/SYSTEME.md`. Sitzmöbel erlauben Ausruhen ohne Schlaf. Ziel-Leiste für die ersten drei Tage.
- **Gegenstände, Rezepte, Bauten:** siehe `docs/SYSTEME.md`.
- **Karte:** Fog of War, aufgedeckt im Umkreis 40 m, von hohen Punkten bis über 200 m.
- **Wetter:** Regen stündlich gewürfelt, löscht Feuer schneller, füllt Regenfänger.

## Rendering

Stand Phase 1 (three.js 0.187, WebGPU/WebGL 2, TSL). Inhaltlich wie im Prototyp, Unterschiede siehe Ende der Liste.


- ACES-Tonemapping, sRGB-Ausgabe, alle Farben werden nach linear konvertiert (`CL()`).
- Preetham-Himmel (`examples/js/objects/Sky.js`), Umgebungslicht per PMREM aus dem Himmel, Wolkenebene, Sterne, Mondlicht.
- Wasser: eigener ShaderMaterial mit Tiefentextur aus `H`, Fresnel, Glanzlicht, Uferschaum, Riffbrandung.
- Gelände: MeshStandardMaterial mit Splatting (Sand, Gras, Fels, Laubstreu) über eigenes Vertex-Attribut, prozedurale Detailtexturen.
- Vegetation: ein Material pro Chunk, prozeduraler Blatt-Atlas (Canvas), Alpha-Test, Wind im Vertex-Shader, Kugelnormalen für Kronen, Schatten mit Alpha-Depth-Material.
- Bäume seit 2.12.2026 aus einem Baumgenerator nach EZ-Tree (`render/treegen.js`, Artikel „Fractals to Forests“, Codrops): rekursive, knorrige Äste mit Rinde, Blattzweige als gekreuzte Flächen. Atlas 1024 × 2048, neue Kacheln 16/17 (Blattzweige), 18/19 (Rinde). Regenwaldbaum etwa 1300 Dreiecke nah, 230 in LOD 1; Urwaldriese 1700. Blätter in den Büscheln (Gebüsch, Strandeibisch) jetzt schattiert.
- Fotos (2.12.2026, CC0 Poly Haven, `docs/ASSETS.md`): Sand mit Windrippeln und nasser Streifen an der Wasserlinie als Detail- und Normalenkarten im Gelände-Shader (nicht auf Niedrig), Palmrinde mit Ringen als Atlas-Kachel 11. Sand-Fotos laufen ohne sRGB-Umrechnung als Faktor wie die alte Detailtextur.
- Gras: InstancedBufferGeometry, bis 150.000 Halme in einem Fenster um die Figur, Höhe und Dichte aus einer Höhentextur, Wind, Halme biegen sich von der Figur weg.
- Bloom nur auf Hoch (EffectComposer, UnrealBloomPass).
- Godrays nur auf Hoch (2.12.2026, `render/godrays.js`): Himmelsmaske und radiale Unschärfe zur Sonne in Viertelauflösung, nach dem Tonemapping per Screen-Überblendung aufgelegt. Mittel und Niedrig bauen nichts davon.
- Feuer und Fackel als additive Sprites mit Rauch.
- Neu in Phase 2: Meer als radiales Netz um die Kamera mit Wellenhöhe aus dem Compute-Feld, Dünung, die aufs Riff läuft und bricht, Schaum dahinter, Strandbrandung mit Schaumkante (`render/ocean.js`, `render/water.js`); Absorption, Kaustiken, nasser glänzender Sand und Riffflecken auf dem Grund (`render/materials.js`, `tsplat`); neue Palmen (`render/templates.js`); Farbkorrektur auf Hoch und Mittel, Höhennebel (`scene.fogNode`), Sonnen- und Mondglitzern.
- Neu in Phase 1: Wellenfeld per Compute-Shader (Wasser liest es), Gras per Compute-Shader (Position, Höhe, Dichte, Wind, Niedertreten mit langsamem Aufrichten), Sterne als instanzierte Sprites (WebGPU kennt nur 1-px-Punkte), Bloom über `RenderPipeline`, Shader werden beim Laden vorübersetzt.
- Angleichung an r128: Lichtintensitäten mal π (altes Lichtmodell), Himmel mit der alten Ausgabekurve `pow(1/2,4)`, Effektfarben über `RAW()`. Details in `docs/ARCHITEKTUR.md`.

## Bekannte Schwächen

- Leistung auf echten Handys ungeprüft. Am Mac (Browser-Panel, Hoch, Bloom, doppelte Pixeldichte): WebGPU 31 statt 21 Bilder pro Sekunde wie der Prototyp.
- Plain JavaScript, noch kein TypeScript.
- Palmen und Bäume prozedural (Palmen seit Phase 2 mit geschwungenen Stämmen, Bäume seit 2.12.2026 aus dem Baumgenerator). Texturen gezeichnet, außer Sand, nassem Sand und Palmrinde (Fotos seit 2.12.2026).
- Wasser ohne Lichtbrechung (kein Blick durch verzerrtes Wasser), Riffbrandung als Schaum und Dünung, nicht als überschlagende Welle.
- Ton seit 2.12.2026 aus 14 ElevenLabs-Aufnahmen (`public/sfx/`, Bezahlplan), Schleifen statt Variation: lange Sitzungen können sich wiederholen. Fels- und Wasserschritte, Rascheln und Paddel noch prozedural.
- Kamera-Kollision nur gegen Baumkronen als Kugeln.

## Roadmap

### Phase 1: Projekt aufsetzen und auf WebGPU portieren (umgesetzt 1.12.2026, iPhone-Test offen)
1. Vite-Projekt, aktuelles three.js über npm, `WebGPURenderer` mit automatischem WebGL-2-Fallback.
2. Code in Module aufteilen (Vorschlag in `docs/ARCHITEKTUR.md`). Spiellogik möglichst unverändert übernehmen.
3. Alle eigenen Shader auf TSL umschreiben: Wasser, Gelände-Splatting, Vegetation (Wind), Gras, Ferngelände.
4. Gras und Wellen per Compute-Shader.
5. Git einrichten, Hosting (GitHub Pages, Netlify oder Vercel), Test am iPhone im WLAN.
6. Spielstände kompatibel halten oder Migrationspfad anbieten.

### Phase 2: Optik Richtung Palm Cove (umgesetzt 1.12.2026, CC0-Texturen 2.12.2026, Godrays offen; Brief: `docs/OPTIK.md`, Assets: `docs/ASSETS.md`)
1. Wasser: Wellengeometrie, brechende Brandung am Riff, Schaumspuren, Kaustiken auf dem Grund, nasser glänzender Sand an der Wasserlinie.
2. Palmen: geschwungene Stämme mit Ringwülsten, volle Kronen, abgestorbene Wedel.
3. Stimmung: Farbkorrektur, Höhennebel, Sonnenglitzern, eventuell Godrays.
4. Echte CC0-Assets prüfen (Poly Haven, Quaternius, Kenney), mit Lizenzangabe. Eingebaut 2.12.2026: Sand, nasser Sand und Palmrinde von Poly Haven (`public/tex/`, 623 KB).
### Phase 2: Optik Richtung Palm Cove (umgesetzt 1.12.2026, Godrays 2.12.2026 auf Hoch, Asset-Einbau offen; Brief: `docs/OPTIK.md`, Assets: `docs/ASSETS.md`)
1. Wasser: Wellengeometrie, brechende Brandung am Riff, Schaumspuren, Kaustiken auf dem Grund, nasser glänzender Sand an der Wasserlinie.
2. Palmen: geschwungene Stämme mit Ringwülsten, volle Kronen, abgestorbene Wedel.
3. Stimmung: Farbkorrektur, Höhennebel, Sonnenglitzern, Godrays (nur Hoch).
4. Echte CC0-Assets prüfen (Poly Haven, Quaternius, Kenney), mit Lizenzangabe.

### Phase 3: Spiel (umgesetzt 1.12.2026, Werte in `docs/SYSTEME.md`; Ton am 2.12.2026 aus ElevenLabs-Aufnahmen, prozedural als Rückfall)
Tiere und Jagd, verderbliche Nahrung, Stürme, Schwimmen und Floß, Sound (ElevenLabs, Flow „Gestrandet Sound“), Rettungs-Modus mit Signalfeuer.

## Testen

- `npm test`: Weltgenerierung identisch mit dem Prototyp (Node, ohne Browser).
- `npm run dev`, dann `node tools/shot.mjs <url> [js] [breite höhe] [--gl]`: lädt das Spiel in Chromium (Playwright, SwiftShader), startet ein neues Spiel, führt optional JavaScript aus, Screenshots in `shots/`. Ohne `--gl` WebGPU, mit `--gl` WebGL 2.
- `node tools/compare.mjs [szenen]`: dieselben Szenen (meer, wald, abend, nacht, krater, regen) im Prototyp und neu, `shots/cmp_*`.
- `node tools/vorher_nachher.mjs <url> <tag> [szenen] --gl`: Szenen (strand, nass, palmnah …) bei 390 × 844 für den Vergleich zweier Fassungen auf zwei Ports. SwiftShader-WebGPU lädt und übersetzt die Shader, verliert beim Rendern aber das Gerät (auch vor dem 2.12.2026), daher Bilder mit `--gl`.
- `node tools/sound.mjs [--only=strand,nacht] [--dir=dist --name=alt]`: nimmt den Ton in sieben Szenen auf (`shots/snd_*.wav`), misst Pegel, Energie je Band und schmale Spitzen (Pfeifen). Läuft mit jeder Fassung.
- Für Bildrate und Optik mit echter GPU das Browser-Panel nutzen; SwiftShader ist nur für Korrektheit.
- `window.__g` gibt Debug-Zugriff (Spielzustand `S`, Sitzung `G`, Objekte, Kamera, Teleport per `player.position`, `snap()`, `rebuildAll()`, `setView(yaw,pitch,zoom)`, `pick()`, `backend`).
- `tools/headless_test.py` ist das alte Werkzeug für den Prototyp.
