// Kamera-Kollision: tiefe Third-Person-Kamera, die bei dichten Baumkronen näher an die Figur rückt
// (Strahl gegen Kronen als Kugeln). Keine Ausblendung von Objekten (Entscheidung, siehe CLAUDE.md). Aus dem Prototyp (Teil 18).
import * as THREE from 'three/webgpu';
import { near } from '../world/generate.js';
import { TPL } from '../render/templates.js';

export const camT = new THREE.Vector3();
export function crownOf(e){if(e.cr!==undefined)return e.cr;const s=e.s;let c=null;switch(e.t){case'tree':case'giant':{const K=TPL[e.t==='tree'?'tree'+e.v:'giant'].crown;c=[e.x,e.y+K[0]*s,e.z,K[1]*s];break}case'palm':{const T=TPL['palm'+e.v].top,cs=Math.cos(e.ry),sn=Math.sin(e.ry);c=[e.x+T[0]*s*cs,e.y+T[1]*s,e.z-T[0]*s*sn,3.4*s];break}case'pandanus':c=[e.x+.4*s,e.y+5.6*s,e.z,2.3*s];break;case'hibiscus':c=[e.x,e.y+3*s,e.z,2.6*s];break;case'sapling':c=[e.x,e.y+4.3*s,e.z,1.5*s];break;case'banana':c=[e.x,e.y+2.9,e.z,1.4];break;case'bamboo':c=[e.x,e.y+6,e.z,1.6];break}e.cr=c;return c}
const CROWN={tree:1,giant:1};
export function camHit(ox,oy,oz,dx,dy,dz,L){let best=1e9;const seen=new Set();for(let s=0;s<=L+4;s+=5){for(const e of near(ox+dx*s,oz+dz*s,9,e=>CROWN[e.t])){if(seen.has(e))continue;seen.add(e);if(e.t==='sapling'&&!e.res.pole||e.t==='bamboo'&&!e.res.stalk||e.res.cut)continue;const c=crownOf(e);if(!c)continue;const mx=ox-c[0],my=oy-c[1],mz=oz-c[2],b=mx*dx+my*dy+mz*dz,cc=mx*mx+my*my+mz*mz-c[3]*c[3],di=b*b-cc;if(di<0)continue;const sq=Math.sqrt(di),t0=-b-sq,t1=-b+sq;const t=t0>0?t0:-1;if(t>=0&&t<best)best=t}}return best}