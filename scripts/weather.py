# Hourly weather for outdoor games, from airport stations near each stadium
# (Iowa Environmental Mesonet, https://mesonet.agron.iastate.edu, public ASOS/METAR observations).
#   python scripts/weather.py            this season's games -> hourly.json
#   python scripts/weather.py history    games in scripts/wx_games.json -> scripts/wx_history.json (one-time research)
# Each game: [first hour (UTC hours since 1970), [temp F, wind mph, gust mph, rain or snow in the last hour (inches), falling: 0 no, 1 rain, 2 snow] for 6 hours]
import csv, io, json, os, sys, time, urllib.request, urllib.parse
from datetime import datetime, timedelta, timezone
ST = dict(ATL97='ATL', BAL00='BWI', BOS00='OWD', BUF00='BUF', CAR00='CLT', CHI98='MDW', CIN00='LUK', CLE00='BKL', DAL00='GKY', DEN00='BKF', FRA00='EDDF', GER00='EDDM', GNB00='GRB', HOU00='HOU', IND00='IND', JAX00='CRG', KAN00='MKC', LAX97='TOA', LAX99='CQT', LON00='EGWU', LON01='EGLL', LON02='EGLC', MEX00='MMMX', MIA00='OPF', MIN98='MSP', NAS00='BNA', NYC01='TEB', OAK00='OAK', PHI00='PHL', PHO00='LUF', PIT00='PIT', RIO00='SBRJ', SAO00='SBMT', SDG00='MYF', SEA00='BFI', SFO01='SJC', TAM00='TPA', WAS00='ADW')
ALT = dict(BKL='CLE', BKF='DEN', CRG='JAX', OWD='BOS', CQT='HHR', LUF='PHX', ADW='DCA', MKC='MCI', TOA='LAX', GKY='DFW', TEB='EWR', MDW='ORD', LUK='CVG', OPF='MIA', MYF='SAN', BFI='SEA')
def epoch(s): return datetime.fromisoformat(s[:19].replace(' ', 'T') + (':00' if len(s) == 16 else '')).replace(tzinfo=timezone.utc).timestamp()
f = lambda x: float(x) if x not in ('', 'M', 'T', None) else (0.005 if x == 'T' else None)
def pull(st, a, b):
    d0, d1 = datetime.fromisoformat(a), datetime.fromisoformat(b)
    u = 'https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?' + urllib.parse.urlencode([('station', st)] + [('data', x) for x in ('tmpf', 'sknt', 'gust', 'p01i', 'wxcodes')] + [('year1', d0.year), ('month1', d0.month), ('day1', d0.day), ('year2', d1.year), ('month2', d1.month), ('day2', d1.day), ('tz', 'Etc/UTC'), ('format', 'onlycomma'), ('latlon', 'no'), ('missing', 'M'), ('trace', 'T'), ('direct', 'no'), ('report_type', 3), ('report_type', 4)])
    for k in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'toptactics (github.com/theoh927/toptactics)'}), timeout=90) as r: t = r.read().decode(); break
        except Exception as e: print(st, a, e, flush=True); time.sleep(10)
    else: return {}
    H = {}
    for r in csv.DictReader(io.StringIO(t)):
        try: e = epoch(r['valid'])
        except Exception: continue
        w = r['wxcodes'] or ''; kt = lambda v: None if f(v) is None else round(f(v) * 1.15078, 1)
        H.setdefault(int(e // 3600), []).append([f(r['tmpf']), kt(r['sknt']), kt(r['gust']), f(r['p01i']), 2 if 'SN' in w or 'PL' in w else 1 if 'RA' in w or 'DZ' in w else 0])
    out = {}
    for h, v in H.items():  # one line per clock hour: average wind, highest gust and rain
        m = lambda i, g: (lambda x: round(g(x), 2 if i == 3 else 1) if x else None)([a[i] for a in v if a[i] is not None])
        out[h] = [m(0, lambda x: sum(x) / len(x)), m(1, lambda x: sum(x) / len(x)), m(2, max), m(3, max), max(a[4] for a in v)]
    return out
def hours(H, start):
    t = int(epoch(start) // 3600); x = [H.get(t + i) for i in range(6)]; return [t, x] if sum(v is not None and v[1] is not None for v in x[:4]) >= 2 else None
def season(sid, L):
    a = min(s for _, s in L)[:10]; b = (datetime.fromisoformat(max(s for _, s in L)[:10]) + timedelta(days=2)).date().isoformat(); out = {}
    for st in [ST[sid]] + ([ALT[ST[sid]]] if ST[sid] in ALT else []):
        left = [(g, s) for g, s in L if g not in out]
        if not left: break
        H = pull(st, a, b)
        for g, s in left:
            x = hours(H, s)
            if x: out[g] = x
        time.sleep(1.2)
    return out
if len(sys.argv) > 1:  # python scripts/weather.py history 0 3 = part 1 of 3; saves as it goes and picks up where it stopped
    k, n = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, 1); fn = f'scripts/wx_history_{k}.json'
    G = json.load(open('scripts/wx_games.json')); out = json.load(open(fn)) if os.path.exists(fn) else {}; by = {}
    for g, sid, start, yr in G: by.setdefault((sid, yr), []).append((g, start))
    for (sid, yr), L in sorted(by.items())[k::n]:
        L = [x for x in L if x[0] not in out]
        if not L: continue
        o = season(sid, L); out.update(o); print(sid, yr, len(o), 'of', len(L), flush=True); json.dump(out, open(fn, 'w'), separators=(',', ':'))
    print('with weather', len(out))
else:
    import pandas as pd
    d = pd.read_csv('data/pbp.csv.gz', usecols=['game_id', 'stadium_id', 'roof', 'time_of_day'], low_memory=False); d = d[d.time_of_day.notna()].groupby('game_id').agg(sid=('stadium_id', 'first'), roof=('roof', 'first'), s=('time_of_day', 'first'))
    out = json.load(open('hourly.json')) if os.path.exists('hourly.json') else {}; by = {}
    for g, r in d.iterrows():
        if g not in out and r.roof in ('outdoors', 'open') and r.sid in ST: by.setdefault(r.sid, []).append((g, r.s))
    n = 0
    for sid, L in by.items(): o = season(sid, L); out.update(o); n += len(o)
    json.dump(out, open('hourly.json', 'w'), separators=(',', ':')); print('hourly weather: added', n, 'games, have', len(out))
