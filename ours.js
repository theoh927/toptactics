// Our own number: the model's answer, adjusted only for things that improved predictions on seasons they had not seen.
// Used in the browser and by scripts/ours.js, which saves both numbers for every call so we can check later which was better.
(function (root) {
  const L = p => Math.log(p / (1 - p)), S = x => 1 / (1 + Math.exp(-x)), VERSION = 2;
  // a backup quarterback who came in cold, on the log scale: about 3.5 points of success rate, and about 8 inside the 20
  // (873 red zone trips since 2001; set on 2001-2020, then checked on 2021-2026: we said 34.8%, they converted 35.9%, the model alone said 42.3%)
  // RZD: red zone defense this season and last, on goal to go only (learned through 2022, helped on the seasons after); COLD: yards a punt loses per 10 degrees under 40
  const BACKUP = -.15, BACKUP20 = -.35, RZD = 1.2, COLD = 1;
  // how a kicker compares with the model: past makes above or below expected, recent kicks count more, pulled toward average
  function kicker(KK, id, now, yr) {
    const a = KK.k[id].a.filter(x => x[0] < now), FG = root.MODEL.fg; let u = 0, v = 40;
    for (const [t, d, y, o] of a) { const p = FG[o ? '11' : '01'][d - 19]; if (!p) continue; const w = .5 ** ((yr - (Math.floor(t / 100) + t % 100 / 22)) / 4); u += w * (y - p); v += w * p * (1 - p) }
    const f = a.filter(x => x[1] >= 50); return { n: KK.k[id].n, all: a.length, e: u / v, f: f.length, fm: f.filter(x => x[2]).length, lng: Math.max(0, ...a.filter(x => x[2]).map(x => x[1])), s: a.filter(x => x[1] >= 60) };
  }
  // r: the model's answer, G: the game, s: the situation, i: { kick, punt: [name, yards], temp, backup: [name, starter], rz: the defense's red zone rating }
  function adjust(r, G, s, i) {
    const c = { pc: r.pc, fp: r.fp, punt: r.punt }, val = () => { const go = c.pc * r.succ + (1 - c.pc) * r.fail, fg = c.fp * r.make + (1 - c.fp) * r.miss; return { go, fg, punt: c.punt, edge: go - Math.max(fg, c.punt ?? -1) } };
    const steps = [], step = (k, f) => { const a = val().edge; f(); steps.push({ k, d: val().edge - a }) };
    if (i.backup) step('qb', () => { c.pc = S(L(c.pc) + (s.yl <= 20 ? BACKUP20 : BACKUP)) });
    if (i.rz && s.ytg >= s.yl) step('rz', () => { c.pc = S(L(c.pc) + RZD * i.rz) });
    if (i.kick && s.yl + 18 <= 62 && r.fp > .02 && r.fp < .9995) step('kick', () => { c.fp = S(L(c.fp) + i.kick.e) });
    if (r.punt != null) {
      const x = G.punted(s, [50, 0]), at = y => G.punted(s, [y, 0]).w, y = Math.round(Math.min(97, Math.max(3, x.spot))), slope = (at(y - 2) - at(y + 2)) / 4; // win chance per yard of field position
      if (i.punt && Math.abs(i.punt[1]) >= .05) step('punt', () => { c.punt += slope * i.punt[1] });
      if (i.temp != null && i.temp < 40) step('cold', () => { c.punt -= slope * COLD * (40 - i.temp) / 10 });
    }
    return { ...val(), pc: c.pc, fp: c.fp, steps };
  }
  // the airport's hourly report closest to the snap: [temp, wind, gust, rain in the last hour, 0 dry 1 rain 2 snow]
  const hour = (H, game, h) => { const g = H?.[game]; if (!g || h == null) return null; const i = Math.min(5, Math.max(0, h - g[0])); return g[1][i] || g[1][i - 1] || g[1][i + 1] || null };
  const before = (g, w) => { if (!g) return null; const a = Object.keys(g).map(Number).sort((x, y) => x - y); return g[a.filter(x => x <= w).at(-1) ?? a[0]] };
  root.OURS = { VERSION, adjust, kicker, hour, before };
  if (typeof module !== 'undefined') module.exports = root.OURS;
})(typeof window === 'undefined' ? globalThis : window);
