globalThis.window=globalThis;require('/home/claude/toptactics/model.js');require('/home/claude/toptactics/engine.js');
const out={};const add=(k,d,x)=>{(out[k]??=[]).push([d,x])};
const T=[1500,900,600,360,240,180,120,90,60,30,15,5];
for(const sp of[0])for(const pt of[0,2,3])for(const dt of[0,3]){const G=ENGINE.game({spread:sp,total:45,home:1,outdoors:true,recv2h:false,pt,dt});
 const v=(sd,t,yl,p=pt,down=1,own=true)=>{const q=t>900?3:4;return G.value({own,yl,sd,h:t,g:t,q,pt:p,down})};
 for(const t of T)for(const yl of[1,10,25,40,60,75,95]){
  for(let sd=-20;sd<=20;sd++){const a=v(sd,t,yl);
   if(sd<20){const d=v(sd+1,t,yl)-a;if(d<-.002)add('a bigger lead makes you worse',-d,{sp,pt,dt,t,yl,sd,a:a.toFixed(3)})}
   if(pt<3){const G2=ENGINE.game({spread:sp,total:45,home:1,outdoors:true,recv2h:false,pt:pt+1,dt});const d=G2.value({own:true,yl,sd,h:t,g:t,q:t>900?3:4,pt:pt+1,down:1})-a;if(d<-.004)add('an extra timeout hurts you',-d,{sp,pt,dt,t,yl,sd,a:a.toFixed(3)})}
   for(const dn of[2,3,4]){const d=v(sd,t,yl,pt,dn)-v(sd,t,yl,pt,dn-1);if(d>.004)add('a later down is better',d,{sp,pt,dt,t,yl,sd,dn})}
  }}
 for(const t of T)for(let sd=-16;sd<=16;sd++)for(let yl=2;yl<=99;yl+=3){const d=v(sd,t,yl)-v(sd,t,yl-3>0?yl-3:1);if(d>.01)add('closer to the end zone is worse',d,{sp,pt,dt,t,yl,sd,a:v(sd,t,yl).toFixed(3)})}
 for(let sd=1;sd<=10;sd++)for(let i=1;i<T.length;i++){const d=v(sd,T[i-1],65)-v(sd,T[i],65);if(d>.004)add('less time hurts a leader with the ball',d,{sp,pt,dt,t:T[i],sd})}
}
for(const k in out){const a=out[k].sort((x,y)=>y[0]-x[0]);console.log('\n##',k,a.length);for(const [d,x] of a.filter((_,i)=>i<4||(i%Math.ceil(a.length/8))===0).slice(0,12))console.log(d.toFixed(3),JSON.stringify(x))}
