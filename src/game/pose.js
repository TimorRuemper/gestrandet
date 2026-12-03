// Sitzen und Liegen (3.12.2026): Die Figur sitzt auf der Sitzfläche von Hocker, Stuhl und Bank, auf dem Boden oder liegt
// auf einem Lager. Die Pose hängt an der laufenden Arbeit (G.act.pose) und wird jedes Bild nach der Bodenhöhe gesetzt;
// nach dem Aufstehen steht die Figur wieder dort, wo sie vorher stand.
import { H } from '../world/terrain.js';
import { SD } from './structures.js';
import { player } from './player.js';

// Maße der Figur (player.js): Hüftgelenk 0,8 m über den Füßen, Oberschenkel bis zum Knie 0,42 m, Unterschenkel mit Fuß 0,41 m.
const HIP=.8,THIGH=.42,SHIN=.41,BUTT=.09,BACK=.13,HALF=.85;
// Energie pro Stunde beim Ausruhen: Boden langsamer als Hocker (6), Stuhl und Bank (8); Liegen etwas besser.
export const REST_GROUND=4,REST_LIE=9;
// Sitzhöhe (Oberkante) und wie weit die Hüfte von der Mitte nach hinten rückt.
export const SEAT={stool:[.51,.03],chair:[.55,.07],bench:[.59,.02]};
// Liegeplatz je Bau: Mitte lokal (x, z), Höhe der Liegefläche über dem Bauplatz, Körper längs der lokalen z- (0) oder x-Achse (1).
const LIE={lean:[0,-.15,.1,1],leanto:[0,0,.08,1],bed:[0,0,.56,0],hut:[0,0,1.1,0],cabin:[0,0,.06,1]};
export const toW=(s,lx,lz)=>{const c=Math.cos(s.rot),n=Math.sin(s.rot);return{x:s.x+lx*c+lz*n,z:s.z-lx*n+lz*c}};
export const canLie=s=>!!LIE[s.t]&&s.stage>=SD[s.t].bed;
// Wo eine Liegestatt in einem Unterstand steht: auf dem Lagerplatz, längs ausgerichtet (im Notdach weiter vorn, wo das Dach höher ist).
export function bedSlot(s){const[lx,lz0,,ax]=LIE[s.t],lz=s.t==='lean'?.15:lz0,c=toW(s,lx,lz);return{x:c.x,z:c.z,rot:s.rot+(ax?Math.PI/2:0)}}

export function lieOn(s){const[lx,lz,y,ax]=LIE[s.t],c=toW(s,lx,lz),yaw=s.rot+(ax?Math.PI/2:0);
 return{k:'lie',x:c.x+Math.sin(yaw)*HALF,z:c.z+Math.cos(yaw)*HALF,y:H(s.x,s.z)+y,yaw}}
// Hocker und Bank: zur Seite, von der die Figur kommt. Der Stuhl hat die Lehne hinten (lokal −z).
export function sitOn(s){const[sy,back]=SEAT[s.t],p=player.position;let yaw=s.rot;
 if(s.t!=='chair'&&(p.x-s.x)*Math.sin(s.rot)+(p.z-s.z)*Math.cos(s.rot)<0)yaw+=Math.PI;
 return{k:'seat',x:s.x-Math.sin(yaw)*back,z:s.z-Math.cos(yaw)*back,y:H(s.x,s.z)+sy,g:H(s.x,s.z),yaw}}
// Am Platz der Figur hinsetzen oder hinlegen (Bodenhöhe kommt aus der Schleife, auch auf dem Hüttenboden).
export const onGround=(k='ground')=>({k,x:player.position.x,z:player.position.z,y:null,yaw:player.rotation.y});

let cur=null;
// Stehplatz der Figur, auch während sie sitzt oder liegt (für den Spielstand).
export const standPos=()=>cur?cur.from:player.position;
export function pose(P){const pp=player.position,ud=player.userData;if(cur!==P){if(cur)unpose();cur=P;P.from={x:pp.x,z:pp.z}}
 const g=P.y??pp.y;pp.x=P.x;pp.z=P.z;player.rotation.y=P.yaw;ud.armL.rotation.z=ud.armR.rotation.z=0;
 if(P.k==='seat'){const hip=P.y-P.g+BUTT,a=Math.acos(Math.min(1,Math.max(0,(hip-SHIN)/THIGH)));pp.y=P.g+hip-HIP;player.rotation.x=0;
  ud.legL.rotation.x=ud.legR.rotation.x=-a;ud.kneeL.rotation.x=ud.kneeR.rotation.x=a;ud.armL.rotation.x=ud.armR.rotation.x=-.5}
 else if(P.k==='ground'){pp.y=g+BUTT-HIP;player.rotation.x=0;ud.legL.rotation.x=-1.5;ud.legR.rotation.x=-1.42;ud.kneeL.rotation.x=.12;ud.kneeR.rotation.x=.35;
  ud.armL.rotation.x=ud.armR.rotation.x=.55;ud.armL.rotation.z=-.25;ud.armR.rotation.z=.25}
 else{pp.y=g+BACK;player.rotation.x=-Math.PI/2;ud.legL.rotation.x=ud.legR.rotation.x=0;ud.kneeL.rotation.x=ud.kneeR.rotation.x=.04;
  ud.armL.rotation.x=ud.armR.rotation.x=0;ud.armL.rotation.z=-.12;ud.armR.rotation.z=.12}}
// Nur zurücksetzen, wenn die Figur noch am Sitz- oder Liegeplatz ist (nicht nach Laden oder neuem Spiel).
export function unpose(){if(!cur)return;const pp=player.position,ud=player.userData;if(Math.hypot(pp.x-cur.x,pp.z-cur.z)<.3){pp.x=cur.from.x;pp.z=cur.from.z}cur=null;
 player.rotation.x=0;ud.kneeL.rotation.x=ud.kneeR.rotation.x=.08;ud.armL.rotation.z=ud.armR.rotation.z=0}
