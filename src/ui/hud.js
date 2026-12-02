// Werte-Anzeige oben und Meldungen. Aus dem Prototyp (Teil 12).
import { $ } from '../core/util.js';
import { S, G, ENV, wt, cap, dayOf, fmtT, isDay } from '../game/state.js';
import { airTemp, nearFire, underRoof } from '../game/simulate.js';
import { fmt1 } from './sheets.js';
import { shipInSight } from '../game/rescue.js';
import { updGoal } from './goal.js';

export function toast(msg){const t=document.createElement('div');t.className='toast';t.textContent=msg;const box=$('#toasts');box.appendChild(t);while(box.children.length>4)box.firstChild.remove();setTimeout(()=>{t.style.opacity=0;setTimeout(()=>t.remove(),700)},5200)}
export function hud(){$('#day').textContent='Tag '+dayOf(S.t);$('#time').textContent=fmtT(S.t)+' · '+(G.speed===1?'Echtzeit':G.speed+'×');$('#wx').textContent=S.rain?'Regen':S.cloudy?'Bewölkt':isDay()?'Sonnig':'Klar';
for(const[k,id]of[['food','b-food'],['water','b-water'],['energy','b-energy'],['health','b-health']]){const el=$('#'+id);el.querySelector('em').style.width=S[k]+'%';el.querySelector('b').textContent=Math.round(S[k]);el.classList.toggle('low',S[k]<25)}
$('#temp').textContent=fmt1(S.temp)+' °C';$('#wet').textContent=Math.round(S.wet)+' %';$('#air').textContent=Math.round(airTemp())+' °C';
const c=[];if(S.ill>0)c.push(['Magen-Darm-Infekt','bad']);if(S.fever>0)c.push(['Fieber','bad']);if(S.wound>0)c.push([S.cleaned?'Wunde, sauber':'Offene Wunde','bad']);if(S.temp<35.5)c.push(['Unterkühlung','bad']);else if(S.temp<36.3)c.push(['Frierst','bad']);if(S.temp>38.2&&!S.fever)c.push(['Überhitzt','bad']);if(S.wet>60)c.push(['Durchnässt','bad']);if(wt()>cap())c.push(['Überladen','bad']);if(ENV.brush)c.push(['Dickicht','bad']);if(ENV.swim)c.push(['Schwimmst','bad']);else if(ENV.wade)c.push(['Im Wasser','bad']);if(G.raft)c.push(['Auf dem Floß','good']);if(shipInSight())c.push(['Schiff in Sicht','good']);if(nearFire())c.push(['Am Feuer','good']);if(underRoof())c.push(['Unter Dach','good']);if(S.torch>0)c.push(['Fackel','good']);if(ENV.run)c.push(['Rennen','good']);
if(G.act&&G.act.mode==='rest')c.push(['Ruhst aus','good']);updGoal();
const key=c.map(x=>x[0]).join();if(key!==hud.k){hud.k=key;$('#chips').innerHTML=c.map(([t,k])=>`<span class="chip ${k}">${t}</span>`).join('')}}
