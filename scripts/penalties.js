// Grades what scripts/penalties.py found. Writes penalties.json. The team that was fouled makes the choice
globalThis.window=globalThis;require('../model.js');require('../engine.js');const fs=require('fs'),P=require('../penalty.js');P.data=JSON.parse(fs.readFileSync('downs.json'));
const J=f=>JSON.parse(fs.readFileSync(f)),OURS=require('../ours.js'),D={KK:J('kickers.json'),TC:J('teams.json'),DF:J('defense.json'),QB:J('qbs.json'),HW:fs.existsSync('hourly.json')?J('hourly.json'):{}};
const NOW=JSON.parse(fs.readFileSync('data/penalties.json')),R=[...NOW,...JSON.parse(fs.readFileSync('scripts/penalty_history.json'))],r4=x=>+x.toFixed(4);
D.season=NOW[0]?.se;
// this season uses our number, like every other grade on the site. Past field goals do not have the details it needs
for(const r of R){if(r.se===D.season){r.a=OURS.inputs({...r,k:'4'},D)}P.grade(r);for(const k of['po','pd','qn','bk','kw','h','rn'])delete r[k];r.c=r.k==='p'&&r.by==='off'?r.cd:r.cp;delete r.cp;delete r.cd;delete r.at}
// obvious choices, a gap of 3% or more, stay off the penalties page. They are marked (ob) and kept in the file for the pages that count everything.
// If a coach ever gets one wrong it is not marked, so a big mistake always shows
// Obvious means one choice is better on every count, or worth 3% or more here or in an even game. Games that were already decided are left out too (ob 2)
for(const r of R)if(r.k==='p'){const agree=r.ev!=null&&(r.ev>0)===(r.best==='accept'),gap=Math.max(r.edge,agree?Math.abs(r.ev):0);if(r.ch===r.best&&(r.sure||gap>=.03))r.ob=1;else if(Math.max(r.A,r.B)<.02||Math.min(r.A,r.B)>.98)r.ob=2}
console.log(`${R.filter(r=>r.ob).length} obvious choices left off the page`);
// past field goals only need a few fields
const keep=r=>r.se===NOW[0]?.se?r:Object.fromEntries(['se','id','w','g','tm','op','me','q','t','sd','k','foul','dn','ytg','yl','ch','acc','A','B','best','edge','cost','res','ok','sw'].filter(k=>r[k]!==undefined).map(k=>[k,r[k]]));
fs.writeFileSync('penalties.json','[\n'+R.map(r=>JSON.stringify(keep(r))).join(',\n')+'\n]');
if(process.argv[2])for(const k of'pftx'){const a=R.filter(r=>r.k===k);console.log(k,a.length,Object.entries(a.reduce((m,r)=>(m[r.ch]=(m[r.ch]||0)+1,m),{})).join(' '),'cost>=1',a.filter(r=>r.cost>=.01).length,'>=2',a.filter(r=>r.cost>=.02).length);if(k!=='p')for(const r of a.sort((x,y)=>y.cost-x.cost).slice(0,k==='f'?200:30))console.log((r.cost*100).toFixed(1),r.se,'w'+r.w,r.g,r.tm,r.ch,'best',r.best,(r.edge*100).toFixed(1),'Q'+r.q,r.t,'sd',r.sd,r.foul,r.dn?`${r.dn}&${r.ytg}@${r.yl}`:'',r.acc?`-> ${r.acc.dn}&${r.acc.ytg}@${r.acc.yl}`:'',r.res||'',r.ok??'')}
