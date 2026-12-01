// Karte mit Fog of War. Aus dem Prototyp (Teil 14). Kartenfarben sind sRGB-Werte fürs Canvas, daher ohne Umrechnung (LIN).
import * as THREE from 'three/webgpu';
import { $, clamp } from '../core/util.js';
import { H, RIM, LAKE_Y, eOf, vdOf, fdOf, streamDist } from '../world/terrain.js';
import { MAPN, MAPW, explored } from '../game/state.js';
import { structs } from '../game/structures.js';
import { player } from '../game/player.js';

const LIN = THREE.LinearSRGBColorSpace, _c2 = new THREE.Color();
let mapBase=null;
export function renderMapBase(){const N=300,cv=document.createElement('canvas');cv.width=cv.height=N;const ctx=cv.getContext('2d'),img=ctx.createImageData(N,N),c=new THREE.Color();
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=-MAPW/2+(i+.5)/N*MAPW,z=-MAPW/2+(j+.5)/N*MAPW,h=H(x,z),e=eOf(x,z),vd=vdOf(x,z);
 if(vd<RIM*.92&&h<LAKE_Y)c.setHex(0x4d7d72,LIN);else if(h<-4)c.setHex(0x2a6a86,LIN);else if(h<0)c.setHex(0x5fb3b8,LIN);else if(streamDist(x,z)<2.8)c.setHex(0x4f97a8,LIN);else if(e>.9&&h<2.3)c.setHex(0xe2d2a2,LIN);else if(h>128)c.setHex(0x8c8a6c,LIN);else if(e<.86&&h>5&&vd>RIM)c.setHex(0x3f6e34,LIN).lerp(_c2.setHex(0x4f7d3c,LIN),fdOf(x,z));else c.setHex(0x7fa05a,LIN);
 if(h>0){const sh=clamp(1+(H(x-3,z-3)-h)*.05,.7,1.25);c.multiplyScalar(sh)}
 const o=(j*N+i)*4;img.data[o]=c.r*255;img.data[o+1]=c.g*255;img.data[o+2]=c.b*255;img.data[o+3]=255}
ctx.putImageData(img,0,0);mapBase=cv}
export function reveal(x,z,r){const cs=MAPW/MAPN,i0=Math.max(0,Math.floor((x-r+MAPW/2)/cs)),i1=Math.min(MAPN-1,Math.floor((x+r+MAPW/2)/cs)),j0=Math.max(0,Math.floor((z-r+MAPW/2)/cs)),j1=Math.min(MAPN-1,Math.floor((z+r+MAPW/2)/cs));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const cx=-MAPW/2+(i+.5)*cs,cz=-MAPW/2+(j+.5)*cs;if(Math.hypot(cx-x,cz-z)<=r)explored[j*MAPN+i]=1}}
export function openMap(){$('#map').hidden=false;const cv=$('#mapc'),N=Math.round(cv.clientWidth*Math.min(devicePixelRatio,2))||600;cv.width=cv.height=N;const ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.drawImage(mapBase,0,0,N,N);
const cs=N/MAPN;ctx.fillStyle='#d8cdb2';for(let j=0;j<MAPN;j++)for(let i=0;i<MAPN;i++)if(!explored[j*MAPN+i])ctx.fillRect(Math.floor(i*cs),Math.floor(j*cs),Math.ceil(cs)+1,Math.ceil(cs)+1);
const w2m=(x,z)=>[(x+MAPW/2)/MAPW*N,(z+MAPW/2)/MAPW*N],u=N/300;
for(const s of structs){const[mx,my]=w2m(s.x,s.z);ctx.fillStyle='#ff8a3d';ctx.strokeStyle='#2b2a22';ctx.lineWidth=u;ctx.beginPath();ctx.arc(mx,my,3.2*u,0,7);ctx.fill();ctx.stroke()}
const[px,py]=w2m(player.position.x,player.position.z);ctx.save();ctx.translate(px,py);ctx.rotate(Math.PI-player.rotation.y);ctx.fillStyle='#c0392b';ctx.strokeStyle='#fff';ctx.lineWidth=1.2*u;ctx.beginPath();ctx.moveTo(0,-7*u);ctx.lineTo(5*u,6*u);ctx.lineTo(0,3*u);ctx.lineTo(-5*u,6*u);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
ctx.fillStyle='#2b2a22';ctx.font=`600 ${14*u}px Fraunces,serif`;ctx.textAlign='center';ctx.fillText('N',N-16*u,22*u);ctx.beginPath();ctx.moveTo(N-16*u,26*u);ctx.lineTo(N-16*u,44*u);ctx.strokeStyle='#2b2a22';ctx.lineWidth=1.5*u;ctx.stroke();
const sb=100/MAPW*N;ctx.fillRect(14*u,N-18*u,sb,3*u);ctx.font=`${11*u}px "Barlow Semi Condensed",sans-serif`;ctx.textAlign='left';ctx.fillText('100 m',14*u,N-24*u)}
$('#map-x').onclick=()=>$('#map').hidden=true;


