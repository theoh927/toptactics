# The plays scripts/clock.js needs to review clock management: snap time, end time, clock and timeouts for every play. Writes data/clock.json
import pandas as pd,json,re,sys
SRC=sys.argv[1] if len(sys.argv)>1 else 'data/pbp.csv.gz'
C='game_id season week season_type play_id qtr quarter_seconds_remaining time_of_day end_clock_time posteam home_team away_team down ydstogo yardline_100 yards_gained desc play_type qb_spike qb_kneel timeout timeout_team penalty touchdown interception fumble_lost incomplete_pass out_of_bounds safety home_timeouts_remaining away_timeouts_remaining total_home_score total_away_score spread_line total_line roof home_opening_kickoff fixed_drive fixed_drive_result home_score away_score replay_or_challenge_result qb_scramble qb_dropback weather'.split()
d=pd.read_parquet(SRC,columns=C) if SRC.endswith('parquet') else pd.read_csv(SRC,low_memory=False)[C]
d=d[d.season_type.isin(['REG','POST'])&(d.qtr<=4)&d.spread_line.notna()]
for a,b in(('time_of_day','w'),('end_clock_time','e')):
    x=pd.to_datetime(d[a],errors='coerce',utc=True,format='ISO8601');d[b]=(x-pd.Timestamp('2020-01-01',tz='UTC')).dt.total_seconds()
L=dict(LA='LAR');N=lambda t:L.get(t,t);I=lambda v,z=0:z if pd.isna(v) else int(v);out=[]
for gid,g in d.groupby('game_id',sort=False):
    a=g.iloc[0];H,A=N(a.home_team),N(a.away_team);P=[];to={H:3,A:3};q0=1;hs=as_=0;thr={H:[0,0],A:[0,0]};wet=int(a.roof in('outdoors','open') and bool(re.search(r'\brain|shower|drizzle|snow',str(a.weather),re.I)) and not re.search(r'chance|0%',str(a.weather),re.I))
    for r in g.itertuples():
        s=str(r.desc)
        if r.qtr>=3 and q0<3: to={H:3,A:3}
        q0=r.qtr;m=re.search(r'Timeout #(\d) by (\w+)(?: at (\d+):(\d+))?',s);t=I(r.quarter_seconds_remaining,None);chal=re.search(r'\(Timeout #(\d)',s) if 'challenged' in s and r.timeout==1 else None
        if t is None and not(m and m[3]): continue
        base=dict(id=int(r.play_id),q=int(r.qtr),t=t,w=None if pd.isna(r.w) else round(r.w,1),e=None if pd.isna(r.e) else round(r.e,1),hs=hs,as_=as_,to=dict(to),drive=I(r.fixed_drive))
        if m and r.timeout==1 and not chal:
            by=N(r.timeout_team) if isinstance(r.timeout_team,str) else N(m[2]);n=int(m[1])
            if by in to: P.append({**base,'t':int(m[3])*60+int(m[4]) if m[3] else t,'k':'timeout','by':by,'n':n,'lost':0,'inj':int('njur' in s)});to[by]=min(to[by],3-n)
            continue
        if not isinstance(r.posteam,str) and not chal: continue
        k='pass' if r.qb_scramble==1 else 'spike' if r.qb_spike==1 else 'kneel' if r.qb_kneel==1 else {'run':'run','pass':'pass','punt':'punt','field_goal':'fg'}.get(r.play_type,'other')
        ok=not(r.penalty==1 or r.touchdown==1 or r.interception==1 or r.fumble_lost==1 or r.safety==1 or 'REVERSED' in s or 'challenged' in s)
        if isinstance(r.posteam,str): P.append({**base,'k':k,'tm':N(r.posteam),'dn':I(r.down),'ytg':I(r.ydstogo),'yl':I(r.yardline_100),'gain':I(r.yards_gained),'pen':int(r.penalty==1 or bool(re.search(r'Aborted|FUMBLES, (?:recovered by|and recovers).*(?:pass|sacked)',s))),'y':round((thr[N(r.posteam)][1]-5.9*thr[N(r.posteam)][0])/(thr[N(r.posteam)][0]+20),1),'res':'td' if r.touchdown==1 and r.interception!=1 and r.fumble_lost!=1 else 'to' if r.interception==1 or r.fumble_lost==1 else 'inc' if r.incomplete_pass==1 else '','ok':int(ok),'live':int(ok and k in('run','pass') and r.incomplete_pass!=1 and (r.out_of_bounds!=1))})
        if chal and isinstance(r.timeout_team,str):
            by=N(r.timeout_team);n=int(chal[1]);P.append({**base,'id':f'{int(r.play_id)}c','k':'timeout','by':by,'n':n,'lost':1,'inj':0,'to':dict(to)});to[by]=min(to.get(by,3),3-n)
        if isinstance(r.posteam,str) and r.qb_dropback==1 and r.play_type!='no_play': v=thr[N(r.posteam)];v[0]+=1;v[1]+=I(r.yards_gained)+(-45 if r.interception==1 else 20 if r.touchdown==1 and r.fumble_lost!=1 else 0)
        hs,as_=I(r.total_home_score,hs),I(r.total_away_score,as_)
    for p in P: p['as']=p.pop('as_')
    out.append(dict(id=gid,se=int(a.season),w=int(a.week),g=f'{A} at {H}',home=H,away=A,spread=float(a.spread_line),total=float(a.total_line),out=int(a.roof=='outdoors'),wet=wet,recvHome=int(a.home_opening_kickoff==0),fin=[I(a.home_score),I(a.away_score)],res={f"{int(q)}{N(t)}{int(x)}":str(y) for (q,t,x),y in g[g.qtr.isin([2,4])&g.posteam.notna()].groupby(['qtr','posteam','fixed_drive']).fixed_drive_result.last().items()},P=P))
json.dump(out,open('data/clock.json','w'),separators=(',',':'));print('games',len(out),'plays',sum(len(x['P']) for x in out))
