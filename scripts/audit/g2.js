globalThis.window=globalThis;const R='/home/claude/toptactics/';require(R+'model.js');require(process.argv[2]||R+'engine.js');
const B=[[1,1800],[3,900],[4,900,600],[4,600,300],[4,300,120],[4,120,10]],o={};
const old=JSON.parse(require('fs').readFileSync(R+'two.json')).rows;const keys=Object.keys(old);
for(const k of keys){o[k]=B.map(b=>{let s=0,n=0;const G=[ENGINE.game({spread:0,total:45,home:.5,outdoors:true,recv2h:false,pt:3,dt:3}),ENGINE.game({spread:0,total:45,home:.5,outdoors:true,recv2h:true,pt:3,dt:3})];
 const add=(q,t,g)=>{s+=g.two({q,t,sd:+k}).edge;n++};if(b[0]===1){for(const q of[1,2])for(let t=60;t<900;t+=120)for(const g of G)add(q,t,g)}else{const[q,hi,lo=0]=b;const st=(hi-lo)/10;for(let t=lo+st/2;t<hi;t+=st)add(q,Math.round(t),G[0])}
 return +(100*s/n).toFixed(2)})}
if(process.argv[3])require('fs').writeFileSync(process.argv[3],JSON.stringify({cols:JSON.parse(require('fs').readFileSync(R+'two.json')).cols,rows:o}));
for(const k of keys)console.log(k.padStart(4),old[k].map(x=>String(x).padStart(6)).join(''),'  |  ',o[k].map(x=>String(x).padStart(6)).join(''))
