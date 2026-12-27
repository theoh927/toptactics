// The end of a half, played out: what each second, timeout and play choice is worth to a team with the ball that is trying to score.
// Built on how real two-minute drives went since 2018 (clock_plays.json). Used in the browser and by scripts/clock.js, so the pages and the graded list always agree.
(function (root) {
  let D = null;
  // seconds. A play, then how long a hurrying team needs before the next snap, and before a spike. Middle of real drives since 2022
  const T = { inc: 5, play: 5, hurry: t => t <= 30 ? 12.5 : t <= 60 ? 14 : 16, spike: 9, rush: 17 };
  // o: { n: timeouts allowed for, roof: field goal chances by yard line, end: { td(t, n), fg(t, n), lost(t, yl, n), over() } } returns values for the team with the ball
  function solve(o) {
    const S = new Map(), zone = yl => { let i = 0; while (yl > D.z[i]) i++; return i }, key = (t, yl, dn, ytg, n, h) => ((((t * 100 + yl) * 4 + dn - 1) * 32 + ytg) * 4 + n) * 2 + h, FG = o.fg;
    const fix = (yl, ytg) => Math.min(ytg, yl, 30);
    // the ball is about to be snapped with t seconds left. h: the clock was running, so there was no time to bring on the kicker
    function snap(t, yl, dn, ytg, n, h) {
      if (t <= 0) return o.end.over(n); ytg = fix(yl, ytg); const k = key(t, yl, dn, ytg, n, h), hit = S.get(k); if (hit !== undefined) return hit;
      let v = Math.max(play('p', t, yl, dn, ytg, n), play('r', t, yl, dn, ytg, n)); if (!h) v = Math.max(v, kick(t, yl, n)); if (!h || dn === 4) v = Math.max(v, punt(t, yl, dn, n)); S.set(k, v); return v;
    }
    const kick = (t, yl, n) => { const p = FG[yl - 1] || 0; return p > 0 ? p * o.end.fg(Math.max(0, t - 5), n) + (1 - p) * o.end.lost(Math.max(0, t - 5), Math.max(1, Math.min(80, 100 - yl - 8)), n) : -1 };
    const punt = (t, yl, dn, n) => dn === 4 && yl > 40 ? o.end.lost(Math.max(0, t - 9), Math.min(92, 100 - yl + 42), n) : -1;
    function play(k, t, yl, dn, ytg, n) {
      const L = D[k][zone(yl)], td = D[k + 'td'][yl - 1]; ytg = fix(yl, ytg); let v = td * o.end.td(Math.max(0, t - T.play), n);
      for (const [c, g0, p0] of L) {
        const p = p0 * (1 - td), g = Math.min(g0, yl - 1);
        if (c === 'x') { v += p * o.end.lost(Math.max(0, t - 7), Math.max(1, Math.min(95, 100 - yl + (k === 'p' ? 12 : 0))), n); continue }
        const t2 = Math.max(0, t - (c === 'i' ? T.inc : T.play));
        const y = Math.min(99, yl - g), first = c !== 'i' && g >= ytg && ytg < yl, d = first ? 1 : dn + 1, need = first ? Math.min(10, y) : c === 'i' ? ytg : ytg - g;
        if (d > 4) { v += p * o.end.lost(t2, 100 - y, n); continue }
        v += p * (c === 'n' ? after(t2, y, d, need, n) : snap(t2, y, d, need, n, 0));
      }
      return v;
    }
    // the last play ended in bounds with t seconds left and the clock is running
    function choices(t, yl, dn, ytg, n) {
      const r = { hurry: snap(Math.max(0, Math.round(t - T.hurry(t))), yl, dn, ytg, n, 1) }; if (dn < 4) r.spike = snap(Math.max(0, t - T.spike - 1), yl, dn + 1, ytg, n, 0);
      // the kicking team can run on with the clock moving: rarely under 13 seconds, nearly always with 20
      if (t > 12) { const w = Math.min(1, (t - 12) / 8), k = Math.max(kick(Math.min(4, t), yl, n), kick(Math.max(1, t - T.rush), yl, n)); r.kick = k < 0 ? -1 : w * k + (1 - w) * o.end.over(n) }
      if (n > 0) { r.timeout = snap(t, yl, dn, ytg, n - 1, 0); if (t > 5) r.last = kickLast(yl, n - 1) } return r;
    }
    const kickLast = (yl, n) => kick(4, yl, n);
    const A = new Map();
    function after(t, yl, dn, ytg, n) { if (t <= 0) return o.end.over(n); ytg = fix(yl, ytg); const k = key(t, yl, dn, ytg, n, 0), hit = A.get(k); if (hit !== undefined) return hit; const v = Math.max(...Object.values(choices(t, yl, dn, ytg, n))); A.set(k, v); return v }
    return { snap, play, after, choices, kick, size: () => S.size };
  }
  // The other side: a team protecting a late lead has the ball. When should the defense use its timeouts?
  // Values are the defense's chance to win. o: { end: { ball(t, yl, n), fourth(t, yl, ytg, n), td(t, n), over } }, n: the defense's timeouts
  const BLEED = 39; // seconds that run off between plays when nobody stops the clock
  function lead(o) {
    const S = new Map(), A = new Map(), L = D.lead, key = (t, yl, dn, ytg, n) => (((t * 100 + yl) * 4 + dn - 1) * 32 + ytg) * 4 + n, fix = (yl, ytg) => Math.max(1, Math.min(ytg, yl, 30));
    function snap(t, yl, dn, ytg, n) {
      if (t <= 0) return o.end.over; ytg = fix(yl, ytg); const k = key(t, yl, dn, ytg, n), hit = S.get(k); if (hit !== undefined) return hit; let v = 0;
      // kneeling it out: every knee takes a couple of seconds, and the clock then runs unless the defense stops it
      const downs = 4 - dn, left = t - (dn < 4 ? 3 * (downs + 1) + 40 * Math.max(0, downs - n - (t > 120 ? 1 : 0)) : 1e9);
      if (dn < 4 && left <= 0) v = o.end.over;
      else if (dn === 4) v = o.end.fourth(t, yl, ytg, n);
      else { const b = ytg <= 3 ? 0 : ytg <= 7 ? 1 : 2, m = L.mix[dn + '' + b]; v = (1 - m) * play(L.o['r' + b], t, yl, dn, ytg, n) + m * play(L.o['p' + b], t, yl, dn, ytg, n) }
      S.set(k, v); return v;
    }
    function play(P, t, yl, dn, ytg, n) {
      let v = 0; const t2 = Math.max(0, t - T.play), stop = t <= 300; // out of bounds only stops the clock in the last 5:00
      for (const [c, g, p] of P) {
        if (c === 'x') { v += p * o.end.ball(t2, Math.max(1, Math.min(99, 100 - yl)), n); continue }
        if (g >= yl) { v += p * o.end.td(t2, n); continue }
        const y = Math.min(99, yl - g), first = c !== 'i' && g >= ytg, d = first ? 1 : dn + 1, need = first ? Math.min(10, y) : c === 'i' ? ytg : ytg - g;
        const runs = c === 'n' || (c === 'o' && !stop);
        // a new set of downs goes straight to the win probability model, which is built on 1st downs
        v += p * (first ? (runs ? Math.max(o.end.first(run(t2), y, n), n > 0 ? o.end.first(t2, y, n - 1) : 0) : o.end.first(t2, y, n)) : runs ? after(t2, y, d, need, n) : snap(t2, y, d, need, n));
      }
      return v;
    }
    const run = t => t > 120 ? Math.max(120, t - BLEED) : Math.max(0, t - BLEED);
    const choices = (t, yl, dn, ytg, n) => ({ wait: snap(run(t), yl, dn, ytg, n), ...(n > 0 ? { timeout: snap(t, yl, dn, ytg, n - 1) } : {}) });
    function after(t, yl, dn, ytg, n) { if (t <= 0) return o.end.over; ytg = fix(yl, ytg); const k = key(t, yl, dn, ytg, n), hit = A.get(k); if (hit !== undefined) return hit; const v = Math.max(...Object.values(choices(t, yl, dn, ytg, n))); A.set(k, v); return v }
    return { snap, after, choices, run, size: () => S.size };
  }
  // both, wired to a real game. g: { spread, total, home, out, recv, dt } for the team with the ball, sd its margin, q its quarter
  const r5 = (x, k) => Math.round(x / k) * k;
  function trail(g) { // g: from the leader's side. dn: defense's timeouts come in as n
    const E = {}, G = n => E[n] ||= root.ENGINE.game({ spread: g.spread, total: g.total, home: g.home, outdoors: !!g.out, recv2h: false, pt: g.on ?? 2, dt: n, quick: root.CLOCK.quick }), M = new Map(), mem = (k, f) => { let v = M.get(k); if (v === undefined) M.set(k, v = f()); return v };
    const near = t => t > 60 ? r5(t, 5) : t > 20 ? r5(t, 3) : Math.max(0, Math.round(t)), ball = (t, yl, n, sd) => { t = near(t); yl = Math.max(1, Math.min(99, r5(yl, 5))); return mem(`b${t},${yl},${n},${sd}`, () => 1 - G(n).value({ own: false, yl, sd, h: t, g: t, q: 4 })) };
    return lead({ end: { over: g.sd > 0 ? 0 : .5, ball: (t, yl, n) => ball(t, yl, n, -g.sd), first: (t, yl, n) => t <= 0 ? (g.sd > 0 ? 0 : .5) : mem(`1${t = near(t)},${yl = Math.max(1, Math.min(99, r5(yl, 5)))},${n}`, () => 1 - G(n).value({ own: true, yl, sd: g.sd, h: t, g: t, q: 4 })), td: (t, n) => mem(`t${t = near(t)},${n}`, () => { const r = G(n).two({ q: 4, t: Math.max(1, t), sd: g.sd + 6 }); return 1 - Math.max(r.go1, r.go2) }),
      fourth: (t, yl, ytg, n) => mem(`f${t = Math.max(1, near(t))},${yl = Math.max(1, Math.min(98, r5(yl, 4)))},${ytg = Math.min(yl, ytg > 10 ? r5(ytg, 5) : ytg)},${n}`, () => { const r = G(n).fourth({ q: 4, t, ytg, yl, sd: g.sd }); return 1 - Math.max(r.go, r.fg, r.punt ?? 0) }) } });
  }
  // the team with the ball trying to score before the end of a half. g: { q: 2 or 4, sd, spread, total, home, out, recv, dt } from its side
  function drive(g) {
    const E = {}, G = n => E[n] ||= root.ENGINE.game({ spread: g.spread, total: g.total, home: g.home, outdoors: !!g.out, recv2h: !!g.recv, pt: n, dt: g.dt ?? 2, quick: root.CLOCK.quick }), M = new Map(), mem = (k, f) => { let v = M.get(k); if (v === undefined) M.set(k, v = f()); return v };
    const near = t => t > 60 ? r5(t, 6) : t > 15 ? r5(t, 4) : Math.max(0, Math.round(t)), V = (t, yl, sd, n) => mem(`${t = near(t)},${yl = yl === 69 ? 69 : Math.max(1, Math.min(99, r5(yl, 6)))},${sd},${n}`, () => g.q === 4 && t <= 0 ? (sd > 0 ? 0 : sd < 0 ? 1 : .5) : G(n).value({ own: false, yl, sd, h: t, g: g.q <= 2 ? t + 1800 : t, q: g.q }));
    return solve({ fg: root.MODEL.fg[g.out ? '11' : '01'], end: { td: (t, n) => mem(`t${t = near(t)},${n}`, () => { const r = G(n).two({ q: g.q, t: Math.max(1, t), sd: g.sd + 6 }); return Math.max(r.go1, r.go2) }), fg: (t, n) => V(t, 69, -g.sd - 3, n), lost: (t, yl, n) => V(t, yl, -g.sd, n), over: n => V(0, 69, -g.sd, n) } });
  }
  root.CLOCK = { solve, drive, lead, trail, BLEED, T, set data(x) { D = x }, get data() { return D } };
  if (typeof module !== 'undefined') module.exports = root.CLOCK;
})(typeof window === 'undefined' ? globalThis : window);
