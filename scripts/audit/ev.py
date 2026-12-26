import pandas as pd,numpy as np,json,subprocess,sys
sys.path.insert(0,'/home/claude');import sv
d=pd.read_pickle('/home/claude/st.pkl');q=d[(d.qtr==4)&(d.down==1)&(d.game_seconds_remaining>0)].copy()
q=q[q.score_differential.abs()<=24]
q['out']=(~q.roof.isin(['dome','closed'])).astype(int)
q[['score_differential','yardline_100','game_seconds_remaining','sp','total_line','home','posteam_timeouts_remaining','defteam_timeouts_remaining','out']].fillna(3).to_json('/home/claude/q.json',orient='values')
open('/home/claude/ev.js','w').write('''globalThis.window=globalThis;require('/home/claude/toptactics/model.js');require('/home/claude/toptactics/engine.js');
const R=JSON.parse(require('fs').readFileSync('/home/claude/q.json')),o=[];const g0=ENGINE.game({spread:0,total:45,home:.5,outdoors:true,recv2h:false,pt:3,dt:3});
for(const [sd,yl,t,sp,tot,home,pt,dt,out] of R){const s={own:true,yl,sd,h:t,g:t,q:4};o.push([ENGINE.game({spread:sp,total:tot,home,outdoors:!!out,recv2h:false,pt,dt}).value(s),g0.value(s)])}
require('fs').writeFileSync('/home/claude/qo.json',JSON.stringify(o))''')
subprocess.run(['node','/home/claude/ev.js'],check=True)
o=np.array(json.load(open('/home/claude/qo.json')));q['e']=o[:,0];q['e0']=o[:,1]
q['s']=np.nan
yi=np.abs(sv.YB[None]-q.yardline_100.values[:,None]).argmin(1)
for a in(2015,2018,2021,2024):
    # leave out 3 seasons
    pd0=pd.read_pickle
    keep=q.season.between(a,a+2)
    full=pd.read_pickle('/home/claude/st.pkl');sv.pd.read_pickle=lambda p,full=full,a=a:full[~full.season.between(a,a+2)]
    v=sv.V();sv.pd.read_pickle=pd0
    t=q.game_seconds_remaining.values/10;lo=np.clip(np.floor(t).astype(int),0,179);w=t-lo;m=q.score_differential.values.astype(int)+30
    val=(1-w)*v[lo,m,yi]+w*v[lo+1,m,yi];q.loc[keep,'s']=val[keep.values]
q.to_pickle('/home/claude/ev.pkl');print(len(q),q.game_id.nunique())
