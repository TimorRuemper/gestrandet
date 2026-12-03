// Blätter (Tasche, Werken, Bauen, Schlafen, Menü, Vorräte, Objekte) und die Werkzeugleiste. Aus dem Prototyp (Teil 12).
import { $, store } from '../core/util.js';
import { BEST, SAVE } from '../config.js';
import { ET } from '../world/types.js';
import { S, G, ENV, SPEEDS, have, take, give, wt, cap, hourOf, invN } from '../game/state.js';
import { IT, CONT, RECIPES, lifeOf, whereFrom } from '../game/items.js';
import { takeFresh, putFresh, syncFresh, hoursLeft } from '../game/fresh.js';
import { SD, useOf, baseReq } from '../game/structures.js';
import { dropItem, pileName } from '../game/drops.js';
import { player } from '../game/player.js';
import { ACTS, structActs, startAction, startRest } from '../game/actions.js';
import { lieOn, onGround, REST_LIE, REST_GROUND } from '../game/pose.js';
import { bedOf, underRoof, fmtDur, infect } from '../game/simulate.js';
import { saveGame, loadGame, newGame, exportSave, importSave } from '../game/save.js';
import { toast } from './hud.js';
import { openRadial, closeRadial, MAX_RADIAL } from './radial.js';
import { startPlace, cancelPlace } from './place.js';
import { openMap } from './map.js';
import { setPause } from './pause.js';

const sheet=$('#sheet'),shB=$('#sh-b');let sheetFor=null,rowFns=[];
export function closeSheet(){sheet.hidden=true;sheetFor=null;closeRadial()}
$('#sh-x').onclick=closeSheet;sheet.addEventListener('pointerdown',e=>{if(e.target===sheet)closeSheet()});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt1=v=>(Math.round(v*10)/10).toFixed(1).replace('.',',');
// Materialangaben sind antippbar und sagen, woher das Material kommt (whereFrom).
const reqHtml=req=>Object.entries(req||{}).filter(([,v])=>v>0).map(([k,v])=>`<button class="reqb ${invN(k)>=v?'yes':'no'}" data-k="${k}" aria-label="${esc(IT[k].n)} ${invN(k)} von ${v}, woher?">${esc(IT[k].n)} ${invN(k)}/${v}</button>`).join('');
// Reihenfolge der Listen: das Wichtigste zuerst, in Gruppen mit Überschrift. Nicht zugeordnete Einträge landen unter „Weiteres“.
const grouped=(groups,items,key,toRow)=>{const out=[],used=new Set();for(const[title,keys]of groups){const it=items.filter(x=>keys.includes(key(x))).sort((a,b)=>keys.indexOf(key(a))-keys.indexOf(key(b)));if(!it.length)continue;out.push({sec:title});for(const x of it){used.add(x);out.push(toRow(x))}}const rest=items.filter(x=>!used.has(x));if(rest.length){out.push({sec:'Weiteres'});rest.forEach(x=>out.push(toRow(x)))}return out};
const CRAFT_GROUPS=[['Zuerst: Schnur und Feuer',['Schnur aus Pflanzenfasern','Schnur aus Rindenbast','Schnur aus Kokosfasern','Zunder aus Kokosfasern','Zunder aus Pflanzenfasern','Feuerbohrer bauen']],['Baumaterial',['Stange aus Ästen binden','Stange aus Bambus binden','Seil schlagen','Pflock schnitzen','Matte flechten']],['Werkzeuge und Waffen',['Steinbeil bauen','Holzspeer schnitzen','Fackel binden','Obsidianspeer bauen']],['Gefäße und Tragen',['Bambusgefäß schneiden','Tontopf formen','Tragekorb flechten']]];
// Bauen in drei Stufen wie in Sons of the Forest: Äste (schnell), Stangen (stabiler), Baumstämme (Steinbeil nötig).
const BUILD_GROUPS=[['Stufe 1: aus Ästen, schnell gebaut',['lean','fire','stool','trap']],['Stufe 2: mit Stangen, stabiler',['leanto','chair','storage','rain','rack','windbreak','bed','hut']],['Stufe 3: aus Baumstämmen',['cabin','bench']],['Am Wasser und für die Rettung',['fishtrap','raft','signal']]];
const TOOLS=new Set(['messer','feuerbohrer','speer','obsidianspeer','steinbeil','fackel','korb']);
export function openSheet(title,info,rows,key){closeRadial();sheetFor=key;$('#sh-t').textContent=title;$('#sh-i').textContent=info||'';rowFns=rows.map(r=>[r.run,r.run2]);
shB.innerHTML=rows.length?rows.map((r,i)=>r.sec?`<div class="sec">${esc(r.sec)}</div>`:`<div class="row"><div><b>${esc(r.label)}</b>${r.sub?`<small>${esc(r.sub)}</small>`:''}${r.req?`<div class="req">${reqHtml(r.req)}</div>`:''}${!r.ok&&r.why?`<small>${esc(r.why)}</small>`:''}</div><div class="bb">${r.run2?`<button class="btn sm" data-i="${i}" data-k="1" aria-label="${esc(r.lab2||'Weg')}">${esc(r.btn2||'−')}</button>`:''}${r.run||r.btn?`<button class="btn${r.ok&&!r.quiet?' pri':''}" data-i="${i}" data-k="0" ${r.ok?'':'disabled'}>${esc(r.btn||(r.min?r.min+' min':'Los'))}</button>`:''}</div></div>`).join(''):'<div class="empty">Hier gibt es gerade nichts zu tun.</div>';sheet.hidden=false}
shB.addEventListener('click',e=>{const rq=e.target.closest('.reqb');if(rq){const row=rq.closest('.row')||rq.parentElement,k=rq.dataset.k;let s=row.querySelector('.src');if(s&&s.dataset.k===k){s.remove();return}if(!s){s=document.createElement('small');s.className='src';row.firstElementChild.appendChild(s)}s.dataset.k=k;s.textContent='Woher? '+whereFrom(k);return}const b=e.target.closest('button[data-i]');if(!b||b.disabled)return;const f=rowFns[+b.dataset.i][+b.dataset.k];if(f)f()});
export const nameOf=o=>o.g&&SD[o.t]&&o.parts?SD[o.t].n:o.t==='drop'?pileName(o):ET[o.t].n;
export function openObj(o){const[info,L]=o.parts?structActs(o):ACTS[o.t](o),title=o.parts?SD[o.t].n+(o.stage<useOf(o.t)?' (Bauplan)':''):nameOf(o);if(L.length<=MAX_RADIAL)openRadial(o,title,info,L);else openSheet(title,info,L,o)}
export function openInv(){const rows=[],eat=[],tools=[],mat=[],bucket=k=>{const it=IT[k];return it.food||it.drink||it.cont||k==='kokosnuss'?eat:TOOLS.has(k)?tools:mat};
if(S.wound&&!S.cleaned){const c=CONT.find(([id])=>S.inv[id+'_sauber']);rows.push({label:'Wunde auswaschen',sub:'Mit sauberem Wasser senkt sich das Risiko einer Entzündung',ok:!!c,why:'Du brauchst ein Gefäß mit sauberem Wasser',btn:'5 min',run:()=>startAction('Wunde auswaschen',5,()=>{if(!c||!S.inv[c[0]+'_sauber'])return;take({[c[0]+'_sauber']:1});give(c[0]);S.cleaned=true;toast('Die Wunde ist sauber.')})})}
for(const k of Object.keys(S.inv)){const it=IT[k],n=S.inv[k];let r={label:it.n+'  ×'+n,sub:fmt1(it.w*n)+' kg'};
 if(it.food||it.drink){r.sub=(it.food?'+'+it.food+' Nahrung ':'')+(it.drink||it.water?'+'+(it.drink||it.water)+' Wasser':'')+(it.risk?' · ungegart riskant':'');r.ok=true;r.btn=it.drink?'Trinken':'Essen';r.run=()=>startAction(it.n+(it.drink?' trinken':' essen'),it.drink?5:10,()=>{if(!S.inv[k])return;take({[k]:1});S.food=Math.min(100,S.food+(it.food||0));S.water=Math.min(100,S.water+(it.drink||it.water||0));if(it.drink||it.water)S.flags.drank=1;if(it.ret)give(it.ret);if(it.risk)infect(it.risk,it.n)})}
 if(k==='kokosnuss'){r.sub='Öffnen: +18 Wasser, +10 Nahrung, Schale und 3 Fasern';r.ok=true;r.btn='Öffnen';r.run=()=>startAction('Kokosnuss öffnen',20,()=>{if(!S.inv.kokosnuss)return;take({kokosnuss:1});S.water=Math.min(100,S.water+18);S.food=Math.min(100,S.food+10);S.flags.drank=1;give('kokosschale');give('kokosfaser',3);toast('Milch getrunken, Fleisch gegessen. +1 Kokosschale, +3 Kokosfasern')})}
 if(k==='fackel'){r.sub='An einem brennenden Feuer anzünden';r.ok=false;r.btn='Feuer'}
 {const hl=hoursLeft(S.fresh,k,S.t);if(hl!=null)r.sub+=' · '+(hl<1?'verdirbt gleich':'hält noch '+Math.round(hl)+' Std.')}
 // Ablegen statt Wegwerfen: Das Zeug liegt als Haufen vor der Figur und lässt sich wieder aufheben (drops.js).
 if(k!=='messer'){const dr=m=>{const f=player.rotation.y,w=dropItem(k,m,player.position.x+Math.sin(f)*.9,player.position.z+Math.cos(f)*.9);toast(w||(m>1?m+'× ':'')+it.n+' abgelegt.');openInv()};r.run2=()=>dr(1);r.lab2='Ein '+it.n+' ablegen';if(!r.run&&!r.btn){r.ok=true;r.quiet=true;r.btn='Ablegen';r.run=()=>dr(n)}}
 bucket(k).push(r)}
for(const[t,a]of[['Essen und Trinken',eat],['Werkzeuge',tools],['Material',mat]])if(a.length)rows.push({sec:t},...a);
openSheet('Tasche','Last '+fmt1(wt())+' von '+cap()+' kg'+(S.torch?' · Fackel brennt noch '+Math.round(S.torch)+' min':''),rows,'inv')}
// Wiederholen: „×3“ macht dasselbe Rezept mehrmals hintereinander, so oft das Material reicht (höchstens 5).
const times=req=>{let n=0;while(n<5&&Object.entries(req).every(([k,v])=>invN(k)>=v*(n+1)))n++;return n};
function craft(c,n){startAction(c.n+(n>1?' ×'+n:''),c.min*n,()=>{let m=0;for(let i=0;i<n&&have(c.req);i++){take(c.req);for(const[k,v]of Object.entries(c.out))give(k,v);m++}if(m)toast('Fertig: '+(m>1?m+'× ':'')+Object.keys(c.out).map(k=>IT[k].n).join(', '))})}
export function openCraft(){openSheet('Werken','Mit dem Messer, Stück für Stück. Die Zeit wird dabei vorgespult. Stangen gibt es am schnellsten, wenn du einen Jungbaum im Regenwald kappst.',grouped(CRAFT_GROUPS,RECIPES,c=>c.n,c=>{const n=times(c.req);return{label:c.n,sub:c.d,req:c.req,min:c.min,ok:n>0,run:()=>craft(c,1),...(n>1?{run2:()=>craft(c,n),btn2:'×'+n,lab2:c.n+', '+n+'-mal hintereinander'}:{})}}),'craft')}
const minOf=t=>SD[t].stages.slice(0,useOf(t)).reduce((a,st)=>a+st.min,0);
const statOf=d=>d.stab?' · Stabilität '+d.stab+(d.dicht?', Dichtheit '+d.dicht+' %':''):'';
export function openBuild(){openSheet('Bauen','Platz abstecken: Der Bau steht dann als Bauplan da. Antippen und Material einlegen, sobald du es hast. Was in 6 m Umkreis am Boden liegt, zählt mit.',grouped(BUILD_GROUPS,Object.entries(SD).filter(([t])=>t!=='signal'||S.mode==='rettung'),([t])=>t,([t,d])=>({label:d.n,sub:d.d+' · '+fmtDur0(minOf(t))+' Bauen'+statOf(d),req:baseReq(t),ok:true,btn:'Platzieren',run:()=>startPlace(t)})),'build')}
const fmtDur0=m=>m<60?m+' min':fmt1(m/60).replace(',0','')+' Std.';
// Schlafen und Ausruhen (3.12.2026): Schlafen legt die Figur hin (aufs Lager, sonst auf den Boden). Ausruhen ohne Schlaf geht
// im Sitzen auf dem Boden (langsamer als auf Hocker oder Stuhl) und im Liegen auf einem Lager.
export function openSleep(){const h=hourOf(S.t),toM=h<6.5?(6.5-h)*60:(24-h+6.5)*60,bed=bedOf(),where=bed?'Auf deinem Lager, gut geschützt.':underRoof()?'Unter einem Dach, auf dem Boden.':'Unter freiem Himmel. Nachts wird es kühl, Regen macht dich nass.';
const wet=ENV.swim||!!G.raft,lie=()=>bed?lieOn(bed):onGround('lie');
const sl=(label,min)=>({label,sub:where,min:Math.round(min),btn:fmt1(min/60)+' Std.',ok:!wet,why:'Nicht im Wasser.',run:()=>{startAction(label,min,()=>toast('Du wachst auf.'),'sleep');G.act.pose=lie()}});
const rows=[{sec:'Schlafen'},sl('Zwei Stunden ruhen',120),sl('Bis zum Morgen schlafen',Math.max(60,toM)),{sec:'Ausruhen ohne Schlaf'}];
if(bed)for(const m of[30,60])rows.push({label:'Hinlegen und ausruhen',sub:'Auf dem Lager, ohne zu schlafen',btn:m+' min',min:m,ok:true,run:()=>startRest('Liegst und ruhst',m,REST_LIE,lieOn(bed))});
for(const m of[30,60])rows.push({label:'Auf den Boden setzen',sub:'Langsamer als auf Hocker oder Stuhl',btn:m+' min',min:m,ok:!wet,why:'Nicht im Wasser.',run:()=>startRest('Sitzt und ruhst',m,REST_GROUND,onGround())});
openSheet('Schlafen und Ausruhen','Schlaf stellt Energie am schnellsten wieder her. Hunger und Durst laufen langsamer weiter.',rows,'sleep')}
export function openMenu(){const b=+store.get(BEST)||0;openSheet('Menü',(S.mode==='rettung'?'Ziel: gerettet werden. ':'Ziel: überleben. ')+'Bester Lauf: '+(b?fmtDur(b):'noch keiner'),[{label:'Spiel speichern',sub:'In diesem Browser',ok:true,btn:'Speichern',run:()=>{saveGame();closeSheet()}},{label:'Zeitfluss ändern',sub:'Aktuell: '+SPEEDS.find(s=>s[0]===G.speed)[1],ok:true,btn:'Ändern',run:()=>setPause(true)},{label:'Letzten Stand laden',ok:!!store.get(SAVE),btn:'Laden',run:()=>{closeSheet();loadGame()}},{label:'Spielstand exportieren',sub:'Als Datei sichern, für ein anderes Gerät oder einen anderen Browser',ok:true,btn:'Export',run:exportSave},{label:'Spielstand importieren',sub:'Auch aus dem alten Prototyp. Ersetzt den aktuellen Lauf.',ok:true,btn:'Import',run:importSave},{label:'Neues Spiel',sub:'Der aktuelle Lauf geht verloren',ok:true,btn:'Neu',run:()=>{closeSheet();newGame()}}],'menu')}
export function openStore(s){const rows=[{sec:'In der Tasche'}];for(const k of Object.keys(S.inv))if(k!=='messer')rows.push({label:IT[k].n+'  ×'+S.inv[k],ok:true,btn:'Ablegen',run:()=>{const n=S.inv[k],tm=(S.fresh[k]||[]).slice();take({[k]:n});s.inv[k]=(s.inv[k]||0)+n;s.fresh=s.fresh||{};putFresh(s.fresh,k,tm);openStore(s)}});
rows.push({sec:'In der Ablage'});for(const k of Object.keys(s.inv))rows.push({label:IT[k].n+'  ×'+s.inv[k],ok:true,btn:'Nehmen',run:()=>{const n=s.inv[k],tm=takeFresh(s.fresh||{},k,n);S.inv[k]=(S.inv[k]||0)+n;putFresh(S.fresh,k,tm);syncFresh(S.fresh,S.inv,S.t,lifeOf);delete s.inv[k];openStore(s)}});
openSheet('Vorratsablage','Tasche: '+fmt1(wt())+' von '+cap()+' kg',rows,s)}
$('#dock').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||G.act||!S||S.dead||G.paused)return;if(G.placing&&b.dataset.p!=='map')cancelPlace();({inv:openInv,craft:openCraft,build:openBuild,map:openMap,sleep:openSleep,menu:openMenu})[b.dataset.p]()});
