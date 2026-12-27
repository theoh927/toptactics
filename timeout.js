// Timeouts: what one is worth, whether to burn it or take 5 yards, when a challenge pays, and how much clock it saves.
// Used in the browser and by scripts/timeouts.js, so the page and the season list always agree.
(function (root) {
  let D = null; const half = q => q <= 2 ? 1 : 2, hs = (q, t) => q % 2 ? t + 900 : t;
  const RUSH = 5, RUN = 39; // seconds a run takes, and seconds that then run off. Checked on 81 real late drives (off by 2 seconds in the middle case)
  // win chance given up by using one timeout now, with n left. Smooth between the times and scores in the table
  function worth(q, t, sd, n) {
    if (!(n > 0)) return 0; const T = D.v[half(q)], h = hs(q, t), mid = [-18, -11, -6, -2, 0, 2, 6, 11, 18], at = r => { if (sd <= mid[0]) return r[1][n - 1]; for (let i = 1; i < 9; i++) if (sd <= mid[i]) { const w = (sd - mid[i - 1]) / (mid[i] - mid[i - 1]); return r[i][n - 1] * (1 - w) + r[i + 1][n - 1] * w } return r[9][n - 1] };
    if (h >= T[0][0]) return at(T[0]); for (let i = 1; i < T.length; i++) if (h >= T[i][0]) { const w = (h - T[i][0]) / (T[i - 1][0] - T[i][0]); return at(T[i]) * (1 - w) + at(T[i - 1]) * w } return at(T.at(-1));
  }
  // The play clock is running out (own ball) or there are 12 men on the field (their ball). Use a timeout or take the 5-yard flag?
  // s: { q, t, sd, dn, ytg, yl, n, own }. sd and n belong to the team deciding. Win chances for that team
  function five(G, s) {
    const down = root.PENALTY.table(G), o = { q: s.q, t: s.t, sd: s.own ? s.sd : -s.sd, dn: s.dn, ytg: Math.min(s.ytg, s.yl), yl: s.yl }, now = down(o, true);
    const y = s.own ? Math.min(5, (100 - s.yl) / 2) : -Math.min(5, s.yl / 2), first = !s.own && -y >= o.ytg, f = first ? { dn: 1, ytg: 10, yl: Math.round(s.yl + y) } : { dn: s.dn, ytg: Math.round(o.ytg + y), yl: Math.round(s.yl + y) };
    f.yl = Math.max(1, Math.min(99, f.yl)); f.ytg = Math.max(1, Math.min(f.ytg, f.yl)); const w = down({ ...o, ...f }, true), me = x => s.own ? x : 1 - x, tv = worth(s.q, s.t, s.sd, s.n), burn = me(now) - tv, take = me(w);
    return { now: me(now), burn, take, tv, yards: me(now) - take, edge: burn - take, best: burn > take ? 'burn' : 'take', flag: f };
  }
  // how often a challenge has to work. swing: what winning it is worth. Losing it costs a timeout
  const need = (swing, tv) => swing > 0 ? tv / (tv + swing) : 1;
  // They lead, have a 1st down with t seconds left, run three times inbounds and do not get another. What is left before the punt, with n timeouts used the best way
  function left(t, n) {
    let best = 0; for (let m = 0; m < 8; m++) { if ((m & 1) + (m >> 1 & 1) + (m >> 2 & 1) > n) continue; let x = t;
      for (let k = 0; k < 3; k++) { const y = x - RUSH; if (x > 120 && y <= 120 || m >> k & 1) x = y; else x = y > 120 ? Math.max(y - RUN, 120) : y - RUN } best = Math.max(best, x) }
    return best;
  }
  root.TIMEOUT = { worth, five, need, left, half, hs, set data(x) { D = x }, get data() { return D } };
  if (typeof module !== 'undefined') module.exports = root.TIMEOUT;
})(typeof window === 'undefined' ? globalThis : window);
