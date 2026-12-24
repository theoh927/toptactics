# Season-to-date team numbers shown beside each call. Each entry is cumulative through that week, so a call never sees its own game.
# Sneak flags: FTN Data via nflverse, CC BY-SA 4.0.
import pandas as pd,json,os
d=pd.read_csv('data/pbp.csv.gz',low_memory=False);d=d[d.posteam.notna()];WK=int(d.week.max());L=dict(LA='LAR')
d['tm']=d.posteam.replace(L);p=d[d.play_type.isin(['run','pass'])&(d.two_point_attempt!=1)].copy()
p['c']=((p.first_down==1)|((p.touchdown==1)&(p.td_team==p.posteam)))*1
p['ch']=0;p['sn']=0
if os.path.exists('data/ftn.csv'):
    f=pd.read_csv('data/ftn.csv',low_memory=False)[['nflverse_game_id','nflverse_play_id','is_qb_sneak']];k=f.is_qb_sneak.astype(str).str.lower().isin(['true','1','1.0'])*1
    q=dict(zip(zip(f.nflverse_game_id,f.nflverse_play_id),k));v=[q.get((g,i)) for g,i in zip(p.game_id,p.play_id)];p['ch']=[int(x is not None) for x in v];p['sn']=[x or 0 for x in v]
a=p[p.down==4];b=p[p.down.isin([3,4])&(p.ydstogo==1)]
def row(a,b):s=b[b.sn==1];return [len(a),int(a.c.sum()),len(b),int(b.c.sum()),int(b.ch.sum()),len(s),int(s.c.sum())]
T={t:[row(a[(a.tm==t)&(a.week<=w)],b[(b.tm==t)&(b.week<=w)]) for w in range(1,WK+1)] for t in sorted(p.tm.unique())}
LG=[row(a[a.week<=w],b[b.week<=w]) for w in range(1,WK+1)]
# how each coach has acted, by how good going for it was. Decided games left out, as on the Coaches page
C={r['id']:r['c'] for r in json.load(open('data/rows.json'))};band=lambda e:0 if e>=.02 else 1 if e>=.01 else 2 if e>0 else 3 if e>-.01 else 4 if e>-.02 else 5
K={};G=[[[0,0] for _ in range(6)] for _ in range(WK)]
for w in json.load(open('season.json'))['weeks']:
    for r in json.load(open(f'weeks/{w}.json')):
        if r['k']!='4' or not .03<r['wp']<.97:continue
        k=K.setdefault(C[r['id']]+'|'+r['tm'],[[[0,0] for _ in range(6)] for _ in range(WK)])
        for x in(k,G):
            for i in range(w-1,WK):z=x[i][band(r['e'])];z[0]+=r['ch']=='go';z[1]+=1
# kickoff conditions for each game: [roof, temperature, wind mph, sky]
import re
def wx(r):
    s=str(r.weather) if isinstance(r.weather,str) else '';t=re.search(r'Temp: (-?\d+)',s);w=re.search(r'Wind: ?[A-Za-z]* ?(\d+) ?mph',s);k=re.split(r'\s*Temp:',s)[0].strip()
    return [str(r.roof),int(t[1]) if t else None,int(w[1]) if w else None,k[:40]]
W={r.game_id:wx(r) for r in d.drop_duplicates('game_id').itertuples()}
json.dump(dict(week=WK,wx=W,teams=T,league=LG,coaches=K,coachLeague=G),open('context.json','w'),separators=(',',':'))
print('context',WK,LG[-1],[round(g/n,2) for g,n in G[-1]],os.path.getsize('context.json'))
