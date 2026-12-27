globalThis.window=globalThis;const R='/home/claude/toptactics/';require(R+'model.js');require(R+'engine.js');const C=require(R+'clock.js'),fs=require('fs');C.data=JSON.parse(fs.readFileSync(R+'clock_plays.json'));
const I=+process.argv[2],L=fs.readFileSync('ld.csv','utf8').trim().split('\n'),H=L[0].split(',');fs.writeFileSync(`ld${I}.csv`,'');let c=0;const t0=Date.now();
const S=[];for(let k=1;k<L.length;k++){const v=L[k].split(','),r={};H.forEach((h,j)=>r[h]=isNaN(+v[j])?v[j]:+v[j]);if(r.t0>=60&&r.t0<=345)S.push([k,r])}
for(let i=I;i<S.length;i+=4){if(Date.now()-t0>540000)break;const [k,r]=S[(i*7919)%S.length],t=Math.max(1,Math.round(r.t0-r.dur)),m=C.trail(r),z=m.choices(t,r.yl,r.dn,r.ytg,r.n);const real=r.to?z.timeout:m.snap(r.tn,r.yl,r.dn,r.ytg,r.n);fs.appendFileSync(`ld${I}.csv`,[k-1,t,z.wait.toFixed(5),z.timeout.toFixed(5),real.toFixed(5)].join()+'\n');c++}
console.log(I,S.length,c,Date.now()-t0);
