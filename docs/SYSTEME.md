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

Schnur aus Fasern (3, 40 min), aus Bast (2, 25 min), aus Kokosfasern (3, 45 min) · Seil (3 Schnur, 30 min) · Pflock · Zunder (Kokos- oder Pflanzenfasern) · Feuerbohrer (2 Äste, Schnur) · Fackel (Ast, 2 Kokosfasern) · Holzspeer (Stange) · Obsidianspeer (Stange, Obsidian, Schnur) · Steinbeil (Ast, Steinklinge, Seil) · Bambusgefäß · Tontopf formen (3 Lehm, danach brennen) · Tragekorb (4 Palmwedel) · Matte (6 Pandanusblätter).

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
