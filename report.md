# Bericht Phase 1 (1.12.2026)

## Zusammenfassung

Der Prototyp läuft als Vite-Projekt mit three.js 0.187 und `WebGPURenderer` (WebGPU, sonst automatisch WebGL 2). Alle eigenen Shader sind in TSL neu geschrieben, Wellen und Gras laufen in Compute-Shadern. Spiellogik, UI und Weltgenerierung sind unverändert übernommen; alte Spielstände laden.

## Was geprüft wurde

| Prüfung | Ergebnis |
|---|---|
| `npm test` (Weltgenerierung gegen Prototyp, rund 25.000 Objekte, Index, Ort, Drehung, Ressourcen) | 6/6 bestanden |
| `npm run build` | läuft, 944 kB JS (269 kB gzip) |
| Lint auf undefinierte Bezeichner (ESLint 9, einmalig per npx) | keine Fehler; 4 ungenutzte Variablen stammen wörtlich aus dem Prototyp |
| Spielstand aus dem Prototyp in der neuen Version laden (gleiche Adresse) | Inventar, Uhrzeit, Werte, abgeerntete Palme (Index 7136), Feuerstelle: alles da |
| Szenenvergleich Prototyp gegen neu (`tools/compare.mjs`: Meer, Wald, Abend, Nacht mit Feuer, Krater, Regen) | Wald, Abend, Nacht, Krater, Regen praktisch deckungsgleich (Pixelwerte meist ±3). Meer: Fernwasser im Mittel 7 % heller |
| WebGPU-Pfad headless (SwiftShader) und im Browser-Panel (echte GPU) | läuft, keine Fehler |
| WebGL-2-Pfad headless und im Panel (`?gl=1`) | läuft, keine Fehler |
| Bildrate Browser-Panel am Mac, Hoch, Bloom, Pixeldichte 2 | neu 31 fps (WebGPU und WebGL 2), Prototyp 21 fps. Das Panel scheint bei etwa 30 fps zu deckeln |
| HTTPS-Devserver (`npm run dev:https`) | antwortet unter https://<Mac-IP>:5174 bzw. 5173 |

Nicht geprüft: echtes iPhone (Leistung, WebGPU in Safari), Hosting (Repo noch nicht auf GitHub). Nicht mit Nutzern getestet.

## Entscheidungen

| Entscheidung | Optionen | Wahl und Grund |
|---|---|---|
| Sprache | TypeScript, JavaScript | JavaScript: Code bleibt Zeile für Zeile mit `prototype/parts` vergleichbar, TS später modulweise |
| Optik | heutiges three.js-Licht unverändert, an r128 angleichen | angleichen (Licht mal π, Himmelskurve, Effektfarben): Phase 1 ist ein Umzug, kein Redesign |
| Wellen per Compute | ganzes Wassernormal aus Compute, nur große Wellenebene | nur große Ebene; die feinen Texturebenen brechen die Spiegelung wie im Prototyp (Pixelvergleich) |
| Migrationspfad | nur gleiches Format, Export/Import | beides: localStorage ist pro Adresse, alte Stände kommen sonst nicht unter die neue Adresse |

## Befunde

| # | Befund | Vorher | Nachher |
|---|---|---|---|
| 1 ✓ | Umgebungslicht dreimal zu stark | SkyMesh liefert rohe HDR-Werte | Ausgabekurve des alten Sky.js nachgebaut |
| 2 ✓ | Wasser zu weiß | Compute-Wellen zu steil, glatt | nur große Ebene aus Compute, Ausblendung in der Ferne |
| 3 ✓ | leere catch-Blöcke in loadGame (aus dem Prototyp) | stumm | kommentiert, Fehlerfall ist darunter behandelt |
| 4 ✓ | Zoom gesperrt (`maximum-scale=1, user-scalable=no`, RX-A11Y-02) | wie im Prototyp | am 2.12.2026 entfernt, siehe Nachtrag am Ende |
| 5 ? | einzelne Farbwerte statt Tokens, 600-ms-Übergang, Breiten-Übergang, `backdrop-filter` ohne Fallback (RYUX-Scan, Warnungen) | wie im Prototyp | Vorschlag für eine spätere UI-Runde |
| 6 ? | Fernwasser 7 % heller als im Prototyp | | Phase 2 baut das Wasser neu |

## Delivery Gate

```
PRODUCT        PASS · Umzug ohne neue Regeln, Werte und Texte aus dem Prototyp · evidence Strong (Prototyp-Code, Test, Pixelvergleich) · rationale 4 lines, annotations none · modules read capabilities/build.md, knowledge/frontend.md, required not read none
UX             N/A  · Abläufe unverändert übernommen · pricing: no pricing
CONTENT        PASS · Texte unverändert; neu: Export/Import im Menü, Grafikschnittstelle im Pausenmenü, Ladehinweis · open rules on screen none
UI             N/A  · Oberfläche unverändert aus dem Prototyp, kein Redesign · point of view: task UI, signature: Feldnotizbuch (bestehend) · directions shown 0 | skipped: bestehendes Produkt, Umzug, draw seed none, surface kept · concept sections n/a · illustration style: none
DESIGN SYSTEM  N/A  · keine neuen Komponenten; neue Menüzeilen nutzen die bestehende Zeile
ACCESSIBILITY  FAIL · Zoomsperre im Viewport aus dem Prototyp übernommen (Befund 4, Vorschlag offen)
RESPONSIVE     PASS · 390x844 und 1024x768 gerendert und geprüft (Panel, headless), Layout wie im Prototyp
EDGE CASES     PASS · Import: keine Datei, kaputtes JSON, fremde Datei, andere Inselversion, Speicher gesperrt; Laden ohne Stand; WebGPU fehlt → WebGL 2; beides fehlt → Meldung · view x state: Start (WebGPU | WebGL 2 | keins), Laden (Stand | kein Stand | fremde Version), Import (ok | fehlerhaft | gesperrt)
CODE QUALITY   PASS · Build, Welt-Test (6/6), Lint auf undefinierte Bezeichner ausgeführt; UI-Logik ohne eigene Tests (Prototyp hatte keine)
VISUAL QA      NOT VERIFIED · Screenshots in Playwright (SwiftShader) und Browser-Panel bei 390x844 und 1024x768 geprüft (Start, Meer, Wald, Abend, Nacht, Fackel, Regen, Karte, Pause); `ryux scan http://localhost:5173/ --sheet` brach ab ("Unable to capture screenshot": sein Headless-Browser kann die WebGPU-Seite nicht aufnehmen). Quellcode-Scan lief: 2 fail (Zoomsperre, Befund 4), 8 warn (Altbefunde, Befund 5; leere catch-Blöcke behoben)
UNSLOP         N/A  · keine neue visuelle Gestaltung
FINAL          FAIL
```

FINAL steht auf FAIL wegen der übernommenen Zoomsperre (Befund 4). Das ist ein Altbefund aus dem Prototyp, kein Fehler des Umzugs; die Änderung ist ein Einzeiler und wartet auf deine Entscheidung.

---

# Bericht Phase 2 (1.12.2026): Optik Richtung Palm Cove

Visual Brief und Umsetzungstabelle: `docs/OPTIK.md`. Asset-Prüfung: `docs/ASSETS.md`.

| Prüfung | Ergebnis |
|---|---|
| `npm test` | 6/6 bestanden (Weltgenerierung unverändert, Spielstände gültig) |
| Build, Lint auf undefinierte Bezeichner | sauber; 4 ungenutzte Variablen stammen wörtlich aus dem Prototyp |
| WebGPU headless und im Browser-Panel, WebGL 2 headless | keine Fehler. Im versteckten Panel meldet WebGPU ungültige Texturen, weil die Leinwand dort zeitweise 0 Pixel groß ist; sichtbar tritt das nicht auf |
| GPU-Zeit pro Bild am Mac (30 Bilder ohne Bildtakt, Hoch, Pixeldichte 2) | Phase 1: 2,7 ms, Phase 2: 2,8 ms; Dreiecke 729 000 → 937 000 |
| Vergleich vorher/nachher (`shots/phase2_vorher_nachher.png`, Meer, Abend, Nacht, Regen) | Lagune türkis und klar, Riffbrandung, volle Palmen, sattere Farben |

Nicht geprüft: iPhone (Leistung und Optik), Godrays (nicht gebaut, Begründung in `docs/OPTIK.md`). Nicht mit Nutzern getestet.

| # | Befund | Vorher | Nachher |
|---|---|---|---|
| 1 ✓ | Flachwasser grau statt türkis | heller Sand ungefiltert unter klarem Wasser | Absorption im Grund (Rot zuerst), mehr Zenitblau in der Spiegelung |
| 2 ✓ | Brandungsschaum als harte graue Bahn | Schaumfarbe mit Tageslicht abgedunkelt, Kämme exakt parallel | heller Schaum, abschnittsweises Brechen, Rauschen in der Dünung, weiche Kanten mit Blasenmuster |
| 3 ✓ | Schaum füllte die halbe Lagune | Schaumzone hinter dem Riff zu breit | auf etwa 15 m hinter dem Riff begrenzt |
| 4 ✓ | Palmenstamm kreuzt oft das Bild | stärkste Neigung 0,46 | 0,40 |
| 5 ? | Echte Texturen für Sand, nassen Sand, Palmrinde | prozedural | Vorschlag: Poly Haven, CC0, 1K, etwa 4 bis 5 MB; Download nur nach Freigabe |
| 6 ? | Godrays | | später höchstens auf Hoch |

```
PRODUCT        PASS · Phase-2-Punkte aus der Roadmap umgesetzt, Godrays begründet ausgelassen · evidence Thin (eine Referenz: Palm-Cove-Vorschauvideo) · rationale 4 lines, annotations none · modules read capabilities/build.md, knowledge/frontend.md, knowledge/imagery.md, required not read none
UX             N/A  · Spielabläufe unverändert · pricing: no pricing
CONTENT        N/A  · keine neuen Texte im Spiel
UI             PASS · point of view: Saumriff-Insel bei klarem Wetter, leicht stilisiert (docs/OPTIK.md) · directions shown 0 | skipped: Richtung durch CLAUDE.md und Referenz vorgegeben, draw seed none, surface kept · made assets 0/0 (alles prozedural), content art none · illustration style: none
DESIGN SYSTEM  N/A  · keine UI-Komponenten geändert
ACCESSIBILITY  FAIL · Zoomsperre im Viewport aus Phase 1 weiter offen (Befund 4 im Phase-1-Bericht)
RESPONSIVE     PASS · 390x844 (headless) und 1024x768 / 800x600 (Panel) geprüft
EDGE CASES     PASS · Tag, Abend, Nacht, Regen, Wald, Krater, Riff von nah, Leinwandgröße 0 abgefangen · view x state: Meer (Tag | Abend | Nacht | Regen), Grafik (WebGPU | WebGL 2), Qualität (Hoch geprüft, Mittel nicht gemessen)
CODE QUALITY   PASS · Build, Welt-Test 6/6, Lint ausgeführt; Shader ohne automatische Tests, per Bildvergleich geprüft
VISUAL QA      NOT VERIFIED · Screenshots headless (SwiftShader, 390x844) und im Panel (echte GPU) geprüft; ryux scan <url> kann die WebGPU-Seite nicht aufnehmen (siehe Phase 1); kein iPhone
UNSLOP         PASS · keine Postkarten-Übersättigung (Sättigung +14 %), kein Effekt ohne Aufgabe; Godrays bewusst weggelassen
FINAL          FAIL
```

FINAL bleibt wegen der übernommenen Zoomsperre auf FAIL (Altbefund aus dem Prototyp, wartet auf deine Entscheidung).

---

# Bericht Phase 3 (1.12.2026): Spiel

Werte und Regeln: `docs/SYSTEME.md`, Abschnitt Phase 3.

| Prüfung | Ergebnis |
|---|---|
| `npm test` | 13/13 (6 Welt, 7 verderbliche Nahrung) |
| Build, Lint auf undefinierte Bezeichner | sauber (4 ungenutzte Variablen aus dem Prototyp) |
| WebGPU (Panel, echte GPU) und WebGL 2 (headless), auch im Sturm | keine Fehler |
| Floß: einsteigen, paddeln, am Ufer absteigen, Floß bleibt liegen | funktioniert (Panel, per Skript) |
| Schwimmen: ins tiefe Wasser, liegende Haltung, Anzeige „Schwimmst“ | funktioniert |
| Jagd: Speerwurf, Angriff, Erlegen, Zerlegen, Fleisch mit Verfallszeit | funktioniert (5 Würfe bis zum Erlegen im Test) |
| Rettung: Ziel wählen, Signalfeuer, Schiff, Entzünden, Rettung, Stand gelöscht | funktioniert |
| Ton: Start beim Klick, Pause, Schalter gespeichert, keine Konsolenfehler | technisch geprüft, nicht angehört |

Nicht geprüft: iPhone, wie sich Jagd und Schwimmen mit echter Steuerung anfühlen, Langzeitbalance (Hunger gegen Jagdertrag, Sturmhäufigkeit). Nicht mit Nutzern getestet.

| # | Befund | Vorher | Nachher |
|---|---|---|---|
| 1 ✓ | Jagd zu schwer (6 Fehlwürfe in Folge) | Tier floh in Wurfweite, zwei Treffer nötig | Flucht erst unter 7 m, höhere Grundchance, Treffer erlegt meist sofort |
| 2 ✓ | Sturm zu hell | Belichtung glich das Dämmerlicht aus | Belichtung entkoppelt, Sonne und Umgebungslicht gedämpft |
| 3 ✓ | Siegtext grammatisch falsch („Nach 0 Tage“) | | umformuliert |
| 4 ? | Ton mit echten Aufnahmen (ElevenLabs-Klänge) | prozedural | Vorschlag; kostet Credits, nur nach Freigabe |

```
PRODUCT        PASS · Phase-3-Punkte der Roadmap gebaut, Spielwerte als Annahmen dokumentiert (docs/SYSTEME.md) · evidence None (Spielwerte sind Designentscheidungen) · rationale 1 line, annotations none · modules read capabilities/build.md, knowledge/frontend.md, required not read none
UX             PASS · neue Abläufe (Jagd, Floß, Rettung) haben Auslöser, Fortschritt (Arbeitsbalken), Ergebnis- und Fehlermeldungen · pricing: no pricing
CONTENT        PASS · neue Texte deutsch, im Ton des Spiels; Grammatikfehler im Siegtext behoben · open rules on screen none
UI             PASS · Zielauswahl und Ton-Schalter nutzen die bestehenden Knöpfe (.spd, .btn) · point of view: bestehend, surface kept
DESIGN SYSTEM  PASS · keine neuen Komponenten
ACCESSIBILITY  FAIL · Zoomsperre im Viewport weiter offen (Altbefund); neue Auswahl als radiogroup mit aria-checked, Ton-Schalter mit aria-pressed
RESPONSIVE     PASS · Startbildschirm mit Zielauswahl bei 390x844 (headless) und 800x600 (Panel) geprüft
EDGE CASES     PASS · alte Spielstände ohne Haltbarkeit, Schwimmen mit zu viel Gepäck, Riffgrenze, kein Ufer beim Absteigen, Floß beim Laden, Signalfeuer brennt aus, Schiff ohne Signal, WebAudio fehlt
CODE QUALITY   PASS · Build, 13 Tests, Lint; Spiellogik in Phase 3 nur teilweise unit-getestet (Haltbarkeit), Rest per Skript im Browser
VISUAL QA      NOT VERIFIED · Panel-Screenshots (Sturm, Signalfeuer, Wildschwein, Schwimmen, Startbildschirm); kein iPhone
UNSLOP         PASS · keine neuen Effekte ohne Spielfunktion
FINAL          FAIL
```

---

# Nachtrag (2.12.2026): Zoomsperre entfernt

Befund 4 aus Phase 1 ist erledigt. Im Viewport-Meta von `index.html` stehen `maximum-scale=1` und `user-scalable=no` nicht mehr. `touch-action:none` auf `html, body` verhindert den Seitenzoom im Spiel weiterhin; Bedienhilfen wie die iOS-Zoomfunktion werden nicht mehr gesperrt.

| Prüfung | Ergebnis |
|---|---|
| `npm test` | 13/13 bestanden |
| `npm run build` | läuft |
| Screenshot 390x844 vorher/nachher (`tools/shot.mjs`, WebGPU, SwiftShader) | Oberfläche pixelgleich |
| Touch per CDP bei 390x844, Mobilmodus | Joystick bewegt die Figur, Zwei-Finger-Spreizen auf der Leinwand lässt `visualViewport.scale` bei 1 |

Nicht geprüft: echtes iPhone (Safari behandelt Pinch anders als Chromium).

```
ACCESSIBILITY  PASS · Zoomsperre entfernt (Befund 4, RX-A11Y-02); Seitenzoom im Spiel weiter durch touch-action:none verhindert
CODE QUALITY   PASS · Test 13/13, Build
RESPONSIVE     PASS · 390x844 vorher/nachher gleich
VISUAL QA      NOT VERIFIED · nur headless (SwiftShader), kein iPhone
```
