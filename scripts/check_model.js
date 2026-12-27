// Every morning, after grading: does the model still make football sense? Any failure stops the update.
globalThis.window = globalThis; require('../model.js'); require(process.env.ENGINE || '../engine.js'); const fs = require('fs'), J = f => JSON.parse(fs.readFileSync(f));
const bad = [], n = { t: 0 }, ok = (c, m) => { n.t++; if (!c) bad.push(m) }, P = x => (x * 100).toFixed(1) + '%';
const G = o => ENGINE.game({ spread: 0, total: 45, home: .5, outdoors: true, recv2h: false, pt: 3, dt: 3, ...o });
const S = [-14, -7, -3, 0, 3, 7, 14], T = [1500, 900, 600, 300, 120, 60], tied = (g, t) => g.value({ own: true, yl: 70, sd: 0, h: t, g: t, q: t > 900 ? 3 : 4 });
// 1. favorites come out ahead of underdogs, in win chance, 4th down conversions and 2-point tries
for (const [i, s] of S.entries()) { if (!i) continue; const a = G({ spread: S[i - 1] }), b = G({ spread: s }), w = `favored by ${s} against ${S[i - 1]}`;
  for (const t of T) ok(tied(b, t) >= tied(a, t) - .001, `win chance falls when ${w}, ${t}s left`);
  const d = { q: 2, t: 600, sd: 0, ytg: 3, yl: 45 }; ok(b.fourth(d).pc > a.fourth(d).pc, `4th & 3 conversion does not rise when ${w}`); ok(b.two({ q: 4, t: 300, sd: 5 }).c2 > a.two({ q: 4, t: 300, sd: 5 }).c2, `2-point success does not rise when ${w}`) }
ok(tied(G({ spread: 7 }), 1500) > .6 && tied(G({ spread: -7 }), 1500) < .45, 'a 7-point favorite is not clearly ahead of a 7-point underdog');
// 2. more points, more timeouts and a better spot never hurt
for (const t of T) for (const yl of [5, 25, 50, 75, 95]) { const v = (sd, y = yl, g = G({})) => g.value({ own: true, yl: y, sd, h: t, g: t, q: t > 900 ? 3 : 4 });
  for (let s = -17; s < 17; s++) ok(v(s + 1) >= v(s) - .003, `a bigger lead hurts: ${s} to ${s + 1}, ${t}s left, ${yl} yards out`);
  for (const s of [-7, -3, 0, 3, 7]) { ok(v(s, yl) >= v(s, Math.min(99, yl + 4)) - .01, `a better spot hurts: lead ${s}, ${t}s left, ${yl} yards out`); ok(v(s, yl, G({ pt: 3 })) >= v(s, yl, G({ pt: 1 })) - .006, `extra timeouts hurt: lead ${s}, ${t}s left, ${yl} yards out`) } }
{ const g = G({ a: { b: 1 } }), h = G({}); let last = 1; for (let yl = 20; yl <= 50; yl++) { const x = g.fourth({ q: 2, t: 600, sd: 0, ytg: 8, yl }).fp, y = h.fourth({ q: 2, t: 600, sd: 0, ytg: 8, yl }).fp; ok(x <= last + 1e-9, `a longer field goal is easier: ${yl + 18} yards`); ok(x >= y - 1e-9 && x - y < .06, `the long-kick boost is off at ${yl + 18} yards`); last = x } }
// 3. tries: what every coach's chart agrees on late in games, and an average try near the real 48%
const two = (sd, t) => G({}).two({ q: 4, t, sd }).edge; ok(Math.abs(G({}).two({ q: 4, t: 300, sd: 5 }).c2 - .479) < .02, 'an average 2-point try is not near 48%');
for (const t of [360, 240, 150]) { ok(two(5, t) > 0, `up 5 with ${t}s left should go for 2`); ok(two(-2, t) > 0, `down 2 with ${t}s left should go for 2`); ok(two(1, t) > 0, `up 1 with ${t}s left should go for 2`); ok(two(2, t) < 0, `up 2 with ${t}s left should kick`); ok(two(-3, t) < 0, `down 3 with ${t}s left should kick`) }
// 4. the season as graded: favorites really win, so the betting lines are the right way round, and what we expected is near what happened
const R = J('season.json').weeks.flatMap(w => J(`weeks/${w}.json`)), four = R.filter(r => r.k === '4');
const L = fs.existsSync('data/lines.json') ? J('data/lines.json') : {}; let fw = 0, fn = 0, wrong = 0; for (const [s, m] of Object.values(L)) if (Math.abs(s) >= 3 && m) { fn++; if (s * m > 0) fw++ }
if (fn >= 30) ok(fw / fn > .52, `favorites of 3 or more won only ${fw} of ${fn}. The betting lines may be backwards`);
for (const r of R) { const l = L[r.id.split('_').slice(0, 4).join('_')]; if (l && r.spread !== (r.home ? l[0] : -l[0])) wrong++ } ok(!wrong, `${wrong} graded plays have the betting line backwards or wrong`);
const A = J('accuracy.json').now; for (const [k, x] of [['4th down tries', A.go], ['field goals', A.kick]]) if (x[0] >= 100) ok(Math.abs(x[2] - x[1]) / x[0] < .06, `${k}: expected ${P(x[1] / x[0])}, happened ${P(x[2] / x[0])}`);
ok(four.length > 0 && R.every(r => Number.isFinite(r.e) && Math.abs(r.e) < 1 && r.cost >= 0), 'a graded play has a broken number');
if (bad.length) { console.log(`::error::Update held. The model failed ${bad.length} of ${n.t} checks: ` + bad.slice(0, 10).join('; ')); process.exit(1) }
console.log(`model makes sense: ${n.t} checks passed. Favorites of 3 or more won ${fw} of ${fn}`);
