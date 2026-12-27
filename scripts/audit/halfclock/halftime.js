global.window=globalThis;const fs=require('fs');for(const f of ['model.js','engine.js'])(0,eval)(fs.readFileSync(f,'utf8'));
const H=JSON.parse(fs.readFileSync('/tmp/H.json')),memo={};
// chance the home team wins at halftime
const W=(d,sp,tot,rec)=>{const k=[d,sp,tot,rec].join();if(memo[k]!=null)return memo[k];const o=(own,s,sd,hm)=>ENGINE.game({spread:s,total:tot,home:hm,outdoors:true,recv2h:false,pt:3,dt:3,a:{b:1}}).value({own:true,yl:70,sd,h:1800,g:1800,q:3});return memo[k]=rec?o(1,sp,d,1):1-o(1,-sp,-d,0)};
const R=H.map(([y,d,sp,tot,rec,res])=>({y,d,p:W(d,sp,tot,rec),r:res>0?1:res<0?0:.5,rec,sp}));
const B={};for(const x of R){const b=Math.min(9,Math.floor(x.p*10));(B[b]??=[0,0,0]);B[b][0]++;B[b][1]+=x.p;B[b][2]+=x.r}
console.log('by said');for(const b in B)console.log(b,B[b][0],(B[b][1]/B[b][0]).toFixed(3),(B[b][2]/B[b][0]).toFixed(3));
const C={};for(const x of R){const b=x.d<-10?'a<-10':x.d<-6?'b-7..-10':x.d<-2?'c-3..-6':x.d<0?'d-1,-2':x.d==0?'e0':x.d<3?'f1,2':x.d<7?'g3..6':x.d<11?'h7..10':'i>10';(C[b]??=[0,0,0]);C[b][0]++;C[b][1]+=x.p;C[b][2]+=x.r}
console.log('by lead');for(const b of Object.keys(C).sort())console.log(b,C[b][0],(C[b][1]/C[b][0]).toFixed(3),(C[b][2]/C[b][0]).toFixed(3));
const ll=R.reduce((s,x)=>s-(x.r*Math.log(x.p)+(1-x.r)*Math.log(1-x.p)),0)/R.length;console.log('logloss',ll.toFixed(4));
