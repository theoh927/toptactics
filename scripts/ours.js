// Saves the standard model's answer and ours for every 4th down, once. Existing entries are never rewritten, so the record cannot be improved after the fact.
// ours.json: { since: first day saved, n: { id: [version, model edge, our edge, model convert, our convert, model field goal, our field goal, 1 if filled in later] } }
globalThis.window = globalThis; const fs = require('fs'), J = f => JSON.parse(fs.readFileSync(f)); require('../model.js'); require('../engine.js'); const O = require('../ours.js');
const { weeks } = J('season.json'), F = 'ours.json', old = fs.existsSync(F) ? J(F) : null, out = old || { since: new Date().toISOString().slice(0, 10), n: {} }, r4 = x => x == null ? null : +x.toFixed(4); let add = 0, n = 0, flip = 0, clear = 0, move = 0;
for (const w of weeks) for (const c of J(`weeks/${w}.json`)) {
  if (c.k !== '4') continue; n++; flip += (c.e > 0) !== (c.e0 > 0); clear += (Math.abs(c.e) >= .02) !== (Math.abs(c.e0) >= .02); move += Math.abs(c.e - c.e0);
  if (out.n[c.id]) continue; const r = ENGINE.game({ a: c.a, spread: c.spread, total: c.total, home: c.home, outdoors: c.out, recv2h: c.recv, pt: c.pt, dt: c.dt }).fourth(c);
  out.n[c.id] = [O.VERSION, c.e0, c.e, r4(r.pc0), r4(r.pc), r4(r.fp0), r4(r.fp), old ? 0 : 1]; add++;
}
fs.writeFileSync(F, JSON.stringify(out)); console.log('our numbers: added', add, 'of', n, '| go or kick differs from the standard model', flip, '| clear or toss-up differs', clear, '| average move', (move / n * 100).toFixed(2));
