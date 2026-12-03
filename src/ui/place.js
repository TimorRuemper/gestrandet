// Bauplatz abstecken: Geistermodell vor der Figur, Prüfung des Untergrunds. Aus dem Prototyp (Teil 13).
import * as THREE from 'three/webgpu';
import { $ } from '../core/util.js';
import { H, LAKE_Y, streamDist, inCrater, slopeAt } from '../world/terrain.js';
import { near } from '../world/generate.js';
import { blkR } from '../world/types.js';
import { scene } from '../render/renderer.js';
import { G, dist } from '../game/state.js';
import { SD, structs, buildParts, ghostMat, makeStruct } from '../game/structures.js';
import { player } from '../game/player.js';
import { toast } from './hud.js';
import { closeSheet, openObj } from './sheets.js';


export function startPlace(t){closeSheet();cancelPlace();const g=new THREE.Group(),P=buildParts(t,g,{});P.forEach((p,i)=>p.visible=i>0);g.traverse(o=>{if(o.isMesh){o.material=ghostMat;o.castShadow=false}});scene.add(g);G.placing={t,g,rot:player.rotation.y+Math.PI};$('#place').hidden=false;$('#ctx').hidden=true}
export function cancelPlace(){if(G.placing){scene.remove(G.placing.g);G.placing=null}$('#place').hidden=true}
export function placeOK(def,x,z){const h=H(x,z);
if(def.water===2){if(!(h<-.3&&h>-2.5)||inCrater(x,z))return'Ein Floß baust du im flachen Wasser am Strand, 30 cm bis 2,5 m tief.'}
else if(def.water){if(!((h<-.1&&h>-1.3)||streamDist(x,z)<2.2))return'Eine Reuse gehört ins flache Wasser von Lagune oder Bach.'}
else{if(h<.4||inCrater(x,z)&&h<LAKE_Y+.5)return'Zu nass hier.';if(slopeAt(x,z)>.38)return'Der Boden ist zu steil.'}
if(near(x,z,def.r+2.5,e=>(blkR(e)>0&&Math.hypot(e.x-x,e.z-z)<def.r+blkR(e)+.2)||(e.t==='brush'&&e.res.dense>0&&Math.hypot(e.x-x,e.z-z)<def.r+1.8)).length)return'Pflanzen oder Felsen im Weg. Erst freischlagen oder woanders bauen.';
// Liegestatt und Sitzmöbel dürfen in einen Unterstand (Notdach, Unterstand, Blockhütte), solange er steht.
if(structs.some(s=>dist(s,{x,z})<SD[s.t].r+def.r&&!(def.furn&&SHELTER(s)&&dist(s,{x,z})<SD[s.t].ri)))return'Zu nah an einem anderen Bau.';return''}
export const SHELTER=s=>!!(SD[s.t].ri&&!SD[s.t].floor&&s.stage>=1);
$('#pl-rot').onclick=()=>{if(G.placing)G.placing.rot+=Math.PI/4};$('#pl-x').onclick=cancelPlace;
$('#pl-ok').onclick=()=>{if(!G.placing||G.placing.why)return;const s=makeStruct({t:G.placing.t,x:G.placing.x,z:G.placing.z,rot:G.placing.rot,stage:0});cancelPlace();toast('Bauplatz abgesteckt.');openObj(s)};


