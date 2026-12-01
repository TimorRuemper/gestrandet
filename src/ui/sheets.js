// Blätter (Tasche, Werken, Bauen, Schlafen, Menü, Vorräte, Objekte) und die Werkzeugleiste. Aus dem Prototyp (Teil 12).
import { $, store } from '../core/util.js';
import { BEST, SAVE } from '../config.js';
import { ET } from '../world/types.js';
import { S, G, SPEEDS, have, take, give, wt, cap, hourOf } from '../game/state.js';
import { IT, CONT, RECIPES, lifeOf, whereFrom } from '../game/items.js';
import { takeFresh, putFresh, syncFresh, hoursLeft } from '../game/fresh.js';
import { SD } from '../game/structures.js';
import { ACTS, structActs, startAction } from '../game/actions.js';
import { bedHere, underRoof, fmtDur, infect } from '../game/simulate.js';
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
const reqHtml=req=>Object.entries(req||{}).filter(([,v])=>v>0).map(([k,v])=>`<button class="reqb ${(S.inv[k]||0)>=v?'yes':'no'}" data-k="${k}" aria-label="${esc(IT[k].n)} ${S.inv[k]||0} von ${v}, woher?">${esc(IT[k].n)} ${S.inv[k]||0}/${v}</button>`).join('');
// Reihenfolge der Listen: das Wichtigste zuerst, in Gruppen mit Überschrift. Nicht zugeordnete Einträge landen unter „Weiteres“.
const grouped=(groups,items,key,toRow)=>{const out=[],used=new Set();for(const[title,keys]of groups){const it=items.filter(x=>keys.includes(key(x))).sort((a,b)=>keys.indexOf(key(a))-keys.indexOf(key(b)));if(!it.length)continue;out.push({sec:title});for(const x of it){used.add(x);out.push(toRow(x))}}const rest=items.filter(x=>!used.has(x));if(rest.length){out.push({sec:'Weiteres'});rest.forEach(x=>out.push(toRow(x)))}return out};
const CRAFT_GROUPS=[['Zuerst: Schnur und Feuer',['Schnur aus Pflanzenfasern','Schnur aus Rindenbast','Schnur aus Kokosfasern','Zunder aus Kokosfasern','Zunder aus Pflanzenfasern','Feuerbohrer bauen']],['Baumaterial',['Stange aus Ästen binden','Stange aus Bambus binden','Seil schlagen','Pflock schnitzen','Matte flechten']],['Werkzeuge und Waffen',['Steinbeil bauen','Holzspeer schnitzen','Fackel binden','Obsidianspeer bauen']],['Gefäße und Tragen',['Bambusgefäß schneiden','Tontopf formen','Tragekorb flechten']]];
const BUILD_GROUPS=[['Zuerst: Feuer und Schutz',['fire','leanto']],['Wasser und Nahrung',['rain','fishtrap','trap','rack']],['Lager und Komfort',['storage','windbreak','bed']],['Große Projekte',['hut','raft','signal']]];
const TOOLS=new Set(['messer','feuerbohrer','speer','obsidianspeer','steinbeil','fackel','korb']);
export function openSheet(title,info,rows,key){closeRadial();sheetFor=key;$('#sh-t').textContent=title;$('#sh-i').textContent=info||'';rowFns=rows.map(r=>[r.run,r.run2]);
shB.innerHTML=rows.length?rows.map((r,i)=>r.sec?`<div class="sec">${esc(r.sec)}</div>`:`<div class="row"><div><b>${esc(r.label)}</b>${r.sub?`<small>${esc(r.sub)}</small>`:''}${r.req?`<div class="req">${reqHtml(r.req)}</div>`:''}${!r.ok&&r.why?`<small>${esc(r.why)}</small>`:''}</div><div class="bb">${r.run2?`<button class="btn sm" data-i="${i}" data-k="1" aria-label="${esc(r.lab2||'Weg')}">${esc(r.btn2||'−')}</button>`:''}${r.run||r.btn?`<button class="btn${r.ok?' pri':''}" data-i="${i}" data-k="0" ${r.ok?'':'disabled'}>${esc(r.btn||(r.min?r.min+' min':'Los'))}</button>`:''}</div></div>`).join(''):'<div class="empty">Hier gibt es gerade nichts zu tun.</div>';sheet.hidden=false}
shB.addEventListener('click',e=>{const rq=e.target.closest('.reqb');if(rq){const row=rq.closest('.row')||rq.parentElement,k=rq.dataset.k;let s=row.querySelector('.src');if(s&&s.dataset.k===k){s.remove();return}if(!s){s=document.createElement('small');s.className='src';row.firstElementChild.appendChild(s)}s.dataset.k=k;s.textContent='Woher? '+whereFrom(k);return}const b=e.target.closest('button[data-i]');if(!b||b.disabled)return;const f=rowFns[+b.dataset.i][+b.dataset.k];if(f)f()});
export const nameOf=o=>o.g&&SD[o.t]&&o.parts?SD[o.t].n:ET[o.t].n;
export function openObj(o){const[info,L]=o.parts?structActs(o):ACTS[o.t](o),title=o.parts?SD[o.t].n:ET[o.t].n;if(L.length<=MAX_RADIAL)openRadial(o,title,info,L);else openSheet(title,info,L,o)}
export function openInv(){const rows=[],eat=[],tools=[],mat=[],bucket=k=>{const it=IT[k];return it.food||it.drink||it.cont||k==='kokosnuss'?eat:TOOLS.has(k)?tools:mat};
if(S.wound&&!S.cleaned){const c=CONT.find(([id])=>S.inv[id+'_sauber']);rows.push({label:'Wunde auswaschen',sub:'Mit sauberem Wasser senkt sich das Risiko einer Entzündung',ok:!!c,why:'Du brauchst ein Gefäß mit sauberem Wasser',btn:'5 min',run:()=>startAction('Wunde auswaschen',5,()=>{if(!c||!S.inv[c[0]+'_sauber'])return;take({[c[0]+'_sauber']:1});give(c[0]);S.cleaned=true;toast('Die Wunde ist sauber.')})})}
for(const k of Object.keys(S.inv)){const it=IT[k],n=S.inv[k];let r={label:it.n+'  ×'+n,sub:fmt1(it.w*n)+' kg'};
 if(it.food||it.drink){r.sub=(it.food?'+'+it.food+' Nahrung ':'')+(it.drink||it.water?'+'+(it.drink||it.water)+' Wasser':'')+(it.risk?' · ungegart riskant':'');r.ok=true;r.btn=it.drink?'Trinken':'Essen';r.run=()=>startAction(it.n+(it.drink?' trinken':' essen'),it.drink?5:10,()=>{if(!S.inv[k])return;take({[k]:1});S.food=Math.min(100,S.food+(it.food||0));S.water=Math.min(100,S.water+(it.drink||it.water||0));if(it.ret)give(it.ret);if(it.risk)infect(it.risk,it.n)})}
 if(k==='kokosnuss'){r.sub='Öffnen: +18 Wasser, +10 Nahrung, Schale und Fasern';r.ok=true;r.btn='Öffnen';r.run=()=>startAction('Kokosnuss öffnen',20,()=>{if(!S.inv.kokosnuss)return;take({kokosnuss:1});S.water=Math.min(100,S.water+18);S.food=Math.min(100,S.food+10);give('kokosschale');give('kokosfaser',2);toast('Milch getrunken, Fleisch gegessen. +1 Kokosschale, +2 Kokosfasern')})}
 if(k==='fackel'){r.sub='An einem brennenden Feuer anzünden';r.ok=false;r.btn='Feuer'}
 {const hl=hoursLeft(S.fresh,k,S.t);if(hl!=null)r.sub+=' · '+(hl<1?'verdirbt gleich':'hält noch '+Math.round(hl)+' Std.')}
 if(k!=='messer'){r.run2=()=>{take({[k]:1});toast(it.n+' weggeworfen.');openInv()};r.lab2=it.n+' wegwerfen'}
 bucket(k).push(r)}
for(const[t,a]of[['Essen und Trinken',eat],['Werkzeuge',tools],['Material',mat]])if(a.length)rows.push({sec:t},...a);
openSheet('Tasche','Last '+fmt1(wt())+' von '+cap()+' kg'+(S.torch?' · Fackel brennt noch '+Math.round(S.torch)+' min':''),rows,'inv')}
export function openCraft(){openSheet('Werken','Mit dem Messer, Stück für Stück. Die Zeit wird dabei vorgespult. Stangen gibt es am schnellsten, wenn du einen Jungbaum im Regenwald kappst.',grouped(CRAFT_GROUPS,RECIPES,c=>c.n,c=>({label:c.n,sub:c.d,req:c.req,min:c.min,ok:have(c.req),run:()=>startAction(c.n,c.min,()=>{if(!have(c.req))return;take(c.req);for(const[k,v]of Object.entries(c.out))give(k,v);toast('Fertig: '+Object.keys(c.out).map(k=>IT[k].n).join(', '))})})),'craft')}
export function openBuild(){openSheet('Bauen','Erst den Platz abstecken, dann Abschnitt für Abschnitt bauen. Material brauchst du erst beim jeweiligen Abschnitt.',grouped(BUILD_GROUPS,Object.entries(SD).filter(([t])=>t!=='signal'||S.mode==='rettung'),([t])=>t,([t,d])=>({label:d.n,sub:d.d+' · '+d.stages.length+(d.stages.length===1?' Abschnitt':' Abschnitte'),req:d.stages[0].req,ok:true,btn:'Platzieren',run:()=>startPlace(t)})),'build')}
export function openSleep(){const h=hourOf(S.t),toM=h<6.5?(6.5-h)*60:(24-h+6.5)*60,where=bedHere()?'Auf deinem Lager, gut geschützt.':underRoof()?'Unter einem Dach, auf dem Boden.':'Unter freiem Himmel. Nachts wird es kühl, Regen macht dich nass.';
const sl=(label,min)=>({label,sub:where,min:Math.round(min),btn:fmt1(min/60)+' Std.',ok:true,run:()=>startAction(label,min,()=>toast('Du wachst auf.'),'sleep')});openSheet('Schlafen','Schlaf stellt Energie wieder her. Hunger und Durst laufen langsamer weiter.',[sl('Zwei Stunden ruhen',120),sl('Bis zum Morgen schlafen',Math.max(60,toM))],'sleep')}
export function openMenu(){const b=+store.get(BEST)||0;openSheet('Menü',(S.mode==='rettung'?'Ziel: gerettet werden. ':'Ziel: überleben. ')+'Bester Lauf: '+(b?fmtDur(b):'noch keiner'),[{label:'Spiel speichern',sub:'In diesem Browser',ok:true,btn:'Speichern',run:()=>{saveGame();closeSheet()}},{label:'Zeitfluss ändern',sub:'Aktuell: '+SPEEDS.find(s=>s[0]===G.speed)[1],ok:true,btn:'Ändern',run:()=>setPause(true)},{label:'Letzten Stand laden',ok:!!store.get(SAVE),btn:'Laden',run:()=>{closeSheet();loadGame()}},{label:'Spielstand exportieren',sub:'Als Datei sichern, für ein anderes Gerät oder einen anderen Browser',ok:true,btn:'Export',run:exportSave},{label:'Spielstand importieren',sub:'Auch aus dem alten Prototyp. Ersetzt den aktuellen Lauf.',ok:true,btn:'Import',run:importSave},{label:'Neues Spiel',sub:'Der aktuelle Lauf geht verloren',ok:true,btn:'Neu',run:()=>{closeSheet();newGame()}}],'menu')}
export function openStore(s){const rows=[{sec:'In der Tasche'}];for(const k of Object.keys(S.inv))if(k!=='messer')rows.push({label:IT[k].n+'  ×'+S.inv[k],ok:true,btn:'Ablegen',run:()=>{const n=S.inv[k],tm=(S.fresh[k]||[]).slice();take({[k]:n});s.inv[k]=(s.inv[k]||0)+n;s.fresh=s.fresh||{};putFresh(s.fresh,k,tm);openStore(s)}});
rows.push({sec:'In der Ablage'});for(const k of Object.keys(s.inv))rows.push({label:IT[k].n+'  ×'+s.inv[k],ok:true,btn:'Nehmen',run:()=>{const n=s.inv[k],tm=takeFresh(s.fresh||{},k,n);S.inv[k]=(S.inv[k]||0)+n;putFresh(S.fresh,k,tm);syncFresh(S.fresh,S.inv,S.t,lifeOf);delete s.inv[k];openStore(s)}});
openSheet('Vorratsablage','Tasche: '+fmt1(wt())+' von '+cap()+' kg',rows,s)}
$('#dock').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||G.act||!S||S.dead||G.paused)return;if(G.placing&&b.dataset.p!=='map')cancelPlace();({inv:openInv,craft:openCraft,build:openBuild,map:openMap,sleep:openSleep,menu:openMenu})[b.dataset.p]()});
