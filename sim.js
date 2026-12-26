/* NEXUS – Lake simulation engine (pure logic, no DOM).
   Simplified but scientifically grounded model of a eutrophic lake:
   nutrients -> algae -> detritus -> decomposers use oxygen; photosynthesis by day, respiration always;
   temperature lowers oxygen solubility; sediment (erosion) blocks light for submerged plants; toxins from a point source. */
(function(root){
'use strict';
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const DOsat=T=>14.62-0.3898*T+0.006969*T*T-0.00005897*T*T*T; // mg/L, fresh water

const BUILD={
 aerator:{name:'Solar-ready aerator fountain',cost:120,kw:3,icon:'⛲',kind:'tech',cause:'symptom',desc:'Sprays water into the air and circulates the lake so more oxygen dissolves. Uses 3 kW of power.'},
 solar:{name:'Solar array',cost:150,kw:-4,icon:'🔆',kind:'energy',desc:'Produces about 4 kW in daylight (less on cloudy days). Powers your equipment cleanly.'},
 wetland:{name:'Reed wetland buffer',cost:100,kw:0,icon:'🌾',kind:'nature',cause:'nutrients',desc:'Reeds and wetland soil at the farm inlet trap sediment and absorb nitrate and phosphate before they reach the lake. Takes a few days to grow.'},
 shore:{name:'Native shoreline plants',cost:60,kw:0,icon:'🌿',kind:'nature',cause:'erosion',desc:'Roots hold the bank together so rain washes less soil into the lake, and shade cools the water.'},
 filter:{name:'Pipe filtration unit',cost:140,kw:1.5,icon:'🧪',kind:'tech',cause:'toxins',req:'pointSource',desc:'Sand and activated-carbon filter on the town drain. Removes toxins and sediment from the pipe. Uses 1.5 kW.'},
 treatment:{name:'Town wastewater upgrade',cost:200,kw:1,icon:'🏭',kind:'tech',cause:'nutrients',req:'pointSource',desc:'Adds phosphate removal at the town treatment plant so the drain carries far fewer nutrients.'},
 precision:{name:'Precision farming plan',cost:40,kw:0,icon:'🛰️',kind:'policy',cause:'nutrients',req:'soilNutrients',desc:'Fertilise only what the soil test shows the crops need. Cuts runoff sharply without losing harvest.'},
 seagrass:{name:'Plant submerged plants',cost:70,kw:0,icon:'🌱',kind:'nature',cause:'habitat',desc:'Hornwort and eelgrass make oxygen, absorb nutrients and shelter fish – but they need light to reach the lake bottom.'},
 skimmer:{name:'Algae skimmer run',cost:60,kw:0,icon:'🚤',kind:'tech',cause:'symptom',once:true,desc:'A one-off boat run that removes floating algae (and the nutrients inside it). Quick relief – the algae can grow back.'},
 buoy:{name:'Monitoring buoy',cost:50,kw:0.2,icon:'🛟',kind:'instrument',desc:'A floating sensor that records oxygen, temperature and cloudiness every hour, day and night. Its data appear at the weather station.'},
 fish:{name:'Restock native fish',cost:50,kw:0,icon:'🐟',kind:'bio',once:true,desc:'Releases 80 young fish. They only survive if the water has enough oxygen and few toxins.'}
};

const SCENARIOS={
 rescue:{key:'rescue',title:'Lake Rescue',sub:'Campaign mission',desc:'Lake Amal on the floating island of Nexus is turning green and the fish are dying. Find out why and bring it back to life.',days:30,credits:650,mods:{}},
 heatwave:{title:'Heatwave Lake',desc:'A heatwave warms the water. Warm water holds less oxygen – can you keep the fish alive?',mods:{heat:4}},
 storm:{title:'Storm Runoff',desc:'Heavy rain on days 3–5 washes soil and fertiliser into the lake.',mods:{storm:[3,5]}},
 cloudy:{title:'Cloudy Week',desc:'Thick clouds block sunlight. Less light means less photosynthesis.',mods:{cloud:0.45}},
 spill:{title:'Mystery Fish Kill',desc:'Fish are dying near the town drain. Something toxic is coming out of the pipe.',mods:{spill:1}},
 bloom:{title:'Green Soup',desc:'A huge algal bloom has already started. Find the nutrient source fast.',mods:{bloom:1}},
 dust:{title:'Dust Storm',desc:'A shamal dust storm turns the water cloudy. Light cannot reach the lake bottom.',mods:{dust:1}}
};
const DAILY_KEYS=['heatwave','storm','cloudy','spill','bloom','dust'];

function create(opts={}){
 const scn=Object.assign({},SCENARIOS.rescue,opts.scenario?SCENARIOS[opts.scenario]:{},{key:opts.scenario||'rescue'});
 const seedKey=opts.seedKey||('rescue');const st={rs:hashStr(seedKey)};const R=()=>rnd(st);const m=scn.mods||{};
 const s={seedKey,scenario:scn.key,title:scn.title,desc:scn.desc,days:scn.days||30,hour:8,day:1,t:0,
  T:28.5+(m.heat||0),DO:5.2,N:4.2,P:0.22,A:m.bloom?110:55,D:2.2,SP:18,turb:28+(m.dust?40:0),F:260,C:m.spill?0.9:0.25,
  soilFert:82,fert:100,yield:100,credits:scn.credits||650,spent:0,gridKWh:0,solarKWh:0,
  built:{},buildDay:{},wetlandGrow:0,shoreGrow:0,interventions:[],rs:0,
  cloud:m.cloud||(0.85+R()*0.1),heat:m.heat||0,storm:m.storm||null,dustEvent:!!m.dust,spill:!!m.spill,
  wind:2+R()*2,humidity:30+R()*20,rain:0,deadFish:0,events:[],hist:[],flags:{},species:{},health:0,healthyStreak:0,restored:false,
  minDOday:99,maxDOday:0,lastNightMin:5,lastDayMax:5,discPts:0};
 s.rs=st.rs;species(s);s.health=healthIndex(s);return s;
}
function rnd(o){let a=o.rs=(o.rs+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function light(s){const h=s.hour;const L=h<6||h>18?0:Math.sin((h-6)/12*Math.PI);return L*s.cloud*(s.rain?0.5:1)}
function airT(s){const h=s.hour;return 31+s.heat+6*Math.sin((h-9)/24*2*Math.PI)}
function powerBalance(s){let use=0;for(const k in s.built)if(BUILD[k].kw>0&&s.built[k])use+=BUILD[k].kw*s.built[k];
 const solar=(s.built.solar||0)*4*Math.max(0,light(s)/Math.max(.3,s.cloud))*s.cloud*1.15;return{use,solar,grid:Math.max(0,use-solar)}}

function step(s){
 const R=()=>rnd(s);const b=s.built;const L=light(s);
 // weather
 s.rain=0;if(s.storm&&s.day>=s.storm[0]&&s.day<=s.storm[1]&&(s.hour>12&&s.hour<20))s.rain=1;else if(R()<0.004)s.rain=1;
 s.wind=clamp(s.wind+(R()-.5)*.6,0.5,8);s.humidity=clamp(s.humidity+(R()-.5)*2+(s.rain?3:-.2),15,95);
 const rainMult=s.rain?6:1;
 // growth of nature-based solutions (days to mature)
 if(b.wetland)s.wetlandGrow=Math.min(1,s.wetlandGrow+1/(24*5));
 if(b.shore)s.shoreGrow=Math.min(1,s.shoreGrow+1/(24*4));
 // temperature
 const shade=0.9*s.shoreGrow;const Teq=airT(s)-2-shade*1.6+(b.aerator?-0.4:0);s.T+= (Teq-s.T)*0.05;
 // farm: fertiliser plan
 const fertEff=b.precision?Math.min(s.fert,45):s.fert; // precision plan applies only what crops need
 s.soilFert=clamp(s.soilFert+(fertEff-60)*0.0006,30,100);
 s.yield=clamp(40+s.soilFert*0.6+(b.precision?8:0),0,100);
 const buffer=0.8*s.wetlandGrow;
 const runoffP=fertEff/100*0.00125*(1-buffer)*rainMult, runoffN=fertEff/100*0.03*(1-buffer)*rainMult;
 const pipeP=0.0005*(b.treatment?0.1:1), pipeN=0.008*(b.treatment?0.4:1);
 const spillC=s.spill&&s.day<=6?0.01:0; const pipeC=(0.0042+spillC)*(b.filter?0.05:1);
 const erosion=(0.55*(1-0.85*s.shoreGrow)+(s.dustEvent&&s.day<=3?1.5:0))*rainMult+(b.filter?0:0.12)+(1-buffer)*0.15*rainMult;
 // light in water
 const kd=0.4+s.turb/40+s.A/120;const Lsurf=L; const Lbottom=L*Math.exp(-kd*1.6);
 // algae
 const fT=Math.exp(0.063*(s.T-25));const lim=(s.P/(s.P+0.045))*(s.N/(s.N+0.4));
 const mix=b.aerator?0.82:1; // cyanobacteria dislike strong mixing
 const muA=0.085*Math.min(1,Lsurf*1.25)*lim*fT*mix*(1/(1+s.A/220));
 const deathA=0.0085+(s.C>0.8?0.004:0);
 const flush=0.006;let dA=muA*s.A-deathA*s.A-flush*s.A;
 // submerged plants compete for light/nutrients
 const muSP=0.022*(Lbottom-0.12)*(s.P/(s.P+0.02))*(s.C>0.7?0.3:1);
 let dSP=muSP*s.SP*(1-s.SP/100)-0.0008*s.SP;
 // nutrients
 const wetUp=0.012*s.wetlandGrow;
 let dP=runoffP+pipeP-flush*s.P-muA*s.A*0.0011+deathA*s.A*0.0011*0.55-Math.max(0,muSP)*s.SP*0.0007-wetUp*s.P*0.5+0.00015*s.D;
 let dN=runoffN+pipeN-flush*s.N-muA*s.A*0.012+deathA*s.A*0.012*0.5-Math.max(0,muSP)*s.SP*0.006-wetUp*s.N-0.0035*s.N/* denitrification */;
 // detritus & decomposition
 const dec=0.03*fT/1.3;let dD=deathA*s.A*0.05+s.deadFish*0.002-dec*s.D-flush*s.D;
 // oxygen
 const sat=DOsat(s.T);const kRe=0.008+s.wind*0.003+(b.aerator?0.07*b.aerator:0);
 const photo=(0.0075*s.A*Math.min(1,Lsurf*1.25)*lim*fT*mix+0.022*s.SP/100*Math.max(0,Lbottom)*6)*1.0;
 const resp=0.0017*s.A*fT+0.0035*s.SP/100*fT+0.0012*s.F/100;
 const bod=dec*s.D*0.9;
 let dDO=photo-resp-bod+kRe*(sat-s.DO);
 // toxins
 let dC=pipeC-flush*s.C-0.006*s.C*(s.SP/100)-0.004*s.C*s.wetlandGrow-0.002*s.C;
 // turbidity
 let dTurb=erosion-0.035*s.turb*(1+s.SP/60)-flush*s.turb;
 // fish
 let fd=0;if(s.DO<2)fd=0.06;else if(s.DO<3)fd=0.012;else if(s.DO<4)fd=0.003;
 if(s.T>33)fd+=0.004;if(s.C>0.35)fd+=0.006*(s.C-0.35)*4;
 const K=120+2.6*s.SP+Math.max(0,60-s.turb)*1.2;const gF=(s.DO>4.5&&s.C<0.3&&s.T<32)?0.0022*(1-s.F/K):0;
 const died=s.F*fd;s.F=Math.max(0,s.F+gF*s.F-died);s.deadFish=s.deadFish*0.95+died;
 s.A=Math.max(3,s.A+dA);s.SP=clamp(s.SP+dSP,0.5,100);s.P=Math.max(0.005,s.P+dP);s.N=Math.max(0.05,s.N+dN);s.D=Math.max(0.05,s.D+dD);
 s.DO=clamp(s.DO+dDO,0,sat*1.6);s.C=Math.max(0,s.C+dC);s.turb=Math.max(1,s.turb+dTurb);
 // energy
 const pb=powerBalance(s);s.gridKWh+=pb.grid;s.solarKWh+=Math.min(pb.use,pb.solar);s.power=pb;
 s.minDOday=Math.min(s.minDOday,s.DO);s.maxDOday=Math.max(s.maxDOday,s.DO);
 if(died>3&&!s.flags.fishKillNoted){s.flags.fishKillNoted=1;s.events.push({t:s.t,type:'fishkill'})}
 // clock
 s.t++;s.hour++;if(s.hour>=24){s.hour=0;s.day++;s.lastNightMin=s.minDOday;s.lastDayMax=s.maxDOday;s.minDOday=99;s.maxDOday=0;dayEnd(s)}
 species(s);s.health=healthIndex(s);
 if(s.t%2===0){s.hist.push({t:s.t,DO:+s.DO.toFixed(2),T:+s.T.toFixed(2),A:+s.A.toFixed(1),F:Math.round(s.F),P:+s.P.toFixed(3),turb:+s.turb.toFixed(1),H:Math.round(s.health),L:+L.toFixed(2)});if(s.hist.length>24*12)s.hist.shift()}
 return s;
}
function dayEnd(s){const ok=s.lastNightMin>=5&&s.A<30&&s.F>=150&&s.C<0.15&&s.turb<25;s.healthyStreak=ok?s.healthyStreak+1:0;if(s.healthyStreak>=3&&!s.restored){s.restored=true;s.events.push({t:s.t,type:'restored'})}}
const SPECIES=[
 {id:'cyano',name:'Cyanobacteria (blue-green algae)',icon:'🦠',good:false,test:s=>s.A>40},
 {id:'diatom',name:'Diatoms',icon:'✳️',good:true,test:s=>s.A<45&&s.P<0.12},
 {id:'daphnia',name:'Water fleas (Daphnia)',icon:'🦐',good:true,test:s=>s.DO>4&&s.C<0.4},
 {id:'mayfly',name:'Mayfly larvae – indicator species',icon:'🪰',good:true,test:s=>s.DO>6&&s.C<0.15&&s.turb<30},
 {id:'hornwort',name:'Hornwort (submerged plant)',icon:'🌿',good:true,test:s=>s.SP>25},
 {id:'minnow',name:'Silver minnows',icon:'🐟',good:true,test:s=>s.F>40},
 {id:'tilapia',name:'Tilapia',icon:'🐠',good:true,test:s=>s.F>160&&s.DO>4.5},
 {id:'frog',name:'Green frogs',icon:'🐸',good:true,test:s=>s.wetlandGrow>0.5||s.shoreGrow>0.6},
 {id:'dragonfly',name:'Dragonflies',icon:'🦋',good:true,test:s=>s.wetlandGrow>0.6&&s.C<0.2},
 {id:'heron',name:'Grey heron',icon:'🦩',good:true,test:s=>s.F>220&&s.turb<20&&s.A<40},
 {id:'kingfisher',name:'Kingfisher',icon:'🐦',good:true,test:s=>s.F>200&&s.turb<20&&s.shoreGrow>0.5}];
function species(s){s.present=SPECIES.filter(x=>x.test(s));s.biodiversity=clamp(Math.round(s.present.filter(x=>x.good).length/10*100),0,100)}
function healthIndex(s){const sD=clamp((s.DO-2)/5,0,1),sA=clamp(1-(s.A-15)/80,0,1),sF=clamp(s.F/300,0,1),sC=clamp(1-s.C/0.6,0,1),sT=clamp(1-(s.turb-10)/50,0,1),sB=(s.biodiversity||0)/100;
 return 100*(0.22*sD+0.2*sA+0.18*sF+0.12*sC+0.13*sT+0.15*sB)}
// Zone readings (spatial variation) with realistic instrument noise
const ZONES={center:{name:'Lake centre'},farm:{name:'Farm inlet'},pipe:{name:'Town drain outfall'},shore:{name:'Eroded shoreline'},bottom:{name:'Lake bottom'}};
function reading(s,zone,param,noise=true){const n=v=>noise?v*(1+(Math.random()-.5)*0.06):v;const b=s.built;const buf=1-0.8*s.wetlandGrow;
 const f={farm:{N:1+0.9*buf*(s.fert/100)*(b.precision?0.45:1),P:1+0.7*buf*(s.fert/100)*(b.precision?0.45:1),turb:1+0.5*buf,C:0.6,A:1.15},pipe:{N:1.15,P:1+0.5*(b.treatment?0.1:1),C:1+2.2*(b.filter?0.08:1),turb:1+0.6*(b.filter?0.1:1),T:1.03,A:0.9},
  shore:{turb:1+1.1*(1-s.shoreGrow),A:1.05},bottom:{DO:0.62,T:0.94,turb:1.2},center:{}}[zone]||{};
 const base={DO:s.DO,T:s.T,N:s.N,P:s.P,A:s.A,turb:s.turb,C:s.C,pH:7.4+s.A*0.012-s.D*0.05}[param];
 let v=base*(f[param]||1);if(param==='DO')v=Math.min(v,DOsat(s.T)*1.6);return n(v)}
function scoreFor(s,profileDisc){
 const h=s.hist.slice(-36);const avgH=h.length?h.reduce((a,b)=>a+b.H,0)/h.length:s.health;
 const recovery=Math.round(avgH*4);
 const disc=Math.min(300,Math.round((profileDisc||0)));
 const causes=new Set();for(const k in s.built){const c=BUILD[k].cause;if(c&&c!=='symptom'&&s.built[k])causes.add(c)}
 const natureCount=['wetland','shore','seagrass'].filter(k=>s.built[k]).length;
 const innovation=Math.min(150,causes.size*30+natureCount*12+(s.built.solar&&(s.built.aerator||s.built.filter)?18:0));
 const eff=Math.max(0,150-Math.round(s.spent/8)-Math.round(s.gridKWh/30));
 return{recovery,discovery:disc,innovation,efficiency:eff,total:recovery+disc+innovation+eff}}
root.Sim={create,step,light,airT,DOsat,BUILD,SCENARIOS,DAILY_KEYS,SPECIES,ZONES,reading,healthIndex,scoreFor,powerBalance,mulberry32,hashStr};
})(typeof window!=='undefined'?window:globalThis);
