// Grades every try and writes tries_all.json for the 2-point page. Past seasons are fixed in scripts/twopt_history.json:  node scripts/twopt.js past  (after scripts/twopt.py with the old files)
// This season uses the grades in weeks/. Past seasons use the standard model, as the other history pages do
const fs = require('fs'), J = f => JSON.parse(fs.readFileSync(f)), H = 'scripts/twopt_history.json', r3 = x => +x.toFixed(3);
globalThis.window = globalThis; require('../model.js'); require('../engine.js');
const grade = r => { const x = ENGINE.game({ spread: r.spread, total: r.total, home: r.home, outdoors: r.out, recv2h: r.recv, pt: r.pt, dt: r.dt, a: r.a }).two({ q: r.q, t: Math.max(1, r.t), sd: r.sd }); return { e: x.edge, w0: x.w0, w1: x.w1, w2: x.w2, wp: Math.max(x.go1, x.go2) } };
// one row: season, week, offense, defense, at home, coach, quarter, clock, score before the try, kind (0 pass, 1 quarterback run, 2 other run, null for a kick), made it, yard line, edge, win chance with 2, 1 and 0, final score, formation
const row = (r, g) => [r.y, r.w, r.tm, r.op, r.home, r.c, r.q, r.t, r.sd, r.two ? r.kind : null, r.ok, r.yl, r3(g.e), r3(g.w2), r3(g.w1), r3(g.w0), ...(r.fin || [null, null]), r.loc || ''];
function pack(R) {
  const out = { a: [], p: [], c: {}, k: [0, 0], n: 0 };
  for (const r of R) { if (r.bad) continue; const g = r.g; out.n++; if (!r.two) { out.k[0] += r.ok; out.k[1]++ } else out.a.push(row(r, g)); if (!r.two && g.e >= .02) out.p.push(row(r, g));
    const c = (out.c[r.c] ??= {})[r.y] ??= [0, 0, 0, 0, 0, r.tm]; c[0]++; c[5] = r.tm; if (g.wp > .05 && g.wp < .95 && g.e >= .01) { c[1]++; c[2] += r.two } if (r.two) { c[3]++; c[4] += r.ok } }
  return out;
}
if (process.argv[2] === 'past') { const R = J('data/twopt_past.json'); for (const r of R) r.g = grade(r); fs.writeFileSync(H, JSON.stringify(pack(R))); console.log('past tries', R.length); process.exit() }
const S = J('season.json'), W = new Map(S.weeks.flatMap(w => J(`weeks/${w}.json`)).filter(r => r.k === '2').map(r => [r.id, r])), R = J('data/twopt.json').filter(r => W.has(r.id)), P = J(H);
for (const r of R) { const w = W.get(r.id); r.a = w.a; r.g = grade(r); r.g.e = w.e } const N = pack(R);
if (R.length < W.size) console.log('tries without a match', W.size - R.length);
for (const [c, y] of Object.entries(N.c)) Object.assign(P.c[c] ??= {}, y);
fs.writeFileSync('tries_all.json', JSON.stringify({ season: S.season, week: S.weeks.at(-1), a: [...P.a, ...N.a], p: [...P.p, ...N.p], c: P.c, k: [P.k[0] + N.k[0], P.k[1] + N.k[1]], n: P.n + N.n }));
console.log('2-point tries', P.a.length + N.a.length, 'this season', N.a.length, 'passed up by 2 or more', P.p.length + N.p.length, fs.statSync('tries_all.json').size);
