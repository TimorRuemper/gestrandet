// Bauten: Definitionen (Abschnitte, Material), Modelle je Abschnitt, Anlegen und Aktualisieren. Aus dem Prototyp (Teil 07).
// Effektfarben laufen über RAW(), damit sie so kräftig bleiben wie in r128.
import * as THREE from 'three/webgpu';
import { H } from '../world/terrain.js';
import { scene, RAW } from '../render/renderer.js';
import { SMAT } from '../render/materials.js';
import { TX } from '../render/textures.js';
import { rockGeo, _up } from '../render/templates.js';
import { BIND } from './items.js';

export const ghostMat=new THREE.MeshBasicMaterial({color:RAW(0x9fd36b),transparent:true,opacity:.42,depthWrite:false});
export function mm(g,geo,mat,x,y,z,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;g.add(m);return m}
export const stk=(g,len,x,y,z,rx=0,ry=0,rz=0,r=.05,mat=SMAT.wood)=>mm(g,new THREE.CylinderGeometry(r*.9,r,len,7),mat,x,y,z,rx,ry,rz);
const bx=(g,w,h,d,x,y,z,mat,rx=0,ry=0,rz=0)=>mm(g,new THREE.BoxGeometry(w,h,d),mat,x,y,z,rx,ry,rz);
function segM(g,a,b,r,mat){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,7),mat);m.position.set(a[0]+dx/2,a[1]+dy/2,a[2]+dz/2);m.quaternion.setFromUnitVectors(_up,new THREE.Vector3(dx/L,dy/L,dz/L));m.castShadow=true;g.add(m);return m}
// Baustufen (tier) wie in Sons of the Forest: 1 Äste, 2 Stangen, 3 Baumstämme. use: ab welchem Abschnitt der Bau
// funktioniert, alles danach ist Ausbau (up). stab und dicht sind Grundwerte, fx eines Ausbaus erhöht sie.
// furn: Möbel, darf in einen Unterstand gestellt werden. roof, bed: ab welchem Abschnitt Dach und Lager zählen. ri: Radius unter dem Dach. seat: Energie pro Stunde beim Ausruhen.
// thatch: wie stark das Dach austrocknet (Palmwedel 1, Pandanus und Blockhütte 0,5).
export const SD={
fire:{n:'Feuerstelle',tier:1,r:1,blk:.55,d:'Kochen, Wasser abkochen, Wärme, Licht. Ohne Steinkreis brennt es schnell herunter.',stages:[{n:'Äste aufschichten',min:10,req:{ast:3}},{n:'Steinkreis legen',min:20,req:{stein:6},up:1}],use:1},
lean:{n:'Notdach',tier:1,r:1.4,d:'Schräg angelehnte Äste mit Palmwedeln. Mit Sammeln in etwa einer Stunde fertig. Hält leichten Regen ab. Übersteht einen Sturm, danach ausbessern.',stages:[{n:'Äste anlehnen',min:10,req:{ast:3}},{n:'Mit Palmwedeln decken',min:20,req:{palmwedel:6}},{n:'Farnlager auslegen',min:10,req:{farnwedel:6},up:1},{n:'Zweite Wedellage',min:15,req:{palmwedel:4},fx:{dicht:20},up:1}],use:2,roof:2,bed:3,warm:1,stab:25,dicht:50,thatch:1,ri:1.2},
stool:{n:'Hocker',furn:1,tier:1,r:.6,blk:.3,d:'Drei Beine, ein Sitz aus Ästen. Ausruhen, ohne zu schlafen.',stages:[{n:'Hocker binden',min:25,req:{ast:6,bindung:2}}],seat:6,stab:40},
trap:{n:'Schlingenfalle',tier:1,r:.8,blk:.25,d:'Fängt Ratten, am besten nahe Rattenspuren',stages:[{n:'Schlinge stellen',min:60,req:{schnur:1,pflock:2,ast:1}}]},
leanto:{n:'Unterstand',tier:2,r:1.8,d:'Satteldach auf Stangen. Schutz vor Regen, besserer Schlaf.',stages:[{n:'Rahmen aufstellen',min:45,req:{stange:2,bindung:3}},{n:'Dachlatten binden',min:30,req:{ast:6}},{n:'Mit Palmwedeln decken',min:40,req:{palmwedel:8}},{n:'Farnlager auslegen',min:15,req:{farnwedel:6},up:1},{n:'Zweite Wedellage',min:30,req:{palmwedel:6},fx:{dicht:15},up:1},{n:'Abspannen',min:20,req:{bindung:2,pflock:2},fx:{stab:20},up:1}],use:3,roof:3,bed:4,warm:2.5,stab:55,dicht:75,thatch:1,ri:1.5},
chair:{n:'Stuhl',furn:1,tier:2,r:.7,blk:.35,d:'Mit Lehne. Ausruhen geht schneller als auf dem Hocker.',stages:[{n:'Stuhl binden',min:45,req:{stange:2,ast:6,bindung:2}}],seat:8,stab:60},
storage:{n:'Vorratsablage',tier:2,r:1,blk:.7,d:'Lager für alles, was du nicht tragen willst',stages:[{n:'Gestell binden',min:60,req:{stange:2,ast:6,bindung:2}},{n:'Mit Wedeln abdecken',min:30,req:{palmwedel:3}}],store:2,stab:50},
rain:{n:'Regenfänger',tier:2,r:1,blk:.5,d:'Sammelt bei Regen sauberes Trinkwasser',stages:[{n:'Dreibein aufstellen',min:40,req:{stange:3,bindung:2}},{n:'Blättertrichter einhängen',min:30,req:{bananenblatt:4}},{n:'Bambusrinne und Auffang',min:30,req:{bambus:2}}],stab:40},
rack:{n:'Räuchergestell',tier:2,r:1,blk:.8,d:'Fisch und Fleisch über dem Feuer haltbar machen',stages:[{n:'Gestell binden',min:60,req:{stange:3,ast:6,bindung:2}}],stab:50},
windbreak:{n:'Windschutz',tier:2,r:1.3,blk:1,d:'Hält die Wärme des Feuers, wenn beides nah beieinander steht',stages:[{n:'Pfähle setzen',min:30,req:{stange:2}},{n:'Zweige einflechten',min:60,req:{ast:10,palmwedel:4}}],stab:45},
bed:{n:'Liegestatt',furn:1,tier:2,r:1,blk:.8,d:'Erhöht schlafen, weg von Nässe und Getier',stages:[{n:'Rahmen binden',min:60,req:{stange:4,bindung:4}},{n:'Mit Farn polstern',min:20,req:{farnwedel:8}}],bed:2,stab:70},
hut:{n:'Pfahlhütte',tier:2,r:2.4,d:'Trocken, warm, über dem Boden.',stages:[{n:'Pfosten eingraben',min:150,req:{stange:4}},{n:'Bodenrahmen binden',min:120,req:{stange:4,bindung:4}},{n:'Bambusboden verlegen',min:180,req:{bambus:10,bindung:4}},{n:'Wände flechten',min:240,req:{ast:16,bindung:6}},{n:'Dachstuhl richten',min:120,req:{stange:4,bindung:4}},{n:'Dach mit Pandanus decken',min:240,req:{pandanusblatt:16}},{n:'Schlafmatte auslegen',min:15,req:{matte:1}}],use:6,roof:6,bed:7,floor:3,warm:4,stab:85,dicht:95,thatch:.5,ri:1.9},
cabin:{n:'Blockhütte',tier:3,r:2.8,d:'Wände aus Baumstämmen. Kein Sturm schadet ihr, am wärmsten von allem. Das große Ziel.',stages:[{n:'Schwellen legen',min:90,req:{stamm:4}},{n:'Wände aufschichten',min:240,req:{stamm:8}},{n:'Dachstuhl richten',min:90,req:{stange:4,seil:2}},{n:'Mit Palmwedeln decken',min:90,req:{palmwedel:12}},{n:'Schlafmatte auslegen',min:15,req:{matte:1},up:1}],use:4,roof:4,bed:5,warm:5,stab:100,dicht:100,thatch:.5,ri:2.2},
bench:{n:'Bank',furn:1,tier:3,r:.9,blk:.45,d:'Ein halbierter Stamm auf zwei Klötzen. Ausruhen, gern am Feuer.',stages:[{n:'Stamm halbieren und aufbocken',min:40,req:{stamm:1}}],seat:8,stab:100},
fishtrap:{n:'Fischreuse',r:.9,water:1,d:'Ins flache Wasser von Lagune oder Bach setzen',stages:[{n:'Reuse flechten und setzen',min:150,req:{bambus:3,bindung:3}}]},
signal:{n:'Signalfeuer',r:1.4,blk:.9,d:'Großer Holzstoß mit grünen Wedeln für weißen Rauch. Am Strand oder hoch oben sieht man ihn vom Meer aus.',stages:[{n:'Holzstoß aufschichten',min:180,req:{ast:16,stange:3}},{n:'Grüne Wedel einflechten',min:60,req:{palmwedel:6,farnwedel:6}}],stab:60},
raft:{n:'Floß',r:1.5,water:2,d:'Zum Fischen in tieferem Wasser und um die Küste entlangzufahren. Über das Riff kommt es nicht.',stages:[{n:'Bambusstämme zusammenbinden',min:240,req:{bambus:10,bindung:8}},{n:'Paddel schnitzen',min:60,req:{stange:1}}]}
};
export const useOf=t=>SD[t].use??SD[t].stages.length;
// Material der Abschnitte bis zur Nutzbarkeit, für die Bauen-Liste.
export function baseReq(t){const r={};SD[t].stages.slice(0,useOf(t)).forEach(st=>{for(const[k,v]of Object.entries(st.req))r[k]=(r[k]||0)+v});return r}
// Stabilität und Dichtheit eines Baus mit seinen Ausbauten; das Dach trocknet über die Tage aus (bis −30 Punkte).
// Bindungen aus Schnur oder Fasern ziehen Stabilität ab (bq: Abzug je fertigem Abschnitt, gemittelt über die Abschnitte
// mit Bindung). Der Zustand hp (100 = heil) sinkt im Sturm; Löcher kosten bis zu 30 Punkte Dichtheit.
const WK=Object.fromEntries(BIND.map(([b,,w])=>[b,w]));
export const bindWk=used=>{let n=0,w=0;for(const[b,q]of Object.entries(used||{})){n+=q;w+=q*(WK[b]||0)}return n?w/n:null};
export function stats(s,t){const def=SD[s.t];let stab=def.stab||0,dicht=def.dicht||0,bn=0,bw=0;def.stages.forEach((st,i)=>{if(i<s.stage){if(st.fx){stab+=st.fx.stab||0;dicht+=st.fx.dicht||0}if(st.req.bindung&&s.bq&&s.bq[i]!=null){bn++;bw+=s.bq[i]}}});
 const bind=bn?Math.round(bw/bn):0,hp=s.hp??100;
 const dry=def.thatch&&s.th!=null?Math.min(30,Math.max(0,(t-s.th)/1440)*1.5*def.thatch):0;return{stab:Math.max(0,Math.min(100,stab)-bind),dicht:Math.max(0,Math.min(100,dicht-dry-(100-hp)*.3)),dry,bind,hp}}
const STB={
fire(P,s){for(let i=0;i<10;i++){const a=i/10*6.283;mm(P[2],rockGeo(.18,1,.3,i),SMAT.stone,Math.cos(a)*.62,.08,Math.sin(a)*.62)}mm(P[1],new THREE.CircleGeometry(.5,12),SMAT.char,0,.03,0,-Math.PI/2);for(let i=0;i<4;i++)stk(P[1],.95,0,.17,0,0,i*.8,1.32,.055);s.flame=new THREE.Group();s.flame.userData.fx=1;s.fl=[];s.sm=[];
 for(let i=0;i<5;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.flame,color:RAW(i<2?0xffd890:0xff7a2a),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sp.position.set((i%3-1)*.12,.35,(i%2-.5)*.12);s.flame.add(sp);s.fl.push(sp)}
 const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.flame,color:RAW(0xff8a3d),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.28}));gl.scale.set(3.4,3.4,1);gl.position.y=.55;s.flame.add(gl);
 for(let i=0;i<5;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.smoke,color:RAW(0x8e8e8e),depthWrite:false,transparent:true,opacity:.2}));s.flame.add(sp);s.sm.push(sp)}
 for(let i=0;i<5;i++){const em=mm(s.flame,new THREE.IcosahedronGeometry(.07,0),new THREE.MeshBasicMaterial({color:RAW(0xff6a1a)}),(Math.random()-.5)*.6,.08,(Math.random()-.5)*.6);em.castShadow=false}P[1].add(s.flame)},
leanto(P){stk(P[1],1.7,-1.2,.85,0);stk(P[1],1.7,1.2,.85,0);stk(P[1],2.7,0,1.65,0,0,0,Math.PI/2,.06);for(const sd of[1,-1]){for(let i=0;i<6;i++)stk(P[2],2.3,-1.1+i*.44,.82,sd*.8,-sd*.72,0,0,.04);for(let i=0;i<7;i++)bx(P[3],.44,2.45,.04,-1.2+i*.4,.88,sd*.84,i%2?SMAT.leaf:SMAT.thatch,-sd*.75)}for(let i=0;i<5;i++)bx(P[4],.3,.06,1.4,-.6+i*.3,.04,0,i%2?SMAT.fern:SMAT.leaf);
 for(const sd of[1,-1])for(let i=0;i<6;i++)bx(P[5],.46,2.4,.04,-1.1+i*.44,.95,sd*.9,i%2?SMAT.thatch:SMAT.leaf,-sd*.75);
 for(const sx of[1,-1]){segM(P[6],[sx*1.2,1.62,0],[sx*2.05,.04,0],.012,SMAT.dark);stk(P[6],.32,sx*2.08,.1,0,0,0,sx*.3,.03)}},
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
// Stufe 1: Notdach. Zwei Gabelstöcke, Querast vorn, Äste schräg nach hinten, darauf Palmwedel. Offen nach +z.
lean(P){const A=.688;stk(P[1],1.2,-.95,.6,.5);stk(P[1],1.2,.95,.6,.5);stk(P[1],2.1,0,1.15,.5,0,0,Math.PI/2,.045);for(const x of[-.8,-.27,.27,.8])segM(P[1],[x,1.15,.5],[x*1.05,0,-.9],.035,SMAT.wood);
 for(let i=0;i<6;i++)bx(P[2],.42,.04,1.95,-.9+i*.36,.64,-.2,i%2?SMAT.leaf:SMAT.thatch,-A);
 for(let i=0;i<3;i++)bx(P[3],.42,.06,1.1,-.45+i*.45,.04,-.2,i%2?SMAT.fern:SMAT.leaf);
 for(let i=0;i<5;i++)bx(P[4],.44,.04,1.9,-.72+i*.36,.7,-.18,i%2?SMAT.thatch:SMAT.leaf,-A)},
stool(P){for(let i=0;i<3;i++){const a=i/3*6.283;segM(P[1],[Math.cos(a)*.17,.46,Math.sin(a)*.17],[Math.cos(a)*.27,0,Math.sin(a)*.27],.028,SMAT.wood)}for(let i=0;i<4;i++)stk(P[1],.44,0,.48,-.15+i*.1,0,0,Math.PI/2,.03)},
chair(P){for(const[x,z]of[[-.22,-.22],[.22,-.22],[-.22,.22],[.22,.22]])stk(P[1],.5,x,.25,z,0,0,0,.035);for(let i=0;i<5;i++)stk(P[1],.52,0,.52,-.22+i*.11,0,0,Math.PI/2,.028);
 for(const x of[-.22,.22])segM(P[1],[x,.5,-.24],[x*1.05,1.15,-.34],.035,SMAT.wood);for(const y of[.78,.93,1.08])stk(P[1],.5,0,y,-.3-(y-.78)*.12,0,0,Math.PI/2,.025)},
// Stufe 3: Bank aus einem halbierten Stamm auf zwei Klötzen.
bench(P){for(const x of[-.6,.6])stk(P[1],.36,x,.18,0,0,0,0,.15);const m=stk(P[1],1.7,0,.42,0,0,0,Math.PI/2,.17);m.scale.set(1,1,.55)},
// Blockhütte: Schwellen, sieben Lagen Stämme (vorn mit Türöffnung), Dachstuhl, Palmwedeldach, Giebel, Matte.
cabin(P){const W=1.8,L=3.9,R=.14,dy=.27;for(const z of[-W,W])stk(P[1],L,0,R,z,0,0,Math.PI/2,R);for(const x of[-W,W])stk(P[1],L,x,R+.06,0,Math.PI/2,0,0,R);
 for(let k=1;k<=7;k++){const y=R+k*dy;stk(P[2],L,0,y,-W,0,0,Math.PI/2,R);for(const x of[-W,W])stk(P[2],L,x,y+.06,0,Math.PI/2,0,0,R);if(k<=5)for(const x of[-1.2,1.2])stk(P[2],1.3,x,y,W,0,0,Math.PI/2,R);else stk(P[2],L,0,y,W,0,0,Math.PI/2,R)}
 const top=R+7*dy+R,ry=top+1;stk(P[3],4.3,0,ry,0,0,0,Math.PI/2,.07);for(const x of[-W,0,W])for(const z of[-W-.15,W+.15])segM(P[3],[x,top-.05,z],[x,ry,0],.06,SMAT.wood);
 const A=Math.atan2(ry-top,W+.15),D=Math.hypot(ry-top,W+.15)+.35;for(const sd of[1,-1])bx(P[4],4.5,.14,D,0,(top+ry)/2+.08,sd*(W+.15)/2,SMAT.thatch,sd*A);
 for(const sx of[1,-1]){const g=new THREE.BufferGeometry(),v=sx>0?[sx*W,top,W,sx*W,top,-W,sx*W,ry,0]:[sx*W,top,-W,sx*W,top,W,sx*W,ry,0];g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1],2));g.computeVertexNormals();mm(P[4],g,SMAT.wall,0,0,0)}
 bx(P[5],1.8,.04,1,0,.04,-.9,SMAT.mat)},
signal(P,s){for(let i=0;i<10;i++){const a=i/10*6.283;stk(P[1],3.2,Math.cos(a)*.38,1.4,Math.sin(a)*.38,Math.sin(a)*.3,0,-Math.cos(a)*.3,.06)}for(let i=0;i<14;i++){const a=i/14*6.283;bx(P[2],.5,1.8,.05,Math.cos(a)*.6,1.1,Math.sin(a)*.6,i%2?SMAT.leaf:SMAT.fern,Math.sin(a)*.35,-a,-Math.cos(a)*.35)}
 s.flame=new THREE.Group();s.fl=[];s.sm=[];s.big=true;for(let i=0;i<6;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.flame,color:RAW(i<2?0xffd890:0xff7a2a),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sp.position.set((i%3-1)*.3,.8,(i%2-.5)*.3);s.flame.add(sp);s.fl.push(sp)}
 for(let i=0;i<10;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.smoke,color:RAW(0xdedede),depthWrite:false,transparent:true,opacity:.3}));s.flame.add(sp);s.sm.push(sp)}P[2].add(s.flame)},
raft(P){for(let i=0;i<9;i++)stk(P[1],3.2,-.72+i*.18,.06,0,Math.PI/2,0,0,.085,SMAT.bam);for(const z of[-1.1,1.1])stk(P[1],1.75,0,.15,z,0,0,Math.PI/2,.04,SMAT.wood);stk(P[2],1.8,.45,.25,.2,Math.PI/2-.15,0,.12,.03,SMAT.wood);bx(P[2],.2,.03,.5,.5,.24,1.1,SMAT.wood)},
fishtrap(P,s){mm(P[1],new THREE.ConeGeometry(.38,1.3,9,1,true),SMAT.basket,0,.35,0,0,0,Math.PI/2);for(const x of[-.3,.2])mm(P[1],new THREE.TorusGeometry(.3,.02,4,12),SMAT.wood,x,.35,0,0,Math.PI/2,0);s.fishM=new THREE.Group();for(let i=0;i<3;i++){const f=mm(s.fishM,new THREE.SphereGeometry(.1,6,4),SMAT.fish,-.2+i*.18,.32,0);f.scale.set(2,.7,.7)}P[1].add(s.fishM)}
};
export const structs=[];
export function buildParts(t,g,s){const def=SD[t],P=[];for(let i=0;i<=def.stages.length;i++){const p=new THREE.Group();g.add(p);P.push(p)}const r=def.r*.75;for(const[x,z]of[[-r,-r],[r,r],[-r,r],[r,-r]])stk(P[0],.5,x,.2,z,0,0,0,.03,SMAT.mat);STB[t](P,s);
 g.traverse(o=>{if(o.isMesh)o.userData.m0=o.material});return P}
// Bauplan: Noch nicht gebaute Abschnitte stehen durchsichtig da (wie das Blaupausen-Modell in Sons of the Forest).
// got: schon eingelegtes Material des laufenden Abschnitts; so viele Teile des Abschnitts sind schon fest sichtbar.
export const planMat=new THREE.MeshBasicMaterial({color:RAW(0x5fa8ff),transparent:true,opacity:.55,depthWrite:false,fog:true});
// gb: welche Bindungen im laufenden Abschnitt schon stecken, bq: Bindungsabzug je fertigem Abschnitt, hp: Zustand.
export function makeStruct(d){const s={t:d.t,x:d.x,z:d.z,rot:d.rot||0,stage:d.stage||0,got:d.got||{},th:d.th??null,fuel:d.fuel||0,burning:!!d.burning,caught:!!d.caught,water:d.water||0,fish:d.fish||0,inv:d.inv||{},fresh:d.fresh||{},gb:d.gb||{},bq:d.bq||[],hp:d.hp??100};
 if(s.got.liane&&SD[s.t].stages[s.stage]&&SD[s.t].stages[s.stage].req.bindung){s.got.bindung=(s.got.bindung||0)+s.got.liane;s.gb.liane=(s.gb.liane||0)+s.got.liane;delete s.got.liane}const g=new THREE.Group();g.position.set(s.x,SD[s.t].water===2?.05:H(s.x,s.z),s.z);g.rotation.y=s.rot;g.userData.obj=s;s.g=g;s.parts=buildParts(s.t,g,s);scene.add(g);structs.push(s);refreshStruct(s);return s}
export const gotFrac=s=>{const st=SD[s.t].stages[s.stage];if(!st)return 0;let a=0,b=0;for(const[k,v]of Object.entries(st.req)){b+=v;a+=Math.min(v,s.got[k]||0)}return b?a/b:0};
const setSolid=(o,on)=>o.traverse(m=>{if(m.isMesh&&m.userData.m0){m.material=on?m.userData.m0:planMat;m.castShadow=on}});
export function refreshStruct(s){const u=useOf(s.t),f=gotFrac(s),cur=s.stage+1;
 s.parts.forEach((p,i)=>{if(i===0){p.visible=s.stage===0&&f===0;return}
  const ghost=i>s.stage&&(i<=u||(i===cur&&f>0));p.visible=i<=s.stage||ghost;if(!p.visible)return;
  if(i<=s.stage){setSolid(p,true);return}
  const kids=p.children.filter(c=>!c.userData.fx),n=i===cur?Math.ceil(kids.length*f-1e-6):0;kids.forEach((c,j)=>setSolid(c,j<n))});
 if(s.flame)s.flame.visible=!!s.burning;if(s.ratM)s.ratM.visible=!!s.caught;if(s.fishM)s.fishM.children.forEach((f,i)=>f.visible=i<s.fish);if(s.wd)s.wd.position.y=.05+Math.min(1,s.water/8)*.32}
export function removeStruct(s){scene.remove(s.g);structs.splice(structs.indexOf(s),1)}
export const done=s=>s.stage>=SD[s.t].stages.length;
// Funktioniert der Bau schon (Ausbauten zählen nicht)?
export const ready=s=>s.stage>=useOf(s.t);

