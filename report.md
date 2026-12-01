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
| 4 ? | Zoom gesperrt (`maximum-scale=1, user-scalable=no`, RX-A11Y-02) | wie im Prototyp | Vorschlag: entfernen. `touch-action:none` verhindert Seitenzoom ohnehin, iOS ignoriert die Sperre. Nicht geändert, weil außerhalb des Umzugs |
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
