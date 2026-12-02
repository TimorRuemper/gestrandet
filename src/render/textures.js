// Prozedurale Texturen (Canvas): Detailtexturen fürs Gelände, Blatt-Atlas für die Vegetation, Holz, Stroh, Feuer.
// Inhalt unverändert aus dem Prototyp. Neu: colorSpace statt encoding (three.js r152+).
import * as THREE from 'three/webgpu';
import { clamp, smooth, mulberry, PERM } from '../core/util.js';
import { maxAniso } from './renderer.js';
import { quality } from '../config.js';

export function cv(n,m=n){const c=document.createElement('canvas');c.width=n;c.height=m;return c}
export function pvn(x,y,p){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,w=a=>((a%p)+p)%p,h=(a,b)=>PERM[(PERM[w(a)&255]+w(b))&255]/255,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),a=h(xi,yi),b=h(xi+1,yi),c=h(xi,yi+1),d=h(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
export function pf(x,y,p,o=4){let s=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){s+=a*pvn(x*f,y*f,p*f);t+=a;a*=.5;f*=2}return s/t}
function tex(c,srgb,rep=true){const t=new THREE.CanvasTexture(c);if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,maxAniso);if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
function pix(N,fn){const c=cv(N),x=c.getContext('2d'),im=x.createImageData(N,N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=(j*N+i)*4,v=fn(i/N,j/N,i,j);if(typeof v==='number'){const g=clamp(v,0,1)*255;im.data[o]=im.data[o+1]=im.data[o+2]=g;im.data[o+3]=255}else{im.data[o]=clamp(v[0],0,1)*255;im.data[o+1]=clamp(v[1],0,1)*255;im.data[o+2]=clamp(v[2],0,1)*255;im.data[o+3]=v[3]==null?255:clamp(v[3],0,1)*255}}x.putImageData(im,0,0);return c}
function normalFromH(N,hf,str,aH){const A=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++)A[j*N+i]=hf(i/N,j/N);const g=(i,j)=>A[((j+N)%N)*N+((i+N)%N)];return pix(N,(u,v,i,j)=>{const dx=(g(i-1,j)-g(i+1,j))*str,dy=(g(i,j+1)-g(i,j-1))*str,l=Math.hypot(dx,dy,1);return[dx/l*.5+.5,dy/l*.5+.5,1/l*.5+.5,aH?.35+g(i,j)*.65:1]})}
export const TX={},ATLAS_H=2048;
// Fotos (CC0, Poly Haven, Lizenz in docs/ASSETS.md): Sand und nasser Sand als 1K-Kacheln, Palmrinde als Kachel 11 im Atlas.
// Auf Niedrig nur die Rinde (32 KB), Sand bleibt prozedural. Fehlt eine Datei, bleibt die gemalte Fassung.
export const PH={};
export async function loadPhotos(){const base=import.meta.env.BASE_URL||'./',L=new THREE.TextureLoader(),
 get=f=>L.loadAsync(base+'tex/'+f).catch(e=>{console.warn('Textur fehlt:',f,e);return null}),
 rep=(t,srgb)=>{if(!t)return null;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,maxAniso);if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
 const names=['palmrinde.jpg',...(quality==='niedrig'?[]:['sand_diff.jpg','sand_nor.jpg','nasssand_diff.jpg','nasssand_nor.jpg'])];
 const [bark,sd,sn,wd,wn]=await Promise.all(names.map(get));
 PH.bark=bark&&bark.image;
 // Sand-Fotos als Detailtextur ohne sRGB-Umrechnung, wie die gemalte Sandtextur (Werte um 0,84 wirken als Faktor).
 if(sd&&sn&&wd&&wn){PH.sand=rep(sd);PH.sandN=rep(sn);PH.wet=rep(wd);PH.wetN=rep(wn)}}
function buildAtlas(){const c=cv(1024,ATLAS_H),x=c.getContext('2d'),r=mulberry(31),hsl=(h,s,l,a=1)=>`hsla(${h},${s}%,${l}%,${a})`;
const T=(k,f)=>{x.save();x.translate((k%4)*256,Math.floor(k/4)*256);x.beginPath();x.rect(0,0,256,256);x.clip();f();x.restore()};
const leafP=(px,py,len,wid,ang,fill,rib)=>{x.save();x.translate(px,py);x.rotate(ang);x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(wid,-len*.45,0,-len);x.quadraticCurveTo(-wid,-len*.45,0,0);x.fillStyle=fill;x.fill();if(rib){x.strokeStyle=rib;x.lineWidth=Math.max(1,wid*.13);x.beginPath();x.moveTo(0,0);x.lineTo(0,-len*.88);x.stroke()}x.restore()};
// Schattiertes Blatt (2.12.2026, Baumgenerator): Stiel, Spreite mit Querverlauf (Rippe heller, Rand dunkler), leichter Glanz,
// Seitenadern, helle Mittelrippe. veins=false für kleine Blätter in den Büscheln.
const sLeaf=(px,py,len,wid,ang,h,s,l,veins=true)=>{x.save();x.translate(px,py);x.rotate(ang);x.strokeStyle=hsl(h-12,s-12,l-6);x.lineWidth=Math.max(1,wid*.14);x.beginPath();x.moveTo(0,0);x.lineTo(0,-len*.12);x.stroke();x.translate(0,-len*.1);
 const P=()=>{x.beginPath();x.moveTo(0,0);x.bezierCurveTo(wid*1.15,-len*.18,wid*.95,-len*.72,0,-len);x.bezierCurveTo(-wid*.95,-len*.72,-wid*1.15,-len*.18,0,0);x.closePath()};
 P();const g=x.createLinearGradient(-wid,0,wid,0);g.addColorStop(0,hsl(h-2,s,l-9));g.addColorStop(.42,hsl(h+3,s+4,l+5));g.addColorStop(.5,hsl(h+6,s,l+8));g.addColorStop(.58,hsl(h,s,l+1));g.addColorStop(1,hsl(h-4,s,l-12));x.fillStyle=g;x.fill();
 x.save();x.clip();const g2=x.createLinearGradient(0,0,0,-len);g2.addColorStop(0,'rgba(255,255,225,0)');g2.addColorStop(.55,'rgba(255,255,225,.16)');g2.addColorStop(1,'rgba(255,255,225,0)');x.fillStyle=g2;x.fillRect(-wid*.15,-len,wid*1.3,len);
 if(veins){x.strokeStyle=hsl(h+10,s-8,l+13,.42);x.lineWidth=1;for(let k=1;k<9;k++){const y=-len*k/9.5;for(const sd of[-1,1]){x.beginPath();x.moveTo(0,y);x.quadraticCurveTo(sd*wid*.5,y-len*.05,sd*wid*1.1,y-len*.14);x.stroke()}}}x.restore();
 x.strokeStyle=hsl(h+12,s-10,l+20,.75);x.lineWidth=veins?1.6:1;x.beginPath();x.moveTo(0,0);x.lineTo(0,-len*.92);x.stroke();P();x.strokeStyle=hsl(h-6,s,l-16,.55);x.lineWidth=1;x.stroke();x.restore()};
// Blattzweig wie die Blatt-Texturen von EZ-Tree: Zweig von unten Mitte nach oben, wechselständige Blätter, hintere dunkler.
const spray=(n,len0,len1,wid,h0,h1,s0,l0,bend)=>{const tw=(X,Y,w0,col)=>{x.lineCap='round';for(let i=0;i<20;i++){const a=i/20,b=(i+1)/20;x.strokeStyle=hsl(28,24,col+a*8);x.lineWidth=w0*(1-a)+1;x.beginPath();x.moveTo(X(a),Y(a));x.lineTo(X(b),Y(b));x.stroke()}};
 // Hauptzweig und zwei Seitenzweige, damit die Fläche voll wird (EZ-Tree-Texturen füllen die Kachel fast ganz)
 const twigs=[{X:t=>128+Math.sin(t*2.4)*bend,Y:t=>254-t*230,n,s:1}];for(const sd of[-1,1]){const t0=sd<0?.28:.45,bx=twigs[0].X(t0),by=twigs[0].Y(t0);twigs.push({X:t=>bx+sd*t*78+Math.sin(t*3)*6,Y:t=>by-t*(by-40)*.8,n:Math.round(n*.6),s:.8})}
 twigs.forEach((T,k)=>tw(T.X,T.Y,k?3:5.5,22));const Ls=[];
 for(const T of twigs)for(let i=0;i<T.n;i++){const t=.12+.86*i/(T.n-1),sd=i%2?1:-1;Ls.push({X:T.X(t),Y:T.Y(t),a:(i===T.n-1?(r()-.5)*.3:sd*(.7+r()*.6)*(1-t*.3))+(T.X(1)-T.X(0))/400,len:(len0+r()*(len1-len0))*(1-t*.3)*T.s,d:r()})}
 Ls.sort((p,q)=>p.d-q.d);for(const q of Ls)sLeaf(q.X,q.Y,Math.min(q.len,q.Y-4+q.len*.4),wid*q.len/len1,q.a,h0+r()*(h1-h0),s0+r()*10,l0+q.d*12)};
// Rinde, waagrecht nahtlos (Rauschen periodisch in u). Längsrisse, Platten, helle Flechtenflecken.
const bark=(k,base,lich,fis,str)=>{const im=x.createImageData(256,256);for(let j=0;j<256;j++)for(let i=0;i<256;i++){const u=i/256,v=j/256,wp=pf(u*4+.3,v*4,4,3)*.35,
 rr=1-Math.abs(pf(u*fis+wp*2,v*.8,fis,4)-.5)*2,crack=Math.pow(rr,6),plate=pf(u*16,v*5,16,4),fine=pvn(u*64,v*24,64),li=smooth(.6,.7,pf(u*5+7,v*5+3,5,4))*lich,
 k=(.72+.5*(plate-.5)*str+.18*(fine-.5))*(1-.62*crack),o=(j*256+i)*4,c=[base[0]*k,base[1]*k,base[2]*k].map((q,n)=>q+(([.66,.69,.6][n]*k*1.1)-q)*li);
 im.data[o]=clamp(c[0],0,1)*255;im.data[o+1]=clamp(c[1],0,1)*255;im.data[o+2]=clamp(c[2],0,1)*255;im.data[o+3]=255}x.putImageData(im,(k%4)*256,Math.floor(k/4)*256)};
const cluster=(n,l0,l1,w0,w1,h0,h1,L0,L1,rad=104)=>{const L=[];for(let i=0;i<n;i++){const a=r()*6.283,d=Math.pow(r(),.55)*rad;L.push([128+Math.cos(a)*d,128+Math.sin(a)*d,a,d])}L.sort((p,q)=>q[3]-p[3]);for(const[px,py,a,d]of L){const li=L0+r()*(L1-L0)+(1-d/rad)*6;sLeaf(px,py,l0+r()*(l1-l0),w0+r()*(w1-w0),a+Math.PI/2+(r()-.5)*1.3,h0+r()*(h1-h0),42+r()*16,li,false)}};
const frond=(hue,sat,l0,l1,pin)=>{for(const side of[-1,1])for(let i=0;i<50;i++){const t=i/50,y=252-t*246,Lf=(Math.pow(Math.sin(Math.PI*Math.min(1,t*1.12)),.65)*106+8)*(pin?.78:1),ang=side*(1.0-t*.35)+(r()-.5)*.08;x.save();x.translate(128+Math.sin(t*3)*3,y);x.rotate(ang);x.fillStyle=hsl(hue+r()*14,sat,l0+r()*(l1-l0));x.beginPath();x.moveTo(-2.8,0);x.quadraticCurveTo(-3,-Lf*.5,0,-Lf);x.quadraticCurveTo(3,-Lf*.5,2.8,0);x.fill();if(pin)for(let k=1;k<7;k++){leafP(0,-Lf*k/7,Lf*.2,4,.9,hsl(hue,sat,l0+6),null);leafP(0,-Lf*k/7,Lf*.2,4,-.9,hsl(hue,sat,l0+4),null)}x.restore()}x.strokeStyle=hsl(hue-15,28,l1+8);x.lineWidth=4.5;x.lineCap='round';x.beginPath();x.moveTo(128,256);x.quadraticCurveTo(134,128,128,6);x.stroke()};
T(0,()=>{x.fillStyle='#fff';x.fillRect(0,0,256,256)});
T(1,()=>{x.fillStyle='#d2cfca';x.fillRect(0,0,256,256);for(let i=0;i<520;i++){const g=105+r()*130|0,xx=r()*256;x.strokeStyle=`rgba(${g},${g-4},${g-10},${.25+r()*.5})`;x.lineWidth=1+r()*3.2;x.beginPath();x.moveTo(xx,-4);x.bezierCurveTo(xx+(r()-.5)*14,85,xx+(r()-.5)*14,170,xx+(r()-.5)*10,260);x.stroke()}});
T(2,()=>cluster(190,22,38,8,13,92,124,20,38));
T(3,()=>cluster(120,30,52,11,18,100,132,15,31));
T(4,()=>frond(84,52,25,40,false));
T(5,()=>frond(108,46,19,33,true));
T(6,()=>{for(let i=0;i<80;i++){const bx=128+(r()-.5)*130,h=110+r()*140,lean=(r()-.5)*100,w=2.5+r()*3.5;x.fillStyle=r()<.16?hsl(48,38,52+r()*12):hsl(78+r()*32,38+r()*16,26+r()*22);x.beginPath();x.moveTo(bx-w,257);x.quadraticCurveTo(bx+lean*.3,256-h*.5,bx+lean,256-h);x.quadraticCurveTo(bx+lean*.3+w*.3,256-h*.5,bx+w,257);x.fill()}});
T(7,()=>{x.save();x.translate(128,254);x.beginPath();x.moveTo(0,0);x.bezierCurveTo(122,-38,112,-212,0,-250);x.bezierCurveTo(-112,-212,-122,-38,0,0);x.clip();const g=x.createLinearGradient(-120,0,120,0);g.addColorStop(0,hsl(100,50,28));g.addColorStop(.5,hsl(96,56,38));g.addColorStop(1,hsl(102,50,29));x.fillStyle=g;x.fillRect(-130,-260,260,262);x.strokeStyle=hsl(92,45,46,.55);x.lineWidth=1.4;for(let i=0;i<46;i++){const y=-6-i*5.3;x.beginPath();x.moveTo(0,y);x.lineTo(124,y-34);x.moveTo(0,y);x.lineTo(-124,y-34);x.stroke()}x.strokeStyle=hsl(70,38,62);x.lineWidth=5;x.beginPath();x.moveTo(0,0);x.lineTo(0,-250);x.stroke();x.globalCompositeOperation='destination-out';for(let i=0;i<8;i++){const y=-30-r()*190,s=r()<.5?-1:1;x.lineWidth=2+r()*3;x.beginPath();x.moveTo(s*126,y-36);x.lineTo(s*(14+r()*44),y);x.stroke()}x.restore()});
T(8,()=>{for(let i=0;i<13;i++){const a=-.62+i*.1+(r()-.5)*.06,L=190+r()*60,w=5+r()*3;x.save();x.translate(128+(r()-.5)*10,258);x.rotate(a);x.fillStyle=hsl(88+r()*22,44,26+r()*14);x.beginPath();x.moveTo(-w,0);x.quadraticCurveTo(-w*.7,-L*.6,0,-L);x.quadraticCurveTo(w*.7,-L*.6,w,0);x.fill();x.strokeStyle=hsl(80,35,48,.6);x.lineWidth=1.2;x.beginPath();x.moveTo(0,0);x.lineTo(0,-L*.95);x.stroke();x.restore()}});
T(9,()=>cluster(280,12,20,5,8,84,110,27,46));
T(10,()=>frond(34,28,32,48,false));
T(11,()=>{if(PH.bark){x.drawImage(PH.bark,0,0,256,256);return}x.fillStyle='#c6bcae';x.fillRect(0,0,256,256);for(let y=0;y<256;){const h=10+r()*12;x.fillStyle=`rgba(80,70,58,${.08+r()*.12})`;x.beginPath();x.moveTo(0,y);for(let xx=0;xx<=256;xx+=16)x.lineTo(xx,y+(r()-.5)*3);x.lineTo(256,y+2+r()*2);x.lineTo(0,y+2+r()*2);x.fill();y+=h}for(let i=0;i<60;i++){x.fillStyle=`rgba(${100+r()*80|0},${95+r()*70|0},${80+r()*60|0},.18)`;x.fillRect(r()*256,r()*256,8+r()*30,4+r()*20)}for(let i=0;i<240;i++){const g=120+r()*100|0;x.strokeStyle=`rgba(${g},${g},${g-8},.35)`;x.lineWidth=1;const xx=r()*256;x.beginPath();x.moveTo(xx,0);x.lineTo(xx+(r()-.5)*6,256);x.stroke()}});
T(12,()=>{for(let i=0;i<70;i++){const bx=128+(r()-.5)*150,h=170+r()*86,lean=(r()-.5)*40;x.strokeStyle=hsl(70+r()*25,32,32+r()*22);x.lineWidth=2+r()*2;x.beginPath();x.moveTo(bx,257);x.quadraticCurveTo(bx+lean*.4,256-h*.5,bx+lean,256-h);x.stroke();if(r()<.12){x.fillStyle=hsl(30,40,30);x.fillRect(bx+lean-2,256-h,4,16)}}});
T(13,()=>{const im=x.createImageData(256,256);for(let j=0;j<256;j++)for(let i=0;i<256;i++){const n=pf(i/64,j/64,4,5),rr=1-Math.abs(pf(i/40+3,j/40+1,6.4,3)-.5)*2,v=clamp(.8+.3*(n-.5)-.32*Math.pow(rr,10),0,1)*255,o=(j*256+i)*4;im.data[o]=v;im.data[o+1]=v;im.data[o+2]=v*.97;im.data[o+3]=255}x.putImageData(im,256,768)});
T(14,()=>{cluster(200,13,22,5,9,86,112,24,40);for(let i=0;i<9;i++){const px=40+r()*176,py=40+r()*176;for(let k=0;k<5;k++){x.fillStyle=hsl(42+r()*10,90,58);leafP(px,py,16,9,k/5*6.283,x.fillStyle,null)}x.fillStyle=hsl(10,80,35);x.beginPath();x.arc(px,py,3,0,7);x.fill()}});
T(15,()=>{for(let i=0;i<150;i++){const px=128+(r()-.5)*190,py=128+(r()-.5)*190,s=7+r()*7;x.fillStyle=hsl(95+r()*25,45,24+r()*18);x.beginPath();x.arc(px-s*.35,py,s*.55,0,7);x.arc(px+s*.35,py,s*.55,0,7);x.moveTo(px-s*.85,py+s*.1);x.lineTo(px,py+s*1.1);x.lineTo(px+s*.85,py+s*.1);x.fill()}});
// 16/17: Blattzweige für den Baumgenerator (dunkel glänzend, heller und kleiner), 18/19: Rinde Regenwaldbaum, Urwaldriese
T(16,()=>spray(11,62,84,22,104,122,40,22,10));
T(17,()=>spray(13,48,64,16,88,108,44,28,14));
bark(18,[.6,.52,.42],.45,14,1);
bark(19,[.74,.7,.62],.8,6,.7);
const t=tex(c,true,false);t.anisotropy=Math.min(4,maxAniso);return t}
export function buildTextures(){const N=256;
TX.sand=tex(pix(N,(u,v)=>.84+.14*(pf(u*8,v*8,8,3)-.5)+.18*(pvn(u*96,v*96,96)-.5)+.035*Math.sin((u*5+pf(u*4,v*4,4,2)*1.4)*Math.PI*6)));
TX.grass=(()=>{const c=pix(N,(u,v)=>.8+.22*(pf(u*6,v*6,6,4)-.5)+.2*(pvn(u*64,v*64,64)-.5)),x=c.getContext('2d'),r=mulberry(3);for(let i=0;i<1500;i++){const g=r()<.5?50:225,px=r()*N,py=r()*N,a=r()*6.28,l=3+r()*6;x.strokeStyle=`rgba(${g},${g},${g},${.12+r()*.18})`;x.lineWidth=1+r();x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}return tex(c)})();
TX.rock=tex(pix(N,(u,v)=>{const n=pf(u*5,v*5,5,5),rr=1-Math.abs(pf(u*7+3,v*7+1,7,3)-.5)*2;return .8+.3*(n-.5)-.3*Math.pow(rr,10)}));
TX.litter=(()=>{const c=pix(N,(u,v)=>.72+.25*(pf(u*7,v*7,7,4)-.5)),x=c.getContext('2d'),r=mulberry(4);for(let i=0;i<760;i++){const g=95+r()*150|0;x.fillStyle=`rgba(${g+18},${g},${g-28},${.5+r()*.4})`;x.save();x.translate(r()*N,r()*N);x.rotate(r()*6.28);x.beginPath();x.ellipse(0,0,3+r()*5,1.5+r()*2.5,0,0,6.28);x.fill();x.restore()}return tex(c)})();
TX.gn=tex(normalFromH(N,(u,v)=>pf(u*8,v*8,8,4)*.6+pvn(u*40,v*40,40)*.4,3));
TX.wn=tex(normalFromH(N,(u,v)=>pf(u*4,v*4,4,5),6,true));
TX.cloud=tex(pix(512,(u,v)=>{const n=pf(u*4,v*4,4,6),a=smooth(.5,.8,n),s=.8+.2*smooth(.55,.9,pf(u*4+.3,v*4+.45,4,4));return[s,s,s,a]}),true);
const rg=(c0,c1)=>{const c=cv(64),x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);c0.forEach(([o,s])=>g.addColorStop(o,s));x.fillStyle=g;x.fillRect(0,0,64,64);return tex(c,true,false)};
TX.flame=rg([[0,'rgba(255,250,225,1)'],[.3,'rgba(255,190,80,.9)'],[.65,'rgba(235,90,20,.35)'],[1,'rgba(200,40,0,0)']]);TX.smoke=rg([[0,'rgba(210,210,210,.6)'],[1,'rgba(210,210,210,0)']]);
TX.wood=tex((()=>{const c=cv(256),x=c.getContext('2d'),r=mulberry(8);x.fillStyle='#d0c8bc';x.fillRect(0,0,256,256);for(let i=0;i<500;i++){const g=110+r()*120|0,yy=r()*256;x.strokeStyle=`rgba(${g},${g-6},${g-14},${.3+r()*.4})`;x.lineWidth=1+r()*2.5;x.beginPath();x.moveTo(-4,yy);x.bezierCurveTo(85,yy+(r()-.5)*10,170,yy+(r()-.5)*10,260,yy+(r()-.5)*8);x.stroke()}return c})(),true);
TX.thatch=tex((()=>{const c=cv(256),x=c.getContext('2d'),r=mulberry(9);x.fillStyle='#8a7444';x.fillRect(0,0,256,256);for(let row=0;row<9;row++)for(let i=0;i<220;i++){const xx=r()*256,yy=row*30+r()*8,l=26+r()*14,g=r();x.strokeStyle=`rgba(${190+g*50|0},${160+g*45|0},${90+g*40|0},${.5+r()*.4})`;x.lineWidth=1+r()*1.5;x.beginPath();x.moveTo(xx,yy);x.lineTo(xx+(r()-.5)*8,yy+l);x.stroke()}return c})(),true);
TX.wattle=tex((()=>{const c=cv(256),x=c.getContext('2d'),r=mulberry(10);x.fillStyle='#4a3a28';x.fillRect(0,0,256,256);for(let y=0;y<256;y+=16)for(let k=0;k<8;k++){const xx=k*32+(y/16%2)*16,g=x.createLinearGradient(0,y,0,y+14);g.addColorStop(0,'#a88a62');g.addColorStop(.5,'#c4a77c');g.addColorStop(1,'#7a6040');x.fillStyle=g;x.beginPath();x.ellipse(xx+16,y+7,17,6.5,0,0,6.28);x.fill()}for(let i=0;i<8;i++){x.fillStyle='#5e4a32';x.fillRect(i*32+14,0,4,256)}return c})(),true);
// Phase 2: Schaum (Blasen und Spitzenmuster, kachelbar) und Kaustiken (Grate eines kachelbaren Rauschens).
TX.foam=tex(pix(N,(u,v)=>{const f=pf(u*8,v*8,8,4),lace=Math.pow(1-Math.abs(2*pf(u*16+3,v*16+7,16,2)-1),3),b=pvn(u*48,v*48,48);return f*.55+lace*.35+b*.1}));
TX.caus=tex(pix(N,(u,v)=>{const r1=1-Math.abs(2*pf(u*5,v*5,5,3)-1),r2=1-Math.abs(2*pf(u*9+5,v*9+2,9,2)-1);return Math.pow(r1,9)*1.1+Math.pow(r2,12)*.5}));
TX.atlas=buildAtlas()}
