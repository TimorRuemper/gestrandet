// Weltgenerierung. Unverändert aus dem Prototyp: gleicher Seed, gleiche Reihenfolge der scatter-Aufrufe.
// Spielstände verweisen per Index auf E, jede Änderung hier macht alte Stände unbrauchbar (siehe tests/world.test.js).
import { mulberry } from '../core/util.js';
import { H, ISL, HALF, RIM, LAKE_Y, STREAM, coastR, cliffF, vdOf, fdOf, streamDist, slopeAt, inCrater } from './terrain.js';
import { ET, blkR } from './types.js';

export const E=[],GRID=new Map(),GC=16,grnd=mulberry(20261201);
const gk=(x,z)=>Math.floor((x+HALF)/GC)*1000+Math.floor((z+HALF)/GC);
export function addE(t,x,z,o={}){const T=ET[t],e={i:E.length,t,x,z,y:H(x,z),ry:o.ry??grnd()*6.283,s:o.s??1,sh:o.sh??1,v:o.v??0,tint:o.tint??(.88+grnd()*.24),res:{}};for(const k in T.res)e.res[k]=T.res[k][0];E.push(e);const k=gk(x,z);let a=GRID.get(k);if(!a)GRID.set(k,a=[]);a.push(e);return e}
export function near(x,z,r,f){const out=[],c0=Math.floor((x-r+HALF)/GC),c1=Math.floor((x+r+HALF)/GC),d0=Math.floor((z-r+HALF)/GC),d1=Math.floor((z+r+HALF)/GC);for(let cx=c0;cx<=c1;cx++)for(let cz=d0;cz<=d1;cz++){const a=GRID.get(cx*1000+cz);if(a)for(const e of a)if(Math.hypot(e.x-x,e.z-z)<=r&&(!f||f(e)))out.push(e)}return out}
export const free=(x,z,r)=>!near(x,z,r+1.2,e=>blkR(e)>0&&Math.hypot(e.x-x,e.z-z)<r+blkR(e)).length;
export const SPAWN=(()=>{const a=1.75;for(let r=ISL*1.2;r>0;r-=.5){const x=Math.cos(a)*r,z=Math.sin(a)*r;if(H(x,z)>.75)return{x:Math.cos(a)*(r-7),z:Math.sin(a)*(r-7),cx:Math.cos(a)*r,cz:Math.sin(a)*r}}return{x:0,z:0,cx:0,cz:0}})();
export function gi(x,z){const a=Math.atan2(z,x);return{h:H(x,z),e:Math.hypot(x,z)/coastR(a),cl:cliffF(a),vd:vdOf(x,z),fd:fdOf(x,z),sd:streamDist(x,z)}}
function scatter(cell,fn){for(let gx=-HALF;gx<HALF;gx+=cell)for(let gz=-HALF;gz<HALF;gz+=cell){const x=gx+grnd()*cell,z=gz+grnd()*cell;if(Math.hypot(x,z)>ISL*1.12)continue;fn(x,z,Math.hypot(x-SPAWN.x,z-SPAWN.z))}}
const forest=i=>i.h>5&&i.e<.86&&i.vd>RIM*1.02;
export function generate(){
scatter(30,(x,z,sd)=>{const i=gi(x,z);if(sd<14||i.h<8||i.h>85||!forest(i)||slopeAt(x,z)>.7)return;if(grnd()<.5&&free(x,z,1.2)){addE('giant',x,z,{s:.85+grnd()*.35});if(grnd()<.65){const a=grnd()*6.28;addE('liana',x+Math.cos(a)*2.4,z+Math.sin(a)*2.4)}}});
scatter(8.5,(x,z,sd)=>{const i=gi(x,z);if(sd<12||!forest(i)||slopeAt(x,z)>.95)return;if(grnd()<(i.h>115?.12:.45+i.fd*.35)&&free(x,z,.6))addE('tree',x,z,{v:grnd()<.5?0:1,s:i.h>100?.8+grnd()*.3:1+grnd()*.55})});
scatter(8,(x,z,sd)=>{const i=gi(x,z);if(sd<4||i.h<.85||i.h>25||slopeAt(x,z)>.6)return;const p=i.e>.84&&i.e<.985?.75*(1-i.cl*.7):i.h<18?.04:0;if(grnd()<p&&free(x,z,.5)){const out=Math.atan2(z,x);addE('palm',x,z,{v:Math.floor(grnd()*3),ry:-out+(grnd()-.5)*1.2,s:.85+grnd()*.3});if(grnd()<.45){const a=grnd()*6.28,r=1.2+grnd()*2,cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r;if(H(cx,cz)>.8)addE('cocog',cx,cz)}}});
scatter(13,(x,z,sd)=>{const i=gi(x,z);if(sd<6||i.h<.9||i.e<.8||i.e>.96||i.cl>.6)return;if(grnd()<.3&&free(x,z,.6))addE('pandanus',x,z,{s:.85+grnd()*.3})});
scatter(15,(x,z,sd)=>{const i=gi(x,z);if(sd<6||i.h<1)return;const p=(i.e>.78&&i.e<.92?.25:0)+(i.sd<14&&i.sd>4?.35:0);if(grnd()<p&&free(x,z,.6))addE('hibiscus',x,z,{s:.8+grnd()*.4})});
scatter(18,(x,z,sd)=>{const i=gi(x,z);if(sd<10||i.sd<5||i.sd>30||i.h<4||i.e>.9)return;if(grnd()<.55&&free(x,z,1.4))addE('bamboo',x,z,{s:.85+grnd()*.3})});
scatter(20,(x,z,sd)=>{const i=gi(x,z);if(sd<8||i.h<3||i.h>70)return;const p=(i.sd<45&&i.sd>4?.35:0)+(i.e>.78&&i.e<.86?.08:0);if(grnd()<p&&free(x,z,.6))addE('banana',x,z,{s:.9+grnd()*.3})});
scatter(20,(x,z,sd)=>{const i=gi(x,z);if(sd<6||i.h<1||inCrater(x,z))return;const p=i.h>110?.4:i.cl>.4&&i.e>.9?.35:.07;if(grnd()<p&&free(x,z,1))addE('rock',x,z,{s:.6+grnd()*1.4})});
scatter(26,(x,z,sd)=>{const i=gi(x,z);if(i.h<70||i.vd<RIM*.95)return;const p=i.vd<RIM*1.2?.35:.22;if(slopeAt(x,z)<1.3&&grnd()<p&&free(x,z,1))addE('basalt',x,z)});
scatter(22,(x,z,sd)=>{const i=gi(x,z);if(i.vd<RIM||i.vd>RIM*1.3||i.h<95)return;if(grnd()<.2)addE('obsid',x,z)});
scatter(11,(x,z,sd)=>{const i=gi(x,z);if(sd<8||!forest(i)||slopeAt(x,z)>.95)return;if(grnd()<.3&&free(x,z,.4))addE('sapling',x,z,{s:.9+grnd()*.3})});
scatter(24,(x,z,sd)=>{const i=gi(x,z);if(sd<10||!forest(i))return;if(grnd()<.3&&free(x,z,1.5))addE('deadlog',x,z)});
scatter(16,(x,z,sd)=>{const i=gi(x,z);if(i.h<.8||i.h>2||i.e<.965||i.e>.992||i.cl>.5)return;if(grnd()<.25)addE('drift',x,z)});
scatter(6,(x,z,sd)=>{const i=gi(x,z);if(sd<5||i.h<.8||i.e<.9||i.e>.965)return;if(grnd()<.4*(1-i.cl)&&free(x,z,.8))addE('shrub',x,z,{s:.8+grnd()*.5})});
scatter(22,(x,z,sd)=>{const i=gi(x,z);if(i.e<.982||i.e>1||i.h<-.3||i.h>1.3)return;if(grnd()<(i.cl>.3?.5:.15))addE('pool',x,z)});
scatter(18,(x,z,sd)=>{const i=gi(x,z);if(i.cl<.5||i.e<.93||i.e>.975)return;if(grnd()<.35)addE('nest',x,z)});
scatter(55,(x,z,sd)=>{const i=gi(x,z);if(!forest(i))return;if(grnd()<.35)addE('burrow',x,z)});
scatter(16,(x,z,sd)=>{const i=gi(x,z);if(sd<5||i.h<2||i.e>.93||i.vd<RIM)return;if(grnd()<(i.fd<.45||i.e>.86?.3:.08)&&free(x,z,.4))addE('fiber',x,z)});
scatter(8,(x,z,sd)=>{const i=gi(x,z);if(sd<22||!forest(i)||i.h>100||i.e>.85||i.sd<7||slopeAt(x,z)>.8)return;if(grnd()<.42+(i.fd-.5)*.6&&free(x,z,.8))addE('brush',x,z,{s:.8+grnd()*.5})});
scatter(5.2,(x,z,sd)=>{const i=gi(x,z);if(sd<4)return;const ok=forest(i)||(i.h>100&&i.vd>RIM)||(inCrater(x,z)&&i.h>LAKE_Y+.5&&i.h<LAKE_Y+12);if(ok&&grnd()<.3)addE('fern',x,z,{s:.8+grnd()*.6})});
scatter(3.6,(x,z,sd)=>{const i=gi(x,z);const ok=(i.h>1.2&&i.e<.95&&i.vd>RIM*.95&&(i.fd<.42||i.h>110||i.e>.86))||(inCrater(x,z)&&i.h>LAKE_Y+.3&&i.h<LAKE_Y+8);if(ok&&grnd()<.35)addE('grass',x,z,{s:.8+grnd()*.6})});
scatter(4,(x,z,sd)=>{const i=gi(x,z);const ok=(inCrater(x,z)&&i.h>LAKE_Y-.4&&i.h<LAKE_Y+.8)||(i.sd>2.4&&i.sd<4.2&&i.h>1);if(ok&&grnd()<.5)addE('reed',x,z)});
scatter(9,(x,z,sd)=>{const i=gi(x,z);if(i.e<.93||i.e>.99||i.h<.8)return;if(grnd()<.12)addE('pebbles',x,z)});
scatter(26,(x,z,sd)=>{const i=gi(x,z);if(i.e<.95||i.e>.99||i.h<.8||i.h>2||i.cl>.5)return;if(grnd()<.35)addE('crab',x,z)});
for(let k=2;k<16;k+=3){const a=STREAM[k],b=STREAM[k+1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),sd=k%2?1:-1;addE('clay',a[0]-dz/l*4.6*sd,a[1]+dx/l*4.6*sd)}
addE('spring',STREAM[0][0],STREAM[0][1]);
// Startbucht: ein paar sichere Funde
const ax=SPAWN.x-SPAWN.cx,az=SPAWN.z-SPAWN.cz,al=Math.hypot(ax,az),ix=ax/al,iz=az/al,px=-iz,pz=ix;
addE('drift',SPAWN.x+px*5-ix*3,SPAWN.z+pz*5-iz*3);addE('cocog',SPAWN.x-px*3+ix*2,SPAWN.z-pz*3+iz*2);addE('cocog',SPAWN.x+px*2+ix*3,SPAWN.z+pz*2+iz*3);
addE('fiber',SPAWN.x+ix*14+px*4,SPAWN.z+iz*14+pz*4);addE('pool',SPAWN.cx+px*9+ix*.5,SPAWN.cz+pz*9+iz*.5);addE('shrub',SPAWN.x+ix*9-px*6,SPAWN.z+iz*9-pz*6);addE('palm',SPAWN.x-px*7+ix*4,SPAWN.z-pz*7+iz*4,{v:1,ry:-Math.atan2(SPAWN.z,SPAWN.x)});
}

