import pandas as pd,numpy as np
x=pd.read_pickle('late.pkl');x['today']=((x.cpv-5.9*x.cpn)/(x.cpn+20)).round(2)
x=x[(x.t<=300)&(x.t>=5)&((x.sd.between(1,8))|(x.sd.between(-2,0)&(x.yardline_100<=40)&(x.t<=150)))]
h=(x.posteam==x.home_team).values;w=np.where(x.home_score==x.away_score,.5,np.where(h,x.home_score>x.away_score,x.away_score>x.home_score))
r=pd.DataFrame(dict(gid=x.game_id,pid=x.play_id.astype(int),se=x.season,wk=x.week,tm=x.posteam,sd=x.sd.astype(int),t=x.t.astype(int),yl=x.yardline_100.astype(int),dn=x.down.astype(int),ytg=x.ydstogo.astype(int),n=x.posteam_timeouts_remaining.astype(int),m=x.defteam_timeouts_remaining.astype(int),spread=x.sp,total=x.total_line,home=h*1,out=(x.roof=='outdoors')*1,y=x.today,r=x.rain,k=x.k,win=w))
g=r.gid.drop_duplicates();rng=np.random.default_rng(5);old=g[~g.str.startswith('2026')];keep=set(g[g.str.startswith('2026')])|set(rng.choice(old,min(900,len(old)),replace=False))
r=r[r.gid.isin(keep)];print(len(r),r.gid.nunique(),(r.se==2026).sum(),r.groupby('sd').size().to_dict());r.to_csv('hv.csv',index=False)
