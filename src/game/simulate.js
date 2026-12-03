// Simulation: Werte, Temperatur, Krankheiten, Wetter, Nachwachsen. Unverändert aus dem Prototyp (Teil 10).
import { clamp, store } from '../core/util.js';
import { BEST } from '../config.js';
import { H } from '../world/terrain.js';
import { E, near } from '../world/generate.js';
import { ET } from '../world/types.js';
import { S, G, ENV, modSet, wt, cap, hourOf, isDay, ppos, dist } from './state.js';
import { structs, SD, ready, stats, refreshStruct } from './structures.js';
import { spoilPiles, addPile } from './drops.js';
import { player } from './player.js';
import { markDirty } from '../render/chunks.js';
import { toast } from '../ui/hud.js';
import { IT, lifeOf, BIND } from './items.js';
import { expire, syncFresh } from './fresh.js';
import { rescueHour } from './rescue.js';
import { saveGame, gameOver } from './save.js';

export const airTemp=()=>27.5+3.5*Math.cos((hourOf(S.t)-14)/24*Math.PI*2)-(storming()?5.5:S.rain?3.5:S.cloudy?1:0)-Math.max(0,H(player.position.x,player.position.z))*.0065;
export const nearFire=(p=ppos())=>structs.some(s=>s.t==='fire'&&s.burning&&dist(s,p)<4.5);
export const nearWind=(p=ppos())=>structs.some(s=>s.t==='windbreak'&&ready(s)&&dist(s,p)<3.5);
// Dach, Lager und Wärme gelten im Radius ri des Baus. Wie dicht das Dach ist, entscheidet, wie nass man im Regen wird.
const inside=(s,p,d=1.5)=>dist(s,p)<(SD[s.t].ri||d);
export const underRoof=(p=ppos())=>structs.some(s=>SD[s.t].roof&&s.stage>=SD[s.t].roof&&inside(s,p));
export const roofDicht=(p=ppos())=>{let b=0;for(const s of structs)if(SD[s.t].roof&&s.stage>=SD[s.t].roof&&inside(s,p))b=Math.max(b,stats(s,S.t).dicht);return b};
export const bedHere=(p=ppos())=>structs.some(s=>SD[s.t].bed&&s.stage>=SD[s.t].bed&&inside(s,p,1.4));
// Lager am Platz der Figur, eine Liegestatt geht vor (sie kann in einem Unterstand stehen).
export const bedOf=(p=ppos())=>{const L=structs.filter(s=>SD[s.t].bed&&s.stage>=SD[s.t].bed&&inside(s,p,1.4));return L.find(s=>s.t==='bed')||L[0]};
export const warmBonus=(p=ppos())=>{let b=0;for(const s of structs)if(SD[s.t].warm&&s.stage>=SD[s.t].roof&&inside(s,p))b=Math.max(b,SD[s.t].warm);return b};
export const inHut=(p=ppos())=>structs.find(s=>s.t==='hut'&&s.stage>=3&&dist(s,p)<1.6);
export function simulate(dm,mode){if(dm<=0||!S||S.dead)return;const h=dm/60,air=airTemp(),p=ppos(),roof=underRoof(p),fire=nearFire(p),run=mode==='walk'&&ENV.run;
const leak=roof?1-roofDicht(p)/100:1;if(ENV.wade)S.wet=Math.min(100,S.wet+300*h);else if(S.rain&&leak>.02)S.wet=Math.min(100,S.wet+(storming()?90:38)*leak*h);else S.wet=Math.max(0,S.wet-(fire?50:(isDay()&&!S.cloudy&&!S.rain&&!ENV.shade?16:7))*h);
const eff=air-S.wet*.09-(mode==='swim'?2.5:0)+(fire?11:0)+(fire&&nearWind(p)?3:0)+warmBonus(p)-(mode==='sleep'&&!bedHere(p)?2:0);
let target=eff>=23?37:37-(23-eff)*.3;if(air>28.5&&isDay()&&!ENV.shade&&!S.rain&&!roof&&mode!=='sleep')target+=(S.water<30?1.2:.35)*(run?1.6:1);if(S.fever>0)target=Math.max(target,38.9);
S.temp+=clamp(target-S.temp,-.9*h,.9*h);
const k=mode==='swim'?2.4:mode==='action'?1.6:mode==='walk'?(run?2.6:1.3):mode==='sleep'?.6:mode==='rest'?.8:1,ill=S.ill>0,over=wt()>cap();
S.food-=1.25*k*(ill?1.5:1)*h;let wr=2.4*(run?1.8:k);if(air>27&&isDay()&&!S.rain&&!roof&&!ENV.shade)wr*=1.35;if(ill)wr*=2;if(S.fever>0)wr*=1.4;S.water-=wr*h;
if(mode==='sleep')S.energy+=(bedHere(p)?14:roof?11:8)*h;else if(mode==='rest')S.energy+=(G.act&&G.act.seat||6)*h;else S.energy-=4.2*k*(over?1.5:1)*(ENV.brush&&mode==='walk'?1.6:1)*(storming()&&!roof?1.3:1)*h;
let dmg=0;if(S.food<=0)dmg+=2.5;if(mode==='swim'){if(S.energy<=0)dmg+=12;if(storming())dmg+=6}if(S.water<=0)dmg+=7;if(S.energy<=0)dmg+=2;if(S.temp<35.5)dmg+=(35.5-S.temp)*4;if(S.temp>38.6)dmg+=(S.temp-38.6)*3;if(ill)dmg+=1.2;if(S.fever>0)dmg+=1.5;
if(dmg>0)S.health-=dmg*h;else if(S.food>35&&S.water>35&&S.energy>15&&!S.wound)S.health+=h;
S.food=clamp(S.food,0,100);S.water=clamp(S.water,0,100);S.energy=clamp(S.energy,0,100);S.health=clamp(S.health,0,100);
if(ill){S.ill=Math.max(0,S.ill-h);if(!S.ill)toast('Der Magen beruhigt sich wieder.')}
if(S.fever>0){S.fever=Math.max(0,S.fever-h);if(!S.fever)toast('Das Fieber sinkt.')}
if(S.wound>0){S.wound=Math.max(0,S.wound-h*(S.cleaned?1.5:1));if(!S.wound){S.cleaned=false;toast('Die Wunde ist verheilt.')}}
if(S.torch>0){S.torch=Math.max(0,S.torch-dm);if(!S.torch)toast('Deine Fackel ist erloschen.')}
for(const s of structs)if(s.t==='signal'&&s.burning){s.fuel-=dm*(storming()?6:S.rain?3:1);if(s.fuel<=0){s.burning=false;s.fuel=0;s.stage=0;refreshStruct(s);toast('Dein Signalfeuer ist heruntergebrannt. Für ein neues musst du den Holzstoß neu aufschichten.')}}
// Ohne Steinkreis (Abschnitt 2) brennt ein Feuer schneller herunter und hält Regen schlechter aus.
for(const s of structs)if(s.t==='fire'&&s.burning){const ring=s.stage>=2;s.fuel-=dm*(storming()&&!underRoof(s)?(ring?6:10):S.rain?(ring?2.5:5):(ring?1:1.6));if(s.fuel<=0){s.burning=false;s.fuel=0;refreshStruct(s);toast(S.rain?'Der Regen hat dein Feuer gelöscht.':'Dein Feuer ist heruntergebrannt.')}}
const h0=Math.floor(S.t/60);S.t+=dm;for(let hr=h0+1;hr<=Math.floor(S.t/60);hr++)hourly(hr);
warn('water',S.water<20,'Du hast starken Durst.');warn('food',S.food<15,'Dein Magen krampft vor Hunger.');warn('cold',S.temp<35.8,'Du zitterst. Deine Körpertemperatur sinkt.');warn('hot',S.temp>38.2&&!S.fever,'Dir ist heiß und schwindlig. Such Schatten und trink.');warn('tired',S.energy<12,'Du bist völlig erschöpft.');
if(S.health<=0){G.cause=mode==='swim'&&(S.energy<=0||storming())?'Ertrunken':S.water<=0?'Verdurstet':S.temp<35.5?'Unterkühlung':S.temp>38.6?(S.fever?'Fieber':'Hitzschlag'):S.food<=0?'Verhungert':ill?'Infektion':'Erschöpfung';gameOver()}}
function warn(k,c,msg){if(c&&!S.warn[k]){S.warn[k]=1;toast(msg)}else if(!c)S.warn[k]=0}
export function hourly(hr){
spoilHour();rescueHour();
stormHour();if(S.rain){if(S.t>=S.rainUntil){S.rain=false;toast('Der Regen hört auf.')}}else if(Math.random()<(hourOf(hr*60)>14?.09:.05)){S.rain=true;S.cloudy=true;S.rainUntil=S.t+60*(1+Math.floor(Math.random()*4));toast('Es fängt an zu regnen.')}else if(Math.random()<.15)S.cloudy=!S.cloudy;
for(const s of structs){if(!ready(s))continue;
 if(s.t==='trap'&&!s.caught&&Math.random()<(near(s.x,s.z,8,e=>e.t==='burrow').length?.045:.012)){s.caught=true;refreshStruct(s)}
 if(s.t==='fishtrap'&&s.fish<3&&Math.random()<.05){s.fish++;refreshStruct(s)}
 if(s.t==='rain'&&S.rain){s.water=Math.min(8,s.water+(storming()?3:2));refreshStruct(s)}}
if(storming())stormDamage();
if(S.wound>0&&!S.cleaned&&!S.fever&&Math.random()<.035){S.fever=30+Math.random()*30;toast('Die Wunde hat sich entzündet. Du bekommst Fieber.')}
if(hr%24===0)daily();if(hr%24===6){saveGame(true);updBest()}}
export function daily(){for(const i of modSet){const e=E[i],T=ET[e.t];if(e.res.cut&&Math.random()<1/30){delete e.res.cut;e.cr=undefined;markDirty(e)}for(const k in T.res){const[mx,rg]=T.res[k];if(e.res[k]<mx){const add=Math.floor(rg)+(Math.random()<rg%1?1:0);if(add){e.res[k]=Math.min(mx,e.res[k]+add);markDirty(e)}}}}}
export const survived=()=>S.t-8*60;
export function fmtDur(m){const d=Math.floor(m/1440),h=Math.floor(m%1440/60);return`${d} ${d===1?'Tag':'Tage'} und ${h} ${h===1?'Stunde':'Stunden'}`}
export function updBest(){const b=+store.get(BEST)||0;if(survived()>b)store.set(BEST,String(survived()))}
export function infect(p,src){if(S.ill>0||Math.random()>=p)return;S.ill=16+Math.random()*14;toast(`Dir wird übel. ${src} hat dir einen Magen-Darm-Infekt eingebracht.`)}
export function injure(p){if(!p||Math.random()>=p||S.dead)return;S.health=Math.max(1,S.health-8);if(!S.wound)toast('Du hast dich verletzt. Wasch die Wunde mit sauberem Wasser aus.');S.wound=72;S.cleaned=false}


// Verderbliche Nahrung (Phase 3): einmal pro Spielstunde, im Inventar und in jeder Vorratsablage.
function spoilHour(){
 const gone=expire(S.fresh,S.inv,S.t),names=Object.entries(gone).map(([k,n])=>n+'× '+IT[k].n);
 if(names.length)toast('Verdorben: '+names.join(', ')+'.');
 const ground=spoilPiles();if(ground.length)toast('Am Boden verdorben: '+ground.join(', ')+'.');
 for(const s of structs)if(s.t==='storage'&&s.fresh){syncFresh(s.fresh,s.inv,S.t,lifeOf);const g=expire(s.fresh,s.inv,S.t);if(Object.keys(g).length)toast('In der Vorratsablage ist etwas verdorben.')}
}

// Stürme (Phase 3): selten (etwa alle sieben Tage, nie am ersten Tag), zwei bis drei Stunden Vorwarnung,
// dann vier bis acht Stunden Starkregen und Wind. Abgedeckte Unterstände, gelöschte Feuer, Unterkühlung, fallende Nüsse.
export const storming=()=>!!(S&&S.storm&&S.storm.ph===2);
export const stormWarn=()=>!!(S&&S.storm&&S.storm.ph===1);
function stormHour(){
 const st=S.storm||(S.storm={ph:0,t0:0,t1:0});
 if(st.ph===0&&S.t>24*60&&Math.random()<.006){st.ph=1;st.gust=0;st.t0=S.t+120+Math.random()*60;st.t1=st.t0+240+Math.random()*240;S.cloudy=true;toast('Der Wind frischt auf. Im Osten türmen sich schwarze Wolken, ein Sturm zieht auf.')}
 else if(st.ph===1&&S.t>=st.t0){st.ph=2;S.rain=true;S.cloudy=true;S.rainUntil=st.t1;toast('Der Sturm ist da. Such Schutz.')}
 else if(st.ph===2){if(S.t>=st.t1){st.ph=0;toast('Der Sturm lässt nach.'+(structs.some(b=>(b.hp??100)<85&&b.stage>=1)?' Deine Bauten haben gelitten. Antippen und ausbessern, bevor der nächste kommt.':''))}else if(!underRoof()&&near(player.position.x,player.position.z,5,e=>e.t==='palm').length&&Math.random()<.04){injure(1);toast('Eine Kokosnuss ist dir auf die Schulter geschlagen.')}}
}

// Sturmschaden (abgemildert 2.12.2026 nach Timors Testrunde, vorher riss ein Treffer bis zu drei Abschnitte ab):
// Jeder Bau hat einen Zustand hp (100 = heil). Jede Sturmstunde nagt (100 − Stabilität) × 0,1 × Zufall 0,6 bis 1,4 daran.
// Fällt der Zustand auf 0, verliert der Bau seinen obersten Abschnitt und steht wieder bei 50. Dazu reißt höchstens eine
// Böe je Sturm (5 % pro Sturmstunde) einem Bau einen Abschnitt ab, wacklige Bauten trifft es eher. Die Hälfte des
// Materials liegt danach als Trümmer daneben, Bindungen sind hin. „Ausbessern“ stellt den Zustand wieder her.
function loseStage(s){const def=SD[s.t],i=s.stage-1,deb={};
 for(const[k,n]of Object.entries(def.stages[i].req))if(k!=='bindung')deb[k]=Math.ceil(n/2);
 for(const[k,n]of Object.entries(s.got))if(k!=='bindung')deb[k]=(deb[k]||0)+n;
 for(const[b,per]of BIND)if(s.gb&&s.gb[b])deb[b]=(deb[b]||0)+s.gb[b]*per;
 s.stage=i;s.got={};s.gb={};refreshStruct(s);
 for(const[k,n]of Object.entries(deb)){const a=Math.random()*6.283,x=s.x+Math.cos(a)*(def.r+1),z=s.z+Math.sin(a)*(def.r+1);if(n>0&&H(x,z)>.1)addPile(k,n,x,z)}
 return i===0?def.n+' ist eingestürzt':def.roof&&i===def.roof-1?def.n+' hat das Dach verloren':def.n+' verliert „'+def.stages[i].n+'“'}
function stormDamage(){const hit=[],cand=[];
 for(const s of structs){const def=SD[s.t];if(!def.stab||def.stab>=100||s.stage<1)continue;const v=stats(s,S.t);
  s.hp=Math.max(0,(s.hp??100)-(100-v.stab)*.1*(.6+Math.random()*.8));
  if(s.hp<=0){s.hp=50;hit.push(loseStage(s))}else cand.push([s,100-v.stab])}
 const st=S.storm;if(!st.gust&&cand.length&&Math.random()<.05){st.gust=1;let w=cand.reduce((a,c)=>a+c[1],0)*Math.random();for(const[s,k]of cand)if((w-=k)<=0){hit.push('Eine Böe: '+loseStage(s));break}}
 if(hit.length)toast('Der Sturm: '+hit.join(', ')+'.')}
