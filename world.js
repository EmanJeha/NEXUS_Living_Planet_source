/* NEXUS – 3D world (three.js r128). Renders the floating island and reacts to the simulation state. */
(function(){
'use strict';
const W={};let renderer,scene,camera,clock,sun,hemi,sky,skyMat,stars,water,waterMat,fishMesh,deadMesh,grassMesh,reedMesh,shoreMesh,algaeMeshes=[],fountain,buoy,solar,filterUnit,treatGlow,eroded,stream,pipeFx,avatar,anem,birds,heron,mist,fall,cloudSea,planet,lights=[],windows=[];
const HOT={};let pickables=[],onPick=null,mode=null;const tmpV=new THREE.Vector3();
const LA=26,LB=20; // lake ellipse radii
const cam={theta:-0.35,phi:0.95,r:118,target:new THREE.Vector3(0,0,2),tTarget:new THREE.Vector3(0,0,2),tr:118};
function rnd(a,b){return a+Math.random()*(b-a)}
function inLake(x,z,m=0){return (x*x)/((LA+m)*(LA+m))+(z*z)/((LB+m)*(LB+m))<1}
function groundH(x,z){const e=(x*x)/(LA*LA)+(z*z)/(LB*LB);let h=0;if(e<1)h=-4.2*(1-e)-0.2;else if(e<1.25)h=-0.2+((e-1)/0.25)*0.6;else h=0.4+0.4*Math.sin(x*0.15)*Math.cos(z*0.13);
 const r=Math.hypot(x,z*1.08);if(r>52)h-=(r-52)*0.45;return h}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
function mat(color,o={}){return new THREE.MeshStandardMaterial(Object.assign({color,roughness:0.8,metalness:0.05},o))}
W.init=function(canvas,opts){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
 renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.95;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 scene=new THREE.Scene();scene.fog=new THREE.Fog(0xcfe8ff,170,420);
 camera=new THREE.PerspectiveCamera(45,1,0.5,1500);clock=new THREE.Clock();
 // sky
 skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color(0x3a8fe0)},bot:{value:new THREE.Color(0xdff1ff)}},
  vertexShader:'varying vec3 vp;void main(){vp=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top;uniform vec3 bot;varying vec3 vp;void main(){float h=clamp(vp.y*1.4+0.25,0.,1.);gl_FragColor=vec4(mix(bot,top,pow(h,0.8)),1.);}'});
 sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,16),skyMat);scene.add(sky);
 const sg=new THREE.BufferGeometry();const sp=[];for(let i=0;i<900;i++){const v=new THREE.Vector3().randomDirection?new THREE.Vector3().randomDirection():new THREE.Vector3(rnd(-1,1),rnd(0,1),rnd(-1,1)).normalize();if(v.y<0.05)v.y=Math.abs(v.y)+0.05;v.multiplyScalar(850);sp.push(v.x,v.y,v.z)}
 sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,transparent:true,opacity:0}));scene.add(stars);
 planet=new THREE.Group();const pm=new THREE.Mesh(new THREE.SphereGeometry(70,48,24),new THREE.MeshBasicMaterial({map:canvasTex(256,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#bfe3ff');gr.addColorStop(.5,'#8fc8f5');gr.addColorStop(1,'#c9b8ff');g.fillStyle=gr;g.fillRect(0,0,w,h);for(let i=0;i<14;i++){g.fillStyle=`rgba(255,255,255,${rnd(.08,.25)})`;g.fillRect(0,rnd(0,h),w,rnd(2,8))}}),transparent:true,opacity:.75,fog:false}));
 const ring=new THREE.Mesh(new THREE.RingGeometry(88,120,64),new THREE.MeshBasicMaterial({color:0xe9f3ff,transparent:true,opacity:.35,side:THREE.DoubleSide,fog:false}));ring.rotation.x=1.25;planet.add(pm,ring);planet.position.set(-260,230,-620);scene.add(planet);
 // lights
 hemi=new THREE.HemisphereLight(0xdff1ff,0x5b7a3a,0.75);scene.add(hemi);
 sun=new THREE.DirectionalLight(0xfff4e0,1.7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=-70;sc.right=70;sc.top=70;sc.bottom=-70;sc.near=10;sc.far=300;sun.shadow.bias=-0.0006;scene.add(sun,sun.target);
 buildIsland();buildLake();buildFarm();buildTown();buildProps();buildAvatar(opts.avatar||'girl');buildSky2();
 resize();addEventListener('resize',resize);bindInput(canvas);
};
function hash2(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vnoise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);const a=hash2(ix,iy),b=hash2(ix+1,iy),c=hash2(ix,iy+1),d=hash2(ix+1,iy+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,y){return vnoise(x,y)*0.55+vnoise(x*2.1,y*2.1)*0.28+vnoise(x*4.3,y*4.3)*0.17}
function mountainH(x,z){const mx=x+8,mz=z+44;const md=Math.hypot(mx*0.55,mz);return md<16?(16-md)*1.3*(0.8+0.35*fbm(x*0.12,z*0.12)):0}
function free(x,z,m=0){const r=Math.hypot(x,z*1.08);if(r>54-m)return false;if(inLake(x,z,6+m))return false;if(x>27-m&&x<56&&z>-19-m&&z<19+m)return false;
 if(x<-20+m&&z<-2+m&&x>-56)return false;if(Math.hypot(x+38,z-8)<9+m)return false;if(Math.hypot(x-6,z-25)<11+m)return false;if(Math.hypot(x+10,z-25)<5+m)return false;
 if(x>-23-m&&x<-6+m&&z>27-m&&z<35+m)return false;if(x>18&&z>18&&Math.abs((x-30)*0.72+(z-28)*0.7)<5+m)return false;return true}
function buildIsland(){
 const g2=new THREE.PlaneGeometry(124,124,200,200);g2.rotateX(-Math.PI/2);const p2=g2.attributes.position;const col=[];const c=new THREE.Color(),c2=new THREE.Color();
 const SAND_W=new THREE.Color(0xc6ad7f),SAND=new THREE.Color(0xeadbb2),LUSH=new THREE.Color(0x4f8f34),YEL=new THREE.Color(0x8fb14a),DARK=new THREE.Color(0x356d2b),DRY=new THREE.Color(0xb3a462),ROCK=new THREE.Color(0x8b857c),BED=new THREE.Color(0x9c8a64),DEEP=new THREE.Color(0x2d5054);
 for(let i=0;i<p2.count;i++){const x=p2.getX(i),z=p2.getZ(i);let h=groundH(x,z)+mountainH(x,z);const e=(x*x)/(LA*LA)+(z*z)/(LB*LB);const n=fbm(x*0.06,z*0.06),n2=fbm(x*0.21+9,z*0.21+3);
  if(e>1.3)h+=(n-0.5)*0.9;p2.setY(i,h);
  if(e<1.0){c.copy(BED).lerp(DEEP,Math.min(1,(1-e)*1.5));c.lerp(c2.set(0x6f8a52),n2*0.25*(e))}
  else if(e<1.07)c.copy(SAND_W).lerp(SAND,(e-1)/0.07);
  else if(e<1.16)c.copy(SAND).lerp(YEL,Math.max(0,(e-1.1)/0.06)+n2*0.2);
  else{c.copy(LUSH).lerp(YEL,Math.max(0,n-0.45)*1.6).lerp(DARK,Math.max(0,0.5-n2)*1.2);if(n2>0.72)c.lerp(DRY,(n2-0.72)*2.2)}
  const mh=mountainH(x,z);if(mh>2)c.lerp(ROCK,Math.min(1,(mh-2)/7));if(h>15.5+n*2)c.set(0xf3f6fa);
  const r=Math.hypot(x,z*1.08);if(r>53)c.lerp(c2.set(0x6b5a3e),Math.min(1,(r-53)/4));
  c.convertSRGBToLinear();col.push(c.r,c.g,c.b)}
 g2.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g2.computeVertexNormals();
 const idx=g2.index.array;const keep=[];for(let i=0;i<idx.length;i+=3){const a=idx[i],b=idx[i+1],cc=idx[i+2];if([a,b,cc].every(v=>Math.hypot(p2.getX(v),p2.getZ(v)*1.08)<59))keep.push(a,b,cc)}g2.setIndex(keep);
 const detail=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#d9d9d9';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=150+Math.random()*105|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,2+Math.random()*4)}});detail.wrapS=detail.wrapT=THREE.RepeatWrapping;detail.repeat.set(34,34);
 const top=new THREE.Mesh(g2,new THREE.MeshStandardMaterial({vertexColors:true,map:detail,roughness:0.92}));top.receiveShadow=true;scene.add(top);
 // rocky underside with strata
 const strata=canvasTex(512,256,(g,w,h)=>{const cols=['#8a6a4f','#a07a55','#7a5c44','#b08a62','#6e5240','#94735a','#c29a6c'];let y=0;while(y<h){const bh=6+Math.random()*22;g.fillStyle=cols[Math.random()*cols.length|0];g.fillRect(0,y,w,bh);y+=bh}
  for(let i=0;i<2500;i++){g.fillStyle=`rgba(${Math.random()<.5?'40,28,18':'230,210,180'},${Math.random()*0.18})`;g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*10,1+Math.random()*3)}});strata.wrapS=strata.wrapT=THREE.RepeatWrapping;strata.repeat.set(6,2);
 const ug=new THREE.ConeGeometry(59.5,62,64,14,true);const up=ug.attributes.position;for(let i=0;i<up.count;i++){const y=up.getY(i);const x=up.getX(i),z=up.getZ(i);const nn=1+0.16*Math.sin(x*0.4+y*0.3)*Math.cos(z*0.35)+0.09*Math.sin(y*1.3)+0.05*Math.sin(x*1.7+z);up.setX(i,x*nn);up.setZ(i,z*nn*0.93)}
 ug.computeVertexNormals();const under=new THREE.Mesh(ug,new THREE.MeshStandardMaterial({map:strata,roughness:1,flatShading:true}));under.rotation.x=Math.PI;under.position.y=-33.2;scene.add(under);
 // hanging roots and vines
 const rp=[];for(let i=0;i<140;i++){const a=rnd(0,6.28),r=rnd(50,58.5);let x=Math.cos(a)*r,z=Math.sin(a)*r*0.93,y=-2;const len=rnd(4,16);for(let k=0;k<6;k++){const ny=y-len/6;const nx=x*0.985+rnd(-.3,.3),nz=z*0.985+rnd(-.3,.3);rp.push(x,y,z,nx,ny,nz);x=nx;y=ny;z=nz}}
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));scene.add(new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0x3f5a2a,transparent:true,opacity:.8})));
 eroded=new THREE.Mesh(new THREE.CircleGeometry(9,40),new THREE.MeshStandardMaterial({map:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#8a6a4a';g.fillRect(0,0,w,h);for(let i=0;i<60;i++){g.strokeStyle='rgba(70,45,25,.55)';g.lineWidth=1+Math.random()*2;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let k=0;k<5;k++){x+=rnd(-20,20);y+=rnd(5,25);g.lineTo(x,y)}g.stroke()}}),transparent:true,opacity:0.95,roughness:1}));
 eroded.rotation.x=-Math.PI/2;eroded.scale.set(1.4,0.7,1);eroded.position.set(2,0.32,24.5);scene.add(eroded);
 plantLife();
 // floating mini islands
 W.minis=[];const crownG=new THREE.IcosahedronGeometry(1.6,1);for(let i=0;i<5;i++){const g=new THREE.Group();const a=i/5*Math.PI*2+0.4,d=rnd(90,130);const r=rnd(5,9);
  const tp=new THREE.Mesh(new THREE.CylinderGeometry(r,r*0.92,1.4,24),new THREE.MeshStandardMaterial({color:0x5f9e3a,map:detail,roughness:.95}));const bt=new THREE.Mesh(new THREE.ConeGeometry(r*0.92,r*1.7,16),new THREE.MeshStandardMaterial({map:strata,flatShading:true,roughness:1}));bt.rotation.x=Math.PI;bt.position.y=-r*0.85-0.7;g.add(tp,bt);
  for(let k=0;k<4;k++){const tr=new THREE.Mesh(crownG,mat(new THREE.Color().setHSL(rnd(.26,.34),.55,rnd(.28,.36))));tr.position.set(rnd(-r*.5,r*.5),2.2,rnd(-r*.5,r*.5));const tk=new THREE.Mesh(new THREE.CylinderGeometry(.2,.3,1.6,6),mat(0x6b4a2f));tk.position.set(tr.position.x,1,tr.position.z);g.add(tr,tk)}
  g.position.set(Math.cos(a)*d,rnd(-18,14),Math.sin(a)*d);g.userData.base=g.position.y;g.userData.ph=rnd(0,6);scene.add(g);W.minis.push(g)}
}
function blocked(x,z){if(x<-28&&z<-10&&x>-56&&z>-42)return true;if(Math.hypot(x+38,z-8)<6.5)return true;if(Math.hypot(x+44,z+26)<0)return true;return false}
function scatter(n,m,test){const out=[];for(let t=0;t<n*30&&out.length<n;t++){const x=rnd(-56,56),z=rnd(-54,54);if(test?test(x,z):free(x,z,m))out.push([x,z])}return out}
function plantLife(){const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3(),cc=new THREE.Color();
 const inst=(geo,material,n)=>{const im=new THREE.InstancedMesh(geo,material,n);im.castShadow=true;im.receiveShadow=true;scene.add(im);return im};
 // deciduous trees: trunk + 2 smooth crowns
 const dec=scatter(150,1.5,(x,z)=>free(x,z,1.5)&&mountainH(x,z)<3);const trunk=inst(new THREE.CylinderGeometry(0.22,0.42,3,7),mat(0x6b4a2f,{roughness:1}),dec.length);
 const cg=new THREE.IcosahedronGeometry(1.7,1);const ca=inst(cg,mat(0xffffff,{roughness:.85}),dec.length),cb=inst(cg,mat(0xffffff,{roughness:.85}),dec.length);
 dec.forEach(([x,z],i)=>{const h=groundH(x,z)+mountainH(x,z),k=rnd(0.85,1.45);m4.compose(p.set(x,h+1.5*k,z),q.identity(),s.set(k,k,k));trunk.setMatrixAt(i,m4);
  const hue=rnd(0.24,0.33),l=rnd(0.24,0.34);m4.compose(p.set(x,h+3.6*k,z),q.setFromEuler(new THREE.Euler(rnd(0,3),rnd(0,3),0)),s.set(k*1.1,k,k*1.1));ca.setMatrixAt(i,m4);ca.setColorAt(i,cc.setHSL(hue,0.6,l).convertSRGBToLinear());
  m4.compose(p.set(x+rnd(-.8,.8)*k,h+4.7*k,z+rnd(-.8,.8)*k),q,s.set(k*0.8,k*0.75,k*0.8));cb.setMatrixAt(i,m4);cb.setColorAt(i,(cc.setHSL(hue+0.01,0.55,l+0.05)).convertSRGBToLinear())});
 // conifers on the mountain and the far edge
 const con=scatter(90,0,(x,z)=>{const r=Math.hypot(x,z*1.08);return r<54&&!inLake(x,z,8)&&(mountainH(x,z)>1.5&&mountainH(x,z)<11||(z<-30&&r>40))&&free(x,z,0)||(mountainH(x,z)>1.5&&mountainH(x,z)<11&&r<54)});
 const tk2=inst(new THREE.CylinderGeometry(0.15,0.25,2,6),mat(0x5a3d26),con.length);const tiers=[0,1,2].map(i=>inst(new THREE.ConeGeometry(1.7-i*0.45,2.4,9),mat(0xffffff,{roughness:.9}),con.length));
 con.forEach(([x,z],i)=>{const h=groundH(x,z)+mountainH(x,z),k=rnd(0.8,1.4);m4.compose(p.set(x,h+1*k,z),q.identity(),s.set(k,k,k));tk2.setMatrixAt(i,m4);const l=rnd(0.18,0.26);tiers.forEach((tm,j)=>{m4.compose(p.set(x,h+(2.4+j*1.25)*k,z),q,s.set(k,k,k));tm.setMatrixAt(i,m4);tm.setColorAt(i,(cc.setHSL(0.36,0.45,l+j*0.02)).convertSRGBToLinear())})});
 // date palms around the beach and the farm
 const palms=scatter(26,0,(x,z)=>{const e=(x*x)/(LA*LA)+(z*z)/(LB*LB);return((e>1.2&&e<1.45)||(x>24&&x<28&&Math.abs(z)>6&&Math.abs(z)<18))&&free(x,z,-5)&&!inLake(x,z,4)&&Math.hypot(x-6,z-25)>11&&!(x<-15&&z<-5)&&Math.hypot(x+10,z-25)>5&&!(x>18&&z>18)});
 const ptg=new THREE.CylinderGeometry(0.2,0.34,6.5,8,6);const pp=ptg.attributes.position;for(let i=0;i<pp.count;i++){const y=pp.getY(i);pp.setX(i,pp.getX(i)+Math.pow((y+3.25)/6.5,2)*0.8);const ring=Math.sin(y*6)*0.03;pp.setX(i,pp.getX(i)*(1+ring));pp.setZ(i,pp.getZ(i)*(1+ring))}ptg.computeVertexNormals();ptg.translate(0,3.25,0);
 const ptr=inst(ptg,mat(0x8a6a48,{roughness:1}),palms.length);
 const frondTex=canvasTex(64,256,(g,w,h)=>{g.strokeStyle='#5d7f2e';g.lineWidth=3;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke();for(let y=8;y<h;y+=7){const L=(1-y/h)*0.5+0.5;g.strokeStyle=`hsl(${85+Math.random()*15},55%,${30+Math.random()*12}%)`;g.lineWidth=3;g.beginPath();g.moveTo(w/2,y);g.lineTo(w/2-w*0.48*L,y+14);g.moveTo(w/2,y);g.lineTo(w/2+w*0.48*L,y+14);g.stroke()}});
 const fg=new THREE.PlaneGeometry(1.4,4.4,1,6);const fp=fg.attributes.position;for(let i=0;i<fp.count;i++){const y=fp.getY(i)+2.2;fp.setZ(i,-Math.pow(y/4.4,2)*1.6);}fg.translate(0,2.2,0);fg.rotateX(-Math.PI/2.3);fg.computeVertexNormals();
 const fr=inst(fg,new THREE.MeshStandardMaterial({map:frondTex,alphaTest:0.4,side:THREE.DoubleSide,roughness:.8}),palms.length*9);let fi=0;
 palms.forEach(([x,z],i)=>{const h=groundH(x,z),k=rnd(0.85,1.15),ry=rnd(0,6.28);m4.compose(p.set(x,h,z),q.setFromEuler(new THREE.Euler(0,ry,0)),s.set(k,k,k));ptr.setMatrixAt(i,m4);const topx=x+Math.cos(-ry)*0.8*k,topz=z+Math.sin(-ry)*0.8*k;
  for(let f=0;f<9;f++){m4.compose(p.set(topx,h+6.4*k,topz),q.setFromEuler(new THREE.Euler(rnd(-0.15,0.15),f/9*Math.PI*2+rnd(-.2,.2),0,'YXZ')),s.set(k,k,k));fr.setMatrixAt(fi++,m4)}});
 // bushes
 const bush=scatter(170,0.5);const bm=inst(new THREE.IcosahedronGeometry(0.85,1),mat(0xffffff,{roughness:.9}),bush.length);bush.forEach(([x,z],i)=>{const h=groundH(x,z)+mountainH(x,z),k=rnd(0.6,1.3);m4.compose(p.set(x,h+0.4*k,z),q.setFromEuler(new THREE.Euler(0,rnd(0,6),0)),s.set(k*1.3,k*0.8,k*1.2));bm.setMatrixAt(i,m4);bm.setColorAt(i,(cc.setHSL(rnd(0.22,0.32),0.5,rnd(0.22,0.32))).convertSRGBToLinear())});
 // grass tufts (crossed alpha planes)
 const gt=canvasTex(128,128,(g,w,h)=>{for(let i=0;i<46;i++){const x=rnd(10,118),bh=rnd(50,120);g.strokeStyle=`hsl(${rnd(75,100)},${rnd(40,60)}%,${rnd(40,58)}%)`;g.lineWidth=rnd(2,4);g.beginPath();g.moveTo(x,h);g.quadraticCurveTo(x+rnd(-8,8),h-bh*0.5,x+rnd(-18,18),h-bh);g.stroke()}});
 const pos=[],uv=[];for(let k=0;k<3;k++){const a=k*Math.PI/3,cx=Math.cos(a)*0.8,cz=Math.sin(a)*0.8;const v=[[-cx,0,-cz],[cx,0,cz],[cx,1.2,cz],[-cx,1.2,-cz]];[[0,1,2],[0,2,3]].forEach(t=>t.forEach(j=>{pos.push(...v[j]);uv.push(j===0||j===3?0:1,j<2?0:1)}))}
 const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));tg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));tg.computeVertexNormals();
 const tufts=scatter(1700,-3,(x,z)=>{const r=Math.hypot(x,z*1.08);const e=(x*x)/(LA*LA)+(z*z)/(LB*LB);return r<55&&e>1.14&&Math.hypot(x+38,z-8)>8&&mountainH(x,z)<6&&!(x>27&&x<56&&z>-19&&z<19)&&!(x<-20&&z<-2)&&Math.hypot(x-6,z-25)>10});
 const tm=new THREE.InstancedMesh(tg,new THREE.MeshStandardMaterial({map:gt,alphaTest:0.45,side:THREE.DoubleSide,roughness:1}),tufts.length);tm.receiveShadow=true;scene.add(tm);
 tufts.forEach(([x,z],i)=>{const h=groundH(x,z)+mountainH(x,z),k=rnd(0.6,1.25);m4.compose(p.set(x,h-0.05,z),q.setFromEuler(new THREE.Euler(0,rnd(0,6),0)),s.set(k,k*rnd(0.8,1.3),k));tm.setMatrixAt(i,m4);tm.setColorAt(i,(cc.setHSL(rnd(0.2,0.3),0.4,rnd(0.75,1))).convertSRGBToLinear())});
 // wild flowers
 const fl=scatter(420,-2,(x,z)=>free(x,z,-2)&&(x*x)/(LA*LA)+(z*z)/(LB*LB)>1.2);const fm=new THREE.InstancedMesh(new THREE.SphereGeometry(0.16,6,4),new THREE.MeshStandardMaterial({color:0xffffff,emissive:0x111111}),fl.length);scene.add(fm);
 const fc=[0xfacc15,0xf472b6,0xffffff,0xa78bfa,0xfb923c,0x60a5fa];fl.forEach(([x,z],i)=>{const h=groundH(x,z);m4.compose(p.set(x,h+0.5,z),q.identity(),s.set(1,1,1));fm.setMatrixAt(i,m4);fm.setColorAt(i,(cc.set(fc[i%fc.length])).convertSRGBToLinear())});
 // rocks along the shore and the mountain foot
 const rk=scatter(110,0,(x,z)=>{const e=(x*x)/(LA*LA)+(z*z)/(LB*LB);const mh=mountainH(x,z);return(e>1.06&&e<1.22&&!(x>18&&z>-8&&z<10)&&Math.hypot(x-6,z-25)>11&&!(x<-15&&z<-5&&z>-16))||(mh>0.5&&mh<5)});
 const rm=inst(new THREE.DodecahedronGeometry(1,0),mat(0xffffff,{roughness:1,flatShading:true}),rk.length);rk.forEach(([x,z],i)=>{const h=groundH(x,z)+mountainH(x,z),k=rnd(0.4,1.4);m4.compose(p.set(x,h+0.2*k,z),q.setFromEuler(new THREE.Euler(rnd(0,3),rnd(0,3),rnd(0,3))),s.set(k*1.3,k*0.7,k));rm.setMatrixAt(i,m4);const g=rnd(0.45,0.62);rm.setColorAt(i,(cc.setRGB(g,g*0.97,g*0.92)).convertSRGBToLinear())});
}
function buildLake(){
 const geo=new THREE.CircleGeometry(1,96);geo.rotateX(-Math.PI/2);geo.scale(LA+1.2,1,LB+1.2);
 waterMat=new THREE.ShaderMaterial({transparent:true,uniforms:{time:{value:0},col:{value:new THREE.Color(0x2aa7d6)},deep:{value:new THREE.Color(0x0b5c8a)},opa:{value:0.78},sunDir:{value:new THREE.Vector3(0.5,0.8,0.3)},night:{value:0},scum:{value:0}},
  vertexShader:`uniform float time;varying vec3 wp;varying vec2 uv2;void main(){vec3 p=position;p.y+=sin(p.x*0.5+time*1.3)*0.06+cos(p.z*0.6+time)*0.05;vec4 w=modelMatrix*vec4(p,1.);wp=w.xyz;uv2=p.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float time;uniform vec3 col;uniform vec3 deep;uniform float opa;uniform vec3 sunDir;uniform float night;uniform float scum;varying vec3 wp;varying vec2 uv2;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return n(p)*.5+n(p*2.03)*.3+n(p*4.1)*.2;}
  void main(){vec3 V=normalize(cameraPosition-wp);float e=length(uv2/vec2(${(LA+1.2).toFixed(1)},${(LB+1.2).toFixed(1)}));
   vec2 q=uv2*0.32;float w1=fb(q+vec2(time*0.06,time*0.04)),w2=fb(q*2.7-vec2(time*0.09,-time*0.05));
   vec3 N=normalize(vec3((w1-0.5)*0.55+(w2-0.5)*0.35,1.,(fb(q+7.3+time*0.05)-0.5)*0.55+(fb(q*2.6+3.1-time*0.07)-0.5)*0.35));
   float fres=0.04+0.96*pow(1.-max(dot(N,V),0.),5.);
   float depth=smoothstep(1.0,0.25,e);vec3 c=mix(col*1.08,deep,depth*0.85);
   float caus=pow(abs(sin((uv2.x+w1*4.)*1.7+time)*sin((uv2.y+w2*4.)*1.9-time*0.8)),6.)*(1.-depth)*0.25*(1.-night);c+=caus*vec3(0.8,1.,0.9)*(1.-scum);
   float s=fb(uv2*0.16+time*0.008)*fb(uv2*0.45);c=mix(c,vec3(0.33,0.52,0.1),smoothstep(0.32,0.85,s+scum*0.55)*scum);
   vec3 skyc=mix(mix(vec3(0.62,0.8,0.98),vec3(0.86,0.94,1.),fres),vec3(0.04,0.07,0.16),night);c=mix(c,skyc,fres*0.75);
   vec3 R=reflect(-normalize(sunDir),N);float sp=pow(max(dot(R,V),0.),220.)*4.+pow(max(dot(R,V),0.),24.)*0.25;c+=sp*(1.-night)*vec3(1.,0.95,0.85);
   float foamN=fb(uv2*1.6+vec2(time*0.3,0.));float foam=smoothstep(0.9,1.0,e+foamN*0.06)*(0.55+0.45*sin(time*1.5+e*40.));c=mix(c,vec3(0.97,0.99,1.),foam*0.8*(1.-night*0.6));
   gl_FragColor=vec4(c,clamp(mix(opa,1.,fres*0.6)+foam*0.5,0.,1.));}`});
 water=new THREE.Mesh(geo,waterMat);water.position.y=-0.15;scene.add(water);
 // fish (instanced, under the surface)
 const fg=new THREE.ConeGeometry(0.28,1.1,6);fg.rotateZ(-Math.PI/2);fishMesh=new THREE.InstancedMesh(fg,mat(0xd9e6ee,{metalness:0.5,roughness:0.35}),70);fishMesh.userData.fish=[];
 for(let i=0;i<70;i++)fishMesh.userData.fish.push({a:rnd(0,6.28),r:rnd(0.25,0.85),sp:rnd(0.12,0.3)*(Math.random()<.5?-1:1),y:rnd(-2.6,-0.9),ph:rnd(0,6)});scene.add(fishMesh);
 deadMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(0.3,6,4).scale(1.8,0.4,0.7),mat(0xf3f1ea),40);deadMesh.count=0;scene.add(deadMesh);
 // submerged plants
 const bg=new THREE.ConeGeometry(0.18,2.2,4);grassMesh=new THREE.InstancedMesh(bg,mat(0x2f9a4a,{emissive:0x0a3a12}),400);const m4=new THREE.Matrix4();grassMesh.userData.pos=[];
 for(let i=0;i<400;i++){let x,z;do{x=rnd(-LA,LA);z=rnd(-LB,LB)}while(!inLake(x,z,-2)||inLake(x,z,-9));const y=groundH(x,z);grassMesh.userData.pos.push([x,y,z,rnd(0.6,1.4)])}scene.add(grassMesh);
 // algae scum patches
 const at=canvasTex(256,256,(g,w,h)=>{for(let i=0;i<70;i++){const x=rnd(30,226),y=rnd(30,226),r=rnd(10,42);const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(120,170,40,.85)');gr.addColorStop(1,'rgba(120,170,40,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}});
 [[20,0,12],[10,-8,9],[-6,6,10],[4,12,8],[-14,-6,8],[16,9,7]].forEach(([x,z,r],i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2),new THREE.MeshStandardMaterial({map:at,transparent:true,opacity:0,depthWrite:false,roughness:1}));m.rotation.x=-Math.PI/2;m.rotation.z=i;m.position.set(x,0.02,z);m.userData.w=i===0?1.4:1;scene.add(m);algaeMeshes.push(m)});
}
function buildFarm(){
 const g=new THREE.Group();W.fieldMats=[];W.pivots=[];
 const ringTex=canvasTex(512,512,(c,w2,h)=>{c.fillStyle='#5f9a35';c.fillRect(0,0,w2,h);for(let r=250;r>4;r-=7){c.strokeStyle=r%14<7?'rgba(40,80,20,.45)':'rgba(170,210,90,.35)';c.lineWidth=3;c.beginPath();c.arc(256,256,r,0,7);c.stroke()}for(let i=0;i<3000;i++){c.fillStyle=`rgba(${Math.random()<.5?'30,60,15':'190,220,120'},.15)`;c.fillRect(Math.random()*w2,Math.random()*h,2,2)}});
 [[40,-7,8.2],[40,8.5,6.4]].forEach(([x,z,r])=>{const m=new THREE.MeshStandardMaterial({map:ringTex,roughness:.95});W.fieldMats.push(m);const f=new THREE.Mesh(new THREE.CircleGeometry(r,48),m);f.rotation.x=-Math.PI/2;f.position.set(x,0.48,z);f.receiveShadow=true;g.add(f);
  const pv=new THREE.Group();pv.position.set(x,0.5,z);const arm=new THREE.Mesh(new THREE.BoxGeometry(r,0.12,0.12),mat(0xe2e8f0,{metalness:.6,roughness:.3}));arm.position.set(r/2,1.7,0);pv.add(arm);
  for(let k=1;k<=Math.floor(r/2.2);k++){const tw=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.08,1.7,5),mat(0xcbd5e1,{metalness:.5}));tw.position.set(k*2.2,0.85,0);const wh=new THREE.Mesh(new THREE.TorusGeometry(0.28,0.08,6,12),mat(0x334155));wh.position.set(k*2.2,0.3,0);pv.add(tw,wh)}
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.4,2,8),mat(0x94a3b8,{metalness:.5}));hub.position.y=1;pv.add(hub);pv.rotation.y=rnd(0,6);g.add(pv);W.pivots.push(pv)});
 const rowTex=canvasTex(256,256,(c,w2,h)=>{c.fillStyle='#b9a35a';c.fillRect(0,0,w2,h);for(let y=0;y<h;y+=10){c.fillStyle='#6f9a3a';c.fillRect(0,y,w2,5)}});const rm=new THREE.MeshStandardMaterial({map:rowTex,roughness:1});W.fieldMats.push(rm);
 const rf=new THREE.Mesh(new THREE.PlaneGeometry(6,16),rm);rf.rotation.x=-Math.PI/2;rf.position.set(51,0.47,-6);rf.receiveShadow=true;g.add(rf);
 const soilBase=new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshStandardMaterial({color:0x9b8458,roughness:1}));soilBase.rotation.x=-Math.PI/2;soilBase.scale.set(14.5,18.5,1);soilBase.position.set(42,0.44,1);g.add(soilBase);
 // farmhouse + silo
 const house=new THREE.Mesh(new THREE.BoxGeometry(5,3.4,4),mat(0xf2efe8));house.position.set(48,2,14);const roof=new THREE.Mesh(new THREE.ConeGeometry(4.2,2.4,4),mat(0xd2553f));roof.position.set(48,4.9,14);roof.rotation.y=Math.PI/4;
 const silo=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,7,16),mat(0xcfd8dc,{metalness:.5,roughness:.4}));silo.position.set(53,3.8,10);g.add(house,roof,silo);
 // runoff stream into the lake
 const sgeo=new THREE.PlaneGeometry(14,2.2,20,1);sgeo.rotateX(-Math.PI/2);stream=new THREE.Mesh(sgeo,new THREE.MeshStandardMaterial({color:0x6fb6a0,transparent:true,opacity:.85,roughness:.3,metalness:.1}));stream.position.set(30.5,0.15,1);g.add(stream);
 scene.add(g);
 // reeds (wetland buffer)
 const rg=new THREE.CylinderGeometry(0.06,0.1,2.6,4);reedMesh=new THREE.InstancedMesh(rg,mat(0x5f8a2a),300);reedMesh.userData.pos=[];
 for(let i=0;i<300;i++){const a=rnd(-1.2,1.2);const x=24+rnd(-2,6),z=a*6+rnd(-1,1);reedMesh.userData.pos.push([x,groundH(x,z),z,rnd(0.7,1.3)])}reedMesh.count=0;scene.add(reedMesh);
 // shoreline bushes
 const bgeo=new THREE.IcosahedronGeometry(0.9,0);shoreMesh=new THREE.InstancedMesh(bgeo,mat(0xffffff,{flatShading:true}),120);for(let i=0;i<120;i++)shoreMesh.setColorAt(i,new THREE.Color().setHSL(rnd(0.25,0.34),0.55,rnd(0.2,0.3)).convertSRGBToLinear());shoreMesh.userData.pos=[];
 for(let i=0;i<120;i++){const a=rnd(Math.PI*0.25,Math.PI*0.75);const x=Math.cos(a)*(LA+3.5)+rnd(-1.5,1.5),z=Math.sin(a)*(LB+3.5)+rnd(-1,2.5);shoreMesh.userData.pos.push([x,groundH(x,z),z,rnd(0.7,1.4)])}shoreMesh.count=0;scene.add(shoreMesh);
}
function buildTown(){
 const g=new THREE.Group();const glass=mat(0xbfe3ff,{metalness:.6,roughness:.15,emissive:0x112233});
 const spots=[[-44,-26,4,14],[-38,-32,3,20],[-48,-16,3.4,10],[-32,-24,2.6,12],[-42,-38,3,16],[-52,-28,2.4,9],[-35,-14,2.2,7]];
 const winTex=(lit)=>canvasTex(128,256,(c,w2,h)=>{c.fillStyle=lit?'#000':'#dfe9f2';c.fillRect(0,0,w2,h);for(let y=6;y<h;y+=16)for(let x=6;x<w2;x+=14){if(lit){if(Math.random()<.55){c.fillStyle=`rgba(255,${200+Math.random()*40|0},${120+Math.random()*60|0},1)`;c.fillRect(x,y,9,10)}}else{const gr=c.createLinearGradient(x,y,x+9,y+10);gr.addColorStop(0,'#5d8db8');gr.addColorStop(1,'#a9cdea');c.fillStyle=gr;c.fillRect(x,y,9,10)}}});
 const wt=winTex(false),wl=winTex(true);
 spots.forEach(([x,z,r,h],i)=>{const mt=new THREE.MeshStandardMaterial({map:wt.clone(),emissiveMap:wl.clone(),emissive:0xffffff,emissiveIntensity:0.15,metalness:.35,roughness:.35});[mt.map,mt.emissiveMap].forEach(t=>{t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(i%2?3:1.5,h/8)});
  const b=new THREE.Mesh(i%2?new THREE.CylinderGeometry(r,r*1.1,h,24):new THREE.BoxGeometry(r*1.8,h,r*1.8),mt);b.position.set(x,h/2+0.4,z);b.castShadow=true;b.receiveShadow=true;g.add(b);windows.push(mt);
  const roof=new THREE.Mesh(i%2?new THREE.CylinderGeometry(r*0.98,r*0.98,0.5,24):new THREE.BoxGeometry(r*1.75,0.5,r*1.75),new THREE.MeshStandardMaterial({color:0x5c9a3c,roughness:1}));roof.position.set(x,h+0.65,z);g.add(roof);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(r*0.35,r*0.35,0.5,16),mat(0x38bdf8,{emissive:0x0ea5e9,emissiveIntensity:.8}));cap.position.set(x,h+1.1,z);g.add(cap)});
 // roads and plaza
 const road=new THREE.MeshStandardMaterial({color:0x6b7280,roughness:.9});const plaza=new THREE.Mesh(new THREE.CircleGeometry(1,40),road);plaza.rotation.x=-Math.PI/2;plaza.scale.set(15,13,1);plaza.position.set(-42,0.45,-25);g.add(plaza);
 const ribbon=(pts,wd)=>{const cur=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],0.47,p[1])));const N=60,ps=[],ix=[];for(let i=0;i<=N;i++){const p=cur.getPoint(i/N),t=cur.getTangent(i/N);const nx=-t.z,nz=t.x;ps.push(p.x+nx*wd,p.y,p.z+nz*wd,p.x-nx*wd,p.y,p.z-nz*wd);if(i<N){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));gg.setIndex(ix);gg.computeVertexNormals();const m=new THREE.Mesh(gg,road);m.receiveShadow=true;g.add(m)};
 ribbon([[-36,-16],[-38,-6],[-36,2],[-32,8]],1.1);ribbon([[-30,10],[-24,20],[-14,26],[-6,28.5]],0.9);ribbon([[-6,28.5],[8,30],[20,24],[30,14],[34,6]],0.9);
 // treatment plant tanks
 [[-30,-6],[-26,-3]].forEach(([x,z])=>{const t=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,1.6,24),mat(0xcfd8dc,{metalness:.4}));t.position.set(x,1.1,z);const w=new THREE.Mesh(new THREE.CircleGeometry(2,24),mat(0x6d8f7a));w.rotation.x=-Math.PI/2;w.position.set(x,1.95,z);g.add(t,w)});
 treatGlow=new THREE.Mesh(new THREE.TorusGeometry(2.4,0.18,8,32),new THREE.MeshBasicMaterial({color:0x22d3ee}));treatGlow.rotation.x=Math.PI/2;treatGlow.position.set(-30,2.1,-6);treatGlow.visible=false;g.add(treatGlow);
 // drain pipe to the lake
 const path=new THREE.CatmullRomCurve3([new THREE.Vector3(-28,1,-5),new THREE.Vector3(-25,0.7,-8),new THREE.Vector3(-21,0.5,-11)]);
 const pipe=new THREE.Mesh(new THREE.TubeGeometry(path,20,0.55,10),mat(0x90a4ae,{metalness:.6,roughness:.35}));pipe.castShadow=true;g.add(pipe);
 filterUnit=new THREE.Group();const fb=new THREE.Mesh(new THREE.BoxGeometry(3,2.4,2.4),mat(0xffffff,{metalness:.3,roughness:.3}));const fs=new THREE.Mesh(new THREE.BoxGeometry(3.05,0.4,2.45),mat(0x22c55e,{emissive:0x16a34a,emissiveIntensity:.8}));fs.position.y=0.6;filterUnit.add(fb,fs);filterUnit.position.set(-25.5,1.5,-8.5);filterUnit.visible=false;g.add(filterUnit);
 // lab dome
 const dome=new THREE.Mesh(new THREE.SphereGeometry(6,32,16,0,Math.PI*2,0,Math.PI/2),new THREE.MeshPhysicalMaterial({color:0xdff3ff,metalness:0.1,roughness:0.05,transmission:0,transparent:true,opacity:.55,emissive:0x0b3550,emissiveIntensity:.25}));dome.position.set(-38,0.4,8);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(6.3,6.6,0.9,40),mat(0xf8fafc));base.position.set(-38,0.5,8);const inner=new THREE.Mesh(new THREE.BoxGeometry(4,2,2),mat(0x38bdf8,{emissive:0x0ea5e9,emissiveIntensity:.5}));inner.position.set(-38,1.8,8);g.add(base,inner,dome);
 // solar array (appears when built)
 solar=new THREE.Group();for(let i=0;i<8;i++){const p=new THREE.Mesh(new THREE.BoxGeometry(3.2,0.12,2),mat(0x1e3a8a,{metalness:.7,roughness:.25,emissive:0x0b1b4a}));p.position.set(-20+(i%4)*3.5,1.6,30+Math.floor(i/4)*2.8);p.rotation.x=-0.45;const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,1.4),mat(0x94a3b8));leg.position.set(p.position.x,0.9,p.position.z);solar.add(p,leg)}solar.visible=false;g.add(solar);
 scene.add(g);
}
function buildProps(){
 // weather station
 const st=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.2,6,8),mat(0xe2e8f0,{metalness:.5}));pole.position.y=3;const box=new THREE.Mesh(new THREE.BoxGeometry(1.2,1,0.8),mat(0xffffff));box.position.y=2;
 anem=new THREE.Group();for(let i=0;i<3;i++){const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,1.4),mat(0x94a3b8));arm.rotation.z=Math.PI/2;arm.rotation.y=i*2.09;arm.position.set(Math.cos(i*2.09)*0.7,0,-Math.sin(i*2.09)*0.7);const cup=new THREE.Mesh(new THREE.SphereGeometry(0.22,8,6),mat(0x0ea5e9));cup.position.set(Math.cos(i*2.09)*1.4,0,-Math.sin(i*2.09)*1.4);anem.add(arm,cup)}anem.position.y=6.1;
 const pan=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.08,1),mat(0x1e3a8a,{metalness:.6}));pan.position.set(0,4.2,0.6);pan.rotation.x=-0.6;st.add(pole,box,anem,pan);st.position.set(-10,groundH(-10,25),25);scene.add(st);
 // aerator fountain particles
 const n=260;const fgeo=new THREE.BufferGeometry();fgeo.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(n*3),3));fountain=new THREE.Points(fgeo,new THREE.PointsMaterial({color:0xe0f7ff,size:0.45,transparent:true,opacity:.9,depthWrite:false}));fountain.userData.p=[];for(let i=0;i<n;i++)fountain.userData.p.push({t:rnd(0,1),a:rnd(0,6.28),v:rnd(0.6,1)});fountain.visible=false;fountain.position.set(-2,0,2);scene.add(fountain);
 const plat=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.4,0.5,16),mat(0xffffff));plat.position.set(-2,0.05,2);plat.visible=false;fountain.userData.plat=plat;scene.add(plat);
 // monitoring buoy
 buoy=new THREE.Group();const bb=new THREE.Mesh(new THREE.CylinderGeometry(0.7,0.9,1.4,12),mat(0xfacc15));const bl=new THREE.Mesh(new THREE.SphereGeometry(0.25,8,6),new THREE.MeshBasicMaterial({color:0xff4d4d}));bl.position.y=1.1;buoy.add(bb,bl);buoy.userData.light=bl;buoy.position.set(9,0.2,-4);buoy.visible=false;scene.add(buoy);
 // pipe effluent particles
 const pg=new THREE.BufferGeometry();const pn=120;pg.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(pn*3),3));pipeFx=new THREE.Points(pg,new THREE.PointsMaterial({color:0x8d7b5d,size:0.6,transparent:true,opacity:.8,depthWrite:false}));pipeFx.userData.p=[];for(let i=0;i<pn;i++)pipeFx.userData.p.push({t:rnd(0,1),a:rnd(-0.6,0.6)});scene.add(pipeFx);
 // waterfall at the outflow edge
 const ft=canvasTex(64,256,(g,w,h)=>{for(let i=0;i<220;i++){g.fillStyle=`rgba(255,255,255,${rnd(.2,.7)})`;g.fillRect(rnd(0,w),rnd(0,h),rnd(1,3),rnd(10,40))}});ft.wrapT=THREE.RepeatWrapping;ft.wrapS=THREE.RepeatWrapping;
 fall=new THREE.Mesh(new THREE.PlaneGeometry(5,40),new THREE.MeshBasicMaterial({map:ft,transparent:true,opacity:.85,color:0xdff6ff,depthWrite:false,side:THREE.DoubleSide}));fall.position.set(40,-19,38);fall.rotation.y=-0.8;scene.add(fall);
 const ch=new THREE.Mesh(new THREE.PlaneGeometry(26,2.6),new THREE.MeshStandardMaterial({color:0x5fb4d8,roughness:.2}));ch.rotation.x=-Math.PI/2;ch.rotation.z=-0.72;ch.position.set(30,0.12,28);scene.add(ch);
 mist=new THREE.Mesh(new THREE.SphereGeometry(6,12,8),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.25,depthWrite:false}));mist.position.set(40,-38,38);scene.add(mist);
 // birds
 birds=new THREE.Group();for(let i=0;i<7;i++){const b=new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.8,0.25,0),new THREE.Vector3(0,0,0),new THREE.Vector3(0.8,0.25,0)]),new THREE.LineBasicMaterial({color:0x1e293b}));b.userData={a:rnd(0,6),r:rnd(14,30),h:rnd(14,22),s:rnd(0.15,0.3)};birds.add(new THREE.Line(b.geometry,b.material));birds.children[i].userData=b.userData}birds.visible=false;scene.add(birds);
 heron=new THREE.Group();const hb=new THREE.Mesh(new THREE.SphereGeometry(0.6,10,8).scale(1,0.8,1.6),mat(0x9aa5b1));hb.position.y=2.2;const hn=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.12,1.4,6),mat(0x9aa5b1));hn.position.set(0,3,0.6);hn.rotation.x=0.4;const hh=new THREE.Mesh(new THREE.ConeGeometry(0.14,0.9,6),mat(0xf59e0b));hh.rotation.x=Math.PI/2;hh.position.set(0,3.7,1.3);
 const l1=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,1.8),mat(0x475569));l1.position.set(0.2,0.9,0);const l2=l1.clone();l2.position.x=-0.2;heron.add(hb,hn,hh,l1,l2);heron.position.set(-17,groundH(-17,13),13.5);heron.rotation.y=2.2;heron.visible=false;scene.add(heron);
 // hotspots
 const spots={center:{p:[0,0.4,0],stand:[3,0,22.5],label:'Lake water',icon:'💧'},farm:{p:[25,0.6,1],stand:[29,0,5],label:'Farm inlet',icon:'🌾'},pipe:{p:[-21,0.8,-11],stand:[-24,0,-13],label:'Town drain',icon:'🚰'},
  shore:{p:[9,0.6,22],stand:[10,0,26],label:'Eroded shore',icon:'🏜️'},soil:{p:[38,1.2,-9],stand:[34,0,-17.5],label:'Farm soil',icon:'🟫'},plants:{p:[-12,0.3,-14],stand:[-14,0,-19],label:'Lake plants & fish',icon:'🌿'},
  station:{p:[-10,6.5,25],stand:[-7,0,27],label:'Weather station',icon:'📡'},lab:{p:[-38,7,8],stand:[-31,0,10],label:'Science lab',icon:'🔬'}};
 const hg=new THREE.SphereGeometry(3.2,10,8);for(const k in spots){const s=spots[k];const m=new THREE.Mesh(hg,new THREE.MeshBasicMaterial({visible:false}));m.position.set(...s.p);m.userData.hot=k;scene.add(m);pickables.push(m);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.6,2.1,40),new THREE.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(s.p[0],Math.max(0.1,groundH(s.p[0],s.p[2])+0.15),s.p[2]);scene.add(ring);
  HOT[k]=Object.assign({},s,{mesh:m,ring})}
}
function buildSky2(){
 const glow=canvasTex(256,256,(g,W2,H)=>{const gr=g.createRadialGradient(128,128,0,128,128,128);gr.addColorStop(0,'rgba(255,255,245,1)');gr.addColorStop(0.08,'rgba(255,250,225,1)');gr.addColorStop(0.2,'rgba(255,236,180,.45)');gr.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=gr;g.fillRect(0,0,256,256)});
 W.sunSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));W.sunSprite.scale.set(160,160,1);scene.add(W.sunSprite);
 const ct=canvasTex(512,256,(g,w2,h)=>{for(let i=0;i<70;i++){const x=rnd(70,442),y=rnd(80,170)+Math.abs(x-256)*0.12,r=rnd(28,70);const gr=g.createRadialGradient(x,y-r*0.3,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(0.6,'rgba(244,247,252,.7)');gr.addColorStop(1,'rgba(220,230,245,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  const sh=g.createLinearGradient(0,120,0,256);sh.addColorStop(0,'rgba(170,185,210,0)');sh.addColorStop(1,'rgba(150,165,195,.55)');g.globalCompositeOperation='source-atop';g.fillStyle=sh;g.fillRect(0,0,w2,h)});
 W.clouds=[];for(let i=0;i<34;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ct,transparent:true,opacity:.95,depthWrite:false,fog:true}));const below=i<18;const a=rnd(0,6.28),d=below?rnd(20,170):rnd(120,280);s.position.set(Math.cos(a)*d,below?rnd(-80,-50):rnd(45,100),Math.sin(a)*d);const sc=below?rnd(80,140):rnd(60,110);s.scale.set(sc,sc*0.45,1);s.userData.v=rnd(0.4,1.2);scene.add(s);W.clouds.push(s)}}
function buildAvatar(kind){
 if(avatar){scene.remove(avatar)}avatar=new THREE.Group();const skin=mat(kind==='boy'?0xd9a77c:0xe8b48e,{roughness:.6});const suit=mat(0x2e7d4f,{roughness:.6}),pant=mat(0x334155),white=mat(0xf1f5f9,{roughness:.5});
 const body=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.5,1.5,12),suit);body.position.y=2.1;const vest=new THREE.Mesh(new THREE.CylinderGeometry(0.58,0.53,0.9,12,1,true),white);vest.position.y=2.3;
 const head=new THREE.Mesh(new THREE.SphereGeometry(0.48,16,12),skin);head.position.y=3.3;
 const legL=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.18,1.3,8),pant);legL.position.set(0.24,0.75,0);const legR=legL.clone();legR.position.x=-0.24;
 const armL=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.13,1.2,8),suit);armL.position.set(0.72,2.2,0);const armR=armL.clone();armR.position.x=-0.72;
 const pack=new THREE.Mesh(new THREE.BoxGeometry(0.9,1.1,0.5),mat(0xcbd5e1,{metalness:.4,roughness:.3}));pack.position.set(0,2.3,-0.55);
 const core=new THREE.Mesh(new THREE.TorusGeometry(0.22,0.07,8,20),new THREE.MeshBasicMaterial({color:0x38bdf8}));core.position.set(0,2.4,-0.82);
 const scanner=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.18,0.6),mat(0xe2e8f0,{metalness:.5,emissive:0x0ea5e9,emissiveIntensity:.4}));scanner.position.set(-0.72,1.6,0.35);
 avatar.add(body,vest,head,legL,legR,armL,armR,pack,core,scanner);
 const hair=mat(0x2b1d14,{roughness:.7});
 if(kind==='boy'){const h=new THREE.Mesh(new THREE.SphereGeometry(0.5,16,10,0,Math.PI*2,0,Math.PI/2.1),hair);h.position.y=3.38;const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.52,0.52,0.18,16),mat(0x0ea5e9));cap.position.y=3.68;const brim=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.05,0.4),mat(0x0ea5e9));brim.position.set(0,3.62,0.5);avatar.add(h,cap,brim)}
 else{const h=new THREE.Mesh(new THREE.SphereGeometry(0.52,16,10,0,Math.PI*2,0,Math.PI/1.8),hair);h.position.y=3.36;const pony=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.07,0.95,8),hair);pony.position.set(0,3.05,-0.55);pony.rotation.x=0.5;const band=new THREE.Mesh(new THREE.TorusGeometry(0.5,0.05,6,24),mat(0x0ea5e9));band.position.y=3.55;band.rotation.x=Math.PI/2.3;avatar.add(h,pony,band)}
 avatar.traverse(o=>{if(o.isMesh)o.castShadow=true});avatar.userData={legL,legR,armL,armR,core,walk:0,target:null,resolve:null};avatar.scale.setScalar(1.25);
 const st=HOT.station?HOT.station.stand:[-7,0,27];avatar.position.set(st[0],groundH(st[0],st[2]),st[2]);scene.add(avatar);
}
W.setAvatar=k=>buildAvatar(k);
W.walkTo=function(id){const h=HOT[id];if(!h)return Promise.resolve();return new Promise(res=>{const st=h.stand;avatar.userData.target=new THREE.Vector3(st[0],0,st[2]);avatar.userData.resolve=res;cam.tTarget.set(h.p[0]*0.6,0,h.p[2]*0.6+2)})};
W.hot=HOT;
// --- beam effect
let beam=null;W.scanBeam=function(id){const h=HOT[id];if(!h)return;if(beam)scene.remove(beam);const a=avatar.position.clone().add(new THREE.Vector3(0,2,0)),b=new THREE.Vector3(...h.p);const d=a.distanceTo(b);
 beam=new THREE.Mesh(new THREE.ConeGeometry(1.4,d,20,1,true),new THREE.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false}));beam.position.copy(a.clone().lerp(b,0.5));beam.lookAt(b);beam.rotateX(-Math.PI/2);scene.add(beam);beam.userData.life=1.3;
 const ring=new THREE.Mesh(new THREE.RingGeometry(0.5,0.8,32),new THREE.MeshBasicMaterial({color:0x7dd3fc,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));ring.position.copy(b);ring.position.y=Math.max(0.2,b.y-0.2);ring.rotation.x=-Math.PI/2;ring.userData.grow=1;scene.add(ring);W._rings=(W._rings||[]).concat(ring)};
W.input={x:0,z:0,run:false};W.setMode=m=>{mode=m};W.onPick=f=>{onPick=f};
// --- input: orbit camera + picking
function bindInput(c){let down=null,moved=0;const pts=new Map();
 c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});down={x:e.clientX,y:e.clientY,th:cam.theta,ph:cam.phi};moved=0});
 c.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const prev=pts.get(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===2){const [a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(W._pd)cam.tr=Math.max(45,Math.min(230,cam.tr*(W._pd/d)));W._pd=d;moved=99;return}
  const dx=e.clientX-down.x,dy=e.clientY-down.y;moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));cam.theta=down.th-dx*0.005;cam.phi=Math.max(0.35,Math.min(1.35,down.ph-dy*0.004))});
 const up=e=>{pts.delete(e.pointerId);W._pd=null;if(moved<6&&down){pick(e)}down=null};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);W._pd=null});
 c.addEventListener('wheel',e=>{e.preventDefault();cam.tr=Math.max(45,Math.min(230,cam.tr*(1+Math.sign(e.deltaY)*0.08)))},{passive:false})}
const ray=new THREE.Raycaster(),mv=new THREE.Vector2();
function pick(e){const r=renderer.domElement.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mv,camera);
 const hit=ray.intersectObjects(pickables)[0];if(hit&&onPick){onPick(hit.object.userData.hot);return}
 const wh=ray.intersectObject(water)[0];if(wh&&onPick)onPick('center')}
W.zoom=f=>{cam.tr=Math.max(45,Math.min(230,cam.tr*f))};W.resetView=()=>{cam.tTarget.set(0,0,2);cam.tr=camera.aspect<0.8?195:118;cam.theta=-0.35;cam.phi=0.95};
function resize(){const c=renderer.domElement;const w=c.clientWidth||innerWidth,h=c.clientHeight||innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
W.resize=resize;
// --- per-frame update from the simulation
const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sv=new THREE.Vector3(),pv=new THREE.Vector3(),col=new THREE.Color();
W.update=function(s,simSpeed){const rawDt=Math.min(0.25,clock.getDelta());const dt=Math.min(0.05,rawDt);const t=clock.elapsedTime;
 // camera
 if(W.auto)cam.theta+=dt*0.04;cam.r+=(cam.tr-cam.r)*0.08;cam.target.lerp(cam.tTarget,0.04);camera.position.set(cam.target.x+cam.r*Math.sin(cam.phi)*Math.sin(cam.theta),cam.target.y+cam.r*Math.cos(cam.phi),cam.target.z+cam.r*Math.sin(cam.phi)*Math.cos(cam.theta));camera.lookAt(cam.target);
 // time of day
 const hour=s?s.hour+(s._frac||0):10;const ang=(hour-6)/24*Math.PI*2;const day=Math.max(0,Math.sin(ang));const night=1-Math.min(1,day*3);
 sun.position.set(Math.cos(ang)*120,Math.max(8,Math.sin(ang)*140),40);sun.intensity=0.25+1.55*Math.min(1,day*1.6);sun.color.setHSL(0.1,0.6,0.55+0.35*Math.min(1,day*2));
 hemi.intensity=0.28+0.55*Math.min(1,day*2);skyMat.uniforms.top.value.setRGB(0.05+0.18*(1-night),0.08+0.48*(1-night),0.2+0.68*(1-night));skyMat.uniforms.bot.value.setRGB(0.12+0.75*(1-night)+0.15*Math.max(0,1-Math.abs(day-0.15)*6),0.14+0.8*(1-night),0.28+0.72*(1-night));
 scene.fog.color.copy(skyMat.uniforms.bot.value);stars.material.opacity=night*0.9;windows.forEach(m=>{m.emissiveIntensity=0.15+night*1.4});if(W.sunSprite){W.sunSprite.position.copy(sun.position).normalize().multiplyScalar(700);W.sunSprite.material.opacity=Math.min(1,day*3);W.sunSprite.material.color.setHSL(0.1,0.8,0.6+0.35*Math.min(1,day*2))}if(W.pivots)W.pivots.forEach(p=>p.rotation.y+=dt*0.05);
 waterMat.uniforms.time.value=t;waterMat.uniforms.night.value=night;waterMat.uniforms.sunDir.value.copy(sun.position).normalize();
 if(s){const b=s.built;
  // water colour: clear blue -> green (algae) -> brown (sediment)
  const g=Math.min(1,Math.max(0,(s.A-12)/110)),br=Math.min(1,Math.max(0,(s.turb-8)/45));
  col.setRGB(0.16,0.66,0.84).lerp(new THREE.Color(0.38,0.6,0.18),g).lerp(new THREE.Color(0.55,0.45,0.28),br*0.7);waterMat.uniforms.col.value.lerp(col,0.05);
  waterMat.uniforms.deep.value.lerp(new THREE.Color(0.04,0.36,0.54).lerp(new THREE.Color(0.17,0.32,0.08),g).lerp(new THREE.Color(0.3,0.24,0.14),br*0.6),0.05);
  waterMat.uniforms.opa.value+=((0.62+0.33*Math.max(g,br))-waterMat.uniforms.opa.value)*0.05;waterMat.uniforms.scum.value+=((Math.min(1,Math.max(0,(s.A-40)/120)))-waterMat.uniforms.scum.value)*0.05;
  algaeMeshes.forEach(m=>{const target=Math.min(0.9,Math.max(0,(s.A-35)/110))*m.userData.w;m.material.opacity+=(target-m.material.opacity)*0.04});
  // fish
  const nF=Math.min(70,Math.round(s.F/4.5));const F=fishMesh.userData.fish;const stress=s.DO<3?1:0;
  for(let i=0;i<70;i++){const f=F[i];if(i>=nF){m4.makeScale(0,0,0);fishMesh.setMatrixAt(i,m4);continue}f.a+=f.sp*dt*(stress?0.4:1);const x=Math.cos(f.a)*LA*f.r*0.85,z=Math.sin(f.a)*LB*f.r*0.85;const y=stress?-0.25+Math.sin(t*3+f.ph)*0.05:f.y+Math.sin(t+f.ph)*0.2;
   q.setFromEuler(new THREE.Euler(0,-f.a-(f.sp>0?Math.PI/2:-Math.PI/2),Math.sin(t*8+f.ph)*0.15));m4.compose(pv.set(x,y,z),q,sv.set(1,1,1));fishMesh.setMatrixAt(i,m4)}fishMesh.instanceMatrix.needsUpdate=true;
  const nd=Math.min(40,Math.round(s.deadFish*1.5));deadMesh.count=nd;for(let i=0;i<nd;i++){const a=i*2.399+Math.sin(i*12.9898)*0.7,r=0.25+Math.abs(Math.sin(i*78.233))*0.62;m4.compose(pv.set(Math.cos(a)*LA*r*0.8,0.05,Math.sin(a)*LB*r*0.8),q.setFromEuler(new THREE.Euler(0,a,0)),sv.set(1,1,1));deadMesh.setMatrixAt(i,m4)}deadMesh.instanceMatrix.needsUpdate=true;
  // submerged plants
  const ng=Math.round(Math.min(400,s.SP*4));grassMesh.count=ng;const gp=grassMesh.userData.pos;for(let i=0;i<ng;i++){const [x,y,z,sc0]=gp[i];const sc=Math.min(sc0,Math.max(0.25,(-0.45-y)/2.2));q.setFromEuler(new THREE.Euler(Math.sin(t*0.8+i)*0.12,0,Math.cos(t*0.7+i)*0.12));m4.compose(pv.set(x,y+1.1*sc,z),q,sv.set(sc,sc,sc));grassMesh.setMatrixAt(i,m4)}grassMesh.instanceMatrix.needsUpdate=true;
  // reeds & shoreline plants grow over days
  const nr=b.wetland?300:0;reedMesh.count=nr;const rp=reedMesh.userData.pos;for(let i=0;i<nr;i++){const [x,y,z,sc]=rp[i];const gs=Math.max(0.05,s.wetlandGrow)*sc;q.setFromEuler(new THREE.Euler(Math.sin(t+i)*0.06,0,Math.cos(t*1.1+i)*0.06));m4.compose(pv.set(x,y+1.3*gs,z),q,sv.set(1,gs,1));reedMesh.setMatrixAt(i,m4)}reedMesh.instanceMatrix.needsUpdate=true;
  const ns=b.shore?120:0;shoreMesh.count=ns;const sp=shoreMesh.userData.pos;for(let i=0;i<ns;i++){const [x,y,z,sc]=sp[i];const gs=Math.max(0.05,s.shoreGrow)*sc;m4.compose(pv.set(x,y+0.6*gs,z),q.identity(),sv.set(gs,gs,gs));shoreMesh.setMatrixAt(i,m4)}shoreMesh.instanceMatrix.needsUpdate=true;
  eroded.material.opacity=0.95*(1-s.shoreGrow*0.9);if(W.fieldMats){const y=Math.max(0,Math.min(1,(s.yield-50)/50));W.fieldMats.forEach(m=>m.color.setRGB(1.05-0.15*y,0.85+0.15*y,0.55+0.45*y))}
  stream.material.color.setRGB(0.4,0.7,0.62).lerp(new THREE.Color(0.45,0.62,0.25),Math.min(1,(s.fert/100)*(1-0.8*s.wetlandGrow)*(b.precision?0.45:1)));
  // equipment visibility
  fountain.visible=fountain.userData.plat.visible=!!b.aerator;solar.visible=!!b.solar;filterUnit.visible=!!b.filter;treatGlow.visible=!!b.treatment;buoy.visible=!!b.buoy;
  if(b.buoy){buoy.position.y=0.2+Math.sin(t*1.5)*0.12;buoy.userData.light.visible=(t%1.4)<0.25}
  if(b.aerator){const pa=fountain.geometry.attributes.position;fountain.userData.p.forEach((p,i)=>{p.t+=dt*0.7*p.v;if(p.t>1)p.t=0;const rr=p.t*3.2*p.v;pa.setXYZ(i,Math.cos(p.a)*rr,Math.sin(p.t*Math.PI)*5*p.v,Math.sin(p.a)*rr)});pa.needsUpdate=true}
  // pipe effluent
  const dirty=b.filter?0.1:1;pipeFx.material.color.setRGB(0.55,0.48,0.36).lerp(new THREE.Color(0.75,0.9,1),1-dirty);pipeFx.material.opacity=0.25+0.6*dirty;const ppa=pipeFx.geometry.attributes.position;
  pipeFx.userData.p.forEach((p,i)=>{p.t+=dt*0.25;if(p.t>1)p.t=0;const d=p.t*9;ppa.setXYZ(i,-21+d*0.75+Math.sin(p.a*5)*d*0.3,0.08,-11+d*0.6+p.a*d*0.5)});ppa.needsUpdate=true;
  // wildlife
  birds.visible=(s.biodiversity||0)>=50&&night<0.6;heron.visible=s.present&&s.present.some(x=>x.id==='heron');
 }
 birds.children.forEach(b=>{const u=b.userData;u.a+=u.s*dt;b.position.set(Math.cos(u.a)*u.r,u.h+Math.sin(t+u.r)*1,Math.sin(u.a)*u.r);b.rotation.y=-u.a;b.scale.y=0.6+Math.abs(Math.sin(t*6+u.r))});
 anem.rotation.y+=dt*(s?s.wind:2)*1.5;fall.material.map.offset.y-=dt*1.4;mist.scale.setScalar(1+Math.sin(t*2)*0.08);
 W.minis.forEach(g=>{g.position.y=g.userData.base+Math.sin(t*0.4+g.userData.ph)*1.5});W.clouds.forEach(c=>{c.position.x+=c.userData.v*dt;if(c.position.x>260)c.position.x=-260});planet.rotation.y+=dt*0.01;
 for(const k in HOT){const r=HOT[k].ring;const want=mode?(0.55+0.35*Math.sin(t*4)):0;r.material.opacity+=(want-r.material.opacity)*0.15;r.material.color.set(mode==='sample'?0xfacc15:0x38bdf8);r.scale.setScalar(1+0.15*Math.sin(t*3))}
 if(beam){beam.userData.life-=dt;beam.material.opacity=Math.max(0,beam.userData.life*0.3);if(beam.userData.life<=0){scene.remove(beam);beam=null}}
 if(W._rings)W._rings=W._rings.filter(r=>{r.scale.multiplyScalar(1+dt*2.2);r.material.opacity-=dt*0.7;if(r.material.opacity<=0){scene.remove(r);return false}return true});
 // avatar walking
 const u=avatar.userData;const I=W.input;let moving=false;
 if(I&&(I.x||I.z)){if(u.target){u.target=null;if(u.resolve){const r=u.resolve;u.resolve=null;r()}}
  const fx=cam.target.x-camera.position.x,fz=cam.target.z-camera.position.z;const fl=Math.hypot(fx,fz)||1;const Fx=fx/fl,Fz=fz/fl;const Rx=-Fz,Rz=Fx;
  let dx=Fx*I.z+Rx*I.x,dz=Fz*I.z+Rz*I.x;const dl=Math.hypot(dx,dz);dx/=dl;dz/=dl;const sp=rawDt*16*(I.run?1.6:1);
  let nx=avatar.position.x+dx*sp,nz=avatar.position.z+dz*sp;
  if(inLake(nx,nz,0.8)){const a=Math.atan2(nz/(LB+1.2),nx/(LA+1.2));nx=Math.cos(a)*(LA+1.25);nz=Math.sin(a)*(LB+1.25)}
  const r=Math.hypot(nx,nz*1.08);if(r>52){nx*=52/r;nz*=52/r}
  if(mountainH(nx,nz)<5&&!blocked(nx,nz)){avatar.position.x=nx;avatar.position.z=nz}
  avatar.rotation.y=Math.atan2(dx,dz);u.walk+=rawDt*14*(I.run?1.4:1);moving=true;
  cam.tTarget.set(avatar.position.x*0.75,0,avatar.position.z*0.75+2);if(cam.tr>95&&camera.aspect>=0.8)cam.tr=95}
 else if(u.target){const p=avatar.position;tmpV.set(u.target.x-p.x,0,u.target.z-p.z);const d=tmpV.length();if(d<0.4){u.target=null;if(u.resolve){const r=u.resolve;u.resolve=null;r()}}else{tmpV.normalize();const sp=Math.min(d,rawDt*22);p.x+=tmpV.x*sp;p.z+=tmpV.z*sp;avatar.rotation.y=Math.atan2(tmpV.x,tmpV.z);u.walk+=rawDt*14;moving=true}}
 avatar.position.y=Math.max(0.35,groundH(avatar.position.x,avatar.position.z)+mountainH(avatar.position.x,avatar.position.z));const sw=moving?Math.sin(u.walk)*0.5:0;u.legL.rotation.x=sw;u.legR.rotation.x=-sw;u.armL.rotation.x=-sw;u.armR.rotation.x=sw;u.core.material.color.setHSL(0.55,0.9,0.55+0.15*Math.sin(t*4));
 // nearest interactive spot
 let best=null,bd=9;for(const k in HOT){const h=HOT[k];const d=Math.min(Math.hypot(h.stand[0]-avatar.position.x,h.stand[2]-avatar.position.z),Math.hypot(h.p[0]-avatar.position.x,h.p[2]-avatar.position.z));if(d<bd){bd=d;best=k}}W.near=best;
 renderer.render(scene,camera);
 // HTML labels
 if(W.labels){const r=renderer.domElement.getBoundingClientRect();for(const k in HOT){const el=W.labels[k];if(!el)continue;pv.set(...HOT[k].p);pv.y+=2.5;pv.project(camera);const vis=pv.z<1;el.style.transform=`translate(${(pv.x*0.5+0.5)*r.width}px,${(-pv.y*0.5+0.5)*r.height}px) translate(-50%,-100%)`;el.style.opacity=vis?1:0}}
};
W.renderer=()=>renderer;
window.World=W;
})();
