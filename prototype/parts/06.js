/* ================= Wasser, Himmel, Wolken ================= */
let farMesh,sea,lake,streamMesh,stars,sky=null,sky2=null,envScene=null,pmrem=null,clouds=null,depthTex=null;
const WU={uTime:T0,uSun:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:new THREE.Color(1,1,1)},uHor:{value:new THREE.Color(.6,.7,.8)},uZen:{value:new THREE.Color(.2,.4,.7)},uFogC:{value:new THREE.Color(.6,.7,.8)},uFogD:{value:.004},uDepth:{value:null},uNorm:{value:null},uLight:{value:1}};
function buildDepthTex(){const N=384,d=new Uint8Array(N*N*4);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=-700+(i+.5)/N*1400,z=-700+(j+.5)/N*1400,h=H(x,z),o=(j*N+i)*4,e=eOf(x,z);d[o]=clamp(-h/12,0,1)*255;d[o+1]=inCrater(x,z)?clamp((LAKE_Y-h)/12,0,1)*255:0;d[o+2]=Math.exp(-Math.pow((e-1.12)/.014,2))*255;d[o+3]=255}
const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t}
function waterMat(mode){return new THREE.ShaderMaterial({uniforms:{...WU,uMode:{value:mode}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
fragmentShader:`uniform float uTime,uMode,uFogD,uLight;uniform vec3 uSun,uSunCol,uHor,uZen,uFogC;uniform sampler2D uDepth,uNorm;varying vec3 vW;
void main(){vec2 q=vW.xz;vec4 A=texture2D(uNorm,q*.031+uTime*vec2(.0055,.0035)),B=texture2D(uNorm,q*.083-uTime*vec2(.004,.008)),Cc=texture2D(uNorm,q*.23+uTime*vec2(.012,-.006));
vec3 a=A.xyz*2.-1.,b=B.xyz*2.-1.,c=Cc.xyz*2.-1.;float fn=A.a*.5+B.a*.5;
vec3 n=normalize(vec3(a.x+b.x+c.x*.6,uMode>1.5?2.2:3.4,a.y+b.y+c.y*.6));
vec4 dt=texture2D(uDepth,(q+700.)/1400.);float depth=uMode<.5?dt.r*12.:uMode<1.5?dt.g*12.:.3;
vec3 V=normalize(cameraPosition-vW);float fr=.02+.98*pow(1.-clamp(dot(n,V),0.,1.),5.);
vec3 sh=uMode>.5&&uMode<1.5?vec3(.07,.2,.13):vec3(.10,.52,.50);vec3 dp=uMode>.5&&uMode<1.5?vec3(.015,.06,.045):vec3(.004,.05,.12);
vec3 wc=mix(sh,dp,smoothstep(0.,9.,depth))*uLight;
vec3 R=reflect(-V,n);vec3 sky=mix(uHor,uZen,clamp(R.y*1.6,0.,1.));float sd=max(dot(R,uSun),0.);
vec3 col=mix(wc,sky,fr*.85)+uSunCol*(pow(sd,700.)*7.+pow(sd,70.)*.22);
float foam=0.;if(uMode<.5){float sh0=smoothstep(1.,0.,depth);foam=sh0*smoothstep(.45,.85,fract(depth*1.6-uTime*.22)+fn*.55-.25)+smoothstep(.25,0.,depth)*.6;foam+=dt.b*smoothstep(.35,.8,fn+.35*sin(uTime*1.1+q.x*.03+q.y*.02))*.9;}
if(uMode>1.5)foam=smoothstep(.62,.8,fn+.15*sin(uTime*3.+q.x*.5))*.35;
foam=clamp(foam,0.,1.);col=mix(col,vec3(.92,.95,.95)*uLight,foam*.8);
float al=mix(.18,.97,smoothstep(0.,5.5,depth));if(uMode>1.5)al=.5;al=clamp(max(al,fr*.92)+foam*.7,0.,1.);
float fd=length(cameraPosition-vW);col=mix(col,uFogC,1.-exp(-uFogD*uFogD*fd*fd));
gl_FragColor=vec4(col,al);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`})}
function buildWorldMeshes(){
farMesh=new THREE.Mesh(terrainGeo(-700,-700,1400,140,true),farMat);farMesh.position.y=-.5;farMesh.receiveShadow=true;scene.add(farMesh);
depthTex=buildDepthTex();WU.uDepth.value=depthTex;WU.uNorm.value=TX.wn;
sea=new THREE.Mesh(new THREE.PlaneGeometry(7000,7000),waterMat(0));sea.rotation.x=-Math.PI/2;sea.renderOrder=1;scene.add(sea);
lake=new THREE.Mesh(new THREE.CircleGeometry(RIM*.86,64),waterMat(1));lake.rotation.x=-Math.PI/2;lake.position.set(VX,LAKE_Y,VZ);lake.renderOrder=1;scene.add(lake);
{const pts=[];for(let i=0;i<STREAM.length-1;i++){const a=STREAM[i],b=STREAM[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/3);for(let k=0;k<n;k++)pts.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}pts.push(STREAM[STREAM.length-1]);
const pos=[];const side=i=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,w=1.6+Math.min(1.4,i*.02),y=Math.max(.05,H(pts[i][0],pts[i][1])+.4);return[pts[i][0]-dz/l*w,y,pts[i][1]+dx/l*w,pts[i][0]+dz/l*w,y,pts[i][1]-dx/l*w]};
for(let i=0;i<pts.length-1;i++){const a=side(i),b=side(i+1);pos.push(a[0],a[1],a[2],a[3],a[4],a[5],b[0],b[1],b[2],a[3],a[4],a[5],b[3],b[4],b[5],b[0],b[1],b[2])}
const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));streamMesh=new THREE.Mesh(g,waterMat(2));streamMesh.renderOrder=1;scene.add(streamMesh)}
if(THREE.Sky){sky=new THREE.Sky();sky.material.fragmentShader=sky.material.fragmentShader.replace('const vec3 cameraPos = vec3( 0.0, 0.0, 0.0 );','#define cameraPos cameraPosition');sky.scale.setScalar(3000);sky.frustumCulled=false;scene.add(sky);const u=sky.material.uniforms;u.turbidity.value=5;u.rayleigh.value=1.4;u.mieCoefficient.value=.004;u.mieDirectionalG.value=.82;
 sky2=new THREE.Sky();sky2.scale.setScalar(80);sky2.material.uniforms=u;envScene=new THREE.Scene();envScene.add(sky2);pmrem=new THREE.PMREMGenerator(renderer)}
TX.cloud.repeat.set(5,5);clouds=new THREE.Mesh(new THREE.PlaneGeometry(8000,8000),new THREE.MeshBasicMaterial({map:TX.cloud,transparent:true,depthWrite:false,fog:false,opacity:.8}));clouds.rotation.x=Math.PI/2;clouds.position.y=520;scene.add(clouds);
const sp=[],sr=mulberry(5);for(let i=0;i<900;i++){const u=sr()*2-1,t=sr()*6.283,r=Math.sqrt(1-u*u);if(u<.04)continue;sp.push(Math.cos(t)*r*1200,u*1200,Math.sin(t)*r*1200)}const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));stars.frustumCulled=false;scene.add(stars)}
let envRT=null,envT=-1e9,envAng=-99;
function updEnv(now,ang,force){if(!pmrem)return;if(!force&&(now-envT<1500||(Math.abs(ang-envAng)<.025&&now-envT<30000)))return;envAng=ang;envT=now;const rt=pmrem.fromScene(envScene,0,.1,200);if(envRT)envRT.dispose();envRT=rt;scene.environment=rt.texture}
let composer=null,bloomPass=null;
function setupComposer(){if(!QS[quality].bloom||!THREE.EffectComposer||!THREE.UnrealBloomPass||!THREE.GammaCorrectionShader||!renderer.capabilities.isWebGL2)return;try{const sz=renderer.getDrawingBufferSize(new THREE.Vector2()),rt=new THREE.WebGLMultisampleRenderTarget(sz.x,sz.y,{type:THREE.HalfFloatType,format:THREE.RGBAFormat});composer=new THREE.EffectComposer(renderer,rt);composer.addPass(new THREE.RenderPass(scene,camera));bloomPass=new THREE.UnrealBloomPass(new THREE.Vector2(sz.x/2,sz.y/2),.22,.5,.9);composer.addPass(bloomPass);composer.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader))}catch(e){composer=null}}


/* ================= Gras ================= */
let grass=null;const HT_ST=64/24,HT_N=576;
const GU={uCenter:{value:new THREE.Vector3()},uPlayer:{value:new THREE.Vector3()},uS:{value:52},uHT:{value:null},uTime:T0,uWind:WIND,uStr:{value:Array.from({length:16},()=>new THREE.Vector4(0,0,-1,0))}};
function buildHeightTex(){const N=HT_N,st=HT_ST,hs=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)hs[j*N+i]=H(-HALF+i*st,-HALF+j*st);const d=new Uint8Array(N*N*4),c=new THREE.Color(),w=[0,0,0,0];
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i,h=hs[k],x=-HALF+i*st,z=-HALF+j*st,o=k*4,v=Math.round(clamp((h+20)/240,0,1)*65535);d[o]=v>>8;d[o+1]=v&255;let dn=0;
 if(h>.6&&Math.abs(x)<720&&Math.abs(z)<720){const hx=(hs[k+(i<N-1?1:0)]-hs[k-(i>0?1:0)])/(2*st),hz=(hs[k+(j<N-1?N:0)]-hs[k-(j>0?N:0)])/(2*st);tsplat(x,z,h,1/Math.hypot(hx,hz,1),c,w,false);dn=clamp(w[1]+w[3]*.32,0,1)}d[o+2]=dn*255;d[o+3]=255}
const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;return t}
function buildGrass(){const q=QS[quality],five=q.gv===5,g=new THREE.InstancedBufferGeometry();GU.uS.value=q.gs;GU.uHT.value=buildHeightTex();
const P=five?[-1,0,0,1,0,0,-.62,.5,0,.62,.5,0,0,1,0]:[-1,0,0,1,0,0,0,1,0],cb=CL(0x46652a),cm=CL(0x6e973b),ct=CL(0xa9cd66),C=[],Nn=[];(five?[cb,cb,cm,cm,ct]:[cb,cb,ct]).forEach(c=>{C.push(c.r,c.g,c.b);Nn.push(0,1,0)});
g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(five?[0,1,2,1,3,2,2,3,4]:[0,1,2]);
const n=q.gn,ofs=new Float32Array(n*4),r=mulberry(55);for(let i=0;i<n;i++){ofs[i*4]=r()*q.gs;ofs[i*4+1]=r()*q.gs;ofs[i*4+2]=r()*6.283;ofs[i*4+3]=r()}g.setAttribute('ofs',new THREE.InstancedBufferAttribute(ofs,4));g.instanceCount=n;
const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,GU);sh.vertexShader=`attribute vec4 ofs;uniform vec3 uCenter;uniform vec3 uPlayer;uniform float uS;uniform float uTime;uniform float uWind;uniform sampler2D uHT;uniform vec4 uStr[16];
float dH(vec4 c){return (c.r*65280.+c.g*255.)/65535.*240.-20.;}
float hgt(vec2 w,out float dn){vec2 g=(w+768.)/${HT_ST.toFixed(6)};vec2 i=floor(g),f=g-i;float px=1./${HT_N}.;vec2 tc=(i+.5)*px;vec4 A=texture2D(uHT,tc),B=texture2D(uHT,tc+vec2(px,0.)),C=texture2D(uHT,tc+vec2(0.,px)),D=texture2D(uHT,tc+vec2(px));dn=mix(mix(A.b,B.b,f.x),mix(C.b,D.b,f.x),f.y);return mix(mix(dH(A),dH(B),f.x),mix(dH(C),dH(D),f.x),f.y);}
`+sh.vertexShader.replace('#include <begin_vertex>',`vec2 org=uCenter.xz-uS*.5;vec2 wp=org+mod(ofs.xy-org,uS);float dn;float h0=hgt(wp,dn);
float pd=length(wp-uPlayer.xz);float keep=step(ofs.w,dn*1.05)*smoothstep(uS*.5,uS*.5-14.,pd);
for(int k=0;k<16;k++){vec4 s=uStr[k];if(s.z>0.&&length(wp-s.xy)<s.z)keep=0.;}
float bh=(.2+.3*fract(ofs.w*13.7))*keep;float bw=.085*(.8+.5*fract(ofs.w*7.3));
vec3 p=vec3(position.x*bw,position.y*bh,0.);float ca=cos(ofs.z),sa=sin(ofs.z);p=vec3(p.x*ca,p.y,p.x*sa);
float t=position.y*position.y;vec2 wv=vec2(sin(uTime*1.25+wp.x*.19+wp.y*.13),cos(uTime*1.05+wp.x*.15-wp.y*.11))*.24*uWind+sin(uTime*3.1+wp.x*1.7+wp.y*1.3)*.06*uWind;
vec2 dp=wp-uPlayer.xz;float dl=length(dp);vec2 push=dl<1.5?(dp/(dl+.001))*(1.-dl/1.5)*.95:vec2(0.);
p.xz+=(wv+push)*t*bh*1.6;p.y*=1.-length(push)*t*.5;
vec3 transformed=vec3(wp.x,h0-.04,wp.y)+p;`).replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb*=.82+.34*fract(ofs.w*31.7);');sh.fragmentShader=sh.fragmentShader.replace('( gl_FrontFacing ) ? vLightFront : vLightBack','vLightFront').replace('( gl_FrontFacing ) ? vIndirectFront : vIndirectBack','vIndirectFront')};
grass=new THREE.Mesh(g,m);grass.frustumCulled=false;grass.renderOrder=3;grass.receiveShadow=true;scene.add(grass)}
function updGrass(pp){if(!grass)return;GU.uPlayer.value.copy(pp);GU.uCenter.value.copy(pp);let k=0;for(const s of structs){if(k>=16)break;if(s.stage>0||s.t==='fire'){GU.uStr.value[k].set(s.x,s.z,SD[s.t].r*(s.t==='hut'?1.1:.85),0);k++}}for(;k<16;k++)GU.uStr.value[k].z=-1}

