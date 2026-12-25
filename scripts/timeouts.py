# Every timeout this season: who, when, how many were left. Writes data/timeouts.json for scripts/timeouts.js
import pandas as pd,json,re,sys
# to rebuild scripts/timeout_history.json and data/timeout_states.json (for scripts/timeout_value.js): python scripts/timeouts.py history <season files>
HIST=len(sys.argv)>2 and sys.argv[1]=='history'
C='game_id season week season_type play_id qtr quarter_seconds_remaining half_seconds_remaining timeout timeout_team posteam defteam home_team away_team desc play_type posteam_timeouts_remaining defteam_timeouts_remaining down ydstogo yardline_100 score_differential fixed_drive fixed_drive_result home_score away_score spread_line total_line roof home_opening_kickoff incomplete_pass replay_or_challenge_result total_home_score total_away_score'.split()
d=pd.concat([pd.read_parquet(f,columns=C) for f in sys.argv[2:]],ignore_index=True) if HIST else pd.read_csv('data/pbp.csv.gz',low_memory=False)[C]
d=d[d.season_type.isin(['REG','POST'])&(d.qtr<=4)].reset_index(drop=True)
L=dict(LA='LAR');N=lambda t:L.get(t,t)
EARLY=300          # more than this left in the half, so it was not about saving clock
NEED={1:120,2:240} # when timeouts start to matter: 2:00 before halftime, 4:00 before the end
half=lambda q:1 if q<=2 else 2
clock=lambda q,t:int(t)+(900 if q%2 else 0)
def state(r):
    h=r.posteam==r.home_team
    return dict(q=int(r.qtr),t=int(r.quarter_seconds_remaining),yl=int(r.yardline_100),sd=int(r.score_differential),pt=int(r.posteam_timeouts_remaining),dt=int(r.defteam_timeouts_remaining),spread=float(r.spread_line if h else -r.spread_line),total=float(r.total_line),home=int(h),out=int(r.roof=='outdoors'),recv=int((r.home_opening_kickoff==0) if h else (r.home_opening_kickoff==1)),tm=N(r.posteam),op=N(r.defteam))
rows=[];halves=[];states=[]
for gid,g in d.groupby('game_id',sort=False):
    g=g.reset_index(drop=True);a=g.iloc[0];nm=f'{N(a.away_team)} at {N(a.home_team)}';T=[N(a.away_team),N(a.home_team)];fin={T[0]:int(a.away_score),T[1]:int(a.home_score)};mine=[]
    for i,r in g[g.timeout==1].iterrows():
        s=str(r.desc);m=re.search(r'Timeout #(\d)',s)
        if not m or not isinstance(r.timeout_team,str): continue
        if pd.isna(r.quarter_seconds_remaining) and ' at ' not in s: continue
        c='challenged' in s;at=re.search(r'Timeout #\d by \w+ at (\d+):(\d+)',s);t=int(at[1])*60+int(at[2]) if at else int(r.quarter_seconds_remaining)
        tm=N(r.timeout_team);b=dict(se=int(r.season),w=int(r.week),g=nm,id=f'{gid}_{int(r.play_id)}',tm=tm,op=[x for x in T if x!=tm][0],q=int(r.qtr),t=t,n=int(m[1]),k='c' if c else 'i' if 'njur' in s else 'u',h=half(r.qtr),hs=clock(r.qtr,t))
        hs,as_=int(r.total_home_score),int(r.total_away_score);b['sd']=(hs-as_) if tm==T[1] else (as_-hs)
        x=g.loc[i+1:i+3];x=x[x.down.notna()&x.posteam.notna()]
        if not c and len(x):
            x=x.iloc[0];p=g.loc[:i-1].iloc[-1] if i else None
            b.update(off=int(N(x.posteam)==tm),dn=int(x.down),ytg=int(x.ydstogo),yl=int(x.yardline_100),st=int(p is not None and (p.incomplete_pass==1 or p.play_type not in('run','pass','no_play','qb_kneel'))))
        mine.append(b)
    rows+=mine
    f=g[(g.down==1)&g.posteam.notna()&g.posteam_timeouts_remaining.notna()&g.spread_line.notna()&g.score_differential.notna()&(g.quarter_seconds_remaining>0)]
    f=f.assign(hs=[clock(q,t) for q,t in zip(f.qtr,f.quarter_seconds_remaining)],h=[half(q) for q in f.qtr])
    for h in(1,2):
        x=f[f.h==h]
        if not len(x): continue
        n=x[(x.hs<=NEED[h])&(x.hs>NEED[h]*.4)];z=dict(se=int(a.season),w=int(a.week),g=nm,h=h,fin=fin,s=state(n.iloc[0]) if len(n) else None)
        # the last time each team had the ball in the half, and how it ended
        last=g[g.posteam.notna()&g.down.notna()&(g.qtr.isin([1,2] if h==1 else [3,4]))]
        z['end']={N(tm):[str(y.fixed_drive_result.iloc[-1]),clock(y.qtr.iloc[-1],y.quarter_seconds_remaining.iloc[-1])] for tm,y in last.groupby('posteam')}
        halves.append(z)
        if HIST and len(n):
            tk=[]
            for r in x[x.hs>NEED[h]].itertuples(): tk.append([r.hs,int(r.score_differential)*(1 if r.posteam==r.home_team else -1),int(r.posteam_timeouts_remaining if r.posteam==r.home_team else r.defteam_timeouts_remaining),int(r.defteam_timeouts_remaining if r.posteam==r.home_team else r.posteam_timeouts_remaining)])
            states.append(dict(h=h,s=z['s'],track=tk))
if HIST:
    out=[{k:r[k] for k in('se','w','g','tm','q','t','h','hs')} for r in rows if r['n']==3 and r['hs']>EARLY]
    gm=d.groupby('season').game_id.nunique();E=pd.DataFrame([dict(se=r['se'],h=r['h'],k=r['k']) for r in rows if r['hs']>EARLY and r['k']!='i'])
    rate={int(y):[round(float(((E.se==y)&(E.h==h)&(E.k=='u')).sum()/gm[y]/2),3) for h in(1,2)]+[round(float(((E.se==y)&(E.k=='c')).sum()/gm[y]/2),3)] for y in gm.index}
    json.dump(dict(gone=out,rate=rate),open('scripts/timeout_history.json','w'),separators=(',',':'));json.dump(states,open('data/timeout_states.json','w'));print(len(out),rate,len(states))
else:
    json.dump(dict(season=int(d.season.max()),week=int(d.week.max()),rows=rows,halves=halves,chal=[int((d.desc.str.contains('challenged',na=False)&(d.replay_or_challenge_result==x)).sum()) for x in('reversed','upheld')],games={N(t):int(n) for t,n in pd.concat([d.drop_duplicates('game_id').home_team,d.drop_duplicates('game_id').away_team]).value_counts().items()}),open('data/timeouts.json','w'));print('timeouts',len(rows),'halves',len(halves))
