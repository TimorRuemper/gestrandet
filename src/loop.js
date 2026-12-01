// Hauptschleife: Arbeit und Bewegung mit Kollision, Simulation, Tageslauf (Sonne, Mond, Nebel, Wolken, Wasser), Feuer,
// Kamera, Chunk-Streaming, Compute-Pässe (Wellen, Gras), Rendern. Spiellogik aus dem Prototyp (Teil 18).
import * as THREE from 'three/webgpu';
import { $, clamp, smooth } from './core/util.js';
import { ACT_SPEED, SLEEP_SPEED } from './config.js';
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
import { updFauna, lastCharge, clearCharge } from './game/fauna.js';
import { SD, structs, ghostMat } from './game/structures.js';
import { player, crabs, torchM } from './game/player.js';
import { reachOf, faceTo } from './input/controls.js';
import { keys } from './input/controls.js';
import { camT, camHit } from './input/camera.js';
import { toast } from './ui/hud.js';
import { hud } from './ui/hud.js';
import { openObj } from './ui/sheets.js';
import { placeOK } from './ui/place.js';
import { reveal } from './ui/map.js';

const HZ={day:C(0xc4dbe8),dusk:C(0xf0ae7a),night:C(0x0a1220),rain:C(0x7f8b91)},ZN={day:C(0x3d7fc0),night:C(0x040812),rain:C(0x5c676e)},SC={low:C(0xffa860),high:C(0xfff2df)},MOON=C(0x8fa6ff),CLD={day:new THREE.Color(1,1,1),night:C(0x1a2232)},_fog=new THREE.Color(),_zen=new THREE.Color(),_sc=new THREE.Color(),_tc=new THREE.Color(),_sd=new THREE.Vector3(),_md=new THREE.Vector3(),_tv=new THREE.Vector3();let wetG=0,camD=14;
let last=performance.now(),walkT=0,tShade=0,tReveal=0,tHud=0,stormK=0,flash=0;
// Ton für Donner und andere Ereignisse hängt sich hier ein (render/audio.js).
export let onLightning=()=>{};export const setOnLightning=f=>{onLightning=f};
function blockedAt(x,z,px,pz){for(const e of near(x,z,2.6)){const b=blkR(e);if(!b)continue;const dn=Math.hypot(e.x-x,e.z-z);if(dn<b+.25&&dn<Math.hypot(e.x-px,e.z-pz))return true}for(const s of structs){const b=SD[s.t].blk;if(!b||!s.stage)continue;const dn=dist(s,{x,z});if(dn<b+.25&&dn<dist(s,{x:px,z:pz}))return true}return false}
function canStep(x,z,px,pz){const h=H(x,z);if(h<-1.1)return false;if(inCrater(x,z)&&h<LAKE_Y-1)return false;if(slopeAt(x,z)>1.2&&!inHut({x,z}))return false;return!blockedAt(x,z,px,pz)}
export function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;const pp=player.position;
if(S&&!S.dead&&!G.paused){const ud=player.userData;let moving=false;
 if(G.act){const dm=Math.min(G.act.total-G.act.done,(G.act.mode==='sleep'?SLEEP_SPEED:ACT_SPEED)*dt);simulate(dm,G.act.mode);if(G.act){G.act.done+=dm;$('#act-p').textContent=Math.round(G.act.done)+' / '+G.act.total+' Spielminuten';$('#act-b').style.width=G.act.done/G.act.total*100+'%';
  if(G.act.mode==='sleep'&&(S.temp<35.3||S.health<12||S.water<4)){G.act=null;$('#act').hidden=true;toast('Du schreckst aus dem Schlaf hoch.')}else if(G.act.done>=G.act.total-1e-6){const f=G.act.fn;G.act=null;$('#act').hidden=true;f&&f()}}
  ud.armR.rotation.x=Math.sin(now*.012)*.6-.6;ud.armL.rotation.x=Math.sin(now*.012+1)*.3-.3;ENV.brush=false}
 else{let vx=0,vz=0;const kf=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),ks=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
  if(kf||ks){G.moveTo=null;G.pending=null;vx=-Math.sin(G.yaw)*kf+Math.cos(G.yaw)*ks;vz=-Math.cos(G.yaw)*kf-Math.sin(G.yaw)*ks}
  else if(G.moveTo){const dx=G.moveTo.x-pp.x,dz=G.moveTo.z-pp.z,d=Math.hypot(dx,dz);if(d<.2){G.moveTo=null;if(G.pending){const o=G.pending;G.pending=null;faceTo((o.mobile||o.t==='crab')&&o.g?o.g.position.x:o.x,(o.mobile||o.t==='crab')&&o.g?o.g.position.z:o.z);openObj(o)}}else{vx=dx/d;vz=dz/d}}
  const l=Math.hypot(vx,vz);const bs=near(pp.x,pp.z,2.3,e=>e.t==='brush'&&e.res.dense>0);ENV.brush=bs.length>0;const hc=H(pp.x,pp.z);ENV.wade=hc<.05||(inCrater(pp.x,pp.z)&&hc<LAKE_Y)||streamDist(pp.x,pp.z)<1.5;
  if(l>0){vx/=l;vz/=l;let sp=ENV.run&&S.energy>15?3.6:1.5;if(ENV.brush)sp*=.35;if(ENV.wade)sp*=.5;if(wt()>cap())sp*=.55;if(S.energy<10)sp*=.6;
   const step=sp*dt,px=pp.x,pz=pp.z;let nx=px+vx*step,nz=pz+vz*step;
   if(!canStep(nx,nz,px,pz)){if(canStep(px+vx*step,pz,px,pz)){nz=pz}else if(canStep(px,pz+vz*step,px,pz)){nx=px}else{nx=px;nz=pz}}
   if(nx!==px||nz!==pz){const dh=H(nx,nz)-hc;if(dh>0){const f=1/(1+dh/step*1.1);nx=px+(nx-px)*f;nz=pz+(nz-pz)*f}pp.x=nx;pp.z=nz;moving=true;player.rotation.y=Math.atan2(vx,vz)}
   else if(G.moveTo){G.moveTo=null;if(G.pending&&dist(G.pending,ppos())<reachOf(G.pending)+3){const o=G.pending;openObj(o)}G.pending=null}}
  simulate(dt*G.speed/60,moving?'walk':'idle');walkT+=moving?dt*(ENV.run?13:8):0;const sw=moving?Math.sin(walkT)*.6:0;ud.legL.rotation.x=sw;ud.legR.rotation.x=-sw;ud.armL.rotation.x=-sw*.7;ud.armR.rotation.x=sw*.7}
 if(S&&!S.dead){const hut=inHut();pp.y=H(pp.x,pp.z)+(hut?1.05:0);
  tShade-=dt;if(tShade<=0){tShade=1.5;ENV.shade=near(pp.x,pp.z,6,e=>e.t==='tree'||e.t==='giant'||e.t==='hibiscus'||e.t==='pandanus'||e.t==='palm').length>0}
  tReveal-=dt;if(tReveal<=0){tReveal=.5;reveal(pp.x,pp.z,40+Math.max(0,pp.y-55)*1.6)}
  G.ctxBrush=!G.act&&!G.placing?near(pp.x,pp.z,2.6,e=>e.t==='brush'&&e.res.dense>0).sort((a,b)=>dist(a,pp)-dist(b,pp))[0]:null;
  const cb=$('#ctx');if(G.ctxBrush){cb.hidden=false;const m=S.inv.steinbeil?5:8;if(cb.dataset.m!==String(m)){cb.dataset.m=m;cb.textContent='Dickicht durchschlagen · '+m+' min'}}else cb.hidden=true;
  tHud-=dt;if(tHud<=0){tHud=.2;hud()}}}
if(G.placing){const def=SD[G.placing.t],dd=def.r+1.6,f=player.rotation.y,x=pp.x+Math.sin(f)*dd,z=pp.z+Math.cos(f)*dd;G.placing.x=x;G.placing.z=z;G.placing.g.position.set(x,H(x,z),z);G.placing.g.rotation.y=G.placing.rot;const why=placeOK(def,x,z);if(why!==G.placing.why){G.placing.why=why;ghostMat.color.setHex(why?0xff5a4a:0x9fd36b,THREE.LinearSRGBColorSpace);$('#pl-ok').disabled=!!why;$('#pl-why').textContent=why||'Passt. Mit Laufen verschiebst du den Platz.'}}
if(S&&!S.dead&&!G.paused){updFauna(dt,now);if(lastCharge){clearCharge();S.health=Math.max(1,S.health-10);injure(1);toast('Das Wildschwein rammt dich und reißt dich von den Beinen.')}}
for(const c of crabs){const show=c.res.alive>0&&Math.hypot(c.x-pp.x,c.z-pp.z)<90;c.g.visible=show;if(show){const t=now*.0004+c.x;const x=c.x+Math.sin(t)*1.8,z=c.z+Math.cos(t*1.3)*1.3;if(H(x,z)>.1){c.g.position.set(x,H(x,z),z);c.g.rotation.y=t*2}}}
stormK+=((storming()?1:stormWarn()?.35:0)-stormK)*Math.min(1,dt*.25);uStorm.value=stormK;
const hr=S?hourOf(S.t):9,ang=(hr-6)/12*Math.PI,el=Math.sin(ang),rn=S&&S.rain?1:0,cl=S&&S.cloudy?1:0,day=clamp(el*1.6,0,1)*(1-stormK*.35),dusk=clamp(1-Math.abs(el)*3.2,0,1)*(1-rn*.7),tt=now*.001;T0.value=tt;
_sd.set(Math.cos(ang)*.82,el,.42).normalize();wetG=clamp(wetG+(rn?dt/40:-dt/500),0,1);
if(sky){sky.sunPosition.value.copy(_sd);sky.turbidity.value=4.5+cl*3+rn*12;sky.rayleigh.value=1.3+rn*1.2;sky.mieCoefficient.value=.004+rn*.01;sky.position.copy(camera.position);updEnv(now,ang+rn*.5+cl*.2)}
_fog.copy(HZ.night).lerp(HZ.day,day).lerp(HZ.dusk,dusk*.6);_tc.copy(HZ.rain).multiplyScalar(.2+.8*day);_fog.lerp(_tc,rn*.85+cl*.25);scene.fog.color.copy(_fog);uFogCol.value.copy(_fog);scene.fog.density=.0036+rn*.006+cl*.0006+stormK*.006;scene.background=_fog;uFogD.value=scene.fog.density;
_zen.copy(ZN.night).lerp(ZN.day,day);_tc.copy(ZN.rain).multiplyScalar(.2+.8*day);_zen.lerp(_tc,rn*.8);_sc.copy(SC.low).lerp(SC.high,smooth(0,.6,el));
if(el>-.08){sun.position.copy(pp).addScaledVector(_sd,160);sun.color.copy(_sc);sun.intensity=smooth(-.08,.14,el)*(1-rn*.65-cl*.3)*1.75*LEGACY}else{_md.copy(_sd).negate();_md.y=Math.max(.45,_md.y);_md.normalize();sun.position.copy(pp).addScaledVector(_md,160);sun.color.copy(MOON);sun.intensity=.35*(1-rn*.8)*(1-cl*.4)*LEGACY}
sun.target.position.copy(pp);if(stormK>.85&&Math.random()<dt*.07){flash=1;onLightning()}flash=Math.max(0,flash-dt*6);hemi.intensity=(.12+day*.26+flash*2.2)*LEGACY;hemi.color.copy(_zen).lerp(CLD.day,.45);renderer.toneMappingExposure=.58+(1-day)*.55;
stars.visible=day<.5;starOp.value=clamp(1-day*2.2,0,1)*(1-rn)*(1-cl*.6);stars.position.copy(camera.position);
if(el>-.08){uSpecDir.value.copy(_sd);uSpecCol.value.copy(_sc).multiplyScalar(day*(1-rn)*(1-cl*.5))}else{uSpecDir.value.copy(_md);uSpecCol.value.copy(MOON).multiplyScalar(.55*(1-rn)*(1-cl*.5)*smooth(-.08,-.25,el))}uCaustic.value=day*(1-rn*.85)*(1-cl*.5);WU.uHor.value.copy(_fog);WU.uZen.value.copy(_zen);WU.uLight.value=.1+.9*day*(1-rn*.4);
cloudCol.value.copy(CLD.night).lerp(CLD.day,day).lerp(HZ.dusk,dusk*.45);if(rn)cloudCol.value.multiplyScalar(.55);cloudOp.value=clamp(.5+cl*.3+rn*.5,0,1);cloudOfs.value.set(tt*.0016,tt*.0007);
WIND.value=1+rn*1.6+cl*.3+stormK*2.4;terrainMat.roughness=.96-wetG*.42;terrainMat.color.setScalar(1-wetG*.25);
let fl=null,fd=99;for(const s of structs)if(s.t==='fire'&&s.fl){s.flame.visible=!!s.burning;const d=dist(s,pp);if(s.burning&&d<90){if(d<fd){fd=d;fl=s}s.fl.forEach((sp,i)=>{const k=.75+.25*Math.sin(tt*9+i*1.7)+.1*Math.sin(tt*23+i);sp.scale.set(.55*k,(1+(i%2)*.35)*k,1);sp.position.y=.38+.1*Math.sin(tt*7+i)});s.sm.forEach((sp,i)=>{const p=(tt*.22+i/s.sm.length)%1;sp.position.set(Math.sin(i*2+tt*.5)*.3*p,.9+p*3.6,Math.cos(i*1.3+tt*.4)*.3*p);sp.scale.setScalar(.5+p*2.4);sp.material.opacity=.2*(1-p)*(rn?.5:1)})}}
if(fl){fireLight.position.set(fl.x,H(fl.x,fl.z)+1,fl.z);fireLight.intensity=(2.4+Math.sin(now*.02)*.35+Math.sin(now*.047)*.25)*(1-day*.7)*POINT_GAIN}else fireLight.intensity=0;
const tOn=!!(S&&S.torch>0);torchM.visible=tOn;if(tOn){const f=torchM.userData.f;f.scale.set(.38+.05*Math.sin(tt*11),.55+.08*Math.sin(tt*13),1);f.getWorldPosition(_tv);torchLight.position.copy(_tv);torchLight.intensity=(2+Math.sin(tt*17)*.2)*(1-day*.7)*POINT_GAIN}else torchLight.intensity=0;
rain.visible=!!rn;rain.rotation.z=stormK*.4;if(rn){const p=rainGeo.attributes.position;for(let i=0;i<RN;i++){let y=p.array[i*6+1]-26*dt;if(y<0)y+=26;p.array[i*6+1]=y;p.array[i*6+4]=y+.6}p.needsUpdate=true;rain.position.set(pp.x,pp.y,pp.z)}
const cdW=(camera.aspect<1?17:13)*G.zoom;camT.lerp(pp,.12);const tx=camT.x,ty=camT.y+1.4,tz=camT.z,dx=Math.sin(G.yaw)*Math.cos(G.pitch),dy=Math.sin(G.pitch),dz=Math.cos(G.yaw)*Math.cos(G.pitch);const want=Math.max(2.4,Math.min(cdW,camHit(tx,ty,tz,dx,dy,dz,cdW)-.9));camD+=(want-camD)*(want<camD?.3:.05);let cx=tx+dx*camD,cz=tz+dz*camD,cy=ty+dy*camD;cy=Math.max(cy,H(cx,cz)+1.1,.8);camera.position.set(cx,cy,cz);camera.lookAt(tx,ty-.15,tz);updGrass(pp,dt);updSea(camera.position);
uP.value.copy(pp);
if(S)updChunks(pp.x,pp.z,1);
renderer.compute(waveCompute);if(grassCompute)renderer.compute(grassCompute);render()}


