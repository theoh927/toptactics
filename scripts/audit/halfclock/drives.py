import pandas as pd,numpy as np
C=['game_id','season','week','qtr','quarter_seconds_remaining','fixed_drive','posteam','defteam','yardline_100','posteam_timeouts_remaining','defteam_timeouts_remaining','play_type','total_home_score','total_away_score','home_team','home_score','away_score','down','posteam_score','defteam_score','spread_line','total_line','ydstogo','play_id','kick_distance']
R=[];PU=[];H=[]
for y in range(2015,2027):
    d=pd.read_parquet(f'/home/claude/pbp/play_by_play_{y}.parquet',columns=C);h1=d[d.qtr<=2]
    E=h1.groupby('game_id')[['total_home_score','total_away_score']].last()
    q3=d[(d.qtr==3)&d.down.notna()].groupby('game_id').first()
    for g,z in E.iterrows():
        if g in q3.index:
            a=q3.loc[g];H.append((y,z.total_home_score-z.total_away_score,a.spread_line,a.total_line,a.posteam==a.home_team,np.sign(a.home_score-a.away_score)))
    s=h1[h1.down.notna()&h1.posteam.notna()&h1.play_type.isin(['run','pass','qb_kneel','punt','field_goal','qb_spike'])&(h1.qtr==2)]
    L=[(g,x) for (g,k),x in s.groupby(['game_id','fixed_drive'],sort=False)]
    for i,(g,x) in enumerate(L):
        a=x.iloc[0];h=a.posteam==a.home_team;z=E.loc[g];o,q=(z.total_home_score,z.total_away_score) if h else (z.total_away_score,z.total_home_score);sp=a.spread_line if h else -a.spread_line
        l=x.iloc[-1]
        if l.play_type=='punt' and i+1<len(L) and L[i+1][0]==g and L[i+1][1].iloc[0].posteam!=l.posteam:
            n=L[i+1][1].iloc[0];PU.append((y,l.yardline_100,n.yardline_100,l.quarter_seconds_remaining,n.quarter_seconds_remaining))
        if 8<=a.quarter_seconds_remaining<=125 and 30<=a.yardline_100<=99:
            R.append((y,a.week,g,a.posteam,a.quarter_seconds_remaining,a.yardline_100,a.posteam_timeouts_remaining,a.defteam_timeouts_remaining,a.total_line/2+sp/2,a.total_line/2-sp/2,o-a.posteam_score,q-a.defteam_score,x.play_type.eq('qb_kneel').all(),a.posteam_score-a.defteam_score))
pd.DataFrame(R,columns='y w g tm t yl to dto imp oimp own opp kn sd'.split()).to_pickle('/tmp/R.pkl');pd.DataFrame(PU,columns='y yl nyl t nt'.split()).to_pickle('/tmp/P.pkl');pd.DataFrame(H,columns='y d sp tot hrec res'.split()).to_pickle('/tmp/H.pkl')
print(len(R),len(PU),len(H))
