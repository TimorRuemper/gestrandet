// Steuerung: Tippen/Klicken zum Laufen und Arbeiten, Ziehen dreht die Kamera, Zwei-Finger-Zoom, Tastatur. Aus dem Prototyp (Teil 16).
import * as THREE from 'three/webgpu';
import { $, clamp } from '../core/util.js';
import { near } from '../world/generate.js';
import { ET } from '../world/types.js';
import { camera } from '../render/renderer.js';
import { TX } from '../render/textures.js';
import { markTarget, highlight } from '../render/select.js';
import { chunks } from '../render/chunks.js';
import { streamMesh, lake, sea } from '../render/water.js';
import { S, G, ENV, ppos, dist } from '../game/state.js';
import { SD, structs } from '../game/structures.js';
import { piles } from '../game/drops.js';
import { player, crabs } from '../game/player.js';
import { animals } from '../game/fauna.js';
import { dismountRaft } from '../game/swim.js';
import { EA } from '../game/actions.js';
import { closeSheet, openObj } from '../ui/sheets.js';
import { cancelPlace } from '../ui/place.js';
import { openMap } from '../ui/map.js';
import { setPause } from '../ui/pause.js';

const canvas = $('#c');
export const keys = {};
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
function entFromHit(h){const r=h.object.userData.ranges,vi=h.faceIndex*3;let lo=0,hi=r.length-1;while(lo<=hi){const m=(lo+hi)>>1;if(vi<r[m][0])hi=m-1;else if(vi>=r[m][1])lo=m+1;else return r[m][2]}return null}
// Treffer auf durchsichtigen Stellen der Blattkarten (Palmwedel, Laub) zählen nicht: Die Karten sind Rechtecke,
// sichtbar ist nur, was der Alpha-Test im Shader stehen lässt. Ohne diese Prüfung landete ein Tipp auf den Boden
// unter einer Krone bei der Palme. Kronen hoch über dem Boden sind ebenfalls nicht wählbar (Stamm oder Busch antippen).
let atlasA=null;
function opaqueAt(uv){if(!uv)return true;if(!atlasA){const c=TX.atlas.image;atlasA={d:c.getContext('2d').getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height}}
 const x=Math.min(atlasA.w-1,Math.max(0,Math.floor(uv.x*atlasA.w))),y=Math.min(atlasA.h-1,Math.max(0,Math.floor((1-uv.y)*atlasA.h)));return atlasA.d[(y*atlasA.w+x)*4+3]>115}
export function pick(cx,cy){const rc=canvas.getBoundingClientRect();ndc.set((cx-rc.left)/rc.width*2-1,-(cy-rc.top)/rc.height*2+1);ray.setFromCamera(ndc,camera);const pp=player.position;let best=null,bd=1e9;
const sh=ray.intersectObjects([...structs.map(s=>s.g),...piles.map(o=>o.g)],true).find(h=>h.object.visible&&h.object.parent.visible);if(sh){let o=sh.object;while(!o.userData.obj)o=o.parent;best={obj:o.userData.obj};bd=sh.distance}
const ch=ray.intersectObjects([...crabs.filter(c=>c.g.visible),...animals.filter(a=>a.g.visible&&!a.gone)].map(c=>c.g),true)[0];if(ch&&ch.distance<bd){let o=ch.object;while(!o.userData.obj)o=o.parent;best={obj:o.userData.obj};bd=ch.distance}
const near_=[...chunks.values()].filter(c=>Math.hypot(c.cxm-pp.x,c.czm-pp.z)<130);
for(const h of ray.intersectObjects(near_.filter(c=>c.vm).map(c=>c.vm),false)){if(h.distance>=bd)break;const e=entFromHit(h);if(!e)continue;if(h.point.y-e.y>Math.min(ET[e.t].ph||4.5,3.2))continue;if(!opaqueAt(h.uv))continue;best={obj:e};bd=h.distance;break}
const th=ray.intersectObjects(near_.filter(c=>c.tm).map(c=>c.tm),false)[0],wh=ray.intersectObjects([streamMesh,lake,sea],false)[0];
const gh=th&&wh?(wh.distance<th.distance?wh:th):th||wh;
if(gh&&gh.distance<bd){if(gh===wh){const t=wh.object===streamMesh?'stream':wh.object===lake?'lake':'sea';return{obj:{t,x:wh.point.x,z:wh.point.z}}}
 const sm=near(th.point.x,th.point.z,1.7,e=>ET[e.t].small&&ET[e.t].pick!==false&&(e.t!=='cocog'||e.res.cnt>0)&&(e.t!=='drift'||e.res.wood>0)).sort((a,b)=>dist(a,th.point)-dist(b,th.point))[0];if(sm)return{obj:sm};return{x:th.point.x,z:th.point.z}}
return best}
export function reachOf(o){return(o.parts?SD[o.t].r:ET[o.t].r)+.7}
export function goTo(o){const p=ppos();let tx=o.x,tz=o.z;if((o.mobile||o.t==='crab')&&o.g){tx=o.g.position.x;tz=o.g.position.z}const d=Math.hypot(p.x-tx,p.z-tz)||1,reach=reachOf(o);if(d<=reach+.4){faceTo(tx,tz);openObj(o);return}G.moveTo={x:tx+(p.x-tx)/d*reach,z:tz+(p.z-tz)/d*reach};G.pending=o}
export function faceTo(x,z){player.rotation.y=Math.atan2(x-player.position.x,z-player.position.z)}
const ptrs=new Map();let pinch0=0,downAt=null;
canvas.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptrs.size===1)downAt={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);downAt=null}});
canvas.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptrs.size===2){const[a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0){G.zoom=clamp(G.zoom*pinch0/d,.35,2.6);pinch0=d}}else if(downAt){if(downAt.drag||Math.hypot(e.clientX-downAt.sx,e.clientY-downAt.sy)>12){downAt.drag=true;G.yaw-=(e.clientX-downAt.x)*.006;G.pitch=clamp(G.pitch+(e.clientY-downAt.y)*.004,.12,1.3);downAt.x=e.clientX;downAt.y=e.clientY}}});
const up=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch0=0;if(downAt&&!downAt.drag&&ptrs.size===0&&S&&!S.dead&&!G.act&&!G.paused){const p=pick(e.clientX,e.clientY);if(p){closeSheet();if(p.obj){if(!['stream','lake','sea'].includes(p.obj.t))highlight(p.obj);else markTarget(p.obj.x,p.obj.z);goTo(p.obj)}else{markTarget(p.x,p.z);G.moveTo={x:p.x,z:p.z};G.pending=null}}}if(ptrs.size===0)downAt=null};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);downAt=null});
canvas.addEventListener('wheel',e=>{e.preventDefault();G.zoom=clamp(G.zoom*(e.deltaY>0?1.1:.9),.35,2.6)},{passive:false});
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=1;if(k==='q')G.yaw+=.3;if(k==='e')G.yaw-=.3;if(k==='r')G.pitch=clamp(G.pitch+.1,.3,1.3);if(k==='f')G.pitch=clamp(G.pitch-.1,.12,1.3);if(k==='escape'){closeSheet();$('#map').hidden=true;cancelPlace()}if(k==='p'&&S&&!S.dead)setPause(!G.paused);if(k==='m'&&S&&!S.dead&&!G.paused){if($('#map').hidden)openMap();else $('#map').hidden=true}if(k==='shift'){ENV.run=true;$('#run').classList.add('on')}});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=0;if(k==='shift'){ENV.run=false;$('#run').classList.remove('on')}});
$('#z-in').onclick=()=>G.zoom=clamp(G.zoom*.85,.35,2.6);$('#z-out').onclick=()=>G.zoom=clamp(G.zoom*1.18,.35,2.6);$('#r-l').onclick=()=>G.yaw+=Math.PI/4;$('#r-r').onclick=()=>G.yaw-=Math.PI/4;
$('#ctx').onclick=()=>{if(G.ctxRaft&&!G.act){dismountRaft();return}if(G.ctxBrush&&!G.act)EA(G.ctxBrush,'Dickicht durchschlagen',8,{use:'dense',give:{ast:1},fast:['steinbeil',.6],wound:.02,msg:'Du schlägst dir einen Weg frei.'}).run()};


