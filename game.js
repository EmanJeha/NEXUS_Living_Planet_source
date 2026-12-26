/* NEXUS – game controller: screens, tools, discoveries, missions, scoring */
(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const avEmoji=a=>a==='boy'?'👨‍🔬':'👩‍🔬';const fmt=(v,d=1)=>v==null?'–':(+v).toFixed(d);const B=Sim.BUILD;
let P=Store.load(),S=null,preview=null,speed=1,acc=0,mode=null,busy=false,modalOpen=false,inGame=false,run=null,pickAv=P?P.avatar:null;
// ---------------- discoveries (learned through evidence, never through quizzes)
const DISC=[
 {id:'eutrophication',icon:'🟢',title:'Eutrophication',hint:'Test lake water for phosphate and look at it under the microscope.',text:'Extra nutrients (phosphate and nitrate) act like fertiliser for algae. Blue-green cyanobacteria multiply into a bloom that turns the lake green and blocks sunlight.',check:f=>f.labP>=0.1&&f.cyano},
 {id:'nightSag',icon:'🌙',title:'Oxygen crashes at night',hint:'Measure oxygen in the day and again at night, or record it with a monitoring buoy.',text:'In daylight algae photosynthesise and release oxygen. At night photosynthesis stops, but algae, fish and bacteria keep respiring – so oxygen falls to its lowest just before dawn. That is when fish suffocate.',check:f=>(f.nightDO!=null&&f.dayDO!=null&&f.dayDO-f.nightDO>=1.2)||f.sagChart},
 {id:'nonPoint',icon:'🌾',title:'Non-point source pollution',hint:'Compare nitrate in a sample from the farm inlet with one from the lake centre.',text:'Fertiliser spread over a whole farm is washed into the lake by rain and irrigation. Because it comes from a wide area, not one pipe, it is called non-point source pollution.',check:f=>(f.nitFarm!=null&&f.nitCenter!=null&&f.nitFarm>f.nitCenter*1.25)||(f.nitFarm>=4)},
 {id:'pointSource',icon:'🚰',title:'Point source pollution',hint:'Test water from the town drain for toxins.',text:'The town drain releases oily, toxic chemicals at one spot. Pollution from a single, identifiable place is called point source pollution – it can be treated right at the pipe.',check:f=>f.toxPipe>=0.3},
 {id:'soilNutrients',icon:'🟫',title:'The soil is already rich',hint:'Collect farm soil and test its nutrients.',text:'The soil test shows far more nitrogen and phosphorus than the crops need. The extra fertiliser cannot be used by plants, so it washes away into the lake. Fertilising only what crops need (precision farming) protects the lake without losing harvest.',check:f=>f.soilN>=75},
 {id:'decomposers',icon:'🦠',title:'Decomposers use oxygen',hint:'Look for bacteria at 400× in water full of dead algae.',text:'When algae die, bacteria break them down. These decomposers respire and use up dissolved oxygen – a bigger bloom means a bigger oxygen crash later.',check:f=>f.bacteria},
 {id:'erosion',icon:'🏜️',title:'Erosion makes water cloudy',hint:'Scan the bare, eroded shoreline.',text:'Without plant roots, rain washes soil into the lake. The sediment makes the water cloudy (turbid), blocks light for underwater plants and carries extra phosphorus.',check:f=>f.erosion},
 {id:'tempOxygen',icon:'🌡️',title:'Warm water holds less oxygen',hint:'Scan the lake when the water is warm.',text:'Gases dissolve better in cold water. At 20 °C water can hold about 9 mg/L of oxygen, but at 30 °C only about 7.5 mg/L. Heatwaves leave fish with less oxygen.',check:f=>f.warm},
 {id:'photosynthesis',icon:'🌿',title:'Plants make oxygen',hint:'Scan the underwater plants in daylight.',text:'Underwater plants use sunlight, carbon dioxide and water to make sugar, releasing oxygen bubbles. They need clear water so light can reach them.',check:f=>f.photo},
 {id:'indicator',icon:'🪰',title:'Indicator species',hint:'Find a mayfly larva under the microscope (40×).',text:'Mayfly larvae can only survive in clean, oxygen-rich water. Finding them is living evidence that the lake is healthy again.',check:f=>f.mayfly},
 {id:'foodChain',icon:'🦩',title:'The food chain returns',hint:'Bring back enough fish, then scan the lake plants and fish area.',text:'Algae → water fleas → small fish → bigger fish → herons. When fish recover, predators like the grey heron return. Every level of the food chain depends on the one below.',check:f=>f.heron},
 {id:'renewable',icon:'🔆',title:'Renewable energy',hint:'Power your equipment with solar panels.',text:'Solar panels turn sunlight into electricity without burning fuel. Powering pumps and filters with solar energy keeps your solution clean and cheap to run.',check:f=>f.solar}];
const PARAMS={DO:{n:'Dissolved oxygen',u:'mg/L',i:'🫧',d:1,q:v=>v>=5?'good':v>=3?'warn':'bad'},T:{n:'Water temperature',u:'°C',i:'🌡️',d:1,q:v=>v<31?'good':v<33?'warn':'bad'},A:{n:'Algae (chlorophyll)',u:'µg/L',i:'🟢',d:0,q:v=>v<30?'good':v<60?'warn':'bad'},
 turb:{n:'Turbidity',u:'NTU',i:'🌫️',d:0,q:v=>v<25?'good':v<45?'warn':'bad'},F:{n:'Fish (estimate)',u:'',i:'🐟',d:0,q:v=>v>=150?'good':v>=60?'warn':'bad'},bio:{n:'Biodiversity',u:'%',i:'🦋',d:0,q:v=>v>=60?'good':v>=30?'warn':'bad'},
 N:{n:'Nitrate',u:'mg/L',i:'🧪',d:2,q:v=>v<1.5?'good':v<3?'warn':'bad'},P:{n:'Phosphate',u:'mg/L',i:'🧪',d:3,q:v=>v<0.06?'good':v<0.12?'warn':'bad'},C:{n:'Toxins',u:'index',i:'☣️',d:2,q:v=>v<0.15?'good':v<0.3?'warn':'bad'}};
const GAUGE={DO:[0,10,1],T:[20,36,0],A:[0,150,0],turb:[0,80,0],F:[0,350,1],bio:[0,100,1],N:[0,6,0],P:[0,0.4,0],C:[0,1,0]};
const ZONE_OF={center:'center',farm:'farm',pipe:'pipe',shore:'shore',plants:'center',soil:'farm'};
// ---------------- boot
World.init($('#world'),{avatar:pickAv||'girl'});World.resetView();World.onPick(onHot);World.auto=true;
preview=Sim.create({});for(let i=0;i<30;i++)Sim.step(preview);preview.hour=10;
setTimeout(()=>{buildLabels();showIntro();requestAnimationFrame(loop)},0);
function loop(){requestAnimationFrame(loop);const dt=1/60;
 if(inGame&&S&&!modalOpen&&!discOpen&&speed>0){acc+=dt*speed/1.2;let n=0;while(acc>=1&&n<20){Sim.step(S);acc-=1;n++;afterStep()}S._frac=acc;}
 World.update(inGame?S:preview);if(inGame&&S){nearHint();Sound.tick(S,dt);if((++loop.f)%15===0)hud()}}
loop.f=0;
// ---------------- intro
function showIntro(){show('intro');document.body.classList.add('inmenu');World.auto=true;
 if(P){$('#introForm').classList.add('hidden');$('#introBack').classList.remove('hidden');$('#wbAv').textContent=avEmoji(P.avatar);$('#wbName').textContent=P.name;$('#wbRank').textContent=Store.rank(P.xp).name+' · '+where(P)}
 else{$('#introForm').classList.remove('hidden');$('#introBack').classList.add('hidden')}}
$$('.av').forEach(b=>b.onclick=()=>{Sound.click();pickAv=b.dataset.av;$$('.av').forEach(x=>x.classList.toggle('on',x===b));World.setAvatar(pickAv)});
const COUNTRIES=[['SA','Saudi Arabia'],['AE','United Arab Emirates'],['QA','Qatar'],['KW','Kuwait'],['BH','Bahrain'],['OM','Oman'],['JO','Jordan'],['LB','Lebanon'],['EG','Egypt'],['MA','Morocco'],['DZ','Algeria'],['TN','Tunisia'],['IQ','Iraq'],['SY','Syria'],['PS','Palestine'],['YE','Yemen'],['SD','Sudan'],['TR','Türkiye'],['PK','Pakistan'],['IN','India'],['BD','Bangladesh'],['ID','Indonesia'],['MY','Malaysia'],['PH','Philippines'],['CN','China'],['JP','Japan'],['KR','South Korea'],['AU','Australia'],['NZ','New Zealand'],['GB','United Kingdom'],['IE','Ireland'],['FR','France'],['DE','Germany'],['ES','Spain'],['IT','Italy'],['NL','Netherlands'],['SE','Sweden'],['NO','Norway'],['US','United States'],['CA','Canada'],['MX','Mexico'],['BR','Brazil'],['AR','Argentina'],['NG','Nigeria'],['KE','Kenya'],['ZA','South Africa']].sort((a,b)=>a[1].localeCompare(b[1]));
const flag=cc=>cc&&cc.length===2?String.fromCodePoint(...[...cc.toUpperCase()].map(c=>127397+c.charCodeAt(0))):'🌍';
(function(){const s=$('#inCountry');s.innerHTML='<option value="">Choose…</option>'+COUNTRIES.map(c=>`<option value="${c[0]}">${flag(c[0])} ${c[1]}</option>`).join('')+'<option value="XX">🌍 Other / prefer not to say</option>';const reg=(navigator.language||'').split('-')[1];if(reg&&COUNTRIES.some(c=>c[0]===reg.toUpperCase()))s.value=reg.toUpperCase()})();
const countryName=cc=>{const c=COUNTRIES.find(x=>x[0]===cc);return c?c[1]:'World'};const where=p=>flag(p.country)+' '+countryName(p.country);
$('#btnBegin').onclick=()=>{const name=$('#inName').value.trim();const country=$('#inCountry').value;
 if(!pickAv)return toast('Choose your explorer first 👆','warn');if(!name)return toast('Type your explorer name','warn');if(!country)return toast('Choose your country','warn');
 P=Store.newProfile({name,avatar:pickAv,country,school:'',team:''});Store.save(P);Sound.startAmbience();showHub()};
$('#btnContinue').onclick=()=>{Sound.startAmbience();World.setAvatar(P.avatar);showHub()};$('#btnSwitch').onclick=()=>{P=null;pickAv=null;$$('.av').forEach(x=>x.classList.remove('on'));showIntro()};
// ---------------- hub
function dailyKey(){return Store.dkey()}function weeklyKey(){return Store.wkey()}
function scnFor(key){return Sim.DAILY_KEYS[Sim.hashStr(key)%Sim.DAILY_KEYS.length]}
function showHub(){inGame=false;show('hub');document.body.classList.add('inmenu');World.auto=true;World.resetView();Store.touchStreak(P);Store.save(P);if(P.streak>=3)unlock('streak3');
 const rk=Store.rank(P.xp);$('#btnProfile').textContent=avEmoji(P.avatar)+' '+P.name;$('#hubStreak').textContent='🔥 '+P.streak+' day'+(P.streak===1?'':'s');$('#hubXp').textContent='⭐ '+P.xp+' XP';
 $('#pAv').textContent=avEmoji(P.avatar);$('#pName').textContent=P.name;$('#pSchool').textContent=where(P)+(P.school?' · '+P.school:'')+(P.team?' · Team '+P.team:'');$('#pRank').textContent=rk.name;$('#pLvl').textContent='Level '+rk.level;
 $('#pBar').style.width=(rk.next?((P.xp-rk.min)/(rk.next-rk.min)*100):100)+'%';$('#pDisc').textContent=Object.keys(P.discoveries).length+'/'+DISC.length;$('#pSpecies').textContent=Object.keys(P.species).length;$('#pBest').textContent=Math.max(0,...Object.values(P.best||{}),0);
 const ag=$('#achGrid');ag.innerHTML='';Store.ACH.forEach(a=>{const d=el('div','ach'+(P.achievements[a.id]?' on':''),a.icon);d.title=a.name+' – '+a.desc;ag.appendChild(d)});$('#achCount').textContent=Object.keys(P.achievements).length+'/'+Store.ACH.length;
 const dk=dailyKey(),ds=Sim.SCENARIOS[scnFor('daily-'+dk)],wk=weeklyKey(),ws=Sim.SCENARIOS[scnFor('week-'+wk)];
 $('#dailyTitle').textContent=ds.title;$('#dailyDesc').textContent=ds.desc;$('#weeklyTitle').textContent=ws.title;$('#weeklyDesc').textContent=ws.desc;
 const saveTag=m=>P.saves&&P.saves[m]?`<span>▶ Saved: day ${P.saves[m].S.day}</span>`:'';
 $('#mmRescue').innerHTML=`<span>30 sim days</span><span>Best: ${P.best.rescue||'–'}</span>${saveTag('rescue')}`;
 $('#mmDaily').innerHTML=`<span>📅 ${dk}</span><span>${P.dailyDone[dk]?'✔ Reward collected':'🎁 +150 XP first clear'}</span>${saveTag('daily')}`;
 $('#mmWeekly').innerHTML=`<span>🏆 ${wk}</span><span>Equal start for every player</span><span>Best: ${P.best['week-'+wk]||'–'}</span>${saveTag('weekly')}`;
 const pm=$('#planetMap');pm.innerHTML='';const lvl=rk.level;
 [['🏞️','Lake Amal','Environment 1 · playable',0,true],['🌆','Heat City','Urban heat & solar design',3],['🌴','Desert Oasis','Water & soil in a dry land',4],['🪸','Coral Reef','Ocean chemistry',5]].forEach(([e,n,d,req,on])=>{
  pm.appendChild(el('div','pm'+(on?' on':' locked'),`<div class="e">${e}</div><b>${n}</b><small>${on?d:(lvl>=req?'Unlocked at Level '+req+' – opening in the next update':'🔒 Reach Level '+req+' to unlock')}</small>`))});
 $$('.mcard').forEach(c=>c.querySelector('.cta').onclick=()=>{Sound.click();startMission(c.dataset.mode)});}
$('#btnBoard').onclick=()=>openBoard();
$('#btnEdit').onclick=()=>{modal(`<div class="mhd"><div class="ic">✏️</div><div><h2>Edit profile</h2><div class="muted">School and team are optional – add them only if your class plays together in school or team challenges.</div></div></div><div class="grid2"><label><span class="lbl">Explorer name</span><input id="eName" maxlength="24" value="${P.name.replace(/"/g,'&quot;')}"></label><label><span class="lbl">Country</span><select id="eCountry">${$('#inCountry').innerHTML}</select></label><label><span class="lbl">School (optional)</span><input id="eSchool" maxlength="40" value="${(P.school||'').replace(/"/g,'&quot;')}" placeholder="Leave empty if you play on your own"></label><label><span class="lbl">Team (optional)</span><input id="eTeam" maxlength="24" value="${(P.team||'').replace(/"/g,'&quot;')}" placeholder="e.g. Blue Falcons"></label></div><div class="lbl">Explorer</div><div class="avatars" style="max-width:320px"><button class="av ${P.avatar==='boy'?'on':''}" data-e="boy">👨‍🔬</button><button class="av ${P.avatar==='girl'?'on':''}" data-e="girl">👩‍🔬</button></div><button class="cta" id="eSave">Save</button>`);$('#eCountry').value=P.country||'XX';let av=P.avatar;$$('#mBody .av').forEach(b=>b.onclick=()=>{av=b.dataset.e;$$('#mBody .av').forEach(x=>x.classList.toggle('on',x===b))});$('#eSave').onclick=()=>{P.name=$('#eName').value.trim()||P.name;P.country=$('#eCountry').value||P.country;P.school=$('#eSchool').value.trim();P.team=$('#eTeam').value.trim();P.avatar=av;Store.save(P);World.setAvatar(av);closeModal();showHub()}};$('#btnProfile').onclick=()=>{P&&(document.body.classList.add('inmenu'),showIntro())};
[$('#btnSound'),$('#btnSound2')].forEach(b=>b.onclick=()=>{Sound.setOn(!Sound.on);if(Sound.on)Sound.startAmbience();$('#btnSound').textContent=$('#btnSound2').textContent=Sound.on?'🔊':'🔇'});
// ---------------- missions
function startMission(m){let key,scn;if(m==='rescue'){key='rescue';scn='rescue'}else if(m==='daily'){key='daily-'+dailyKey();scn=scnFor(key)}else{key='week-'+weeklyKey();scn=scnFor(key)}
 const board=m==='rescue'?'rescue':key;const saved=P.saves&&P.saves[m]&&P.saves[m].S.seedKey===key?P.saves[m]:null;
 run={mode:m,key,board,inv:[],known:{},log:[],facts:{},prog:{},sid:0,discThis:{}};
 if(saved){Object.assign(run,saved.run);S=saved.S}else{S=Sim.create({scenario:scn==='rescue'?null:scn,seedKey:key});S.title=m==='rescue'?'Lake Rescue':m==='daily'?'Daily: '+Sim.SCENARIOS[scn].title:'Championship: '+Sim.SCENARIOS[scn].title}
 inGame=true;speed=1;acc=0;show('game');if(innerWidth<820)$('#monitor').classList.add('collapsed');document.body.classList.remove('inmenu');World.auto=false;World.resetView();World.setAvatar(P.avatar);setSpeed(1);setMode(null);renderInv();hud();
 $('#gTitle').textContent=S.title;if(!saved)setTimeout(()=>briefing(),400)}
function briefing(){const sc=Sim.SCENARIOS[S.scenario]||Sim.SCENARIOS.rescue;modal(`<div class="discmodal"><div class="big">🏞️</div><h2>${S.title}</h2><p>${S.desc||sc.desc}</p>
 <div class="steps" style="text-align:left;margin:14px 0">${[['1','Notice','Watch the lake – what looks wrong?'],['2','Investigate','Scan the water and collect samples.'],['3','Analyse','Use the microscope and test kit in the lab.'],['4','Experiment','Build solutions with your credits.'],['5','Observe','Use the station to compare before and after.'],['6','Compete','Your score rewards evidence, smart solutions and efficiency.']].map(s=>`<div class="step"><i>${s[0]}</i><div><b>${s[1]}</b><span>${s[2]}</span></div></div>`).join('')}</div>
 <div class="insight" style="text-align:left">🎮 <b>Controls:</b> move with <b>W A S D</b> or the <b>arrow keys</b> (hold <b>Shift</b> to run) · press <b>E</b> to scan or use what is next to you · <b>1</b> scanner, <b>2</b> sampling · drag to turn the camera, scroll to zoom. On a tablet or phone use the joystick and the action button.</div><button class="cta" id="goBrief" style="margin-top:10px">Start investigating</button></div>`);$('#goBrief').onclick=closeModal}
$('#btnMenu').onclick=()=>{saveRun();inGame=false;showHub()};
function saveRun(){if(!S||!run||S.ended)return;P.saves=P.saves||{};P.saves[run.mode]={S,run:{inv:run.inv,known:run.known,log:run.log.slice(-120),facts:run.facts,prog:run.prog,sid:run.sid,discThis:run.discThis}};Store.save(P)}
$$('#speed button').forEach(b=>b.onclick=()=>{Sound.click();setSpeed(+b.dataset.s)});
function setSpeed(v){speed=v;$$('#speed button').forEach(b=>b.classList.toggle('on',+b.dataset.s===v))}
$$('#dock button').forEach(b=>b.onclick=()=>{Sound.click();const t=b.dataset.tool;if(t==='scan'||t==='sample')setMode(mode===t?null:t);else({lab:openLab,build:openBuild,station:openStation,journal:openJournal,mission:openMission})[t]()});
function setMode(m){mode=m;lastNear='';World.setMode(m);$$('#dock button').forEach(b=>b.classList.toggle('on',b.dataset.tool===m));const h=$('#modeHint');
 if(m){h.textContent=m==='scan'?'📡 Scanner on – tap a place on the island or the lake':'🧪 Sampling – tap a place to collect water or soil';h.classList.remove('hidden')}else h.classList.add('hidden');$$('.hl').forEach(x=>{x.classList.toggle('act',m==='scan');x.classList.toggle('samp',m==='sample')})}
$('#monToggle').onclick=()=>$('#monitor').classList.toggle('collapsed');
// labels on hotspots
function buildLabels(){const box=$('#labels');World.labels={};for(const k in World.hot){const h=World.hot[k];const d=el('div','hl',`<span>${h.icon}</span>${h.label}`);d.onclick=()=>onHot(k);box.appendChild(d);World.labels[k]=d}}
// ---------------- tools
function onHot(id){if(!inGame||modalOpen)return;if(id==='lab')return openLab();if(id==='station')return openStation();if(busy)return toast('Your explorer is busy…');
 if(mode==='sample')doSample(id);else doScan(id)}
function rec(param,v,zone,src){run.known[param]={v,t:S.t,zone,src};run.log.push({d:S.day,h:S.hour,zone:Sim.ZONES[zone]?Sim.ZONES[zone].name:zone,p:PARAMS[param]?PARAMS[param].n:param,v:(+v).toFixed(PARAMS[param]?PARAMS[param].d:2),u:PARAMS[param]?PARAMS[param].u:'',src})}
function isNight(){return S.hour<6||S.hour>=19}
function doScan(id){busy=true;$('#scanPanel').classList.add('hidden');World.walkTo(id).then(()=>{World.scanBeam(id);Sound.scan();setTimeout(()=>{busy=false;showScan(id)},900)})}
function showScan(id){const z=ZONE_OF[id];const R=p=>Sim.reading(S,z,p);P.stats.scans++;unlock('firstScan');run.prog.notice=1;const f=run.facts;let lines=[],ins=[],title='',ic=World.hot[id].icon;
 const light=Sim.light(S);
 if(['center','farm','pipe','plants'].includes(id)){const DO=R('DO'),T=R('T'),A=R('A'),tb=R('turb');rec('DO',DO,z,'scanner');rec('T',T,z,'scanner');rec('A',A,z,'scanner');rec('turb',tb,z,'scanner');
  if(isNight()){f.nightDO=f.nightDO==null?DO:Math.min(f.nightDO,DO);unlock('night')}else f.dayDO=Math.max(f.dayDO||0,DO);if(T>29)f.warm=1;
  title=World.hot[id].label;lines=[['🫧 Dissolved oxygen',fmt(DO)+' mg/L'],['🌡️ Water temperature',fmt(T)+' °C'],['🟢 Chlorophyll (algae)',fmt(A,0)+' µg/L'],['🌫️ Turbidity',fmt(tb,0)+' NTU'],['👁️ Clarity (Secchi depth)',fmt(Math.max(0.1,6/(1+tb/12+A/40)),1)+' m']];
  const sat=Sim.DOsat(S.T);ins.push([DO<3?'w':DO<5?'w':'g',DO<3?`Danger: below 3 mg/L most fish struggle to breathe. ${isNight()?'It is night – no photosynthesis now.':''}`:DO<5?'Fish feel stressed below 5 mg/L of oxygen.':'Oxygen is at a healthy level right now.']);
  ins.push(['',`At ${fmt(S.T)} °C, water can hold at most about ${fmt(sat)} mg/L of oxygen.`]);
  if(id==='farm')ins.push(['','The scanner cannot measure dissolved nutrients. Collect a sample here and test it in the lab.']);
  if(id==='pipe')ins.push(['w','The outflow looks '+(S.built.filter?'clear':'grey-brown and oily')+'. Collect a sample to test it for toxins.']);
  if(id==='plants'){const fe=Math.round(S.F*(0.85+Math.random()*0.3));rec('F',fe,'center','scanner');lines.push(['🌿 Underwater plant cover',fmt(S.SP,0)+' %'],['🐟 Fish estimate (sonar)',fe+(S.DO<3?' – gasping at surface':'')]);
   if(light>0.2&&S.SP>5){f.photo=1;ins.push(['g','Tiny oxygen bubbles are rising from the plants – photosynthesis in sunlight.'])}else if(light<=0.2)ins.push(['','It is dark: the plants are not photosynthesising now.']);
   S.present.forEach(sp=>{P.species[sp.id]=1});const seen=S.present.map(x=>x.icon).join(' ');if(seen)ins.push(['',`Species detected: ${seen}`]);if(S.present.some(x=>x.id==='heron')){f.heron=1;unlock('heron')}
   const bio=S.biodiversity;rec('bio',bio,'center','scanner')}}
 else if(id==='shore'){const tb=R('turb');rec('turb',tb,'shore','scanner');f.erosion=1;title='Eroded shoreline';lines=[['🌱 Ground covered by plants',fmt(10+S.shoreGrow*80,0)+' %'],['💧 Soil moisture',fmt(9+S.shoreGrow*14,0)+' %'],['🌫️ Turbidity next to the shore',fmt(tb,0)+' NTU'],['⚠️ Erosion risk',S.shoreGrow>0.6?'Low':S.shoreGrow>0.2?'Medium':'High']];
  ins.push([S.shoreGrow>0.6?'g':'w',S.shoreGrow>0.6?'Roots now hold the bank together – much less soil washes in.':'Bare soil with no roots. Every rain washes mud into the lake.'])}
 else if(id==='soil'){title='Farm fields';lines=[['🌾 Crop health',fmt(S.yield,0)+' %'],['🧴 Fertiliser applied',Math.round(S.fert)+' kg/ha per week'+(S.built.precision?' (precision plan: '+Math.min(Math.round(S.fert),45)+' used)':'')],['💧 Irrigation runoff','to the farm inlet stream']];
  ins.push(['','The scanner cannot tell how many nutrients are already in the soil. Collect a soil sample and test it in the lab.'])}
 const sp=$('#scanPanel');sp.innerHTML=`<h3>${ic} ${title} <span class="spacer"></span><button class="iconbtn sm" id="spX">✕</button></h3><div class="muted" style="margin:2px 0 8px">Scanner reading · Day ${S.day}, ${clock()}</div>${lines.map(l=>`<div class="sline"><span>${l[0]}</span><b>${l[1]}</b></div>`).join('')}${ins.map(i=>`<div class="insight ${i[0]}">${i[1]}</div>`).join('')}`;
 sp.classList.remove('hidden');$('#spX').onclick=()=>sp.classList.add('hidden');clearTimeout(showScan.tm);showScan.tm=setTimeout(()=>sp.classList.add('hidden'),25000);checkDisc();checkAch();hud()}
function doSample(id){if(run.inv.length>=6)return toast('Your sample case is full (6). Analyse or empty samples in the lab.','warn');busy=true;World.walkTo(id).then(()=>{busy=false;Sound.sample();
 const z=ZONE_OF[id];const kind=(id==='soil'||id==='shore')?'soil':'water';const v={};
 if(kind==='water'){['DO','T','N','P','A','turb','C','pH'].forEach(p=>v[p]=Sim.reading(S,z,p,false));v.D=S.D}
 else{const rich=id==='soil';v.soil=rich?S.soilFert:28+S.shoreGrow*20;v.soilN=rich?30+S.soilFert*1.0:22+S.shoreGrow*20;v.soilP=rich?10+S.soilFert*0.45:12;v.moist=rich?27:9+S.shoreGrow*14}
 const icons={center:'💧',farm:'🌾',pipe:'🚰',plants:'🌿',soil:'🟫',shore:'🏜️'};
 run.inv.push({id:++run.sid,zone:z,spot:id,kind,label:(kind==='soil'?'Soil · ':'Water · ')+World.hot[id].label,icon:icons[id],t:S.t,day:S.day,hour:S.hour,v,tests:{},ids:{}});
 P.stats.samples++;if(P.stats.samples>=5)unlock('sampler');run.prog.investigate=1;renderInv();toast(`${icons[id]} Sample collected: ${World.hot[id].label}`,'good');checkAch()})}
function renderInv(){const b=$('#inv');b.innerHTML='';for(let i=0;i<6;i++){const s=run&&run.inv[i];const d=el('div','slot'+(s?' full':''),s?`${s.icon}<small>${s.kind==='soil'?'Soil':'Water'}<br>D${s.day} ${String(s.hour).padStart(2,'0')}h</small>`:'<small style="color:#94a3b8">empty</small>');if(s){d.title=s.label;d.onclick=()=>openLab(s.id)}b.appendChild(d)}}
// ---------------- lab
let micro=null;
function openLab(sel){setMode(null);const inv=run.inv;let cur=inv.find(s=>s.id===sel)||inv[0];let tab='micro';
 modal(`<div class="mhd"><div class="ic">🔬</div><div><h2>Science lab</h2><div class="muted">Analyse your samples. Results go into your journal and lake monitor.</div></div></div><div class="labwrap"><div class="samples" id="labS"></div><div id="labMain"></div></div>`,()=>{if(micro)micro.stop();micro=null});
 const list=()=>{const b=$('#labS');b.innerHTML=inv.length?'':'<div class="muted">No samples yet. Close the lab, choose 🧪 Sample, and tap places around the lake.</div>';
  inv.forEach(s=>{const d=el('button','scard'+(cur&&s.id===cur.id?' on':''),`<b>${s.icon} ${s.label}</b><span class="muted">Day ${s.day}, ${String(s.hour).padStart(2,'0')}:00 · ${Object.keys(s.tests).length} tests · ${Object.keys(s.ids).length} IDs</span>`);d.onclick=()=>{cur=s;list();main()};b.appendChild(d)});
  if(cur){const x=el('button','ghost','🗑 Empty this sample tube');x.onclick=()=>{run.inv=run.inv.filter(s=>s!==cur);inv.splice(inv.indexOf(cur),1);cur=inv[0];renderInv();list();main()};b.appendChild(x)}};
 const main=()=>{if(micro){micro.stop();micro=null}const m=$('#labMain');if(!cur){m.innerHTML='';return}
  m.innerHTML=`<div class="tabs"><button data-t="micro" class="${tab==='micro'?'on':''}">🔬 Microscope</button><button data-t="tests" class="${tab==='tests'?'on':''}">⚗️ Test kit</button></div><div id="labPane"></div>`;
  m.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;main()});tab==='micro'?microPane(cur):testPane(cur)};
 list();main()}
function microPane(s){const p=$('#labPane');p.innerHTML=`<div class="micro"><div><canvas id="mcv" width="520" height="520"></canvas><div class="ctrl">${[40,100,400].map(z=>`<button data-z="${z}" class="${z===100?'on':''}">${z}×</button>`).join('')}</div><span class="lbl">Focus</span><input type="range" id="mfocus" min="0" max="1" step="0.01" value="0.35"></div>
 <div><div class="insight" style="margin-top:0">Turn the focus until the image is sharp, change the magnification, then tap organisms or particles to identify them.</div><div class="lbl" style="margin-top:12px">Identified in this sample</div><div class="idlist" id="idl"></div></div></div>`;
 const idl=()=>{$('#idl').innerHTML=Object.keys(s.ids).map(k=>`<div class="idi"><b>${Lab.ORG[k].name}</b>${Lab.ORG[k].info}</div>`).join('')||'<div class="muted">Nothing identified yet.</div>'};idl();
 micro=Lab.microscope($('#mcv'),s,(type,why)=>{if(!type){toast('Too blurry – adjust the focus first','warn');return}if(s.ids[type])return toast(Lab.ORG[type].name+' – already identified');s.ids[type]=1;Sound.discover&&Sound.click();P.stats.ids[type]=1;P.species['m_'+type]=1;run.prog.analyze=1;
  if(type==='cyano'&&s.v.A>40)run.facts.cyano=1;if(type==='bacteria'&&s.v.D>1.2)run.facts.bacteria=1;if(type==='mayfly')run.facts.mayfly=1;
  toast('🔬 Identified: '+Lab.ORG[type].name,'good');if(Object.keys(P.stats.ids).length>=5)unlock('micro');idl();checkDisc();checkAch()});
 $$('.ctrl button').forEach(b=>b.onclick=()=>{$$('.ctrl button').forEach(x=>x.classList.toggle('on',x===b));micro.setZoom(+b.dataset.z)});$('#mfocus').oninput=e=>micro.setFocus(+e.target.value)}
function testPane(s){const p=$('#labPane');const tests=Lab.TESTS[s.kind];p.innerHTML=`<div class="tests">${tests.map(t=>`<button data-id="${t.id}" class="${s.tests[t.id]!=null?'done':''}">${t.name}${s.tests[t.id]!=null?' ✓':''}</button>`).join('')}</div><div id="bench"><div class="insight" style="margin:0">Choose a test. Add the reagent, then match the colour of the tube to the colour chart.</div></div>`;
 p.querySelectorAll('.tests button').forEach(b=>b.onclick=()=>runTest(s,tests.find(t=>t.id===b.dataset.id)))}
function runTest(s,t){let val=s.v[t.key];if(t.id==='do'){const age=S.t-s.t;val=Math.max(0,val-age*0.12)}
 const col=Lab.colorFor(t,val);const b=$('#bench');b.innerHTML=`<div class="bench"><div class="tube"><i id="liq"></i></div><div><h3 style="font-size:18px">${t.name}</h3><p class="muted" style="margin:4px 0 12px">${t.info}</p><div class="lbl">Which colour matches the tube?</div><div class="swatches">${t.scale.map((v,i)=>`<button class="sw" data-i="${i}"><i style="background:${t.colors[i]}"></i>${v} ${t.unit}</button>`).join('')}</div><div id="tres"></div></div></div>`;
 Sound.drip();const liq=$('#liq');setTimeout(()=>{liq.style.height='70%';liq.style.background='#f1f5f9'},50);setTimeout(()=>{liq.style.background=col;Sound.drip()},900);
 $$('.sw').forEach(w=>w.onclick=()=>{const ok=+w.dataset.i===Lab.nearest(t,val);$$('.sw').forEach(x=>x.classList.remove('ok','no'));w.classList.add(ok?'ok':'no');$$('.sw')[Lab.nearest(t,val)].classList.add('ok');
  const first=s.tests[t.id]==null;s.tests[t.id]=val;if(first){P.stats.tests++;if(P.stats.tests>=6)unlock('chemist')}run.prog.analyze=1;
  $('#tres').innerHTML=`<div class="insight ${ok?'g':''}">${ok?'Good match!':'Close – the best match is highlighted in green.'} The meter confirms: <b>${(+val).toFixed(t.unit==='mg/L'&&val<1?3:2)} ${t.unit}</b>.</div>`;
  const map={nitrate:'N',phosphate:'P',toxin:'C',do:'DO'};if(map[t.id]&&s.kind==='water')rec(map[t.id],val,s.zone,'lab');
  const f=run.facts;if(t.id==='phosphate')f.labP=Math.max(f.labP||0,val);if(t.id==='nitrate'){if(s.zone==='farm')f.nitFarm=Math.max(f.nitFarm||0,val);if(s.zone==='center')f.nitCenter=f.nitCenter==null?val:Math.min(f.nitCenter,val)}
  if(t.id==='toxin'&&s.zone==='pipe')f.toxPipe=Math.max(f.toxPipe||0,val);if(t.id==='soilN'&&s.spot==='soil')f.soilN=val;
  $$('.tests button').forEach(x=>{if(x.dataset.id===t.id){x.classList.add('done');if(!x.textContent.includes('✓'))x.textContent+=' ✓'}});checkDisc();checkAch()})}
// ---------------- build
function openBuild(){setMode(null);const render=()=>{const has=k=>!!P.discoveries[k]||run.discThis[k];
 const cards=Object.entries(B).map(([k,b])=>{const locked=b.req&&!has(b.req);const built=S.built[k]&&!b.once;const growing=k==='wetland'?S.wetlandGrow:k==='shore'?S.shoreGrow:null;
  const tag={nature:['n','Nature-based'],tech:['t2','Technology'],policy:['p','Farm policy'],energy:['t2','Energy'],bio:['n','Biology'],instrument:['t2','Instrument']}[b.kind];
  return`<div class="bcard${locked?' locked':''}${built?' done':''}"><div class="t"><i>${b.icon}</i><h4>${b.name}</h4></div><p>${b.desc}</p><div class="meta"><span class="tagc ${tag[0]}">${tag[1]}</span><span class="tagc">💠 ${b.cost}</span>${b.kw?`<span class="tagc">⚡ ${b.kw>0?b.kw+' kW use':Math.abs(b.kw)+' kW solar'}</span>`:''}${growing!=null&&built?`<span class="tagc n">🌱 ${Math.round(growing*100)}% grown</span>`:''}</div>
  ${locked?`<button disabled>🔒 Needs evidence: ${DISC.find(d=>d.id===b.req).title}</button>`:built?`<button disabled>✔ Installed</button>`:`<button data-k="${k}" ${S.credits<b.cost?'disabled':''}>${b.once?'Run':'Build'} · ${b.cost}</button>`}</div>`}).join('');
 modal(`<div class="mhd"><div class="ic">🛠️</div><div><h2>Engineering & solutions</h2><div class="muted">Credits: <b>💠 ${Math.round(S.credits)}</b> · Every discovery earns +40 credits. Some solutions unlock only when you have evidence.</div></div></div>
 <div class="fert"><div><div class="lbl">Farm management</div><h3 style="font-size:17px">Fertiliser applied: <span id="fv">${Math.round(S.fert)}</span> kg/ha per week</h3><input type="range" id="fs" min="0" max="120" step="5" value="${S.fert}"><div class="muted">Less fertiliser means less runoff – but too little lowers the harvest. Crop yield now: <b id="fy">${Math.round(S.yield)}%</b></div></div>
 <div class="insight" style="margin:0">The farmers need a good harvest too. A soil test tells you how much fertiliser the crops really need.</div></div><div class="grid3">${cards}</div>`);
 $('#fs').oninput=e=>{S.fert=+e.target.value;$('#fv').textContent=S.fert;$('#fy').textContent=Math.round(Math.max(0,Math.min(100,40+S.soilFert*0.6+(S.built.precision?8:0))))+'%'};$('#fs').onchange=()=>{S.interventions.push({t:S.t,k:'fert',icon:'🧴'});run.prog.experiment=1};
 $$('.bcard button[data-k]').forEach(b=>b.onclick=()=>{doBuild(b.dataset.k);render()})};render()}
function doBuild(k){const b=B[k];if(S.credits<b.cost)return;S.credits-=b.cost;S.spent+=b.cost;Sound.build();run.prog.experiment=1;run.prog.buildT=run.prog.buildT||S.t;
 if(k==='skimmer'){S.A*=0.55;S.P*=0.85;S.D+=0.6}else if(k==='fish'){S.F+=80}else{S.built[k]=1;if(k==='seagrass')S.SP=Math.min(100,S.SP+15)}
 S.interventions.push({t:S.t,k,icon:b.icon});toast(`${b.icon} ${b.name} ${b.once?'done':'installed'}`,'good');if(k==='solar'||((k==='aerator'||k==='filter')&&S.built.solar)){}checkAch();hud()}
// ---------------- station
function openStation(){setMode(null);const pb=S.power||Sim.powerBalance(S);const wx=[['🌡️',fmt(Sim.airT(S))+' °C','Air temperature'],['💧',Math.round(S.humidity)+' %','Humidity'],['🌬️',fmt(S.wind)+' m/s','Wind'],['☀️',Math.round(Sim.light(S)*100)+' %','Sunlight'],[S.rain?'🌧️':'⛅',S.rain?'Raining':'Dry','Rain']];
 let body=`<div class="mhd"><div class="ic">📈</div><div><h2>Field station</h2><div class="muted">Weather station + lake sensors. Change one thing, then compare before and after.</div></div></div><div class="wx">${wx.map(w=>`<div><span>${w[0]}</span><b>${w[1]}</b><span>${w[2]}</span></div>`).join('')}</div>`;
 if(!S.built.buoy){body+=`<div class="dcard" style="display:flex;gap:16px;align-items:center"><div style="font-size:44px">🛟</div><div style="flex:1"><h4>No lake sensors yet</h4><p>The weather station measures the air. To record oxygen and temperature inside the lake every hour – even at night while you sleep – deploy a monitoring buoy.</p></div><button class="cta" id="dep" ${S.credits<50?'disabled':''}>Deploy buoy · 💠50</button></div>`}
 else body+=`<div class="grid2"><div class="chartbox"><h4>🫧 Dissolved oxygen (mg/L)<span class="muted">dashed = max possible at this temperature</span></h4><canvas id="c1"></canvas></div><div class="chartbox"><h4>🌡️ Water temperature (°C)</h4><canvas id="c2"></canvas></div><div class="chartbox"><h4>🌫️ Turbidity / cloudiness (NTU)</h4><canvas id="c3"></canvas></div><div class="chartbox"><h4>☀️ Sunlight (0–1)</h4><canvas id="c4"></canvas></div></div><div id="cmp"></div>`;
 body+=`<div class="muted" style="margin-top:12px">⚡ Power: ${fmt(pb.use)} kW used · ${fmt(pb.solar)} kW from solar · grid energy so far ${Math.round(S.gridKWh)} kWh. ▲ markers = your interventions.</div>`;
 modal(body);if(!S.built.buoy){const d=$('#dep');if(d)d.onclick=()=>{doBuild('buoy');openStation()};return}
 const since=S.buildDay.buoyT||0;const h=S.hist.filter(x=>x.t>=since);if(h.length<2){$('#cmp').innerHTML='<div class="insight">The buoy is recording. Come back in a few hours to see your graphs.</div>';return}
 const nights=[];for(let d=Math.floor(h[0].t/24);d<=Math.floor(h[h.length-1].t/24);d++){nights.push([d*24-5,d*24+6]);}
 const marks=S.interventions.map(i=>({t:i.t,icon:i.icon}));const o={nights,marks};
 Chart2.draw($('#c1'),[{data:h.map(x=>[x.t,x.DO]),color:'#0ea5e9'},{data:h.map(x=>[x.t,Sim.DOsat(x.T)]),color:'#94a3b8',dash:[5,4],w:1.5}],Object.assign({min:0,max:12,band:[0,5]},o));
 Chart2.draw($('#c2'),[{data:h.map(x=>[x.t,x.T]),color:'#f97316'}],o);Chart2.draw($('#c3'),[{data:h.map(x=>[x.t,x.turb]),color:'#a16207'}],Object.assign({min:0},o));Chart2.draw($('#c4'),[{data:h.map(x=>[x.t,x.L]),color:'#eab308'}],Object.assign({min:0,max:1},o));
 const span=h[h.length-1].t-h[0].t;if(span>=22){const mn=Math.min(...h.slice(-12).map(x=>x.DO)),mx=Math.max(...h.slice(-12).map(x=>x.DO));const nightPts=h.filter(x=>{const hr=x.t%24;return hr<6||hr>=20}),dayPts=h.filter(x=>{const hr=x.t%24;return hr>=12&&hr<=17});
  if(nightPts.length&&dayPts.length){const nm=Math.min(...nightPts.map(x=>x.DO)),dm=Math.max(...dayPts.map(x=>x.DO));if(dm-nm>=1.2){run.facts.sagChart=1;run.facts.nightDO=run.facts.nightDO==null?nm:Math.min(run.facts.nightDO,nm);unlock('night')}rec('DO',h[h.length-1].DO,'center','buoy')}}
 if(run.prog.buildT){run.prog.observe=1;const bt=run.prog.buildT;const before=S.hist.filter(x=>x.t<bt&&x.t>=bt-24),after=S.hist.slice(-12);const av=(a,k)=>a.length?a.reduce((s,x)=>s+x[k],0)/a.length:null;
  if(before.length&&S.t-bt>=12)$('#cmp').innerHTML=`<div class="dcard" style="margin-top:12px"><h4>Before vs after your first intervention</h4><table class="log"><tr><th></th><th>Before (24 h)</th><th>Now (last 24 h)</th></tr>${[['Oxygen (mg/L)','DO',1],['Algae (µg/L)','A',0],['Fish','F',0],['Health','H',0]].map(r=>`<tr><td>${r[0]}</td><td>${fmt(av(before,r[1]),r[2])}</td><td><b>${fmt(av(after,r[1]),r[2])}</b></td></tr>`).join('')}</table></div>`}
 checkDisc();checkAch()}
// ---------------- journal
function openJournal(){setMode(null);let tab='disc';const r=()=>{let body='';
 if(tab==='disc')body=`<div class="grid3">${DISC.map(d=>{const got=P.discoveries[d.id]||run.discThis[d.id];return got?`<div class="dcard"><div style="font-size:30px">${d.icon}</div><h4>${d.title}</h4><p>${d.text}</p></div>`:`<div class="dcard lock"><div style="font-size:30px">❔</div><h4>Undiscovered</h4><p>🔎 ${d.hint}</p></div>`}).join('')}</div>`;
 else if(tab==='log')body=run.log.length?`<table class="log"><tr><th>When</th><th>Where</th><th>Measurement</th><th>Value</th><th>Tool</th></tr>${run.log.slice(-60).reverse().map(l=>`<tr><td>Day ${l.d}, ${String(l.h).padStart(2,'0')}:00</td><td>${l.zone}</td><td>${l.p}</td><td><b>${l.v}</b> ${l.u}</td><td>${l.src}</td></tr>`).join('')}</table>`:'<div class="muted">No measurements yet.</div>';
 else{const list=Sim.SPECIES.map(sp=>({n:sp.name,i:sp.icon,got:P.species[sp.id]})).concat(Object.entries(Lab.ORG).map(([k,o])=>({n:o.name+' (microscope)',i:'🔬',got:P.species['m_'+k]})));body=`<div class="grid3">${list.map(x=>`<div class="dcard ${x.got?'':'lock'}"><div style="font-size:26px">${x.got?x.i:'❔'}</div><h4>${x.got?x.n:'Not yet seen'}</h4></div>`).join('')}</div>`}
 modal(`<div class="mhd"><div class="ic">📓</div><div><h2>Field journal</h2><div class="muted">${Object.keys(P.discoveries).length}/${DISC.length} discoveries · ${run.log.length} measurements</div></div></div><div class="tabs">${[['disc','💡 Discoveries'],['log','📋 Readings log'],['sp','🐾 Species']].map(t=>`<button data-t="${t[0]}" class="${tab===t[0]?'on':''}">${t[1]}</button>`).join('')}</div>${body}`);
 $$('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;r()})};r()}
// ---------------- mission
function openMission(){setMode(null);const pr=run.prog;const k=run.known;
 const steps=[['notice','Notice','Observe the lake with your scanner.'],['investigate','Investigate','Collect samples from different places.'],['analyze','Analyse','Test samples and use the microscope.'],['experiment','Experiment','Build a solution or change the farm plan.'],['observe','Observe','Compare before and after at the station.'],['restore','Restore','Keep the lake healthy for 3 days in a row.']];
 pr.restore=S.restored?1:0;const nightMin=S.built.buoy?S.lastNightMin:null;
 const crit=[['🫧 Night-time oxygen ≥ 5 mg/L',nightMin,v=>v>=5,'deploy a buoy',1],['🟢 Algae < 30 µg/L',k.A&&k.A.v,v=>v<30,'scan the water',0],['🐟 Fish ≥ 150',k.F&&k.F.v,v=>v>=150,'scan lake plants & fish',0],['☣️ Toxins < 0.15',k.C&&k.C.v,v=>v<0.15,'test a sample',2],['🌫️ Turbidity < 25 NTU',k.turb&&k.turb.v,v=>v<25,'scan the water',0]];
 const canFinish=S.restored||S.day>=8;
 modal(`<div class="mhd"><div class="ic">🎯</div><div><h2>${S.title}</h2><div class="muted">Day ${S.day} of ${S.days} · Healthy days in a row: ${S.healthyStreak}/3</div></div></div><div class="grid2"><div><div class="lbl">Scientific method</div><div class="steps">${steps.map((s,i)=>`<div class="step ${pr[s[0]]?'ok':''}"><i>${pr[s[0]]?'✓':i+1}</i><div><b>${s[1]}</b><span>${s[2]}</span></div></div>`).join('')}</div></div>
 <div><div class="lbl">Restoration targets (from your latest measurements)</div>${crit.map(c=>`<div class="crit ${c[1]!=null&&c[2](c[1])?'ok':''}"><span>${c[0]}</span><b>${c[1]==null?'<span class="muted">'+c[3]+'</span>':fmt(c[1],c[4])}</b></div>`).join('')}
 <div class="insight">Your score: 🌿 ecosystem recovery (400) + 🔎 discoveries (300) + 💡 innovation (150) + ♻️ resource efficiency (150). Time spent playing does not add points – smart, evidence-based solutions do.</div>
 <button class="cta wide" id="fin" ${canFinish?'':'disabled'} style="margin-top:10px">${S.restored?'💙 Submit restored lake':'Finish mission & get score'}</button>${canFinish?'':'<div class="muted" style="margin-top:6px">You can finish from day 8, or as soon as the lake is restored.</div>'}</div></div>`);
 const f=$('#fin');if(f)f.onclick=()=>finish()}
async function finish(){S.ended=true;const sc=Sim.scoreFor(S,S.discPts);const dk=dailyKey();let bonus=0;
 if(run.mode==='daily'&&!P.dailyDone[dk]){P.dailyDone[dk]=1;bonus=150;unlock('daily')}if(run.mode==='weekly')unlock('champ');if(S.restored){unlock('restored');if(S.spent<400)unlock('efficient')}
 if(['wetland','shore','seagrass'].filter(k=>S.built[k]).length>=3)unlock('nature');
 const xp=Math.round(sc.total/4)+bonus;P.xp+=xp;P.best[run.board]=Math.max(P.best[run.board]||0,sc.total);if(P.saves)delete P.saves[run.mode];Store.save(P);
 const entry={board:run.board,pid:P.id,name:P.name,avatar:P.avatar,country:P.country||'XX',school:P.school||'',team:P.team||'',score:sc.total,parts:sc,day:S.day,restored:S.restored,date:Date.now()};await Store.submit(entry);Sound.win();
 const bar=(n,v,m,c)=>`<div class="sbar"><div><span>${n}</span><span>${v} / ${m}</span></div><div class="bar"><i style="width:${v/m*100}%;background:${c}"></i></div></div>`;
 modal(`<div class="mhd"><div class="ic">${S.restored?'💙':'📊'}</div><div><h2>${S.restored?'Lake restored!':'Mission report'}</h2><div class="muted">${S.title} · finished on day ${S.day}</div></div></div>
 <div class="score"><div style="text-align:center"><div class="total">${sc.total}</div><div class="muted">out of 1000</div><div class="rew"><span>+${xp} XP</span>${bonus?'<span>🎁 Daily reward +150</span>':''}<span>${Store.rank(P.xp).name}</span></div></div>
 <div>${bar('🌿 Ecosystem recovery',sc.recovery,400,'#22c55e')}${bar('🔎 Scientific discovery',sc.discovery,300,'#0ea5e9')}${bar('💡 Innovation (root causes & nature)',sc.innovation,150,'#8b5cf6')}${bar('♻️ Resource efficiency',sc.efficiency,150,'#f59e0b')}</div></div>
 <div class="insight">${S.restored?'You found the causes and fixed them at the source. ':'Tip: the strongest scores come from treating the causes (nutrients, toxins, erosion), not only the symptoms. '}Spent 💠${Math.round(S.spent)} · grid energy ${Math.round(S.gridKWh)} kWh · biodiversity ${S.biodiversity}%.</div>
 <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap"><button class="cta" id="rb">🏆 See leaderboard</button><button class="cta" id="rh" style="background:#0f172a">Back to the planet</button></div>`,()=>{inGame=false;showHub()});
 $('#rb').onclick=()=>openBoard(run.board);$('#rh').onclick=()=>{closeModal()}}
// ---------------- leaderboard
const botCache={};
function bots(board){if(botCache[board])return botCache[board];const key=board==='rescue'?'rescue':board;const scn=board==='rescue'?null:scnFor(board);
 const strategies=[['Quick-fix bot',[[2,'aerator'],[3,'skimmer']],25],['Nature bot',[[2,'wetland'],[2,'shore'],[3,'fert50'],[8,'seagrass']],75],['Engineer bot',[[2,'buoy'],[3,'filter'],[3,'treatment'],[4,'aerator'],[4,'solar']],75]];
 const out=strategies.map(([name,acts,disc])=>{const s=Sim.create({scenario:scn,seedKey:key});s.discPts=disc;const done={};for(let h=0;h<30*24;h++){acts.forEach(([d,k],i)=>{if(s.day===d&&s.hour===8&&!done[i]){done[i]=1;if(k==='fert50'){s.fert=50;return}const b=B[k];s.credits-=b.cost;s.spent+=b.cost;if(k==='skimmer'){s.A*=0.55}else s.built[k]=1;if(k==='seagrass')s.SP+=15}});Sim.step(s)}
  const sc=Sim.scoreFor(s,disc);return{name,avatar:'bot',school:'NEXUS AI rivals',score:sc.total,parts:sc,bot:true}});return botCache[board]=out}
async function openBoard(focus){const wk='week-'+weeklyKey(),dk='daily-'+dailyKey();let tab=focus&&focus.startsWith('daily')?'daily':focus==='rescue'?'rescue':'weekly';
 const r=async()=>{const board=tab==='weekly'?wk:tab==='daily'?dk:tab==='rescue'?'rescue':wk;let rows='';const be=Store.board();
  if(tab==='countries'||tab==='schools'||tab==='teams'){const all=(await Store.list(wk)).concat(await Store.list('rescue'));const best={};all.forEach(e=>{const k=e.pid+'|'+e.board;if(!best[k]||best[k].score<e.score)best[k]=e});
   const g={};Object.values(best).forEach(e=>{const key=tab==='countries'?(e.country&&e.country!=='XX'?e.country:null):tab==='schools'?e.school:e.team;if(!key)return;(g[key]=g[key]||[]).push(e.score)});
   const list=Object.entries(g).map(([n,a])=>({n,c:a.length,s:Math.round(a.sort((x,y)=>y-x).slice(0,5).reduce((s,x)=>s+x,0)/Math.min(5,a.length))})).sort((a,b)=>b.s-a.s);
   rows=list.length?list.map((x,i)=>`<tr class="${x.n===(tab==='countries'?P.country:tab==='schools'?P.school:P.team)?'me':''}"><td class="rk">${i+1}</td><td>${tab==='countries'?flag(x.n)+' <b>'+countryName(x.n)+'</b>':(tab==='schools'?'🏫':'👥')+' <b>'+x.n+'</b>'}</td><td class="muted">${x.c} explorer${x.c>1?'s':''}</td><td class="sc">${x.s}</td></tr>`).join(''):`<tr><td colspan="4" class="muted">No ${tab} scores yet. ${tab==='countries'?'Finish a mission to put your country on the board.':'Add a '+(tab==='teams'?'team':'school')+' in ✏️ Edit profile (optional) to compete this way.'}</td></tr>`;
   rows=`<div class="insight" style="margin-top:0">${tab==='countries'?'Country score = average of its top 5 explorers (Lake Rescue + this week’s championship).':tab==='schools'?'School score = average of its top 5 explorers. Schools are optional – players add them in their profile.':'Team score = average of the top 5 team members.'}</div><table class="lb">${rows}</table>`}
  else{const list=(await Store.list(board));const best={};list.forEach(e=>{if(!best[e.pid]||best[e.pid].score<e.score)best[e.pid]=e});const all=Object.values(best).concat(bots(board)).sort((a,b)=>b.score-a.score);
   rows=`<table class="lb">${all.map((e,i)=>`<tr class="${e.pid===P.id?'me':''} ${e.bot?'ai':''}"><td class="rk">${i+1}</td><td>${e.bot?'🤖':avEmoji(e.avatar)} <b>${e.name}</b><div class="muted">${e.bot?e.school:where(e)+(e.school?' · '+e.school:'')}${e.team?' · '+e.team:''}</div></td><td class="muted" title="recovery / discovery / innovation / efficiency">🌿${e.parts.recovery} 🔎${e.parts.discovery} 💡${e.parts.innovation} ♻️${e.parts.efficiency}</td><td class="sc">${e.score}</td></tr>`).join('')}</table>`}
  modal(`<div class="mhd"><div class="ic">🏆</div><div><h2>Leaderboards</h2><div class="muted">Every player in a challenge starts from exactly the same lake. Scores reward evidence, root-cause solutions and efficiency – not hours played.</div></div></div>
  <div class="tabs">${[['weekly','🏆 Weekly championship'],['daily','📅 Today'],['rescue','🏞️ Lake Rescue'],['countries','🌍 Countries'],['schools','🏫 Schools'],['teams','👥 Teams']].map(t=>`<button data-t="${t[0]}" class="${tab===t[0]?'on':''}">${t[1]}</button>`).join('')}<span class="spacer"></span><span class="chip">${be.name==='Online'?'🌐 Online':'💾 Saved on this device'}</span></div>${rows}
  <div class="muted" style="margin-top:10px">🤖 AI rivals really play the same lake with fixed strategies (quick fixes, nature-based, engineering) so you can compare your thinking.</div>`,()=>{if(S&&S.ended){inGame=false;showHub()}});
  $$('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;r()})};r()}
// ---------------- discoveries & achievements
function checkDisc(){for(const d of DISC){if(run.discThis[d.id])continue;let ok=false;if(d.id==='renewable')ok=S.built.solar&&(S.built.aerator||S.built.filter||S.built.buoy)&&Sim.light(S)>0.2;else ok=d.check(run.facts);
  if(ok){run.discThis[d.id]=1;S.discPts=Math.min(300,(S.discPts||0)+25);S.credits+=40;const isNew=!P.discoveries[d.id];P.discoveries[d.id]=1;P.xp+=isNew?50:10;Store.save(P);discoveryCard(d,isNew);if(d.id==='renewable')unlock('green');
   if(run.discThis.nonPoint&&run.discThis.pointSource)unlock('detective');break}}}
let discOpen=false;function discoveryCard(d,isNew){Sound.discover();discOpen=true;const o=el('div','modal disc',`<div class="mwin glass" style="max-width:560px"><div class="discmodal"><div class="lbl" style="color:#0ea5e9">💡 Discovery</div><div class="big">${d.icon}</div><h2>${d.title}</h2><p>${d.text}</p><div class="rew"><span>+25 discovery points</span><span>+40 💠 credits</span><span>+${isNew?50:10} XP</span></div><button class="cta" id="dOk">Continue</button></div></div>`);o.style.zIndex=26;document.body.appendChild(o);
 o.querySelector('#dOk').onclick=()=>{o.remove();discOpen=false;setTimeout(checkDisc,300);if(inGame)hud()}}
function unlock(id){if(!P||P.achievements[id])return;P.achievements[id]=Date.now();Store.save(P);const a=Store.ACH.find(x=>x.id===id);if(a)toast(`${a.icon} Achievement: ${a.name}`,'good')}
function checkAch(){}
// ---------------- step events & HUD
let lastDay=1;function afterStep(){if(S.events.length){const e=S.events.shift();if(e.type==='fishkill'){toast('⚠️ Dead fish are floating near the shore. Something is wrong with the water.','warn');run.prog.notice=1}if(e.type==='restored'){Sound.win();toast('💙 Lake Amal has been healthy for 3 days – open Mission to submit!','good');run.prog.restore=1}}
 if(S.built.buoy&&!S.buildDay.buoyT)S.buildDay.buoyT=S.t;if(S.day!==lastDay){lastDay=S.day;saveRun();if(S.day>S.days&&!S.ended){setSpeed(0);finish()}}
 if(S.built.solar&&(S.built.aerator||S.built.filter)&&!run.discThis.renewable&&S.hour===12)checkDisc();if(run.discThis.nonPoint&&!run.facts.heron&&S.present&&S.present.some(x=>x.id==='heron')){}}
function clock(){return String(S.hour).padStart(2,'0')+':'+String(Math.floor((S._frac||0)*60)).padStart(2,'0')}
function hud(){if(!S)return;$('#gClock').textContent=`Day ${S.day}/${S.days} · ${clock()} ${S.hour<6||S.hour>=19?'🌙':'☀️'}${S.rain?' 🌧️':''}`;$('#gCredits').textContent=Math.round(S.credits);const pb=S.power||{use:0,solar:0};$('#gPower').textContent=`${fmt(pb.use)} kW${pb.solar>0.05?' · ☀️'+fmt(pb.solar):''}`;
 const h=Math.round(S.health);$('#hVal').textContent=h;const ring=$('#hRing');ring.style.strokeDashoffset=207*(1-h/100);ring.style.stroke=h>70?'#22c55e':h>45?'#f59e0b':'#ef4444';$('#hState').textContent=h>80?'Thriving':h>66?'Healthy':h>50?'Under stress':h>35?'Unhealthy':'Critical';
 const live={DO:S.DO,T:S.T,turb:S.turb};const rows=Object.entries(PARAMS).map(([k,p])=>{let v=null,age='not measured',isLive=false;if(S.built.buoy&&live[k]!=null){v=live[k];isLive=true;age='buoy sensor'}else if(run.known[k]){v=run.known[k].v;const a=S.t-run.known[k].t;age=a<1?'just now':a<24?a+' h ago':Math.floor(a/24)+' d ago'}
  const G=GAUGE[k];const pct=v==null?0:Math.max(0,Math.min(100,(v-G[0])/(G[1]-G[0])*100));return`<div class="mrow"><span class="ic">${p.i}</span><span class="nm">${p.n}<span class="ag">${age}</span></span><span class="vl ${v==null?'unk':p.q(v)}">${v==null?'—':fmt(v,p.d)+' <small>'+p.u+'</small>'}${isLive?'<span class="live">LIVE</span>':''}</span>${v==null?'':`<div class="gauge ${G[2]?'hi':'lo'}"><i style="left:${pct}%"></i></div>`}</div>`}).join('');$('#monRows').innerHTML=rows;
 $('#ticker').innerHTML=nextHint();$$('#dock button').forEach(b=>b.classList.remove('ping'));const pingT=!run.prog.notice?'scan':!run.prog.investigate?'sample':!run.prog.analyze?'lab':!run.prog.experiment?'build':null;if(pingT&&!mode&&!modalOpen)$(`#dock button[data-tool="${pingT}"]`).classList.add('ping')}
function nextHint(){const p=run.prog,d=run.discThis;if(S.restored)return'💙 Lake restored! Open 🎯 Mission to submit your score.';
 if(!p.notice)return'📡 Turn on the scanner and tap the lake to take your first readings.';if(!p.investigate)return'🧪 Collect water samples from different places – farm inlet, town drain and lake centre.';
 if(!p.analyze)return'🔬 Open the lab: look through the microscope and run the test kit on your samples.';if(!S.built.buoy&&S.day>=2)return'🛟 Tip: deploy a monitoring buoy (Station) to record oxygen day and night.';
 if(!(d.nonPoint||d.eutrophication))return'🕵️ Where do the nutrients come from? Compare nitrate at the farm inlet and the lake centre.';if(!d.pointSource)return'🕵️ Fish are dying near the town drain… test water from the pipe for toxins.';
 if(!p.experiment)return'🛠️ You have evidence. Open Build and fix the causes – not only the symptoms.';if(!p.observe)return'📈 Use the station to compare oxygen before and after your solution.';
 return S.lastNightMin<5?'🌙 Night-time oxygen is still low. What else is using up oxygen?':'👀 Keep watching: the lake must stay healthy for 3 days in a row.'}
// ---------------- UI helpers
function show(id){['intro','hub','game'].forEach(x=>$('#'+x).classList.toggle('hidden',x!==id));$('#scanPanel').classList.add('hidden')}
let onClose=null;function modal(html,close){$('#scanPanel').classList.add('hidden');$('#mBody').innerHTML=html;$('#modal').classList.remove('hidden');modalOpen=true;if(close!==undefined)onClose=close}
function closeModal(){$('#modal').classList.add('hidden');modalOpen=false;if(micro){micro.stop();micro=null}const f=onClose;onClose=null;if(f)f();if(inGame)hud()}
$('#mClose').onclick=()=>{Sound.click();closeModal()};$('#modal').onclick=e=>{if(e.target.id==='modal')closeModal()};
function toast(t,c=''){const d=el('div','toast '+c,t);$('#toasts').appendChild(d);setTimeout(()=>{d.style.opacity=0;d.style.transition='opacity .4s'},3200);setTimeout(()=>d.remove(),3700)}
const keys={};const KMAP={w:[0,1],arrowup:[0,1],s:[0,-1],arrowdown:[0,-1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
function applyKeys(){let x=0,z=0;for(const k in keys)if(keys[k]&&KMAP[k]){x+=KMAP[k][0];z+=KMAP[k][1]}World.input.x=x+joy.x;World.input.z=z+joy.z;World.input.run=!!keys.shift}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!inGame||modalOpen||discOpen||e.target.tagName==='INPUT')return;
 if(KMAP[k]||k==='shift'){keys[k]=true;applyKeys();e.preventDefault();return}
 if(k==='escape')setMode(null);if(k==='1')setMode(mode==='scan'?null:'scan');if(k==='2')setMode(mode==='sample'?null:'sample');if(k==='e'||k==='enter')interact();if(k===' '){e.preventDefault();setSpeed(speed?0:1)}});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(keys[k]){keys[k]=false;applyKeys()}});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;applyKeys()});
function interact(){const id=World.near;if(!id||busy)return;if(id==='lab')return openLab();if(id==='station')return openStation();if(mode==='sample')doSample(id);else doScan(id)}
// touch joystick
const joy={x:0,z:0};(function(){const pad=$('#joy'),knob=$('#joy i');let pid=null,cx=0,cy=0;
 pad.addEventListener("pointerdown",e=>{pid=e.pointerId;try{pad.setPointerCapture(pid)}catch(_){}const r=pad.getBoundingClientRect();cx=r.left+r.width/2;cy=r.top+r.height/2;mv(e)});
 const mv=e=>{if(e.pointerId!==pid)return;let dx=e.clientX-cx,dy=e.clientY-cy;const d=Math.hypot(dx,dy),m=42;if(d>m){dx*=m/d;dy*=m/d}knob.style.transform=`translate(${dx}px,${dy}px)`;joy.x=dx/m;joy.z=-dy/m;applyKeys()};
 pad.addEventListener('pointermove',mv);const end=e=>{if(e.pointerId!==pid)return;pid=null;joy.x=joy.z=0;knob.style.transform='';applyKeys()};pad.addEventListener('pointerup',end);pad.addEventListener('pointercancel',end);
 $('#actBtn').onclick=()=>interact()})();
let lastNear='';function nearHint(){const id=World.near,el2=$('#nearHint');const txt=id?(id==='lab'?'Open the science lab':id==='station'?'Open the field station':(mode==='sample'?'Collect a sample: ':'Scan: ')+World.hot[id].label):'';
 if(txt===lastNear)return;lastNear=txt;if(!id){el2.classList.add('hidden');$('#actBtn').classList.add('off');return}el2.innerHTML=`<kbd>E</kbd> ${World.hot[id].icon} ${txt}`;el2.classList.remove('hidden');$('#actBtn').classList.remove('off');$('#actBtn').textContent=id==='lab'?'🔬':id==='station'?'📈':mode==='sample'?'🧪':'📡'}
addEventListener('beforeunload',saveRun);
window.NEXUS={get S(){return S},get run(){return run},startMission,finish,openBoard};
})();
