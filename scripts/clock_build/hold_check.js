globalThis.window=globalThis;const R='/home/claude/tt/';require(R+'model.js');require(R+'engine.js');const H=require('/tmp/hold_v.js'),fs=require('fs');H.data=JSON.parse(fs.readFileSync(R+'hold.json'));
const I=+process.argv[2],L=fs.readFileSync('hv.csv','utf8').trim().split('\n'),K=L[0].split(',');const rows=L.slice(1).map((l,i)=>{const v=l.split(','),r={i};K.forEach((k,j)=>r[k]=isNaN(+v[j])?v[j]:+v[j]);return r});
const G={};for(const r of rows)(G[r.gid]||=[]).push(r);const ids=Object.keys(G).sort((a,b)=>(b.startsWith('2026')-a.startsWith('2026'))||(a.length?((parseInt(a.slice(5,7))*7919+a.charCodeAt(8)*31+a.charCodeAt(9)*17)%101)-((parseInt(b.slice(5,7))*7919+b.charCodeAt(8)*31+b.charCodeAt(9)*17)%101):0));
fs.writeFileSync(`hv${I}.csv`,'');const t0=Date.now();let c=0;
for(let q=I;q<ids.length;q+=2){const C={};for(const r of G[ids[q]].sort((a,b)=>a.t-b.t)){const y=Math.round(r.y*2)/2,k=[r.tm,r.sd,y,r.sd>0?0:r.n].join();const h=C[k]||=H.hold({...r,y});const a=h.play('r',r.t,r.yl,r.dn,r.ytg,r.n,r.m),b=h.play('p',r.t,r.yl,r.dn,r.ytg,r.n,r.m);fs.appendFileSync(`hv${I}.csv`,[r.i,a.toFixed(5),b.toFixed(5),H.usual(r.t,r.yl,r.dn,r.ytg,r.sd,r.m).toFixed(3)].join()+'\n');c++}
 if(q%40<2)console.log(I,q,c,((Date.now()-t0)/1000|0)+'s')}
console.log('done')
