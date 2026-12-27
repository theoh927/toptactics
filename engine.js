/* Browser version of nfl4th 2.0 (MIT, Ben Baldwin & Sebastian Carl), regulation plays, 2025+ rules.
   Every state is a 1st down after the decision: s = {own, yl, sd, h, g, q}
   own: the deciding team has the ball; yl: yards to the end zone; sd: score margin of the team with
   the ball; h, g: seconds left in half and game; q: quarter.
   c.a holds Top Tactics' own adjustments (see ours.js). Without it this is nfl4th 2.0 unchanged. */
(function (root) {
  const M = root.MODEL, K = M.k, T = M.tree, KO = 69;
  const cl = (x, a, b) => Math.min(Math.max(x, a), b);
  const logis = x => 1 / (1 + Math.exp(-x));
  const pnorm = x => { // West (2005) double precision normal CDF
    const z = Math.abs(x); let c = 0;
    if (z <= 37) {
      const e = Math.exp(-z * z / 2);
      if (z < 7.07106781186547) {
        let b = 3.52624965998911e-2 * z + 0.700383064443688;
        b = b * z + 6.37396220353165; b = b * z + 33.912866078383; b = b * z + 112.079291497871;
        b = b * z + 221.213596169931; b = b * z + 220.206867912376; c = e * b;
        b = 8.83883476483184e-2 * z + 1.75566716318264; b = b * z + 16.064177579207;
        b = b * z + 86.7807322029461; b = b * z + 296.564248779674; b = b * z + 637.333633378831;
        b = b * z + 793.826512519948; b = b * z + 440.413735824752; c /= b;
      } else c = e / (z + 1 / (z + 2 / (z + 3 / (z + 4 / (z + 0.65))))) / 2.506628274631;
    }
    return x > 0 ? 1 - c : c;
  };
  const interp = (xs, ys, x) => {
    if (x <= xs[0]) return ys[0];
    const n = xs.length; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 1; while (xs[i] < x) i++;
    return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  };
  const col = (d, a) => d.map(r => r[a]);
  const C = M.clock, tab = (d, b) => [col(d, 'h'), col(d, b)];
  const Q2 = tab(C.q2, 'gap'), QB = tab(C.qb, 'gap'), QA = tab(C.qa, 'gap'), OUT = tab(C.out, 'share');
  const ST = col(M.sch, 't'), SN = col(M.sch, 'n');
  const TF = Int8Array.from(T.f), TC = Float32Array.from(T.c), TY = Int32Array.from(T.y), TN = Int32Array.from(T.n), TR = T.r;
  const OTX = M.ot.map((_, i) => -20 + i / 2), otStart = sp => interp(OTX, M.ot, sp);
  const X = new Float32Array(11);

  // Sizes, all on the log scale unless noted. backup, rz and cold count in our number, with the kicker and the punter.
  // field, lead, wind and windc are used only to show how far those would lean a call: their size is not certain enough to count (tested 25 Dec 2026)
  const ADJ = {
    backup: -.1, backup20: -.25, // a quarterback who came in cold; inside the 20
    rz: .8,                       // red zone defense rating, goal to go: half the size recent seasons suggest, because older ones do not show it
    pass: .035,                   // per yard of a team's own passing today against average (yards per pass play, interceptions -45, touchdowns +20), 4 or more to go
    qb: .8,                       // the quarterback's past passing against average, in points added per pass play, 4 or more to go
    rain: -.12,                   // rain during the game, 2 or more to go
    far: -.15, farwx: -.3,        // kicks past 60, unless he has made one about that long: per extra yard, and once more in rain or 12+ mph wind
    long: 1,                      // yards: kicks since 2025 have gone in as if this much shorter, building up from 45 to 55 (tested 26 Dec 2026)
    windc: -.06,                  // 15+ mph wind on 4 or more to go (shown, not counted)
    field: -.026,                 // per yard of both teams' passing against average: field position matters more when neither can throw, second half (shown, not counted)
    lead: -.062,                  // per 14 points above the pace: how safe a one-score lead is, second half
    wind: -.022,                  // per mph over 8, on kicks of 45 or more, building up from 35
    cold: 1                       // yards a punt loses per 10 degrees under 40
  };
  const L = p => Math.log(p / (1 - p));
  // Late in games nfl4th treats every point of lead as worth about the same, but scores come in 3s and 7s: a 7-point lead is worth much more than 6, and down 2 is hardly worse than down 1.
  // LATE moves its win chance after a score toward a drive-by-drive replay of what teams really did (2015-2026): by seconds left, then lead -20 to 20, log scale, three quarters of the gap in the last 8:00, fading to none at 15:00.
  // Tested 25 Dec 2026 on seasons it had not seen. Used where the choice is about points on the board (tries, and flags on them), not on 4th downs, where it did not predict better
  const LATE = {"t":[10,20,30,40,60,80,100,120,150,180,210,240,300,360,420,480,540,600,660,720,780,840,900],"d":[[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,-0.056,-0.52,-1.066,-1.175,-1.561,-2.168,-2.145,-1.596,-1.067,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,-0.026,0.055,-0.437,-0.203,-0.403,-1.081,-1.751,-1.721,-1.2,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,-0.062,-0.738,-1.277,-1.821,0.043,0.036,-0.405,0.061,0.017,-0.517,-1.065,-1.129,-1.305,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.385,0.149,-0.489,-1.512,-1.483,-2.05,0.1,0.05,-0.367,0.17,0.218,-0.233,-0.716,-0.69,-0.829,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.016,0.402,0.532,0.025,-0.552,-0.999,-0.479,-1.072,0.154,0.165,-0.224,0.095,0.249,-0.041,-0.392,-0.31,-0.366,0.491,0.048,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.535,0.696,0.779,0.23,-0.163,-0.098,0.176,-0.335,0.065,0.307,-0.002,0.072,0.142,-0.05,-0.294,-0.111,-0.119,1.126,0.657,0.232,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,-0.155,0.43,0.6,0.574,0.145,-0.173,0.009,0.09,-0.305,0.001,0.306,0.012,0.04,0.033,-0.112,-0.272,-0.029,0.027,1.527,1.072,0.575,0.231,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,-0.233,-0.547,0.411,0.461,0.449,0.18,-0.096,-0.002,0.061,-0.257,-0.01,0.238,-0.06,0.016,0.026,-0.11,-0.207,0.019,0.156,1.152,1.082,0.897,0.495,0.17,0.0,0.0,0.0,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,-0.097,-0.402,-0.709,-0.951,0.26,0.24,0.347,0.132,-0.036,-0.023,0.083,-0.169,0.005,0.18,-0.105,-0.04,-0.041,-0.164,-0.239,0.054,0.152,0.767,0.689,0.654,0.507,0.145,0.127,0.0,0.0,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,0.0,-0.006,-0.292,-0.576,-0.844,-0.915,-0.893,-0.104,-0.065,0.165,-0.014,-0.134,-0.13,-0.004,-0.186,-0.02,0.146,-0.108,-0.075,-0.131,-0.219,-0.302,-0.002,0.113,0.561,0.591,0.502,0.394,0.127,0.032,0.127,0.0,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,0.0,-0.207,-0.547,-0.74,-0.781,-0.74,-0.972,-0.208,-0.094,0.11,0.007,-0.089,-0.101,0.016,-0.125,0.0,0.124,-0.056,-0.023,-0.147,-0.207,-0.303,-0.003,0.134,0.441,0.492,0.477,0.334,0.095,0.076,0.14,0.056,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,-0.12,-0.378,-0.447,-0.592,-0.625,-0.674,-0.891,-0.288,-0.095,0.093,0.015,-0.053,-0.076,0.022,-0.104,-0.025,0.054,-0.095,-0.031,-0.149,-0.231,-0.317,-0.015,0.103,0.384,0.363,0.388,0.232,0.047,0.044,0.137,0.077,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,-0.078,-0.271,-0.163,-0.107,-0.211,-0.575,-0.552,-0.655,-0.222,-0.09,0.173,0.129,0.083,0.021,0.099,-0.001,0.015,0.031,-0.101,-0.013,-0.063,-0.132,-0.173,0.067,0.182,0.23,0.3,0.259,0.212,0.111,0.046,0.192,0.114,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,-0.137,-0.213,-0.063,0.045,-0.377,-0.428,-0.528,-0.465,-0.212,-0.047,0.18,0.172,0.121,0.088,0.191,0.108,0.085,0.061,-0.051,0.049,0.002,-0.041,-0.087,0.157,0.239,0.156,0.205,0.25,0.147,0.072,0.152,0.191,0.121,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,-0.132,-0.165,0.001,-0.209,-0.294,-0.455,-0.395,-0.338,-0.237,-0.072,0.145,0.154,0.099,0.071,0.225,0.162,0.101,0.04,-0.033,0.036,-0.009,-0.035,-0.066,0.151,0.191,0.084,0.119,0.149,0.133,0.035,0.107,0.213,0.113,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,-0.103,-0.114,-0.185,-0.134,-0.319,-0.323,-0.259,-0.266,-0.231,-0.104,0.11,0.127,0.095,0.086,0.253,0.185,0.095,0.005,-0.056,0.0,-0.046,-0.052,-0.07,0.103,0.168,0.031,0.086,0.104,0.095,0.079,0.109,0.184,0.129,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,-0.075,-0.209,-0.147,-0.203,-0.225,-0.227,-0.205,-0.169,-0.195,-0.093,0.053,0.07,0.051,0.056,0.195,0.123,0.047,-0.028,-0.069,-0.039,-0.075,-0.067,-0.051,0.045,0.087,-0.022,0.031,0.055,0.046,0.047,0.119,0.138,0.095,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,-0.074,-0.164,-0.109,-0.154,-0.163,-0.154,-0.153,-0.111,-0.156,-0.07,0.03,0.004,0.009,0.037,0.144,0.083,0.026,-0.03,-0.059,-0.046,-0.081,-0.071,-0.055,0.006,0.036,-0.01,0.003,0.036,0.025,0.031,0.092,0.108,0.071,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,-0.074,-0.115,-0.141,-0.11,-0.114,-0.136,-0.107,-0.071,-0.104,-0.057,0.01,-0.003,0.002,0.019,0.093,0.051,0.028,0.006,-0.046,-0.035,-0.07,-0.061,-0.04,-0.007,0.003,-0.021,-0.018,0.011,0.015,0.014,0.061,0.085,0.049,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,-0.048,-0.102,-0.094,-0.069,-0.068,-0.087,-0.058,-0.04,-0.055,-0.033,0.012,-0.001,-0.01,0.009,0.056,0.028,0.015,0.001,-0.036,-0.023,-0.042,-0.048,-0.029,-0.003,-0.003,-0.025,0.0,0.008,0.012,0.012,0.046,0.06,0.039,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,-0.024,-0.057,-0.053,-0.033,-0.045,-0.046,-0.023,-0.015,-0.024,-0.013,0.003,0.001,-0.001,0.007,0.032,0.015,0.008,0.002,-0.021,-0.011,-0.012,-0.031,-0.017,-0.004,-0.007,-0.024,-0.003,0.0,0.003,0.01,0.027,0.034,0.022,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,-0.013,-0.021,-0.02,-0.011,-0.017,-0.015,-0.004,-0.001,-0.008,-0.001,0.002,0.003,0.001,0.004,0.015,0.006,0.004,0.001,-0.009,-0.002,-0.004,-0.012,-0.006,-0.001,-0.003,-0.013,-0.004,0.0,-0.003,0.001,0.01,0.012,0.008,0.0,0.0,0.0,0.0],[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0]]};
  // 2-point tries: the betting line already holds how good both teams are. On 1,499 tries since 2015 adding offense or defense ratings to it did not help.
  // The base is a touch lower than nfl4th's, so an average try works 48% of the time, as in real games. Rain, a cold backup and red zone defense use the same sizes as 4th downs
  const TWO = -.06, AVG2 = .479;
  function late(w, sd, g) {
    if (g > 900 || g < 1 || w <= 1e-6 || w >= 1 - 1e-6) return w;
    const T = LATE.t, x = cl(g, T[0], T[T.length - 1]); let i = 0; while (i < T.length - 2 && T[i + 1] <= x) i++;
    const k = cl(Math.round(sd), -20, 20) + 20, u = (x - T[i]) / (T[i + 1] - T[i]);
    return logis(L(w) + ((1 - u) * LATE.d[i][k] + u * LATE.d[i + 1][k]));
  }
  const lateW = late; // fourth() has its own variable called late
  // a field goal's chance with the boost for long kicks since 2025. yl: yards from the end zone. The overtime tool uses it too
  const longer = (FG, yl) => { const p = FG[yl - 1] || 0; return p > .02 && yl > 27 ? p + ADJ.long * cl((yl - 27) / 10, 0, 1) * (FG[yl - 2] - p) : p };
  function game(c) {
    const A = c.a || null; // c.fix: use the late-game value of points after scores inside 4th downs too. Only the penalty page asks for it
    const roof = c.outdoors ? '11' : '01', FG = M.fg[roof], PAT15 = FG[14], PAT = M.pat[roof];
    const memo = new Map();
    // x: {sd, sp, home, r2h, yl, h, g, pt, dt, down}
    function logit(x, h, g, yl) {
      const s = K.sigma * Math.pow((g + K.eps) / 3600, K.alpha), tau = g / 3600, sr = x.sp * tau;
      const r2 = g > 1800 ? x.r2h : 0;
      X[0] = r2; X[1] = x.home; X[2] = h; X[3] = g; X[4] = x.sd; X[5] = x.sp; X[6] = (x.sd + sr) / s; X[7] = sr / s; X[8] = yl; X[9] = x.pt; X[10] = x.dt;
      const gg = cl(g, ST[0], ST[ST.length - 1]);
      let j = 0; while (j < ST.length - 2 && ST[j + 1] <= gg) j++;
      const w = (gg - ST[j]) / (ST[j + 1] - ST[j]), lo = SN[j], hi = SN[j + 1], mx = Math.max(lo, hi);
      let sum = 0, a = 0, b = 0;
      for (let t = 0; t < mx; t++) {
        if (t === lo) a = sum; if (t === hi) b = sum;
        let n = TR[t]; while (TF[n] >= 0) n = X[TF[n]] < TC[n] ? TY[n] : TN[n];
        sum += TC[n];
      }
      if (lo === mx) a = sum; if (hi === mx) b = sum;
      const rt = y => 10 + 2 * Math.max(y - 35, 0), left = Math.min(h / rt(yl), 1);
      const tEnd = 5 + 6 * Math.min(3, x.dt) + 40 * Math.max(3 - x.dt, 0);
      const late = Math.exp(-g / 300), late1 = g > 1800 ? Math.exp(-h / 300) : 0, td = x.pt - x.dt, fp = (50 - yl) / 50;
      const Z = {
        sd: x.sd, spread_t: x.sp * tau, home_t: x.home * tau, const: left, field: fp * left, field2: fp * fp * left, field3: fp * fp * fp * left,
        r2h: r2, to_diff_late: td * late, const_late: late, to_diff_late1: td * late1, const_late1: late1,
        fg_eoh: (1 - left) * 3 * logis(4.26 - 0.111 * yl), opp_eoh: (1 - left) * cl(Math.max(h - tEnd, 0) / rt(Math.min(140 - yl, 80)), 0, 1)
      };
      let eta = 0;
      for (const n in M.beta) eta += M.beta[n] * Z[n] / s * (n === 'sd' || n === 'spread_t' || n === 'home_t' ? K.shrink : 1);
      const p = cl(pnorm(eta), 1e-6, 1 - 1e-6), fade = g >= K.fade_t ? 1 : K.fade_end + (1 - K.fade_end) * g / K.fade_t;
      return fade * Math.log(p / (1 - p)) + (1 - w) * a + w * b;
    }
    const V = [1, -2, 0, 2, -1, 0, 1, -2, 0, 2, -1];
    const rhe = v => { const r = Math.round(v); return Math.abs(v % 1) === 0.5 ? 2 * Math.round(v / 2) : r; };
    function raw(x) {
      const key = [x.sd, x.sp, x.home, x.r2h, x.yl, x.h, x.g, x.pt, x.dt, x.down].join();
      const hit = memo.get(key); if (hit !== undefined) return hit;
      const g = x.g, yl = x.yl; let l;
      if (g > 0 && g < 240) {
        const r = Math.min(16, g, 240 - g), ry = Math.min(2, yl - 1, 99 - yl); l = 0;
        const st = c.quick ? 5 : 1; // quick: 3 points in place of 11, for hold.js, which asks thousands of times
        let nk = 0; for (let k = 0; k < 11; k += st) { const t = g + (-1 + k / 5) * r; l += logit(x, t, t, yl + rhe(V[k] / 2 * ry)); nk++ }
        l /= nk;
      } else l = logit(x, x.h, g, yl);
      let p = logis(l);
      if (x.sd > 0 && g < 300) {
        const n = 5 - x.down, over = g - (3 * n + 40 * Math.max(n - 1 - x.dt - (g > 120 ? 1 : 0), 0)), w = cl((40 - over) / 30, 0, 1);
        p = Math.max(p, (1 - w) * p + w);
      }
      if (x.sd < 0 && yl > 55 && g < 20) p *= 1 - Math.min((yl - 55) / 10, 1) * (1 - g / 20);
      memo.set(key, p); return p;
    }
    const post = (x, pts, dt) => ({
      sd: -(x.sd + pts), sp: -x.sp, home: 1 - x.home, r2h: x.g > 1800 ? 1 - x.r2h : 0, yl: KO, pt: x.dt, dt: x.pt, down: x.down,
      g: Math.max(x.g - dt, 0), h: Math.max(x.h - dt, 0)
    });
    const endV = (sd, tie) => sd > 0 ? 1 : sd < 0 ? 0 : tie;
    function fgValue(x, p) {
      const made = post(x, 3, 5), first = x.g > 1800;
      if (first) { made.h = Math.max(x.h - 5, 1); made.g = 1800 + made.h; }
      const miss = { ...made, sd: -x.sd, yl: Math.min(100 - (x.yl + 8), 80) };
      const w = first ? 1 : Math.min(Math.max(x.g - 5, 0) / 15, 1), tie = w < 1 ? otStart(x.sp) : 0.5;
      return p * (w * (1 - raw(made)) + (1 - w) * endV(x.sd + 3, tie)) + (1 - p) * (w * (1 - raw(miss)) + (1 - w) * endV(x.sd, tie));
    }
    function predict(x) {
      let w = raw(x); const p = FG[x.yl - 1] || 0, f = p > 0 ? fgValue(x, p) : null;
      if (x.sd === 0 && x.g < 10) { let e = otStart(x.sp); if (f !== null) e = Math.max(e, f); w = x.g / 10 * w + (1 - x.g / 10) * e; }
      if (f !== null) w = Math.max(w, f);
      if (x.g > 300 && x.h > 6) w = Math.min(w, PAT15 * (1 - raw(post(x, 7, 6))) + (1 - PAT15) * (1 - raw(post(x, 6, 6))));
      return w;
    }
    const smemo = new Map();
    // win probability of the deciding team in state s
    function value(s) {
      let { own, yl, sd, h, g, q, pt = c.pt, down = 1 } = s;
      if (q === 2 && h === 0) { if (own !== c.recv2h) { own = !own; sd = -sd; } yl = KO; h = g = 1800; q = 3; down = 1; }
      const key = [own, yl, sd, h, g, q, pt, down].join(), hit = smemo.get(key); if (hit !== undefined) return hit;
      const sp = own ? c.spread : -c.spread;
      let w;
      if (g <= 0) w = endV(sd, otStart(sp));
      else w = predict({ sd, sp, home: own ? c.home : 1 - c.home, r2h: q <= 2 && own === c.recv2h ? 1 : 0, yl, h, g, pt: own ? pt : c.dt, dt: own ? c.dt : pt, down });
      w = own ? w : 1 - w;
      if (A && A.s && g > 0 && q >= 3 && sd && w > 1e-6 && w < 1 - 1e-6) w = logis(L(w) + ADJ.lead * A.s * (own ? 1 : -1) * Math.sign(sd) * Math.max(0, 1 - Math.max(0, Math.abs(sd) - 8) / 6));
      if (A && A.f && g > 0 && q >= 3 && w > 1e-6 && w < 1 - 1e-6) w = logis(L(w) + ADJ.field * A.f * (own ? 1 : -1) * (50 - yl) / 50 * Math.max(0, 1 - Math.max(0, Math.abs(sd) - 8) / 6));
      smemo.set(key, w); return w;
    }
    function conv(t, y, sp, late) {
      const i = Math.min(t, 30) - 1;
      return logis(M.conv[i][y - 1] + M.cera[i] + (late ? M.clate[i] : 0) + M.cspread[i] * sp + M.ctot * (c.total - M.ref));
    }
    // try after a touchdown. own: who tries; sd: their margin before the try. Result for the deciding team
    function tries(own, sd, h, g, q, fix) {
      const w = [0, 1, 2].map(p => { const v = value({ own: !own, yl: KO, sd: -sd - p, h, g, q }); return fix && q >= 3 ? late(v, sd + p, g) : v; });
      const c0 = logis(L(conv(2, 2, own ? c.spread : -c.spread, false)) + TWO), c2 = A && own ? logis(L(c0) + (A.q ? ADJ.backup20 : 0) + (A.z ? ADJ.rz * A.z : 0) + (A.r && c.outdoors ? ADJ.rain : 0)) : c0;
      return { w0: w[0], w1: w[1], w2: w[2], c1: PAT, c2, go1: PAT * w[1] + (1 - PAT) * w[0], go2: c2 * w[2] + (1 - c2) * w[0] };
    }
    const clock = (q, t) => { const h = q % 2 ? t + 900 : t; return [h, q <= 2 ? h + 1800 : h]; };

    function fourth(d) { // {q, t, ytg, yl, sd}
      const { q, t, yl, sd } = d, ytg = Math.min(d.ytg, yl), [h, g] = clock(q, t), h6 = Math.max(h - 6, 0), g6 = Math.max(g - 6, 0);
      const late = (q >= 4 && sd < 0 && g <= 600) || value({ own: true, yl, sd, h, g, q, down: 4 }) < 0.15;
      const pc0 = conv(ytg, yl, c.spread, late); let pc = pc0;
      if (A) pc = logis(L(pc0) + (A.q ? yl <= 20 ? ADJ.backup20 : ADJ.backup : 0) + (A.z && ytg >= yl ? ADJ.rz * A.z : 0) + (ytg >= 4 ? (A.y ? ADJ.pass * A.y : 0) + (A.e ? ADJ.qb * A.e : 0) + (A.v && c.outdoors ? ADJ.windc : 0) : 0) + (ytg >= 2 && A.r && c.outdoors ? ADJ.rain : 0));
      const ti = Math.min(ytg, 30) - 1, r = yl - ytg;
      let succ = 0;
      const tdv = () => { const w = tries(true, sd + 6, h6, g6, q, c.fix); return Math.max(w.go1, w.go2); };
      if (r <= 0) succ = tdv();
      else {
        const ptd = logis(M.td[ti][r - 1] + M.tdc[0] * c.spread + M.tdc[1] * (c.total - M.ref)), hz = M.hz[ti][Math.min(r, 40) - 1];
        const ex = []; let live = 1, tot = 0;
        for (let i = 0; i < r; i++) { const z = hz[Math.min(i, hz.length - 1)]; ex.push(z * live); tot += z * live; live *= 1 - z; }
        const gap = q % 2 ? C.q13 : q === 2 ? interp(Q2[0], Q2[1], h) : sd > 0 ? interp(QA[0], QA[1], h) : interp(QB[0], QB[1], h);
        const out = h <= 45 && (q === 2 || (q === 4 && sd <= 0)) ? interp(OUT[0], OUT[1], h) : 0;
        const stop = q % 2 === 0 && h <= 120 && c.pt > 0, at = (y, e, pt) => value({ own: true, yl: y, sd, h: Math.max(h - e, 0), g: Math.max(g - e, 0), q, pt });
        for (let i = 0; i < r; i++) {
          const gain = ytg + i, y = yl - gain; let w = at(y, gap, c.pt);
          if (out > 0) w = (1 - out) * w + out * at(y, h, c.pt);
          if (stop) w = Math.max(w, at(y, C.pt[0] + C.pt[1] * gain, c.pt - 1));
          succ += (1 - ptd) * ex[i] / tot * w;
        }
        succ += ptd * tdv();
      }
      const F = M.fail[Math.min(ytg, 20) - 1]; let fail = 0;
      F.k.forEach((k, i) => { const gain = Math.max(Math.min(k, ytg - 1), yl - 99); fail += F.p[i] * value({ own: false, yl: 100 - (yl - gain), sd: -sd, h: h6, g: g6, q }); });
      const dq = M.deftd[ti][yl - 1], dt = tries(false, 6 - sd, h6, g6, q, c.fix);
      fail = (1 - dq) * fail + dq * Math.min(dt.go1, dt.go2);
      const go = pc * succ + (1 - pc) * fail;
      const fp0 = FG[yl - 1] || 0, D = yl + 18; let fp = fp0;
      if (A && A.b) fp = longer(FG, yl);
      if (A && fp0 > .02 && fp0 < .9995 && D <= 62) fp = logis(L(fp) + (A.k || 0) + (A.w > 8 && c.outdoors ? ADJ.wind * (A.w - 8) * cl((D - 35) / 10, 0, 1) : 0));
      if (A && A.l && D > 60 && fp > 0 && fp < 1) fp = logis(L(fp) + ADJ.far * (D - 60) + (A.l > 1 ? ADJ.farwx : 0));
      const m0 = value({ own: false, yl: KO, sd: -sd - 3, h: h6, g: g6, q }), make = c.fix && q >= 3 ? lateW(m0, sd + 3, g6) : m0, miss = value({ own: false, yl: cl(100 - yl - 8, 1, 80), sd: -sd, h: h6, g: g6, q });
      const fg = fp * make + (1 - fp) * miss;
      let punt = null; const P = M.punt[yl];
      if (P) {
        punt = 0;
        P.a.forEach((a, i) => {
          const s = a === 100 ? { own: true, yl: KO, sd: sd - 7 } : P.m[i] ? { own: true, yl: a, sd } : { own: false, yl: 100 - a, sd: -sd };
          punt += P.p[i] * value({ ...s, h: h6, g: g6, q });
        });
      }
      if (punt !== null && A && (A.p || A.t < 40)) { // win chance per yard of field position, near where an average punt lands
        const x = punted(d, [50, 0]), at = y => punted(d, [y, 0]).w, y = Math.round(cl(x.spot, 3, 97)), slope = (at(y - 2) - at(y + 2)) / 4;
        punt += slope * (A.p || 0) - (A.t < 40 ? slope * ADJ.cold * (40 - A.t) / 10 : 0);
      }
      const kick = punt === null ? fg : Math.max(fg, punt);
      return { go, fg, punt, pc, pc0, succ, fail, fp, fp0, make, miss, edge: go - kick, best: go > kick ? 'go' : punt !== null && punt > fg ? 'punt' : 'fg' };
    }
    // grade a punt by where it ended up. px: [yards from the other team's goal line, 1 if the punting team kept the ball]
    function punted(d, px) {
      const P = M.punt[d.yl]; if (!P || !px) return null;
      const [h, g] = clock(d.q, d.t), h6 = Math.max(h - 6, 0), g6 = Math.max(g - 6, 0), at = (a, m) => value({ ...(a === 100 ? { own: true, yl: KO, sd: d.sd - 7 } : a <= 0 && m ? { own: false, yl: KO, sd: -d.sd - 7 } : m ? { own: true, yl: a, sd: d.sd } : { own: false, yl: Math.min(99, 100 - a), sd: -d.sd }), h: h6, g: g6, q: d.q });
      const w = at(px[0], px[1]); let avg = 0, spot = 0, n = 0, below = 0, same = 0;
      P.a.forEach((a, i) => { const v = at(a, P.m[i]), p = P.p[i]; avg += p * v; if (!P.m[i] && a < 100) { spot += p * a; n += p; } if (Math.abs(v - w) < 1e-9) same += p; else if (v < w) below += p; });
      return { w, avg, diff: w - avg, pct: below + same / 2, spot: spot / n };
    }
    // tie it or take the lead (sd -1): the tests did not settle that one, so it stays out there. plain: leave the late-game correction out, to compare with values that do not have it
    function two(d, plain) { const [h, g] = clock(d.q, d.t), r = tries(true, d.sd, h, g, d.q, !plain && d.sd !== -1); r.edge = r.go2 - r.go1; r.best = r.edge > 0 ? 'two' : 'kick'; return r; }
    // what our number adds to the chance to convert on 3rd down, on the log scale. The sizes were tested on 3rd and 4th downs together
    const adj = (ytg, yl) => !A ? 0 : (A.q ? yl <= 20 ? ADJ.backup20 : ADJ.backup : 0) + (A.z && ytg >= yl ? ADJ.rz * A.z : 0) + (ytg >= 4 ? (A.y ? ADJ.pass * A.y : 0) + (A.e ? ADJ.qb * A.e : 0) : 0) + (ytg >= 2 && A.r && c.outdoors ? ADJ.rain : 0);
    // how much better or worse than average this team is on a try from the 2. Rain is left out, because it has not mattered from the 1
    const edge2 = () => L(conv(2, 2, c.spread, false)) + TWO - L(AVG2) + (A ? (A.q ? ADJ.backup20 : 0) + (A.z ? ADJ.rz * A.z : 0) : 0);
    return { fourth, two, value, punted, late, adj, edge2 };
  }
  root.ENGINE = { game, ADJ, longer };
})(typeof window === 'undefined' ? globalThis : window);
