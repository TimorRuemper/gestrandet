/* ================= Steuerung ================= */
let moveTo=null,pending=null,yaw=0,pitch=.45,zoom=1;const keys={};
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
function entFromHit(h){const r=h.object.userData.ranges,vi=h.faceIndex*3;let lo=0,hi=r.length-1;while(lo<=hi){const m=(lo+hi)>>1;if(vi<r[m][0])hi=m-1;else if(vi>=r[m][1])lo=m+1;else return r[m][2]}return null}
function pick(cx,cy){const rc=canvas.getBoundingClientRect();ndc.set((cx-rc.left)/rc.width*2-1,-(cy-rc.top)/rc.height*2+1);ray.setFromCamera(ndc,camera);const pp=player.position;let best=null,bd=1e9;
const sh=ray.intersectObjects(structs.map(s=>s.g),true).find(h=>h.object.visible&&h.object.parent.visible);if(sh){let o=sh.object;while(!o.userData.obj)o=o.parent;best={obj:o.userData.obj};bd=sh.distance}
const ch=ray.intersectObjects(crabs.filter(c=>c.g.visible).map(c=>c.g),true)[0];if(ch&&ch.distance<bd){let o=ch.object;while(!o.userData.obj)o=o.parent;best={obj:o.userData.obj};bd=ch.distance}
const near_=[...chunks.values()].filter(c=>Math.hypot(c.cxm-pp.x,c.czm-pp.z)<130);
for(const h of ray.intersectObjects(near_.filter(c=>c.vm).map(c=>c.vm),false)){if(h.distance>=bd)break;const e=entFromHit(h);if(!e)continue;if(h.point.y-e.y>(ET[e.t].ph||4.5))continue;best={obj:e};bd=h.distance;break}
const th=ray.intersectObjects(near_.filter(c=>c.tm).map(c=>c.tm),false)[0],wh=ray.intersectObjects([streamMesh,lake,sea],false)[0];
const gh=th&&wh?(wh.distance<th.distance?wh:th):th||wh;
if(gh&&gh.distance<bd){if(gh===wh){const t=wh.object===streamMesh?'stream':wh.object===lake?'lake':'sea';return{obj:{t,x:wh.point.x,z:wh.point.z}}}
 const sm=near(th.point.x,th.point.z,1.7,e=>ET[e.t].small&&ET[e.t].pick!==false&&(e.t!=='cocog'||e.res.cnt>0)&&(e.t!=='drift'||e.res.wood>0)).sort((a,b)=>dist(a,th.point)-dist(b,th.point))[0];if(sm)return{obj:sm};return{x:th.point.x,z:th.point.z}}
return best}
function reachOf(o){return(o.parts?SD[o.t].r:ET[o.t].r)+.7}
function goTo(o){const p=ppos();let tx=o.x,tz=o.z;if(o.t==='crab'&&o.g){tx=o.g.position.x;tz=o.g.position.z}const d=Math.hypot(p.x-tx,p.z-tz)||1,reach=reachOf(o);if(d<=reach+.4){faceTo(tx,tz);openObj(o);return}moveTo={x:tx+(p.x-tx)/d*reach,z:tz+(p.z-tz)/d*reach};pending=o}
function faceTo(x,z){player.rotation.y=Math.atan2(x-player.position.x,z-player.position.z)}
const ptrs=new Map();let pinch0=0,downAt=null;
canvas.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptrs.size===1)downAt={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);downAt=null}});
canvas.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptrs.size===2){const[a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0){zoom=clamp(zoom*pinch0/d,.35,2.6);pinch0=d}}else if(downAt){if(downAt.drag||Math.hypot(e.clientX-downAt.sx,e.clientY-downAt.sy)>12){downAt.drag=true;yaw-=(e.clientX-downAt.x)*.006;pitch=clamp(pitch+(e.clientY-downAt.y)*.004,.12,1.3);downAt.x=e.clientX;downAt.y=e.clientY}}});
const up=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch0=0;if(downAt&&!downAt.drag&&ptrs.size===0&&S&&!S.dead&&!act&&!paused){const p=pick(e.clientX,e.clientY);if(p){closeSheet();if(p.obj)goTo(p.obj);else{moveTo={x:p.x,z:p.z};pending=null}}}if(ptrs.size===0)downAt=null};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);downAt=null});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*(e.deltaY>0?1.1:.9),.35,2.6)},{passive:false});
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=1;if(k==='q')yaw+=.3;if(k==='e')yaw-=.3;if(k==='r')pitch=clamp(pitch+.1,.3,1.3);if(k==='f')pitch=clamp(pitch-.1,.12,1.3);if(k==='escape'){closeSheet();$('#map').hidden=true;cancelPlace()}if(k==='p'&&S&&!S.dead)setPause(!paused);if(k==='m'&&S&&!S.dead&&!paused){if($('#map').hidden)openMap();else $('#map').hidden=true}if(k==='shift'){ENV.run=true;$('#run').classList.add('on')}});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=0;if(k==='shift'){ENV.run=false;$('#run').classList.remove('on')}});
$('#z-in').onclick=()=>zoom=clamp(zoom*.85,.35,2.6);$('#z-out').onclick=()=>zoom=clamp(zoom*1.18,.35,2.6);$('#r-l').onclick=()=>yaw+=Math.PI/4;$('#r-r').onclick=()=>yaw-=Math.PI/4;
let ctxBrush=null;$('#ctx').onclick=()=>{if(ctxBrush&&!act)EA(ctxBrush,'Dickicht durchschlagen',8,{use:'dense',give:{ast:1},fast:['steinbeil',.6],wound:.02,msg:'Du schlägst dir einen Weg frei.'}).run()};

