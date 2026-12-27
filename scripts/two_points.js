// Every 2-point choice this season, in a small file for the 2-point page. scripts/pages.js runs this, so it updates every morning.
// two_history.json holds 2015 to 2025 (refresh once a year). A try counts as routine under the same rule as Live: kicked, our model did not favor going by 1% or more, and fewer than 25% of teams go there
const fs = require('fs'), J = f => JSON.parse(fs.readFileSync(f));
module.exports = () => {
  const I = J('season.json'), TR = J('tries.json'), H = J('scripts/two_history.json'), TREND = J('trend.json'), CO = J('coaches.json').coaches, NW = t => t === 'LA' ? 'LAR' : t;
  const R = I.weeks.flatMap(w => J(`weeks/${w}.json`)).filter(x => x.k === '2' && x.ch), went = x => x.ch === 'two';
  const part = x => x.q <= 2 ? 0 : x.q === 3 ? 1 : x.t > 300 ? 2 : 3, often = x => { const v = TR.by[x.sd]?.[part(x)]; return v && v[1] >= 8 ? 1 - v[0] / v[1] : 0 };
  const QB = new Set(R.map(x => x.qn).filter(Boolean)), type = x => { const a = (x.desc || '').split(/ATTEMPT\./)[1] || ''; if (/ pass |sacked|scrambles/i.test(a)) return 0; const m = a.match(/\d+-([A-Z][\w.' -]*?) (?:rush|kneel)/); return m ? QB.has(m[1]) ? 2 : 1 : null };
  const coach = x => (CO.filter(c => NW(c.tm) === NW(x.tm)).find(c => x.w >= c.wk[0] && x.w <= c.wk[1]) || CO.find(c => NW(c.tm) === NW(x.tm)))?.c || NW(x.tm);
  const shown = R.filter(x => went(x) || x.e >= .01 || often(x) >= .25);
  const rows = shown.map(x => [x.w, NW(x.tm), NW(x.op), x.g, x.q, x.t, x.sd, went(x) ? 1 : 0, x.ok ? 1 : 0, +(x.e * 100).toFixed(1), +(x.wp * 100).toFixed(1), went(x) ? type(x) : null, x.fin?.[0] ?? null, x.fin?.[1] ?? null, coach(x)]);
  const by = {}; for (const x of R) { const c = by[coach(x)] ??= { tm: NW(x.tm), n: 0, go: 0, ok: 0, f: 0, fg: 0 }; c.n++; if (went(x)) { c.go++; if (x.ok) c.ok++ } if (x.e >= .01) { c.f++; if (went(x)) c.fg++ } }
  const T = [[0, 0], [0, 0], [0, 0]]; for (const x of R.filter(went)) { const t = type(x); if (t != null) { T[t][1]++; if (x.ok) T[t][0]++ } }
  const same = {}, S = R.filter(x => x.wp >= .05 && x.wp <= .95 && x.e >= .01 && x.e < .03); for (const s of [5, 1, -2, -5, -1, -8, 6, -4, 3]) { const a = S.filter(x => x.sd === s), b = TREND.same[s]; same[s] = [b[0] + a.filter(went).length, b[1] + a.length] }
  const g = R.filter(went);
  const out = { season: I.season, week: I.weeks.at(-1), n: R.length, now: [g.filter(x => x.ok).length, g.length], xp: [R.filter(x => !went(x) && x.ok).length, R.length - g.length], types: T, hist: H, same, coaches: by, rows };
  fs.writeFileSync('twopt.json', JSON.stringify(out)); return out;
};
if (require.main === module) { const o = module.exports(); console.log(o.n, 'tries', o.rows.length, 'shown', o.now, o.xp, o.types, JSON.stringify(o.same), Object.keys(o.coaches).length, fs.statSync('twopt.json').size); console.log(Object.entries(o.coaches).sort((a, b) => b[1].go - a[1].go).slice(0, 5)); console.log(o.rows.filter(r => r[7] && r[11] == null)) }
