// Finds and grades clock decisions in a list of plays: a defense saving or using timeouts late, an offense wasting time before halftime or late,
// a leader snapping too early, and timeouts burned early that a team needed later. The same code reads the official data (scripts/clock.js) and ESPN's live feed.
//
// game: { id, w, g, home, away, spread (home side), total, out, recvHome } where recvHome is 1 if the home team gets the 2nd half kickoff
// play: { id, q, t, w (time of day at the snap, seconds), e (time of day at the end, or null), k: run pass spike kneel punt fg timeout other, tm, by (timeouts), n, lost, inj, dn, ytg, yl, hs, as, to: { TEAM: left }, live (clock ran after it), ok (nothing odd: no flag, score or turnover), d }
(function (root) {
  const EARLY = 300, HURRY = 6, FULL = 42; // the play clock is 40 seconds, and real delay flags land about 42 seconds after the play is marked over
  const r4 = x => +x.toFixed(4), half = q => q <= 2 ? 1 : 2, hs = (q, t) => q % 2 ? t + 900 : t;
  const sig = x => 1 / (1 + Math.exp(-x));
  // how often real defenses call a timeout in this spot. From 3,505 late plays since 2021
  function usual(t, n, sd, dn) {
    const { k: K, b } = root.CLOCK.data.con, x = Math.min(K.at(-1), Math.max(K[0], t)); let i = 0; while (i < K.length - 2 && x >= K[i + 1]) i++; const f = (x - K[i]) / (K[i + 1] - K[i]), m = K.length;
    return sig(b[i] * (1 - f) + b[i + 1] * f + (n === 1 ? b[m] : 0) + (n === 2 ? b[m + 1] : 0) + (sd >= 4 && x <= 240 ? b[m + 2] : 0) + (dn >= 3 ? b[m + 3] : 0) + (dn === 4 ? b[m + 4] : 0));
  }
  // a second either way should not swing a grade, so every value is an average around the time on the clock
  const near = (f, t) => (f(Math.max(0, t - 1)) + f(t) + f(t + 1)) / 3;
  const dur = a => { const x = a.e != null && a.w != null ? a.e - a.w : NaN; return x > 1 && x < 14 ? x : 5 };
  // seconds left on the play clock at a snap or timeout, when the last play ended cleanly
  const left = (a, b) => a.w == null || b.w == null ? null : Math.round(FULL - (b.w - (a.e ?? a.w + 5)));
  function find(G, P, opt = {}) {
    const out = [], other = t => t === G.home ? G.away : G.home, sdOf = (t, p) => t === G.home ? p.hs - p.as : p.as - p.hs, burned = {}, side = t => ({ spread: t === G.home ? G.spread : -G.spread, total: G.total, home: t === G.home ? 1 : 0, out: G.out, recv: t === G.home ? G.recvHome : 1 - G.recvHome });
    const add = o => { out.push({ g: G.g, w: G.w, ...o }) }, empty = {}, series = {};
    const memo = opt.memo || new Map(), calc = (k, f) => { let v = memo.get(k); if (v === undefined) memo.set(k, v = f()); return v };
    for (let i = 0; i < P.length; i++) {
      const a = P[i]; if (a.q > 4) break; const H = half(a.q);
      if (a.k === 'timeout' && !a.inj && a.by && hs(a.q, a.t) > EARLY) {
        const key = a.by + H, p = P[i - 1], n = P.slice(i + 1, i + 4).find(x => x.dn > 0), pl = !a.lost && p && p.ok && (p.k === 'run' || p.k === 'pass') ? left(p, a) : null, off = n ? n.tm === a.by : null, sd = sdOf(a.by, a);
        const b = { q: a.q, t: a.t, n: a.n, k: a.lost ? 'c' : 'u', pl, off }; (burned[key] ||= []).push(b);
        add({ k: 'early', id: G.id + '-' + a.id + '-e', tm: a.by, q: a.q, t: a.t, sd, n: a.n, lost: a.lost ? 1 : 0, off, pl, why: a.lost ? 'challenge' : off && pl != null && pl <= 3 && pl >= -14 ? 'clock' : null, dn: n?.dn, ytg: n?.ytg, yl: n?.yl, wall: a.wall });
      }
      if (!['run', 'pass'].includes(a.k) || !a.ok) continue; const t0 = hs(a.q, a.t);
      if (a.q !== 2 && a.q !== 4) continue; const b = P[i + 1], sd = sdOf(a.tm, a); if (!b) continue;
      // called a run with the clock about to keep moving and no way to stop it
      if (a.q === 2 && a.t <= 60 && a.t >= 8 && a.k === 'run' && !a.to[a.tm] && a.yl <= 60 && a.dn < 4 && Math.abs(sd) <= 16) {
        const [r, p] = calc('r' + a.id, () => { const m = root.CLOCK.drive({ ...side(a.tm), q: a.q, sd, dt: a.to[other(a.tm)] }); return ['r', 'p'].map(k => m.play(k, a.t, a.yl, a.dn, a.ytg, 0)) });
        add({ k: 'run', id: G.id + '-' + a.id + '-r', tm: a.tm, op: other(a.tm), q: a.q, t: a.t, sd, dn: a.dn, ytg: a.ytg, yl: a.yl, gain: a.gain, A: r4(p), B: r4(r), cost: r4(Math.max(0, p - r)), wall: a.wall });
      }
      if (!a.live) continue; const tE = Math.max(0, a.t - dur(a)), to = b.k === 'timeout' ? b : null, c = to ? P[i + 2] : b; if (!c || (to && !to.by) || c.q !== a.q || c.tm !== a.tm || !(c.dn > 0) || c.k === 'other') continue;
      // the clock on the wall has to agree with the clock on the scoreboard, or something stopped play
      const wall = b.w != null && a.w != null ? b.w - a.w : null, ran = a.t - b.t, clean = wall == null ? !!opt.trust : Math.abs(wall - ran) <= 8;
      // before halftime: the defense got its stop, a punt is coming, and it let the clock run with timeouts left. halfclock.js grades it
      if (a.q === 2 && a.dn === 3 && c.k === 'punt' && !to && clean && !(a.gain >= a.ytg) && a.t >= 45 && tE <= 119 && tE - c.t >= 20 && root.HALF) {
        const de = other(a.tm), n = a.to[de], nx = P.slice(i + 2, i + 6).find(x => x.q === 2 && x.tm === de && x.dn > 0); if (n > 0 && Math.abs(sd) <= 24) {
          const o = { ...side(de), sd: -sd, end: Math.round(tE), next: c.t, to: n, dto: a.to[a.tm], ...(nx ? { yl: nx.yl } : { py: c.yl }) }, z = calc('h' + c.id, () => { const q = root.HALF.choose(o), f = x => x && { any: r4(x.any), opp: r4(x.opp), t: x.t, to: x.to, v: r4(x.v) }; return { A: q.A, B: q.B, use: f(q.use), wait: f(q.wait), sit: r4(q.sit), yl: q.yl } });
          const mine = P.slice(0, i).filter(x => x.tm === de && (x.k === 'run' || x.k === 'pass') && !x.pen);
          add({ k: 'let', id: G.id + '-' + c.id + '-h', tm: de, op: a.tm, q: 2, t: o.end, next: c.t, ran: Math.round(tE - c.t), sd: -sd, n, m: o.dto, recv: o.recv, use: z.use, wait: z.wait, sit: z.sit, yl: z.yl, form: [mine.reduce((s, x) => s + (x.gain || 0), 0), mine.length], A: r4(z.A), B: r4(z.B), cost: r4(Math.max(0, z.A - z.B)), wall: b.wall });
        }
      }
      const drive = sd <= 0 && sd >= -16 || a.q === 2 && Math.abs(sd) <= 16;
      if (drive && tE <= 75 && tE >= 5 && a.yl - (a.gain || 0) <= 65) {
        const n = a.to[a.tm], o = side(a.tm), D = () => root.CLOCK.drive({ ...o, q: a.q, sd, dt: a.to[other(a.tm)] }), t = Math.round(tE), typ = root.CLOCK.T.hurry(tE), base = { tm: a.tm, op: other(a.tm), q: a.q, sd, dn: c.dn, ytg: c.ytg, yl: c.yl, n, end: t, wall: b.wall };
        if (!to && clean && (c.k === 'run' || c.k === 'pass') && tE - c.t >= typ + HURRY) {
          const [A, B] = calc('s' + c.id, () => { const m = D(); return [Math.max(0, Math.round(tE - typ)), c.t].map(x => near(z => m.snap(z, c.yl, c.dn, c.ytg, n, 1), x)) }); add({ k: 'slow', id: G.id + '-' + c.id + '-s', ...base, t: c.t, used: Math.round(tE - c.t), typ: Math.round(typ), A: r4(A), B: r4(B), cost: r4(Math.max(0, A - B)) });
        }
        if (to && to.by === a.tm && !to.inj && tE - to.t >= HURRY && n > 0 && !(c.k === 'fg' && c.t <= 8)) { // running it down for a last-second kick is on purpose
          const [A, B] = calc('l' + to.id, () => { const m = D(); return [t, to.t].map(x => near(z => m.snap(z, c.yl, c.dn, c.ytg, n - 1, 0), x)) }); add({ k: 'late', id: G.id + '-' + to.id + '-l', ...base, t: to.t, used: Math.round(tE - to.t), A: r4(A), B: r4(B), cost: r4(Math.max(0, A - B)) });
        }
        // out of timeouts with the clock running, after using some early in the half: what one of them would be worth right now
        const early = burned[a.tm + H]; if (!n && early && (!to || to.by !== a.tm) && tE <= 60) {
          const [A, B] = calc('b' + c.id, () => { const m = D(); return [1, 0].map(x => near(z => Math.max(...Object.values(m.choices(Math.max(1, z), c.yl, c.dn, c.ytg, x))), t)) }), z = { k: 'bill', id: G.id + '-' + c.id + '-b', ...base, t, use: early.slice(), did: c.k, next: c.t, A: r4(A), B: r4(B), cost: r4(Math.max(0, A - B)), at: out.length }, old = empty[a.tm + H]; if (!old || z.cost > old.cost) empty[a.tm + H] = z;
        }
      }
      // a one-score lead late: the defense's timeouts, and how early the leader snaps
      if (a.q === 4 && sd >= 1 && sd <= 8 && tE <= 420 && tE >= 25) {
        const de = other(a.tm), n = a.to[de], t = Math.round(tE), o = { ...side(a.tm), sd, on: a.to[a.tm] };
        const mine = to && to.by === de; if (to && !mine) continue;
        if (n > 0 && (mine || clean) && c.k !== 'other') {
          const z = calc('d' + b.id, () => root.CLOCK.trail(o).choices(t, c.yl, c.dn, c.ytg, n)), u = usual(tE, n, sd, c.dn), e = z.timeout - z.wait;
          const x = { t, dn: c.dn, ytg: c.ytg, yl: c.yl, n, to: mine ? 1 : 0, ran: Math.round(mine ? 0 : tE - c.t), A: r4(z.timeout), B: r4(z.wait), u: +u.toFixed(2), cost: r4(Math.max(0, mine ? -e : e)), id: G.id + '-' + b.id + '-d' }, key = a.tm + a.q + (a.drive ?? '');
          let s = series[key]; if (!s) { s = series[key] = { k: 'def', id: x.id, tm: de, op: a.tm, q: 4, t, sd: -sd, L: [], wall: b.wall }; out.push({ g: G.g, w: G.w, ...s }); series[key] = s = out.at(-1) } s.L.push(x); s.wall = b.wall ?? s.wall; s.cost = r4(s.L.reduce((v, y) => v + y.cost, 0));
        }
        if (!to && clean && ['run', 'pass'].includes(c.k) && t <= 300 && c.t > 8 && !(a.t > 120 && c.t === 120)) {
          const pl = left(a, c); if (pl != null && pl >= 6 && pl <= 35) {
            const later = c.t > 120 ? Math.max(120, c.t - pl + 1) : Math.max(0, c.t - pl + 1), [A, B] = calc('f' + c.id, () => { const m = root.CLOCK.trail(o); return [later, c.t].map(x => m.snap(x, c.yl, c.dn, c.ytg, n)) });
            add({ k: 'fast', id: G.id + '-' + c.id + '-f', tm: a.tm, op: de, q: 4, t: c.t, sd, dn: c.dn, ytg: c.ytg, yl: c.yl, n, pl, A: r4(1 - A), B: r4(1 - B), cost: r4(Math.max(0, B - A)), wall: c.wall });
          }
        }
      }
    }
    for (const z of Object.values(empty)) { delete z.at; add(z) }
    return out;
  }
  // run or throw, late in a close game with the ball: ahead by 1 to 8 with 5:00 or less, or tied or down 1 or 2 and close enough to kick. hold.js grades them
  function choices(G, P) {
    const out = []; P.forEach((a, i) => {
      if (a.q !== 4 || a.t > 300 || a.t < 8 || !(a.k === 'run' || a.k === 'pass') || a.pen || !(a.dn >= 1 && a.dn <= 3) || !(a.yl > 0) || !(a.ytg > 0)) return; const H = a.tm === G.home, sd = H ? a.hs - a.as : a.as - a.hs, op = H ? G.away : G.home;
      if (!(sd >= 1 && sd <= 8 || sd <= 0 && sd >= -2 && a.yl <= 40 && a.t <= 150)) return;
      out.push({ k: 'rp', id: G.id + '-' + a.id + '-p', g: G.g, w: G.w, tm: a.tm, op, q: 4, t: a.t, sd, dn: a.dn, ytg: a.ytg, yl: a.yl, n: a.to[a.tm], m: a.to[op], did: a.k === 'run' ? 'r' : 'p', gain: a.gain, res: a.res || '', y: Math.round((a.y || 0) * 2) / 2, r: G.wet || 0, sp: H ? G.spread : -G.spread, total: G.total, home: H ? 1 : 0, out: G.out, wall: a.wall });
    }); return out;
  }
  const r3 = x => +x.toFixed(4), cache = {};
  function price(c) { // one play. Plays from the same drive share their work
    const HD = root.HOLD, k = [c.g, c.tm, c.sd, c.y, c.sp, c.sd > 0 ? 0 : c.n].join(), h = cache.k === k ? cache.h : (cache.k = k, cache.h = HD.hold({ sd: c.sd, spread: c.sp, total: c.total, home: c.home, out: c.out, y: c.y, r: c.r }));
    const [r, p] = ['r', 'p'].map(z => h.play(z, c.t, c.yl, c.dn, c.ytg, c.n, c.m, true)); if (![r.v, p.v, r.yes, r.no, p.yes, p.no].every(x => x >= 0 && x <= 1.002)) throw Error('no answer for ' + c.id); for (const z of [r, p]) for (const k of ['v', 'yes', 'no']) z[k] = Math.min(1, z[k]); return { A: r3(r.v), B: r3(p.v), R: [r.c, r.yes, r.no].map(r3), P: [p.c, p.yes, p.no].map(r3), u: +HD.usual(c.t, c.yl, c.dn, c.ytg, c.sd, c.m).toFixed(2), cost: r3(Math.max(0, c.did === 'r' ? p.v - r.v : r.v - p.v)), ...(c.res === 'inc' && c.dn < 4 ? { I: [h.snap(Math.max(0, c.t - 5), c.yl, c.dn + 1, c.ytg, c.n, c.m), h.after(Math.max(0, c.t - 5), c.yl - Math.min(3, c.ytg - 1, c.yl - 1), c.dn + 1, c.ytg - Math.min(3, c.ytg - 1, c.yl - 1), c.n, c.m)].map(x => r3(Math.min(1, x))) } : {}) };
  }
  // seconds left on the play clock when a team protecting a lead of 1 to 16 snaps it, last 8:00, clock running
  function milk(G, P) {
    const out = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; if (a.q !== 4 || b.q !== 4 || b.t > 480 || b.t < 8 || !a.live || a.tm !== b.tm || !['run', 'pass'].includes(b.k) || a.w == null || b.w == null || a.e == null || Math.abs(b.w - a.w - (a.t - b.t)) > 8) continue;
      const sd = a.tm === G.home ? b.hs - b.as : b.as - b.hs, pl = left(a, b); if (sd >= 1 && sd <= 16 && pl >= -6 && pl <= 38) out.push({ tm: b.tm, op: a.tm === G.home ? G.away : G.home, t: b.t, sd, pl: Math.max(0, pl), w: G.w, g: G.g, n: b.to[a.tm === G.home ? G.away : G.home], id: G.id + '-' + b.id }) } return out;
  }
  // which ones are worth showing. A defense's late drive counts if teams split on it (that one gets a quiz) or if it cost 1% or more
  const SPLIT = x => x.u >= .25 && x.u <= .75;
  function pick(A) {
    const out = [];
    for (const m of A) {
      if (m.k === 'def') { const L = m.L.filter(x => x.t <= 300 || x.to); if (!L.length) continue; const cost = r4(L.reduce((s, x) => s + x.cost, 0)), ask = L.filter(SPLIT).sort((x, y) => Math.abs(y.A - y.B) - Math.abs(x.A - x.B))[0]; if (ask || cost >= .01) out.push({ ...m, L, cost, t: L[0].t, ask: ask ? L.indexOf(ask) : null }) }
      else if (m.k === 'let' || ['slow', 'late', 'bill', 'run'].includes(m.k) && m.cost >= .01) out.push(m);
    }
    return out;
  }
  root.MOMENTS = { find, pick, choices, price, milk, SPLIT, usual, left, half, hs };
  if (typeof module !== 'undefined') module.exports = root.MOMENTS;
})(typeof window === 'undefined' ? globalThis : window);
