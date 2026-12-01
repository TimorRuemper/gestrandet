// Pause, Zeitfluss, Grafikstufe, Knöpfe am Rand. Aus dem Prototyp (Teil 15).
import { $, store } from '../core/util.js';
import { QS, QN, QK, AUTO, SPD, quality, NO_AUTOPAUSE } from '../config.js';
import { S, G, ENV, SPEEDS } from '../game/state.js';
import { saveGame, newGame, loadGame } from '../game/save.js';
import { closeSheet } from './sheets.js';
import { keys } from '../input/controls.js';

export function setPause(v){if(!S||S.dead)return;G.paused=v;if(v){closeSheet();for(const k in keys)keys[k]=0;renderSpd()}$('#pause').hidden=!v;$('#pz').textContent=v?'▶':'II'}
export function renderQ(){$('#gq').innerHTML=Object.keys(QS).map(q=>`<button class="btn${q===quality?' on':''}" data-q="${q}">${QN[q]}<small>${q==='hoch'?'Schatten, Bloom, weite Sicht':q==='mittel'?'Schatten, mittlere Sicht':'Ohne Schatten, kurze Sicht'}</small></button>`).join('')}
$('#gq').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.q===quality)return;store.set(QK,b.dataset.q);if(S&&!S.dead&&saveGame('q'))store.set(AUTO,'1');location.reload()});
export function renderSpd(){renderQ();$('#spd').innerHTML=SPEEDS.map(([v,n,d])=>`<button class="btn${v===G.speed?' on':''}" data-v="${v}">${n}<small>${d}</small></button>`).join('')}
$('#spd').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;G.speed=+b.dataset.v;store.set(SPD,String(G.speed));renderSpd()});
$('#pz').onclick=()=>setPause(!G.paused);$('#pz-go').onclick=()=>setPause(false);$('#pz-save').onclick=()=>saveGame();
$('#run').onclick=()=>{ENV.run=!ENV.run;$('#run').classList.toggle('on',ENV.run)};
document.addEventListener('visibilitychange',()=>{if(NO_AUTOPAUSE)return;if(document.hidden&&S&&!S.dead&&!G.paused)setPause(true)});
$('#go-new').onclick=newGame;$('#go-load').onclick=loadGame;$('#ov-new').onclick=newGame;
