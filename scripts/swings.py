# Every enforced flag this season where we can tell what the play would have been without it. Writes data/swings.json for scripts/swings.js
import pandas as pd,json,re
d=pd.read_csv('data/pbp.csv.gz',low_memory=False);d=d[d.season_type.isin(['REG','POST'])].reset_index(drop=True)
N=lambda t:{'LA':'LAR'}.get(t,t);F=lambda t:{'JAC':'JAX','LAR':'LA'}.get(t,t)
need=['spread_line','total_line','posteam_timeouts_remaining','defteam_timeouts_remaining','score_differential','down','ydstogo','yardline_100']
LAST=40;out=[];skip={}
def no(k): skip[k]=skip.get(k,0)+1
def clean(s): return re.sub(r'\s+',' ',re.sub(r'\b\d{1,2}-(?=[A-Z])','',re.sub(r'^\(\d*:?\d+\)\s*|\((Shotgun|No Huddle|No Huddle, Shotgun)\)\s*','',s))).strip()
for i,r in d[d.down.isin([1,2,3,4])&(d.qtr<=4)&d.desc.str.contains('penalty on',case=False,na=False)].dropna(subset=need).iterrows():
    s=str(r.desc);fl=re.findall(r'penalty on ([A-Z]{2,3})(-[^,]*)?, ([^,]+), (declined|offsetting|superseded|\d+ yards?)',s,flags=re.I)
    if len(fl)!=1 or len(re.findall('penalty on',s,flags=re.I))!=1: no('more than one flag');continue
    team,who,foul,what=fl[0]
    if not re.match(r'\d',what): continue
    if r.qtr in(2,4) and r.quarter_seconds_remaining<=LAST: no('last 40 seconds of a half');continue
    pre=re.split(r'penalty on',s,flags=re.I)[0];y=r.yardline_100;w=None
    if re.search(r'punt|kicks |extra point|field goal|TWO-POINT|kneels|spiked|REVERSED|FUMBLE|MUFF|SAFETY|Lateral',pre,flags=re.I): no('kick, fumble or review');continue
    if 'INTERCEPT' in pre:
        if 'TOUCHDOWN' in pre: w=dict(k='pick6')
        else:
            m=re.findall(r'(?:to|at) (?:([A-Z]{2,3}) (-?\d+)|(50))(?= for|[. (])',pre.split('INTERCEPTED')[1])
            if not m: no('unclear');continue
            t,n,mid=m[-1];n=50 if mid else int(n)
            own=n if (mid or F(t)==r.defteam) else 100-n  # yards from the new offense's own goal line
            w=dict(k='int',yl=int(min(99,max(1,100-(20 if own<=0 else own)))))
    elif 'TOUCHDOWN' in pre:
        if r.play_type!='no_play': no('touchdown counted');continue
        w=dict(k='td')
    elif not re.search(r'pass|sacked|scramble|left|right|up the middle|guard|tackle| end ',pre): w=dict(k='snap',dn=int(r.down),ytg=int(r.ydstogo),yl=int(y))
    else:
        m=re.search(r'for (-?\d+) yards?',pre);g=0 if ('incomplete' in pre or 'for no gain' in pre) else int(m[1]) if m else None
        if g is None or y-g<=0 or y-g>=100: no('unclear');continue
        w=dict(k='down',dn=1,ytg=10,yl=int(y-g),g=g) if g>=r.ydstogo else dict(k='down',dn=int(r.down)+1,ytg=int(r.ydstogo-g),yl=int(y-g),g=g)
    if w['k'] in('td','int','pick6') and r.play_type!='no_play': no('the play counted');continue
    n=d.loc[i+1:i+4];n=n[n.down.notna()&(n.game_id==r.game_id)&(n.fixed_drive==r.fixed_drive)]
    if not len(n) or n.iloc[0].posteam!=r.posteam or n.iloc[0].qtr!=r.qtr: no('next play unclear');continue
    n=n.iloc[0];h=r.posteam==r.home_team;by='off' if F(team)==r.posteam else 'def'
    out.append(dict(se=int(r.season),id=f'{r.game_id}_{int(r.play_id)}',w=int(r.week),g=f'{N(r.away_team)} at {N(r.home_team)}',tm=N(r.posteam),op=N(r.defteam),q=int(r.qtr),t=int(r.quarter_seconds_remaining),sd=int(r.score_differential),dn=int(r.down),ytg=int(r.ydstogo),yl=int(y),
        pt=int(r.posteam_timeouts_remaining),dt=int(r.defteam_timeouts_remaining),spread=float(r.spread_line if h else -r.spread_line),total=float(r.total_line),home=int(h),out=bool(r.roof=='outdoors'),recv=bool((r.home_opening_kickoff==0) if h else (r.home_opening_kickoff==1)),
        by=by,foul=foul.strip(),yds=int(re.match(r'\d+',what)[0]),without=w,to=dict(dn=int(n.down),ytg=int(n.ydstogo),yl=int(n.yardline_100)),desc=clean(pre)[:240],hw=int(r.home_score),aw=int(r.away_score),chk=[None if pd.isna(r.vegas_wp) else float(r.vegas_wp),None if pd.isna(n.vegas_wp) else float(n.vegas_wp)]))
json.dump(out,open('data/swings.json','w'));print(len(out),skip)
