// How far each flag in data/swings.json moved the chance to win: where the ball really went next, against where it would have been without the flag. Writes swings.json
globalThis.window=globalThis;require('../model.js');require('../engine.js');const fs=require('fs'),P=require('../penalty.js');P.data=JSON.parse(fs.readFileSync('downs.json'));
const R=JSON.parse(fs.readFileSync('data/swings.json')),cl=(x,a,b)=>Math.min(b,Math.max(a,x)),r4=x=>+x.toFixed(4);
for(const r of R){
  const G=ENGINE.game({fix:1,spread:r.spread,total:r.total,home:r.home,outdoors:r.out,recv2h:r.recv,pt:r.pt,dt:r.dt,a:{b:1}}),down=P.table(G),q=r.q,t=Math.max(1,r.t-6),h=q%2?t+900:t,g=q<=2?h+1800:h,w=r.without;
  // the other team scored: our side is judged through theirs, with the spread, timeouts and home field turned around
  const opp=()=>ENGINE.game({fix:1,spread:-r.spread,total:r.total,home:r.home===1?0:1,outdoors:r.out,recv2h:!r.recv,pt:r.dt,dt:r.pt,a:{b:1}}),ball=yl=>{const v=G.value({own:false,yl:cl(yl,1,99),sd:-r.sd,h,g,q});return q>=3?G.late(v,r.sd,g):v};
  r.A=r4(down({q,t,sd:r.sd,...r.to},true));
  r.B=r4(w.k==='td'?Math.max(...(x=>[x.go1,x.go2])(G.two({q,t,sd:r.sd+6}))):w.k==='pick6'?1-Math.max(...(x=>[x.go1,x.go2])(opp().two({q,t,sd:-r.sd+6}))):w.k==='int'?ball(w.yl):w.dn>4?ball(100-w.yl):down({q,t,sd:r.sd,dn:w.dn,ytg:Math.min(w.ytg,w.yl),yl:w.yl},true));
  r.sw=r4(r.A-r.B);
}
if(process.argv[2]){const m=R.filter(r=>r.chk[1]!=null).map(r=>[r.A,r.chk[1]]),d=m.map(([a,b])=>a-b);console.log('against nflverse after the flag: average gap',(d.reduce((a,b)=>a+b,0)/d.length*100).toFixed(2),'typical',(Math.sqrt(d.reduce((a,b)=>a+b*b,0)/d.length)*100).toFixed(2))}
const top=R.filter(r=>Math.abs(r.sw)>=.03).sort((a,b)=>Math.abs(b.sw)-Math.abs(a.sw)),F={};for(const r of R)(F[r.foul]??=[]).push(Math.abs(r.sw));
const pick=new Set(top.slice(0,40));for(const t of new Set(R.flatMap(r=>[r.tm,r.op])))for(const r of top.filter(r=>r.tm===t||r.op===t).slice(0,8))pick.add(r);
const keep=['id','w','g','tm','op','q','t','sd','dn','ytg','yl','by','foul','yds','without','to','desc','A','B','sw','hw','aw'];
fs.writeFileSync('swings.json',JSON.stringify({se:R[0]?.se,n:R.length,w:Math.max(...R.map(r=>r.w)),fouls:Object.entries(F).filter(([,a])=>a.length>=15).map(([f,a])=>[f,a.length,r4(a.reduce((x,y)=>x+y,0)/a.length)]).sort((a,b)=>b[2]-a[2]),plays:top.filter(r=>pick.has(r)).map(r=>Object.fromEntries(keep.map(k=>[k,r[k]])))}));
console.log(`${R.length} flags, ${top.length} moved the game 3% or more`);
if(process.argv[2])for(const r of top.slice(0,+process.argv[2]))console.log((r.sw*100).toFixed(1),(r.B*100).toFixed(0)+'->'+(r.A*100).toFixed(0),'w'+r.w,r.g,r.tm,'sd',r.sd,'Q'+r.q,r.t,`${r.dn}&${r.ytg}@${r.yl}`,r.by,r.foul,JSON.stringify(r.without),JSON.stringify(r.to),r.desc.slice(0,130));
