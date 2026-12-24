// league trends and the costliest decisions: finished seasons from history.json, this season from weeks/
const fs=require('fs'),H=JSON.parse(fs.readFileSync('scripts/history.json')),{season,weeks}=JSON.parse(fs.readFileSync('season.json'));
const R=weeks.flatMap(w=>JSON.parse(fs.readFileSync(`weeks/${w}.json`))).filter(r=>r.k==='4');
const Y={n:0,go:0,conv:0,b:Array.from({length:6},()=>[0,0]),d:Array.from({length:6},()=>[0,0])},W=[],C={go:0,fg:1,punt:2};
for(const r of R){const g=r.ch==='go',ok=r.ok===true||r.ok===1,e=r.e;Y.n++;Y.go+=g;Y.conv+=g&&ok;const d=Y.d[Math.min(r.ytg,6)-1];d[0]+=g;d[1]++;
 if(r.wp>.03&&r.wp<.97){const b=Y.b[e>=.04?0:e>=.02?1:e>=.01?2:e>0?3:e>-.02?4:5];b[0]+=g;b[1]++}
 if(g){const c=H.conv[Math.min(r.ytg,11)]??=[0,0];c[0]+=ok;c[1]++}if(r.ch==='fg'){const c=H.fg[Math.min(Math.floor((r.yl+18)/5)*5,60)]??=[0,0];c[0]+=ok;c[1]++}
 if(r.cost>=.03)W.push([season,r.w,r.tm,r.op,r.q,r.t,r.ytg,r.yl,r.sd,C[r.ch],+ok,+(r.cost*100).toFixed(1),Math.round(r.wp*100),...(r.fin||[null,null]),r.pt,r.dt,r.spread,r.total,r.home,+r.out,+r.recv])}
H.years[season]=Y;H.worst=H.worst.concat(W).sort((a,b)=>b[11]-a[11]);
fs.writeFileSync('league.json',JSON.stringify({season,week:Math.max(...weeks),...H}));console.log('league',Object.keys(H.years).length,'seasons',H.worst.length,'costly calls');
