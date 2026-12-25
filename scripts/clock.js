// Reviews clock management in every game this season. Reads data/clock.json, writes clock.json for the clock page, the team pages and Live
globalThis.window=globalThis;require('../model.js');require('../engine.js');const fs=require('fs'),C=require('../clock.js'),M=require('../moments.js');C.data=JSON.parse(fs.readFileSync('clock_plays.json'));
const G=JSON.parse(fs.readFileSync('data/clock.json')),r4=x=>+x.toFixed(4),all=[];let t0=Date.now();
for(const g of G)for(const m of M.find(g,g.P)){m.fin=[m.tm===g.home?g.fin[0]:g.fin[1],m.tm===g.home?g.fin[1]:g.fin[0]];all.push(m)}
fs.writeFileSync('data/moments.json',JSON.stringify(all));
const L=M.pick(all).sort((a,b)=>b.cost-a.cost),T={},t=k=>T[k]||={n:0,early:0,clk:0,def:0,chal:0,cost:0,bill:0};
for(const g of G){t(g.home).n++;t(g.away).n++}
for(const m of all)if(m.k==='early'){const x=t(m.tm);x.early++;if(m.lost)x.chal++;else if(m.why==='clock')x.clk++;else if(m.off===false)x.def++}
for(const m of L){const x=t(m.tm);if(m.k==='bill')x.bill=r4(x.bill+m.cost);else if(m.cost>=.01)x.cost=r4(x.cost+m.cost)}
// what defenses did late, by clock, against when a timeout was the better choice
const D=all.filter(m=>m.k==='def').flatMap(m=>m.L),off=all.filter(m=>m.k==='early'&&!m.lost&&m.off);
const lg={games:G.length,early:all.filter(m=>m.k==='early').length,off:off.length,clk:off.filter(m=>m.why==='clock').length,def:all.filter(m=>m.k==='early'&&!m.lost&&m.off===false).length,chal:all.filter(m=>m.k==='early'&&m.lost).length,late:D.length,bills:L.filter(m=>m.k==='bill').length,b2:L.filter(m=>m.k==='bill'&&m.cost>=.02).length};
fs.writeFileSync('clock.json',JSON.stringify({season:G[0].se,week:Math.max(...G.map(g=>g.w)),lg,teams:T,list:L}));
console.log('clock review',L.length,JSON.stringify(L.reduce((m,r)=>(m[r.k]=(m[r.k]||0)+1,m),{})),'quiz',L.filter(m=>m.ask!=null).length,JSON.stringify(lg),Date.now()-t0,'ms');
