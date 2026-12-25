// Prices what scripts/timeouts.py found. Writes timeouts.json for the timeouts page, the team pages and Live
globalThis.window=globalThis;require('../model.js');require('../engine.js');const fs=require('fs'),X=require('../timeout.js');X.data=JSON.parse(fs.readFileSync('timeout_value.json'));
const D=JSON.parse(fs.readFileSync('data/timeouts.json')),H=JSON.parse(fs.readFileSync('scripts/timeout_history.json')),r4=x=>+x.toFixed(4),EARLY=300;
const early=D.rows.filter(r=>r.hs>EARLY&&r.k!=='i');for(const r of early)r.v=r4(X.worth(r.q,r.t,r.sd,4-r.n));
// the bill: when timeouts start to matter, how much better off the team would be with its early ones back
const bills=[],T={},t=k=>T[k]||=({g:D.games[k],e:[0,0],c:0,left:[[0,0],[0,0]],out:0,bill:0,w:null});for(const k in D.games)t(k);
for(const r of early){if(r.k==='c')t(r.tm).c++;else t(r.tm).e[r.h-1]++}
for(const z of D.halves){if(!z.s)continue;const s=z.s,h=s.q%2?s.t+900:s.t,g=s.q<=2?h+1800:h,W=(a,b)=>ENGINE.game({spread:s.spread,total:s.total,home:s.home,outdoors:!!s.out,recv2h:!!s.recv,pt:a,dt:b}).value({own:true,yl:s.yl,sd:s.sd,h,g,q:s.q});
 for(const own of[1,0]){const tm=own?s.tm:s.op,n=own?s.pt:s.dt,L=t(tm).left[z.h-1];L[0]+=n;L[1]++;if(z.h===1&&!n)t(tm).out++;
  const u=early.filter(r=>r.w===z.w&&r.g===z.g&&r.h===z.h&&r.tm===tm);if(!u.length)continue;const back=Math.min(3,n+u.length),f=x=>own?W(x,s.dt):1-W(s.pt,x),a=f(n),b=f(back),op=own?s.op:s.tm;
  const x={w:z.w,g:z.g,tm,op,h:z.h,q:s.q,t:s.t,sd:own?s.sd:-s.sd,own,yl:s.yl,n,back,a:r4(a),b:r4(b),cost:r4(Math.max(0,b-a)),fin:[z.fin[tm],z.fin[op]],end:z.end[tm],use:u.map(r=>({q:r.q,t:r.t,k:r.k,off:r.off,dn:r.dn,ytg:r.ytg,yl:r.yl}))};
  bills.push(x);const y=t(tm);y.bill+=x.cost;if(!y.w||x.cost>y.w.cost)y.w=x}}
for(const k in T){T[k].bill=r4(T[k].bill/T[k].g)}
const G=Object.values(T).reduce((a,x)=>a+x.g,0),S=f=>Object.values(T).reduce((a,x)=>a+f(x),0);
// earliest that all three were gone, first half and second half, since 2015
const gone=[...H.gone,...D.rows.filter(r=>r.n===3&&r.hs>EARLY).map(r=>({se:r.se,w:r.w,g:r.g,tm:r.tm,q:r.q,t:r.t,h:r.h,hs:r.hs}))].sort((a,b)=>b.hs-a.hs);
const out={season:D.season,week:D.week,n:early.length,nb:bills.length,n1:bills.filter(b=>b.cost>=.01).length,lg:{e:[0,1].map(i=>r4(S(x=>x.e[i])/G)),c:r4(S(x=>x.c)/G),bill:r4(S(x=>x.bill*x.g)/G),left:[0,1].map(i=>r4(S(x=>x.left[i][0])/S(x=>x.left[i][1]))),rate:H.rate,chal:D.chal},own:[early.filter(r=>r.k==='u'&&r.off).length,early.filter(r=>r.k==='u').length],dn3:early.filter(r=>r.k==='u'&&r.off&&r.dn===3).length,gone,bills:bills.sort((a,b)=>b.cost-a.cost).slice(0,15),teams:T};
fs.writeFileSync('timeouts.json',JSON.stringify(out));
console.log('timeouts',early.length,'bills',bills.length,'over 1:',bills.filter(b=>b.cost>=.01).length,'over 2:',bills.filter(b=>b.cost>=.02).length);
if(process.argv[2]){for(const b of out.bills)console.log((b.cost*100).toFixed(1),'w'+b.w,b.g,b.tm,'H'+b.h,'Q'+b.q,b.t,'sd',b.sd,b.own?'ball':'def',b.yl,`${b.n}->${b.back}`,(b.a*100).toFixed(1),(b.b*100).toFixed(1),b.fin.join('-'),b.end.join(' '),JSON.stringify(b.use));console.log(out.lg,out.own,out.dn3);console.log(gone.slice(0,8));console.log(Object.entries(T).sort((a,b)=>b[1].bill-a[1].bill).map(([k,x])=>[k,x.e.join('/'),x.c,x.left.map(l=>(l[0]/l[1]).toFixed(1)).join('/'),x.out,(x.bill*100).toFixed(2)].join(' ')).join('\n'))}
