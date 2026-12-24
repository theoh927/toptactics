# Hourly weather for outdoor games, from Open-Meteo (CC BY 4.0, free for non-commercial use).
#   python scripts/weather.py            this season's games -> hourly.json
#   python scripts/weather.py history    games in scripts/wx_games.json -> scripts/wx_history.json (one-time research)
import json, os, sys, time, urllib.request, urllib.parse
from datetime import datetime, timedelta, timezone
AT = dict(ATL97=(33.7555, -84.4009), BAL00=(39.2780, -76.6227), BOS00=(42.0909, -71.2643), BUF00=(42.7738, -78.7870), CAR00=(35.2258, -80.8528), CHI98=(41.8623, -87.6167), CIN00=(39.0955, -84.5161), CLE00=(41.5061, -81.6995), DAL00=(32.7473, -97.0945), DEN00=(39.7439, -105.0201), FRA00=(50.0686, 8.6455), GER00=(48.2188, 11.6247), GNB00=(44.5013, -88.0622), HOU00=(29.6847, -95.4107), IND00=(39.7601, -86.1639), JAX00=(30.3239, -81.6373), KAN00=(39.0489, -94.4839), LAX97=(33.8644, -118.2611), LAX99=(34.0141, -118.2879), LON00=(51.5560, -0.2796), LON01=(51.4559, -0.3415), LON02=(51.6043, -0.0664), MEX00=(19.3029, -99.1505), MIA00=(25.9580, -80.2389), MIN98=(44.9765, -93.2246), NAS00=(36.1665, -86.7713), NYC01=(40.8135, -74.0745), OAK00=(37.7516, -122.2005), PHI00=(39.9008, -75.1675), PHO00=(33.5276, -112.2626), PIT00=(40.4468, -80.0158), RIO00=(-22.9122, -43.2302), SAO00=(-23.5453, -46.4742), SDG00=(32.7831, -117.1196), SEA00=(47.5952, -122.3316), SFO01=(37.4033, -121.9694), TAM00=(27.9759, -82.5033), WAS00=(38.9077, -76.8645))
V = 'temperature_2m,wind_speed_10m,wind_gusts_10m,precipitation,snowfall'
hr = lambda s: int(datetime.fromisoformat(s[:19]).replace(tzinfo=timezone.utc).timestamp() // 3600)
def pull(sid, a, b):
    old = (datetime.now(timezone.utc).date() - datetime.fromisoformat(a).date()).days > 80
    u = ('https://archive-api.open-meteo.com/v1/archive?' if old else 'https://api.open-meteo.com/v1/forecast?') + urllib.parse.urlencode(dict(latitude=AT[sid][0], longitude=AT[sid][1], start_date=a, end_date=b, hourly=V, temperature_unit='fahrenheit', wind_speed_unit='mph', precipitation_unit='inch', timezone='UTC'), safe=',')
    for k in range(4):
        try:
            with urllib.request.urlopen(u, timeout=60) as r: h = json.load(r)['hourly']; break
        except Exception as e:
            print(sid, a, e); time.sleep(20 * (k + 1))
    else: return {}
    return {hr(t + ':00'): [None if x is None else round(x, 2 if i == 3 else 1) for i, x in enumerate(z)] for t, *z in zip(h['time'], *(h[v] for v in V.split(',')))}
def hours(H, start): t = hr(start); return [t, [H.get(t + i) for i in range(6)]] if H.get(t) and H[t][0] is not None else None
if len(sys.argv) > 1:
    G = json.load(open('scripts/wx_games.json')); out = {}; by = {}
    for g, sid, start, season in G: by.setdefault((sid, season), []).append((g, start))
    for (sid, season), L in sorted(by.items()):
        if sid not in AT: print('no spot for', sid); continue
        a = min(s for _, s in L)[:10]; b = (datetime.fromisoformat(max(s for _, s in L)[:10]) + timedelta(days=1)).date().isoformat(); H = pull(sid, a, b)
        for g, s in L:
            x = hours(H, s)
            if x: out[g] = x
        time.sleep(1.5)
    json.dump(out, open('scripts/wx_history.json', 'w'), separators=(',', ':')); print('games', len(G), 'with weather', len(out))
else:
    import pandas as pd
    d = pd.read_csv('data/pbp.csv.gz', usecols=['game_id', 'stadium_id', 'roof', 'time_of_day'], low_memory=False); d = d[d.time_of_day.notna()].groupby('game_id').agg(sid=('stadium_id', 'first'), roof=('roof', 'first'), s=('time_of_day', 'first'))
    out = json.load(open('hourly.json')) if os.path.exists('hourly.json') else {}; n = 0
    for g, r in d.iterrows():
        if g in out or r.roof not in ('outdoors', 'open') or r.sid not in AT: continue
        a = r.s[:10]; x = hours(pull(r.sid, a, (datetime.fromisoformat(a) + timedelta(days=1)).date().isoformat()), r.s)
        if x: out[g] = x; n += 1
        time.sleep(.4)
    json.dump(out, open('hourly.json', 'w'), separators=(',', ':')); print('hourly weather: added', n, 'games, have', len(out))
