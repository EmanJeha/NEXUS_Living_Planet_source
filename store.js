/* NEXUS – persistent profile, achievements, daily/weekly keys and leaderboard service.
   The leaderboard works offline on one device (LocalAdapter). To share scores between devices and schools,
   set window.NEXUS_CONFIG.leaderboardEndpoint to a REST endpoint (see README.md) and RemoteAdapter is used. */
(function(){'use strict';
const KEY='nexus_profile_v1',LB='nexus_leaderboard_v1';
const RANKS=[[0,'Cadet Explorer'],[300,'Field Scientist'],[900,'Senior Scientist'],[1800,'Lead Explorer'],[3200,'Planet Guardian'],[5200,'Nexus Legend']];
const ACH=[{id:'firstScan',icon:'📡',name:'First reading',desc:'Use the scanner for the first time.'},{id:'sampler',icon:'🧫',name:'Sample collector',desc:'Collect 5 samples.'},{id:'micro',icon:'🔬',name:'Microscopist',desc:'Identify 5 different micro-organisms.'},
 {id:'chemist',icon:'⚗️',name:'Lab chemist',desc:'Run 6 chemical tests.'},{id:'night',icon:'🌙',name:'Night watcher',desc:'Measure oxygen at night.'},{id:'detective',icon:'🕵️',name:'Pollution detective',desc:'Find both the farm and the town pollution sources.'},
 {id:'green',icon:'🔆',name:'Clean power',desc:'Run equipment on solar power.'},{id:'nature',icon:'🌾',name:'Nature engineer',desc:'Use three nature-based solutions in one mission.'},{id:'restored',icon:'💙',name:'Lake restored',desc:'Restore Lake Amal.'},
 {id:'efficient',icon:'♻️',name:'Efficient scientist',desc:'Restore the lake spending under 400 credits.'},{id:'heron',icon:'🦩',name:'Top of the food chain',desc:'Bring the grey heron back.'},{id:'streak3',icon:'🔥',name:'3-day streak',desc:'Play on 3 days in a row.'},{id:'daily',icon:'📅',name:'Daily phenomenon',desc:'Complete a daily phenomenon.'},{id:'champ',icon:'🏆',name:'Championship entry',desc:'Submit a weekly championship score.'}];
function dkey(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function wkey(d=new Date()){const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const day=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-day);const y=new Date(Date.UTC(t.getUTCFullYear(),0,1));const w=Math.ceil(((t-y)/864e5+1)/7);return t.getUTCFullYear()+'-W'+String(w).padStart(2,'0')}
const S={RANKS,ACH,dkey,wkey};
S.load=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}};
S.save=p=>{try{localStorage.setItem(KEY,JSON.stringify(p))}catch(e){}};
S.newProfile=(o)=>({id:'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:o.name,avatar:o.avatar,country:o.country||'XX',school:o.school||'',team:o.team||'',xp:0,discoveries:{},achievements:{},species:{},best:{},stats:{scans:0,samples:0,tests:0,ids:{}},streak:0,lastPlay:null,dailyDone:{},created:Date.now()});
S.rank=xp=>{let r=RANKS[0],next=null;for(let i=0;i<RANKS.length;i++){if(xp>=RANKS[i][0])r=RANKS[i];else{next=RANKS[i];break}}return{name:r[1],min:r[0],next:next?next[0]:null,level:RANKS.indexOf(r)+1}};
S.touchStreak=p=>{const today=dkey();if(p.lastPlay===today)return;const y=new Date();y.setDate(y.getDate()-1);p.streak=(p.lastPlay===dkey(y))?p.streak+1:1;p.lastPlay=today};
// ---------- leaderboard service
const Local={name:'This device',async submit(e){const all=Local._all();all.push(e);localStorage.setItem(LB,JSON.stringify(all.slice(-500)));return true},async list(board){return Local._all().filter(e=>e.board===board)},_all(){try{return JSON.parse(localStorage.getItem(LB))||[]}catch(e){return[]}}};
const Remote=(url)=>({name:'Online',async submit(e){const r=await fetch(url+'/scores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(e)});return r.ok},async list(board){const r=await fetch(url+'/scores?board='+encodeURIComponent(board));return r.ok?r.json():[]}});
S.board=()=>{const cfg=window.NEXUS_CONFIG||{};return cfg.leaderboardEndpoint?Remote(cfg.leaderboardEndpoint):Local};
S.submit=async e=>{try{return await S.board().submit(e)}catch(err){await Local.submit(e);return false}};
S.list=async b=>{try{return await S.board().list(b)}catch(err){return Local.list(b)}};
window.Store=S;})();
