// Bauten: Definitionen (Abschnitte, Material), Modelle je Abschnitt, Anlegen und Aktualisieren. Aus dem Prototyp (Teil 07).
// Effektfarben laufen über RAW(), damit sie so kräftig bleiben wie in r128.
import * as THREE from 'three/webgpu';
import { H } from '../world/terrain.js';
import { scene, RAW } from '../render/renderer.js';
import { SMAT } from '../render/materials.js';
import { TX } from '../render/textures.js';
import { rockGeo, _up } from '../render/templates.js';

export const ghostMat=new THREE.MeshBasicMaterial({color:RAW(0x9fd36b),transparent:true,opacity:.42,depthWrite:false});
export function mm(g,geo,mat,x,y,z,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;g.add(m);return m}
export const stk=(g,len,x,y,z,rx=0,ry=0,rz=0,r=.05,mat=SMAT.wood)=>mm(g,new THREE.CylinderGeometry(r*.9,r,len,7),mat,x,y,z,rx,ry,rz);
const bx=(g,w,h,d,x,y,z,mat,rx=0,ry=0,rz=0)=>mm(g,new THREE.BoxGeometry(w,h,d),mat,x,y,z,rx,ry,rz);
function segM(g,a,b,r,mat){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,7),mat);m.position.set(a[0]+dx/2,a[1]+dy/2,a[2]+dz/2);m.quaternion.setFromUnitVectors(_up,new THREE.Vector3(dx/L,dy/L,dz/L));m.castShadow=true;g.add(m);return m}
export const SD={
fire:{n:'Feuerstelle',r:1,blk:.55,d:'Kochen, Wasser abkochen, Wärme, Licht',stages:[{n:'Steinkreis legen',min:30,req:{stein:6,ast:2}}]},
leanto:{n:'Unterstand',r:1.8,d:'Schutz vor Regen, besserer Schlaf',stages:[{n:'Rahmen aufstellen',min:90,req:{stange:3,schnur:2}},{n:'Dachlatten binden',min:60,req:{ast:8,schnur:1}},{n:'Mit Palmwedeln decken',min:120,req:{palmwedel:8}},{n:'Farnlager auslegen',min:30,req:{farnwedel:6}}],roof:3,bed:4,warm:2.5},
hut:{n:'Pfahlhütte',r:2.4,d:'Trocken, warm, über dem Boden. Das große Ziel.',stages:[{n:'Pfosten eingraben',min:150,req:{stange:4}},{n:'Bodenrahmen binden',min:120,req:{stange:4,seil:2}},{n:'Bambusboden verlegen',min:180,req:{bambus:10,liane:4}},{n:'Wände flechten',min:240,req:{ast:16,liane:6}},{n:'Dachstuhl richten',min:120,req:{stange:4,seil:2}},{n:'Dach mit Pandanus decken',min:240,req:{pandanusblatt:16}},{n:'Schlafmatte auslegen',min:15,req:{matte:1}}],roof:6,bed:7,floor:3,warm:4},
storage:{n:'Vorratsablage',r:1,blk:.7,d:'Lager für alles, was du nicht tragen willst',stages:[{n:'Gestell binden',min:60,req:{stange:2,ast:6,schnur:2}},{n:'Mit Wedeln abdecken',min:30,req:{palmwedel:3}}],store:2},
rain:{n:'Regenfänger',r:1,blk:.5,d:'Sammelt bei Regen sauberes Trinkwasser',stages:[{n:'Dreibein aufstellen',min:40,req:{stange:3,liane:2}},{n:'Blättertrichter einhängen',min:30,req:{bananenblatt:4}},{n:'Bambusrinne und Auffang',min:30,req:{bambus:2}}]},
rack:{n:'Räuchergestell',r:1,blk:.8,d:'Fisch und Fleisch über dem Feuer haltbar machen',stages:[{n:'Gestell binden',min:60,req:{stange:3,ast:6,schnur:2}}]},
windbreak:{n:'Windschutz',r:1.3,blk:1,d:'Hält die Wärme des Feuers, wenn beides nah beieinander steht',stages:[{n:'Pfähle setzen',min:30,req:{stange:2}},{n:'Zweige einflechten',min:60,req:{ast:10,palmwedel:4}}]},
bed:{n:'Liegestatt',r:1,blk:.8,d:'Erhöht schlafen, weg von Nässe und Getier',stages:[{n:'Rahmen binden',min:60,req:{stange:4,liane:4}},{n:'Mit Farn polstern',min:20,req:{farnwedel:8}}],bed:2},
trap:{n:'Schlingenfalle',r:.8,blk:.25,d:'Fängt Ratten, am besten nahe Rattenspuren',stages:[{n:'Schlinge stellen',min:60,req:{schnur:1,pflock:2,biegeast:1}}]},
fishtrap:{n:'Fischreuse',r:.9,water:1,d:'Ins flache Wasser von Lagune oder Bach setzen',stages:[{n:'Reuse flechten und setzen',min:150,req:{bambus:3,liane:3}}]},
signal:{n:'Signalfeuer',r:1.4,blk:.9,d:'Großer Holzstoß mit grünen Wedeln für weißen Rauch. Am Strand oder hoch oben sieht man ihn vom Meer aus.',stages:[{n:'Holzstoß aufschichten',min:180,req:{ast:16,stange:3}},{n:'Grüne Wedel einflechten',min:60,req:{palmwedel:6,farnwedel:6}}]},
raft:{n:'Floß',r:1.5,water:2,d:'Zum Fischen in tieferem Wasser und um die Küste entlangzufahren. Über das Riff kommt es nicht.',stages:[{n:'Bambusstämme zusammenbinden',min:240,req:{bambus:10,liane:8}},{n:'Paddel schnitzen',min:60,req:{stange:1}}]}
};
const STB={
fire(P,s){for(let i=0;i<10;i++){const a=i/10*6.283;mm(P[1],rockGeo(.18,1,.3,i),SMAT.stone,Math.cos(a)*.62,.08,Math.sin(a)*.62)}mm(P[1],new THREE.CircleGeometry(.5,12),SMAT.char,0,.03,0,-Math.PI/2);for(let i=0;i<4;i++)stk(P[1],.95,0,.17,0,0,i*.8,1.32,.055);s.flame=new THREE.Group();s.fl=[];s.sm=[];
 for(let i=0;i<5;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.flame,color:RAW(i<2?0xffd890:0xff7a2a),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sp.position.set((i%3-1)*.12,.35,(i%2-.5)*.12);s.flame.add(sp);s.fl.push(sp)}
 const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.flame,color:RAW(0xff8a3d),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.28}));gl.scale.set(3.4,3.4,1);gl.position.y=.55;s.flame.add(gl);
 for(let i=0;i<5;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.smoke,color:RAW(0x8e8e8e),depthWrite:false,transparent:true,opacity:.2}));s.flame.add(sp);s.sm.push(sp)}
 for(let i=0;i<5;i++){const em=mm(s.flame,new THREE.IcosahedronGeometry(.07,0),new THREE.MeshBasicMaterial({color:RAW(0xff6a1a)}),(Math.random()-.5)*.6,.08,(Math.random()-.5)*.6);em.castShadow=false}P[1].add(s.flame)},
leanto(P){stk(P[1],1.7,-1.2,.85,0);stk(P[1],1.7,1.2,.85,0);stk(P[1],2.7,0,1.65,0,0,0,Math.PI/2,.06);for(const sd of[1,-1]){for(let i=0;i<6;i++)stk(P[2],2.3,-1.1+i*.44,.82,sd*.8,-sd*.72,0,0,.04);for(let i=0;i<7;i++)bx(P[3],.44,2.45,.04,-1.2+i*.4,.88,sd*.84,i%2?SMAT.leaf:SMAT.thatch,-sd*.75)}for(let i=0;i<5;i++)bx(P[4],.3,.06,1.4,-.6+i*.3,.04,0,i%2?SMAT.fern:SMAT.leaf)},
hut(P){for(const[x,z]of[[-1.4,-1.4],[1.4,-1.4],[-1.4,1.4],[1.4,1.4]])stk(P[1],2.9,x,1.2,z,0,0,0,.1);
 for(const z of[-1.4,1.4])stk(P[2],3,0,.95,z,0,0,Math.PI/2,.07);for(const x of[-1.4,1.4])stk(P[2],3,x,.95,0,Math.PI/2,0,0,.07);
 for(let i=0;i<10;i++)bx(P[3],.28,.06,2.9,-1.26+i*.28,1.02,0,i%2?SMAT.bam:SMAT.wood);for(const x of[-.3,.3])stk(P[3],1.25,x,.5,1.78,-.35,0,0,.04);for(let i=0;i<3;i++)stk(P[3],.6,0,.22+i*.3,1.86-i*.1,0,0,Math.PI/2,.03);
 bx(P[4],2.8,1.6,.08,0,1.85,-1.4,SMAT.wall);bx(P[4],.08,1.6,2.8,-1.4,1.85,0,SMAT.wall);bx(P[4],.08,1.6,2.8,1.4,1.85,0,SMAT.wall);bx(P[4],.9,1.6,.08,-.95,1.85,1.4,SMAT.wall);bx(P[4],.9,1.6,.08,.95,1.85,1.4,SMAT.wall);
 for(const z of[-1.5,1.5]){stk(P[5],2.02,-.85,3.25,z,0,0,-1,.05);stk(P[5],2.02,.85,3.25,z,0,0,1,.05)}stk(P[5],3.3,0,3.8,0,Math.PI/2,0,0,.06);
 bx(P[6],2.25,.14,3.7,-.88,3.28,0,SMAT.thatch,0,0,.574);bx(P[6],2.25,.14,3.7,.88,3.28,0,SMAT.thatch,0,0,-.574);
 bx(P[7],1.8,.04,1,0,1.08,-.5,SMAT.mat)},
storage(P){for(const[x,z]of[[-.6,-.4],[.6,-.4],[-.6,.4],[.6,.4]])stk(P[1],1.35,x,.62,z,0,0,0,.05);bx(P[1],1.45,.07,1,0,.72,0,SMAT.wood);bx(P[2],1.7,.08,1.25,0,1.32,0,SMAT.leaf,0,0,.08)},
rain(P,s){for(let i=0;i<3;i++){const a=i/3*6.283;segM(P[1],[Math.cos(a)*.85,0,Math.sin(a)*.85],[0,2.1,0],.04,SMAT.wood)}mm(P[2],new THREE.ConeGeometry(.9,.8,8,1,true),SMAT.funnel,0,1.6,0,Math.PI,0,0);stk(P[3],.9,.18,1,0,0,0,.5,.05,SMAT.bam);mm(P[3],new THREE.CylinderGeometry(.25,.22,.42,8),SMAT.bam,.35,.21,0);s.wd=mm(P[3],new THREE.CircleGeometry(.22,10),SMAT.water,.35,.05,0,-Math.PI/2,0,0)},
rack(P){for(const x of[-.9,.9]){stk(P[1],1.9,x,.88,.32,-.35);stk(P[1],1.9,x,.88,-.32,.35)}for(const y of[1.55,1.15])stk(P[1],2,0,y,0,0,0,Math.PI/2,.035)},
windbreak(P){stk(P[1],1.6,-1.2,.8,0,0,0,0,.06);stk(P[1],1.6,1.2,.8,0,0,0,0,.06);bx(P[2],2.4,1.3,.16,0,.75,0,SMAT.wall)},
bed(P){for(const x of[-.45,.45])stk(P[1],2,x,.4,0,Math.PI/2,0,0,.05);for(const[x,z]of[[-.45,-.8],[.45,-.8],[-.45,.8],[.45,.8]])stk(P[1],.4,x,.2,z,0,0,0,.04);for(let i=0;i<5;i++)stk(P[1],.95,0,.42,-.8+i*.4,0,0,Math.PI/2,.03);bx(P[2],1,.1,1.9,0,.5,0,SMAT.fern)},
trap(P,s){stk(P[1],.5,-.25,.25,0);stk(P[1],.5,.25,.25,0);mm(P[1],new THREE.TorusGeometry(.5,.025,4,10,Math.PI),SMAT.wood,0,0,0);mm(P[1],new THREE.TorusGeometry(.14,.012,3,10),SMAT.dark,0,.2,.02);s.ratM=new THREE.Group();const r=mm(s.ratM,new THREE.SphereGeometry(.16,6,4),SMAT.rat,0,.12,.25);r.scale.set(1,.7,1.6);P[1].add(s.ratM)},
signal(P,s){for(let i=0;i<10;i++){const a=i/10*6.283;stk(P[1],3.2,Math.cos(a)*.38,1.4,Math.sin(a)*.38,Math.sin(a)*.3,0,-Math.cos(a)*.3,.06)}for(let i=0;i<14;i++){const a=i/14*6.283;bx(P[2],.5,1.8,.05,Math.cos(a)*.6,1.1,Math.sin(a)*.6,i%2?SMAT.leaf:SMAT.fern,Math.sin(a)*.35,-a,-Math.cos(a)*.35)}
 s.flame=new THREE.Group();s.fl=[];s.sm=[];s.big=true;for(let i=0;i<6;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.flame,color:RAW(i<2?0xffd890:0xff7a2a),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sp.position.set((i%3-1)*.3,.8,(i%2-.5)*.3);s.flame.add(sp);s.fl.push(sp)}
 for(let i=0;i<10;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.smoke,color:RAW(0xdedede),depthWrite:false,transparent:true,opacity:.3}));s.flame.add(sp);s.sm.push(sp)}P[2].add(s.flame)},
raft(P){for(let i=0;i<9;i++)stk(P[1],3.2,-.72+i*.18,.06,0,Math.PI/2,0,0,.085,SMAT.bam);for(const z of[-1.1,1.1])stk(P[1],1.75,0,.15,z,0,0,Math.PI/2,.04,SMAT.wood);stk(P[2],1.8,.45,.25,.2,Math.PI/2-.15,0,.12,.03,SMAT.wood);bx(P[2],.2,.03,.5,.5,.24,1.1,SMAT.wood)},
fishtrap(P,s){mm(P[1],new THREE.ConeGeometry(.38,1.3,9,1,true),SMAT.basket,0,.35,0,0,0,Math.PI/2);for(const x of[-.3,.2])mm(P[1],new THREE.TorusGeometry(.3,.02,4,12),SMAT.wood,x,.35,0,0,Math.PI/2,0);s.fishM=new THREE.Group();for(let i=0;i<3;i++){const f=mm(s.fishM,new THREE.SphereGeometry(.1,6,4),SMAT.fish,-.2+i*.18,.32,0);f.scale.set(2,.7,.7)}P[1].add(s.fishM)}
};
export const structs=[];
export function buildParts(t,g,s){const def=SD[t],P=[];for(let i=0;i<=def.stages.length;i++){const p=new THREE.Group();g.add(p);P.push(p)}const r=def.r*.75;for(const[x,z]of[[-r,-r],[r,-r],[-r,r],[r,r]])stk(P[0],.5,x,.2,z,0,0,0,.03,SMAT.mat);STB[t](P,s);return P}
export function makeStruct(d){const s={t:d.t,x:d.x,z:d.z,rot:d.rot||0,stage:d.stage||0,fuel:d.fuel||0,burning:!!d.burning,caught:!!d.caught,water:d.water||0,fish:d.fish||0,inv:d.inv||{},fresh:d.fresh||{}};const g=new THREE.Group();g.position.set(s.x,SD[s.t].water===2?.05:H(s.x,s.z),s.z);g.rotation.y=s.rot;g.userData.obj=s;s.g=g;s.parts=buildParts(s.t,g,s);scene.add(g);structs.push(s);refreshStruct(s);return s}
export function refreshStruct(s){s.parts.forEach((p,i)=>p.visible=i===0?s.stage===0:i<=s.stage);if(s.flame)s.flame.visible=!!s.burning;if(s.ratM)s.ratM.visible=!!s.caught;if(s.fishM)s.fishM.children.forEach((f,i)=>f.visible=i<s.fish);if(s.wd)s.wd.position.y=.05+Math.min(1,s.water/8)*.32}
export function removeStruct(s){scene.remove(s.g);structs.splice(structs.indexOf(s),1)}
export const done=s=>s.stage>=SD[s.t].stages.length;

