/* NEXUS – Science lab: microscope view and chemical test kit */
(function(){
'use strict';
const L={};const rnd=(a,b)=>a+Math.random()*(b-a);
const ORG={
 cyano:{name:'Cyanobacteria filaments',zoom:[100,400],info:'Chains of blue-green bacteria. Huge numbers mean the water has too many nutrients (phosphate and nitrate).'},
 diatom:{name:'Diatoms',zoom:[100,400],info:'Glassy, golden algae that live in cleaner water. A good sign.'},
 daphnia:{name:'Water flea (Daphnia)',zoom:[40,100],info:'Tiny animals that graze on algae. They need oxygen and clean water.'},
 mayfly:{name:'Mayfly larva',zoom:[40],info:'An indicator species: it only lives where oxygen is high and pollution is low.'},
 bacteria:{name:'Decomposer bacteria',zoom:[400],info:'They break down dead algae and fish – and use up oxygen while they do it.'},
 sediment:{name:'Soil particles (sediment)',zoom:[40,100],info:'Washed in from bare, eroded ground. They make the water cloudy and block light.'},
 oil:{name:'Oily droplets',zoom:[100,400],info:'Chemical pollution from a drain or pipe. Toxic to fish and small animals.'},
 rootHair:{name:'Root hairs',zoom:[40,100],info:'Plant roots that hold soil together and take up nutrients.'},
 crystal:{name:'Fertiliser granules',zoom:[40,100],info:'Undissolved fertiliser. Lots of it means the soil already has plenty of nutrients.'},
 fungus:{name:'Soil fungi (hyphae)',zoom:[100,400],info:'Threads that help recycle nutrients in healthy soil.'}};
L.ORG=ORG;
L.microscope=function(cv,sample,onId){const g=cv.getContext('2d');let zoom=100,focus=0.35,raf,items=[],hover=null,stopped=false;const v=sample.v;const W=cv.width,H=cv.height;
 function make(){items=[];const add=(type,n,o={})=>{for(let i=0;i<Math.round(n);i++)items.push(Object.assign({type,x:rnd(0,W),y:rnd(0,H),a:rnd(0,6.28),s:rnd(0.8,1.25),vx:rnd(-.3,.3),vy:rnd(-.3,.3),seg:Math.floor(rnd(4,9))},o))};
  if(sample.kind==='water'){add('cyano',Math.min(60,v.A/3));add('diatom',v.A<50&&v.P<0.12?14:2);add('daphnia',v.DO>4&&v.C<0.4?4:0);add('mayfly',v.DO>6&&v.C<0.15&&v.turb<30?1:0);add('bacteria',Math.min(160,v.D*35));add('sediment',Math.min(70,v.turb*1.2));add('oil',Math.min(40,v.C*35))}
  else{add('sediment',50);add('rootHair',sample.zone==='shore'?1:5);add('crystal',v.soil>70?28:v.soil>50?10:3);add('fungus',8);add('bacteria',60)}}
 make();
 const vis=it=>ORG[it.type].zoom.includes(zoom);
 function draw(t){if(stopped)return;g.save();g.clearRect(0,0,W,H);const bg=g.createRadialGradient(W/2,H/2,10,W/2,H/2,W/2);
  const tint=sample.kind==='water'?`rgba(${190-Math.min(80,v.turb)},${225-Math.min(40,v.turb*0.5)},${200-Math.min(90,v.A*0.5)},1)`:'rgba(214,196,160,1)';bg.addColorStop(0,'#fbfdf6');bg.addColorStop(1,tint);g.fillStyle=bg;g.fillRect(0,0,W,H);
  const blur=Math.abs(focus-0.62)*14;g.filter=blur>0.6?`blur(${blur.toFixed(1)}px)`:'none';const sc=zoom===40?0.55:zoom===100?1:2.2;
  for(const it of items){if(!vis(it))continue;it.x+=it.vx*(it.type==='daphnia'||it.type==='mayfly'?3:1);it.y+=it.vy*(it.type==='daphnia'?3:1);if(it.x<-30)it.x=W+30;if(it.x>W+30)it.x=-30;if(it.y<-30)it.y=H+30;if(it.y>H+30)it.y=-30;it.a+=0.004;
   g.save();g.translate(it.x,it.y);g.rotate(it.a);const k=sc*it.s;const hl=hover===it;g.lineWidth=hl?3:1.6;
   switch(it.type){
    case'cyano':g.strokeStyle='#2f7d32';g.fillStyle='#5fae4a';for(let i=0;i<it.seg;i++){g.beginPath();g.arc(i*7*k-it.seg*3.5*k,Math.sin(i*0.9+t/700)*3*k,3.4*k,0,7);g.fill();g.stroke()}break;
    case'diatom':g.fillStyle='rgba(212,160,40,.75)';g.strokeStyle='#8a6410';g.beginPath();g.ellipse(0,0,11*k,4*k,0,0,7);g.fill();g.stroke();for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(i*3*k,-3*k);g.lineTo(i*3*k,3*k);g.stroke()}break;
    case'daphnia':g.fillStyle='rgba(180,120,90,.55)';g.strokeStyle='#6d4430';g.beginPath();g.ellipse(0,0,16*k,11*k,0,0,7);g.fill();g.stroke();g.fillStyle='#222';g.beginPath();g.arc(-11*k,-3*k,2.4*k,0,7);g.fill();g.beginPath();g.moveTo(-12*k,-8*k);g.lineTo(-22*k,-16*k+Math.sin(t/120)*4);g.stroke();break;
    case'mayfly':g.fillStyle='rgba(120,100,60,.75)';g.strokeStyle='#4a3b1c';g.beginPath();g.ellipse(0,0,24*k,6*k,0,0,7);g.fill();g.stroke();for(let i=0;i<3;i++){g.beginPath();g.moveTo(22*k,0);g.lineTo(38*k,(i-1)*7*k);g.stroke()}for(let i=0;i<5;i++){g.beginPath();g.moveTo((-12+i*6)*k,5*k);g.lineTo((-14+i*6)*k,11*k+Math.sin(t/90+i)*2);g.stroke()}break;
    case'bacteria':g.fillStyle='#7b5ea7';g.beginPath();g.ellipse(0,0,3*k,1.4*k,0,0,7);g.fill();break;
    case'sediment':g.fillStyle='rgba(120,85,50,.8)';g.beginPath();for(let i=0;i<7;i++){const r=(5+((i*13+it.seg)%5))*k;g.lineTo(Math.cos(i)*r,Math.sin(i)*r)}g.closePath();g.fill();break;
    case'oil':g.fillStyle='rgba(60,50,30,.45)';g.strokeStyle='rgba(180,120,255,.8)';g.beginPath();g.arc(0,0,7*k,0,7);g.fill();g.stroke();break;
    case'rootHair':g.strokeStyle='#c9b27a';g.lineWidth=3*k;g.beginPath();g.moveTo(-40*k,0);g.bezierCurveTo(-10*k,-12*k,10*k,12*k,40*k,0);g.stroke();break;
    case'crystal':g.fillStyle='rgba(255,255,255,.9)';g.strokeStyle='#64748b';g.beginPath();g.moveTo(0,-7*k);g.lineTo(6*k,0);g.lineTo(0,7*k);g.lineTo(-6*k,0);g.closePath();g.fill();g.stroke();break;
    case'fungus':g.strokeStyle='rgba(240,240,230,.9)';g.lineWidth=1.5*k;g.beginPath();g.moveTo(-30*k,0);g.lineTo(0,5*k);g.lineTo(25*k,-8*k);g.moveTo(0,5*k);g.lineTo(8*k,22*k);g.stroke();break}
   if(hl){g.strokeStyle='#0ea5e9';g.setLineDash([4,4]);g.beginPath();g.arc(0,0,26*k+8,0,7);g.stroke();g.setLineDash([])}g.restore()}
  g.filter='none';g.restore();
  // vignette lens
  g.save();g.globalCompositeOperation='destination-in';g.beginPath();g.arc(W/2,H/2,W/2-4,0,7);g.fill();g.restore();
  g.strokeStyle='rgba(15,23,42,.85)';g.lineWidth=8;g.beginPath();g.arc(W/2,H/2,W/2-4,0,7);g.stroke();
  g.fillStyle='rgba(15,23,42,.75)';g.font='bold 13px system-ui';g.fillText(zoom+'×',W/2-14,H-18);raf=requestAnimationFrame(draw)}
 raf=requestAnimationFrame(draw);
 function find(e){const r=cv.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;let best=null,bd=1e9;const sc=zoom===40?0.55:zoom===100?1:2.2;
  for(const it of items){if(!vis(it))continue;const d=Math.hypot(it.x-x,it.y-y);const rad=(it.type==='bacteria'?8:it.type==='mayfly'||it.type==='rootHair'?34:18)*sc*it.s+6;if(d<rad&&d<bd){bd=d;best=it}}return best}
 cv.onpointermove=e=>{hover=find(e);cv.style.cursor=hover?'crosshair':'default'};cv.onclick=e=>{const it=find(e);if(!it)return;if(Math.abs(focus-0.62)>0.18){onId&&onId(null,'blurry');return}onId&&onId(it.type)};
 return{setZoom(z){zoom=z},setFocus(f){focus=f},stop(){stopped=true;cancelAnimationFrame(raf)},counts(){const c={};items.forEach(i=>{if(vis(i))c[i.type]=(c[i.type]||0)+1});return c}}};
// ---- chemical test kit
L.TESTS={
 water:[{id:'nitrate',name:'Nitrate (NO₃⁻)',unit:'mg/L',key:'N',scale:[0,1,2,5,10],colors:['#fff5f7','#fbcfe8','#f472b6','#db2777','#831843'],info:'Nitrate comes from fertiliser and wastewater. Above about 2 mg/L it feeds algal blooms.'},
  {id:'phosphate',name:'Phosphate (PO₄³⁻)',unit:'mg/L',key:'P',scale:[0,0.05,0.1,0.25,0.5],colors:['#f8fafc','#bfdbfe','#60a5fa','#2563eb','#1e3a8a'],info:'Phosphate is usually the nutrient that limits algae in lakes. Above 0.1 mg/L, blooms are likely.'},
  {id:'toxin',name:'Toxin indicator',unit:'index',key:'C',scale:[0,0.1,0.25,0.5,1],colors:['#f8fafc','#fef3c7','#fbbf24','#b45309','#451a03'],info:'Detects oils and heavy metals. Above 0.3 it harms fish and small animals.'},
  {id:'ph',name:'pH',unit:'',key:'pH',scale:[6,7,8,9,10],colors:['#facc15','#84cc16','#22c55e','#0d9488','#7c3aed'],info:'Algae use up carbon dioxide while photosynthesising, which pushes pH up during a bloom.'},
  {id:'do',name:'Dissolved oxygen (titration)',unit:'mg/L',key:'DO',scale:[0,2,4,6,8],colors:['#f8fafc','#fde68a','#fbbf24','#f59e0b','#c2410c'],info:'Fish need more than about 5 mg/L. Below 2 mg/L most fish die. Note: a sample loses oxygen while it waits.'}],
 soil:[{id:'soilN',name:'Soil nitrogen',unit:'kg/ha',key:'soilN',scale:[20,40,60,90,120],colors:['#fef9c3','#d9f99d','#86efac','#16a34a','#14532d'],info:'Crops on this farm need about 50 kg/ha. More than that is wasted – and washes into the lake.'},
  {id:'soilP',name:'Soil phosphorus',unit:'kg/ha',key:'soilP',scale:[10,20,30,45,60],colors:['#f8fafc','#dbeafe','#93c5fd','#3b82f6','#1e3a8a'],info:'Crops need about 25 kg/ha. Extra phosphorus is carried away by rain and soil erosion.'},
  {id:'moist',name:'Soil moisture',unit:'%',key:'moist',scale:[5,15,25,35,45],colors:['#fde68a','#d6c08a','#a3896b','#6b5b4b','#3f3a35'],info:'Very dry, bare soil is easily washed or blown away.'}]};
L.value=(sample,key)=>sample.v[key];
L.nearest=(t,val)=>{let bi=0,bd=1e9;t.scale.forEach((x,i)=>{const d=Math.abs(x-val);if(d<bd){bd=d;bi=i}});return bi};
L.colorFor=(t,val)=>{const s=t.scale;let i=0;while(i<s.length-2&&val>s[i+1])i++;const f=Math.max(0,Math.min(1,(val-s[i])/(s[i+1]-s[i])));const a=hex(t.colors[i]),b=hex(t.colors[i+1]);return`rgb(${a.map((c,k)=>Math.round(c+(b[k]-c)*f)).join(',')})`};
function hex(h){h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.substr(i,2),16))}
window.Lab=L;
})();
