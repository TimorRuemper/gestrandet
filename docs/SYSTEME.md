# Spielsysteme im Detail

Maßgeblich ist der Code in `prototype/index.html`. Diese Übersicht dient zur Orientierung beim Portieren.

## Ressourcen auf der Insel (Objekttyp: Aktion → Ertrag)

| Objekt | Aktionen |
|---|---|
| Kokospalme | Hochklettern, Kokosnuss holen (25 min, Sturzrisiko 3 %) · Palmwedel abschneiden (15 min) |
| Kokosnuss am Boden | Aufheben (1 min) |
| Schraubenbaum | Blätter schneiden (20 min, 3 Pandanusblätter) · Frucht ernten |
| Strandeibisch | Rinde abziehen (30 min, 2 Rindenbast) · Biegsame Äste |
| Regenwaldbaum | Äste abbrechen (20 min, mit Steinbeil schneller) |
| Urwaldriese | Tote Äste sammeln |
| Jungbaum | Kappen (70 min, Steinbeil 14 min) → Stange + 2 Äste |
| Strandgebüsch | Zweige → Ast + biegsamer Ast |
| Dickicht | Durchschlagen (8 min, Steinbeil 5 min), Kontextknopf beim Laufen |
| Farn | Farnwedel (10 min) |
| Faserpflanze | Fasern lösen (30 min, 3 Fasern) |
| Bambushain | Bambusrohr schneiden (35 min, Steinbeil 10 min), 7 Rohre |
| Wilde Banane | Staude ernten (5 Bananen) · Blätter |
| Lianen | Liane abschneiden (2 Lianen) |
| Umgestürzter Stamm, Treibholz | Holz → Äste |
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

Nachwachsen: täglich um 0:00, je Ressource eigene Rate. Nur von Spielerhand veränderte Objekte werden gespeichert (`modSet`).

## Gegenstände

Baumaterial: Ast, Biegsamer Ast, Stange (3 kg), Bambusrohr, Pflanzenfasern, Kokosfasern, Rindenbast, Liane, Schnur, Seil, Pflock, Zunder, Palmwedel, Pandanusblatt, Bananenblatt, Farnwedel, Stein, Steinklinge, Obsidian, Lehm, Ungebrannter Tontopf, Geflochtene Matte.

Werkzeuge: Messer (Start), Feuerbohrer, Holzspeer, Obsidianspeer (+15 % Treffer), Steinbeil, Fackel (90 min Licht), Tragekorb (+10 kg).

Gefäße (je leer, Rohwasser, sauber): Kokosschale (25), Bambusgefäß (35), Tontopf (50). Rohwasser am Feuer abkochen.

Nahrung: Kokosnuss (öffnen: +18 Wasser, +10 Nahrung, Schale, 2 Kokosfasern), Banane, Pandanusfrucht, Vogelei, Muschel, Krabbe, Ratte, Fisch (roh riskant, gegart sicher), Trockenfisch und Trockenfleisch (Räuchergestell).

## Rezepte (Werken, Messer immer vorhanden)

Stange aus Ästen (4 Äste, 1 Schnur, 40 min) oder aus Bambus (2 Rohre, 1 Liane, 20 min), seit 1.12.2026 · Schnur aus Fasern (3, 40 min), aus Bast (2, 25 min), aus Kokosfasern (3, 45 min) · Seil (3 Schnur, 30 min) · Pflock · Zunder (Kokos- oder Pflanzenfasern) · Feuerbohrer (2 Äste, Schnur) · Fackel (Ast, 2 Kokosfasern) · Holzspeer (Stange) · Obsidianspeer (Stange, Obsidian, Schnur) · Steinbeil (Ast, Steinklinge, Seil) · Bambusgefäß · Tontopf formen (3 Lehm, danach brennen) · Tragekorb (4 Palmwedel) · Matte (6 Pandanusblätter).

## Bauten (Platz abstecken mit Vorschau, dann Abschnitt für Abschnitt)

| Bau | Abschnitte |
|---|---|
| Feuerstelle | Steinkreis (6 Steine, 2 Äste). Danach: Feuer entfachen (Feuerbohrer, Zunder, Äste; im Regen fast unmöglich), Holz nachlegen, abkochen, garen, Topf brennen, Fackel anzünden |
| Unterstand | Rahmen, Dachlatten, mit Palmwedeln decken (ab hier trocken), Farnlager |
| Pfahlhütte | Pfosten, Bodenrahmen, Bambusboden (Figur steht erhöht), Wände flechten, Dachstuhl, Dach mit Pandanus (trocken, +4 °C), Schlafmatte |
| Vorratsablage | Gestell, Abdeckung, danach Lager mit eigenem Inventar |
| Regenfänger | Dreibein, Blättertrichter, Bambusrinne. Sammelt bei Regen bis 8 Portionen sauberes Wasser |
| Räuchergestell | Gestell. Räuchern braucht brennendes Feuer im Umkreis von 4 m |
| Windschutz | Pfähle, Zweige. +3 °C am Feuer |
| Liegestatt | Rahmen, Farnpolster. Besserer Schlaf |
| Schlingenfalle | Schlinge (Schnur, 2 Pflöcke, biegsamer Ast). 4,5 %/h nahe Rattenspuren, sonst 1,2 %/h |
| Fischreuse | Nur im flachen Wasser. 5 %/h, bis 3 Fische |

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

Etwa alle sieben Tage (0,6 % pro Stunde, nie am ersten Tag). Zwei bis drei Stunden Vorwarnung, dann vier bis acht Stunden Sturm: Starkregen (Nässe dreimal so schnell), Lufttemperatur minus 5,5 °C, Energieverbrauch draußen mal 1,3, Feuer im Freien brennen sechsmal so schnell herunter, Unterstände verlieren mit 12 % pro Stunde das Dach (Pfahlhütte hält), Regenfänger sammeln schneller, unter Palmen 4 % pro Stunde Verletzung durch fallende Nüsse. Schwimmen im Sturm schadet.

### Tiere und Jagd (`game/fauna.js` SPEC)

| Tier | Anzahl | Lebensraum | Ertrag | Zerlegen |
|---|---|---|---|---|
| Wildschwein | 14 | Regenwald | 4 Wildschweinfleisch | 60 min |
| Wildhuhn | 18 | Waldrand | 1 Huhn | 20 min |

Tiere fliehen, wenn die Figur näher als 7 m (Schwein) bzw. 6 m (Huhn) kommt, beim Rennen schon ab 15 bzw. 12 m. Speerwurf aus bis etwa 10 m: Grundchance 48 % (Holzspeer) bzw. 62 % (Obsidianspeer), sinkt mit Abstand, bei fliehenden Tieren mal 0,6, bei Hühnern mal 0,75. Ein Treffer erlegt meist sofort, sonst ist das Tier verwundet; ein verwundetes Schwein greift mit 35 % an (Verletzung, minus 10 Gesundheit). Erlegte Tiere kommen nach zwei Tagen an anderer Stelle wieder. Tiere werden nicht gespeichert.

### Schwimmen und Floß (`game/swim.js`)

Schwimmen in Wasser über 1,1 m Tiefe: 0,8 m/s, Verbrauch mal 2,4, Körper kühlt (minus 2,5 °C), Fackel erlischt. Hineinschwimmen nur mit höchstens 8 kg Gepäck und genug Energie. Hinter das Riff geht es nicht (Strömung). Bei leerer Energie oder im Sturm: Schaden, Todesursache „Ertrunken“.

Floß: Bau im Flachwasser (30 cm bis 2,5 m), 10 Bambusrohre, 8 Lianen, 1 Stange. Paddeln 1,9 m/s (Rennen 2,6), nur auf dem Wasser und nicht über das Riff. Absteigen am Ufer über den Knopf „Vom Floß absteigen“, das Floß bleibt dort liegen. Speerfischen vom Floß: 35 % statt 25 %.

### Rettungs-Modus (`game/rescue.js`)

Spielziel auf dem Startbildschirm: „Überleben“ (wie bisher) oder „Gerettet werden“. Nur im Rettungs-Modus gibt es das Signalfeuer (16 Äste, 3 Stangen, dann 6 Palmwedel, 6 Farnwedel). Es brennt etwa drei Stunden mit weißem Rauch, danach muss der Holzstoß neu gebaut werden. Tagsüber (7 bis 16 Uhr, nicht im Sturm) taucht mit 4,5 % pro Stunde ein Schiff am Horizont auf und bleibt zweieinhalb Stunden. Brennt in dieser Zeit ein Signalfeuer, wirst du pro Stunde mit 55 % gerettet (am Strand oder über 60 m Höhe; im Wald nur 22 %). Nachts reicht notfalls ein Lagerfeuer am Strand (5 %). Gerettet: Stand wird gelöscht, schnellste Rettung bleibt.

### Ton (`render/audio.js`)

Prozedural per WebAudio, ohne Dateien und ohne Dauertöne (neu gebaut 2.12.2026; der alte Grillen-Ton bei 4,7 kHz war ein Pfeifen im Hintergrund). Klangteppiche nur aus rosa und braunem Rauschen, nahtlos geschleift, dahinter Kompressor und Begrenzer.

- Brandung: einzelne Wellen alle 6,5 bis 11 s (im Sturm öfter), Anlauf, Brechen, Rücklauf mit Schaumzischen. Hörbar bis etwa 120 m landeinwärts, im Wasser laut.
- Riffrauschen (tief, immer leise da), Wind in Böen (stärker in der Höhe, bei Regen und im Sturm), Blätterrauschen unter Bäumen.
- Regen: Rauschen bis 4,2 kHz, Tropfen; unter Bäumen gedämpft mit schweren Einzeltropfen.
- Feuer: leises Fauchen und Knistern bis 12 m.
- Schritte je nach Boden (Sand, Laub, Gras, Fels, Wasser), Rascheln im Dickicht, Schwimmzüge und Paddel, Arbeitsgeräusche bei Tätigkeiten, Speerwurf mit Treffer oder Fehlwurf.
- Tiere: Tauben gurren tagsüber, kleine Vögel selten unter Bäumen (unter 2,6 kHz), Schweine grunzen bis 32 m, links oder rechts je nach Richtung.
- Donner nach Blitzen, nahe Einschläge mit Schlag vorweg. Beim Schlafen ist alles leiser.

Startet mit dem ersten Klick, pausiert mit dem Spiel, Schalter „Ton an/aus“ im Pausenmenü (abgeschaltet ruht das Audiosystem). Prüfen mit `node tools/sound.mjs`: nimmt sieben Szenen auf (WAV in `shots/`) und misst das Spektrum.
