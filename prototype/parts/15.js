/* ================= Speichern ================= */
const b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)};
const unb64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
function saveGame(silent){if(!S||S.dead)return;S.px=player.position.x;S.pz=player.position.z;const data={v:2,S,mod:[...modSet].map(i=>[i,E[i].res]),st:structs.map(s=>({t:s.t,x:s.x,z:s.z,rot:s.rot,stage:s.stage,fuel:s.fuel,burning:s.burning,caught:s.caught,water:s.water,fish:s.fish,inv:s.inv})),ex:b64(explored)};const ok=store.set(SAVE,JSON.stringify(data));if(silent==='q')return ok;if(!silent)toast(ok?'Gespeichert.':'Speichern ist in diesem Browser nicht möglich.');else if(ok)toast('Der Morgen dämmert. Automatisch gespeichert.');return ok}
function resetWorld(){while(structs.length)removeStruct(structs[0]);for(const i of modSet){const e=E[i];for(const k in ET[e.t].res)e.res[k]=ET[e.t].res[k][0]}modSet=new Set();explored=new Uint8Array(MAPN*MAPN)}
function loadGame(){let d;try{d=JSON.parse(store.get(SAVE))}catch(e){}if(!d||!d.S){toast('Kein Spielstand gefunden.');return false}resetWorld();S=d.S;S.warn=S.warn||{};for(const[i,r]of d.mod||[])if(E[i]){E[i].res=r;modSet.add(i)}(d.st||[]).forEach(makeStruct);try{if(d.ex){const a=unb64(d.ex);if(a.length===explored.length)explored=a}}catch(e){}player.position.set(S.px,H(S.px,S.pz),S.pz);camT.copy(player.position);rebuildAll();startGame();toast('Spielstand geladen.');return true}
function newGame(){resetWorld();S=freshState();player.position.set(S.px,H(S.px,S.pz),S.pz);player.rotation.y=Math.atan2(-SPAWN.x,-SPAWN.z);camT.copy(player.position);yaw=Math.atan2(SPAWN.x,SPAWN.z);rebuildAll();startGame();toast('Du wachst am Strand auf. Durchnässt, mit nichts als einem Messer.')}
function startGame(){document.body.classList.remove('pre');paused=false;act=null;$('#act').hidden=true;$('#intro').hidden=true;$('#over').hidden=true;$('#pause').hidden=true;$('#pz').textContent='II';closeSheet();cancelPlace();moveTo=null;pending=null}
function gameOver(){S.dead=true;act=null;$('#act').hidden=true;closeSheet();cancelPlace();updBest();store.del(SAVE);$('#ov-t').textContent=cause;$('#ov-p').textContent='Du hast '+fmtDur(survived())+' auf der Insel überlebt.';$('#ov-b').textContent='Bester Lauf: '+fmtDur(+store.get(BEST)||0);$('#over').hidden=false}
function setPause(v){if(!S||S.dead)return;paused=v;if(v){closeSheet();for(const k in keys)keys[k]=0;renderSpd()}$('#pause').hidden=!v;$('#pz').textContent=v?'▶':'II'}
function renderQ(){$('#gq').innerHTML=Object.keys(QS).map(q=>`<button class="btn${q===quality?' on':''}" data-q="${q}">${QN[q]}<small>${q==='hoch'?'Schatten, Bloom, weite Sicht':q==='mittel'?'Schatten, mittlere Sicht':'Ohne Schatten, kurze Sicht'}</small></button>`).join('')}
$('#gq').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.q===quality)return;store.set(QK,b.dataset.q);if(S&&!S.dead&&saveGame('q'))store.set(AUTO,'1');location.reload()});
function renderSpd(){renderQ();$('#spd').innerHTML=SPEEDS.map(([v,n,d])=>`<button class="btn${v===speed?' on':''}" data-v="${v}">${n}<small>${d}</small></button>`).join('')}
$('#spd').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;speed=+b.dataset.v;store.set(SPD,String(speed));renderSpd()});
$('#pz').onclick=()=>setPause(!paused);$('#pz-go').onclick=()=>setPause(false);$('#pz-save').onclick=()=>saveGame();
$('#run').onclick=()=>{ENV.run=!ENV.run;$('#run').classList.toggle('on',ENV.run)};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S&&!S.dead&&!paused)setPause(true)});
$('#go-new').onclick=newGame;$('#go-load').onclick=loadGame;$('#ov-new').onclick=newGame;

