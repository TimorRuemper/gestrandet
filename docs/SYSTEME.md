# Spielsysteme im Detail

Maßgeblich ist der Code in `prototype/index.html`. Diese Übersicht dient zur Orientierung beim Portieren.

## Ressourcen auf der Insel (Objekttyp: Aktion → Ertrag)

| Objekt | Aktionen |
|---|---|
| Kokospalme | Hochklettern, Kokosnuss holen (25 min, Sturzrisiko 3 %) · Palmwedel abschneiden (bis 3 Wedel je 15 min) |
| Kokosnuss am Boden | Aufheben (1 min) |
| Schraubenbaum | Blätter schneiden (20 min, 3 Pandanusblätter) · Frucht ernten |
| Strandeibisch | Rinde abziehen (30 min, 2 Rindenbast) · Äste schneiden (15 min, 2 Äste) |
| Regenwaldbaum | Äste abbrechen (bis 3 Äste je 20 min, Steinbeil ×0,6) · Baum fällen (120 min, nur mit Steinbeil, 2 Baumstämme und 4 Äste; Stumpf treibt in etwa 30 Tagen wieder aus) |
| Urwaldriese | Tote Äste sammeln (bis 2 je 25 min), nicht fällbar |
| Jungbaum | Kappen (40 min, Steinbeil 10 min) → Stange + 2 Äste |
| Strandgebüsch | Zweige schneiden (15 min, 3 Äste) |
| Dickicht | Durchschlagen (8 min, Steinbeil 5 min), Kontextknopf beim Laufen |
| Farn | Farnwedel (bis 3 je 10 min) |
| Faserpflanze | Fasern lösen (30 min, 3 Fasern) |
| Bambushain | Bambusrohr schneiden (35 min, Steinbeil 10 min), 7 Rohre |
| Wilde Banane | Staude ernten (5 Bananen) · Blätter |
| Lianen | Liane abschneiden (bis 3 je 15 min) |
| Umgestürzter Stamm, Treibholz | Holz abbrechen (3 Äste) · Treibholz aufsammeln (2 Äste) |
| Felsen | Steine sammeln |
| Basaltsäulen | Klinge abschlagen (45 min, 60 % Erfolg, Verletzungsrisiko) |
| Obsidianader | Obsidian herausbrechen (Verletzungsrisiko 12 %) |
| Gezeitentümpel | Muscheln lösen · Speerfischen |
| Vogelnest (Klippen) | Eier holen |
| Lehmufer (Bach) | Lehm graben |
| Quelle | Trinken (sicher) · Gefäße mit sauberem Wasser füllen |
| Bach | Trinken (8 % Infektionsrisiko) · Rohwasser füllen · Speerfischen |
| Kratersee | Brackwasser, nicht trinkbar |
| Lagune | Speerfischen |
| Krabbe | Fangen (50 %) |

„bis 3“: eine Aktion nimmt ein Bündel, die Zeit gilt je Stück (Sammeln in Bündeln, 2.12.2026).

Nachwachsen: täglich um 0:00, je Ressource eigene Rate. Nur von Spielerhand veränderte Objekte werden gespeichert (`modSet`).

## Gegenstände

Baumaterial: Ast (0,4 kg), Stange (3 kg), Baumstamm (10 kg), Bambusrohr, Pflanzenfasern, Kokosfasern, Rindenbast, Liane, Schnur, Seil, Pflock, Zunder, Palmwedel, Pandanusblatt, Bananenblatt, Farnwedel, Stein, Steinklinge, Obsidian, Lehm, Ungebrannter Tontopf, Geflochtene Matte.

Werkzeuge: Messer (Start), Feuerbohrer, Holzspeer, Obsidianspeer (+15 % Treffer), Steinbeil, Fackel (90 min Licht), Tragekorb (+10 kg).

Gefäße (je leer, Rohwasser, sauber): Kokosschale (25), Bambusgefäß (35), Tontopf (50). Rohwasser am Feuer abkochen.

Nahrung: Kokosnuss (öffnen: +18 Wasser, +10 Nahrung, Schale, 3 Kokosfasern), Banane, Pandanusfrucht, Vogelei, Muschel, Krabbe, Ratte, Fisch (roh riskant, gegart sicher), Trockenfisch und Trockenfleisch (Räuchergestell).

## Rezepte (Werken, Messer immer vorhanden)

Stange aus Ästen (4 Äste, 1 Bindung, 30 min) oder aus Bambus (2 Rohre, 1 Bindung, 20 min) · Schnur aus Fasern (3, 40 min), aus Bast (2, 25 min), aus Kokosfasern (3, 45 min) · Seil (3 Schnur, 30 min, nur noch für den Dachstuhl der Blockhütte) · Pflock · Zunder (Kokos- oder Pflanzenfasern) · Feuerbohrer (2 Äste, Schnur) · Fackel (Ast, 2 Kokosfasern) · Holzspeer (Stange) · Obsidianspeer (Stange, Obsidian, Schnur) · Steinbeil (Ast, Steinklinge, 2 Schnur, 70 min) · Bambusgefäß · Tontopf formen (3 Lehm, danach brennen) · Tragekorb (4 Palmwedel) · Matte (6 Pandanusblätter).

Jedes Rezept lässt sich bis zu fünfmal hintereinander ausführen (Knopf „×n“), soweit das Material reicht.

**Bindung** (seit 2.12.2026): Wo Bauten oder Stangen „Bindung“ verlangen, zählt eine Liane, eine Schnur oder zwei Pflanzenfasern. Verbraucht wird in dieser Reihenfolge, aus der Tasche und von Haufen am Bauplan. Lianen halten am besten. Ein Bau, dessen Bindungen alle aus Schnur sind, verliert 10 Punkte Stabilität, aus Fasern 20; gemischt anteilig, gemittelt über die gebundenen Abschnitte (`BIND` in `game/items.js`). Beim Abbauen sind die Bindungen fertiger Abschnitte verloren.

## Bauten (`game/structures.js` SD, seit 2.12.2026 nach Sons of the Forest)

Bauen heißt: Platz abstecken, dann steht ein blauer, durchscheinender Bauplan. Material einlegen geht jederzeit, auch teilweise; die Zeit zählt anteilig. Fertige Teile werden fest, der Rest bleibt Bauplan. Material in 6 m Umkreis am Boden zählt mit. Ein Bau ist ab dem Abschnitt `use` nutzbar, spätere Abschnitte sind Ausbau. Abbauen gibt die Hälfte des Verbauten und alles Eingelegte als Haufen zurück.

**Stufe 1, aus Ästen** (schnell, wackelig)

| Bau | Abschnitte | Stabilität / Dichtheit |
|---|---|---|
| Notdach | Äste anlehnen (3 Äste, 10 min), mit Palmwedeln decken (6, 20 min). Ausbau: Farnlager (6 Farnwedel), zweite Wedellage (4 Palmwedel, Dichtheit +20) | 25 / 50 |
| Feuerstelle | Äste aufschichten (3 Äste, 10 min). Ausbau: Steinkreis (6 Steine), brennt dann doppelt so lang und hält Regen besser aus | |
| Hocker | 6 Äste, 2 Bindungen, 25 min. Ausruhen +6 Energie pro Stunde | 40 |
| Schlingenfalle | Schnur, 2 Pflöcke, 1 Ast. 4,5 %/h nahe Rattenspuren, sonst 1,2 %/h | |

**Stufe 2, aus Stangen**

| Bau | Abschnitte | Stabilität / Dichtheit |
|---|---|---|
| Unterstand | Rahmen (2 Stangen, 3 Bindungen), Dachlatten (6 Äste), decken (8 Palmwedel). Ausbau: Farnlager, zweite Wedellage (+15 Dichtheit), Abspannen (2 Bindungen, 2 Pflöcke, +20 Stabilität) | 55 / 75 |
| Stuhl | 2 Stangen, 6 Äste, 2 Bindungen, 45 min. Ausruhen +8 Energie pro Stunde | 60 |
| Vorratsablage, Regenfänger, Räuchergestell | wie bisher, statt Lianen jetzt Bindungen | 50, 40, 50 |
| Windschutz | Pfähle, Zweige. +3 °C am Feuer | 45 |
| Liegestatt | Rahmen, Farnpolster. Besserer Schlaf | 70 |
| Pfahlhütte | Pfosten, Bodenrahmen, Bambusboden, Wände flechten, Dachstuhl (Bindung statt Seil), Pandanusdach, Schlafmatte | 85 / 95 |

**Stufe 3, aus Baumstämmen** (Steinbeil nötig)

| Bau | Abschnitte | Stabilität / Dichtheit |
|---|---|---|
| Blockhütte | Schwellen (4 Stämme, 90 min), Wände (8 Stämme, 4 h), Dachstuhl (4 Stangen, 2 Seile), mit Palmwedeln decken (12). Ausbau: Schlafmatte. Warm +5 °C | 100 / 100 |
| Bank | 1 Baumstamm, 40 min. Ausruhen +8 Energie pro Stunde | 100 |

**Wasser:** Fischreuse (nur im flachen Wasser, 5 %/h, bis 3 Fische), Floß, Signalfeuer (Stabilität 60).

### Stabilität, Dichtheit, Strohdach

- **Sturm** (abgemildert 2.12.2026, vorher riss ein Treffer bis zu drei Abschnitte ab): Jeder Bau hat einen Zustand (100 = heil). Jede Sturmstunde sinkt er um (100 − Stabilität) × 0,1 × Zufall 0,6 bis 1,4. Bei 0 verliert der Bau seinen obersten Abschnitt und steht wieder bei 50. Dazu reißt höchstens eine Böe je Sturm (5 % pro Sturmstunde) einem Bau einen Abschnitt ab, wacklige trifft es eher. Die Hälfte des Materials dieses Abschnitts (auch Farnwedel, Steine, Matte) liegt als Trümmer daneben, Bindungen sind hin. Blockhütte und Bank halten.
- **Zustand:** Löcher kosten Dichtheit, (100 − Zustand) × 0,3 Punkte. Unter 85 bietet der Bau „Ausbessern“ an (20 min, Wedeldächer 2 Wedel, sonst 2 Äste und 1 Bindung), danach wieder 100.
- **Was ein Sturm von etwa sechs Stunden anrichtet:** Notdach (25) verliert rund 45 Zustand, übersteht also den ersten Sturm und verliert ohne Ausbessern im zweiten einen Abschnitt (meist die zweite Wedellage). Unterstand (55) rund 27, abgespannt (75) rund 15. Vorratsablage (50) rund 30, mit Faserbindung (30) rund 42. Pfahlhütte (85) rund 9. Dazu in etwa jedem vierten Sturm eine Böe, die irgendwo einen Abschnitt kostet.
- **Regen:** Unter Dach wird man um (1 − Dichtheit / 100) nass. Notdach also halb so schnell wie draußen.
- **Strohdach trocknet aus:** Dächer mit Wedeln verlieren 1,5 Punkte Dichtheit pro Tag (Blockhütte, Pfahlhütte halb so schnell), höchstens 30. Ab 5 Punkten bietet der Bau „Dach neu decken“ an.

### Am Boden ablegen (`game/drops.js`)

„Ablegen“ in der Tasche legt Gegenstände vor die Figur, statt sie zu löschen. Gleiches in 1,2 m wandert auf denselben Haufen, anderes daneben. Stämme liegen gestapelt, Stangen nebeneinander, Äste als Bündel. Haufen werden mit dem Stand gespeichert (`S.drops`), Nahrung darin verdirbt weiter. Im Wasser kann man nichts ablegen.

### Ausruhen und Ziele

Ausruhen ohne Schlaf, je 30 oder 60 min, vorgespult (seit 3.12.2026 sitzt bzw. liegt die Figur dabei richtig, `game/pose.js`):

| Wo | Energie pro Stunde |
|---|---|
| Auf dem Boden sitzen (Schlafen-Knopf) | +4 |
| Hocker | +6 |
| Stuhl, Bank | +8 |
| Hinlegen auf einem Lager (Notdach, Unterstand, Liegestatt, Hütten) | +9 |
| Zum Vergleich Schlaf: Boden, unter Dach, Lager | +8, +11, +14 |

Beim Schlafen legt sich die Figur aufs Lager, sonst auf den Boden. Liegestatt, Hocker, Stuhl und Bank dürfen in Notdach, Unterstand und Blockhütte stehen; eine Liegestatt rastet dort auf dem Lagerplatz ein.

Ziel-Leiste (`ui/goal.js`) bis Tag 3: Trinken, Notdach bauen, Feuer machen, Unterstand bauen. Zeigt fehlendes Material, Antippen gibt einen Hinweis.

## Schlaf

Erholung pro Stunde: Boden 8, unter Dach 11, auf Lager 14. Aufwachen bei Unterkühlung, kritischer Gesundheit oder Verdursten.

## Phase 3 (Stand 1.12.2026)

Alle Werte sind Spielannahmen und lassen sich zentral ändern (Fundort jeweils in Klammern).

### Verderbliche Nahrung (`game/items.js` LIFE, `game/fresh.js`)

| Gegenstand | Haltbarkeit |
|---|---|
| Fisch, Krabbe, Ratte, Wildschwein, Huhn, roh | 10 bis 12 Std. |
| Muschel, roh | 8 Std. |
| dasselbe gegart | 24 bis 30 Std. |
| Vogelei roh / gekocht | 4 Tage / 36 Std. |
| Banane / Pandanusfrucht | 4 / 5 Tage |
| Trockenfisch, Trockenfleisch (Räuchergestell) | 10 Tage |

Gegessen und verarbeitet wird immer das älteste Stück. Verfall wird stündlich geprüft, auch in der Vorratsablage. Kokosnüsse, Wasser und Werkstoffe verderben nicht.

### Stürme (`game/simulate.js` stormHour)

Etwa alle sieben Tage (0,6 % pro Stunde, nie am ersten Tag). Zwei bis drei Stunden Vorwarnung, dann vier bis acht Stunden Sturm: Starkregen (Nässe dreimal so schnell), Lufttemperatur minus 5,5 °C, Energieverbrauch draußen mal 1,3, Feuer im Freien brennen sechsmal so schnell herunter, Bauten nutzen sich je nach Stabilität ab, gelegentlich reißt eine Böe ein Teil ab (siehe Bauten), Regenfänger sammeln schneller, unter Palmen 4 % pro Stunde Verletzung durch fallende Nüsse. Schwimmen im Sturm schadet.

### Tiere und Jagd (`game/fauna.js` SPEC)

| Tier | Anzahl | Lebensraum | Ertrag | Zerlegen |
|---|---|---|---|---|
| Wildschwein | 14 | Regenwald | 4 Wildschweinfleisch | 60 min |
| Wildhuhn | 18 | Waldrand | 1 Huhn | 20 min |

Tiere fliehen, wenn die Figur näher als 7 m (Schwein) bzw. 6 m (Huhn) kommt, beim Rennen schon ab 15 bzw. 12 m. Speerwurf aus bis etwa 10 m: Grundchance 48 % (Holzspeer) bzw. 62 % (Obsidianspeer), sinkt mit Abstand, bei fliehenden Tieren mal 0,6, bei Hühnern mal 0,75. Ein Treffer erlegt meist sofort, sonst ist das Tier verwundet; ein verwundetes Schwein greift mit 35 % an (Verletzung, minus 10 Gesundheit). Erlegte Tiere kommen nach zwei Tagen an anderer Stelle wieder. Tiere werden nicht gespeichert.

### Schwimmen und Floß (`game/swim.js`)

Schwimmen in Wasser über 1,1 m Tiefe: 0,8 m/s, Verbrauch mal 2,4, Körper kühlt (minus 2,5 °C), Fackel erlischt. Hineinschwimmen nur mit höchstens 8 kg Gepäck und genug Energie. Hinter das Riff geht es nicht (Strömung). Bei leerer Energie oder im Sturm: Schaden, Todesursache „Ertrunken“.

Floß: Bau im Flachwasser (30 cm bis 2,5 m), 10 Bambusrohre, 8 Bindungen, 1 Stange. Paddeln 1,9 m/s (Rennen 2,6), nur auf dem Wasser und nicht über das Riff. Absteigen am Ufer über den Knopf „Vom Floß absteigen“, das Floß bleibt dort liegen. Speerfischen vom Floß: 35 % statt 25 %.

### Rettungs-Modus (`game/rescue.js`)

Spielziel auf dem Startbildschirm: „Überleben“ (wie bisher) oder „Gerettet werden“. Nur im Rettungs-Modus gibt es das Signalfeuer (16 Äste, 3 Stangen, dann 6 Palmwedel, 6 Farnwedel). Es brennt etwa drei Stunden mit weißem Rauch, danach muss der Holzstoß neu gebaut werden. Tagsüber (7 bis 16 Uhr, nicht im Sturm) taucht mit 4,5 % pro Stunde ein Schiff am Horizont auf und bleibt zweieinhalb Stunden. Brennt in dieser Zeit ein Signalfeuer, wirst du pro Stunde mit 55 % gerettet (am Strand oder über 60 m Höhe; im Wald nur 22 %). Nachts reicht notfalls ein Lagerfeuer am Strand (5 %). Gerettet: Stand wird gelöscht, schnellste Rettung bleibt.

### Ton (`render/audio.js`)

Seit 2.12.2026 aus Aufnahmen von ElevenLabs (Sound Effects v3, Bezahlplan, Flow „Gestrandet Sound“), 14 MP3 in `public/sfx/` (128 kbit/s, zusammen 3,3 MB). Sie werden nach dem ersten Klick geladen; bis dahin und bei Ladefehlern läuft der prozedurale Ton (Rauschen, kurze Ereignisse) weiter. Kette: Kompressor und Begrenzer am Ende.

- Schleifen (laufen ständig, Lautstärke nach Lage): Brandung, Riff, Wind, Sturm, Regen, Dschungel am Tag, Nacht, Feuer, Schwimmen, Arbeit. Beim Laden wird Stille an den Enden abgeschnitten, auf gleiche Lautheit gebracht und das Ende in den Anfang überblendet, damit die Schleife ohne Naht läuft. Die Nachtaufnahme hat Grillen um 2 und 4 kHz; zwei Kerbfilter und ein Tiefpass nehmen sie zurück (sonst Pfeifen).
- Einzelklänge: Donner (nahe Einschläge mit Schlag vorweg), Speerwurf, Schwein (links oder rechts je nach Richtung).
- Schritte auf Sand, Gras und Laub: einzelne Tritte aus der Schrittaufnahme geschnitten (Spitzen in der Hüllkurve), je Boden anders gefiltert. Fels und Wasser bleiben prozedural.

Prozedurale Fassung als Rückfall:
- Brandung: einzelne Wellen alle 6,5 bis 11 s (im Sturm öfter), Anlauf, Brechen, Rücklauf mit Schaumzischen. Hörbar bis etwa 120 m landeinwärts, im Wasser laut.
- Riffrauschen (tief, immer leise da), Wind in Böen (stärker in der Höhe, bei Regen und im Sturm), Blätterrauschen unter Bäumen.
- Regen: Rauschen bis 4,2 kHz, Tropfen; unter Bäumen gedämpft mit schweren Einzeltropfen.
- Feuer: leises Fauchen und Knistern bis 12 m.
- Schritte je nach Boden (Sand, Laub, Gras, Fels, Wasser), Rascheln im Dickicht, Schwimmzüge und Paddel, Arbeitsgeräusche bei Tätigkeiten, Speerwurf mit Treffer oder Fehlwurf.
- Tiere: Tauben gurren tagsüber, kleine Vögel selten unter Bäumen (unter 2,6 kHz), Schweine grunzen bis 32 m, links oder rechts je nach Richtung.
- Donner nach Blitzen, nahe Einschläge mit Schlag vorweg. Beim Schlafen ist alles leiser.

Startet mit dem ersten Klick, pausiert mit dem Spiel, Schalter „Ton an/aus“ im Pausenmenü (abgeschaltet ruht das Audiosystem). Prüfen mit `node tools/sound.mjs`: nimmt sieben Szenen auf (WAV in `shots/`) und misst das Spektrum.
