// Grades what scripts/penalties.py found. Writes penalties.json. The team that was fouled makes the choice
globalThis.window=globalThis;require('../model.js');require('../engine.js');const fs=require('fs'),P=require('../penalty.js');P.data=JSON.parse(fs.readFileSync('downs.json'));
const NOW=JSON.parse(fs.readFileSync('data/penalties.json')),R=[...NOW,...JSON.parse(fs.readFileSync('scripts/penalty_history.json'))],r4=x=>+x.toFixed(4);
for(const r of R){const G=ENGINE.game({spread:r.spread,total:r.total,home:r.home,outdoors:r.out,recv2h:r.recv,pt:r.pt,dt:r.dt});
  if(r.k==='p'){const v=P.flag(G,r,r.gain,{by:r.by,yds:r.yds,first:r.first},r.at);r.acc=v.acc;r.dec=v.dec;r.A=r4(r.by==='off'?1-v.A:v.A);r.B=r4(r.by==='off'?1-v.B:v.B);r.me=r.by==='off'?r.op:r.tm;r.c=r.by==='off'?r.cd:r.cp;r.best=v.best;r.edge=r4(Math.abs(v.A-v.B))}
  else if(r.k==='f'){const v=P.fieldgoal(G,r,r.yds,r.first,r.ko,r.at);r.acc=v.acc;r.A=r4(v.take);r.B=r4(v.keep);r.me=r.tm;r.c=r.cp;r.best=v.best;r.edge=r4(Math.abs(v.edge))}
  else if(r.k==='x'){const v=P.during(G,r,r.yds);r.A=r4(v.go);r.B=r4(v.keep);r.me=r.tm;r.c=r.cp;r.best=v.best==='two'?'take':'keep';r.edge=r4(Math.abs(v.edge))}
  else{const v=P.touchdown(G,r);r.A=r4(v.go);r.B=r4(v.kick);r.me=r.tm;r.c=r.cp;r.best=v.best;r.edge=r4(Math.abs(v.edge))}
  r.cost=r.ch===r.best?0:r.edge;delete r.cp;delete r.cd;delete r.at}
// past field goals only need a few fields
const keep=r=>r.se===NOW[0]?.se?r:Object.fromEntries(['se','id','w','g','tm','op','me','q','t','sd','k','foul','dn','ytg','yl','ch','acc','A','B','best','edge','cost','res'].filter(k=>r[k]!==undefined).map(k=>[k,r[k]]));
fs.writeFileSync('penalties.json','[\n'+R.map(r=>JSON.stringify(keep(r))).join(',\n')+'\n]');
if(process.argv[2])for(const k of'pftx'){const a=R.filter(r=>r.k===k);console.log(k,a.length,Object.entries(a.reduce((m,r)=>(m[r.ch]=(m[r.ch]||0)+1,m),{})).join(' '),'cost>=1',a.filter(r=>r.cost>=.01).length,'>=2',a.filter(r=>r.cost>=.02).length);if(k!=='p')for(const r of a.sort((x,y)=>y.cost-x.cost).slice(0,k==='f'?200:30))console.log((r.cost*100).toFixed(1),r.se,'w'+r.w,r.g,r.tm,r.ch,'best',r.best,(r.edge*100).toFixed(1),'Q'+r.q,r.t,'sd',r.sd,r.foul,r.dn?`${r.dn}&${r.ytg}@${r.yl}`:'',r.acc?`-> ${r.acc.dn}&${r.acc.ytg}@${r.acc.yl}`:'',r.res||'',r.ok??'')}
