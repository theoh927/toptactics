// What one timeout is worth, by half, clock, score and how many are left. Writes timeout_value.json. Only needs a rerun once a year:
//   python scripts/timeouts.py history <season files> && node scripts/timeout_value.js
// The win probability model barely notices timeouts early in a half, because almost every team still has all three. So we follow every real game
// from that moment to when timeouts start to matter (2:00 before halftime, 4:00 before the end) and ask what one more would have been worth there.
globalThis.window=globalThis;require('../model.js');require('../engine.js');const fs=require('fs'),S=JSON.parse(fs.readFileSync('data/timeout_states.json'));
const CUT=[-14.5,-8.5,-3.5,-.5,.5,3.5,8.5,14.5],band=x=>{let i=0;while(i<CUT.length&&x>CUT[i])i++;return i},NEED={1:120,2:240},A=[];
for(const x of S){const s=x.s,h=s.q%2?s.t+900:s.t,g=s.q<=2?h+1800:h,W=(a,b)=>ENGINE.game({spread:s.spread,total:s.total,home:s.home,outdoors:!!s.out,recv2h:!!s.recv,pt:a,dt:b}).value({own:true,yl:s.yl,sd:s.sd,h,g,q:s.q});
 const own=[0,1,2,3].map(n=>W(n,s.dt)),opp=[0,1,2,3].map(n=>1-W(s.pt,n)),d=a=>[a[1]-a[0],a[2]-a[1],a[3]-a[2]],H=[s.home?own:opp,s.home?opp:own].map(d),n=s.home?[s.pt,s.dt]:[s.dt,s.pt];
 A.push({h:x.h,tr:x.track,d:H,n})}
const out={cut:CUT,v:{}};
for(const h of[1,2]){const B=A.filter(x=>x.h===h),grid=[];for(let t=1800;t>=NEED[h];t-=120)grid.push(t);if(grid.at(-1)!==NEED[h])grid.push(NEED[h]);
 out.v[h]=grid.map(t=>{
  // where every game stood at this moment, for both teams
  const R=[];for(const x of B){const y=[...x.tr].reverse().find(r=>r[0]>=t)||x.tr[0];if(!y)continue;for(const k of[0,1])R.push({sd:k?-y[1]:y[1],n0:y[2+k],n1:x.n[k],d:x.d[k]})}
  // how many teams still use before it matters
  const use=[1,2,3].map(n=>{const a=R.filter(r=>r.n0===n),c=[0,0,0,0];for(const r of a)c[Math.min(n,Math.max(0,n-r.n1))]++;return a.length<40||t<=NEED[h]?[1,0,0,0]:c.map(z=>z/a.length)});
  return[t,...CUT.concat(9).map((_,b)=>{const a=R.filter(r=>Math.abs(band(r.sd)-b)<.5),m=[0,1,2].map(i=>a.reduce((v,r)=>v+r.d[i],0)/a.length);
   return[1,2,3].map(n=>+use[n-1].reduce((v,p,u)=>v+p*m[Math.max(0,n-u-1)],0).toFixed(5))})]});}
// the opening minutes have too few games at some scores, so they borrow from the next time that has enough
for(const h of[1,2]){const v=out.v[h];if(h===2)v[0]=[1800,...v[1].slice(1)];for(let i=v.length-2;i>=0;i--)for(let b=1;b<v[i].length;b++)if(v[i][b].some(x=>!(x>=0)))v[i][b]=v[i+1][b]}
fs.writeFileSync('timeout_value.json',JSON.stringify(out));
for(const h of[1,2])for(const r of out.v[h])console.log(h,r[0],r.slice(1).map(x=>x.map(z=>(z*100).toFixed(1)).join('/')).join('  '));
