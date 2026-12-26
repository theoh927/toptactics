import sys;sys.path.insert(0,'/home/claude')
exec(open('/home/claude/fix.py').read().split("if __name__")[0].replace("E0=grid();np.save('/home/claude/E0.npy',E0)","E0=np.load('/home/claude/E0.npy')"))
import glob
sv.pd.read_pickle=lambda p:full
D=tame(table(sv.V(),False))*.5
json.dump({'D':D.round(3).tolist(),'T':TG.tolist(),'Y':sv.YB.tolist()},open('/home/claude/full.json','w'))
s=open('/home/claude/toptactics/engine.js').read()
s=s.replace("smemo.set(key, w); return w;","if(g<=900&&g>=60&&w>1e-6&&w<1-1e-6){const F=globalThis.FULL,m=Math.max(-20,Math.min(20,sd))+20;let i=0;while(i<F.T.length-2&&F.T[i+1]<=g)i++;const u=(g-F.T[i])/(F.T[i+1]-F.T[i]);let j=0;const yy=Math.max(1,Math.min(98,yl));while(j<F.Y.length-2&&F.Y[j+1]<=yy)j++;const v=(yy-F.Y[j])/(F.Y[j+1]-F.Y[j]);const f=(a)=>(1-v)*F.D[a][m][j]+v*F.D[a][m][j+1],dd=(1-u)*f(i)+u*f(i+1);w=own?logis(L(w)+dd):1-logis(L(1-w)+dd)}smemo.set(key, w); return w;")
open('/home/claude/engine_full.js','w').write(s)
open('/home/claude/f4.js','w').write('''globalThis.window=globalThis;const fs=require('fs'),R='/home/claude/toptactics/';globalThis.FULL=JSON.parse(fs.readFileSync('/home/claude/full.json'));require(R+'model.js');require('/home/claude/engine_full.js');
const F=[];for(let w=1;w<=16;w++)F.push(...JSON.parse(fs.readFileSync(R+`weeks/${w}.json`)));const X=F.filter(r=>r.k==='4'&&r.q===4&&r.t>=60);let fl=0,big=0;const o=[];
for(const r of X){const v=ENGINE.game({a:r.a,spread:r.spread,total:r.total,home:r.home,outdoors:r.out,recv2h:r.recv,pt:r.pt,dt:r.dt}).fourth(r);const a=r.e>=.02?1:r.e<=-.02?-1:0,b=v.edge>=.02?1:v.edge<=-.02?-1:0;if(Math.abs(v.edge-r.e)>=.02)big++;if(a!==b){fl++;o.push([r.tm,r.w,r.t,'sd',r.sd,r.ytg+'@'+r.yl,r.ch,r.e,+v.edge.toFixed(3)])}}
console.log('Q4 4th downs',X.length,'moved 2+',big,'label changes',fl,'reversed',o.filter(x=>x[7]*x[8]<0&&Math.min(Math.abs(x[7]),Math.abs(x[8]))>=.02).length);o.sort((a,b)=>Math.abs(b[8]-b[7])-Math.abs(a[8]-a[7]));console.log(o.slice(0,22).map(x=>x.join(' ')).join('\\n'))''')
subprocess.run(['node','/home/claude/f4.js'])
