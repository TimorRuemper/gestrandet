// Pause, Zeitfluss, Grafikstufe, Knöpfe am Rand. Aus dem Prototyp (Teil 15).
import { $, store } from '../core/util.js';
import { QS, QN, QK, AUTO, SPD, MODEK, quality, NO_AUTOPAUSE } from '../config.js';
import { S, G, ENV, SPEEDS, modePref } from '../game/state.js';
import { saveGame, newGame, loadGame } from '../game/save.js';
import { closeSheet } from './sheets.js';
import { keys } from '../input/controls.js';
import { initAudio, pauseAudio, setSound, soundOn } from '../render/audio.js';
import { fps } from '../loop.js';

// Technikzeile im Pausemenü: Schnittstelle, Bildrate, Grafikstufe, Auflösung. Zum Ablesen beim Gerätetest.
function renderTech(){const g=$('#gpu'),c=$('#c');if(!g.dataset.base)return;g.textContent=g.dataset.base+' · '+(fps?Math.round(fps)+' Bilder/s':'Bildrate noch unbekannt')+' · Grafik '+QN[quality]+' · '+c.width+'×'+c.height+' Pixel'}

export function setPause(v){if(!S||S.dead)return;G.paused=v;pauseAudio(v);if(v){closeSheet();for(const k in keys)keys[k]=0;renderSpd()}$('#pause').hidden=!v;if(v)renderTech();$('#pz').textContent=v?'▶':'II'}
export function renderQ(){$('#gq').innerHTML=Object.keys(QS).map(q=>`<button class="btn${q===quality?' on':''}" data-q="${q}">${QN[q]}<small>${q==='hoch'?'Schatten, Bloom, weite Sicht':q==='mittel'?'Schatten, mittlere Sicht':'Ohne Schatten, kurze Sicht'}</small></button>`).join('')}
$('#gq').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.q===quality)return;store.set(QK,b.dataset.q);if(S&&!S.dead&&saveGame('q'))store.set(AUTO,'1');location.reload()});
export function renderSpd(){renderQ();$('#spd').innerHTML=SPEEDS.map(([v,n,d])=>`<button class="btn${v===G.speed?' on':''}" data-v="${v}">${n}<small>${d}</small></button>`).join('')}
$('#spd').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;G.speed=+b.dataset.v;store.set(SPD,String(G.speed));renderSpd()});
$('#pz').onclick=()=>setPause(!G.paused);$('#pz-go').onclick=()=>setPause(false);$('#pz-save').onclick=()=>saveGame();
$('#run').onclick=()=>{ENV.run=!ENV.run;$('#run').classList.toggle('on',ENV.run)};
document.addEventListener('visibilitychange',()=>{if(NO_AUTOPAUSE)return;if(document.hidden&&S&&!S.dead&&!G.paused)setPause(true)});
$('#go-new').onclick=()=>{initAudio();newGame()};$('#go-load').onclick=()=>{initAudio();loadGame()};$('#ov-new').onclick=()=>{initAudio();newGame()};

// Spielziel auf dem Startbildschirm (Phase 3). Die Wahl gilt für das nächste neue Spiel und bleibt gespeichert.
function renderModes(){const m=modePref();$('#modes').innerHTML=[['endlos','Überleben','So lange durchhalten wie möglich'],['rettung','Gerettet werden','Signalfeuer bauen und auf ein Schiff hoffen']].map(([v,n,d])=>`<button class="btn${v===m?' on':''}" role="radio" aria-checked="${v===m}" data-m="${v}">${n}<small>${d}</small></button>`).join('')}
$('#modes').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;store.set(MODEK,b.dataset.m);renderModes()});
renderModes();

// Ton an/aus (Phase 3), gespeichert.
const renderSnd=()=>{const b=$('#pz-snd');b.textContent=soundOn?'Ton an':'Ton aus';b.setAttribute('aria-pressed',String(soundOn))};
$('#pz-snd').onclick=()=>{initAudio();setSound(!soundOn);renderSnd()};renderSnd();
