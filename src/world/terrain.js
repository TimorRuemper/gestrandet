// Inselform (Vorbild Tikopia, maßstäblich verkleinert). Reine Funktionen ohne three.js, in Node testbar.
// Unverändert aus dem Prototyp übernommen: H(x,z) bestimmt die Weltgenerierung und damit die Spielstände.
import { clamp, lerp, smooth, vn, fbm } from '../core/util.js';

export const ISL=560,VX=-70,VZ=-90,RIM=115,RIMH=125,LAKE_Y=5,CH=64,HALF=768;
export const coastR=a=>ISL+50*Math.sin(a*3+1)+30*Math.sin(a*5+2.3)+16*Math.sin(a*11+.7);
export const cliffF=a=>Math.pow(Math.max(0,Math.cos(a+Math.PI/2)),3);
export const STREAM=(()=>{const a0=.35,r0=RIM+75,sx=VX+Math.cos(a0)*r0,sz=VZ+Math.sin(a0)*r0,ae=.62,ce=coastR(ae)*1.05,ex=Math.cos(ae)*ce,ez=Math.sin(ae)*ce,dx=ez-sz,dz=-(ex-sx),l=Math.hypot(dx,dz),pts=[];for(let i=0;i<=18;i++){const t=i/18,m=Math.sin(t*Math.PI*3.3)*26*Math.sin(t*Math.PI);pts.push([sx+(ex-sx)*t+dx/l*m,sz+(ez-sz)*t+dz/l*m])}return pts})();
export const SBB=[Math.min(...STREAM.map(p=>p[0]))-14,Math.min(...STREAM.map(p=>p[1]))-14,Math.max(...STREAM.map(p=>p[0]))+14,Math.max(...STREAM.map(p=>p[1]))+14];
export function streamDist(x,z){if(x<SBB[0]||x>SBB[2]||z<SBB[1]||z>SBB[3])return 99;let b=99;for(let i=0;i<STREAM.length-1;i++){const a=STREAM[i],c=STREAM[i+1],vx=c[0]-a[0],vz=c[1]-a[1];let t=((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz);t=t<0?0:t>1?1:t;const d=Math.hypot(x-a[0]-vx*t,z-a[1]-vz*t);if(d<b)b=d}return b}
export function H0(x,z){const a=Math.atan2(z,x),d=Math.hypot(x,z),cr=coastR(a),e=d/cr,cl=cliffF(a),inl=clamp(1-e,0,1);
let h=3+28*Math.pow(inl,1.1)+(fbm(x*.005+5,z*.005+3)-.5)*44*Math.min(1,inl*2.2)+(vn(x*.035,z*.035)-.5)*2.5+cl*24*smooth(.7,.93,e);
const vd=Math.hypot(x-VX,z-VZ);
if(vd<RIM+280){const va=Math.atan2(z-VZ,x-VX),br=Math.pow(Math.max(0,Math.cos(va-2.9)),10),rh=(RIMH+20*Math.sin(va*3+.5)+10*Math.sin(va*7+1.3)+(vn(Math.cos(va)*2+20,Math.sin(va)*2+20)-.5)*24)*(1-.8*br);
 if(vd>=RIM)h+=rh*Math.pow(1-(vd-RIM)/280,1.7);else h=lerp(-7,h+rh,Math.pow(smooth(RIM*(.6-.45*br),RIM,vd),1.6))}
if(e<1)h+=(.9-h)*smooth(.86+cl*.105,1,e);
else h=.9-3.2*smooth(1,1.035,e)+.9*Math.exp(-Math.pow((e-1.12)/.012,2))-26*smooth(1.14,1.32,e);
return h}
export function H(x,z){let h=H0(x,z);const d=streamDist(x,z);if(d<10)h-=2.8*Math.pow(1-d/10,2)*smooth(-2,.6,h);return h}
export const eOf=(x,z)=>Math.hypot(x,z)/coastR(Math.atan2(z,x)),vdOf=(x,z)=>Math.hypot(x-VX,z-VZ),fdOf=(x,z)=>fbm(x*.012+40,z*.012+11);
export function slopeAt(x,z){const d=.9;return Math.hypot(H(x+d,z)-H(x-d,z),H(x,z+d)-H(x,z-d))/(2*d)}
export const inCrater=(x,z)=>vdOf(x,z)<RIM*.92;

