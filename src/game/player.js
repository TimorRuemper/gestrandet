// Spielfigur (aus Primitiven), Silhouette hinter Verdeckungen, Krabben. Aus dem Prototyp (Teil 08).
import * as THREE from 'three/webgpu';
import { scene, RAW } from '../render/renderer.js';
import { M } from '../render/materials.js';
import { TX } from '../render/textures.js';
import { E } from '../world/generate.js';

export const player = new THREE.Group();
export let torchM = null, MAT = null;
export const crabs = [];

// Erst nach den Texturen aufrufen (Fackelflamme).
export function initPlayer() {
MAT={skin:M(0xc08060,.6),shirt:M(0xd9ccad,.9),shorts:M(0x56626d,.9),hair:M(0x2a1d14,.75),crab:M(0xd2562c,.5),knife:new THREE.MeshStandardMaterial({color:RAW(0xc8ccd0),roughness:.3,metalness:.8}),stick:M(0x7a5a3a)};
{const mk2=(geo,mat,x,y,z,parent=player,rx=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.x=rx;m.castShadow=true;parent.add(m);return m},C=(a,b,h,s=10)=>new THREE.CylinderGeometry(a,b,h,s);
const legL=new THREE.Group(),legR=new THREE.Group(),armL=new THREE.Group(),armR=new THREE.Group();
for(const L of[legL,legR]){mk2(C(.09,.08,.32),MAT.shorts,0,-.16,0,L);mk2(C(.065,.05,.44),MAT.skin,0,-.54,0,L);mk2(new THREE.BoxGeometry(.1,.06,.23),MAT.skin,0,-.77,.04,L)}legL.position.set(-.1,.8,0);legR.position.set(.1,.8,0);
for(const A of[armL,armR]){mk2(new THREE.SphereGeometry(.07,10,8),MAT.shirt,0,0,0,A);mk2(C(.065,.058,.26),MAT.shirt,0,-.14,0,A);mk2(C(.05,.042,.3),MAT.skin,0,-.42,0,A);mk2(new THREE.SphereGeometry(.048,8,6),MAT.skin,0,-.6,0,A)}armL.position.set(-.25,1.37,0);armR.position.set(.25,1.37,0);
player.add(legL,legR,armL,armR);mk2(C(.19,.17,.18),MAT.shorts,0,.82,0);mk2(C(.2,.18,.6),MAT.shirt,0,1.12,0);mk2(C(.055,.06,.1),MAT.skin,0,1.46,0);
const head=mk2(new THREE.SphereGeometry(.125,16,12),MAT.skin,0,1.6,0);head.scale.set(1,1.12,1.05);mk2(new THREE.SphereGeometry(.132,16,10,0,Math.PI*2,0,Math.PI*.55),MAT.hair,0,1.62,-.012);mk2(new THREE.SphereGeometry(.03,6,4),MAT.skin,0,1.59,.12);
mk2(new THREE.BoxGeometry(.025,.035,.26),MAT.knife,0,-.62,.12,armR);
torchM=new THREE.Group();mk2(C(.025,.03,.6),MAT.stick,0,-.55,.18,torchM,.9);const tf=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.flame,color:RAW(0xffb050),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));tf.position.set(0,-.33,.42);tf.scale.set(.4,.6,1);torchM.add(tf);torchM.userData.f=tf;torchM.visible=false;armL.add(torchM);
player.userData={legL,legR,armL,armR}}
scene.add(player);
// Silhouette: jede Figurfläche bekommt eine Kopie, die nur dort zeichnet, wo etwas davor steht (Tiefentest "größer").
{const sil=new THREE.MeshBasicMaterial({color:RAW(0xe8c99a),depthWrite:false,depthFunc:THREE.GreaterDepth,fog:false,toneMapped:false}),L=[];player.traverse(m=>{if(m.isMesh)L.push(m)});for(const m of L){m.renderOrder=2;const s=new THREE.Mesh(m.geometry,sil);s.renderOrder=1;s.castShadow=false;m.add(s)}}
}

export function makeCrabs(){for(const e of E)if(e.t==='crab'){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(.17,10,6),MAT.crab);b.scale.set(1,.45,.8);b.position.y=.09;b.castShadow=true;g.add(b);for(const z of[.12,-.12]){const c=new THREE.Mesh(new THREE.SphereGeometry(.06,8,6),MAT.crab);c.position.set(.19,.1,z);c.scale.set(1.3,.8,1);g.add(c)}for(let i=0;i<6;i++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.18,4),MAT.crab);l.position.set(-.06+(i%3)*.06,.05,i<3?.15:-.15);l.rotation.x=i<3?.9:-.9;g.add(l)}g.userData.obj=e;e.g=g;g.visible=false;scene.add(g);crabs.push(e)}}

