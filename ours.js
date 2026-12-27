// What we know about a play that nfl4th does not. The sizes live in engine.js.
// Something gets in only if it was learned on older seasons and then helped on newer ones.
// Used in the browser and by scripts/grade.js, which saves the inputs with every play so all pages agree.
(function (root) {
  const VERSION = 9;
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
  // passing today: yards per pass play against an average day, interceptions -45 and touchdowns +20, pulled toward average when there are few plays
  const AVG = 5.9, off = (n, y, k) => (y - AVG * n) / (n + k), wetness = (c, D) => { if (!c.out) return 0;
      // saved games: the official report has to say so, and the nearest airport must not have been dry in that hour
      if (c.w || c.rn != null) { const h = hour(D?.HW, String(c.id).split('_').slice(0, 4).join('_'), c.h); return !c.rn || (h && h[4] === 0) ? 0 : c.rn } const s = c.wx?.[3] || ''; return /rain|shower|storm/i.test(s) && !/snow shower|light rain|drizzle/i.test(s) ? 1 : /snow|sleet/i.test(s) && !/light|flurr/i.test(s) ? 2 : 0 },
    // 1 rain, 2 real snow. Drizzle, flurries and light snow have not hurt teams, so they do not count
    raining = (c, D) => wetness(c, D) > 0;
  const dev = p => off(p[0], p[2], 20);
  const both = c => c.po?.[0] >= 10 && c.pd?.[0] >= 10 ? off(c.po[0] + c.pd[0], c.po[2] + c.pd[2], 40) : 0;
  const windy = (c, D) => hour(D.HW, String(c.id).split('_').slice(0, 4).join('_'), c.h)?.[1] ?? c.kw?.[1] ?? 0;
  // D: { KK, TC, DF, HW, QB, season }. kick: another kicker's id, or 'avg'
  // b: long field goals have gone in more often since 2025 than the standard model expects. On for every play this season, and only kicks past 45 yards feel it
  function inputs(c, D, kick) {
    if (c.k === '2') { const a = {}, w = +(c.w || c.wk || 99), z = before(D.DF.r, w)?.[NW(c.op)]; if (c.bk || D.TC.qb[c.id]) a.q = 1; if (z) a.z = r(z, 4); if (raining(c, D)) a.r = wetness(c, D); return a }
    if (c.k !== '4') return null; const a = { b: 1 }, w = +(c.w || c.wk || 99), id = kick || before(D.KK.g[c.tm], w), bk = c.bk || D.TC.qb[c.id];
    if (bk) a.q = 1;
    const z = before(D.DF.r, w)?.[NW(c.op)]; if (z) a.z = r(z, 4);
    if (id && id !== 'avg' && D.KK.k[id]) a.k = r(kicker(D.KK, id, c.w ? D.season * 100 + c.w : 1e9, D.season + (c.w || w) / 22).e, 4);
    // very long kicks, unless this kicker has made one about that long: 1, or 2 in rain or real wind
    if (c.yl > 42 && !(id && id !== 'avg' && D.KK.k[id] && kicker(D.KK, id, c.w ? D.season * 100 + c.w : 1e9, D.season + (c.w || w) / 22).lng >= c.yl + 16)) a.l = c.out && (raining(c, D) || windy(c, D) >= 12) ? 2 : 1;
    // the quarterback's own record before this game. A backup who came in cold is already counted above
    if (!bk && c.qn && D.QB) { const e = before(D.QB.q[c.tm + '|' + c.qn], w) ?? D.QB.none; if (Math.abs(e) >= .005) a.e = r(e, 3) }
    if (c.po?.[0]) { const y = off(c.po[0], c.po[2], 20); if (Math.abs(y) >= .05) a.y = r(y, 2) }
    if (raining(c, D)) a.r = wetness(c, D);
    const p = before(D.TC.punter, w)?.[NW(c.tm)]; if (p && Math.abs(p[1]) >= .05) a.p = p[1];
    if (c.out) { const h = hour(D.HW, String(c.id).split('_').slice(0, 4).join('_'), c.h), temp = h?.[0] ?? c.kw?.[0]; if (temp != null && temp < 40) a.t = Math.round(temp) }
    return a;
  }
  // things we show but do not count: the kind of game, field position when neither team can throw, and wind
  function notes(c, D) {
    if (c.k !== '4') return null; const n = {}, s = pace(c); if (Math.abs(s) >= .7) n.s = r(s, 2);
    if (c.q >= 3 && Math.abs(both(c)) >= 1) n.f = r(both(c), 2);
    if (c.out) { const h = hour(D.HW, String(c.id).split('_').slice(0, 4).join('_'), c.h), w = h?.[1] ?? c.kw?.[1]; if (w > 8) n.w = Math.round(w); if (w >= 15) n.v = 1 }
    return Object.keys(n).length ? n : null;
  }
  // how much each thing moved the answer, adding them one at a time
  const KEY = ['q', 'e', 'y', 'r', 'z', 'b', 'k', 'l', 'p', 't'];
  function steps(edge, a) { const on = {}, out = []; let last = edge(null); const base = last; for (const k of KEY) if (a?.[k] != null) { on[k] = a[k]; const e = edge({ ...on }); out.push({ k, d: e - last }); last = e } return { base, final: last, out } }
  root.OURS = { VERSION, inputs, notes, steps, pace, kicker, hour, before, raining, both, dev, AVG };
  if (typeof module !== 'undefined') module.exports = root.OURS;
})(typeof window === 'undefined' ? globalThis : window);
