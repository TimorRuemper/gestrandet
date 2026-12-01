/* ================= Platzieren ================= */
let placing=null;
function startPlace(t){closeSheet();cancelPlace();const g=new THREE.Group(),P=buildParts(t,g,{});P.forEach((p,i)=>p.visible=i>0);g.traverse(o=>{if(o.isMesh){o.material=ghostMat;o.castShadow=false}});scene.add(g);placing={t,g,rot:player.rotation.y+Math.PI};$('#place').hidden=false;$('#ctx').hidden=true}
function cancelPlace(){if(placing){scene.remove(placing.g);placing=null}$('#place').hidden=true}
function placeOK(def,x,z){const h=H(x,z);
if(def.water){if(!((h<-.1&&h>-1.3)||streamDist(x,z)<2.2))return'Eine Reuse gehört ins flache Wasser von Lagune oder Bach.'}
else{if(h<.4||inCrater(x,z)&&h<LAKE_Y+.5)return'Zu nass hier.';if(slopeAt(x,z)>.38)return'Der Boden ist zu steil.'}
if(near(x,z,def.r+2.5,e=>(blkR(e)>0&&Math.hypot(e.x-x,e.z-z)<def.r+blkR(e)+.2)||(e.t==='brush'&&e.res.dense>0&&Math.hypot(e.x-x,e.z-z)<def.r+1.8)).length)return'Pflanzen oder Felsen im Weg. Erst freischlagen oder woanders bauen.';
if(structs.some(s=>dist(s,{x,z})<SD[s.t].r+def.r))return'Zu nah an einem anderen Bau.';return''}
$('#pl-rot').onclick=()=>{if(placing)placing.rot+=Math.PI/4};$('#pl-x').onclick=cancelPlace;
$('#pl-ok').onclick=()=>{if(!placing||placing.why)return;const s=makeStruct({t:placing.t,x:placing.x,z:placing.z,rot:placing.rot,stage:0});cancelPlace();toast('Bauplatz abgesteckt.');openObj(s)};

