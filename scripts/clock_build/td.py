import pandas as pd,numpy as np,json
d=pd.read_pickle('pc.pkl')
H=d[(d.half_seconds_remaining<=120)&(d.half_seconds_remaining>4)&d.qtr.isin([2,4])&((d.qtr==2)|(d.score_differential.between(-16,0)))&d.play_type.isin(['run','pass'])&(d.penalty!=1)&(d.qb_spike!=1)]
j=json.load(open('clock_plays.json'));Z=[0]+j['z']
for k,pt in(('p','pass'),('r','run')):
    X=H[H.play_type==pt];td=((X.touchdown==1)&(X.interception!=1)&(X.fumble_lost!=1)).astype(float).values;yl=X.yardline_100.values.astype(float);T=[]
    for y in range(1,100):
        bw=max(.7,y*.12);w=np.exp(-.5*((yl-y)/bw)**2);T.append(round(float((w*td).sum()/w.sum()),4))
    j[k+'td']=T;O=[]
    for a,b in zip(Z,Z[1:]):
        x=X[(X.yardline_100>a)&(X.yardline_100<=b)&~((X.touchdown==1)&(X.interception!=1)&(X.fumble_lost!=1))];N=len(x);it=(x.interception==1)|(x.fumble_lost==1);inc=x.incomplete_pass==1;o=[['i',0,round(inc.sum()/N,5)],['x',0,round(it.sum()/N,5)]]
        for t,m in(('o',x.out_of_bounds==1),('n',x.out_of_bounds!=1)):
            y=np.sort(x[m&~inc&~it].yards_gained.values)
            for c in np.array_split(y,min(8 if t=='n' else 4,max(1,len(y)//8))):
                if len(c): o.append([t,int(round(c.mean())),round(len(c)/N,5)])
        O.append(o)
    j[k]=O
json.dump(j,open('clock_plays.json','w'),separators=(',',':'));print(j['ptd'][:10],j['rtd'][:10],j['ptd'][17],j['ptd'][40])
p='/home/claude/toptactics/clock.js';s=open(p).read()
a="const L = D[k][zone(yl)]; let v = 0; ytg = fix(yl, ytg);\n      for (const [c, g, p] of L) {"
assert a in s
s=s.replace(a,"const L = D[k][zone(yl)], td = D[k + 'td'][yl - 1]; ytg = fix(yl, ytg); let v = td * o.end.td(Math.max(0, t - T.play), n);\n      for (const [c, g0, p0] of L) {\n        const p = p0 * (1 - td), g = Math.min(g0, yl - 1);")
s=s.replace("const t2 = Math.max(0, t - (c === 'i' ? T.inc : T.play)); if (g >= yl) { v += p * o.end.td(t2, n); continue }\n        const y = Math.min(99, yl - g), first = c !== 'i' && g >= ytg, d","const t2 = Math.max(0, t - (c === 'i' ? T.inc : T.play));\n        const y = Math.min(99, yl - g), first = c !== 'i' && g >= ytg && ytg < yl, d")
open(p,'w').write(s)
