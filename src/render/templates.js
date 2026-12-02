// Pflanzen- und Steinvorlagen. Jede Vorlage ist ein Satz Dreiecke (Position, Normale, Farbe, UV im Atlas, Windgewicht),
// der beim Chunk-Bau pro Objekt gedreht, skaliert und in eine gemeinsame Geometrie gebacken wird.
// Unverändert aus dem Prototyp, nur die Farbumrechnung entfällt (Color.set rechnet heute selbst nach linear).
import * as THREE from 'three/webgpu';
import { vn, mulberry } from '../core/util.js';
import { growTree } from './treegen.js';
import { ATLAS_H } from './textures.js';

export const TPL={},trand=mulberry(99),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_s=new THREE.Vector3(),_up=new THREE.Vector3(0,1,0);
const tr=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(_v.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz,'YXZ')),_s.set(sx,sy,sz));
const cyl=(rt,rb,h,s=6)=>new THREE.CylinderGeometry(rt,rb,h,s,1,true),ico=(r,d=0)=>new THREE.IcosahedronGeometry(r,d),dod=r=>new THREE.DodecahedronGeometry(r,0),quad=(w,h)=>new THREE.PlaneGeometry(w,h);
export function rockGeo(r,d=1,amt=.3,seed=0){const g=new THREE.IcosahedronGeometry(r,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+amt*(vn(x*2.3/r+seed,y*2.1/r+z*1.7/r+seed*.7)-.5)+amt*.5*(vn(x*5/r+3,z*5/r+y*3/r)-.5);p.setXYZ(i,x*f,y*f*.8,z*f)}return g}
function leaf(len,w,segs=3,droop=.1,taper=.75){const g=new THREE.PlaneGeometry(w,len,1,segs);g.translate(0,len/2,0);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const L=Math.max(0,-p.getZ(i));p.setY(i,-droop*L*L);p.setX(i,p.getX(i)*(1-taper*Math.pow(L/len,1.6)))}return g}
function mk(name,build){const P=[],N=[],C=[],UV=[],W=[],col=new THREE.Color(),nv=new THREE.Vector3();
const add=(geo,color,m,o={})=>{const g=geo.index?geo.toNonIndexed():geo.clone();const p0=o.wfn?g.attributes.position.array.slice():null;if(m)g.applyMatrix4(m);if(!o.keepN)g.computeVertexNormals();const p=g.attributes.position.array,n=g.attributes.normal.array,uv=g.attributes.uv?g.attributes.uv.array:null;col.set(color);
 const t=o.t||0,tx=(t%4)*256,ty=Math.floor(t/4)*256,vary=o.v??.14,ins=4,cnt=p.length/3;
 for(let i=0;i<cnt;i+=3){const f=1-vary/2+trand()*vary;for(let k=0;k<3;k++){const j=i+k;P.push(p[j*3],p[j*3+1],p[j*3+2]);
  if(o.nc){nv.set(p[j*3]-o.nc[0],p[j*3+1]-o.nc[1],p[j*3+2]-o.nc[2]).normalize();nv.y+=.4;nv.normalize()}else if(o.up!=null){nv.set(n[j*3],n[j*3+1],n[j*3+2]);if(nv.y<0)nv.multiplyScalar(-1);nv.y+=o.up;nv.normalize()}else nv.set(n[j*3],n[j*3+1],n[j*3+2]);
  N.push(nv.x,nv.y,nv.z);C.push(col.r*f,col.g*f,col.b*f);const u=uv?uv[j*2]:.5,v=uv?uv[j*2+1]:.5;UV.push((tx+ins+u*(256-2*ins))/1024,1-(ty+256-ins-v*(256-2*ins))/ATLAS_H);W.push(p0?o.wfn(p0[j*3],p0[j*3+1],p0[j*3+2]):o.w||0)}}g.dispose();geo.dispose()};
const ex=build(add)||{};TPL[name]={p:new Float32Array(P),n:new Float32Array(N),c:new Float32Array(C),u:new Float32Array(UV),w:new Float32Array(W),...ex}}
function seg(add,a,b,r0,r1,color,s=6,o={t:1}){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz);_q.setFromUnitVectors(_up,new THREE.Vector3(dx/L,dy/L,dz/L));add(cyl(r1,r0,L,s),color,new THREE.Matrix4().compose(new THREE.Vector3(a[0]+dx/2,a[1]+dy/2,a[2]+dz/2),_q.clone(),new THREE.Vector3(1,1,1)),o)}
function lobe(add,c,r,n,tiles,core=0x1f3516,w=.5){add(ico(r*.38,0),core,tr(c[0],c[1],c[2],0,trand()*3,0,1,.8,1),{nc:c,v:.2});for(let i=0;i<n+1;i++){const s=r*(1.8+trand()*.55);add(quad(s,s),0xffffff,tr(c[0]+(trand()-.5)*r*.7,c[1]+(trand()-.5)*r*.45,c[2]+(trand()-.5)*r*.7,trand()*Math.PI,trand()*6.283,(trand()-.5)*.9),{t:tiles[i%tiles.length],nc:c,w,v:.22})}}
export function bake(T,o,x,y,z,ry,s,sh,tint,ox=0,oy=0,oz=0){const c=Math.cos(ry),si=Math.sin(ry),p=T.p,n=T.n,cl=T.c,uv=T.u,w=T.w;for(let i=0,k=0;i<p.length;i+=3,k++){const lx=(p[i]+ox)*s,ly=(p[i+1]+oy)*s*sh,lz=(p[i+2]+oz)*s;o.p.push(x+lx*c+lz*si,y+ly,z-lx*si+lz*c);const nx=n[i],nz=n[i+2];o.n.push(nx*c+nz*si,n[i+1],-nx*si+nz*c);o.c.push(cl[i]*tint,cl[i+1]*tint,cl[i+2]*tint);o.u.push(uv[k*2],uv[k*2+1]);o.w.push(w[k])}}
export function buildTemplates(){
// Kokospalmen (Phase 2): geschwungener, glatt schattierter Stamm mit Ringwülsten, volle Krone aus gebogenen Wedeln
// mit hängenden Fiedern, tote Wedel am Stamm. Eigener Zufall (prand), damit Varianten stabil bleiben.
const prand=mulberry(4242);
const palmCurve=v=>{const Ht=[8.6,10.2,11.6][v],lean=[.3,.4,.22][v];return t=>[lean*Ht*(1-(1-t)*(1-t)),Ht*t-.2,.35*Math.sin(t*Math.PI*1.3+v*1.7)*t]};
function trunk(add,curve,segs,sides,r0,r1,bulge,color){
 // Je Segment drei Ringe: Wulst, Einschnürung, nächster Wulst. Normalen analytisch (radial, nach Profil geneigt),
 // damit der Stamm über die Segmentgrenzen glatt wirkt. Jedes Segment nutzt die ganze Rindenkachel (Ringe der Textur).
 const rad=t=>(r1+(r0-r1)*Math.pow(1-t,1.6))*(1+.35*Math.exp(-t*18));
 for(let i=0;i<segs;i++){const ts=[i/segs,(i+.22)/segs,(i+1)/segs],rs=[rad(ts[0])*(1+bulge),rad(ts[1]),rad(ts[2])*(1+bulge)],vs=[0,.22,1],pos=[],nor=[],uv=[],idx=[];
  for(let k=0;k<3;k++){const t=ts[k],a=curve(Math.max(0,t-.01)),b=curve(Math.min(1,t+.01)),c=curve(t),T=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),Nn=new THREE.Vector3().crossVectors(new THREE.Vector3(0,0,1),T).normalize(),B=new THREE.Vector3().crossVectors(T,Nn),dr=k===0?-bulge*2.2:k===1?.05:bulge*2.2;
   for(let s=0;s<=sides;s++){const th=s/sides*Math.PI*2,cs=Math.cos(th),sn=Math.sin(th),rx=Nn.x*cs+B.x*sn,ry=Nn.y*cs+B.y*sn,rz=Nn.z*cs+B.z*sn;pos.push(c[0]+rx*rs[k],c[1]+ry*rs[k],c[2]+rz*rs[k]);const n=new THREE.Vector3(rx,ry,rz).addScaledVector(T,-dr).normalize();nor.push(n.x,n.y,n.z);uv.push(s/sides,vs[k])}}
  for(let k=0;k<2;k++)for(let s=0;s<sides;s++){const a=k*(sides+1)+s,b=a+1,c=a+sides+1,d=c+1;idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);add(g,color,null,{t:11,keepN:true,v:.08})}}
function frondGeo(len,w,segs,droop,fold,taper){
 // Wedel liegt entlang -Z. Die Mittelrippe hängt zur Spitze hin durch, die Fiedern hängen von der Rippe nach unten (fold).
 const g=new THREE.PlaneGeometry(w,len,2,segs);g.translate(0,len/2,0);g.rotateX(-Math.PI/2);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const L=Math.max(0,-p.getZ(i)),t=L/len,x=p.getX(i)*(1-taper*Math.pow(t,1.5));p.setX(i,x);p.setY(i,-droop*L*L-fold*Math.abs(x)*(.4+t))}return g}
for(let v=0;v<3;v++)mk('palm'+v,add=>{const cv=palmCurve(v),top=cv(1);trunk(add,cv,11,7,.24,.15,.06,0xa39784);add(ico(.3,1),0x6b6a3a,tr(top[0],top[1]+.05,top[2]),{v:.1});
 const N=18;for(let k=0;k<N;k++){const age=k/(N-1),len=4.3+(1-Math.abs(age-.45))*1.5+prand()*.4,rx=1.12-age*1.55+(prand()-.5)*.2,yaw=k*2.39996+prand()*.3,droop=.04+age*.055+prand()*.015;
  add(frondGeo(len,1.55,6,droop,.5,.25),0xffffff,tr(top[0],top[1]+.1,top[2],rx,yaw,(prand()-.5)*.35),{t:4,up:.7,v:.14,wfn:(x,y,z)=>.85*Math.pow(Math.min(1,-z/len),1.4)})}
 add(frondGeo(2.4,.5,3,.01,.25,.3),0xffffff,tr(top[0],top[1]+.15,top[2],1.45,prand()*6.28,0),{t:4,up:.7,w:.3});
 for(let k=0;k<4;k++){const len=3.2+prand()*.8;add(frondGeo(len,1.1,4,.015,.3,.35),0xd9c69a,tr(top[0],top[1]-.05,top[2],-1.3-prand()*.2,k*1.7+prand()*.6+v,(prand()-.5)*.3),{t:10,up:.3,v:.16,wfn:(x,y,z)=>.2*Math.min(1,-z/len)})}
 return{top}});
for(let v=0;v<3;v++)mk('palm'+v+'L',add=>{const cv=palmCurve(v),T=TPL['palm'+v].top;for(let i=0;i<3;i++)seg(add,cv(i/3),cv((i+1)/3),.24-i*.03,.21-i*.03,0xa89a84,5,{t:11});for(let i=0;i<9;i++)add(frondGeo(5,1.5,2,.06,.4,.25),0xffffff,tr(T[0],T[1],T[2],.75-(i%3)*.45,i/9*6.283,0),{t:4,up:.7,w:.5});return{top:T}});
for(let n=1;n<=3;n++)mk('coco'+n,add=>{for(let i=0;i<n;i++)add(ico(.17,1),i%2?0x5b3d22:0x6f7a2c,tr(Math.cos(i*2.1)*.26,-.4,Math.sin(i*2.1)*.26),{v:.05})});
mk('cocog',add=>add(ico(.17,1),0x6a4a2a,tr(0,.12,0,0,0,0,1,.9,1.15),{v:.05}));
mk('pandanus',add=>{const top=[.45,4.4,0];seg(add,[0,-.1,0],[.15,2,0],.17,.13,0x9a8a70,7);seg(add,[.15,2,0],top,.13,.1,0x9a8a70,7);for(let i=0;i<7;i++){const a=i/7*6.283;seg(add,[Math.cos(a)*.42,-.1,Math.sin(a)*.42],[Math.cos(a)*.07,.7,Math.sin(a)*.07],.045,.06,0x8a7a60,5)}const br=[[1.2,5.1,.5],[-.4,5.2,-.6],[.5,5.5,-.1],[-.2,4.9,.7]];for(const b of br){seg(add,top,b,.08,.06,0x9a8a70,5);for(let k=0;k<5;k++)add(quad(2.1,2.1),0xffffff,tr(b[0],b[1]+.85,b[2],(trand()-.5)*.7,k/5*Math.PI+trand()*.3,(trand()-.5)*.6),{t:8,nc:[b[0],b[1]-.3,b[2]],w:.5})}return{top:br[2]}});
mk('pandanusL',add=>{seg(add,[0,-.1,0],[.5,4.2,0],.13,.1,0x9a8a70,5);for(let k=0;k<3;k++)add(quad(3,3),0xffffff,tr(.5,5.4,0,0,k/3*Math.PI,0),{t:8,nc:[.5,4.4,0],w:.4})});
mk('pfruit',add=>add(ico(.28,1),0xc98a2a,tr(0,-.35,0,0,0,0,1,1.25,1),{v:.1}));
mk('hibiscus',add=>{seg(add,[0,-.1,0],[0,1.1,0],.17,.14,0x7a6a55,7);for(let i=0;i<3;i++){const a=i*2.1;seg(add,[0,1,0],[Math.cos(a)*.9,2.3,Math.sin(a)*.9],.11,.07,0x7a6a55,5)}for(let i=0;i<3;i++){const a=i*2.1+.5;lobe(add,[Math.cos(a),2.9+trand()*.5,Math.sin(a)],1.3,5,[14,9],0x2f5023)}});
mk('hibiscusL',add=>{seg(add,[0,-.1,0],[0,2.2,0],.14,.1,0x7a6a55,5);lobe(add,[0,2.9,0],2,4,[14,9])});
// Regenwaldbäume, Urwaldriese und Jungbaum seit 2.12.2026 aus dem Baumgenerator (treegen.js, nach EZ-Tree).
// Rinde Kachel 18/19, Blattzweige 16/17. Je Art eine nahe Fassung und eine einfachere für LOD 1 (gleicher Zufall,
// damit Stamm und Hauptäste beim Wechsel ähnlich bleiben).
const TREE=v=>{const h=v?11:8.5;return{levels:2,base:-.3,lean:.04,len:[h,h*.42,h*.2],rad:[.33,.5,.55],sec:[8,4,3],seg:[7,5,3],taper:[.6,.7,.8],gnarl:[.025,.1,.18],force:.0035,kids:[6,4],start:[0,.58,.2],angle:[0,58,42],shrink:.6,flare:.35,leafN:5,leafFrom:1,leafN2:2,leafStart:.25,leafAngle:35,leafSize:v?2.6:2.4,leafTiles:v?[17,16]:[16,17],bark:0xcfc4b2,barkTile:18,leaf:0xffffff}};
const TREEL=v=>{const P=TREE(v);return{...P,levels:1,leafFrom:1,leafN2:0,sec:[4,2],seg:[5,3],kids:[6],leafN:5,leafSize:P.leafSize*1.9,leafStart:.3}};
for(let v=0;v<2;v++){mk('tree'+v,add=>growTree(add,TREE(v),mulberry(700+v)));mk('tree'+v+'L',add=>growTree(add,TREEL(v),mulberry(700+v)))}
const GIANT={levels:2,base:-.4,lean:.02,len:[17,6.5,2.8],rad:[.85,.42,.5],sec:[10,5,3],seg:[9,5,3],taper:[.55,.7,.8],gnarl:[.015,.08,.16],force:.004,kids:[7,4],start:[0,.62,.25],angle:[0,62,45],shrink:.5,flare:.5,leafN:5,leafFrom:1,leafN2:2,leafStart:.25,leafAngle:35,leafSize:3.2,leafTiles:[16,17],bark:0xe0d8c8,barkTile:19,leaf:0xf2f6ea};
const buttress=add=>{const r=mulberry(77);for(let i=0;i<6;i++){const a=i/6*6.283+.3;add(new THREE.ConeGeometry(1,2.6,4,1),0xd0c6b4,tr(Math.cos(a)*.75,1.15,Math.sin(a)*.75,0,-a,0,1.5+r()*.4,1,.16),{t:19})}};
mk('giant',add=>{buttress(add);return growTree(add,GIANT,mulberry(711))});
mk('giantL',add=>{buttress(add);return growTree(add,{...GIANT,levels:1,leafFrom:1,leafN2:0,sec:[5,2],seg:[6,3],kids:[7],leafN:5,leafSize:5,leafStart:.3},mulberry(711))});
const SAP={levels:1,base:-.1,lean:.02,len:[4.2,1.3],rad:[.075,.55],sec:[5,2],seg:[5,3],taper:[.5,.7],gnarl:[.01,.15],force:.004,kids:[5],start:[0,.62],angle:[0,48],shrink:.5,leafN:3,leafStart:.3,leafAngle:35,leafSize:1.35,leafTiles:[17,16],bark:0xc4b8a0,barkTile:18,leaf:0xffffff};
mk('sapling',add=>growTree(add,SAP,mulberry(720)));
mk('saplingL',add=>growTree(add,{...SAP,sec:[3,1],seg:[4,3],kids:[3],leafN:2,leafSize:1.9},mulberry(720)));
mk('stump',add=>{add(new THREE.CylinderGeometry(.09,.1,.45,7),0x8a7050,tr(0,.2,0),{t:1})});
mk('shrub',add=>{for(let i=0;i<3;i++){const a=i*2.1;lobe(add,[Math.cos(a)*.8,.65,Math.sin(a)*.8],1,4,[9],0x3a5a28,.3)}});
mk('brush',add=>{for(let i=0;i<3;i++){const a=i*2.1+trand();lobe(add,[Math.cos(a),.85,Math.sin(a)],1.1,4,[3,2],0x223a19,.35)}for(let i=0;i<4;i++)add(leaf(1.9,.95,3,.24,.4),0xffffff,tr(trand()-.5,.15,trand()-.5,.8+trand()*.3,i*1.57+trand(),0),{t:7,up:.5,w:.5});for(let i=0;i<3;i++)add(leaf(1.5,.5,3,.3,.4),0xffffff,tr(0,.1,0,.65,i*2.1+.5,0),{t:5,up:.5,w:.5})});
mk('brushL',add=>{lobe(add,[.3,.9,0],1.6,4,[3,2],0x223a19);lobe(add,[-.8,.7,.4],1.2,3,[2],0x223a19)});
mk('fern',add=>{for(let i=0;i<8;i++)add(leaf(1.5,.52,3,.3,.45),0xffffff,tr(0,.08,0,.82-trand()*.2,i/8*6.283+trand()*.3,0),{t:5,up:.55,w:.6})});
mk('fiber',add=>{for(let k=0;k<4;k++)add(quad(1.7,1.7),0xffffff,tr(0,.82,0,(trand()-.5)*.25,k/4*Math.PI,0),{t:8,up:.6,w:.6})});
for(let v=0;v<3;v++)mk('bam'+v,add=>{const lean=(v-1)*.12,h=7+v;for(let s=0;s<4;s++){seg(add,[lean*h*s/4,h*s/4-.1,0],[lean*h*(s+1)/4,h*(s+1)/4,0],.068,.062,s%2?0xa2ad4c:0xb0b858,6,{t:0});add(new THREE.CylinderGeometry(.078,.078,.07,6),0x6f7a34,tr(lean*h*(s+1)/4,h*(s+1)/4,0))}for(let k=0;k<6;k++)add(quad(1.5,1.5),0xffffff,tr(lean*h*(.7+k*.06),h*(.72+k*.055),0,(trand()-.5)*.6,k*1.1,(trand()-.5)*.6),{t:8,nc:[lean*h,h*.85,0],w:.7})});
mk('banana',add=>{seg(add,[0,-.1,0],[0,2.4,0],.17,.12,0x86a24e,7,{t:0});for(let i=0;i<7;i++)add(leaf(2.7,.88,4,.17,.15),0xffffff,tr(0,2.35,0,.78-trand()*.3,i/7*6.283+trand()*.3,0),{t:7,up:.55,w:.55})});
mk('bunch',add=>{for(let i=0;i<9;i++)add(new THREE.CylinderGeometry(.05,.04,.28,5),0xa8b43a,tr(.35+Math.cos(i)*.12,1.95-i*.06,Math.sin(i)*.12,0,0,.6))});
mk('liana',add=>{const V=[];for(let i=0;i<4;i++){const a=i*1.6,r=.3+i*.15,b=[Math.cos(a)*r,-.1,Math.sin(a)*r],t=[Math.cos(a)*r*.4,7.5,Math.sin(a)*r*.4];V.push([b,t]);seg(add,b,t,.035,.03,0x6a5a3e,4,{t:1})}for(let i=0;i<16;i++){const[b,t]=V[i%4],f=.15+trand()*.8;add(quad(.55,.55),0xffffff,tr(b[0]+(t[0]-b[0])*f,b[1]+(t[1]-b[1])*f,b[2]+(t[2]-b[2])*f,(trand()-.5)*.4,trand()*6.28,0),{t:15,up:.3,w:.6})}});
mk('deadlog',add=>{seg(add,[-2.5,.3,0],[2.5,.35,0],.32,.28,0x7d6d58,8);add(new THREE.CircleGeometry(.3,8),0xa08a6a,tr(-2.5,.3,0,0,-Math.PI/2,0));for(let i=0;i<3;i++)add(quad(.9,.9),0xffffff,tr(-1.6+i*1.4,.62,0,-Math.PI/2+.2,trand()*3,0),{t:15,up:.8})});
mk('drift',add=>{seg(add,[-1.5,.12,0],[1.5,.15,.2],.15,.11,0xe0d6c2,6);seg(add,[.4,.15,.1],[.9,.2,.8],.06,.04,0xd8ccb6,5)});
mk('rock',add=>{add(rockGeo(.85,1,.35,1),0x8e8a7e,tr(0,.25,0,0,0,0,1.2,.85,1),{t:13,v:.08});add(rockGeo(.36,1,.3,4),0x857f74,tr(.95,.08,.35),{t:13,v:.08})});
mk('basalt',add=>{for(let i=0;i<6;i++){const a=i*1.1,hh=.8+trand()*1.6;add(new THREE.CylinderGeometry(.3,.33,hh,6),0x4e4c4a,tr(Math.cos(a)*.55,hh/2-.1,Math.sin(a)*.55),{t:13,v:.1})}});
mk('obsid',add=>{add(rockGeo(.35,0,.4,2),0x16161c,tr(0,.15,0),{v:.05});add(rockGeo(.22,0,.4,5),0x1e1e28,tr(.35,.08,.2),{v:.05});add(rockGeo(.6,1,.3,7),0x5e5a52,tr(-.4,.2,-.2,0,0,0,1,.6,1),{t:13})});
mk('pool',add=>{for(let i=0;i<9;i++){const a=i/9*6.283;add(rockGeo(.3+trand()*.14,1,.35,i),0x7d796e,tr(Math.cos(a)*1.15,.1,Math.sin(a)*1.15),{t:13})}add(new THREE.CircleGeometry(1.05,14),0x245e70,tr(0,.06,0,-Math.PI/2,0,0),{v:.02})});
mk('nest',add=>{add(new THREE.TorusGeometry(.32,.1,5,12),0x8a7350,tr(0,.1,0,Math.PI/2,0,0),{t:1})});
mk('eggs',add=>{for(let i=0;i<3;i++)add(ico(.07,1),0xefe6cf,tr(Math.cos(i*2.1)*.12,.14,Math.sin(i*2.1)*.12,0,0,0,1,1.25,1),{v:.03})});
mk('burrow',add=>{add(new THREE.CircleGeometry(.35,10),0x2a2219,tr(0,.04,0,-Math.PI/2,0,0),{v:.02});add(rockGeo(.45,1,.2,3),0x6d5a3c,tr(.45,.05,.15,0,0,0,1,.35,1),{t:13})});
mk('clay',add=>{add(rockGeo(1,1,.2,6),0x8a5a3a,tr(0,0,0,0,0,0,1.4,.35,1),{t:13});add(rockGeo(.5,1,.2,9),0x7a4b30,tr(.9,.05,.3,0,0,0,1,.4,1),{t:13})});
mk('spring',add=>{for(let i=0;i<8;i++){const a=i/8*6.283;add(rockGeo(.36+trand()*.2,1,.3,i+20),0x77736a,tr(Math.cos(a)*1.3,.15,Math.sin(a)*1.3),{t:13})}add(new THREE.CircleGeometry(1.2,14),0x4aa2b6,tr(0,.1,0,-Math.PI/2,0,0),{v:.02})});
mk('grass',add=>{for(let k=0;k<3;k++)add(quad(.95,.75),0xffffff,tr(0,.34,0,(trand()-.5)*.3,k/3*Math.PI+trand()*.4,0),{t:6,up:1.2,w:1,v:.2})});
mk('reed',add=>{for(let k=0;k<3;k++)add(quad(1.4,2),0xffffff,tr(0,.95,0,0,k/3*Math.PI,0),{t:12,up:.8,w:1})});
mk('pebbles',add=>{for(let i=0;i<5;i++)add(rockGeo(.09+trand()*.07,0,.3,i),0xa29d92,tr((trand()-.5)*.8,.03,(trand()-.5)*.8),{v:.12})});
// Baumstumpf nach dem Fällen (2.12.2026). Am Ende, damit der Zufall der übrigen Vorlagen gleich bleibt.
mk('tstump',add=>{add(new THREE.CylinderGeometry(.27,.34,.62,9),0x6e5c48,tr(0,.25,0),{t:1});add(new THREE.CircleGeometry(.27,9),0xc4a67a,tr(0,.565,0,-Math.PI/2,0,0),{t:1})});
}

