// Aktionen an Objekten und Bauten. Unverändert aus dem Prototyp (Teil 11); laufende Arbeit liegt jetzt in G.act.
import { $ } from '../core/util.js';
import { S, G, have, take, give, wt, cap, dist, touch } from './state.js';
import { IT, CONT } from './items.js';
import { SD, structs, done, refreshStruct, removeStruct } from './structures.js';
import { underRoof, infect, injure } from './simulate.js';
import { markDirty } from '../render/chunks.js';
import { toast } from '../ui/hud.js';
import { SPEC, throwSpear, butchered } from './fauna.js';
import { mountRaft, dismountRaft, landNear } from './swim.js';
import { closeSheet, openStore, fmt1 } from '../ui/sheets.js';


export function startAction(label,min,fn,mode='action'){closeSheet();G.act={label,total:min,done:0,fn,mode};$('#act').hidden=false;$('#act-t').textContent=label;G.moveTo=null;G.pending=null}
$('#act-x').onclick=()=>{if(G.act&&!G.paused){toast(G.act.mode==='sleep'?'Du stehst auf.':'Abgebrochen.');G.act=null;$('#act').hidden=true}};
export const spear=()=>S.inv.obsidianspeer?2:S.inv.speer?1:0;
export function EA(e,label,min,o={}){let m=min;if(o.fast&&S.inv[o.fast[0]])m=Math.max(1,Math.round(min*o.fast[1]));
const hasRes=!o.use||e.res[o.use]>0,needOk=!o.need||o.need(),ok=hasRes&&needOk&&have(o.req);
const why=!hasRes?(o.empty||'Gerade nichts zu holen'):!needOk?(o.why||''):'';
return{label:label+(o.fast&&S.inv[o.fast[0]]?' (mit '+IT[o.fast[0]].n+')':''),min:m,req:o.req,ok,why,run:()=>startAction(label,m,()=>{if(!have(o.req)||(o.use&&!(e.res[o.use]>0)))return;
 if(o.chance!=null&&Math.random()>(typeof o.chance==='function'?o.chance():o.chance)){toast(o.fail||'Es klappt nicht.');injure(o.wound);return}
 take(o.req);if(o.use){e.res[o.use]=Math.max(0,e.res[o.use]-(o.n||1));touch(e);markDirty(e)}
 const got=[];for(const[k,v]of Object.entries(o.give||{})){give(k,v);got.push('+'+v+' '+IT[k].n)}
 if(o.fn)o.fn();const msg=(o.msg||'')+(o.msg&&got.length?' ':'')+(got.length?got.join(', '):'');if(msg)toast(msg);injure(o.wound);if(got.length&&wt()>cap())toast('Du trägst zu viel und kommst nur langsam voran.')})}}
const fillRows=(e,kind)=>CONT.filter(([id])=>S.inv[id]).map(([id,n])=>EA(e,n+' füllen',5,{req:{[id]:1},give:{[id+(kind==='clean'?'_sauber':'_roh')]:1}}));
const SPEARF=(e,base)=>EA(e,'Mit dem Speer fischen',60,{need:()=>spear()>0,why:'Du brauchst einen Speer',chance:()=>base+(spear()>1?.15:0),give:{fisch:1},fail:'Die Fische sind schneller. Nichts gefangen.',msg:'Treffer!'});
export const ACTS={
palm:e=>['Kokosnüsse oben: '+e.res.coco+' · Wedel in Reichweite: '+e.res.frond,[EA(e,'Hochklettern, Kokosnuss holen',25,{use:'coco',give:{kokosnuss:1},wound:.03,empty:'Keine reifen Nüsse'}),EA(e,'Palmwedel abschneiden',15,{use:'frond',give:{palmwedel:1}})]],
cocog:e=>['Eine heruntergefallene Nuss.',[EA(e,'Aufheben',1,{use:'cnt',give:{kokosnuss:1}})]],
pandanus:e=>['Lange, zähe Blätter zum Flechten und Dachdecken.',[EA(e,'Blätter schneiden',20,{use:'leaf',n:3,give:{pandanusblatt:3}}),EA(e,'Frucht ernten',15,{use:'fruit',give:{pandanusfrucht:1},empty:'Keine reife Frucht'})]],
hibiscus:e=>['Die Rinde liefert festen Bast für Schnüre.',[EA(e,'Rinde abziehen',30,{use:'bark',give:{rindenbast:2}}),EA(e,'Biegsame Äste schneiden',20,{use:'bend',give:{biegeast:1,ast:1}})]],
tree:e=>['Untere Äste: '+e.res.branch,[EA(e,'Äste abbrechen',20,{use:'branch',give:{ast:2},fast:['steinbeil',.6]})]],
giant:e=>['Ein Urwaldriese mit Brettwurzeln. Zu mächtig zum Fällen.',[EA(e,'Tote Äste sammeln',25,{use:'branch',give:{ast:2}})]],
sapling:e=>[e.res.pole?'Gerader Stamm, ideal als Stange zum Bauen.':'Nur noch ein Stumpf.',[EA(e,'Jungbaum kappen',70,{use:'pole',give:{stange:1,ast:2},fast:['steinbeil',.2],wound:.02,empty:'Bereits gefällt'})]],
shrub:e=>['Salzfestes Gebüsch hinter dem Strand.',[EA(e,'Zweige schneiden',15,{use:'branch',give:{ast:1,biegeast:1}})]],
fern:e=>['Weiche Wedel, gut als Lager.',[EA(e,'Farnwedel schneiden',10,{use:'frond',give:{farnwedel:2}})]],
fiber:e=>['Schwertförmige Blätter voller Fasern.',[EA(e,'Blätter schneiden und Fasern lösen',30,{use:'fiber',n:3,give:{fasern:3}})]],
bamboo:e=>['Rohre: '+e.res.stalk,[EA(e,'Bambusrohr schneiden',35,{use:'stalk',give:{bambus:1},fast:['steinbeil',.3]})]],
banana:e=>['Eine wilde Bananenstaude.',[EA(e,'Staude ernten',15,{use:'bunch',give:{banane:5},empty:'Noch keine reifen Früchte'}),EA(e,'Blätter schneiden',10,{use:'leaf',n:2,give:{bananenblatt:2}})]],
liana:e=>['Zäh und biegsam, ersetzt Schnur beim Binden.',[EA(e,'Liane abschneiden',15,{use:'vine',give:{liane:2}})]],
deadlog:e=>['Morsches, aber trockenes Holz.',[EA(e,'Holz abbrechen',15,{use:'wood',give:{ast:2},fast:['steinbeil',.5]})]],
drift:e=>['Vom Meer angespült, sonnengebleicht.',[EA(e,'Treibholz aufsammeln',10,{use:'wood',give:{ast:2}})]],
rock:e=>['Lose Steine: '+e.res.stone,[EA(e,'Steine sammeln',10,{use:'stone',n:2,give:{stein:2}})]],
basalt:e=>['Dichtes Vulkangestein. Mit Geduld lassen sich Klingen abschlagen.',[EA(e,'Klinge abschlagen',45,{use:'core',chance:.6,give:{steinklinge:1},wound:.06,fail:'Der Abschlag zersplittert. Versuch es nochmal.'})]],
obsid:e=>['Vulkanglas, schärfer als jedes Messer.',[EA(e,'Obsidian herausbrechen',30,{use:'cnt',give:{obsidian:1},wound:.12})]],
pool:e=>['Muscheln: '+e.res.shell,[EA(e,'Muscheln lösen',25,{use:'shell',n:2,give:{muschel:2},empty:'Bis zur nächsten Flut leer'}),SPEARF(e,.3)]],
nest:e=>['Seevögel nisten an der Klippe.',[EA(e,'Eier holen',20,{use:'egg',n:2,give:{ei:2},wound:.05,empty:'Keine Eier im Nest'})]],
burrow:e=>['Frischer Kot, Laufspuren, angenagte Schalen. Eine Schlingenfalle im Umkreis von 8 m fängt hier viel öfter.',[]],
clay:e=>['Feuchter, zäher Lehm am Bachufer.',[EA(e,'Lehm graben',30,{use:'clay',n:2,give:{lehm:2}})]],
spring:e=>['Klares Wasser direkt aus dem Fels. Sicher zu trinken.',[EA(e,'Trinken',5,{fn:()=>{S.water=Math.min(100,S.water+25)},msg:'Kalt und klar.'}),...fillRows(e,'clean')]],
stream:e=>['Fließendes Süßwasser. Abkochen ist sicherer.',[EA(e,'Aus dem Bach trinken',5,{fn:()=>{S.water=Math.min(100,S.water+25);infect(.08,'Das Bachwasser')}}),...fillRows(e,'raw'),SPEARF(e,.2)]],
lake:e=>['Brackwasser im alten Krater. Salzig, nicht trinkbar.',[EA(e,'Probieren',2,{fn:()=>{S.water=Math.max(0,S.water-2)},msg:'Salzig. Davon wird der Durst nur schlimmer.'})]],
sea:e=>[G.raft?'Vom Floß aus erreichst du die tieferen Stellen mit mehr Fisch.':'Flache Lagune hinter dem Riff.',[SPEARF(e,G.raft?.35:.25)]],
pig:a=>['Scheu und kräftig. Ein angeschossenes Schwein greift manchmal an.',[EA(a,'Speer werfen',2,{need:()=>spear()>0&&!a.dead,why:'Du brauchst einen Speer (Werken: Holzspeer schnitzen).',fn:()=>toast(throwSpear(a,spear()))})]],
fowl:a=>['Flink und wachsam, flattert bei Gefahr davon.',[EA(a,'Speer werfen',2,{need:()=>spear()>0&&!a.dead,why:'Du brauchst einen Speer (Werken: Holzspeer schnitzen).',fn:()=>toast(throwSpear(a,spear()))})]],
carcass:a=>[a.k==='pig'?'Ein erlegtes Wildschwein. Fleisch verdirbt in der Hitze schnell: garen oder räuchern.':'Ein erlegtes Wildhuhn.',[EA(a,'Zerlegen',SPEC[a.k].butcher,{need:()=>!a.gone,why:'Schon zerlegt.',give:SPEC[a.k].meat,fn:()=>butchered(a)})]],
crab:e=>['Schnell und wachsam.',[EA(e,'Krabbe fangen',30,{use:'alive',chance:.5,give:{krabbe:1},fail:'Die Krabbe verschwindet in einem Loch.'})]]
};
export function structActs(s){const def=SD[s.t],L=[];const st=def.stages[s.stage];
if(st)L.push({label:'Abschnitt '+(s.stage+1)+'/'+def.stages.length+': '+st.n,min:st.min,req:st.req,ok:have(st.req),run:()=>startAction(st.n,st.min,()=>{if(!have(st.req))return;take(st.req);s.stage++;refreshStruct(s);toast(done(s)?def.n+' ist fertig.':'Abschnitt geschafft.')})});
let info=def.d;
if(done(s)){
 if(s.t==='fire'){const ex={x:s.x,z:s.z};if(!s.burning){L.push(EA(s,'Feuer entfachen',45,{req:{zunder:1,ast:2},need:()=>S.inv.feuerbohrer>0,why:'Du brauchst einen Feuerbohrer',chance:()=>S.rain&&!underRoof(ex)?.06:.5+(S.energy>50?.15:0),fail:S.rain?'Im Regen bekommst du keine Glut hin.':'Rauch, aber keine Glut. Versuch es nochmal.',fn:()=>{s.burning=true;s.fuel=120;refreshStruct(s)},msg:'Glut! Du pustest vorsichtig, die Flamme greift.'}));info='Kalte Feuerstelle'}
  else{info='Brennt noch etwa '+fmt1(s.fuel/60)+' Std.';L.push(EA(s,'Äste nachlegen',5,{req:{ast:2},fn:()=>{s.fuel=Math.min(720,s.fuel+100)}}),EA(s,'Stange nachlegen',5,{req:{stange:1},fn:()=>{s.fuel=Math.min(720,s.fuel+240)}}));
   for(const k in IT){const it=IT[k];if(!S.inv[k])continue;if(it.boil)L.push(EA(s,it.n.replace(' mit Rohwasser','')+': Wasser abkochen',it.bm,{req:{[k]:1},give:{[it.boil]:1}}));if(it.cook)L.push(EA(s,it.n.replace(', roh','')+' garen',20,{req:{[k]:1},give:{[it.cook]:1}}))}
   if(S.inv.topf_roh)L.push(EA(s,'Tontopf brennen',120,{req:{topf_roh:1},chance:.8,give:{tontopf:1},fail:'Der Topf ist im Feuer gesprungen.'}));
   if(S.inv.fackel)L.push(EA(s,'Fackel anzünden',2,{req:{fackel:1},fn:()=>{S.torch=90},msg:'Die Fackel brennt.'}))}}
 if(s.t==='storage'){info='Eingelagert: '+(Object.keys(s.inv).length?Object.entries(s.inv).map(([k,n])=>IT[k].n+' ×'+n).join(', '):'nichts');L.push({label:'Vorräte öffnen',ok:true,btn:'Öffnen',run:()=>openStore(s)})}
 if(s.t==='rack'){const hot=structs.some(f=>f.t==='fire'&&f.burning&&dist(f,s)<4);info=hot?'Das Feuer daneben brennt. Bereit zum Räuchern.':'Braucht ein brennendes Feuer in höchstens 4 m Abstand.';for(const k in IT)if(IT[k].smoke&&S.inv[k])L.push(EA(s,IT[k].n.replace(', roh','')+' räuchern',180,{req:{[k]:1},need:()=>structs.some(f=>f.t==='fire'&&f.burning&&dist(f,s)<4),why:'Kein Feuer in der Nähe',give:{[IT[k].smoke]:1}}))}
 if(s.t==='rain'){info='Gesammelt: '+s.water+' Portionen sauberes Wasser';for(const[id,n]of CONT)if(S.inv[id])L.push(EA(s,n+' füllen',3,{req:{[id]:1},need:()=>s.water>0,why:'Noch leer. Warte auf Regen.',give:{[id+'_sauber']:1},fn:()=>{s.water--;refreshStruct(s)}}));if(s.water>0)L.push(EA(s,'Direkt trinken',3,{fn:()=>{s.water--;S.water=Math.min(100,S.water+25);refreshStruct(s)}}))}
 if(s.t==='trap'){L.push(s.caught?EA(s,'Beute nehmen, neu spannen',10,{give:{ratte:1},fn:()=>{s.caught=false;refreshStruct(s)}}):EA(s,'Falle prüfen',5,{msg:'Noch nichts. Die Schlinge sitzt.'}));L.push(EA(s,'Falle abbauen',15,{fn:()=>removeStruct(s),give:{schnur:1,pflock:2,biegeast:1}}))}
 if(s.t==='signal'){if(s.burning){info='Das Signalfeuer brennt noch etwa '+fmt1(s.fuel/60)+' Std. Dichter weißer Rauch steigt auf.';L.push(EA(s,'Grüne Wedel nachlegen',10,{req:{palmwedel:2},fn:()=>{s.fuel=Math.min(300,s.fuel+60)}}))}
  else{info=S.mode==='rettung'?'Bereit. Entzünde es, wenn ein Schiff am Horizont auftaucht: es brennt nur etwa drei Stunden.':'Bereit.';
   L.push(EA(s,'Mit der Fackel entzünden',3,{need:()=>S.torch>0,why:'Du brauchst eine brennende Fackel (an einem Feuer anzünden).',fn:()=>{s.burning=true;s.fuel=180;refreshStruct(s)},msg:'Das Signalfeuer lodert auf, weißer Rauch steigt in den Himmel.'}));
   L.push(EA(s,'Mit dem Feuerbohrer entzünden',45,{req:{zunder:1},need:()=>S.inv.feuerbohrer>0,why:'Du brauchst einen Feuerbohrer',chance:()=>S.rain?.06:.5,fail:S.rain?'Im Regen bekommst du keine Glut hin.':'Rauch, aber keine Glut. Versuch es nochmal.',fn:()=>{s.burning=true;s.fuel=180;refreshStruct(s)},msg:'Das Signalfeuer lodert auf, weißer Rauch steigt in den Himmel.'}))}}
 if(s.t==='raft'){if(G.raft===s){info='Du sitzt auf dem Floß. Absteigen geht am Ufer.';L.push({label:'Absteigen',ok:!!landNear(),why:'Kein Ufer in Reichweite',btn:'Absteigen',run:()=>{closeSheet();dismountRaft()}})}else{info='Bereit. Paddeln geht bis zum Riff.';L.push({label:'Floß besteigen',sub:'Fischen in tieferem Wasser, an der Küste entlang',ok:!G.raft,btn:'Einsteigen',run:()=>{closeSheet();mountRaft(s)}})}}
 if(s.t==='fishtrap'){info='Fische in der Reuse: '+s.fish;if(s.fish)L.push(EA(s,'Reuse leeren',10,{fn:()=>{give('fisch',s.fish);toast('+'+s.fish+' Fisch');s.fish=0;refreshStruct(s)}}))}
 if(s.t==='hut'||s.t==='leanto'||s.t==='bed')info=def.d}
if(s.stage>0&&!done(s))info='Bauabschnitt '+s.stage+' von '+def.stages.length+' geschafft. '+def.d;
return[info,L]}


