/* ================= Gelände, Chunks ================= */
let TC=null;
function tsplat(x,z,h,ny,c,w,far){if(!TC)TC={sand:CL(0xbca67e),wet:CL(0x9a8763),under:CL(0xb7a37a),mud:CL(0x5d5238),bed:CL(0x817a68),volG:CL(0x7d8c54),volR:CL(0x6c6860),forest:CL(0x4a4c30),forest2:CL(0x3d4a2a),grass:CL(0x5e863a),grass2:CL(0x789a48),rock:CL(0x77736a),canopy:CL(0x2e5427),canopy2:CL(0x3d6631)};
const vd=vdOf(x,z),n=vn(x*.12,z*.12),slope=Math.sqrt(Math.max(0,1-ny*ny))/Math.max(ny,.05);w[0]=w[1]=w[2]=w[3]=0;
if(vd<RIM*.92&&h<LAKE_Y+.6){c.copy(TC.mud);w[3]=.6;w[2]=.4;return}
if(h<.05){c.copy(TC.under).multiplyScalar(clamp(1+h*.04,.6,1));w[0]=1;return}
const e=eOf(x,z);
if(streamDist(x,z)<2.6){c.copy(TC.bed);w[2]=.6;w[0]=.4}
else if(h>128){c.copy(TC.volG).lerp(TC.volR,smooth(.3,.7,n));w[1]=.55;w[2]=.45}
else if(e<.86&&h>5&&vd>RIM){if(far)c.copy(TC.canopy).lerp(TC.canopy2,n);else{c.copy(TC.forest).lerp(TC.forest2,n);}w[3]=1}
else{c.copy(TC.grass).lerp(TC.grass2,n*.6);w[1]=1}
const sb=smooth(.875,.915,e)*smooth(2.8,2,h);if(sb>0){c.lerp(_c2.copy(TC.sand).lerp(TC.wet,smooth(1,.3,h)),sb);for(let k=1;k<4;k++)w[k]*=1-sb;w[0]=w[0]*(1-sb)+sb}
const r=smooth(.7,1.35,slope);if(r>0){c.lerp(TC.rock,r);w[0]*=1-r;w[1]*=1-r;w[3]*=1-r;w[2]=w[2]*(1-r)+r}}
const _c2=new THREE.Color(),_sw=[0,0,0,0];
function terrainGeo(x0,z0,size,n,far){const N1=n+1,st=size/n,cnt=N1*N1,P=new Float32Array(cnt*3),NR=new Float32Array(cnt*3),C=new Float32Array(cnt*3),UV=new Float32Array(cnt*2),SP=new Float32Array(cnt*4),col=new THREE.Color(),d=1.2;
for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const k=j*N1+i,x=x0+i*st,z=z0+j*st,h=H(x,z);let nx=H(x-d,z)-H(x+d,z),nz=H(x,z-d)-H(x,z+d),ny=2*d;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
 P[k*3]=x;P[k*3+1]=h;P[k*3+2]=z;NR[k*3]=nx;NR[k*3+1]=ny;NR[k*3+2]=nz;tsplat(x,z,h,ny,col,_sw,far);C[k*3]=col.r;C[k*3+1]=col.g;C[k*3+2]=col.b;UV[k*2]=x/7;UV[k*2+1]=z/7;SP[k*4]=_sw[0];SP[k*4+1]=_sw[1];SP[k*4+2]=_sw[2];SP[k*4+3]=_sw[3]}
const I=new(cnt>65535?Uint32Array:Uint16Array)(n*n*6);let o=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*N1+i,b=a+1,c=a+N1,e=c+1;I[o++]=a;I[o++]=c;I[o++]=b;I[o++]=b;I[o++]=c;I[o++]=e}
const g=new THREE.BufferGeometry();g.setIndex(new THREE.BufferAttribute(I,1));g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NR,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('uv',new THREE.BufferAttribute(UV,2));g.setAttribute('splat',new THREE.BufferAttribute(SP,4));g.computeBoundingSphere();return g}
const CE=new Map(),chunks=new Map(),dirty=new Set();
const chunkOf=(x,z)=>Math.floor((x+HALF)/CH)*1000+Math.floor((z+HALF)/CH);
function buildChunk(key,lod=0,old){const cx=Math.floor(key/1000),cz=key%1000,x0=cx*CH-HALF,z0=cz*CH-HALF,cxm=x0+CH/2,czm=z0+CH/2,g=new THREE.Group();let tm=null,vm=null;
if(old&&old.tm){tm=old.tm;old.g.remove(tm)}else if(Math.hypot(cxm,czm)<ISL*1.42){tm=new THREE.Mesh(terrainGeo(x0,z0,CH,24),terrainMat);tm.receiveShadow=true}
if(tm)g.add(tm);
const o={p:[],n:[],c:[],u:[],w:[]},ranges=[];for(const e of CE.get(key)||[]){if((ET[e.t].lod||0)<lod)continue;const v0=o.p.length/3;ET[e.t].draw(e,o,lod);if(ET[e.t].pick!==false&&o.p.length/3>v0)ranges.push([v0,o.p.length/3,e])}
if(o.p.length){const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));bg.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));bg.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));bg.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));bg.setAttribute('aw',new THREE.Float32BufferAttribute(o.w,1));bg.computeBoundingSphere();vm=new THREE.Mesh(bg,vegMat);vm.customDepthMaterial=depthMat;vm.receiveShadow=true;vm.userData.ranges=ranges;g.add(vm)}
scene.add(g);return{g,tm,vm,cxm,czm,lod}}
function disposeChunk(c,keepT){scene.remove(c.g);if(c.tm&&!keepT)c.tm.geometry.dispose();if(c.vm)c.vm.geometry.dispose()}
const markDirty=e=>dirty.add(chunkOf(e.x,e.z));
function updChunks(px,pz,limit){let built=0;
for(const k of dirty){dirty.delete(k);const c=chunks.get(k);if(c){const nl=c.want??c.lod;disposeChunk(c,true);chunks.set(k,buildChunk(k,nl,c));if(++built>=limit)return}}
const pcx=Math.floor((px+HALF)/CH),pcz=Math.floor((pz+HALF)/CH),R=Math.ceil(BUILD_R/CH)+1,want=[];
for(let dx=-R;dx<=R;dx++)for(let dz=-R;dz<=R;dz++){const cx=pcx+dx,cz=pcz+dz;if(cx<0||cz<0||cx*CH>=2*HALF||cz*CH>=2*HALF)continue;const k=cx*1000+cz;if(chunks.has(k))continue;const d=Math.hypot(cx*CH-HALF+CH/2-px,cz*CH-HALF+CH/2-pz);if(d<BUILD_R+CH*.71)want.push([d,k])}
const L0=QS[quality].l0,L1=QS[quality].l1;want.sort((a,b)=>a[0]-b[0]);for(const[d,k]of want){chunks.set(k,buildChunk(k,d<L0?0:d<L1?1:2));if(++built>=limit)break}
for(const[k,c]of chunks){const d=Math.hypot(c.cxm-px,c.czm-pz);if(d>BUILD_R+CH*2.2){disposeChunk(c);chunks.delete(k);continue}if(c.vm)c.vm.castShadow=d<100;const l=c.lod,w=l===0?(d>L0+15?1:0):l===1?(d<L0-13?0:d>L1+15?2:1):(d<L1-13?1:2);if(w!==l&&c.want!==w){c.want=w;dirty.add(k)}}}
function rebuildAll(){for(const c of chunks.values())disposeChunk(c);chunks.clear();dirty.clear();updChunks(player.position.x,player.position.z,999)}

