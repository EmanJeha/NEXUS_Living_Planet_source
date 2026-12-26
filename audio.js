/* NEXUS – procedural sound (Web Audio): ambience, birds, frogs and interface sounds */
(function(){const A={on:true};let ac,master,amb,ambGain;
function ctx(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0.7;master.connect(ac.destination)}if(ac.state==='suspended')ac.resume();return ac}
function tone(f,d,type='sine',v=.15,when=0,slide){if(!A.on)return;const c=ctx();const t=c.currentTime+when,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+0.05)}
A.click=()=>tone(880,0.05,'triangle',0.06);A.scan=()=>{tone(400,0.7,'sine',0.08,0,1600);tone(1200,0.15,'triangle',0.05,0.7)};A.sample=()=>{tone(300,0.12,'sine',0.1);tone(520,0.18,'sine',0.08,0.08)};
A.discover=()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,0.35,'triangle',0.09,i*0.09));A.build=()=>{tone(120,0.3,'sawtooth',0.07);tone(240,0.25,'square',0.04,0.12);tone(660,0.3,'triangle',0.07,0.3)};
A.error=()=>{tone(220,0.2,'square',0.05);tone(165,0.25,'square',0.05,0.12)};A.drip=()=>tone(1400,0.12,'sine',0.08,0,500);A.win=()=>[392,523,659,784,1047].forEach((f,i)=>tone(f,0.5,'triangle',0.1,i*0.14));
A.startAmbience=()=>{if(amb||!A.on)return;const c=ctx();const len=c.sampleRate*3,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);let last=0;for(let i=0;i<len;i++){last=(last+0.02*(Math.random()*2-1))/1.02;d[i]=last*3}
 amb=c.createBufferSource();amb.buffer=buf;amb.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=900;ambGain=c.createGain();ambGain.gain.value=0.25;amb.connect(f);f.connect(ambGain);ambGain.connect(master);amb.start()};
A.tick=(s,dt)=>{if(!A.on||!ac||!s)return;const night=s.hour<6||s.hour>=19;const bio=s.biodiversity||0;
 if(!night&&Math.random()<dt*bio/120){const f=rnd(2200,3600);for(let i=0;i<3;i++)tone(f*(1+i*0.06),0.07,'sine',0.025,i*0.09,f*1.3)}
 if(night&&s.present&&s.present.some(x=>x.id==='frog')&&Math.random()<dt*0.5){tone(140,0.18,'square',0.03,0,110);tone(150,0.18,'square',0.025,0.22,115)}
 if(night&&Math.random()<dt*0.3)tone(4200,0.05,'sine',0.008)};
function rnd(a,b){return a+Math.random()*(b-a)}
A.setOn=v=>{A.on=v;if(master)master.gain.value=v?0.7:0};window.Sound=A;})();
