// Late in a close game with the ball: run it or throw it? Plays out the rest of the game after each choice, clock and timeouts included.
// For a team that is ahead by 1 to 8, tied, or down 1 or 2, with 5:00 or less left. Rates come from real late-game plays since 2016 (hold.json).
// Used in the browser and by scripts/clock.js, so the pages and the graded list always agree.
(function (root) {
  let D = null; const BLEED = 39, HURRY = 14, PLAY = 5, sig = x => 1 / (1 + Math.exp(-x)), r5 = (x, k) => Math.round(x / k) * k, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lin = (K, B, o, v) => { v = clamp(v, K[0], K.at(-1)); let i = 0; while (i < K.length - 2 && v >= K[i + 1]) i++; const f = (v - K[i]) / (K[i + 1] - K[i]); return B[o + i] * (1 - f) + B[o + i + 1] * f };
  // chance a run ('r') or a throw ('p') gets the first down. a: { sp: points favored, y: passing today, r: 1 in rain }
  const conv = (k, yl, dn, ytg, a) => { const b = D.c[k]; return sig(lin(D.k, b, 0, ytg) + (yl <= 20 ? b[7] : 0) + (yl <= 10 ? b[8] : 0) + (dn === 3 ? b[9] : 0) + b[10] * (a.sp || 0) / 7 + b[11] * (a.y || 0) + (a.r ? b[12] : 0)) };
  // how often teams throw here. m: the defense's timeouts
  function usual(t, yl, dn, ytg, sd, m) {
    const u = D.u, b = u.b, n = u.t.length, k = D.k.length, L = sd > 0; let i = 2 * n, x = lin(u.t, b, L ? 0 : n, t);
    if (dn > 1) x += lin(D.k, b, i + (L ? 0 : k), ytg); i += 2 * k; m = clamp(m, 0, 3);
    return sig(x + (dn === 1 ? b[i] : 0) + (dn === 3 ? b[i + 1] : 0) + (sd < 0 ? b[i + 2] : 0) + (sd > 8 ? b[i + 3] : 0) + (sd >= 4 && sd <= 8 ? b[i + 4] : 0) + (m && L ? b[i + 4 + m] : 0) + (yl <= 35 && !L ? b[i + 8] : 0) + (yl <= 20 ? b[i + 9] : 0));
  }
  // g: { sd, spread, total, home, out, y, r } for the team with the ball. n: its timeouts, m: the defense's. Values are the chance to win of the team with the ball
  function hold(g) {
    const E = {}, G = (n, m) => E[n * 4 + m] ||= root.ENGINE.game({ spread: g.spread, total: g.total, home: g.home, outdoors: !!g.out, recv2h: false, pt: n, dt: m, a: { b: 1 }, quick: true }), A = { sp: g.spread, y: g.y, r: g.r }, sd = g.sd, OT = G(0, 0).value({ own: true, yl: 50, sd: 0, h: 0, g: 0, q: 4 });
    const over = sd > 0 ? 1 : sd < 0 ? 0 : OT, FG = root.MODEL.fg[g.out ? '11' : '01'], M = new Map(), mem = (k, f) => { let v = M.get(k); if (v === undefined) M.set(k, v = f()); return v };
    const near = t => t > 120 ? r5(t, 12) : t > 60 ? r5(t, 10) : t > 20 ? r5(t, 5) : r5(Math.max(0, t), 2), Y = (y, k) => clamp(r5(y, k), 1, 99), fix = (yl, ytg) => Math.max(1, Math.min(ytg, yl, 30));
    const ball = (t, yl, n, m) => t <= 0 ? over : mem(`b${t = near(t)},${yl = Y(yl, 10)},${n},${m}`, () => G(n, m).value({ own: false, yl, sd: -sd, h: t, g: t, q: 4 }));
    const td = (t, n, m) => t <= 0 ? 1 : mem(`t${t = near(t)},${n},${m}`, () => { const r = G(n, m).two({ q: 4, t: Math.max(1, t), sd: sd + 6 }); return Math.max(r.go1, r.go2) });
    // 4th downs are worked out by the 4th down model on a coarser grid, or this would take half a minute on a phone
    const far = (v, yl) => v <= 1 ? 1 : v <= 3 ? 2 : yl > 65 ? 10 : v <= 6 ? 5 : 10, t4 = t => t > 150 ? r5(t, 30) : t > 60 ? r5(t, 15) : t > 20 ? r5(t, 10) : near(t), y4 = y => y > 65 ? Math.min(98, r5(y, 15)) : y > 40 ? r5(y, 8) : y > 5 ? r5(y, 5) : 3;
    const fourth = (t, yl, ytg, n, m) => mem(`f${t = Math.max(1, t4(t))},${yl = y4(yl)},${ytg = Math.min(yl, far(ytg, yl))},${n},${m}`, () => { const r = G(n, m).fourth({ q: 4, t, ytg, yl, sd }); return Math.max(r.go, r.fg, r.punt ?? 0) });
    // a kick with nothing left on the clock
    const last = yl => { const p = root.ENGINE.longer(FG, yl); return sd >= -2 && sd <= 0 ? p + (1 - p) * over : over };
    const grid = t => t > 125 ? r5(t, 5) : t > 30 && t !== 120 ? r5(t, 3) : t;
    const S = new Map(), key = (t, yl, dn, ytg, n, m) => ((((t * 100 + yl) * 4 + dn - 1) * 32 + ytg) * 4 + n) * 4 + m;
    function snap(t, yl, dn, ytg, n, m) {
      if (t <= 0) return over; t = grid(t); ytg = fix(yl, ytg); if (dn === 1 && ytg === 10 && yl > 20) yl = Y(yl, 3); const k = key(t, yl, dn, ytg, n, m), hit = S.get(k); if (hit !== undefined) return hit; let v;
      // kneeling it out: every knee takes a couple of seconds, and the clock then runs unless the defense stops it
      const downs = 4 - dn; if (dn < 4 && sd > 0 && t - (3 * (downs + 1) + 40 * Math.max(0, downs - m - (t > 120 ? 1 : 0))) <= 0) v = 1;
      else if (dn === 4) v = fourth(t, yl, ytg, n, m);
      else { const u = usual(t, yl, dn, ytg, sd, m); v = (1 - u) * play('r', t, yl, dn, ytg, n, m) + u * play('p', t, yl, dn, ytg, n, m); if (sd <= 0 && t <= 12 && yl <= 45) v = Math.max(v, last(yl)) }
      S.set(k, v); return v;
    }
    // one play. Returns the chance to win, or with full: true what happens each way
    function play(k, t, yl, dn, ytg, n, m, full) {
      ytg = fix(yl, ytg); const c = conv(k, yl, dn, ytg, A), t2 = Math.max(0, t - PLAY), wasup = t > 120 && t2 <= 120; let yes = 0, no = 0;
      const next = (ty, y, d, need) => ty === 'n' && !wasup ? after(t2, y, d, need, n, m) : snap(t2, y, d, need, n, m);
      if (ytg >= yl) yes = td(t2, n, m); else for (const [ty, x, p] of D.s[k + (yl > 20 ? 'n' : 'g')]) { const y = yl - ytg - x; yes += p * (ty === 't' || y <= 0 ? td(t2, n, m) : next(ty, y, 1, Math.min(10, y))) }
      for (const [ty, x, p] of D.f[k + (ytg <= 3 ? 0 : ytg <= 7 ? 1 : ytg <= 12 ? 2 : 3)]) {
        if (ty === 'x') { no += p * ball(t2, clamp(100 - yl + (k === 'p' ? 10 : 0), 1, 99), n, m); continue }
        const gain = ty === 'i' ? 0 : Math.min(x, ytg - 1), y = Math.min(99, yl - gain); no += p * next(ty, y, dn + 1, Math.min(y, ytg - gain));
      }
      const v = c * yes + (1 - c) * no; return full ? { v, c, yes, no } : v;
    }
    // the last play ended in bounds and the clock is running. The team with the ball picks the pace, then the defense can stop it
    const run = (t, s) => t > 120 ? Math.max(120, t - s) : Math.max(0, t - s), W = new Map();
    function after(t, yl, dn, ytg, n, m) {
      if (t <= 0) return over; t = grid(t); ytg = fix(yl, ytg); if (dn === 1 && ytg === 10 && yl > 20) yl = Y(yl, 3); const k = key(t, yl, dn, ytg, n, m), hit = W.get(k); if (hit !== undefined) return hit;
      let v = snap(run(t, BLEED), yl, dn, ytg, n, m);
      if (sd <= 0) { v = Math.max(v, snap(run(t, HURRY), yl, dn, ytg, n, m)); if (n > 0) v = Math.max(v, snap(t, yl, dn, ytg, n - 1, m)); if (t <= BLEED + 2 && yl <= 45 && (n > 0 || dn < 4)) v = Math.max(v, last(yl)) }
      if (m > 0) v = Math.min(v, snap(t, yl, dn, ytg, n, m - 1)); W.set(k, v); return v;
    }
    return { snap, play, after, last, over, size: () => S.size, mem: () => [...M.keys()].reduce((a, k) => (a[k[0]] = (a[k[0]] || 0) + 1, a), {}) };
  }
  root.HOLD = { hold, conv, usual, set data(x) { D = x }, get data() { return D } };
  if (typeof module !== 'undefined') module.exports = root.HOLD;
})(typeof window === 'undefined' ? globalThis : window);
