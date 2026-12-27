import pandas as pd
C=['game_id','season','week','qtr','quarter_seconds_remaining','posteam','defteam','yardline_100','posteam_timeouts_remaining','defteam_timeouts_remaining','play_type','down','timeout','timeout_team','score_differential','play_id','fixed_drive','desc','incomplete_pass','out_of_bounds','first_down','penalty']
tot=[]
for y in range(2018,2027):
    d=pd.read_parquet(f'/home/claude/pbp/play_by_play_{y}.parquet',columns=C);d=d[d.qtr==2].sort_values(['game_id','play_id'])
    for g,x in d.groupby('game_id'):
        r=x.to_dict('records')
        for i,p in enumerate(r):
            if p['down']!=3 or p['play_type'] not in('run','pass') or p['first_down']==1 or p['incomplete_pass']==1 or p['penalty']==1 or p['out_of_bounds']==1: continue
            if not 65<=p['quarter_seconds_remaining']<=119 or not p['defteam_timeouts_remaining']>=1: continue
            j=i+1;to=None
            while j<len(r) and r[j]['play_type'] in(None,'no_play') or j<len(r) and pd.isna(r[j]['down']):
                if r[j]['timeout']==1 and to is None: to=r[j]['timeout_team']
                j+=1
            if j>=len(r) or r[j]['play_type']!='punt': continue
            n=r[j];burn=p['quarter_seconds_remaining']-n['quarter_seconds_remaining']
            tot.append((y,p['week'],g,p['defteam'],p['quarter_seconds_remaining'],n['quarter_seconds_remaining'],burn,p['defteam_timeouts_remaining'],p['posteam_timeouts_remaining'],to==p['defteam'],to==p['posteam'],-p['score_differential']))
D=pd.DataFrame(tot,columns='y w g tm t punt burn to opp call off sd'.split());D=D[~D.off]
print(D.groupby('y').call.agg(['size','sum','mean']))
print('by own TO',D.groupby('to').call.agg(['size','mean']));print('by opp TO',D.groupby('opp').call.agg(['size','mean']))
print('3 v 3',D[(D.to==3)&(D.opp==3)].call.agg(['size','mean']),'tied',D[D.sd==0].call.agg(['size','mean']))
n=D[(D.y==2026)&~D.call];print(n[['w','g','tm','t','punt','to','opp','sd']].to_string())
print('=======')
D['let']=D.burn>=25;D['mid']=D.burn.between(13,24)
print(D.groupby('y')[['let','mid']].agg(['sum']).assign(n=D.groupby('y').size()))
for a in (1,2,3): print('own',a,'opp',{b:(int(x.let.sum()),len(x)) for b,x in D[D.to==a].groupby('opp')})
print('t<=95',D[D.t<=95].let.agg(['sum','size']),'tied or within 3',D[D.sd.abs()<=3].let.agg(['sum','size']))
print(D[D.let][['y','w','g','tm','t','punt','to','opp','sd']].to_string())
# offense form of the team deciding, before the play
R=[]
for y,G in D.groupby('y'):
    d=pd.read_parquet(f'/home/claude/pbp/play_by_play_{y}.parquet',columns=['game_id','qtr','quarter_seconds_remaining','posteam','play_type','yards_gained']);d=d[(d.qtr<=2)&d.play_type.isin(['run','pass'])]
    for r in G.itertuples():
        x=d[(d.game_id==r.g)&(d.posteam==r.tm)&((d.qtr==1)|(d.quarter_seconds_remaining>r.t))];R.append((r.let,len(x),x.yards_gained.mean(),r.opp,r.to))
R=pd.DataFrame(R,columns='let n ypp opp to'.split());R=R[R.n>=10]
print('weak',R[R.ypp<=4.5].let.agg(['sum','size']),'better',R[R.ypp>4.5].let.agg(['sum','size']),'weak & opp3',R[(R.ypp<=4.5)&(R.opp==3)].let.agg(['sum','size']))
