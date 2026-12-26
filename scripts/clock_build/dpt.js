globalThis.window=globalThis;const R='/home/claude/toptactics/';require(R+'model.js');const C=require(R+'clock.js'),fs=require('fs');C.data=JSON.parse(fs.readFileSync('clock_plays.json'));
const L=fs.readFileSync('dp_states.csv','utf8').trim().split('\n'),H=L[0].split(',');const s=['01','11'].map(k=>C.solve({fg:MODEL.fg[k],end:{td:()=>7,fg:()=>3,lost:()=>0,over:()=>0}}));
const A=L.slice(1).map(l=>{const v=l.split(','),r={};H.forEach((h,j)=>r[h]=j?+v[j]:v[j]);return r});let t0=Date.now();
for(const r of A)r.v=s[r.out].snap(r.t,r.yl,r.dn,r.ytg,r.n,r.hurry);console.log(Date.now()-t0,'ms',s[0].size());
const G=(n,f)=>{const m={};for(const r of A){const k=f(r);(m[k]||=[0,0,0]);m[k][0]++;m[k][1]+=r.v;m[k][2]+=r.res}console.log(n);for(const k of Object.keys(m).sort((a,b)=>a-b))console.log('  ',k,m[k][0],(m[k][1]/m[k][0]).toFixed(2),(m[k][2]/m[k][0]).toFixed(2))};
G('all',()=>0);G('time',r=>Math.floor(r.t/15)*15);G('TO',r=>r.n);G('yl',r=>Math.ceil(r.yl/10)*10);G('down',r=>r.dn);G('pred',r=>Math.round(r.v));G('0TO by time',r=>r.n?999:Math.floor(r.t/20)*20);G('2+TO by time',r=>r.n<2?999:Math.floor(r.t/20)*20);
