// Late in the 2nd quarter a defense gets a stop and a punt is coming. Use a timeout to save time for its own drive, or let the clock run?
// Chances to score come from 3,931 real drives before halftime, 2015 to 2026 (scripts/audit/halfclock). Win chances come from the engine at the start of the 3rd quarter.
(function (root) {
  const sig = x => 1 / (1 + Math.exp(-x)), M = { any: [-3.42697, 0.54908, -0.51088, -0.49576, 0.01774, 0.04482, 0.07984, -0.08649, -0.93703], td: [-9.04827, 1.48101, -0.62981, -0.35718, -0.0008, 0.19279, 0.11024, 0.11835, -2.10339], x: [-12.43565, 2.12485, -0.58831, 0.00963, 0.20747, 0.04757, 0.21005] }, TDX = .369;
  // where the other team takes over after a punt from each spot, on average, and how long the punt takes
  const LAND = [[40, 89], [50, 86], [60, 81], [70, 74], [80, 64], [92, 53]], land = y => { if (y <= 40) return 89; for (let i = 1; i < LAND.length; i++) if (y <= LAND[i][0]) { const [a, b] = LAND[i - 1], [c, d] = LAND[i]; return Math.round(b + (d - b) * (y - a) / (c - a)) } return 53 }, PUNT = 9, RUN = 38;
  // a drive that starts with t seconds left, yl yards from the end zone. imp and oimp: points the betting line expects from each team
  function odds({ t, yl, to, dto, imp, oimp }) {
    const lt = Math.log(t), m = t / 60, pc = Math.max(yl - 37, 0) / Math.sqrt(t + 8 * to), dp = Math.max(yl - 72, 0) / 10; // dp: deep in their own end, where little time hurts most
    const f = b => sig(b[0] + b[1] * lt + b[2] * m + b[3] * pc + b[4] * yl + b[5] * to + b[6] * imp + b[7] * dp + b[8] * dp * Math.max(60 - t, 0) / 60), any = f(M.any), td = Math.min(any, f(M.td)), b = M.x;
    return { any, td, fg: any - td, opp: sig(b[0] + b[1] * lt + b[2] * m + b[3] * yl + b[4] * dto + b[5] * oimp + b[6] * dp * Math.max(75 - t, 0) / 60) };
  }
  // chance to win at halftime. o: { sd, spread (above 0 means favored), total, home, out, recv (1 if they get the ball to start the 3rd) }
  const memo = new Map(); function half(o, sd) {
    const k = [sd, o.spread, o.total, o.home, o.out, o.recv].join(); if (memo.has(k)) return memo.get(k);
    const v = (spread, home, s) => root.ENGINE.game({ spread, total: o.total, home, outdoors: !!o.out, recv2h: false, pt: 3, dt: 3, a: { b: 1 } }).value({ own: true, yl: 70, sd: s, h: 1800, g: 1800, q: 3 }), w = o.recv ? v(o.spread, o.home, sd) : 1 - v(-o.spread, 1 - o.home, -sd); memo.set(k, w); return w;
  }
  function drive(o, t, yl, to) { // try to score
    const z = odds({ t, yl, to, dto: o.dto, imp: o.total / 2 + o.spread / 2, oimp: o.total / 2 - o.spread / 2 }); let v = 0;
    for (const [p, a] of [[z.td, 7], [z.fg, 3], [1 - z.any, 0]]) for (const [q, b] of [[z.opp * TDX, 7], [z.opp * (1 - TDX), 3], [1 - z.opp, 0]]) v += p * q * half(o, o.sd + a - b); return { ...z, v, t, yl, to };
  }
  // o also needs: end (clock when the 3rd down play ended), to and dto (timeouts), py (where the punt comes from) or yl (where the drive starts), next (clock at the punt, if it already happened)
  function choose(o) {
    const yl = o.yl ?? land(o.py), t1 = Math.max(0, o.end - PUNT), t2 = Math.max(0, (o.next ?? o.end - RUN) - PUNT), sit = half(o, o.sd), use = drive(o, Math.max(12, t1), yl, Math.max(0, o.to - 1)), wait = t2 >= 12 ? drive(o, t2, yl, o.to) : null;
    return { use, wait, sit, yl, t1, t2, A: use.v, B: Math.max(sit, wait ? wait.v : 0), rest: !wait || wait.v < sit };
  }
  root.HALF = { odds, half, drive, choose, land }; if (typeof module !== 'undefined') module.exports = root.HALF;
})(typeof window === 'undefined' ? globalThis : window);
