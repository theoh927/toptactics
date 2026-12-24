const fs=require('fs');const {weeks}=JSON.parse(fs.readFileSync('season.json'));
const raw=JSON.parse(fs.readFileSync('data/rows.json')),C=new Map(raw.map(r=>[r.id,r.c]));
const R=weeks.flatMap(w=>JSON.parse(fs.readFileSync(`weeks/${w}.json`))).map(r=>({...r,c:C.get(r.id)}));
const go=r=>r.ch==='go'||r.ch==='two',band=e=>e>=.02?0:e>=.01?1:e>0?2:e>-.01?3:e>-.02?4:5,dist=r=>r.ytg<=2?0:r.ytg<=5?1:2;
// skip decided games: the choice there says little about a coach
const A=R.filter(r=>r.k==='4'&&r.wp>.03&&r.wp<.97);
const cell={};for(const r of A){const k=band(r.e)+'-'+dist(r);(cell[k]??=[0,0]);cell[k][0]+=go(r);cell[k][1]++}
const ex=r=>{const c=cell[band(r.e)+'-'+dist(r)];return c[0]/c[1]};
const S=[['4th & 1 or 2',r=>r.ytg<=2],['4th & 3 to 5',r=>r.ytg>2&&r.ytg<=5],['4th & 6 or more',r=>r.ytg>5],['In own half',r=>r.yl>50],['Midfield to the 21',r=>r.yl<=50&&r.yl>20],['Red zone',r=>r.yl<=20],['Leading',r=>r.sd>0],['Tied',r=>r.sd===0],['Trailing',r=>r.sd<0],['4th quarter',r=>r.q===4]];
const n3=x=>+x.toFixed(3),sum=a=>a.reduce((x,y)=>x+y,0);
const agg=a=>{const n=a.length,g=sum(a.map(r=>+go(r))),e=sum(a.map(ex)),v=sum(a.map(r=>ex(r)*(1-ex(r))));return{n,g,e:n3(e),z:v?n3((g-e)/Math.sqrt(v)):0}};
const by={};for(const r of R)(by[r.c+'|'+r.tm]??=[]).push(r);
const out=Object.entries(by).map(([k,a])=>{const [c,tm]=k.split('|'),f=a.filter(r=>r.k==='4'),m=f.filter(r=>r.wp>.03&&r.wp<.97),cl=f.filter(r=>Math.abs(r.e)>=.02),sh=cl.filter(r=>r.e>0),tw=a.filter(r=>r.k==='2'),t2=tw.filter(r=>r.e>=.005),at=f.filter(r=>r.ch==='go');
return{c,tm,wk:[Math.min(...a.map(r=>r.w)),Math.max(...a.map(r=>r.w))],n:f.length,clear:cl.length,right:cl.filter(r=>!r.cost).length,goS:sh.length,goD:sh.filter(go).length,lost:n3(sum(a.map(r=>r.cost))),
all:agg(m),flip:agg(m.filter(r=>Math.abs(r.e)<.01)),bands:[0,1,2,3,4,5].map(b=>agg(m.filter(r=>band(r.e)===b))),sit:S.map(([s,q])=>({s,...agg(m.filter(q))})),
att:at.length,conv:at.filter(r=>r.ok).length,two:tw.filter(go).length,twoOk:tw.filter(r=>go(r)&&r.ok).length,two2:[t2.filter(go).length,t2.length],
worst:a.filter(r=>r.cost>=.01).sort((x,y)=>y.cost-x.cost).slice(0,5).map(r=>[r.w,r.id,r.cost])}}).sort((a,b)=>a.tm.localeCompare(b.tm)||a.wk[0]-b.wk[0]);
// how big an edge a coach needs: logistic model of going for it on the edge and distance, with each coach pulled toward the league
const cs=out.map(x=>x.c+'|'+x.tm),ci=new Map(cs.map((k,i)=>[k,i])),B=[-1,40,0,0],ac=cs.map(()=>0),PV=.35*.35;
const D=A.map(r=>({y:+go(r),e:Math.max(-.06,Math.min(.06,r.e)),d:dist(r),c:ci.get(r.c+'|'+r.tm)}));
const eta=o=>B[0]+B[1]*o.e+(o.d===0?B[2]:o.d===2?B[3]:0)+ac[o.c];
for(let it=0;it<400;it++){const g=[0,0,0,0],h=[0,0,0,0],ga=cs.map(()=>0),ha=cs.map(()=>1/PV);for(const o of D){const p=1/(1+Math.exp(-eta(o))),q=o.y-p,w=p*(1-p),x=[1,o.e,+(o.d===0),+(o.d===2)];x.forEach((v,i)=>{g[i]+=q*v;h[i]+=w*v*v});ga[o.c]+=q;ha[o.c]+=w}
g.forEach((v,i)=>B[i]+=.5*v/h[i]);ac.forEach((a,i)=>ac[i]+=.5*(ga[i]-a/PV)/ha[i])}
const md=(sum(D.filter(o=>o.e>0&&o.e<.06).map(o=>o.d===0?B[2]:o.d===2?B[3]:0))/D.filter(o=>o.e>0&&o.e<.06).length);
const trig=a=>-(B[0]+md+a)/B[1];out.forEach((x,i)=>x.trig=n3(trig(ac[i])*100)/100);const T0=n3(trig(0)*100)/100;console.log('beta',B,'league trigger',T0);
const lg=[0,1,2,3,4,5].map(b=>{const x=A.filter(r=>band(r.e)===b);return[x.filter(go).length,x.length]});
const lf=A.filter(r=>Math.abs(r.e)<.01);
fs.writeFileSync('coaches.json',JSON.stringify({league:{trig:T0,bands:lg,flip:[lf.filter(go).length,lf.length]},coaches:'@'}).replace('"@"','[\n'+out.map(x=>JSON.stringify(x)).join(',\n')+'\n]'));
console.log(out.length,'league',lg.map(([g,n])=>(g/n*100).toFixed(0)+'%/'+n).join(' '),'flip',lf.filter(go).length/lf.length);
out.filter(x=>x.wk[0]>1||x.wk[1]<14).forEach(x=>console.log('partial',x.c,x.tm,x.wk));
[...out].sort((a,b)=>a.trig-b.trig).forEach(x=>console.log(x.tm,x.c,(x.trig*100).toFixed(2),'go',x.all.g+'/'+x.all.n,'exp',x.all.e.toFixed(1),'z',x.all.z,'clear go',x.goD+'/'+x.goS));
