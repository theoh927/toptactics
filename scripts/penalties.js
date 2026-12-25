// Grades what scripts/penalties.py found. Writes penalties.json. The team that was fouled makes the choice
globalThis.window=globalThis;require('../model.js');require('../engine.js');const fs=require('fs'),P=require('../penalty.js');P.data=JSON.parse(fs.readFileSync('downs.json'));
const R=JSON.parse(fs.readFileSync('data/penalties.json')),r4=x=>+x.toFixed(4);
for(const r of R){const G=ENGINE.game({spread:r.spread,total:r.total,home:r.home,outdoors:r.out,recv2h:r.recv,pt:r.pt,dt:r.dt});
  if(r.k==='p'){const v=P.flag(G,r,r.gain,{by:r.by,yds:r.yds,first:r.first},r.at);r.acc=v.acc;r.dec=v.dec;r.A=r4(r.by==='off'?1-v.A:v.A);r.B=r4(r.by==='off'?1-v.B:v.B);r.me=r.by==='off'?r.op:r.tm;r.c=r.by==='off'?r.cd:r.cp;r.best=v.best;r.edge=r4(Math.abs(v.A-v.B))}
  else{const v=P.touchdown(G,r);r.A=r4(v.go);r.B=r4(v.kick);r.me=r.tm;r.c=r.cp;r.best=v.best;r.edge=r4(Math.abs(v.edge))}
  r.cost=r.ch===r.best?0:r.edge;delete r.cp;delete r.cd;delete r.at}
fs.writeFileSync('penalties.json','[\n'+R.map(r=>JSON.stringify(r)).join(',\n')+'\n]');
if(process.argv[2]){const p=R.filter(r=>r.k==='p'),c=(a,f)=>a.filter(f).length;for(const by of['off','def'])for(const dn of[1,2,3]){const a=p.filter(r=>r.by===by&&r.dn===dn);console.log(by,dn,'n',a.length,'accept',c(a,r=>r.ch==='accept'),'cost>=1',c(a,r=>r.cost>=.01),'>=2',c(a,r=>r.cost>=.02))}
 for(const r of [...R].sort((a,b)=>b.cost-a.cost).slice(0,22))console.log((r.cost*100).toFixed(1),r.w,r.g,r.me,r.ch,r.k,'Q'+r.q,r.t,'sd',r.sd,r.dn,r.ytg,'@'+r.yl,'gain',r.gain,JSON.stringify(r.acc),JSON.stringify(r.dec),r.desc.slice(0,210));
 const t=R.filter(r=>r.k==='t');console.log('td',t.length,t.map(r=>[r.w,r.me,r.ch,r.yl,r.yds,r.foul,r.ok,r.sd,r.best,(r.edge*100).toFixed(1)].join(' ')).join('\n'))}
