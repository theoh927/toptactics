import pandas as pd,numpy as np,json
d=pd.read_pickle('pc.pkl');g=d.groupby('game_id')
H=d[(d.half_seconds_remaining<=120)&(d.half_seconds_remaining>4)&d.qtr.isin([2,4])&((d.qtr==2)|(d.score_differential.between(-16,0)))&d.play_type.isin(['run','pass'])&(d.penalty!=1)&(d.qb_spike!=1)]
Z=[0,5,10,20,35,50,99];O={'p':[],'r':[]}
for k,m in(('p',H.play_type=='pass'),('r',H.play_type=='run')):
    X=H[m]
    for a,b in zip(Z,Z[1:]):
        x=X[(X.yardline_100>a)&(X.yardline_100<=b)];N=len(x);o=[]
        inc=(x.incomplete_pass==1);it=(x.interception==1)|(x.fumble_lost==1)
        o.append(['i',0,inc.sum()/N]);o.append(['x',0,it.sum()/N])
        for t,mm in(('o',x.out_of_bounds==1),('n',x.out_of_bounds!=1)):
            y=np.sort(x[mm&~inc&~it].yards_gained.values);q=len(y);nb=12 if t=='n' else 6
            for c in np.array_split(y,min(nb,max(1,q//8))): 
                if len(c): o.append([t,int(round(c.mean())),len(c)/N])
        O[k].append([[t,g_,round(p,5)] for t,g_,p in o])
json.dump(dict(z=Z[1:],p=O['p'],r=O['r']),open('clock_plays.json','w'),separators=(',',':'))
# test states: every snap of 1st&10 (or any) between :100 and :20 in the 2nd quarter
s=d[(d.qtr==2)&d.half_seconds_remaining.between(15,110)&d.play_type.isin(['run','pass'])&d.score_differential.between(-14,14)&d.spread_line.notna()&d.yardline_100.between(1,90)]
h=(s.posteam==s.home_team).values
R=pd.DataFrame(dict(gid=s.game_id,se=s.season,t=s.half_seconds_remaining.astype(int),yl=s.yardline_100.astype(int),dn=s.down.fillna(1).astype(int),ytg=s.ydstogo.astype(int),n=s.posteam_timeouts_remaining.astype(int),sd=s.score_differential.astype(int),out=(s.roof=='outdoors').astype(int),res=s.fixed_drive_result.map({'Touchdown':7,'Field goal':3}).fillna(0).astype(int),hurry=((s.p_posteam==s.posteam)&(s.p_incomplete_pass!=1)&(s.p_out_of_bounds!=1)&(s.p_timeout!=1)&(s.p_penalty!=1)&(s.p_play_type.isin(['run','pass']))).astype(int)))
R.to_csv('dp_states.csv',index=False);print(len(R))
