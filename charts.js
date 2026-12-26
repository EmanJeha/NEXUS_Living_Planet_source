/* NEXUS – lightweight canvas line charts */
(function(){window.Chart2={draw(cv,series,o={}){const g=cv.getContext('2d');const dpr=Math.min(2,devicePixelRatio||1);const W=cv.clientWidth,H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;g.scale(dpr,dpr);g.clearRect(0,0,W,H);
 const pad={l:36,r:10,t:10,b:20};const all=series.flatMap(s=>s.data.map(p=>p[1]));let lo=o.min!=null?o.min:Math.min(...all),hi=o.max!=null?o.max:Math.max(...all);if(!isFinite(lo)){lo=0;hi=1}if(hi-lo<1e-6)hi=lo+1;
 const xs=series[0]?series[0].data.map(p=>p[0]):[];const x0=xs[0]||0,x1=xs[xs.length-1]||1;const X=x=>pad.l+(x-x0)/Math.max(1,x1-x0)*(W-pad.l-pad.r),Y=y=>pad.t+(1-(y-lo)/(hi-lo))*(H-pad.t-pad.b);
 g.font='11px system-ui';g.fillStyle='#94a3b8';g.strokeStyle='rgba(148,163,184,.25)';g.lineWidth=1;for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;const y=Y(v);g.beginPath();g.moveTo(pad.l,y);g.lineTo(W-pad.r,y);g.stroke();g.fillText(v.toFixed(hi-lo<5?1:0),4,y+4)}
 if(o.nights)o.nights.forEach(([a,b])=>{g.fillStyle='rgba(30,41,59,.07)';g.fillRect(X(a),pad.t,X(b)-X(a),H-pad.t-pad.b)});
 if(o.band){g.fillStyle='rgba(239,68,68,.08)';g.fillRect(pad.l,Y(o.band[1]),W-pad.l-pad.r,Y(o.band[0])-Y(o.band[1]))}
 if(o.marks)o.marks.forEach(m=>{if(m.t<x0)return;const x=X(m.t);g.strokeStyle='#f59e0b';g.setLineDash([4,3]);g.beginPath();g.moveTo(x,pad.t);g.lineTo(x,H-pad.b);g.stroke();g.setLineDash([]);g.fillStyle='#b45309';g.fillText(m.icon||'▲',x-6,pad.t+11)});
 series.forEach(s=>{g.strokeStyle=s.color;g.lineWidth=s.w||2.2;g.setLineDash(s.dash||[]);g.beginPath();s.data.forEach((p,i)=>{const x=X(p[0]),y=Y(p[1]);i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();g.setLineDash([])});
 g.fillStyle='#94a3b8';if(xs.length){const d0=Math.floor(x0/24)+1,d1=Math.floor(x1/24)+1;for(let d=d0;d<=d1;d++){const x=X((d-1)*24);if(x>=pad.l)g.fillText('Day '+d,x+2,H-5)}}}}})();
