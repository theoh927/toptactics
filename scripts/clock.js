// Reviews clock management in every game this season. Reads data/clock.json, writes clock.json for the clock page, the team pages and Live
globalThis.window=globalThis;require('../model.js');require('../engine.js');const fs=require('fs'),C=require('../clock.js'),M=require('../moments.js');C.data=JSON.parse(fs.readFileSync('clock_plays.json'));
const SRC=process.argv[2]||'data/clock.json',OUT=process.argv[3]||'data/moments.json',[I,K]=(process.argv[4]||'0/1').split('/').map(Number),G=JSON.parse(fs.readFileSync(SRC)),all=[];let t=Date.now();
G.forEach((g,i)=>{if(i%K!==I)return;for(const m of M.find(g,g.P)){m.fin=[m.tm===g.home?g.fin[0]:g.fin[1],m.tm===g.home?g.fin[1]:g.fin[0]];all.push(m)}});
fs.writeFileSync(OUT,JSON.stringify(all));console.log(all.length,Date.now()-t,'ms',JSON.stringify(all.reduce((m,r)=>(m[r.k]=(m[r.k]||0)+1,m),{})));
