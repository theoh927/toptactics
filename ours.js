// What we know about a play that nfl4th does not. The sizes live in engine.js.
// Something gets in only if it was learned on older seasons and then helped on newer ones.
// Used in the browser and by scripts/grade.js, which saves the inputs with every play so all pages agree.
(function (root) {
  const VERSION = 4;
  // how a kicker compares with the model: past makes above or below expected, recent kicks count more, pulled toward average
  function kicker(KK, id, now, yr) {
    const a = KK.k[id].a.filter(x => x[0] < now), FG = root.MODEL.fg; let u = 0, v = 40;
    for (const [t, d, y, o] of a) { const p = FG[o ? '11' : '01'][d - 19]; if (!p) continue; const w = .5 ** ((yr - (Math.floor(t / 100) + t % 100 / 22)) / 4); u += w * (y - p); v += w * p * (1 - p) }
    const f = a.filter(x => x[1] >= 50); return { n: KK.k[id].n, all: a.length, e: u / v, f: f.length, fm: f.filter(x => x[2]).length, lng: Math.max(0, ...a.filter(x => x[2]).map(x => x[1])), s: a.filter(x => x[1] >= 60) };
  }
  // the airport's hourly report closest to the snap: [temp, wind, gust, rain in the last hour, 0 dry 1 rain 2 snow]
  const hour = (H, game, h) => { const g = H?.[game]; if (!g || h == null) return null; const i = Math.min(5, Math.max(0, h - g[0])); return g[1][i] || g[1][i - 1] || g[1][i + 1] || null };
  const before = (g, w) => { if (!g) return null; const a = Object.keys(g).map(Number).sort((x, y) => x - y); return g[a.filter(x => x <= w).at(-1) ?? a[0]] };
  const NW = t => t === 'LA' ? 'LAR' : t, r = (x, n) => +x.toFixed(n);
  // how far the scoring is above or below the pace the betting total expected, in 14-point steps, second half only
  const pace = c => { if (c.q < 3 || c.pts == null) return 0; const el = (c.q * 900 - c.t) / 3600; return Math.max(-2, Math.min(2, (c.pts - c.total * el) / 14)) };
  // D: { KK, TC, DF, HW, season }. kick: another kicker's id, or 'avg'
  function inputs(c, D, kick) {
    if (c.k !== '4') return null; const a = { g: 1 }, w = +(c.w || c.wk || 99), id = kick || before(D.KK.g[c.tm], w), bk = c.bk || D.TC.qb[c.id];
    if (bk) a.q = 1;
    const z = before(D.DF.r, w)?.[NW(c.op)]; if (z) a.z = r(z, 4);
    if (id && id !== 'avg' && D.KK.k[id]) a.k = r(kicker(D.KK, id, c.w ? D.season * 100 + c.w : 1e9, D.season + (c.w || w) / 22).e, 4);
    const p = before(D.TC.punter, w)?.[NW(c.tm)]; if (p && Math.abs(p[1]) >= .05) a.p = p[1];
    if (c.out) { const h = hour(D.HW, String(c.id).split('_').slice(0, 4).join('_'), c.h), temp = h?.[0] ?? c.kw?.[0]; if (temp != null && temp < 40) a.t = Math.round(temp) }
    return a;
  }
  // things we show but do not count: the kind of game, and wind
  function notes(c, D) {
    if (c.k !== '4') return null; const n = {}, s = pace(c); if (Math.abs(s) >= .7) n.s = r(s, 2);
    if (c.out) { const h = hour(D.HW, String(c.id).split('_').slice(0, 4).join('_'), c.h), w = h?.[1] ?? c.kw?.[1]; if (w > 8) n.w = Math.round(w) }
    return Object.keys(n).length ? n : null;
  }
  // how much each thing moved the answer, adding them one at a time
  const KEY = ['g', 'q', 'z', 'k', 'p', 't'];
  function steps(edge, a) { const on = {}, out = []; let last = edge(null); const base = last; for (const k of KEY) if (a?.[k] != null) { on[k] = a[k]; const e = edge({ ...on }); out.push({ k, d: e - last }); last = e } return { base, final: last, out } }
  root.OURS = { VERSION, inputs, notes, steps, pace, kicker, hour, before };
  if (typeof module !== 'undefined') module.exports = root.OURS;
})(typeof window === 'undefined' ? globalThis : window);
