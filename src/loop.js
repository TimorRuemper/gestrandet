// Hauptschleife: Arbeit und Bewegung mit Kollision, Simulation, Tageslauf (Sonne, Mond, Nebel, Wolken, Wasser), Feuer,
// Kamera, Chunk-Streaming, Compute-Pässe (Wellen, Gras), Rendern. Spiellogik aus dem Prototyp (Teil 18).
import * as THREE from 'three/webgpu';
import { $, clamp, smooth } from './core/util.js';
import { ACT_SPEED, SLEEP_SPEED, QS, quality } from './config.js';
import { H, LAKE_Y, inCrater, slopeAt, streamDist } from './world/terrain.js';
import { near } from './world/generate.js';
import { blkR } from './world/types.js';
import { renderer, scene, camera, hemi, sun, fireLight, torchLight, uP, T0, WIND, C, LEGACY, POINT_GAIN, render, uFogCol, uFogD } from './render/renderer.js';
import { terrainMat } from './render/materials.js';
import { sky, stars, updEnv, cloudCol, cloudOp, cloudOfs, starOp } from './render/sky.js';
import { WU, waveCompute, updSea } from './render/water.js';
import { uSpecDir, uSpecCol, uCaustic, uStorm } from './render/ocean.js';
import { updGrass, grassCompute } from './render/grass.js';
import { rain, rainGeo, RN } from './render/rain.js';
import { updChunks } from './render/chunks.js';
import { S, G, ENV, wt, cap, hourOf, ppos, dist } from './game/state.js';
import { simulate, inHut, storming, stormWarn, injure } from './game/simulate.js';
import { updFauna, lastCharge, clearCharge, animals } from './game/fauna.js';
import { updShip } from './game/rescue.js';
import { updAudio } from './render/audio.js';
import { updGodrays } from './render/godrays.js';
import { stick } from './ui/stick.js';
import { updSelect, highlighted, clearHighlight } from './render/select.js';
import { updRadial, radialOpen } from './ui/radial.js';
import { depthAt, waterLevel, canSwimTo, raftCanGo, landNear, hint, REEF_E } from './game/swim.js';
import { eOf } from './world/terrain.js';
import { SD, structs, ghostMat } from './game/structures.js';
import { player, crabs, torchM, growHair } from './game/player.js';
import { reachOf, faceTo } from './input/controls.js';
import { keys } from './input/controls.js';
import { camT, camHit } from './input/camera.js';
import { toast } from './ui/hud.js';
import { hud } from './ui/hud.js';
import { openObj } from './ui/sheets.js';
import { placeOK, SHELTER } from './ui/place.js';
import { pose, unpose, bedSlot } from './game/pose.js';
import { reveal } from './ui/map.js';

const HZ={day:C(0xc4dbe8),dusk:C(0xf0ae7a),night:C(0x0a1220),rain:C(0x7f8b91)},ZN={day:C(0x3d7fc0),night:C(0x040812),rain:C(0x5c676e)},SC={low:C(0xffa860),high:C(0xfff2df)},MOON=C(0x8fa6ff),CLD={day:new THREE.Color(1,1,1),night:C(0x1a2232)},_fog=new THREE.Color(),_zen=new THREE.Color(),_sc=new THREE.Color(),_tc=new THREE.Color(),_sd=new THREE.Vector3(),_md=new THREE.Vector3(),_tv=new THREE.Vector3();let wetG=0,camD=14;
let last=performance.now(),walkT=0,tShade=0,tReveal=0,tHud=0,stormK=0,flash=0;
// Ton für Donner und andere Ereignisse hängt sich hier ein (render/audio.js).
export let onLightning=()=>{};export const setOnLightning=f=>{onLightning=f};
function blockedAt(x,z,px,pz){for(const e of near(x,z,2.6)){const b=blkR(e);if(!b)continue;const dn=Math.hypot(e.x-x,e.z-z);if(dn<b+.25&&dn<Math.hypot(e.x-px,e.z-pz))return true}for(const s of structs){const b=SD[s.t].blk;if(!b||!s.stage)continue;const dn=dist(s,{x,z});if(dn<b+.25&&dn<dist(s,{x:px,z:pz}))return true}return false}
// Phase 3: tiefes Wasser ist schwimmbar (canSwimTo prüft Riff, Gepäck, Kraft beim Hineingehen), das Floß fährt nur auf dem Wasser.
function canStep(x,z,px,pz){if(G.raft)return raftCanGo(x,z);const dep=depthAt(x,z);
 if(dep>1.1){if(eOf(x,z)>REEF_E&&!inCrater(x,z)){hint('Hinter dem Riff ist die Strömung zu stark.');return false}if(depthAt(px,pz)<=1.1&&!canSwimTo(x,z))return false;return true}
 if(dep<.5&&slopeAt(x,z)>1.2&&!inHut({x,z}))return false;return!blockedAt(x,z,px,pz)}
player.rotation.order='YXZ';let swimT=0,mov=false;const pigA={d:99,pan:0};
// Nächstes lebendes Schwein für den Ton: Abstand und Seite relativ zur Kamera (rechts = +1).
function nearPig(pp){let b=null,bd=99;for(const a of animals)if(a.k==='pig'&&!a.dead&&!a.gone){const d=Math.hypot(a.x-pp.x,a.z-pp.z);if(d<bd){bd=d;b=a}}pigA.d=bd;if(b)pigA.pan=((b.x-pp.x)*Math.cos(G.yaw)-(b.z-pp.z)*Math.sin(G.yaw))/Math.max(1,bd);return pigA}
// Gemittelte Bildrate für die Anzeige im Pausemenü (Gerätetest), nur während das Spiel läuft.
export let fps=0;
export function frame(now){const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;if(S&&!G.paused&&raw>0&&raw<1)fps=fps?fps*.95+.05/raw:1/raw;const pp=player.position;
mov=false;if(S&&!S.dead&&!G.paused){const ud=player.userData;let moving=false;
 if(G.act){const dm=Math.min(G.act.total-G.act.done,(G.act.mode==='sleep'?SLEEP_SPEED:ACT_SPEED)*dt);simulate(dm,G.act.mode);if(G.act){G.act.done+=dm;$('#act-p').textContent=Math.round(G.act.done)+' / '+G.act.total+' Spielminuten';$('#act-b').style.width=G.act.done/G.act.total*100+'%';
  if(G.act.mode==='sleep'&&(S.temp<35.3||S.health<12||S.water<4)){G.act=null;$('#act').hidden=true;toast('Du schreckst aus dem Schlaf hoch.')}else if(G.act.done>=G.act.total-1e-6){const f=G.act.fn;G.act=null;$('#act').hidden=true;f&&f()}}
  if(G.act&&G.act.mode==='rest'){ud.armR.rotation.x=ud.armL.rotation.x=-.25;ud.legL.rotation.x=ud.legR.rotation.x=-1.2}else{ud.armR.rotation.x=Math.sin(now*.012)*.6-.6;ud.armL.rotation.x=Math.sin(now*.012+1)*.3-.3;ud.legL.rotation.x=ud.legR.rotation.x=0}ENV.brush=false}
 else{let vx=0,vz=0;let kf=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),ks=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),mag=1;
  if(stick.on){kf=-stick.y;ks=stick.x;mag=Math.max(.35,Math.min(1,Math.hypot(stick.x,stick.y)/.85))}
  if(kf||ks){G.moveTo=null;G.pending=null;vx=-Math.sin(G.yaw)*kf+Math.cos(G.yaw)*ks;vz=-Math.cos(G.yaw)*kf-Math.sin(G.yaw)*ks}
  else if(G.moveTo){const dx=G.moveTo.x-pp.x,dz=G.moveTo.z-pp.z,d=Math.hypot(dx,dz);if(d<.2){G.moveTo=null;if(G.pending){const o=G.pending;G.pending=null;faceTo((o.mobile||o.t==='crab')&&o.g?o.g.position.x:o.x,(o.mobile||o.t==='crab')&&o.g?o.g.position.z:o.z);openObj(o)}}else{vx=dx/d;vz=dz/d}}
  const l=Math.hypot(vx,vz);const bs=near(pp.x,pp.z,2.3,e=>e.t==='brush'&&e.res.dense>0);ENV.brush=bs.length>0;const hc=H(pp.x,pp.z);ENV.swim=!G.raft&&depthAt(pp.x,pp.z)>1.1;ENV.wade=!G.raft&&(hc<.05||(inCrater(pp.x,pp.z)&&hc<LAKE_Y)||streamDist(pp.x,pp.z)<1.5);
  if(l>0){vx/=l;vz/=l;let sp=ENV.run&&S.energy>15?3.6:1.5;if(ENV.brush)sp*=.35;if(ENV.wade)sp*=.5;if(wt()>cap())sp*=.55;if(S.energy<10)sp*=.6;if(ENV.swim)sp=S.energy<10?.5:.8;if(G.raft)sp=ENV.run?2.6:1.9;
   // Gehtempo wächst mit dem Zeitfluss (2-fach Zeit = doppelt so schnell laufen), damit Wege in Spielzeit gleich lang dauern.
   // In Teilschritten von höchstens 35 cm, sonst rutscht die Figur bei hohem Tempo durch Stämme.
   let total=sp*mag*dt*G.speed;if(G.moveTo&&!kf&&!ks)total=Math.min(total,Math.hypot(G.moveTo.x-pp.x,G.moveTo.z-pp.z));
   const nsub=Math.max(1,Math.ceil(total/.35)),step=total/nsub;
   for(let si=0;si<nsub;si++){const px=pp.x,pz=pp.z,hs=H(px,pz);let nx=px+vx*step,nz=pz+vz*step;
   if(!canStep(nx,nz,px,pz)){if(canStep(px+vx*step,pz,px,pz)){nz=pz}else if(canStep(px,pz+vz*step,px,pz)){nx=px}else{nx=px;nz=pz}}
   if(nx!==px||nz!==pz){const dh=H(nx,nz)-hs;if(dh>0&&!ENV.swim&&!G.raft){const f=1/(1+dh/step*1.1);nx=px+(nx-px)*f;nz=pz+(nz-pz)*f}pp.x=nx;pp.z=nz;moving=true;player.rotation.y=Math.atan2(vx,vz)}
   else{if(G.moveTo&&!moving){G.moveTo=null;if(G.pending&&dist(G.pending,ppos())<reachOf(G.pending)+3){const o=G.pending;openObj(o)}G.pending=null}break}}}
  simulate(dt*G.speed/60,ENV.swim?'swim':moving?'walk':'idle');mov=moving;walkT+=moving?dt*(ENV.run?13:8)*Math.sqrt(G.speed):0;const sw=moving?Math.sin(walkT)*.6:0;ud.legL.rotation.x=sw;ud.legR.rotation.x=-sw;ud.armL.rotation.x=-sw*.7;ud.armR.rotation.x=sw*.7;
  swimT+=((ENV.swim&&moving?1:0)-swimT)*Math.min(1,dt*3);
  if(ENV.swim){const t=now*.004*(moving?1:.45);ud.armL.rotation.x=-t;ud.armR.rotation.x=-t-Math.PI;ud.legL.rotation.x=Math.sin(t*3)*.3;ud.legR.rotation.x=-Math.sin(t*3)*.3;if(S.torch>0){S.torch=0;toast('Deine Fackel ist im Wasser erloschen.')}}
  else if(G.raft){ud.legL.rotation.x=ud.legR.rotation.x=-1.4;const t=now*.004;ud.armL.rotation.x=ud.armR.rotation.x=moving?Math.sin(t*2)*.7-.8:-.5}
  player.rotation.x=ENV.swim?.35+swimT*.85:0}
 if(S&&!S.dead){const hut=inHut();pp.y=G.raft?waterLevel(pp.x,pp.z)+.35+Math.sin(now*.0015)*.04:ENV.swim?waterLevel(pp.x,pp.z)-1.3+swimT*.85:H(pp.x,pp.z)+(hut?1.05:0);
  if(G.act&&G.act.pose)pose(G.act.pose);else unpose();
  if(G.raft){const s=G.raft;s.g.position.set(pp.x,waterLevel(pp.x,pp.z)+.02+Math.sin(now*.0015)*.04,pp.z);s.g.rotation.y=player.rotation.y;s.x=pp.x;s.z=pp.z}
  tShade-=dt;if(tShade<=0){tShade=1.5;ENV.shade=near(pp.x,pp.z,6,e=>e.t==='tree'||e.t==='giant'||e.t==='hibiscus'||e.t==='pandanus'||e.t==='palm').length>0}
  tReveal-=dt;if(tReveal<=0){tReveal=.5;reveal(pp.x,pp.z,40+Math.max(0,pp.y-55)*1.6)}
  G.ctxRaft=!!(G.raft&&!G.act&&landNear(pp));
  G.ctxBrush=!G.act&&!G.placing&&!G.raft?near(pp.x,pp.z,2.6,e=>e.t==='brush'&&e.res.dense>0).sort((a,b)=>dist(a,pp)-dist(b,pp))[0]:null;
  const cb=$('#ctx');if(G.ctxRaft){cb.hidden=false;if(cb.dataset.m!=='raft'){cb.dataset.m='raft';cb.textContent='Vom Floß absteigen'}}else if(G.ctxBrush){cb.hidden=false;const m=S.inv.steinbeil?5:8;if(cb.dataset.m!==String(m)){cb.dataset.m=m;cb.textContent='Dickicht durchschlagen · '+m+' min'}}else cb.hidden=true;
  tHud-=dt;if(tHud<=0){tHud=.2;hud();growHair((S.t-480)/1440)}}}
if(G.placing){const def=SD[G.placing.t],dd=def.r+1.6,f=player.rotation.y;let x=pp.x+Math.sin(f)*dd,z=pp.z+Math.cos(f)*dd;const sh=G.placing.t==='bed'&&structs.find(s=>SHELTER(s)&&dist(s,{x,z})<SD[s.t].ri+.6);if(sh){const b=bedSlot(sh);x=b.x;z=b.z;G.placing.rot=b.rot}G.placing.x=x;G.placing.z=z;G.placing.g.position.set(x,def.water===2?.05:H(x,z),z);G.placing.g.rotation.y=G.placing.rot;const why=placeOK(def,x,z);if(why!==G.placing.why){G.placing.why=why;ghostMat.color.setHex(why?0xff5a4a:0x9fd36b,THREE.LinearSRGBColorSpace);$('#pl-ok').disabled=!!why;$('#pl-why').textContent=why||'Passt. Mit Laufen verschiebst du den Platz.'}}
if(S&&!S.dead&&!G.paused){updFauna(dt*G.speed,now);if(lastCharge){clearCharge();S.health=Math.max(1,S.health-10);injure(1);toast('Das Wildschwein rammt dich und reißt dich von den Beinen.')}}
for(const c of crabs){const show=c.res.alive>0&&Math.hypot(c.x-pp.x,c.z-pp.z)<90;c.g.visible=show;if(show){const t=now*.0004+c.x;const x=c.x+Math.sin(t)*1.8,z=c.z+Math.cos(t*1.3)*1.3;if(H(x,z)>.1){c.g.position.set(x,H(x,z),z);c.g.rotation.y=t*2}}}
stormK+=((storming()?1:stormWarn()?.35:0)-stormK)*Math.min(1,dt*.25);uStorm.value=stormK;
const hr=S?hourOf(S.t):9,ang=(hr-6)/12*Math.PI,el=Math.sin(ang),rn=S&&S.rain?1:0,cl=S&&S.cloudy?1:0,dayC=clamp(el*1.6,0,1),day=dayC*(1-stormK*.35),dusk=clamp(1-Math.abs(el)*3.2,0,1)*(1-rn*.7),tt=now*.001;T0.value=tt;
_sd.set(Math.cos(ang)*.82,el,.42).normalize();wetG=clamp(wetG+(rn?dt/40:-dt/500),0,1);
if(sky){sky.sunPosition.value.copy(_sd);sky.turbidity.value=4.5+cl*3+rn*12;sky.rayleigh.value=1.3+rn*1.2;sky.mieCoefficient.value=.004+rn*.01;sky.position.copy(camera.position);updEnv(now,ang+rn*.5+cl*.2)}
_fog.copy(HZ.night).lerp(HZ.day,day).lerp(HZ.dusk,dusk*.6);_tc.copy(HZ.rain).multiplyScalar(.2+.8*day);_fog.lerp(_tc,rn*.85+cl*.25);scene.fog.color.copy(_fog);uFogCol.value.copy(_fog);scene.fog.density=.0036+rn*.006+cl*.0006+stormK*.006;scene.background=_fog;uFogD.value=scene.fog.density;
_zen.copy(ZN.night).lerp(ZN.day,day);_tc.copy(ZN.rain).multiplyScalar(.2+.8*day);_zen.lerp(_tc,rn*.8);_sc.copy(SC.low).lerp(SC.high,smooth(0,.6,el));
if(el>-.08){sun.position.copy(pp).addScaledVector(_sd,160);sun.color.copy(_sc);sun.intensity=smooth(-.08,.14,el)*(1-rn*.65-cl*.3)*(1-stormK*.6)*1.75*LEGACY}else{_md.copy(_sd).negate();_md.y=Math.max(.45,_md.y);_md.normalize();sun.position.copy(pp).addScaledVector(_md,160);sun.color.copy(MOON);sun.intensity=.35*(1-rn*.8)*(1-cl*.4)*LEGACY}
sun.target.position.copy(pp);if(stormK>.85&&Math.random()<dt*.07){flash=1;onLightning()}flash=Math.max(0,flash-dt*6);hemi.intensity=(.12+day*.26+flash*2.2)*LEGACY;hemi.color.copy(_zen).lerp(CLD.day,.45);renderer.toneMappingExposure=.58+(1-dayC)*.55-stormK*.08;scene.environmentIntensity=1-stormK*.5-rn*.15;
stars.visible=day<.5;starOp.value=clamp(1-day*2.2,0,1)*(1-rn)*(1-cl*.6);stars.position.copy(camera.position);
if(el>-.08){uSpecDir.value.copy(_sd);uSpecCol.value.copy(_sc).multiplyScalar(day*(1-rn)*(1-cl*.5))}else{uSpecDir.value.copy(_md);uSpecCol.value.copy(MOON).multiplyScalar(.55*(1-rn)*(1-cl*.5)*smooth(-.08,-.25,el))}uCaustic.value=day*(1-rn*.85)*(1-cl*.5);WU.uHor.value.copy(_fog);WU.uZen.value.copy(_zen);WU.uLight.value=.1+.9*day*(1-rn*.4);
cloudCol.value.copy(CLD.night).lerp(CLD.day,day).lerp(HZ.dusk,dusk*.45);if(rn)cloudCol.value.multiplyScalar(.55);cloudOp.value=clamp(.5+cl*.3+rn*.5,0,1);cloudOfs.value.set(tt*.0016,tt*.0007);
WIND.value=1+rn*1.6+cl*.3+stormK*2.4;terrainMat.roughness=.96-wetG*.42;terrainMat.color.setScalar(1-wetG*.25);
updShip();updSelect(dt);updRadial();if(!G.pending&&!radialOpen()&&highlighted())clearHighlight();
let fl=null,fd=99;for(const s of structs)if((s.t==='fire'||s.t==='signal')&&s.fl){const B=s.big?2.4:1;s.flame.visible=!!s.burning;const d=dist(s,pp);if(s.burning&&d<90){if(d<fd){fd=d;fl=s}s.fl.forEach((sp,i)=>{const k=.75+.25*Math.sin(tt*9+i*1.7)+.1*Math.sin(tt*23+i);sp.scale.set(.55*k*B,(1+(i%2)*.35)*k*B,1);sp.position.y=(.38+.1*Math.sin(tt*7+i))*B});s.sm.forEach((sp,i)=>{const p=(tt*.22+i/s.sm.length)%1;sp.position.set(Math.sin(i*2+tt*.5)*.3*p*B,.9+p*(s.big?24:3.6),Math.cos(i*1.3+tt*.4)*.3*p*B);sp.scale.setScalar((.5+p*2.4)*(s.big?3.2:1));sp.material.opacity=(s.big?.38:.2)*(1-p)*(rn?.5:1)})}}
if(fl){fireLight.position.set(fl.x,H(fl.x,fl.z)+1,fl.z);fireLight.intensity=(2.4+Math.sin(now*.02)*.35+Math.sin(now*.047)*.25)*(1-day*.7)*POINT_GAIN}else fireLight.intensity=0;
const tOn=!!(S&&S.torch>0);torchM.visible=tOn;if(tOn){const f=torchM.userData.f;f.scale.set(.38+.05*Math.sin(tt*11),.55+.08*Math.sin(tt*13),1);f.getWorldPosition(_tv);torchLight.position.copy(_tv);torchLight.intensity=(2+Math.sin(tt*17)*.2)*(1-day*.7)*POINT_GAIN}else torchLight.intensity=0;
rain.visible=!!rn;rain.rotation.z=stormK*.4;if(rn){const p=rainGeo.attributes.position;for(let i=0;i<RN;i++){let y=p.array[i*6+1]-26*dt;if(y<0)y+=26;p.array[i*6+1]=y;p.array[i*6+4]=y+.6}p.needsUpdate=true;rain.position.set(pp.x,pp.y,pp.z)}
const cdW=(camera.aspect<1?17:13)*G.zoom;camT.lerp(pp,.12);const tx=camT.x,ty=camT.y+1.4,tz=camT.z,dx=Math.sin(G.yaw)*Math.cos(G.pitch),dy=Math.sin(G.pitch),dz=Math.cos(G.yaw)*Math.cos(G.pitch);const want=Math.max(2.4,Math.min(cdW,camHit(tx,ty,tz,dx,dy,dz,cdW)-.9));camD+=(want-camD)*(want<camD?.3:.05);let cx=tx+dx*camD,cz=tz+dz*camD,cy=ty+dy*camD;cy=Math.max(cy,H(cx,cz)+1.1,.8);camera.position.set(cx,cy,cz);camera.lookAt(tx,ty-.15,tz);updGrass(pp,dt);updSea(camera.position);
uP.value.copy(pp);
if(S)updChunks(pp.x,pp.z,1);
updAudio(dt,{e:eOf(pp.x,pp.z),h:pp.y,rn,storm:stormK,day,fireD:fd,shade:ENV.shade,swim:ENV.swim,wade:ENV.wade,raft:!!G.raft,brush:ENV.brush,run:ENV.run,moving:mov,walkT,act:G.act?G.act.mode:null,pig:nearPig(pp),now});
renderer.compute(waveCompute);if(grassCompute)renderer.compute(grassCompute);
if(QS[quality].rays){camera.updateMatrixWorld();updGodrays(camera,_sd,_sc,smooth(-.04,.1,el)*(1-rn)*(1-cl*.6)*(1-stormK))}
render()}


