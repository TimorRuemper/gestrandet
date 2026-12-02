// Gegenstände, Gefäße, Rezepte. Aus dem Prototyp (Teil 09). Seit 2.12.2026 drei Baustufen wie in Sons of the Forest:
// Äste (schnell, wackelig), Stangen (stabiler), Baumstämme (Steinbeil nötig). Den Biegsamen Ast gibt es nicht mehr,
// alte Stände wandeln ihn in Äste um (save.js). Bindungen an Bauten und Stangen (seit 2.12.2026): Liane, Schnur oder
// zwei Pflanzenfasern, siehe BIND.
export const IT={messer:{n:'Messer',w:.2},ast:{n:'Ast',w:.4},stange:{n:'Stange',w:3},stamm:{n:'Baumstamm',w:10},bambus:{n:'Bambusrohr',w:1.5},fasern:{n:'Pflanzenfasern',w:.1},kokosfaser:{n:'Kokosfasern',w:.1},rindenbast:{n:'Rindenbast',w:.2},liane:{n:'Liane',w:.4},schnur:{n:'Schnur',w:.1},seil:{n:'Seil',w:.4},pflock:{n:'Pflock',w:.2},zunder:{n:'Zunder',w:.05},palmwedel:{n:'Palmwedel',w:.8},pandanusblatt:{n:'Pandanusblatt',w:.2},bananenblatt:{n:'Bananenblatt',w:.3},farnwedel:{n:'Farnwedel',w:.15},stein:{n:'Stein',w:1},steinklinge:{n:'Steinklinge',w:.3},obsidian:{n:'Obsidian',w:.4},lehm:{n:'Lehm',w:2},topf_roh:{n:'Ungebrannter Tontopf',w:1.6},matte:{n:'Geflochtene Matte',w:1.2},
feuerbohrer:{n:'Feuerbohrer',w:.6},speer:{n:'Holzspeer',w:1.2},obsidianspeer:{n:'Obsidianspeer',w:1.3},steinbeil:{n:'Steinbeil',w:1.4},fackel:{n:'Fackel',w:.5},korb:{n:'Tragekorb',w:.6},
kokosnuss:{n:'Kokosnuss',w:1.2},banane:{n:'Banane',w:.15,food:5,water:2},pandanusfrucht:{n:'Pandanusfrucht',w:.4,food:7,water:1},
ei:{n:'Vogelei, roh',w:.06,food:6,risk:.15,cook:'ei_g'},ei_g:{n:'Vogelei, gekocht',w:.06,food:7},muschel:{n:'Muschel, roh',w:.1,food:5,risk:.25,cook:'muschel_g'},muschel_g:{n:'Muschel, gegart',w:.1,food:7},
krabbe:{n:'Krabbe, roh',w:.3,food:9,risk:.35,cook:'krabbe_g'},krabbe_g:{n:'Krabbe, gegart',w:.3,food:13},ratte:{n:'Ratte, roh',w:.4,food:16,risk:.5,cook:'ratte_g',smoke:'trockenfleisch'},ratte_g:{n:'Ratte, gegart',w:.35,food:24},
fleisch:{n:'Wildschweinfleisch, roh',w:.5,food:20,risk:.45,cook:'fleisch_g',smoke:'trockenfleisch'},fleisch_g:{n:'Wildschweinfleisch, gegart',w:.45,food:30},huhn:{n:'Huhn, roh',w:.6,food:14,risk:.4,cook:'huhn_g',smoke:'trockenfleisch'},huhn_g:{n:'Huhn, gegart',w:.5,food:22},fisch:{n:'Fisch, roh',w:.6,food:18,risk:.3,cook:'fisch_g',smoke:'trockenfisch'},fisch_g:{n:'Fisch, gegart',w:.5,food:28},trockenfisch:{n:'Trockenfisch',w:.15,food:22},trockenfleisch:{n:'Trockenfleisch',w:.12,food:18}};
export const CONT=[['kokosschale','Kokosschale',.2,25,35],['bambusgefaess','Bambusgefäß',.6,35,25],['tontopf','Tontopf',1.2,50,25]];
for(const[id,n,w,amt,bm]of CONT){IT[id]={n:n+', leer',w,cont:1};IT[id+'_roh']={n:n+' mit Rohwasser',w:w+amt/100,drink:amt,risk:.12,ret:id,boil:id+'_sauber',bm};IT[id+'_sauber']={n:n+' mit sauberem Wasser',w:w+amt/100,drink:amt,ret:id,clean:1}}
// Bindung (beschlossen 2.12.2026): Wo ein Bau oder eine Stange „Bindung“ verlangt, zählt eine Liane, eine Schnur oder
// zwei Pflanzenfasern. Verbraucht wird in dieser Reihenfolge. wk: Abzug an Stabilität, wenn alle Bindungen eines Baus
// aus diesem Material sind (gemischt anteilig). Lianen halten am besten, lose Fasern am schlechtesten.
export const BIND=[['liane',1,0],['schnur',1,10],['fasern',2,20]];
IT.bindung={n:'Bindung',w:0};
export const RECIPES=[
{n:'Schnur aus Pflanzenfasern',min:40,req:{fasern:3},out:{schnur:1}},{n:'Schnur aus Rindenbast',min:25,req:{rindenbast:2},out:{schnur:1}},{n:'Schnur aus Kokosfasern',min:45,req:{kokosfaser:3},out:{schnur:1}},
{n:'Seil schlagen',min:30,req:{schnur:3},out:{seil:1},d:'Drei Schnüre verdrillt, für den Dachstuhl der Blockhütte'},{n:'Pflock schnitzen',min:15,req:{ast:1},out:{pflock:1}},
{n:'Zunder aus Kokosfasern',min:10,req:{kokosfaser:2},out:{zunder:1}},{n:'Zunder aus Pflanzenfasern',min:15,req:{fasern:2},out:{zunder:1}},
{n:'Feuerbohrer bauen',min:45,req:{ast:2,schnur:1},out:{feuerbohrer:1},d:'Bogen spannen, Spindel glätten'},{n:'Fackel binden',min:15,req:{ast:1,kokosfaser:2},out:{fackel:1},d:'Brennt etwa anderthalb Stunden'},
{n:'Stange aus Ästen binden',min:30,req:{ast:4,bindung:1},out:{stange:1},d:'Notlösung, ein gekappter Jungbaum ist schneller'},{n:'Stange aus Bambus binden',min:20,req:{bambus:2,bindung:1},out:{stange:1}},
{n:'Holzspeer schnitzen',min:60,req:{stange:1},out:{speer:1},d:'Spitze im Feuer härten'},{n:'Obsidianspeer bauen',min:50,req:{stange:1,obsidian:1,schnur:1},out:{obsidianspeer:1},d:'Trifft deutlich besser'},
{n:'Steinbeil bauen',min:70,req:{ast:1,steinklinge:1,schnur:2},out:{steinbeil:1},d:'Fällt Bäume für Baumstämme, kappt Jungbäume in 10 min'},
{n:'Bambusgefäß schneiden',min:20,req:{bambus:1},out:{bambusgefaess:1},d:'Hält Wasser, geht direkt ins Feuer'},{n:'Tontopf formen',min:40,req:{lehm:3},out:{topf_roh:1},d:'Danach im Feuer brennen'},
{n:'Tragekorb flechten',min:60,req:{palmwedel:4},out:{korb:1},d:'Plus 10 kg Tragkraft'},{n:'Matte flechten',min:90,req:{pandanusblatt:6},out:{matte:1}}];


// Phase 3: Haltbarkeit in Stunden bei tropischer Hitze. Rohes hält kaum einen halben Tag, Gegartes gut einen Tag,
// Geräuchertes zehn Tage. Kokosnüsse, Wasser und Werkstoffe verderben nicht.
const LIFE={banane:96,pandanusfrucht:120,ei:96,ei_g:36,muschel:8,muschel_g:24,krabbe:12,krabbe_g:30,ratte:10,ratte_g:30,fleisch:10,fleisch_g:30,huhn:10,huhn_g:30,fisch:10,fisch_g:30,trockenfisch:240,trockenfleisch:240};
for(const k in LIFE)IT[k].life=LIFE[k];
export const lifeOf=k=>IT[k]&&IT[k].life;

// Woher Material kommt: Hinweis, wenn beim Bauen oder Werken etwas fehlt.
export const SOURCE={bindung:'Liane (hält am besten), Schnur oder je zwei Pflanzenfasern (lockerer, weniger Stabilität)',stange:'Jungbaum kappen (Regenwald)',stamm:'Regenwaldbaum fällen, nur mit Steinbeil',ast:'Gebüsch, Bäume, Totholz, Treibholz, Strandeibisch',bambus:'Bambushain am Bach',liane:'Lianen im Regenwald',fasern:'Faserpflanze',rindenbast:'Strandeibisch',kokosfaser:'Kokosnuss öffnen (Tasche)',palmwedel:'Kokospalme',pandanusblatt:'Schraubenbaum',bananenblatt:'Wilde Banane',farnwedel:'Farn',stein:'Felsen',steinklinge:'Basaltsäulen am Vulkan',obsidian:'Obsidianader am Kraterrand',lehm:'Lehmufer am Bach',kokosnuss:'Kokospalme hochklettern oder unter Palmen aufheben',kokosschale:'Kokosnuss öffnen (Tasche)',tontopf:'Ungebrannten Tontopf an der Feuerstelle brennen',banane:'Wilde Banane',ei:'Vogelnest an den Klippen',muschel:'Gezeitentümpel',fisch:'Speerfischen, Fischreuse',krabbe:'Krabben am Strand',ratte:'Schlingenfalle',fleisch:'Wildschwein jagen',huhn:'Wildhuhn jagen'};
// Ganzer Satz für Hinweise: Fundort und passende Werken-Rezepte.
export function whereFrom(k){const r=RECIPES.filter(c=>c.out[k]).map(c=>c.n),p=[SOURCE[k],r.length?'Werken: '+r.join(', '):''].filter(Boolean);return IT[k].n+(p.length?': '+p.join(' · '):': kein bekannter Fundort')}
