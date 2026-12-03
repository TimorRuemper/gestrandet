// Speichern, Laden, neues Spiel, Spielende. Format und Schlüssel wie im Prototyp (gestrandet_save_v2), alte Stände laden weiter.
// Neu: wn (Anzahl der Inselobjekte) im Stand. Ändert sich die Weltgenerierung je, lehnt loadGame unpassende Stände ab,
// statt Ressourcen an falsche Objekte zu hängen.
import { $, store } from '../core/util.js';
import { standPos } from './pose.js';
import { SAVE, BEST, RESC } from '../config.js';
import { H } from '../world/terrain.js';
import { E, SPAWN } from '../world/generate.js';
import { ET } from '../world/types.js';
import { S, setS, G, modSet, explored, freshState, modePref } from './state.js';
import { IT, lifeOf } from './items.js';
import { rebuildPiles } from './drops.js';
import { syncFresh } from './fresh.js';
import { mountRaft, raftIndex } from './swim.js';
import { structs, makeStruct, removeStruct } from './structures.js';
import { player } from './player.js';
import { updBest, fmtDur, survived } from './simulate.js';
import { rebuildAll } from '../render/chunks.js';
import { camT } from '../input/camera.js';
import { toast } from '../ui/hud.js';
import { closeSheet } from '../ui/sheets.js';
import { cancelPlace } from '../ui/place.js';

const b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)};
const unb64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
export function saveGame(silent){if(!S||S.dead)return;S.raftAt=raftIndex();S.px=standPos().x;S.pz=standPos().z;const data={v:2,wn:E.length,S,mod:[...modSet].map(i=>[i,E[i].res]),bv:2,st:structs.map(s=>({t:s.t,x:s.x,z:s.z,rot:s.rot,stage:s.stage,got:s.got,th:s.th,fuel:s.fuel,burning:s.burning,caught:s.caught,water:s.water,fish:s.fish,inv:s.inv,fresh:s.fresh,gb:s.gb,bq:s.bq,hp:s.hp})),ex:b64(explored)};const ok=store.set(SAVE,JSON.stringify(data));if(silent==='q')return ok;if(!silent)toast(ok?'Gespeichert.':'Speichern ist in diesem Browser nicht möglich.');else if(ok)toast('Der Morgen dämmert. Automatisch gespeichert.');return ok}
// Stände vor dem 2.12.2026 (ohne bv): Biegsame Äste werden zu Ästen, die Feuerstelle hatte einen Abschnitt
// (Steinkreis mit Ästen), jetzt zwei (Äste, dann Steinkreis). Unbekanntes fliegt aus dem Inventar.
function migrate(d){const fix=inv=>{if(!inv)return;if(inv.biegeast){inv.ast=(inv.ast||0)+inv.biegeast;delete inv.biegeast}for(const k of Object.keys(inv))if(!IT[k])delete inv[k]};
 fix(S.inv);for(const st of d.st||[]){fix(st.inv);if(!d.bv&&st.t==='fire'&&st.stage>=1)st.stage=2;if(st.th==null)st.th=S.t}}
export function resetWorld(){G.raft=null;while(structs.length)removeStruct(structs[0]);for(const i of modSet){const e=E[i];for(const k in ET[e.t].res)e.res[k]=ET[e.t].res[k][0];if(e.res.cut){delete e.res.cut;e.cr=undefined}}modSet.clear();explored.fill(0)}
export function loadGame(){let d;try{d=JSON.parse(store.get(SAVE))}catch(e){/* kaputter Stand: wird direkt darunter als "kein Spielstand" gemeldet */}if(!d||!d.S){toast('Kein Spielstand gefunden.');return false}if(d.wn&&d.wn!==E.length){toast('Dieser Spielstand gehört zu einer anderen Version der Insel und kann nicht geladen werden.');return false}resetWorld();setS(d.S);S.warn=S.warn||{};S.fresh=S.fresh||{};S.mode=S.mode||'endlos';S.storm=S.storm||{ph:0,t0:0,t1:0};S.drops=S.drops||[];if(!S.flags)S.flags=S.t>2*1440?{drank:1,fire:1}:{};migrate(d);syncFresh(S.fresh,S.inv,S.t,lifeOf);for(const[i,r]of d.mod||[])if(E[i]){E[i].res=r;modSet.add(i)}(d.st||[]).forEach(makeStruct);rebuildPiles();try{if(d.ex){const a=unb64(d.ex);if(a.length===explored.length)explored.set(a)}}catch(e){/* Karte bleibt dann verdeckt, der Stand lädt trotzdem */}player.position.set(S.px,H(S.px,S.pz),S.pz);if(S.raftAt>=0&&structs[S.raftAt]&&structs[S.raftAt].t==='raft')mountRaft(structs[S.raftAt]);camT.copy(player.position);rebuildAll();startGame();toast('Spielstand geladen.');return true}
export function newGame(){resetWorld();setS(freshState(modePref()));rebuildPiles();player.position.set(S.px,H(S.px,S.pz),S.pz);player.rotation.y=Math.atan2(-SPAWN.x,-SPAWN.z);camT.copy(player.position);G.yaw=Math.atan2(SPAWN.x,SPAWN.z);rebuildAll();startGame();toast('Du wachst am Strand auf. Durchnässt, mit nichts als einem Messer.')}
export function startGame(){document.body.classList.remove('pre');G.paused=false;G.act=null;$('#act').hidden=true;$('#intro').hidden=true;$('#over').hidden=true;$('#pause').hidden=true;$('#pz').textContent='II';closeSheet();cancelPlace();G.moveTo=null;G.pending=null}
export function gameOver(){S.dead=true;G.act=null;$('#act').hidden=true;closeSheet();cancelPlace();updBest();store.del(SAVE);$('#ov-t').textContent=G.cause;$('#ov-p').textContent='Du hast '+fmtDur(survived())+' auf der Insel überlebt.';$('#ov-b').textContent='Bester Lauf: '+fmtDur(+store.get(BEST)||0);$('#over').hidden=false}

// Migrationspfad: Spielstände liegen im localStorage und damit pro Adresse (file://, localhost, GitHub Pages).
// Export und Import tragen einen Stand zwischen Adressen und Geräten, auch aus dem alten Prototyp (siehe README).
export function exportSave() {
  if (S && !S.dead) saveGame('q');
  const raw = store.get(SAVE);
  if (!raw) { toast('Es gibt noch keinen Spielstand zum Exportieren.'); return }
  let day = 1; try { day = Math.floor(JSON.parse(raw).S.t / 1440) + 1 } catch (e) { /* Name ohne Tag ist auch in Ordnung */ }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  a.download = `gestrandet-tag-${day}.json`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast('Spielstand als Datei exportiert.');
}
export function importSave() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    let d = null; try { d = JSON.parse(await f.text()) } catch (e) { d = null }
    if (!d || !d.S || typeof d.S.t !== 'number') { toast('Diese Datei ist kein Spielstand von Gestrandet.'); return }
    if (d.wn && d.wn !== E.length) { toast('Dieser Spielstand gehört zu einer anderen Version der Insel und kann nicht geladen werden.'); return }
    if (!store.set(SAVE, JSON.stringify(d))) { toast('Speichern ist in diesem Browser nicht möglich.'); return }
    closeSheet(); loadGame();
  };
  inp.click();
}

// Rettungs-Modus gewonnen: Stand löschen wie beim Tod, schnellste Rettung merken.
export function winGame(){S.dead=true;G.act=null;$('#act').hidden=true;closeSheet();cancelPlace();store.del(SAVE);const b=+store.get(RESC)||0;if(!b||survived()<b)store.set(RESC,String(survived()));
$('#ov-t').textContent='Gerettet';$('#ov-p').textContent='Die Besatzung hat den Rauch deines Signalfeuers gesehen, ein Beiboot holt dich vom Strand. Du warst '+fmtDur(survived())+' auf der Insel.';$('#ov-b').textContent='Schnellste Rettung: '+fmtDur(+store.get(RESC));$('#over').hidden=false}
