// Reviews clock management in every game this season. Reads data/clock.json, writes clock.json for the clock page, the team pages and Live
globalThis.window=globalThis;require('../model.js');require('../engine.js');const fs=require('fs'),C=require('../clock.js'),HF=require('../halfclock.js'),M=require('../moments.js');C.data=JSON.parse(fs.readFileSync('clock_plays.json'));
const H=require('../hold.js');H.data=JSON.parse(fs.readFileSync('hold.json'));
const G=JSON.parse(fs.readFileSync('data/clock.json')),r4=x=>+x.toFixed(4),all=[];let t0=Date.now();
for(const g of G)for(const m of M.find(g,g.P)){m.fin=[m.tm===g.home?g.fin[0]:g.fin[1],m.tm===g.home?g.fin[1]:g.fin[0]];all.push(m)}
fs.writeFileSync('data/moments.json',JSON.stringify(all));
// run or throw, late. Slow to work out, so each play is graded once and kept in late.json. Raise VER to grade everything again
const VER=1,OLD=fs.existsSync('late.json')?JSON.parse(fs.readFileSync('late.json')):{},KEPT=OLD.v===VER?OLD.p:{},NEW={},rp=[];
for(const g of G)for(const c of M.choices(g,g.P)){const key=[c.t,c.sd,c.dn,c.ytg,c.yl,c.n,c.m,c.did,c.y,c.sp,c.total,c.r].join(),o=KEPT[c.id],v=o&&o.key===key&&o.v.A!=null&&o.v.B!=null&&(c.res!=='inc'||o.v.I)?o.v:M.price(c);NEW[c.id]={key,v};rp.push({...c,...v,fin:[c.tm===g.home?g.fin[0]:g.fin[1],c.tm===g.home?g.fin[1]:g.fin[0]]})}
fs.writeFileSync('late.json',JSON.stringify({v:VER,p:NEW}));fs.writeFileSync('data/late.json',JSON.stringify(rp));
// decided games teach nothing. A quiz only where teams are split
const SHOW=rp.filter(m=>Math.max(m.A,m.B)<.995).filter(m=>m.cost>=.01||(m.u>=.25&&m.u<=.75&&Math.abs(m.A-m.B)>=.01)).map(({sp,total,home,out,...m})=>({...m,ask:m.u>=.25&&m.u<=.75?0:null}));
const L=[...M.pick(all),...SHOW].sort((a,b)=>b.cost-a.cost),T={},t=k=>T[k]||={n:0,early:0,clk:0,def:0,chal:0,cost:0,bill:0};
for(const g of G){t(g.home).n++;t(g.away).n++}
for(const m of all)if(m.k==='early'){const x=t(m.tm);x.early++;if(m.lost)x.chal++;else if(m.why==='clock')x.clk++;else if(m.off===false)x.def++}
for(const m of L){const x=t(m.tm);if(m.k==='let')continue;if(m.k==='rp'){if(m.cost>=.01)x.rp=r4((x.rp||0)+m.cost)}else if(m.k==='bill')x.bill=r4(x.bill+m.cost);else if(m.cost>=.01)x.cost=r4(x.cost+m.cost)}
// what defenses did late, by clock, against when a timeout was the better choice
const D=all.filter(m=>m.k==='def').flatMap(m=>m.L),off=all.filter(m=>m.k==='early'&&!m.lost&&m.off);
// seconds left on the play clock with a lead
const K=G.flatMap(g=>M.milk(g,g.P)),av=a=>a.reduce((x,y)=>x+y,0)/a.length,med=a=>[...a].sort((x,y)=>x-y)[a.length>>1],PL={};for(const x of K)(PL[x.tm]||=[]).push(x.pl);for(const k in PL)t(k).pc=[PL[k].length,+av(PL[k]).toFixed(1)];
const milk={n:K.length,av:+av(K.map(x=>x.pl)).toFixed(1),ten:K.filter(x=>x.pl>=10).length,five:K.filter(x=>x.pl<=5).length,max:Math.max(0,...all.filter(m=>m.k==='fast').map(m=>m.cost)),top:K.filter(x=>x.sd<=8&&x.t<=300).sort((a,b)=>b.pl-a.pl).slice(0,3)};
const cl=rp.filter(m=>Math.abs(m.A-m.B)>=.02&&Math.max(m.A,m.B)<.995),side=k=>cl.filter(m=>(m.B>m.A)===(k==='p')),rl={n:rp.length,clear:cl.length,p:[side('p').filter(m=>m.did==='p').length,side('p').length],r:[side('r').filter(m=>m.did==='r').length,side('r').length]};
const lg={milk,rl,games:G.length,early:all.filter(m=>m.k==='early').length,off:off.length,clk:off.filter(m=>m.why==='clock').length,def:all.filter(m=>m.k==='early'&&!m.lost&&m.off===false).length,chal:all.filter(m=>m.k==='early'&&m.lost).length,late:D.length,bills:L.filter(m=>m.k==='bill').length,b2:L.filter(m=>m.k==='bill'&&m.cost>=.02).length};
// incompletions late: what each one cost against 3 yards in bounds, with the clock running
const IN=rp.filter(m=>m.I&&Math.max(m.A,m.B)<.995).sort((a,b)=>(b.I[1]-b.I[0])-(a.I[1]-a.I[0])),inc={n:IN.length,av:r4(av(IN.map(m=>m.I[1]-m.I[0]))),list:IN.filter(m=>m.I[1]-m.I[0]>=.02).map(({g,w,tm,op,t,sd,dn,ytg,yl,m,A,B,P,I,id})=>({g,w,tm,op,t,sd,dn,ytg,yl,m,A,B,P,I,id}))};
fs.writeFileSync('clock.json',JSON.stringify({inc,season:G[0].se,week:Math.max(...G.map(g=>g.w)),lg,teams:T,list:L}));
console.log('clock review',L.length,JSON.stringify(L.reduce((m,r)=>(m[r.k]=(m[r.k]||0)+1,m),{})),'quiz',L.filter(m=>m.ask!=null).length,JSON.stringify(lg),Date.now()-t0,'ms');
