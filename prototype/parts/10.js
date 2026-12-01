/* ================= Zustand, Simulation ================= */
let S,cause='';const ENV={wade:false,brush:false,run:false,shade:false};
const SPEEDS=[[1,'Echtzeit','1 Spieltag dauert 24 Stunden'],[6,'6-fach','1 Spieltag dauert 4 Stunden'],[12,'12-fach','1 Spieltag dauert 2 Stunden'],[30,'30-fach','1 Spieltag dauert 48 Minuten']];
let speed=+store.get(SPD)||1,paused=false;
const MAPN=150,MAPW=1200;let explored=new Uint8Array(MAPN*MAPN),modSet=new Set();
function freshState(){return{t:8*60,food:70,water:55,energy:85,health:100,temp:36.4,wet:80,ill:0,fever:0,wound:0,cleaned:false,torch:0,inv:{messer:1},rain:false,rainUntil:0,cloudy:false,px:SPAWN.x,pz:SPAWN.z,warn:{}}}
const have=req=>Object.entries(req||{}).every(([k,v])=>(S.inv[k]||0)>=v);
const take=req=>{for(const[k,v]of Object.entries(req||{})){if(v<=0)continue;S.inv[k]-=v;if(S.inv[k]<=0)delete S.inv[k]}};
const give=(k,n=1)=>{S.inv[k]=(S.inv[k]||0)+n};
const wt=()=>Object.entries(S.inv).reduce((a,[k,n])=>a+(IT[k]?IT[k].w*n:0),0),cap=()=>15+(S.inv.korb?10:0);
const hourOf=t=>(t%1440)/60,dayOf=t=>Math.floor(t/1440)+1;
const fmtT=t=>{const m=Math.floor(t%1440);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const isDay=()=>{const h=hourOf(S.t);return h>6.2&&h<18.6};
const ppos=()=>({x:player.position.x,z:player.position.z}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const airTemp=()=>27.5+3.5*Math.cos((hourOf(S.t)-14)/24*Math.PI*2)-(S.rain?3.5:S.cloudy?1:0)-Math.max(0,H(player.position.x,player.position.z))*.0065;
const nearFire=(p=ppos())=>structs.some(s=>s.t==='fire'&&s.burning&&dist(s,p)<4.5);
const nearWind=(p=ppos())=>structs.some(s=>s.t==='windbreak'&&done(s)&&dist(s,p)<3.5);
const underRoof=(p=ppos())=>structs.some(s=>SD[s.t].roof&&s.stage>=SD[s.t].roof&&dist(s,p)<(s.t==='hut'?1.9:1.5));
const bedHere=(p=ppos())=>structs.some(s=>SD[s.t].bed&&s.stage>=SD[s.t].bed&&dist(s,p)<(s.t==='hut'?1.9:1.4));
const warmBonus=(p=ppos())=>{let b=0;for(const s of structs)if(SD[s.t].warm&&s.stage>=SD[s.t].roof&&dist(s,p)<(s.t==='hut'?1.9:1.5))b=Math.max(b,SD[s.t].warm);return b};
const inHut=(p=ppos())=>structs.find(s=>s.t==='hut'&&s.stage>=3&&dist(s,p)<1.6);
function touch(e){modSet.add(e.i)}
function simulate(dm,mode){if(dm<=0||!S||S.dead)return;const h=dm/60,air=airTemp(),p=ppos(),roof=underRoof(p),fire=nearFire(p),run=mode==='walk'&&ENV.run;
if(ENV.wade)S.wet=Math.min(100,S.wet+300*h);else if(S.rain&&!roof)S.wet=Math.min(100,S.wet+38*h);else S.wet=Math.max(0,S.wet-(fire?50:(isDay()&&!S.cloudy&&!S.rain&&!ENV.shade?16:7))*h);
const eff=air-S.wet*.09+(fire?11:0)+(fire&&nearWind(p)?3:0)+warmBonus(p)-(mode==='sleep'&&!bedHere(p)?2:0);
let target=eff>=23?37:37-(23-eff)*.3;if(air>28.5&&isDay()&&!ENV.shade&&!S.rain&&!roof&&mode!=='sleep')target+=(S.water<30?1.2:.35)*(run?1.6:1);if(S.fever>0)target=Math.max(target,38.9);
S.temp+=clamp(target-S.temp,-.9*h,.9*h);
const k=mode==='action'?1.6:mode==='walk'?(run?2.6:1.3):mode==='sleep'?.6:1,ill=S.ill>0,over=wt()>cap();
S.food-=1.25*k*(ill?1.5:1)*h;let wr=2.4*(run?1.8:k);if(air>27&&isDay()&&!S.rain&&!roof&&!ENV.shade)wr*=1.35;if(ill)wr*=2;if(S.fever>0)wr*=1.4;S.water-=wr*h;
if(mode==='sleep')S.energy+=(bedHere(p)?14:roof?11:8)*h;else S.energy-=4.2*k*(over?1.5:1)*(ENV.brush&&mode==='walk'?1.6:1)*h;
let dmg=0;if(S.food<=0)dmg+=2.5;if(S.water<=0)dmg+=7;if(S.energy<=0)dmg+=2;if(S.temp<35.5)dmg+=(35.5-S.temp)*4;if(S.temp>38.6)dmg+=(S.temp-38.6)*3;if(ill)dmg+=1.2;if(S.fever>0)dmg+=1.5;
if(dmg>0)S.health-=dmg*h;else if(S.food>35&&S.water>35&&S.energy>15&&!S.wound)S.health+=h;
S.food=clamp(S.food,0,100);S.water=clamp(S.water,0,100);S.energy=clamp(S.energy,0,100);S.health=clamp(S.health,0,100);
if(ill){S.ill=Math.max(0,S.ill-h);if(!S.ill)toast('Der Magen beruhigt sich wieder.')}
if(S.fever>0){S.fever=Math.max(0,S.fever-h);if(!S.fever)toast('Das Fieber sinkt.')}
if(S.wound>0){S.wound=Math.max(0,S.wound-h*(S.cleaned?1.5:1));if(!S.wound){S.cleaned=false;toast('Die Wunde ist verheilt.')}}
if(S.torch>0){S.torch=Math.max(0,S.torch-dm);if(!S.torch)toast('Deine Fackel ist erloschen.')}
for(const s of structs)if(s.t==='fire'&&s.burning){s.fuel-=dm*(S.rain?2.5:1);if(s.fuel<=0){s.burning=false;s.fuel=0;refreshStruct(s);toast(S.rain?'Der Regen hat dein Feuer gelöscht.':'Dein Feuer ist heruntergebrannt.')}}
const h0=Math.floor(S.t/60);S.t+=dm;for(let hr=h0+1;hr<=Math.floor(S.t/60);hr++)hourly(hr);
warn('water',S.water<20,'Du hast starken Durst.');warn('food',S.food<15,'Dein Magen krampft vor Hunger.');warn('cold',S.temp<35.8,'Du zitterst. Deine Körpertemperatur sinkt.');warn('hot',S.temp>38.2&&!S.fever,'Dir ist heiß und schwindlig. Such Schatten und trink.');warn('tired',S.energy<12,'Du bist völlig erschöpft.');
if(S.health<=0){cause=S.water<=0?'Verdurstet':S.temp<35.5?'Unterkühlung':S.temp>38.6?(S.fever?'Fieber':'Hitzschlag'):S.food<=0?'Verhungert':ill?'Infektion':'Erschöpfung';gameOver()}}
function warn(k,c,msg){if(c&&!S.warn[k]){S.warn[k]=1;toast(msg)}else if(!c)S.warn[k]=0}
function hourly(hr){
if(S.rain){if(S.t>=S.rainUntil){S.rain=false;toast('Der Regen hört auf.')}}else if(Math.random()<(hourOf(hr*60)>14?.09:.05)){S.rain=true;S.cloudy=true;S.rainUntil=S.t+60*(1+Math.floor(Math.random()*4));toast('Es fängt an zu regnen.')}else if(Math.random()<.15)S.cloudy=!S.cloudy;
for(const s of structs){if(!done(s))continue;
 if(s.t==='trap'&&!s.caught&&Math.random()<(near(s.x,s.z,8,e=>e.t==='burrow').length?.045:.012)){s.caught=true;refreshStruct(s)}
 if(s.t==='fishtrap'&&s.fish<3&&Math.random()<.05){s.fish++;refreshStruct(s)}
 if(s.t==='rain'&&S.rain){s.water=Math.min(8,s.water+2);refreshStruct(s)}}
if(S.wound>0&&!S.cleaned&&!S.fever&&Math.random()<.035){S.fever=30+Math.random()*30;toast('Die Wunde hat sich entzündet. Du bekommst Fieber.')}
if(hr%24===0)daily();if(hr%24===6){saveGame(true);updBest()}}
function daily(){for(const i of modSet){const e=E[i],T=ET[e.t];for(const k in T.res){const[mx,rg]=T.res[k];if(e.res[k]<mx){const add=Math.floor(rg)+(Math.random()<rg%1?1:0);if(add){e.res[k]=Math.min(mx,e.res[k]+add);markDirty(e)}}}}}
const survived=()=>S.t-8*60;
function fmtDur(m){const d=Math.floor(m/1440),h=Math.floor(m%1440/60);return`${d} ${d===1?'Tag':'Tage'} und ${h} ${h===1?'Stunde':'Stunden'}`}
function updBest(){const b=+store.get(BEST)||0;if(survived()>b)store.set(BEST,String(survived()))}
function infect(p,src){if(S.ill>0||Math.random()>=p)return;S.ill=16+Math.random()*14;toast(`Dir wird übel. ${src} hat dir einen Magen-Darm-Infekt eingebracht.`)}
function injure(p){if(!p||Math.random()>=p||S.dead)return;S.health=Math.max(1,S.health-8);if(!S.wound)toast('Du hast dich verletzt. Wasch die Wunde mit sauberem Wasser aus.');S.wound=72;S.cleaned=false}

