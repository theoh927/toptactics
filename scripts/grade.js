globalThis.window=globalThis;require('../model.js');require('../engine.js');const fs=require('fs'),OURS=require('../ours.js'),J=f=>JSON.parse(fs.readFileSync(f));
const R=JSON.parse(require('fs').readFileSync('data/rows.json')),WK=Math.max(...R.map(r=>r.w)),r4=x=>x==null?null:+x.toFixed(4),T={};
const D={KK:J('kickers.json'),TC:J('teams.json'),DF:J('defense.json'),QB:J('qbs.json'),HW:fs.existsSync('hourly.json')?J('hourly.json'):{},season:2026};
for(const r of R){r.a=OURS.inputs(r,D);const nt=OURS.notes(r,D);if(nt)r.n=nt;if(!r.a)delete r.a;else if(r.k==='4')r.e0=r4(ENGINE.game({spread:r.spread,total:r.total,home:r.home,outdoors:r.out,recv2h:r.recv,pt:r.pt,dt:r.dt}).fourth(r).edge);const G=ENGINE.game({a:r.a,spread:r.spread,total:r.total,home:r.home,outdoors:r.out,recv2h:r.recv,pt:r.pt,dt:r.dt});
const v=r.k==='4'?G.fourth(r):G.two(r);r.best=v.best;const val=r.k==='4'?{go:v.go,fg:v.fg,punt:v.punt}:{two:v.go2,kick:v.go1};r.wp=r4(Math.max(...Object.values(val).filter(x=>x!=null)));
r.e=r4(v.edge);
// cost: win probability given up against the best choice of the other kind (go or kick)
const isGo=r.ch==='go'||r.ch==='two',mgo=v.edge>0;r.cost=isGo===mgo?0:r4(Math.abs(v.edge));
const t=T[r.tm]??={tm:r.tm,c:r.c,n:0,clear:0,right:0,lost:0,goS:0,goD:0,two:0,twoS:0};t.c=r.c;if(r.k==='4'){t.n++;const cl=Math.abs(v.edge)>=.02;if(cl){t.clear++;if(!r.cost)t.right++;if(mgo){t.goS++;if(isGo)t.goD++}}}t.lost+=r.cost}
const teams=Object.values(T).map(t=>({...t,lost:r4(t.lost)})).sort((a,b)=>a.tm.localeCompare(b.tm));
fs.mkdirSync('weeks',{recursive:true});const weeks=[...new Set(R.map(r=>r.w))].sort((a,b)=>a-b);
for(const w of weeks)fs.writeFileSync(`weeks/${w}.json`,'[\n'+R.filter(r=>r.w===w).map(({c,...r})=>JSON.stringify(r)).join(',\n')+'\n]');
fs.writeFileSync('season.json',JSON.stringify({season:D.season,weeks}));console.log(weeks.length,R.length);
