// Spielzustand und Sitzungsvariablen.
// S ist der speicherbare Zustand (Werte, Inventar, Zeit). Andere Module lesen S als Live-Binding, gesetzt wird nur über setS.
// G hält Sitzungswerte, die mehrere Module ändern (laufende Arbeit, Pause, Kamera, Laufziel).
import { store } from '../core/util.js';
import { SPD, MODEK } from '../config.js';
import { IT, lifeOf, BIND } from './items.js';
import { addFresh, takeFresh } from './fresh.js';
import { player } from './player.js';
import { SPAWN } from '../world/generate.js';

export const modePref = () => store.get(MODEK) === 'rettung' ? 'rettung' : 'endlos';
export let S = null;
export const setS = v => { S = v };
export const G = { act: null, paused: false, speed: [1, 2, 3, 4].includes(+store.get(SPD)) ? +store.get(SPD) : 1, cause: '', moveTo: null, pending: null, placing: null, ctxBrush: null, raft: null, ctxRaft: false, yaw: 0, pitch: .45, zoom: 1 };
export const ENV = { wade: false, swim: false, brush: false, run: false, shade: false };
// Zeitfluss: kleine Stufen, weil die Figur proportional schneller läuft (Hauptschleife).
export const SPEEDS=[[1,'Echtzeit','1 Spieltag dauert 24 Stunden'],[2,'2-fach','1 Spieltag dauert 12 Stunden, Laufen doppelt so schnell'],[3,'3-fach','1 Spieltag dauert 8 Stunden, Laufen dreifach'],[4,'4-fach','1 Spieltag dauert 6 Stunden, Laufen vierfach']];
// Karte: aufgedeckte Felder (Fog of War), und welche Objekte der Spieler verändert hat (nur die werden gespeichert).
export const MAPN=150,MAPW=1200;export const explored=new Uint8Array(MAPN*MAPN),modSet=new Set();
export function freshState(mode='endlos'){return{t:8*60,food:70,water:55,energy:85,health:100,temp:36.4,wet:80,ill:0,fever:0,wound:0,cleaned:false,torch:0,inv:{messer:1},rain:false,rainUntil:0,cloudy:false,px:SPAWN.x,pz:SPAWN.z,warn:{},fresh:{},mode,storm:{ph:0,t0:0,t1:0},drops:[],flags:{}}}
// Vorrat eines Materials. „bindung“ zählt Lianen, Schnüre und Faserpaare zusammen (BIND in items.js).
export const invN=k=>k==='bindung'?BIND.reduce((a,[b,per])=>a+Math.floor((S.inv[b]||0)/per),0):(S.inv[k]||0);
export const have=req=>Object.entries(req||{}).every(([k,v])=>invN(k)>=v);
const takeOne=(k,v)=>{S.inv[k]-=v;takeFresh(S.fresh,k,v);if(S.inv[k]<=0)delete S.inv[k]};
// Bindungen aus der Tasche: erst Lianen, dann Schnur, dann Fasern. Gibt zurück, wie viele Bindungen je Material.
export const takeBind=n=>{const used={};for(const[b,per]of BIND){const q=Math.min(n,Math.floor((S.inv[b]||0)/per));if(q>0){takeOne(b,q*per);used[b]=q;n-=q}}return used};
export const take=req=>{for(const[k,v]of Object.entries(req||{})){if(v<=0)continue;if(k==='bindung')takeBind(v);else takeOne(k,v)}};
export const give=(k,n=1)=>{S.inv[k]=(S.inv[k]||0)+n;addFresh(S.fresh,k,n,S.t,lifeOf(k))};
export const wt=()=>Object.entries(S.inv).reduce((a,[k,n])=>a+(IT[k]?IT[k].w*n:0),0),cap=()=>15+(S.inv.korb?10:0);
export const hourOf=t=>(t%1440)/60,dayOf=t=>Math.floor(t/1440)+1;
export const fmtT=t=>{const m=Math.floor(t%1440);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
export const isDay=()=>{const h=hourOf(S.t);return h>6.2&&h<18.6};
export const ppos=()=>({x:player.position.x,z:player.position.z}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function touch(e){modSet.add(e.i)}
