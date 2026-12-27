// Penalty choices: accept or decline, and what to do with a flag on a touchdown.
// Used in the browser and by scripts/penalties.js, so the page and the graded list always agree.
(function (root) {
  const cl = (x, a, b) => Math.min(b, Math.max(a, x)), logis = x => 1 / (1 + Math.exp(-x)), L = p => Math.log(p / (1 - p));
  // Going for 2 from the 1: 84 of 147 since 2015. Kickoffs start the other team here (yards from the end zone), by where the kick is from
  const ONE = 84 / 147, START = { 35: 69, 40: 71, 50: 80 };
  // coaches do not always take the best choice on 4th down. Against the best choice, real 4th downs since 2019 gave up this much on average
  const LESS = .009;
  // from the 1, moved for the matchup like any other try. Favorites really do score more from there: 1,290 goal-line plays since 2015
  const from1 = G => logis(L(ONE) + (G.edge2 ? G.edge2() : 0));
  let D = null;
  const zone = y => y > 20 ? 0 : y > 10 ? 1 : 2;
  function convert(dn, t, y) { const b = D[dn][zone(y)].b, d = Math.min(t, 30); return logis(b[0] + b[1] * Math.log(d) + b[2] * d / 10 + b[3] * (y <= 20 ? y / 100 : 0) + b[4] * Math.max(d - 10, 0) / 10 + b[5] * Math.max(d - 15, 0) / 10) }
  // G: a game from ENGINE.game for the team with the ball. Win chance for that team on any down
  // 1st and 2nd down with more than 10 to go is worth a little more to the offense than we said: by up to 0.9% on 1st & 20 and 1.6% on 2nd & 20. Tested on 254,000 plays since 2015: learned on 2015 to 2021,
  // and closer on 2022 to 2025 for both points and wins. The same idea near the goal line and on 3rd down did not help, so it is left out. Not used in the last 5 minutes of a half, where it was not tested
  const LONG = { 1: [.009, .0031], 2: [.0077, .0081] };
  const off = (dn, t, y) => { const c = LONG[dn], L = cl((t - 10) / 10, 0, 1); return c && L ? L * (c[0] + c[1] * cl((40 - y) / 10, 0, 1)) : 0 };
  function table(G) {
    const swing = new Map(), much = (q, t, sd) => { const k = [q, t, sd].join(); if (!swing.has(k)) { const [h, g] = clock(q, t), v = yl => G.value({ own: true, yl, sd, h, g, q }); swing.set(k, cl((v(30) - v(70)) / .0718, 0, 1.25) * cl((h - 300) / 300, 0, 1)) } return swing.get(k) };
    const memo = new Map(), used = h => h <= 120 ? 8 : 27, clock = (q, t) => { const h = q % 2 ? t + 900 : t; return [h, q <= 2 ? h + 1800 : h] };
    function down(s, top) { // { q, t, sd, dn, ytg, yl }
      const yl = cl(Math.round(s.yl), 1, 99), ytg = cl(Math.round(s.ytg), 1, yl), t = Math.max(1, s.t), k = [s.q, t, s.sd, s.dn, ytg, yl, top ? 1 : 0].join(), hit = memo.get(k); if (hit !== undefined) return hit;
      const [h, g] = clock(s.q, t); let w;
      if (s.dn === 1) {
        // the site's model knows field position on 1st down, not distance. Anything but 1st & 10 is worked out play by play, then lined up with it
        w = G.value({ own: true, yl, sd: s.sd, h, g, q: s.q });
        if (top && yl <= 10) w = play({ ...s, t }, ytg, yl, h, g);
        else if (top && ytg !== 10) w += play({ ...s, t }, ytg, yl, h, g) - play({ ...s, t }, Math.min(10, yl), yl, h, g);
      }
      else if (s.dn === 4) { const r = G.fourth({ q: s.q, t, ytg, yl: Math.min(yl, 98), sd: s.sd }); w = Math.max(r.go, r.fg, r.punt ?? 0); w -= LESS * 4 * w * (1 - w) }
      else w = play({ ...s, t }, ytg, yl, h, g);
      const o = top && off(s.dn, ytg, yl); if (o) w = cl(w + o * much(s.q, t, s.sd), .0001, .9999);
      memo.set(k, w); return w;
    }
    function play(s, ytg, yl, h, g) {
        const t = s.t;
        const Z = D[s.dn][zone(yl)], r = Z.r[Math.min(ytg, 30) - 1] || Z.r.filter(Boolean).at(-1), p0 = convert(s.dn, ytg, yl), p = s.dn === 3 && G.adj ? logis(L(cl(p0, .001, .999)) + G.adj(ytg, yl)) : p0, n = { ...s, t: Math.max(1, t - used(h)) }, avg = (a, f) => { const m = new Map(); for (const x of a) m.set(x, (m.get(x) || 0) + 1); let v = 0; for (const [x, c] of m) v += c * f(x); return v / a.length };
        const good = avg(r[2], x => { const y = yl - ytg - x; if (y <= 0) { const z = G.two({ q: s.q, t: Math.max(1, t - 6), sd: s.sd + 6 }); return Math.max(z.go1, z.go2) } return down({ ...n, dn: 1, ytg: 10, yl: y }) });
        const bad = avg(r[1], x => { const gain = Math.max(Math.min(x, ytg - 1), yl - 99); return down({ ...n, dn: s.dn + 1, ytg: ytg - gain, yl: yl - gain }) });
        const [h2, g2] = clock(s.q, n.t), lost = G.value({ own: false, yl: cl(100 - yl + 8, 1, 99), sd: -s.sd, h: h2, g: g2, q: s.q });
        return r[0] * lost + (1 - r[0]) * (p * good + (1 - p) * bad);
    }
    return down;
  }
  // both sides of a flag. s: the snap { q, t, sd, dn, ytg, yl }, gain: what the play did, foul: { by: 'off' | 'def', yds, first }. Win chances for the offense
  function flag(G, s, gain, foul, at) {
    const down = table(G), yl = s.yl, t = Math.max(1, s.t - 6), dec = gain >= s.ytg ? { dn: 1, ytg: 10, yl: yl - gain } : { dn: s.dn + 1, ytg: s.ytg - gain, yl: yl - gain };
    let acc = at; // where the officials really put it, for graded plays
    if (!acc) {
      if (foul.by === 'off') { const y = Math.min(foul.yds, (100 - yl) / 2); acc = { dn: s.dn, ytg: s.ytg + y, yl: yl + y } }
      else { const y = Math.min(foul.yds, yl / 2); acc = foul.first || y >= s.ytg ? { dn: 1, ytg: 10, yl: yl - y } : { dn: s.dn, ytg: s.ytg - y, yl: yl - y } }
    }
    const fix = x => { const y = cl(Math.round(x.yl), 1, 99); return { ...x, yl: y, ytg: cl(Math.round(x.ytg), 1, y) } }; acc = fix(acc);
    const td = dec.dn === 1 && dec.yl <= 0, D2 = td ? null : fix(dec), A = down({ q: s.q, t, sd: s.sd, ...acc }, true);
    const B = td ? (r => Math.max(r.go1, r.go2))(G.two({ q: s.q, t, sd: s.sd + 6 })) : dec.dn > 4 ? G.value({ own: false, yl: cl(100 - (yl - gain), 1, 99), sd: -s.sd, h: clockOf(s.q, t)[0], g: clockOf(s.q, t)[1], q: s.q }) : down({ q: s.q, t, sd: s.sd, ...D2 }, true);
    return { acc, dec: D2, td, A, B, best: (foul.by === 'off' ? A < B : A > B) ? 'accept' : 'decline', edge: foul.by === 'off' ? B - A : A - B };
  }
  const clockOf = (q, t) => { const h = q % 2 ? t + 900 : t; return [h, q <= 2 ? h + 1800 : h] };
  // a personal foul on the defense on or right after a touchdown. Half the distance: kick from about the 7, or go for 2 from the 1. sd: score with the touchdown on the board
  function touchdown(G, s) {
    const r = G.two(s), k = root.MODEL.fg['11'][6], kick = k * r.w1 + (1 - k) * r.w0, o = from1(G), go = o * r.w2 + (1 - o) * r.w0;
    return { k, c2: o, kick, go, w0: r.w0, w1: r.w1, w2: r.w2, edge: go - kick, best: go > kick ? 'two' : 'kick' };
  }
  // the kick was good and the defense fouled during it: keep the point and take the yards on the kickoff, or take the point off and go from the 1
  function during(G, s, yds) {
    const r = G.two(s), [h, g] = clockOf(s.q, s.t), at = p => { const v = G.value({ own: false, yl: START[yds === 15 ? 50 : 40], sd: -(s.sd + p), h, g, q: s.q }); return s.q >= 3 ? G.late(v, s.sd + p, g) : v };
    const keep = at(1), o = from1(G), go = o * r.w2 + (1 - o) * r.w0; return { keep, go, c2: o, w0: r.w0, w1: r.w1, w2: r.w2, edge: go - keep, best: go > keep ? 'two' : 'keep', start: START[yds === 15 ? 50 : 40] };
  }
  // a made field goal with a flag on the defense: keep the 3, or take them off and play on.
  // s: the kick { q, t, sd, dn, ytg, yl }, sd before the kick. first: automatic 1st down. ko: a personal foul, whose 15 yards can go on the kickoff instead
  function fieldgoal(G, s, yds, first, ko, at) {
    const t = Math.max(1, s.t - 5), [h, g] = clockOf(s.q, t), y = Math.min(yds, s.yl / 2), yl = cl(Math.round(s.yl - y), 1, 99), one = first || y >= s.ytg;
    const acc = at || { dn: one ? 1 : s.dn, ytg: one ? Math.min(10, yl) : Math.max(1, Math.round(s.ytg - y)), yl };
    const start = START[ko ? 50 : 35], k0 = G.value({ own: false, yl: start, sd: -(s.sd + 3), h, g, q: s.q }), keep = s.q >= 3 ? G.late(k0, s.sd + 3, g) : k0, take = acc.dn === 4 ? G.fourth({ q: s.q, t, sd: s.sd, ytg: acc.ytg, yl: acc.yl }).go : table(G)({ q: s.q, t, sd: s.sd, ...acc }, true); // still 4th down: they would go for it, never kick again
    return { acc, start, keep, take, edge: take - keep, best: take > keep ? 'take' : 'keep' };
  }
  // grade a real choice. k: p accept or decline, f made field goal, x good extra point, t foul on a touchdown. The team that was fouled chooses
  // A: accept, take the points off or go for 2. B: decline, keep the points or kick. Win chances for the team that chooses
  const r4 = x => +x.toFixed(4);
  // some choices need no model. One spot beats another if the offense is at least as good on the down, the distance and the field, or already has the 1st down the other one still needs
  const beats = (x, y) => x.yl <= y.yl && (x.dn !== y.dn || y.ytg - x.ytg > 2 || y.yl - x.yl > 2) && (x.dn === 1 && x.yl <= y.yl - y.ytg || x.dn <= y.dn && x.ytg <= y.ytg && (x.dn < y.dn || x.ytg < y.ytg || x.yl < y.yl));
  const plain = (acc, dec, by) => !dec ? by === 'off' ? 'accept' : 'decline' : beats(acc, dec) ? by === 'off' ? 'decline' : 'accept' : beats(dec, acc) ? by === 'off' ? 'accept' : 'decline' : '';
  // the same choice in a tied game in the 2nd quarter. When a game is already decided nothing moves the chance to win, so this is how we tell an easy choice from a close one
  let EV; const even = (acc, dec, by) => { EV ??= table(root.ENGINE.game({ fix: 1, spread: 0, total: 45, home: .5, outdoors: true, recv2h: false, pt: 3, dt: 3, a: { b: 1 } })); const v = x => EV({ q: 2, t: 600, sd: 0, dn: x.dn, ytg: x.ytg, yl: x.yl }, true), d = v(acc) - v(dec); return by === 'off' ? -d : d };
  const HOLD = /^(Offensive Holding|Tripping|Illegal Use of Hands)$/;
  function grade(r) {
    const G = root.ENGINE.game({ fix: 1, spread: r.spread, total: r.total, home: r.home, outdoors: r.out, recv2h: r.recv, pt: r.pt, dt: r.dt, a: r.a || (r.se && r.se < 2025 ? null : { b: 1 }) }); let v; r.me = r.tm;
    if (r.k === 'p') { v = flag(G, r, r.gain, { by: r.by, yds: r.yds, first: r.first }, r.at); const w = x => r4(r.by === 'off' ? 1 - x : x); r.acc = v.acc; r.dec = v.dec; r.A = w(v.A); r.B = w(v.B); if (r.by === 'off') r.me = r.op; r.best = v.best;
      // a declined hold: the play-by-play does not say where it was. We use the line, which is right 96% of the time on passes. alt: how much better accepting was if it happened as far down the field as it could have
      if (r.by === 'off' && r.ch === 'decline' && r.gain > 0 && HOLD.test(r.foul)) { const b = r.yl - r.gain, y = cl(Math.round(b + Math.min(10, (100 - b) / 2)), 1, 99), one = y <= r.yl - r.ytg, u = flag(G, r, r.gain, { by: r.by, yds: r.yds, first: r.first }, { dn: one ? 1 : r.dn, ytg: one ? 10 : r.ytg + y - r.yl, yl: y }); r.alt = r4(u.B - u.A); } }
    else if (r.k === 'f') { v = fieldgoal(G, r, r.yds, r.first, r.ko, r.at); r.acc = v.acc; r.A = r4(v.take); r.B = r4(v.keep); r.best = v.best; }
    else if (r.k === 'x') { v = during(G, r, r.yds); r.A = r4(v.go); r.B = r4(v.keep); r.sw = r4(.08 * (v.w2 - v.w0)); r.best = v.best === 'two' ? 'take' : 'keep'; }
    else { v = touchdown(G, r); r.A = r4(v.go); r.B = r4(v.kick); r.sw = r4(.08 * (v.w2 - v.w0)); r.best = v.best; }
    if (r.k === 'p') { const p = plain(r.acc, r.dec, r.by); if (r.dec) r.ev = r4(even(r.acc, r.dec, r.by)); if (p) { r.sure = 1; if (r.best !== p) { r.best = p; r.A = r.B = Math.max(r.A, r.B) } } }
    r.edge = r4(Math.abs(r.A - r.B)); r.cost = r.ch === r.best ? 0 : r.edge; return r;
  }
  root.PENALTY = { even, plain, grade, table, flag, touchdown, during, fieldgoal, convert, ONE, START, set data(x) { D = x }, get data() { return D } };
  if (typeof module !== 'undefined') module.exports = root.PENALTY;
})(typeof window === 'undefined' ? globalThis : window);
