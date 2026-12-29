// ko'rinib turgan ekran balandligi (telefon brauzerlarida innerHeight kattaroq bo'lib qolishi mumkin)
function viewH(){const v=window.visualViewport;return v&&v.scale<1.01?Math.round(Math.min(window.innerHeight,v.height)):window.innerHeight}
{const fit=()=>document.documentElement.style.setProperty('--vb',Math.max(0,window.innerHeight-viewH())+'px');
 const again=()=>{for(const t of[100,500,1200])setTimeout(()=>dispatchEvent(new Event('resize')),t)};
 addEventListener('resize',fit);addEventListener('orientationchange',again);addEventListener('pageshow',again);
 if(window.visualViewport)visualViewport.addEventListener('resize',fit);fit();again();
 // ba'zi ichki brauzerlar ekran burilganini kech bildiradi: o'lchamni muntazam tekshiramiz
 let last_='';setInterval(()=>{const k=window.innerWidth+'x'+viewH();if(k!==last_){last_=k;window.scrollTo(0,0);dispatchEvent(new Event('resize'))}},400)}
const $=id=>document.getElementById(id);
if(!window.THREE){$('start').textContent='3D kutubxona yuklanmadi. Internetni tekshirib, sahifani yangilang.';throw 0}
const [names,roads]=GAME_DATA.map;
const R=new THREE.WebGLRenderer({antialias:true,logarithmicDepthBuffer:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.setSize(innerWidth,viewH());document.body.prepend(R.domElement);
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const S=new THREE.Scene();const sk=document.createElement('canvas');sk.width=2;sk.height=256;{const g=sk.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#3f7fc4');gr.addColorStop(.55,'#cfe4f2');g.fillStyle=gr;g.fillRect(0,0,2,256)}S.background=new THREE.CanvasTexture(sk);S.fog=new THREE.Fog(0xcfe4f2,220,750);
const C=new THREE.PerspectiveCamera(65,innerWidth/viewH(),.5,900);
S.add(new THREE.HemisphereLight(0xffffff,0x667755,1));
const sun=new THREE.DirectionalLight(0xfff2d0,.5);sun.position.set(50,90,20);S.add(sun);
function box(w,h,d,c,x,y,z,p=S){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:c}));m.position.set(x,y,z);p.add(m);return m}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(20000,20000),new THREE.MeshLambertMaterial({color:0x8d9a6c,depthWrite:false}));ground.renderOrder=-1;ground.receiveShadow=true;ground.rotation.x=-Math.PI/2;S.add(ground);
const walk=[],big=[],thin=[],line=[],cell=new Map(),major=[];
function quad(arr,x1,z1,x2,z2,w,y){const l=Math.hypot(x2-x1,z2-z1)||1,px=(z2-z1)/l*w/2,pz=-(x2-x1)/l*w/2;arr.push(x1+px,y,z1+pz,x2+px,y,z2+pz,x1-px,y,z1-pz,x2+px,y,z2+pz,x2-px,y,z2-pz,x1-px,y,z1-pz)}
for(const [w,n,p] of roads){
 if(w>=13&&p.length>8)major.push(p);
 for(let i=0;i+3<p.length;i+=2){
  const x1=p[i],z1=p[i+1],x2=p[i+2],z2=p[i+3],l=Math.hypot(x2-x1,z2-z1),ux=(x2-x1)/(l||1)*w/3,uz=(z2-z1)/(l||1)*w/3;
  if(w>=8)quad(walk,x1-ux,z1-uz,x2+ux,z2+uz,w+6,.02);
  quad(w>=8?big:thin,x1-ux,z1-uz,x2+ux,z2+uz,w,w>=8?.06+w/1000:.04);
  if(w>=10)for(let t=0;t+4<l;t+=12){const f=t/l,g=(t+4)/l;quad(line,x1+(x2-x1)*f,z1+(z2-z1)*f,x1+(x2-x1)*g,z1+(z2-z1)*g,.3,.12)}
  const s=[x1,z1,x2,z2,w,n];
  for(let cx=Math.floor((Math.min(x1,x2)-20)/50);cx<=Math.floor((Math.max(x1,x2)+20)/50);cx++)for(let cz=Math.floor((Math.min(z1,z2)-20)/50);cz<=Math.floor((Math.max(z1,z2)+20)/50);cz++){const k=cx+','+cz;cell.has(k)?cell.get(k).push(s):cell.set(k,[s])}
 }
}
const noise=document.createElement('canvas');noise.width=noise.height=256;{const g=noise.getContext('2d');g.fillStyle='#e6e6e6';g.fillRect(0,0,256,256);for(let i=0;i<9000;i++){const c=170+Math.random()*85|0;g.fillStyle='rgb('+c+','+c+','+c+')';g.fillRect(Math.random()*256,Math.random()*256,2,2)}}
const grain=new THREE.CanvasTexture(noise);grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.anisotropy=8;
// balandlik (yorug'lik) rasmidan normal map yasaydi
function normalFrom(img,k){const W=img.width,H=img.height,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(img,0,0);const src=g.getImageData(0,0,W,H).data,out=g.createImageData(W,H),o=out.data,h=(x,y)=>src[(((y+H)%H)*W+(x+W)%W)*4]/255;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=(h(x-1,y)-h(x+1,y))*k,dy=(h(x,y+1)-h(x,y-1))*k,l=Math.hypot(dx,dy,1),p=(y*W+x)*4;o[p]=(dx/l*.5+.5)*255;o[p+1]=(-dy/l*.5+.5)*255;o[p+2]=(1/l*.5+.5)*255;o[p+3]=255}
 g.putImageData(out,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
// asfalt g'adir-budurligi: donalar + silliqlashgan (yaltiroq) dog'lar
function roughFrom(img){const W=img.width,H=img.height,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(img,0,0);const d=g.getImageData(0,0,W,H),p=d.data,T=Math.PI*2;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,u=x/W*T,v=y/H*T,worn=Math.max(0,Math.sin(u+2*Math.sin(v))*Math.sin(2*v+Math.sin(3*u))),r=Math.max(0,Math.min(255,235+(105-p[i])*.8-worn*110));p[i]=p[i+1]=p[i+2]=r}
 g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
const roadM=[];function mesh(arr,color){const g=new THREE.BufferGeometry(),uv=[],nr=[];for(let i=0;i<arr.length;i+=3){uv.push(arr[i]/8,arr[i+2]/8);nr.push(0,-1,0)}g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nr,3));const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,map:grain,bumpMap:grain,bumpScale:.04,roughness:.92,metalness:0,envMapIntensity:.5,side:THREE.DoubleSide}));m.frustumCulled=false;m.receiveShadow=true;S.add(m);roadM.push(m.material)}
mesh(walk,0xaaa59b);mesh(big,0x45474b);mesh(thin,0x55575b);mesh(line,0xffffff);
{const t=new THREE.TextureLoader().load(GAME_DATA.tex1,t=>{const nm=normalFrom(t.image,2.5);nm.repeat.copy(t.repeat);const rm=roughFrom(t.image);rm.repeat.copy(t.repeat);for(const m of[roadM[1],roadM[2]])m.roughnessMap=rm;for(const m of[roadM[1],roadM[2]]){m.normalMap=nm;m.normalScale.set(.8,.8);m.needsUpdate=true}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1.6,1.6);t.anisotropy=8;for(const m of[roadM[1],roadM[2]]){m.map=t;m.bumpMap=null;m.color.set(0xd8d6d2)}}
function near(px,pz){let best=null,bd=1e9;for(const s of cell.get(Math.floor(px/50)+','+Math.floor(pz/50))||[]){const dx=s[2]-s[0],dz=s[3]-s[1],t=Math.max(0,Math.min(1,((px-s[0])*dx+(pz-s[1])*dz)/(dx*dx+dz*dz||1))),q=Math.hypot(px-s[0]-dx*t,pz-s[1]-dz*t)-s[4]/2;if(q<bd){bd=q;best=s}}return[bd,best]}
const GP=GAME_DATA.gp,GI=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3],GC=[[0.92,0.93,0.95],[0.09,0.13,0.18],[0.07,0.08,0.09],[0.61,0.63,0.66],[0.86,0.65,0.14],[0.92,0.92,0.86],[0.67,0.1,0.12]],BODY=0;
const std=(color,o={})=>new THREE.MeshStandardMaterial(Object.assign({color,roughness:.6},o));
const glass=std(0x1a2a33,{metalness:.9,roughness:.04,transparent:true,opacity:.6,envMapIntensity:1.6}),rubber=std(0x141414,{roughness:.9}),chrome=std(0xc9ced3,{metalness:1,roughness:.18}),trim=std(0x1b1d20),headM=std(0xf4f7ff,{emissive:0xfff2cc,emissiveIntensity:.15}),tailM=std(0x8a0d12,{emissive:0xff1018,emissiveIntensity:.25,roughness:.2});
const tireG=new THREE.CylinderGeometry(.37,.37,.26,24).rotateZ(Math.PI/2),rimG=new THREE.CylinderGeometry(.24,.24,.28,20).rotateZ(Math.PI/2),spokeG=new THREE.BoxGeometry(.3,.4,.07),cars=[],geos={};
const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),q=x.createRadialGradient(32,32,8,32,32,32);q.addColorStop(0,'rgba(0,0,0,.75)');q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(0,0,64,64);return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false})})();
// Gentra: kuzov rasmdagi ko'rinishlardan proyeksiya qilingan (piksel koordinatalari)
const atlas=new THREE.TextureLoader().load(GAME_DATA.tex3);atlas.anisotropy=8;
const lerp=(t,x)=>{let k=0;while(k<t.length-2&&x>t[k+1][0])k++;const A=t[k],B=t[k+1],f=Math.max(0,Math.min(1,(x-A[0])/(B[0]-A[0])));return A[1]+(B[1]-A[1])*f};
const SX=z=>475.5-z/.004867,SY=y=>920-y/.004867;
const TOP=[[7,772],[25,752],[80,735],[180,717],[260,700],[330,665],[395,628],[470,613],[560,609],[650,617],[720,635],[800,675],[850,690],[920,702],[944,722]],BOT=[[7,842],[30,866],[95,875],[900,862],[944,842]],BELT=[[7,800],[80,740],[260,716],[500,710],[720,705],[850,692],[944,792]];
const UVT=[[-2.28,1525],[-1.7,1455],[-1.19,1388],[.03,1205],[1.05,1095],[2.28,958]];
const body=(()=>{const L=2.28,M=130,pos=[],ix=[];let N;
 for(let i=0;i<=M;i++){const z=-L+2*L*i/M,px=SX(z),m=920*.004867,Y=q=>m-lerp(q,px)*.004867;let yb=Y(BOT);const yt=Y(TOP),belt=Math.min(Y(BELT),yt-.03);
  for(const c of[1.535,-1.317]){const q=.158-(z-c)**2;if(q>0)yb=Math.max(yb,.31+Math.sqrt(q))}
  const w=lerp([[-L,.74],[-L+.3,.85],[-1.3,.88],[1.3,.88],[L-.3,.83],[L,.68]],z),cab=Math.max(0,Math.min(1,(yt-belt-.03)/.4)),rw=w*(.9-.25*cab);
  yb=Math.min(yb,belt-.08);
  const h=[[w*.82,yb],[w*.97,yb+.05],[w,(yb+belt)/2],[w*.97,belt-.04],[w*.93,belt],[rw,yt-.05],[rw*.8,yt-.01],[rw*.4,yt]];
  const ring=[[0,yb],...h,[0,yt+.008],...h.slice().reverse().map(q=>[-q[0],q[1]])];N=ring.length;
  for(const q of ring)pos.push(q[0],q[1],z)}
 for(let i=0;i<M;i++)for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N,c=a+N,d=b+N;ix.push(a,b,c,b,d,c)}
 for(let j=1;j<N-1;j++)ix.push(0,j+1,j,M*N,M*N+j,M*N+j+1);
 const g0=new THREE.BufferGeometry();g0.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g0.setIndex(ix);g0.computeVertexNormals();
 const g=g0.toNonIndexed(),P=g.attributes.position,uv=[];
 for(let i=0;i<P.count;i+=3){const a=new THREE.Vector3().fromBufferAttribute(P,i),e=new THREE.Vector3().fromBufferAttribute(P,i+1).sub(a),f=new THREE.Vector3().fromBufferAttribute(P,i+2).sub(a),n=e.cross(f),ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z),cz=(P.getZ(i)+P.getZ(i+1)+P.getZ(i+2))/3;
  for(let k=i;k<i+3;k++){const x=P.getX(k),y=P.getY(k),z=P.getZ(k);let u,v;
   if(az>ax*.55&&az>ay*.8&&Math.abs(cz)>1.95){if(cz>0){u=415+x/.88*362;v=lerp([[.27,495],[.78,300],[1.5,22]],y)}else{u=1168-x/.88*322;v=lerp([[.3,468],[.92,240],[1.5,22]],y)}}
   else if(ay>ax){u=lerp(UVT,z);v=785+x/.88*110}
   else{u=Math.max(12,Math.min(938,SX(z)));v=Math.max(lerp(TOP,u)+5,Math.min(lerp(BOT,u)-4,SY(y)))}
   uv.push(u/1536,1-v/1024)}}
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g})();
const disc=new THREE.CircleGeometry(.315,32);{const u=disc.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(160+(u.getX(i)-.5)*128)/1536,1-(857-(u.getY(i)-.5)*128)/1024)}
const wheelM=std(0xffffff,{map:atlas,metalness:.4,roughness:.35});
for(const m of[headM,tailM]){m.transparent=true;m.opacity=.4;m.blending=THREE.AdditiveBlending;m.depthWrite=false;m.color.set(0);m.envMapIntensity=0;m.roughness=1;m.metalness=1}
const lens=new THREE.SphereGeometry(1,14,10);
function car(color,taxi){const g=new THREE.Group();
 const paint=new THREE.MeshPhysicalMaterial({color,map:atlas,metalness:.15,roughness:.35,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.1,side:THREE.DoubleSide});
 const add=(geo,m,x=0,y=0,z=0,par=g)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);par.add(o);return o};
 add(body,paint).castShadow=true;
 add(new THREE.PlaneGeometry(2.4,5.2),blob,0,.14,0).rotation.x=-Math.PI/2;
 for(const s of[-1,1]){add(lens,paint,s*.97,1.07,.8).scale.set(.12,.085,.13);
  add(lens,headM,s*.48,.7,2.26).scale.set(.17,.07,.03);
  const tl=add(lens,tailM.clone(),s*.56,.9,-2.265);tl.scale.set(.08,.09,.02);tl.name='stop'}
 const wheels=[];for(const z of[1.535,-1.317])for(const s of[-1,1]){const hub=new THREE.Group(),spin=new THREE.Group();hub.position.set(s*.77,.316,z);g.add(hub);hub.add(spin);
  const tr=add(tireG,rubber,0,0,0,spin);tr.scale.set(1,.85,.85);tr.castShadow=true;add(disc,wheelM,s*.135,0,0,spin).rotation.y=s*Math.PI/2;
  wheels.push({hub,spin,front:z>0})}
 if(taxi)box(.62,.18,.28,0xffd23f,0,1.6,-.2,g);
 g.userData={wheels,prev:new THREE.Vector3()};cars.push(g);S.add(g);return g}
const me=car(0xeceef2,false);
// ---- Chevrolet Malibu 2019 (foydalanuvchi yuklagan model)
{for(const o of me.children){o.visible=false;o.name=''}
 const D=GAME_DATA.car;
 const bin=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer;
 const mk=(color,metalness,roughness,o)=>{const q=new THREE.MeshStandardMaterial(Object.assign({color,metalness,roughness,side:THREE.DoubleSide},o));q.userData.keep=true;return q};
 const mats=[mk(0xf1f3f7,.25,.28,{emissive:0x141414}),mk(0xb8bdc4,.9,.25),mk(0x8a0a10,.3,.25,{emissive:0xff1018,emissiveIntensity:.25}),mk(0xd97a12,.3,.3),mk(0x0a0e14,.9,.06),mk(0x121315,.3,.55),mk(0x0b0b0c,0,.9)];
 const smooth=g=>{const P=g.attributes.position,N=g.attributes.normal,o=N.array.slice(),h=new Map(),key=i=>P.getX(i).toFixed(3)+','+P.getY(i).toFixed(3)+','+P.getZ(i).toFixed(3);
  for(let i=0;i<P.count;i++){const k=key(i);h.has(k)?h.get(k).push(i):h.set(k,[i])}
  for(const l of h.values())for(const i of l){let x=0,y=0,z=0;for(const j of l)if(o[i*3]*o[j*3]+o[i*3+1]*o[j*3+1]+o[i*3+2]*o[j*3+2]>.6){x+=o[j*3];y+=o[j*3+1];z+=o[j*3+2]}const n=Math.hypot(x,y,z)||1;N.setXYZ(i,x/n,y/n,z/n)}};
 const wheels=D.w.map(w=>{const hub=new THREE.Group(),spin=new THREE.Group();hub.position.fromArray(w);hub.add(spin);me.add(hub);return{hub,spin,front:w[2]>0}});
 for(const[w,c,p,f]of D.p){let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(new Int16Array(bin(p)),v=>v/1000),3));g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin(f)),1));
  g=g.toNonIndexed();g.computeVertexNormals();smooth(g);const o=new THREE.Mesh(g,mats[c]);o.castShadow=true;if(c===2)o.name='stop';(w<0?me:wheels[w].spin).add(o)}
 me.userData.wheels=wheels;const body=new THREE.Group();for(const o of[...me.children])if(o.isMesh&&o.visible)body.add(o);me.add(body);me.userData.body=body}
function tex(wall,floors,cols){const W=512,F=96,H=floors*F,c=document.createElement('canvas'),m=document.createElement('canvas');c.width=m.width=W;c.height=m.height=H;const em=document.createElement('canvas');em.width=W;em.height=H;const eg=em.getContext('2d');eg.fillStyle='#000';eg.fillRect(0,0,W,H);const g=c.getContext('2d'),r=m.getContext('2d'),R2=(s,x,y,w,h)=>{g.fillStyle=s;g.fillRect(x,y,w,h)};
 R2(wall,0,0,W,H);r.fillStyle='#e6e6e6';r.fillRect(0,0,W,H);
 for(let i=0;i<W*floors*6;i++)R2(Math.random()<.5?'rgba(0,0,0,.07)':'rgba(255,255,255,.07)',Math.random()*W,Math.random()*H,3,3);
 const brick=wall==='#a4664c';if(brick)for(let y=0;y<H;y+=7){R2('rgba(235,215,195,.35)',0,y,W,1);for(let x=(y%14)*1.3;x<W;x+=18)R2('rgba(235,215,195,.3)',x,y,1,7)}
 for(let f=0;f<floors;f++){const y=f*F,ground=f===floors-1,first=floors>2&&f===floors-2,cw=W/cols;
  if(ground){R2('#efede6',0,y,W,F);for(let q=12;q<F;q+=14)R2('rgba(0,0,0,.16)',0,y+q,W,2)}
  R2('#fbfaf6',0,y,W,7);{const s=g.createLinearGradient(0,y+7,0,y+26);s.addColorStop(0,'rgba(0,0,0,.42)');s.addColorStop(1,'rgba(0,0,0,0)');R2(s,0,y+7,W,19)}
  for(let k=0;k<cols;k++){const wx=k*cw+cw*.24,ww=cw*.52,wy=y+20,wh=f?64:52,door=ground&&k===cols>>1;
   if(!ground){R2('#fbfaf6',k*cw,y+7,cw*.07,F-7);R2('rgba(0,0,0,.18)',k*cw+cw*.07,y+10,2,F-10)}
   R2('#fbfaf6',wx-6,wy-6,ww+12,wh+10);if(!ground)R2('#fbfaf6',wx-10,wy-11,ww+20,6);R2('rgba(0,0,0,.25)',wx-10,wy-5,ww+20,2);if(!door)R2('rgba(0,0,0,.22)',wx-5,wy+wh+4,ww+10,6);
   const q=g.createLinearGradient(wx,wy,wx+ww,wy+wh);q.addColorStop(0,'#8ea5b6');q.addColorStop(.45,'#2a3844');q.addColorStop(1,'#46586a');
   R2(door?'#1d232b':q,wx,wy,ww,door?F-20:wh);r.fillStyle='#202020';r.fillRect(wx,wy,ww,wh);
   if(!door){R2('#f4f2ec',wx+ww/2-1,wy,3,wh);R2('#f4f2ec',wx,wy+wh*.48,ww,3);if(Math.random()<.3){eg.fillStyle='#ffc978';eg.fillRect(wx,wy,ww,wh)}}}
  if(first){R2('#22252a',0,y+F-24,W,3);for(let x=0;x<W;x+=7)R2('#22252a',x,y+F-24,2,22);R2('#f4f2ec',0,y+F-3,W,5)}}
 const d=g.createLinearGradient(0,H-70,0,H);d.addColorStop(0,'rgba(60,45,30,0)');d.addColorStop(1,'rgba(60,45,30,.35)');R2(d,0,H-70,W,70);
 const T=x=>{const q=new THREE.CanvasTexture(x);q.anisotropy=8;return q};
 return new THREE.MeshStandardMaterial({emissive:0xffffff,emissiveIntensity:0,emissiveMap:T(em),map:T(c),roughnessMap:T(m),roughness:1,metalness:.15,envMapIntensity:.9})}
const lam=c=>new THREE.MeshLambertMaterial({color:c});
const types=[[4,11,9,'#f1eee6',1,3,0x9c4a32],[20,13,11,'#ece8de',4,5,0x6d6a66],[20,13,11,'#a4664c',5,5,0x5f5b57],[26,28,13,'#e9e6dc',9,6,0x77797c]].map(t=>{const wall=tex(t[3],t[4],t[5]),roof=lam(t[6]);return{h:t[1],geo:new THREE.BoxGeometry(t[0],t[1],t[2]),mat:[wall,wall,roof,roof,wall,wall],r:Math.hypot(t[0],t[2])/2}});
types.push((()=>{const wall=tex('#5f87ad',12,8),roof=lam(0xd9d4c4);return{h:40,geo:new THREE.BoxGeometry(24,40,14),mat:[wall,wall,roof,roof,wall,wall],r:14}})());
const pole={geo:new THREE.CylinderGeometry(.1,.16,7,6),mat:lam(0x55606a),h:7},lamp={geo:new THREE.BoxGeometry(1.4,.2,.4),mat:new THREE.MeshBasicMaterial({color:0xfff3c4}),h:14};
const trunk={geo:new THREE.CylinderGeometry(.25,.35,3,6),mat:lam(0x6b4a2b),h:3},crown={geo:new THREE.IcosahedronGeometry(2.4,0),mat:lam(0x3f7a35),h:8.4};
{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let k=0;k<110;k++){const a=Math.random()*6.28,r=Math.sqrt(Math.random())*54;x.fillStyle='hsl('+(85+Math.random()*35)+',45%,'+(22+Math.random()*24)+'%)';x.beginPath();x.ellipse(64+Math.cos(a)*r,64+Math.sin(a)*r,9,4.5,Math.random()*6.28,0,6.29);x.fill()}
 const pos=[],uv=[],nr=[],base=new THREE.PlaneGeometry(1.2,1.2).toNonIndexed(),o=new THREE.Object3D(),v=new THREE.Vector3();
 for(let k=0;k<150;k++){v.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(2.3*Math.cbrt(Math.random()));o.position.set(v.x,v.y*.85,v.z);o.rotation.set(Math.random()*3,Math.random()*6,Math.random()*3);o.updateMatrix();const q=base.clone().applyMatrix4(o.matrix);pos.push(...q.attributes.position.array);uv.push(...q.attributes.uv.array);const n=o.position.clone().setY(o.position.y+1.5).normalize();for(let m=0;m<6;m++)nr.push(n.x,n.y,n.z)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nr,3));crown.geo=g;
 crown.mat=new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(c),alphaTest:.5,side:THREE.DoubleSide,emissive:0x0c1a06})}
const lots=new Map(),used=new Set(),dummy=new THREE.Object3D();
function put(type,px,pz,ry){const k=Math.floor(px/500)+','+Math.floor(pz/500);let c=lots.get(k);if(!c)lots.set(k,c=new Map());if(!c.has(type))c.set(type,[]);c.get(type).push([px,pz,ry])}
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
for(const [w,n,p] of roads)for(let i=0;i+3<p.length;i+=2){
 const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],l=Math.hypot(dx,dz);if(!l)continue;const ux=dx/l,uz=dz/l,ry=Math.atan2(-uz,ux);
 for(let t=8;t<l;t+=16)for(const side of[1,-1]){
  const px=p[i]+ux*t,pz=p[i+1]+uz*t;
  if(w>=8&&rnd()<.7){const o=side*(w/2+3.5),tx=px+uz*o,tz=pz-ux*o;if(near(tx,tz)[0]>1.5){put(trunk,tx,tz,0);put(crown,tx,tz,rnd()*6)}}
  if(w>=10&&rnd()<.45){const o=side*(w/2+1.6),lx=px+uz*o+ux*8,lz=pz-ux*o+uz*8;if(near(lx,lz)[0]>.5){put(pole,lx,lz,0);put(lamp,lx,lz,ry+Math.PI/2)}}
  const type=types[w>=13?(rnd()<.3?4:rnd()<.55?3:2):w>=6&&rnd()<.3?1+(rnd()*2|0):0];
  const o=side*(w/2+(w>=8?15:11)),bx=px+uz*o,bz=pz-ux*o,key=Math.round(bx/24)+','+Math.round(bz/24);
  if(used.has(key)||near(bx,bz)[0]<type.r+1)continue;used.add(key);put(type,bx,bz,ry)
 }
}
// ---- Deutsch School
const SCH=(()=>{
 // xarita markaziga eng yaqin katta yo'l yonidagi bo'sh joy
 let cx=0,cz=0,best=1e18;
 for(const [w,n,p] of roads)if(w>=10)for(let i=0;i+3<p.length;i+=2){const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],l=Math.hypot(dx,dz);if(l<20)continue;
  for(const side of[1,-1]){const o=side*(w/2+20),X=(p[i]+p[i+2])/2+dz/l*o,Z=(p[i+1]+p[i+3])/2-dx/l*o,q=Math.hypot(X,Z);if(q<best&&near(X,Z)[0]>13){best=q;cx=X;cz=Z}}}
 let rx,rz,rd=1e18;
 for(const [w,n,p] of roads)if(w>=10)for(let i=0;i+3<p.length;i+=2){const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],t=Math.max(0,Math.min(1,((cx-p[i])*dx+(cz-p[i+1])*dz)/(dx*dx+dz*dz||1))),X=p[i]+dx*t,Z=p[i+1]+dz*t,d=Math.hypot(X-cx,Z-cz);if(d<rd){rd=d;rx=X;rz=Z}}
 const ry=Math.atan2(rx-cx,rz-cz),C_=Math.cos(ry),S_=Math.sin(ry),W=(lx,lz)=>[cx+lx*C_+lz*S_,cz-lx*S_+lz*C_];
 for(const c of lots.values())for(const [ty,l] of c)for(let i=l.length-1;i>=0;i--){const dx=l[i][0]-cx,dz=l[i][1]-cz,lx=dx*C_-dz*S_,lz=dx*S_+dz*C_,m=Array.isArray(ty.mat)?ty.r:0;if(Math.abs(lx)<13+m&&lz>-9-m&&lz<17+m)l.splice(i,1)}
 const g=new THREE.Group();g.position.set(cx,0,cz);g.rotation.y=ry;S.add(g);
 const B_=(w,h,d,c,x,y,z)=>box(w,h,d,c,x,y,z,g);
 B_(22,8.75,14,0xd9c49a,0,4.375,0);B_(23.5,.3,15.2,0x1f5a45,0,8.9,0);B_(22,1.65,.1,0x55565a,0,.82,7.02);
 const photo=(src,w,h,x,y,z,o)=>{const t=new THREE.TextureLoader().load(src);t.encoding=THREE.sRGBEncoding;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial(Object.assign({map:t,toneMapped:false},o)));m.position.set(x,y,z);g.add(m)};
 photo(GAME_DATA.tex4,22,7.1,0,5.2,7.06);
 photo(GAME_DATA.tex2,2.05,2.69,.12,2.39,7.12);
 photo(GAME_DATA.tex7,16.9,1.27,.23,9.7,7,{transparent:true,alphaTest:.3});
 for(const x of[-2,2])B_(.1,3.9,.1,0x222222,x,1.95,8.9);B_(4.4,.15,2,0x2b2b2e,0,3.95,8);
 for(let i=0;i<3;i++)B_(3.6,.14,1.6-i*.4,0x8b8b90,0,.07+i*.14,7.8-i*.2);
 for(let x=-11;x<=11;x+=.45)if(Math.abs(x)>2)B_(.07,1.5,.07,0x151515,x,.75,9.8);
 for(const x of[-6.5,6.5])B_(9,.08,.08,0x151515,x,1.3,9.8);
 for(const x of[-5.2,2.3,4.85]){const t=new THREE.Mesh(new THREE.ConeGeometry(1,3,9),new THREE.MeshLambertMaterial({color:0x2f5d3a}));t.position.set(x,1.6,8.7);g.add(t)}
 const sp=W(0,16);return{W,ry,door:W(0,8.5),spawn:[sp[0],sp[1],ry+Math.PI]}})();
// ---- haqiqiy binolar, suv, bog' va joy nomlari (OpenStreetMap)
const REAL=GAME_DATA.real,realWalls=[];
{const [sx,sz]=SCH.W(0,0),shape=p=>{const g=new THREE.ShapeGeometry(new THREE.Shape(p.map(q=>new THREE.Vector2(q[0],-q[1]))));g.rotateX(-Math.PI/2);return g};
 for(const [k,p] of REAL.A){const m=new THREE.Mesh(shape(p),new THREE.MeshLambertMaterial({color:k==='w'?0x3d7ea6:0x5d8a3c}));m.position.y=k==='w'?.015:.01;S.add(m)}
 const walls=['#e8dcc0','#a4664c','#f1eee6','#d9c49a'],mats={},chunks=new Map(),roof=[0x9c4a32,0x6d6a66,0x3f6f8f,0x8a8d90].map(lam),taken=new Set();
 const mat=(c,f)=>mats[c+f]||(mats[c+f]=(()=>{const m=tex(walls[c],f,4);for(const t of[m.map,m.emissiveMap,m.roughnessMap])t.wrapS=THREE.RepeatWrapping;m.side=THREE.DoubleSide;return m})());
 REAL.B.forEach(([p,lv],n)=>{const cx=p.reduce((s,q)=>s+q[0],0)/p.length,cz=p.reduce((s,q)=>s+q[1],0)/p.length;if(Math.hypot(cx-sx,cz-sz)<25)return;
  const c=n%4,f=lv>3?5:Math.max(1,lv),h=Math.min(lv,16)*3.2+.4,key=Math.floor(cx/500)+','+Math.floor(cz/500)+','+c+','+f;
  let ch=chunks.get(key);if(!ch)chunks.set(key,ch={c,f,pos:[],uv:[],roof:[]});
  p.forEach((a,i)=>{const b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=Math.max(1,Math.round(l/12));
   ch.pos.push(a[0],0,a[1],b[0],0,b[1],b[0],h,b[1],a[0],0,a[1],b[0],h,b[1],a[0],h,a[1]);ch.uv.push(0,0,u,0,u,1,0,0,u,1,0,1);
   const s=Math.max(1,Math.ceil(l/30));for(let k=0;k<s;k++){const t=(k+.5)/s;realWalls.push({px:a[0]+(b[0]-a[0])*t,pz:a[1]+(b[1]-a[1])*t,c:(b[0]-a[0])/(l||1),s:-(b[1]-a[1])/(l||1),w:l/s/2,d:.2})}
   for(let t=0;t<=l;t+=8)taken.add(Math.round((a[0]+(b[0]-a[0])*t/(l||1))/16)+','+Math.round((a[1]+(b[1]-a[1])*t/(l||1))/16))});
  taken.add(Math.round(cx/16)+','+Math.round(cz/16));
  const r=shape(p).toNonIndexed().attributes.position.array;for(let i=0;i<r.length;i+=3)ch.roof.push(r[i],h,r[i+2])});
 const geo=(pos,uv)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g};
 for(const ch of chunks.values())S.add(new THREE.Mesh(geo(ch.pos,ch.uv),mat(ch.c,ch.f)),new THREE.Mesh(geo(ch.roof),roof[ch.c]));
 // haqiqiy bino bor joydan taxminiy binolarni olib tashlash
 const busy=(x,z)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(taken.has((Math.round(x/16)+i)+','+(Math.round(z/16)+j)))return true};
 for(const c of lots.values())for(const [ty,l] of c)if(Array.isArray(ty.mat))for(let i=l.length-1;i>=0;i--)if(busy(l[i][0],l[i][1]))l.splice(i,1);
 for(const c of lots.values())for(const [ty,l] of c)if(!l.length)c.delete(ty);
 for(const [name,px,pz] of REAL.P.slice(0,200)){const c=document.createElement('canvas');c.width=512;c.height=80;const x=c.getContext('2d');x.fillStyle='#12343b';x.fillRect(0,0,512,80);x.fillStyle='#fff';x.font='700 36px Manrope,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(name,256,40,492);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c)}));s.scale.set(12,1.9,1);s.position.set(px,9,pz);S.add(s)}
}
// ---- maktab ichi
const IS=new THREE.Scene();IS.background=new THREE.Color(0xf3ead8);IS.add(new THREE.HemisphereLight(0xffffff,0x776655,1));
const IC=new THREE.PerspectiveCamera(70,innerWidth/viewH(),.1,100),walls=[];
const ib=(w,h,d,c,x,y,z,solid)=>{box(w,h,d,c,x,y,z,IS);if(solid)walls.push([x-w/2,z-d/2,x+w/2,z+d/2])};
const label=(t,x,y,z,ry,w=2.4,bgc='#234a3a')=>{const c=document.createElement('canvas');c.width=512;c.height=160;const k=c.getContext('2d');k.fillStyle=bgc;k.fillRect(0,0,512,160);k.fillStyle='#fff';k.font='bold 56px sans-serif';k.textAlign='center';k.textBaseline='middle';k.fillText(t,256,80,490);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,w*.31),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));o.position.set(x,y,z);o.rotation.y=ry;IS.add(o)};
ib(24,.2,24,0xb98d5f,0,-.1,0);ib(24,.2,24,0xf7f4ec,0,3.7,0);
for(const x of[-12,12])ib(.3,3.6,24,0xe9dcc0,x,1.8,0,1);
for(const z of[-12,12])ib(24,3.6,.3,0xe9dcc0,0,1.8,z,1);
for(const s of[-1,1]){for(const [z,l] of[[-10.5,3],[-3,8],[6,6],[11.5,1]])ib(.2,3.6,l,0xe9dcc0,s*3,1.8,z,1);ib(9,3.6,.2,0xe9dcc0,s*7.5,1.8,0,1)}
ib(1.8,2.6,.1,0x3d4b5c,0,1.3,11.8);label('AUSGANG · CHIQISH',0,3,11.8,Math.PI);label('Willkommen!',0,2.4,-11.8,0,4,'#14329a');
for(const [n,sx,zc] of[['KLASSE A1',-1,-6],['KLASSE B1',1,-6],['BIBLIOTHEK',-1,6],['LEHRERZIMMER',1,6]]){
 const dz=zc<0?-8:2;label(n,sx*2.85,3,zc<0?-8:2,-sx*Math.PI/2,1.8);
 if(n[0]==='K'){ib(.08,1.5,4,0x1f4d38,sx*11.8,1.8,zc);label(n.endsWith('A1')?'Guten Tag! Ich heiße…':'Wie war dein Wochenende?',sx*11.74,1.9,zc,-sx*Math.PI/2,3.4,'#1f4d38');
  ib(.8,.8,1.8,0x6b4226,sx*10.3,.4,zc,1);
  for(const x of[5,7,8.8])for(const z of[-2.6,0,2.6]){ib(.7,.08,1.2,0xc9995f,sx*x,.75,zc+z,1);ib(.1,.75,1,0x444444,sx*x,.37,zc+z);ib(.45,.45,.45,0x2d5aa0,sx*(x-.7),.23,zc+z)}}
 else if(n[0]==='B'){for(const z of[2,6,10])for(let y=.5;y<2.8;y+=.7){ib(.5,.08,3,0x6b4226,-11.6,y-.3,z);for(let k=-1.3;k<1.4;k+=.22)ib(.35,.45,.16,[0xb03a2e,0x2e6fb0,0xd4a017,0x2f7d4f][Math.abs(Math.round(k*9+y*5))%4],-11.6,y,z+k)}ib(2,.1,3,0xc9995f,-7,.75,6,1)}
 else{ib(1.4,.1,5,0x8a5a36,8,.75,6,1);for(const z of[4.5,6,7.5])for(const x of[6.8,9.2])ib(.5,.5,.5,0x7a2e2e,x,.25,z);ib(2,1,.8,0x555555,10.5,.5,11,1)}}
const tip=document.createElement('div');tip.className='box';tip.style.cssText='left:50%;bottom:24px;transform:translateX(-50%);white-space:nowrap';tip.hidden=true;document.body.appendChild(tip);tip.style.cursor='pointer';tip.style.zIndex=7;tip.onclick=()=>doorE();
let inside=false,ix=0,iz=10,ia=Math.PI;
const atDoor=()=>inside?Math.hypot(ix,iz-11.5)<2.5:Math.hypot((foot?hx:x)-SCH.door[0],(foot?hz:z)-SCH.door[1])<(foot?4:9)&&(foot||Math.abs(v)<8);
function doorE(){if(!on||!atDoor())return false;
 if(!inside){if(!foot){hx=x+Math.cos(a)*2.2;hz=z-Math.sin(a)*2.2;v=0;foot=true}inside=true;ix=0;iz=10;ia=Math.PI;full=false;hero.visible=true}
 else{inside=false;[hx,hz]=SCH.door;ha=SCH.ry;hero.position.set(hx,0,hz)}
 for(const id of['hud','map','street','task'])$(id).style.display=inside?'none':'';return true}
function walkIn(d){const k=c=>keys[c]?1:0,gas=(k('KeyW')|k('ArrowUp'))-(k('KeyS')|k('ArrowDown'));ia+=((k('KeyA')|k('ArrowLeft'))-(k('KeyD')|k('ArrowRight')))*2.4*d;
 const free=(px,pz)=>!walls.some(w=>px>w[0]-.3&&px<w[2]+.3&&pz>w[1]-.3&&pz<w[3]+.3),m=gas*(keys.ShiftLeft||keys.ShiftRight?6:3.5)*d,nx=ix+Math.sin(ia)*m,nz=iz+Math.cos(ia)*m;
 if(free(nx,iz))ix=nx;if(free(ix,nz))iz=nz;
 IC.position.set(ix,1.65,iz);IC.lookAt(ix+Math.sin(ia),1.6,iz+Math.cos(ia))}
const chunks=[];
for(const [k,c] of lots){const g=new THREE.Group(),[cx,cz]=k.split(',').map(Number);
 for(const [type,list] of c){const m=new THREE.InstancedMesh(type.geo,type.mat,list.length);list.forEach((q,i)=>{dummy.position.set(q[0],type===crown?4.4:type.h/2,q[1]);dummy.rotation.y=q[2];dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)});m.frustumCulled=false;m.castShadow=type!==lamp;g.add(m)}
 S.add(g);chunks.push([g,cx*500+250,cz*500+250])}
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;sun.intensity=1.9;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,far:300});S.add(sun.target);
S.children.forEach(o=>{if(o.isHemisphereLight)o.intensity=.55});
const cl=document.createElement('canvas');cl.width=1024;cl.height=512;{const g=cl.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#3a6fb5');gr.addColorStop(1,'#cfe4f2');g.fillStyle=gr;g.fillRect(0,0,1024,512);for(let i=0;i<45;i++){const cx=Math.random()*1024,cy=90+Math.random()*130;for(let j=0;j<18;j++){const px=cx+(Math.random()-.5)*110,py=cy+(Math.random()-.5)*26,r=10+Math.random()*24,q=g.createRadialGradient(px,py,0,px,py,r);q.addColorStop(0,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(px-r,py-r,r*2,r*2)}}}
const dome=new THREE.Mesh(new THREE.SphereGeometry(800,32,16),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cl),side:THREE.BackSide,fog:false,depthWrite:false}));dome.renderOrder=-2;S.add(dome);
const sph=new THREE.SphereGeometry(1,16,12),limb=new THREE.CylinderGeometry(1,.72,1,12).translate(0,-.5,0),matC={},pm=c=>matC[c]||(matC[c]=std(c,{roughness:.8}));
const lathe=pts=>new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(q[0],q[1])),16);
const torsoG=lathe([[0,.9],[.165,.93],[.15,1.08],[.2,1.3],[.215,1.42],[.13,1.5],[.05,1.53],[0,1.53]]),skirtG=lathe([[.24,.55],[.19,.78],[.155,1.04],[0,1.06]]),headG=new THREE.SphereGeometry(1,24,18);
const faces=['#e0ac84','#d39a72','#efc19c'].map(sk=>{const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle=sk;x.fillRect(0,0,256,128);const o=(cl,a,b,rx,ry)=>{x.fillStyle=cl;x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill()};
 for(const s of[-1,1]){o('#f4f0ea',64+s*11,62,5,3);o('#3a2415',64+s*11,62,2.4,2.6);o('#2a190f',64+s*11,55,8,1.6);o('rgba(200,90,70,.18)',64+s*17,76,7,5)}o('rgba(90,45,25,.3)',64,73,4,3);o('#9c4a45',64,84,8,2.3);return std(0xffffff,{map:new THREE.CanvasTexture(c),roughness:.75})});
let who=0;
function person(shirt){const g=new THREE.Group(),n=who++,fem=n%3===1,sk=['#e0ac84','#d39a72','#efc19c'][n%3],legs=[],arms=[],pants=[0x2b3a55,0x26272b,0x6b5a45,0x3d4f6b][n%4],hair=[0x17100b,0x2e1d10,0x0d0d0d][n%3];
 const add=(geo,m,x,y,z,sx=1,sy=1,sz=1,p=g)=>{const o=new THREE.Mesh(geo,m.isMaterial?m:pm(m));o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;p.add(o);return o};
 function joint(x,y,r,len,c1,c2,foot,list){const a=new THREE.Group(),b=new THREE.Group();a.position.set(x,y,0);b.position.y=-len;g.add(a);a.add(b);add(limb,c1,0,0,0,r,len,r,a);add(sph,c1,0,0,0,r,r,r,a);add(limb,c2,0,0,0,r*.74,len,r*.74,b);add(sph,c2,0,0,0,r*.74,r*.74,r*.74,b);
  if(foot){add(sph,0x17120f,0,-len,.055,.068,.052,.14,b)}else{add(sph,sk,0,-len-.03,0,.036,.065,.025,b)}list.push([a,b])}
 for(const s of[-1,1]){joint(s*.095,.93,.088,.43,fem?sk:pants,fem?sk:pants,true,legs);joint(s*.235,1.43,.058,.29,shirt,n%2?sk:shirt,false,arms)}
 add(torsoG,shirt,0,0,0,1,1,.68);if(fem)add(skirtG,pants,0,0,0,1,1,.75);else{add(sph,pants,0,.94,0,.165,.1,.11);add(sph,0x15110e,0,1.0,0,.158,.022,.108)}
 add(limb,sk,0,1.61,0,.048,.1,.048);add(headG,faces[n%3],0,1.69,0,.1,.128,.108);for(const s of[-1,1])add(sph,sk,s*.1,1.69,0,.014,.03,.02);add(sph,sk,0,1.675,.108,.016,.024,.018);
 add(sph,hair,0,1.755,-.02,.112,.082,.12);if(fem)add(sph,hair,0,1.64,-.075,.11,.17,.065);if(n%5===2)add(sph,0x5a3b25,.27,.98,0,.07,.14,.13);
 g.scale.setScalar(.94+(n*7%10)/80);g.userData={legs,arms};S.add(g);return g}
function swing(g,t){const{legs,arms}=g.userData,m=t?1:0;[0,1].forEach(i=>{const s=Math.sin(t+i*Math.PI);legs[i][0].rotation.x=s*.55*m;legs[i][1].rotation.x=Math.max(0,-Math.cos(t+i*Math.PI))*.9*m;arms[i][0].rotation.x=-s*.45*m;arms[i][1].rotation.x=-.25-.2*m})}
const hero=person(0x3f5a32);hero.visible=false;
let foot=false,hx=0,hz=0,ha=0,clock=0;
const peds=[];for(let k=0;k<60;k++)peds.push({g:person([0xb83b4a,0x2f5f8a,0x333333,0xd9d9d9,0x6b4a8a][k%5]),p:null,i:0,t:0,side:k%2?1:-1});
const wide=new Map();for(const [w,n,p] of roads)wide.set(p,w);
function walkPeds(d){for(const n of peds){const fx=foot?hx:x,fz=foot?hz:z;
 const at=(p,i,u)=>{const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],l=Math.hypot(dx,dz)||1,o=(wide.get(p)/2+1.8)*n.side;return[p[i]+dx*u-dz/l*o,p[i+1]+dz*u+dx/l*o,Math.atan2(dx,dz),l]};
 if(!n.p||Math.hypot(n.g.position.x-fx,n.g.position.z-fz)>130){n.p=null;for(let k=0;k<60;k++){const p=major[Math.random()*major.length|0],i=(Math.random()*(p.length/2-1)|0)*2,u=Math.random(),q=at(p,i,u);if(Math.hypot(q[0]-fx,q[1]-fz)<110&&near(q[0],q[1])[0]>.6){n.p=p;n.i=i;n.t=u;n.dir=1;n.g.position.set(q[0],0,q[1]);break}}if(!n.p){n.g.position.set(1e6,0,0);continue}}
 let u=n.t+n.dir*1.3*d/at(n.p,n.i,0)[3],i=n.i;
 if(u>1){if(i+4<n.p.length){i+=2;u=0}else{n.dir=-1;u=1}}else if(u<0){if(i>0){i-=2;u=1}else{n.dir=1;u=0}}
 const q=at(n.p,i,u);if(near(q[0],q[1])[0]<.5){n.dir*=-1;continue}
 n.i=i;n.t=u;n.g.position.set(q[0],0,q[1]);n.g.rotation.y=q[2]+(n.dir<0?Math.PI:0);swing(n.g,clock*7+n.side)}}
const npc=[];
for(let k=0;k<40;k++){const c=car([0xffffff,0xd32f2f,0x1565c0,0x222222][k%4]),p=major[k*13%major.length];npc.push({c,p,i:0,t:0,s:10+Math.random()*7})}
const ring=new THREE.Mesh(new THREE.CylinderGeometry(9,9,30,24,1,true),new THREE.MeshBasicMaterial({color:0x00ff88,transparent:true,opacity:.35,side:THREE.DoubleSide}));S.add(ring);
const arrow=new THREE.Mesh(new THREE.ConeGeometry(.7,2.4,12),new THREE.MeshBasicMaterial({color:0x00ff88}));arrow.geometry.rotateX(Math.PI/2);S.add(arrow);
{const e=document.createElement('canvas');e.width=512;e.height=256;const g=e.getContext('2d'),q=g.createLinearGradient(0,0,0,256);q.addColorStop(0,'#4a7fc0');q.addColorStop(.48,'#e8f1f8');q.addColorStop(.52,'#8a857a');q.addColorStop(1,'#3d3b36');g.fillStyle=q;g.fillRect(0,0,512,256);g.fillStyle='#fff';g.fillRect(90,50,40,22);
 const et=new THREE.CanvasTexture(e);et.mapping=THREE.EquirectangularReflectionMapping;et.encoding=THREE.sRGBEncoding;const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromEquirectangular(et).texture;pm.dispose()}
const gt=new THREE.TextureLoader().load(GAME_DATA.tex5);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(2500,2500);gt.anisotropy=16;ground.material.map=gt;ground.material.color.set(0xc4c8b8);
{const x2=noise.getContext('2d');for(let k=0;k<14;k++){x2.fillStyle='rgba(60,60,60,'+Math.random()*.12+')';x2.fillRect(Math.random()*220,Math.random()*220,20+Math.random()*50,15+Math.random()*40)}
 x2.strokeStyle='rgba(30,30,30,.5)';for(let k=0;k<9;k++){let a1=Math.random()*256,b1=Math.random()*256;x2.beginPath();x2.moveTo(a1,b1);for(let m=0;m<6;m++)x2.lineTo(a1+=Math.random()*24-12,b1+=Math.random()*18);x2.stroke()}grain.needsUpdate=true}
{const g=cl.getContext('2d'),v=(a1,b1)=>{const s=Math.sin(a1*127.1+b1*311.7)*43758.5;return s-Math.floor(s)},sm=(a1,b1)=>{const i=Math.floor(a1),j=Math.floor(b1),f=a1-i,h=b1-j,u=f*f*(3-2*f),w=h*h*(3-2*h);return(v(i,j)*(1-u)+v(i+1,j)*u)*(1-w)+(v(i,j+1)*(1-u)+v(i+1,j+1)*u)*w};
 const im=g.getImageData(0,0,1024,256),q=im.data;for(let b1=0;b1<256;b1++)for(let a1=0;a1<1024;a1++){let n=0,s=.5,f=1/90;for(let o=0;o<5;o++){n+=s*sm(a1*f,b1*f*2.2);s/=2;f*=2.1}const c=Math.max(0,Math.min(1,(n-.48)*3.2)),k=(b1*1024+a1)*4,base=[58+149*b1/256,111+117*b1/256,181+61*b1/256];for(let m=0;m<3;m++)q[k+m]=base[m]+(248-base[m])*c}g.putImageData(im,0,0);dome.material.map.needsUpdate=true}
{const parts=[[new THREE.BoxGeometry(1,1,1),lam(0xbdb6a8),(w,h,d)=>[0,h+.3,0,w+.7,.6,d+.7]],[new THREE.BoxGeometry(1,1,1),lam(0x6e665c),(w,h,d)=>[0,.45,0,w+.3,.9,d+.3]],[new THREE.BoxGeometry(1,1,1),lam(0x9aa0a4),(w,h,d)=>[w*.22,h+1.1,0,w*.18,1.1,d*.3]],[new THREE.CylinderGeometry(.5,.5,1,10),lam(0x55585c),(w,h,d)=>[-w*.25,h+1.3,d*.15,1.4,1.6,1.4]]];
 for(const [g0] of chunks)for(const m of [...g0.children]){if(!Array.isArray(m.material))continue;const {width:w,height:h,depth:d}=m.geometry.parameters;for(const [geo,mat,f] of parts){const n=new THREE.InstancedMesh(geo,mat,m.count),M4=new THREE.Matrix4(),o=f(w,h,d),L4=new THREE.Matrix4().compose(new THREE.Vector3(o[0],o[1]-h/2,o[2]),new THREE.Quaternion(),new THREE.Vector3(o[3],o[4],o[5]));for(let i=0;i<m.count;i++){m.getMatrixAt(i,M4);n.setMatrixAt(i,M4.multiply(L4))}n.frustumCulled=false;n.castShadow=n.receiveShadow=true;g0.add(n)}}}
R.domElement.style.filter='contrast(1.1) saturate(.9) sepia(.14) brightness(1.04)';R.setPixelRatio(Math.min(devicePixelRatio,2));sun.shadow.radius=3;
const merge=list=>{const P=[],N=[],U=[];for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);U.push(...g.attributes.uv.array)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g};
const Bx=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z),Cy=(a,b,h,x,y,z,rz=0)=>new THREE.CylinderGeometry(a,b,h,8).rotateZ(rz).translate(x,y,z);
// daraxt: po'stloq va shoxlar
const bk=document.createElement('canvas');bk.width=64;bk.height=128;{const g=bk.getContext('2d');g.fillStyle='#8a7560';g.fillRect(0,0,64,128);for(let i=0;i<500;i++){g.fillStyle=Math.random()<.5?'rgba(40,28,18,.5)':'rgba(215,200,180,.35)';g.fillRect(Math.random()*64,Math.random()*128,2,4+Math.random()*14)}}
const trunkG=merge([Cy(.17,.32,3.4,0,.2,0),Cy(.07,.13,2,.55,2.3,0,-.6),Cy(.07,.13,2,-.55,2.2,.1,.65),Cy(.05,.1,1.8,.1,2.8,-.3,-.15)]),bark=new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(bk)});
// ko'cha chirog'i: ikki yelkali ustun, kechasi yerga yorug'lik tushadi
const arm=s=>new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,2.9,0),new THREE.Vector3(s*.2,3.9,0),new THREE.Vector3(s*1.5,3.75,0)),10,.06,6,false);
const poleG=merge([Cy(.09,.17,7,0,0,0),Cy(.26,.3,.7,0,-3.15,0),arm(1),arm(-1),Bx(.8,.16,.36,1.7,3.73,0),Bx(.8,.16,.36,-1.7,3.73,0)]);
const headsG=merge([Bx(.6,.07,.28,1.7,-.34,0),Bx(.6,.07,.28,-1.7,-.34,0)]),steel=std(0x4d565e,{metalness:.8,roughness:.4});
const gl=document.createElement('canvas');gl.width=gl.height=64;{const g=gl.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,215,150,.75)');q.addColorStop(1,'rgba(255,215,150,0)');g.fillStyle=q;g.fillRect(0,0,64,64)}
const glowT=new THREE.CanvasTexture(gl),poolM=new THREE.MeshBasicMaterial({map:glowT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),poolG=new THREE.PlaneGeometry(11,11).rotateX(-Math.PI/2),pools=[],fine=[];
// uylar: balkonlar, kirish eshigi, hovli tomi
const conc=lam(0xd6d0c2),rail=std(0x5d6a72,{metalness:.6,roughness:.45}),wood=lam(0x6a4026),tile=lam(0x9b4a30);
const cornice=lam(0xf1ede3);
const extra=new Map(types.map((ty,n)=>{const {width:w,height:h,depth:d}=ty.geo.parameters,[fl,co]=[[1,3],[4,5],[5,5],[9,6],[12,8]][n],slabs=[],rails=[],parts=[];
 if(n&&n<4)for(const s of[-1,1])for(let f=0;f<fl-1;f++)for(let k=1;k<co;k+=2){const x=-w/2+(k+.5)*w/co,y=h/2-(f+.85)*h/fl,bw=w/co*.85;slabs.push(Bx(bw,.14,.9,x,y,s*(d/2+.45)));rails.push(Bx(bw,.06,.06,x,y+.95,s*(d/2+.87)));for(let q=0;q<6;q++)rails.push(Bx(.04,.95,.04,x-bw/2+q*bw/5,y+.48,s*(d/2+.87)))}
 if(n){for(const s of[-1,1]){slabs.push(Bx(3,.18,1.5,0,-h/2+3,s*(d/2+.75)));parts.push([merge([Bx(1.7,2.4,.12,0,-h/2+1.2,s*(d/2+.06))]),wood])}}
 else parts.push([new THREE.ConeGeometry(1,2.4,4).rotateY(Math.PI/4).scale(w*.8,1,d*.8).translate(0,h/2+1.2,0),tile],[merge([Bx(1,2.2,.12,0,-h/2+1.1,d/2+.06)]),wood]);
 {const T=[],FH=h/fl;for(let i=1;i<=fl;i++)T.push(Bx(w+.5,.22,d+.5,0,-h/2+i*FH,0));
  for(const sx of[-1,1])for(const sz of[-1,1])T.push(Bx(.55,h,.55,sx*w/2,0,sz*d/2));
  for(const s of[-1,1]){T.push(Bx(w+.6,.9,.3,0,h/2+.45,s*(d/2+.1)),Bx(.3,.9,d+.6,s*(w/2+.1),h/2+.45,0));
   for(let f=0;f<fl;f++)for(let k=0;k<co;k++){const x=-w/2+(k+.5)*w/co,y=h/2-(f+1)*FH;T.push(Bx(w/co*.62,.12,.35,x,y+FH*.2,s*(d/2+.12)),Bx(w/co*.66,.2,.3,x,y+FH*.83,s*(d/2+.1)))}}
  if(n)for(const x of[-w/4,w/4])T.push(Bx(2.2,1.4,2.2,x,h/2+.7,0));
  parts.push([merge(T),cornice])}
 if(slabs.length)parts.push([merge(slabs),conc]);if(rails.length)parts.push([merge(rails),rail]);return[ty.geo,parts]}));
for(const [g0,cx,cz] of chunks)g0.userData.c=[cx,cz];
const M4=new THREE.Matrix4(),V=new THREE.Vector3(),Q=new THREE.Quaternion(),Sc=new THREE.Vector3(),tint=new THREE.Color();
for(const [g0,cx,cz] of chunks){const list=[...g0.children],lampM=list.find(m=>m.geometry===lamp.geo),poleM=list.find(m=>m.geometry===pole.geo);
 for(const m of list){const parts=extra.get(m.geometry);if(parts)for(const [geo,mat] of parts){const q=new THREE.InstancedMesh(geo,mat,m.count);q.instanceMatrix=m.instanceMatrix;q.frustumCulled=false;g0.add(q);fine.push([q,m])}
  if(m.geometry===trunk.geo){m.geometry=trunkG;m.material=bark}
  if(m.geometry===crown.geo){for(let i=0;i<m.count;i++){m.getMatrixAt(i,M4);M4.decompose(V,Q,Sc);const poplar=Math.abs(Math.floor(V.x/90)+Math.floor(V.z/90))%3===0;if(poplar){V.y=5.3;Sc.set(.55,1.75,.55)}else Sc.setScalar(.85+Math.random()*.45);m.setMatrixAt(i,M4.compose(V,Q,Sc));m.setColorAt(i,tint.setHSL(.24+Math.random()*.08,.15,.72+Math.random()*.25))}}}
 if(lampM&&poleM){const pool=new THREE.InstancedMesh(poolG,poolM,lampM.count);for(let i=0;i<lampM.count;i++){lampM.getMatrixAt(i,M4);M4.decompose(V,Q,Sc);V.y=3.5;poleM.setMatrixAt(i,M4.compose(V,Q,Sc));V.y=.2;pool.setMatrixAt(i,M4.compose(V,Q,Sc))}
  poleM.geometry=poleG;poleM.material=steel;lampM.geometry=headsG;pool.frustumCulled=false;g0.add(pool);pools.push(pool)}}
// emission: chiroqlar atrofidagi nur
const lampGlowM=new THREE.PointsMaterial({map:glowT,size:7,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),lampGlow=[];
for(const [g0] of chunks){const lm=g0.children.find(m=>m.geometry===headsG);if(!lm)continue;const a=[];for(let i=0;i<lm.count;i++){lm.getMatrixAt(i,M4);for(const x of[-1.7,1.7]){V.set(x,-.34,0).applyMatrix4(M4);a.push(V.x,V.y,V.z)}}
 const q=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(a,3)),lampGlowM);q.frustumCulled=false;g0.add(q);lampGlow.push(q)}
// volumetrik nur: yumshoq yorug'lik konuslari
const volM=(color,power)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
 uniforms:{c:{value:new THREE.Color(color)},p:{value:power}},
 vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 u;varying vec3 n,e;
void main(){u=uv;vec4 q=vec4(position,1.);vec3 m=normal;
#ifdef USE_INSTANCING
q=instanceMatrix*q;m=mat3(instanceMatrix)*m;
#endif
vec4 w=modelViewMatrix*q;e=-w.xyz;n=normalMatrix*m;gl_Position=projectionMatrix*w;
#include <logdepthbuf_vertex>
}`,
 fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform vec3 c;uniform float p;varying vec2 u;varying vec3 n,e;
void main(){
#include <logdepthbuf_fragment>
float soft=pow(abs(dot(normalize(n),normalize(e))),2.);
gl_FragColor=vec4(c,p*soft*u.y*u.y*smoothstep(2.,8.,length(e)));}`});
const lampVol=volM(0xffd79a,.3),lampCone=new THREE.ConeGeometry(2.8,6.6,20,1,true).translate(0,-3.3,0),vols=[];
for(const [g0] of chunks){const lm=g0.children.find(m=>m.geometry===headsG);if(!lm)continue;const q=new THREE.InstancedMesh(lampCone,lampVol,lm.count*2);let j=0;
 for(let i=0;i<lm.count;i++){lm.getMatrixAt(i,M4);for(const x of[-1.7,1.7]){V.set(x,-.38,0).applyMatrix4(M4);q.setMatrixAt(j++,new THREE.Matrix4().makeTranslation(V.x,V.y,V.z))}}
 q.frustumCulled=false;g0.add(q);vols.push(q)}
const carVol=volM(0xfff0cc,.28),carCone=new THREE.ConeGeometry(1.5,11,20,1,true).translate(0,-5.5,0).rotateX(-Math.PI/2),
 carBeams=[-1,1].map(x=>{const q=new THREE.Mesh(carCone,carVol);q.position.set(x*.5,.72,2.4);q.rotation.x=.05;me.add(q);return q});
// motion blur: tezlikka qarab chetlari yoyiladi
const blurM=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},k:{value:0},nt:{value:0}},
 vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D t;uniform float k,nt;varying vec2 u;
void main(){vec2 d=u-vec2(.5,.52);d*=k*smoothstep(.12,.6,length(d));vec3 a=vec3(0.);
for(int i=0;i<12;i++)a+=texture2D(t,u-d*(float(i)/11.)).rgb;vec3 c=a/12.;
 float l=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(l),c,mix(1.12,1.04,nt));
 c=mix(c,c*c*(3.-2.*c),.22);
 c*=mix(mix(vec3(.96,.99,1.05),vec3(.9,.97,1.12),nt),mix(vec3(1.06,1.01,.93),vec3(1.08,1.,.92),nt),smoothstep(.15,.75,l));
 vec2 q=u-.5;c*=1.-mix(.25,.4,nt)*smoothstep(.15,.5,dot(q,q));
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`});
const blurS=new THREE.Scene(),blurC=new THREE.OrthographicCamera(-1,1,1,-1,0,1),bufSize=new THREE.Vector2(),origin=new THREE.Vector2();
{const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),blurM);q.frustumCulled=false;blurS.add(q)}
function motionBlur(k){if(!cfg.mb)return;R.getDrawingBufferSize(bufSize);let t=blurM.uniforms.t.value;
 if(!t||t.image.width!==bufSize.x||t.image.height!==bufSize.y){if(t)t.dispose();t=new THREE.DataTexture(new Uint8Array(bufSize.x*bufSize.y*3),bufSize.x,bufSize.y,THREE.RGBFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;blurM.uniforms.t.value=t}
 R.copyFramebufferToTexture(origin,t);blurM.uniforms.k.value=k;R.render(blurS,blurC)}
// E: mashina chiroqlari
let lights=null,lit=false;addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat&&!doorE())lights=!lit});
const beam=new THREE.Mesh(new THREE.PlaneGeometry(7,16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glowT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));beam.position.set(0,.2,10);me.add(beam);
const halos=[-1,1].map(s=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false}));q.position.set(s*.5,.72,2.36);q.scale.set(.9,.6,1);me.add(q);return q});
const aoM=new THREE.MeshBasicMaterial({map:blob.map,transparent:true,depthWrite:false,opacity:.8}),flat=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),TINT=[0xffffff,0xf3e3cc,0xdfe8ee,0xf6d9c4,0xe4ecd9,0xd9d3c8];
for(const [g0] of chunks)for(const m of [...g0.children]){const house=extra.has(m.geometry),tree=m.geometry===crown.geo;if(!house&&!tree)continue;const s=m.geometry.parameters||{},ao=new THREE.InstancedMesh(flat,aoM,m.count);
 for(let i=0;i<m.count;i++){m.getMatrixAt(i,M4);M4.decompose(V,Q,Sc);if(house){m.setColorAt(i,tint.setHex(TINT[Math.abs(Math.floor(V.x*7+V.z*13))%6]).convertSRGBToLinear());Sc.set(s.width*1.7,1,s.depth*2)}else{Q.identity();Sc.set(5.5,1,5.5)}V.y=.17;ao.setMatrixAt(i,M4.compose(V,Q,Sc))}
 ao.frustumCulled=false;g0.add(ao)}
const seen=new Set();
function real(m){if(seen.has(m))return;seen.add(m);if(m.map){m.map.encoding=THREE.sRGBEncoding;if(m.map.image)m.map.needsUpdate=true}if(m.color)m.color.convertSRGBToLinear();m.needsUpdate=true}
S.traverse(o=>{if(!o.isMesh)return;
 const col=o.geometry.attributes.color;
 if(col){const k=new THREE.Color();for(let i=0;i<col.count;i++){k.setRGB(col.getX(i),col.getY(i),col.getZ(i)).convertSRGBToLinear();col.setXYZ(i,k.r,k.g,k.b)}col.needsUpdate=true;o.material=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.22,envMapIntensity:1.3,side:THREE.DoubleSide})}
 [].concat(o.material).forEach(real)});
dome.material.toneMapped=false;
new THREE.TextureLoader().load(GAME_DATA.tex0,t=>{t.mapping=THREE.EquirectangularReflectionMapping;t.encoding=THREE.sRGBEncoding;const p=new THREE.PMREMGenerator(R);S.environment=p.fromEquirectangular(t).texture;p.dispose()});
new THREE.TextureLoader().load(GAME_DATA.tex6,t=>{t.encoding=THREE.sRGBEncoding;dome.material.map=t;dome.material.needsUpdate=true;dayFog.set(0x97a6b5)});
let tod=17.2,rain=false;
const rp=new Float32Array(9000);for(let i=0;i<rp.length;i+=6){const a=Math.random()*60-30,y=Math.random()*25,b=Math.random()*60-30;rp.set([a,y,b,a,y+.7,b],i)}
const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));
const drops=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xbcd0e0,transparent:true,opacity:.5}));drops.frustumCulled=false;S.add(drops);
const dayFog=new THREE.Color(0xcfe4f2),nightFog=new THREE.Color(0x0c1424),dusk=new THREE.Color(0xe09a6a);
function fx(d){tod=(tod+d*(keys.KeyT?3:0))%24;
 const e=Math.sin((tod-6)/12*Math.PI),day=Math.max(0,Math.min(1,e*2.5+.25)),set=Math.max(0,1-Math.abs(e)*3),wet=rain?.55:1;
 sun.intensity=1.9*day*wet;sun.color.setHex(0xffe4bd).lerp(dusk,set);
 S.children.forEach(o=>{if(o.isHemisphereLight)o.intensity=.12+.43*day});
 R.toneMappingExposure=.55+.62*day*(rain?.8:1);
 S.fog.color.copy(nightFog).lerp(dayFog,day).lerp(dusk,set*.5).multiplyScalar(wet+.2*(1-day));S.fog.far=rain?420:750;
 dome.material.color.setRGB(1,1,1).multiplyScalar(.08+.92*day*wet).lerp(dusk,set*.35);
 const dark=day<.5||rain;headM.emissiveIntensity=dark?2:.15;lamp.mat.color.setHex(dark?0xfff3c4:0x8a8a80);
 const brake=keys.Space||keys.KeyS||keys.ArrowDown,turn=Math.abs(keys.ax||0)>.3?Math.sign(keys.ax):(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0);
 for(const c of cars){const u=c.userData,dx=c.position.x-u.prev.x,dz=c.position.z-u.prev.z,f=dx*Math.sin(c.rotation.y)+dz*Math.cos(c.rotation.y);u.prev.copy(c.position);
  c.visible=c===me||c.position.distanceTo(C.position)<260;
  for(const w of u.wheels){if(Math.abs(f)<5)w.spin.rotation.x+=f/(c===me?.32:.37);if(c===me&&w.front)w.hub.rotation.y=foot?0:car_.delta}}
 me.userData.body.children.forEach(o=>{if(o.name==='stop')o.material.emissiveIntensity=!foot&&brake?4:dark?1.6:.25});
 drops.visible=rain;if(rain){drops.position.set(C.position.x,0,C.position.z);for(let i=1;i<rp.length;i+=3){rp[i]-=28*d;}for(let i=1;i<rp.length;i+=6)if(rp[i]<0){rp[i]+=25;rp[i+3]+=25}rg.attributes.position.needsUpdate=true}}
addEventListener('keydown',e=>{if(e.code==='KeyG'&&!e.repeat)rain=!rain});
let start=null,sd=1e12;for(const p of major)for(let i=0;i+3<p.length;i+=2){const q=(p[i]+590)**2+(p[i+1]+670)**2;if(q<sd){sd=q;start=[p[i],p[i+1],Math.atan2(p[i+2]-p[i],p[i+3]-p[i+1])]}}
start=SCH.spawn;
let [x,z,a]=start,v=0,money=0,done=0,carry=false,left=0,on=false,full=false,msg='',keys={},street='';
function spot(){let p,q,i,n=0;do{p=major[Math.floor(Math.random()*major.length)];i=Math.floor(Math.random()*p.length/2)*2;q=Math.hypot(p[i]-x,p[i+1]-z)}while((q<250||q>1200)&&++n<3000);return[p[i],p[i+1]]}
let goal=null;
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();if(e.code==='KeyR'){[x,z,a]=start;v=0;car_.yaw=0;foot=false;hero.visible=false;inside=false;for(const id of['hud','map','street','task'])$(id).style.display=''}if(e.code==='KeyM')full=!full;if(e.code==='KeyF'&&!e.repeat&&on&&!inside){if(!foot&&Math.abs(v)<8){foot=true;hx=x+Math.cos(a)*2.2;hz=z-Math.sin(a)*2.2;ha=a;v=0;hero.position.set(hx,0,hz);hero.rotation.y=ha;hero.visible=true}else if(foot&&Math.hypot(hx-x,hz-z)<5){foot=false;hero.visible=false}}});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>keys={});
// protsedural noise: dunyo koordinatasi bo'yicha, har bir bino va yo'l bo'lagi har xil
const uFx={n:{value:1},a:{value:1}};
function noisy(m,k,sc,ao){if(!m||m.userData.noisy)return;m.userData.noisy=true;m.onBeforeCompile=sh=>{sh.uniforms.uN=uFx.n;sh.uniforms.uA=uFx.a;
 sh.vertexShader='varying vec3 vW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vec4 wp=vec4(transformed,1.);\n #ifdef USE_INSTANCING\n wp=instanceMatrix*wp;\n #endif\n vW=(modelMatrix*wp).xyz;');
 sh.fragmentShader=`uniform float uN,uA;
varying vec3 vW;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*vn(p)+.3*vn(p*2.7)+.2*vn(p*7.1);}
`+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float nz=fbm(vW*${sc.toFixed(3)});diffuseColor.rgb*=1.+uN*(nz-.5)*${k.toFixed(2)};
 diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,1.,.9),smoothstep(.45,.75,vn(vW*.035)));${ao?' diffuseColor.rgb*=mix(1.,mix(.55,1.,smoothstep(0.,4.,vW.y)),uA);':''}`)};m.customProgramCacheKey=()=>'n'+k+'_'+sc+'_'+(ao?1:0);m.needsUpdate=true}
for(const ty of types){const w=ty.mat[0],c=document.createElement('canvas'),g=c.getContext('2d');c.width=w.map.image.width;c.height=w.map.image.height;g.filter='grayscale(1)';g.drawImage(w.roughnessMap.image,0,0);g.globalAlpha=.35;g.drawImage(w.map.image,0,0);w.normalMap=normalFrom(c,3);noisy(w,.55,.45,1)}noisy(cornice,.3,1.3,1);
for(const m of[roadM[0],roadM[1],roadM[2]])noisy(m,.6,.18);
S.traverse(o=>{if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters.width>500)noisy(o.material,.8,.09)});
const cubeRT=new THREE.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cubeCam=new THREE.CubeCamera(.5,900,cubeRT);let frameN=0;
me.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))if(m.isMeshStandardMaterial){m.envMap=cubeRT.texture;m.envMapIntensity=1.2;m.needsUpdate=true}});
addEventListener('resize',()=>{IC.aspect=innerWidth/viewH();IC.updateProjectionMatrix();C.aspect=innerWidth/viewH();C.updateProjectionMatrix();R.setSize(innerWidth,viewH())});
$('go').onclick=()=>{$('start').remove();on=true};
const M=$('map').getContext('2d');
const B=document.createElement('canvas');B.width=B.height=2400;const bg=B.getContext('2d'),K=.24,mp=n=>n*K+1200;
for(const [w,n,p] of roads){bg.strokeStyle=w>=13?'#ffd98a':'#bbb';bg.lineWidth=w>=13?3:1;bg.beginPath();for(let i=0;i<p.length;i+=2)bg[i?'lineTo':'moveTo'](mp(p[i]),mp(p[i+1]));bg.stroke()}
// ---- to'siqlar: binolar (burilgan to'rtburchak), daraxt va ustunlar (doira)
const solids=new Map();
for(const c of lots.values())for(const [ty,list] of c){const q=ty.geo.parameters||{},isB=Array.isArray(ty.mat);if(!isB&&ty!==trunk&&ty!==pole)continue;
 for(const [px,pz,ry] of list){const o=isB?{px,pz,c:Math.cos(ry),s:Math.sin(ry),w:q.width/2,d:q.depth/2}:{px,pz,r:ty===trunk?.4:.2},k=Math.floor(px/40)+','+Math.floor(pz/40);solids.has(k)?solids.get(k).push(o):solids.set(k,[o])}}
for(const [lx,lz,w,d] of[[0,0,11,7],[-6.5,9.8,4.5,.1],[6.5,9.8,4.5,.1]]){const [px,pz]=SCH.W(lx,lz),o={px,pz,c:Math.cos(SCH.ry),s:Math.sin(SCH.ry),w,d},k=Math.floor(px/40)+','+Math.floor(pz/40);solids.has(k)?solids.get(k).push(o):solids.set(k,[o])}
for(const o of realWalls){const k=Math.floor(o.px/40)+','+Math.floor(o.pz/40);solids.has(k)?solids.get(k).push(o):solids.set(k,[o])}
function hit(px,pz,r){const cx=Math.floor(px/40),cz=Math.floor(pz/40);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of solids.get((cx+i)+','+(cz+j))||[]){const dx=px-o.px,dz=pz-o.pz;
 if(o.r){if(Math.hypot(dx,dz)<r+o.r)return true}else if(Math.abs(dx*o.c-dz*o.s)<o.w+r&&Math.abs(dx*o.s+dz*o.c)<o.d+r)return true}return false}
const carHit=(px,pz,an)=>[1.4,-1.4].some(f=>hit(px+Math.sin(an)*f,pz+Math.cos(an)*f,.9));
// ---- yo'l tarmog'i va eng qisqa yo'l (A*)
const nodes=[],ids=new Map();
function node(px,pz){const k=Math.round(px)+','+Math.round(pz);let n=ids.get(k);if(n===undefined){n=nodes.length;nodes.push({x:px,z:pz,e:[]});ids.set(k,n)}return n}
for(const [w,n,pt] of roads)for(let i=0;i+3<pt.length;i+=2){const A=node(pt[i],pt[i+1]),Bn=node(pt[i+2],pt[i+3]),l=Math.hypot(pt[i+2]-pt[i],pt[i+3]-pt[i+1]);nodes[A].e.push([Bn,l]);nodes[Bn].e.push([A,l])}
const nearest=(px,pz)=>{let b=0,bd=1e18;nodes.forEach((n,i)=>{const q=(n.x-px)**2+(n.z-pz)**2;if(q<bd){bd=q;b=i}});return b};
function find(from,to){const g=new Map([[from,0]]),prev=new Map(),heap=[[0,from]],h=i=>Math.hypot(nodes[i].x-nodes[to].x,nodes[i].z-nodes[to].z);
 const pop=()=>{const top=heap[0],l=heap.pop();if(heap.length){let i=0;for(;;){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=l[0])break;heap[i]=heap[c];i=c}heap[i]=l}return top};
 const push=v=>{let i=heap.push(v)-1;while(i){const u=(i-1)>>1;if(heap[u][0]<=v[0])break;heap[i]=heap[u];i=u}heap[i]=v};
 while(heap.length){const [,u]=pop();if(u===to){const r=[];for(let k=to;k!==undefined;k=prev.get(k))r.push(nodes[k]);return r.reverse()}
  for(const [v2,l] of nodes[u].e){const c=g.get(u)+l;if(!g.has(v2)||c<g.get(v2)){g.set(v2,c);prev.set(v2,u);push([c+h(v2),v2])}}}return null}
let route=[],rt=0;const lineM=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0x18c8ff,transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false}));lineM.frustumCulled=false;S.add(lineM);
function plan(){const px=foot?hx:x,pz=foot?hz:z,r=find(nearest(px,pz),nearest(goal[0],goal[1]));msg=r?'':'Bu nuqtaga yo‘l topilmadi';route=r||[];const a3=[];for(let i=0;i+1<route.length;i++)quad(a3,route[i].x,route[i].z,route[i+1].x,route[i+1].z,1.2,.22);lineM.geometry.dispose();lineM.geometry=new THREE.BufferGeometry();lineM.geometry.setAttribute('position',new THREE.Float32BufferAttribute(a3,3))}
let view={ox:0,oz:0,f:1},zoom=2400,pan=null,drag=null;const mc=$('map');mc.style.touchAction='none';
const at_=e=>{const r=mc.getBoundingClientRect(),k=mc.width/r.width;return[(e.clientX-r.left)*k,(e.clientY-r.top)*k]};
mc.onwheel=e=>{e.preventDefault();if(!full)return;const [a1,b1]=at_(e),wx=a1/view.f+view.ox,wz=b1/view.f+view.oz,n=Math.max(150,Math.min(2400,zoom*Math.exp(e.deltaY*.0012))),f=mc.width/n;pan=[wx-a1/f+n/2,wz-b1/f+n/2];zoom=n};
mc.onpointerdown=e=>{drag={p:at_(e),o:[view.ox+mc.width/view.f/2,view.oz+mc.width/view.f/2],m:false};mc.setPointerCapture(e.pointerId)};
mc.onpointermove=e=>{if(!drag||!full)return;const [a1,b1]=at_(e),dx=a1-drag.p[0],dz=b1-drag.p[1];if(Math.hypot(dx,dz)>5)drag.m=true;if(drag.m)pan=[drag.o[0]-dx/view.f,drag.o[1]-dz/view.f]};
mc.onpointerup=e=>{if(drag&&!full)full=true;else if(drag&&!drag.m){const [a1,b1]=at_(e);goal=[(a1/view.f+view.ox-1200)/K,(b1/view.f+view.oz-1200)/K];plan();full=false}drag=null};
$('mapx').onclick=()=>full=false;
addEventListener('keydown',e=>{if(e.code==='Escape')full=false});
{const pts=new Map();let pd=0;const end=e=>{pts.delete(e.pointerId);pd=0};
 mc.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size>1)drag=null});
 mc.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2&&full){const [p,q]=[...pts.values()],n=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pd&&n)zoom=Math.max(150,Math.min(2400,zoom*pd/n));pd=n;drag=null}});
 mc.addEventListener('pointerup',end);mc.addEventListener('pointercancel',end);}
addEventListener('keydown',e=>{if(e.code==='KeyX'){goal=null;route=[];lineM.geometry.dispose();lineM.geometry=new THREE.BufferGeometry();msg=''}});
// ---- nitro, ovoz, faralar, telefon tugmalari
let nitro=100,boost=false,ac,osc,vol;
const flames=[-1,1].map(s=>{const f=new THREE.Mesh(new THREE.ConeGeometry(.11,1.1,10).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x4db8ff,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));f.position.set(s*.45,.45,-2.8);f.visible=false;me.add(f);return f});
const lamp2=new THREE.SpotLight(0xfff1d0,0,70,.55,.6,1);lamp2.position.set(0,1,2.2);lamp2.target.position.set(0,0,14);me.add(lamp2,lamp2.target);
$('go').addEventListener('click',()=>{try{ac=new AudioContext();osc=ac.createOscillator();osc.type='sawtooth';const lp=ac.createBiquadFilter();lp.frequency.value=420;vol=ac.createGain();vol.gain.value=0;osc.connect(lp).connect(vol).connect(ac.destination);osc.start()}catch(e){}});
if('ontouchstart' in window){const B_='calc(22px + env(safe-area-inset-bottom))',up='calc(22px + env(safe-area-inset-bottom) + clamp(78px,23vmin,104px))';
 const pad=(l,css,down,rel,cls)=>{const b=document.createElement('button');b.textContent=l;b.className='pad'+(cls||'');b.style.cssText=css;
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down()};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>rel&&rel();b.oncontextmenu=e=>e.preventDefault();document.body.append(b)};
 const hold=(c,l,css)=>pad(l,css,()=>keys[c]=true,()=>keys[c]=false);
 const sp_=document.createElement('div'),kn=document.createElement('div');sp_.id='steer';kn.textContent='◀  ▶';sp_.append(kn);document.body.append(sp_);
 let sid=null,sx=0;const R_=58,set_=dx=>{const u=Math.max(-1,Math.min(1,dx/R_));keys.ax=-Math.sign(u)*Math.pow(Math.abs(u),1.35);kn.style.transform='translateX('+u*R_+'px)'};
 sp_.onpointerdown=e=>{e.preventDefault();sid=e.pointerId;sx=e.clientX;sp_.setPointerCapture(sid);set_(0)};
 sp_.onpointermove=e=>{if(e.pointerId===sid)set_(e.clientX-sx)};
 sp_.onpointerup=sp_.onpointercancel=sp_.onlostpointercapture=e=>{if(e.pointerId!==sid)return;sid=null;keys.ax=0;kn.style.transform='none'};
 sp_.oncontextmenu=e=>e.preventDefault();addEventListener('blur',()=>{sid=null;kn.style.transform='none'});
 hold('KeyW','▲','right:14px;bottom:'+up);hold('KeyS','▼','right:14px;bottom:'+B_);}
let steer=0,camA=null;const car_={gear:1,rpm:900,shift:0,delta:0,lat:0,shake:0};
function step(d){
 if(inside){walkIn(d);return}
 const k=c=>keys[c]?1:0,gas=(k('KeyW')|k('ArrowUp'))-(k('KeyS')|k('ArrowDown')),turn=keys.ax||(k('KeyA')|k('ArrowLeft'))-(k('KeyD')|k('ArrowRight')),sh=keys.ShiftLeft||keys.ShiftRight;
 const [q,seg]=near(foot?hx:x,foot?hz:z),off=q>2;street=seg&&!off?names[seg[5]]:'';
 clock+=d;walkPeds(d);
 boost=!foot&&!!sh&&gas>0&&nitro>0;nitro=Math.max(0,Math.min(100,nitro+(boost?-28:sh?0:7)*d));
 if(foot){const run=sh?8:3.5;ha+=turn*2.6*d;const nx=hx+Math.sin(ha)*gas*run*d,nz=hz+Math.cos(ha)*gas*run*d;if(!hit(nx,nz,.35)){hx=nx;hz=nz}hero.position.set(hx,0,hz);hero.rotation.y=ha;swing(hero,gas?clock*(run>4?14:8):0);v=0}
 else{const br=gas*v<0&&Math.abs(v)>.3,hand=keys.Space,sp=Math.abs(v),v0=v;
  const toward=(n)=>v-=Math.sign(v)*Math.min(Math.abs(v),n*d);
  car_.shift=Math.max(0,car_.shift-d);
  const G=[0,11,21,31,41,60];let g=car_.gear;
  if(v<-.3)g=1;else if(g<5&&sp>G[g]){g++;car_.shift=.28}else if(g>1&&sp<G[g-1]-2.5)g--;car_.gear=g;
  const want=900+5600*Math.min(1,Math.max((sp-(g>1?G[g-1]*.6:0))/(G[g]-(g>1?G[g-1]*.6:0)),gas>0&&sp<4?.3:0));car_.rpm+=(want-car_.rpm)*Math.min(1,d*8);
  if(br)toward(9.5);
  else if(gas>0){if(!car_.shift)v+=Math.min([4.4,4.4,3.8,3,2.6][g-1],78/Math.max(sp,1))*(boost?1.4:1)*d}
  else if(gas<0)v=Math.max(-8,v-2.8*d);
  toward(.15+.00045*v*v+(gas?0:.7+(g<3?.5:0)));
  if(hand)toward(6);if(off)toward(1.2+.05*sp);
  steer+=(turn-steer)*(1-Math.exp(-d*(keys.ax?14:turn?(turn*steer<0?10:6):11)));
  const delta=steer*.55*cfg.sens/(1+sp*sp/220);let yaw=v/2.67*Math.tan(delta);
  const lim=Math.min(1.6,(hand?16:9.5)*cfg.sens/Math.max(sp,1));yaw=Math.max(-lim,Math.min(lim,yaw))*(hand&&sp>6?1.45:1);
  yaw=car_.yaw=(car_.yaw||0)+(yaw-(car_.yaw||0))*(1-Math.exp(-d*9));if(!v)yaw=car_.yaw=0;
  car_.delta=delta;car_.lat+=((hand&&sp>8?-yaw*v*.22:0)-car_.lat)*Math.min(1,d*(hand?3:7));
  const na=a+yaw*d,was=carHit(x,z,a),steps=Math.ceil((sp+Math.abs(car_.lat))*d/.6)||1;
  if(was||!carHit(x,z,na))a=na;
  const hitAt=k=>{car_.shake=Math.min(1,Math.abs(v)/14);v*=k;car_.lat=0};
  for(let i=0;i<steps;i++){const side=car_.lat+yaw*1.3,nx=x+(Math.sin(a)*v+Math.cos(a)*side)*d/steps,nz=z+(Math.cos(a)*v-Math.sin(a)*side)*d/steps;
   if(was||!carHit(nx,nz,a)){x=nx;z=nz}else if(!carHit(nx,z,a)){x=nx;hitAt(.9)}else if(!carHit(x,nz,a)){z=nz;hitAt(.9)}else{hitAt(-.18);break}}
  const b=me.userData.body;if(b&&d){const acc=Math.max(-10,Math.min(6,(v-v0)/d)),f=Math.min(1,d*5);
   b.rotation.x+=(-acc*.0045-b.rotation.x)*f;b.rotation.z+=(Math.max(-9,Math.min(9,yaw*v))*.006-b.rotation.z)*f;
   b.position.y=Math.sin(clock*27)*.0025*Math.min(1,sp/12)}}
 const push=(px,pz,r)=>{const h=Math.hypot(px-x,pz-z);if(!foot&&h<r&&h>.01){const nx=x+(x-px)/h*(r-h),nz=z+(z-pz)/h*(r-h);if(!carHit(nx,nz,a)){x=nx;z=nz}v*=.6}};
 for(const n of peds)if(n.p)push(n.g.position.x,n.g.position.z,1.7);
 for(const n of npc){const p=n.p,i=n.i,dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],l=Math.hypot(dx,dz)||1,cp=n.c.position,fx_=dx/l,fz_=dz/l;
  const ahead=(px,pz)=>{const ux=px-cp.x,uz=pz-cp.z,f=ux*fx_+uz*fz_;return f>0&&f<9&&Math.abs(ux*fz_-uz*fx_)<2};
  n.wait=(ahead(x,z)||foot&&ahead(hx,hz)||npc.some(o=>o!==n&&ahead(o.c.position.x,o.c.position.z)))?(n.wait||0)+d:0;
  if(!n.wait||n.wait>5)n.t+=n.s*d/l;
  const u=Math.min(1,n.t),px=p[i]+dx*u-dz/l*3,pz=p[i+1]+dz*u+dx/l*3;cp.set(px,0,pz);n.c.rotation.y=Math.atan2(dx,dz);
  if(n.t>=1){n.t=0;if(i+4<p.length)n.i=i+2;else{const r=[];for(let m=p.length-2;m>=0;m-=2)r.push(p[m],p[m+1]);n.p=r;n.i=0}}
  push(px,pz,3)}
 if(goal){const px=foot?hx:x,pz=foot?hz:z;if(Math.hypot(goal[0]-px,goal[1]-pz)<14){goal=null;route=[];lineM.geometry.dispose();lineM.geometry=new THREE.BufferGeometry();msg='Manzilga yetib keldingiz';setTimeout(()=>msg='',4000)}
  else if((rt+=d)>1.5){rt=0;if(route.length&&!route.some((n,i)=>i<route.length-1&&Math.hypot((n.x+route[i+1].x)/2-px,(n.z+route[i+1].z)/2-pz)<60))plan()}}
}
const paths=[[new Path2D(),'#bbb',5],[new Path2D(),'#ffd98a',12]];for(const [w,n,p] of roads){const q=paths[w>=13?1:0][0];for(let i=0;i<p.length;i+=2)q[i?'lineTo':'moveTo'](p[i],p[i+1])}
function drawMap(){
 const sz=full?Math.min(innerWidth,viewH())-40:220,c=$('map');c.classList.toggle('big',full);$('mapx').hidden=!full;if(c.width!==sz)c.width=c.height=sz;
 if(!full){pan=null;zoom=1100}else if(!pan)pan=[mp(x),mp(z)];const span=full?zoom:320,cc=full?(pan||[1200,1200]):[mp(x),mp(z)],ox=cc[0]-span/2,oz=cc[1]-span/2,f=sz/span;view={ox,oz,f};
 M.fillStyle='#2b2d31';M.fillRect(0,0,sz,sz);M.save();M.setTransform(K*f,0,0,K*f,(1200-ox)*f,(1200-oz)*f);for(const [path,col,w] of paths){M.strokeStyle=col;M.lineWidth=Math.max(w,1/(K*f));M.stroke(path)}M.restore();
 const X=n=>(mp(n)-ox)*f,Z=n=>(mp(n)-oz)*f;
 M.strokeStyle='#18c8ff';M.lineWidth=4;M.beginPath();route.forEach((n,i)=>M[i?'lineTo':'moveTo'](X(n.x),Z(n.z)));M.stroke();
 for(const p of [goal&&[goal[0],goal[1],'#ff3b6b'],[x,z,'#3bd5ff']])if(p){M.fillStyle=p[2];M.beginPath();M.arc(Math.max(6,Math.min(sz-6,X(p[0]))),Math.max(6,Math.min(sz-6,Z(p[1]))),6,0,7);M.fill()}
}
const TOUCH=matchMedia('(pointer:coarse)').matches;let mapN=0;
if(TOUCH){R.setPixelRatio(Math.min(devicePixelRatio,1.75));R.setSize(innerWidth,viewH());R.shadowMap.enabled=false;
 R.domElement.style.filter='contrast(1.1) saturate(.9) sepia(.16) brightness(1.04)';}
addEventListener('blur',()=>{for(const c in keys)keys[c]=false});
R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();msg='Grafika to‘xtadi, sahifani yangilang'});
me.traverse(o=>{const col=o.isMesh&&o.geometry.attributes.color;if(!col)return;o.geometry=o.geometry.clone();const c=o.geometry.attributes.color;for(let i=0;i<c.count;i++)if(Math.min(c.getX(i),c.getY(i),c.getZ(i))>.45)c.setXYZ(i,.006,.008,.016)});
me.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))if(m.isMeshStandardMaterial&&!m.map&&!m.transparent&&Math.min(m.color.r,m.color.g,m.color.b)>.6&&m.metalness<.95&&!m.userData.keep){m.color.set(0x0b0e16);m.metalness=.7;m.roughness=.18}});
const mistC=document.createElement('canvas');mistC.width=mistC.height=64;{const k=mistC.getContext('2d'),q=k.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(1,'rgba(255,255,255,0)');k.fillStyle=q;k.fillRect(0,0,64,64)}
const mistT=new THREE.CanvasTexture(mistC),mist=Array.from({length:10},(_,i)=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map:mistT,color:0xe8dcd8,transparent:true,depthWrite:false}));q.userData.t=i/10;S.add(q);return q});
const duskFog=new THREE.Color(0xd9c3bd);
function winter(night,d,tx,tz){const day=1-night;
 S.fog.color.lerp(duskFog,day*.8);S.fog.far=Math.min(S.fog.far,430);sun.color.lerp(new THREE.Color(0xffc49a),day);
 dome.material.color.lerp(new THREE.Color(1.08,.93,.92),day);
 for(const m of roadM.slice(1,3)){m.roughness=.2;m.envMapIntensity=.9;m.color.set(0x3a3a3e)}
 for(const ty of types)ty.mat[0].emissiveIntensity=Math.max(night*1.6,.45);
 const off=near(tx,tz)[0]>2,k=0,dir=v<0?-1:1;
 for(const q of mist){const u=q.userData,t=u.t=(u.t+d*1.6)%1,back=(2.6+t*6)*dir,side=Math.sin(u.t*19+q.id)*1.2;
  q.position.set(tx-Math.sin(a)*back+Math.cos(a)*side,.35+t*.9,tz-Math.cos(a)*back-Math.sin(a)*side);q.scale.setScalar(1+t*2.5);q.material.color.set(off?0xb59a76:0x9a9a9e);q.material.opacity=cfg.pt&&!foot&&(keys.Space&&Math.abs(v)>6||off&&Math.abs(v)>3)?.5*(1-t):cfg.pt&&!foot&&on?.09*(1-t):0}}
// ---- to'liq ekran
function fullScreen(){const e=document.documentElement,f=e.requestFullscreen||e.webkitRequestFullscreen;if(!f)return;try{const r=f.call(e);r&&r.then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{})}catch(_){}}
$('go').addEventListener('click',fullScreen);

if(window.visualViewport)visualViewport.addEventListener('resize',()=>dispatchEvent(new Event('resize')));
// ---- daraxtlar: yashil barglar
{const c=document.createElement('canvas');c.width=c.height=512;const k=c.getContext('2d');k.lineCap='round';
 const br=(px,py,an,l,w,n)=>{const qx=px+Math.cos(an)*l,qy=py+Math.sin(an)*l;
  k.strokeStyle='#4a3b34';k.lineWidth=w;k.beginPath();k.moveTo(px,py);k.lineTo(qx,qy);k.stroke();
  k.strokeStyle=['#4f8a35','#3f7a2c','#679c42'][n%3];k.lineWidth=Math.max(7,w*1.4);k.beginPath();k.moveTo(px,py-w*.45);k.lineTo(qx,qy-w*.45);k.stroke();
  if(n)for(const d of[-.65,0,.65])br(qx,qy,an+d+(Math.random()-.5)*.5,l*.72,w*.62,n-1)};
 for(let i=0;i<9;i++)br(256,270,i/9*6.283+Math.random()*.4,82,9,3);
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;
 crown.mat.map=t;crown.mat.alphaTest=.3;crown.mat.emissive.set(0x151518);crown.mat.needsUpdate=true}
// ---- binolar va boshqa narsalar: aniqroq detal, oynalarda aks
{const an=R.capabilities.getMaxAnisotropy();S.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material)){if(m.map){m.map.anisotropy=an;if(m.map.image)m.map.needsUpdate=true}}});
 for(const ty of types){const m=ty.mat[0];m.bumpMap=m.map;m.bumpScale=.12;m.envMapIntensity=1.6;m.needsUpdate=true}}
let last=performance.now();

const cfg={cam:1,sens:1,ps:1,hd:1,snd:1,map:1,pn:1,nm:1,rg:1,ao:1,sky:1,sh:1,pr:1,pt:1,sss:1,vl:1,mb:1,cg:1};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('yd-set')||'{}'))}catch(e){}
const phone=matchMedia('(pointer:coarse)').matches;if(cfg.v!==2){cfg.v=2;cfg.sens=1;cfg.q=phone?0:1}
function quality(){Object.assign(cfg,{ps:1,pn:1,nm:1,rg:1,ao:1,sky:1,pt:1,sss:1,cg:1},cfg.q?{hd:2,sh:1,pr:1,vl:1,mb:1}:{hd:0,sh:0,pr:0,vl:0,mb:0})}
quality();

const grade=R.domElement.style.filter,stash=new Map();let shNow=null;
const refRT=new THREE.WebGLRenderTarget(512,256),refCam=new THREE.PerspectiveCamera();refRT.texture.encoding=THREE.sRGBEncoding;
const refM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:refRT.texture},res:{value:new THREE.Vector2()},k:{value:.2}},
 vertexShader:'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform sampler2D t;uniform vec2 res;uniform float k;varying vec2 p;void main(){vec2 u=gl_FragCoord.xy/res;gl_FragColor=vec4(texture2D(t,vec2(u.x,1.-u.y)).rgb,k*(1.-smoothstep(.15,.5,length(p))));}'});
const mirror=new THREE.Mesh(new THREE.PlaneGeometry(70,70).rotateX(-Math.PI/2),refM);mirror.position.y=.07;mirror.visible=false;S.add(mirror);
if(TOUCH)sun.shadow.mapSize.set(1024,1024);
function mats(fn){S.traverse(o=>{if(o.material)for(const m of [].concat(o.material))fn(m)})}
function applyFx(){uFx.n.value=cfg.pn;uFx.a.value=cfg.ao;
 mats(m=>{for(const [key,flag] of[['normalMap','nm'],['bumpMap','nm'],['roughnessMap','rg']]){const id=m.uuid+key;if(!stash.has(id)){if(!m[key])continue;stash.set(id,m[key])}
   const want=cfg[flag]?stash.get(id):null;if(m[key]!==want){m[key]=want;m.needsUpdate=true}}});
 if(shNow!==cfg.sh){shNow=cfg.sh;R.shadowMap.enabled=!!cfg.sh;sun.castShadow=!!cfg.sh;mats(m=>m.needsUpdate=true)}
 aoM.visible=!!cfg.ao;dome.visible=!!cfg.sky;$('haze').hidden=!cfg.vl;$('vig').hidden=!cfg.cg;R.domElement.style.filter=cfg.cg?grade:'none';
 crown.mat.emissive.set(cfg.sss?0x2c4a12:0x151518);for(const c of['#e0ac84','#d39a72','#efc19c'])if(matC[c])matC[c].emissive.set(cfg.sss?0x3a0f06:0)}
function fxFrame(){
 if(!cfg.vl){for(const q of vols)q.visible=false;for(const q of carBeams)q.visible=false}
 mirror.visible=false;if(!cfg.pr)return;
 R.getDrawingBufferSize(refM.uniforms.res.value);refM.uniforms.k.value=rain?.4:.08;
 refCam.copy(C);refCam.position.y=-C.position.y;const f=C.getWorldDirection(new THREE.Vector3());f.y=-f.y;refCam.up.set(0,1,0);refCam.lookAt(f.add(refCam.position));
 const hidden=[ground,drops,...S.children.filter(o=>o.isMesh&&roadM.includes(o.material))].filter(o=>o.visible);for(const o of hidden)o.visible=false;
 R.setRenderTarget(refRT);R.render(S,refCam);R.setRenderTarget(null);for(const o of hidden)o.visible=true;
 mirror.position.x=C.position.x+(me.position.x-C.position.x);mirror.position.z=me.position.z;mirror.visible=true}
function apply(){applyFx();document.documentElement.style.setProperty('--ps',cfg.ps);
 R.setPixelRatio(Math.min(devicePixelRatio,[phone?1.25:1,1.75,2.25][cfg.hd]));R.setSize(innerWidth,viewH());
 $('map').style.setProperty('display',cfg.map?'block':'none','important');
 if(typeof ac!=='undefined'&&ac)cfg.snd?ac.resume():ac.suspend();
 try{localStorage.setItem('yd-set',JSON.stringify(cfg))}catch(e){}}
{const box=$('set').firstElementChild;let was=false;
 const opt=(name,key,vals,labels)=>{const b=document.createElement('button'),txt=()=>b.innerHTML='<span>'+name+'</span><b>'+labels[Math.max(0,vals.indexOf(cfg[key]))]+'</b>';
  b.onclick=()=>{cfg[key]=vals[(vals.indexOf(cfg[key])+1)%vals.length];if(key==='q')quality();txt();apply()};txt();box.append(b)};
 const act=(label,fn,id)=>{const b=document.createElement('button');b.textContent=label;b.className='act';b.onclick=fn;if(id)b.id=id;box.append(b)};
 const close=()=>{$('set').hidden=true;on=was};
 opt('Rul sezgirligi','sens',[1,1.3,.75],['o‘rta','yuqori','past']);
 opt('Grafika','q',[0,1],['tez','chiroyli']);
 opt('Kamera','cam',[1,1.4,.8],['o‘rta','uzoq','yaqin']);
 opt('Ovoz','snd',[1,0],['yoniq','o‘chiq']);
 opt('Xarita','map',[1,0],['ko‘rinadi','yashirin']);
 act('🌧️ Yomg‘ir',()=>rain=!rain);
 act('🌗 Kun / tun',()=>tod=tod>6&&tod<18?22:13);
 act('Davom etish',close,'done');
 $('gear').onclick=e=>{e.currentTarget.blur();was=on;on=false;keys={};$('set').hidden=false};
 $('go').addEventListener('click',apply);apply();setTimeout(applyFx,2500)}
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden){keys={};ac.suspend()}else if(cfg.snd)ac.resume()});
let slowT=0,slowN=0,lowRes=false;
function autoQuality(dt){if(!on||document.hidden||dt>.5)return;slowT+=dt;slowN++;if(slowT<4)return;
 if(slowT/slowN>1/28){if(cfg.q){cfg.q=0;quality();apply()}else if(!lowRes){lowRes=true;R.setPixelRatio(1);R.setSize(innerWidth,viewH())}}slowT=0;slowN=0}
(function loop(now){
 requestAnimationFrame(loop);autoQuality((now-last)/1000||0);const d=Math.min(.05,(now-last)/1000||0);last=now;
 if(on)step(d);
 tip.hidden=!on||!atDoor();tip.textContent=inside?'Tashqariga chiqish':'Deutsch School ichiga kirish';
 if(inside){R.render(IS,IC);motionBlur(0);return}
 me.position.set(x,0,z);me.rotation.y=a;
 ring.visible=!!goal;arrow.visible=false;if(goal)ring.position.set(goal[0],5,goal[1]);ring.material.color.set(0xff3b6b);
 const tx=foot?hx:x,tz=foot?hz:z,ta=foot?ha:a,far=(foot?3.8:5.4)*cfg.cam;C.position.set(0,0,0);
 if(camA===null)camA=ta;camA+=Math.atan2(Math.sin(ta-camA),Math.cos(ta-camA))*Math.min(1,d*(foot?9:5.5));
 C.position.set(tx-Math.sin(camA)*far,foot?2.4:2.3,tz-Math.cos(camA)*far);
 C.lookAt(tx+Math.sin(camA)*4,foot?1.4:1.1,tz+Math.cos(camA)*4);if(car_.shake>.01){C.position.x+=(Math.random()-.5)*car_.shake*.25;C.position.y+=(Math.random()-.5)*car_.shake*.18;car_.shake*=Math.exp(-6*d)}C.fov+=((innerWidth<viewH()?70:58)+(boost?4:0)-C.fov)*Math.min(1,d*4);C.updateProjectionMatrix();
 dome.position.copy(C.position);sun.position.set(tx+55,55,tz+25);sun.target.position.set(tx,0,tz);
 $('hud').innerHTML='<span class="spd">'+(foot?'—':Math.round(Math.abs(v)*3.6))+'</span> '+(foot?'piyoda':'km/soat<br>'+(v<-.3?'R':car_.gear)+'-uzatma, '+Math.round(car_.rpm/100)*100+' ayl/daq')+'<div class="bar"><i style="width:'+nitro+'%"></i></div>'+(TOUCH?'':'Nitro')+(goal?'<br>Manzilgacha '+Math.round(Math.hypot(goal[0]-tx,goal[1]-tz))+' m':'');
 $('task').textContent=msg;$('task').hidden=!msg;
 $('street').textContent=street;$('street').hidden=!street;
 if(full||!TOUCH||++mapN%6===0)drawMap();
 for(const c of chunks)c[0].visible=Math.hypot(c[1]-x,c[2]-z)<900;
 for(const n of peds)n.g.visible=n.g.position.distanceTo(C.position)<85;
 fx(d);
 const e=Math.sin((tod-6)/12*Math.PI),night=1-Math.max(0,Math.min(1,e*2.5+.25));
 S.children.forEach(o=>{if(o.isHemisphereLight)o.intensity=.55-.02*night});
 R.toneMappingExposure=Math.max(R.toneMappingExposure,.95);if(night>.8){sun.intensity=.45;sun.color.setHex(0x8fa8e0)}
 for(const ty of types)ty.mat[0].emissiveIntensity=night*1.6;
 lit=lights===null?night>.3||rain:lights;lamp2.intensity=lit?3.5:0;beam.visible=lit;for(const q of halos)q.visible=lit;headM.emissiveIntensity=lit?4.5:.15;for(const q of halos)q.scale.set(1.8,1.2,1);headM.opacity=lit?1:.4;
 for(const q of pools)q.visible=night>.4;blurM.uniforms.nt.value=night;for(const q of vols)q.visible=night>.3;lampVol.uniforms.p.value=(rain?.45:.3)*night;for(const q of carBeams)q.visible=lit;carVol.uniforms.p.value=(rain?.4:.28)*Math.max(night,rain?.6:.15);for(const q of lampGlow)q.visible=night>.3;lampGlowM.opacity=Math.min(1,night*1.2);for(const [q,m] of fine)q.visible=m.visible&&Math.hypot(q.parent.userData.c[0]-tx,q.parent.userData.c[1]-tz)<480;
 for(const m of roadM){m.roughness=rain?.22:.92;m.envMapIntensity=rain?.5+.6*(1-night):.5*(1-night*.8)}
 const braking=keys.Space||keys.KeyS||keys.ArrowDown;me.children.forEach(o=>{if(o.name==='stop')o.visible=lit||!!braking&&!foot});
 for(const f of flames){f.visible=boost;f.scale.set(1,1,.7+Math.random()*.6)}
 if(vol){osc.frequency.value=car_.rpm/30+(boost?25:0);vol.gain.value=on&&!foot?.035+Math.min(.04,Math.abs(v)/800):0}
 // jonli aks: har 3-kadrda mashina atrofidagi muhit suratga olinadi
 if(!foot&&(cfg.q?frameN++%(TOUCH?45:6)===0:frameN++===0)){me.visible=false;mirror.visible=false;cubeCam.position.set(me.position.x,1.6,me.position.z);cubeCam.update(R,S);me.visible=true}
 winter(night,d,tx,tz);
 fxFrame();
 R.render(S,C);
 motionBlur(foot?0:.07*Math.max(0,Math.min(1,(Math.abs(v)-10)/32))*(boost?1.5:1));
})(last);
