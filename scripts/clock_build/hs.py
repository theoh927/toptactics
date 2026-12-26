# every clock moment in the last 1:40 of the first half: offense, clock running after an in-bounds play, and run calls. 2022 on (needs end-of-play stamps)
import pandas as pd,numpy as np,json
d=pd.read_pickle('pc.pkl');d=d[(d.season>=2022)&d.qtr.isin([2,4])&(d.half_seconds_remaining<=130)]
rows=[]
for gid,g in d.groupby(['game_id','qtr'],sort=False):
    g=g.reset_index(drop=True)
    for i in range(len(g)-1):
        a=g.loc[i]
        if a.play_type not in('run','pass') or a.qb_spike==1 or a.qb_kneel==1 or a.penalty==1 or a.touchdown==1 or a.interception==1 or a.fumble_lost==1 or a.incomplete_pass==1 or a.out_of_bounds==1 or pd.isna(a.spread_line): continue
        if a.qtr==4 and not(-16<=a.score_differential<=0): continue
        if a.qtr==2 and abs(a.score_differential)>16: continue
        j=i+1;b=g.loc[j];dto=False
        if b.timeout==1 and isinstance(b.timeout_team,str): 
            if b.timeout_team!=a.posteam: continue
            act='timeout';tc=b.quarter_seconds_remaining;j+=1
            if j>=len(g): continue
            b=g.loc[j]
        else: act=None
        if b.play_type in('no_play',None) or b.posteam!=a.posteam or pd.isna(b.down): 
            continue
        if act is None: act='spike' if b.qb_spike==1 else 'kneel' if b.play_type=='qb_kneel' else 'snap' if b.play_type in('run','pass') else 'fg' if b.play_type=='field_goal' else None
        if act is None: continue
        dur=a.e-a.w;dur=dur if 1<dur<14 else 5
        h=a.posteam==a.home_team
        rows.append(dict(id=f'{a.game_id}_{int(a.play_id)}',se=int(a.season),wk=int(a.week),q=int(a.qtr),tm=a.posteam,op=a.defteam,t0=int(a.quarter_seconds_remaining),t=max(0,int(round(a.quarter_seconds_remaining-dur))),dn=int(b.down),ytg=int(b.ydstogo),yl=int(b.yardline_100),n=int(a.posteam_timeouts_remaining),dt=int(a.defteam_timeouts_remaining),sd=int(a.score_differential),act=act,ts=int(b.quarter_seconds_remaining) if act!='timeout' else int(tc),wall=round(float(b.w-a.w),1) if act!='timeout' else -1,spread=float(a.spread_line if h else -a.spread_line),total=float(a.total_line),home=int(h),out=int(a.roof=='outdoors'),recv=int((a.home_opening_kickoff==0) if h else (a.home_opening_kickoff==1)),res=str(a.fixed_drive_result),nx=str(b.play_type),nd=str(b.desc)[:90],desc=str(a.desc)[:90]))
json.dump(rows,open('hs.json','w'));r=pd.DataFrame(rows);print(len(r),r.groupby(['q','act']).size())
