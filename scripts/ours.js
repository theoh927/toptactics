// Saves the model's number and ours for every 4th down, once. Existing entries are never rewritten, so the record cannot be improved after the fact.
// ours.json: { since: first day saved, n: { id: [version, model edge, our edge, model convert, our convert, model field goal, our field goal, 1 if filled in later] } }
globalThis.window = globalThis; const fs = require('fs'), J = f => JSON.parse(fs.readFileSync(f)); require('../model.js'); require('../engine.js'); const O = require('../ours.js');
const { season, weeks } = J('season.json'), KK = J('kickers.json'), TC = J('teams.json'), X = J('context.json'), DF = J('defense.json'), NW = t => ({ LA: 'LAR' })[t] || t, H = fs.existsSync('hourly.json') ? J('hourly.json') : {}, F = 'ours.json';
const old = fs.existsSync(F) ? J(F) : null, out = old || { since: new Date().toISOString().slice(0, 10), n: {} }, r4 = x => x == null ? null : +x.toFixed(4); let add = 0, flips = 0, big = [];
for (const w of weeks) for (const c of J(`weeks/${w}.json`)) {
  if (c.k !== '4' || out.n[c.id]) continue;
  const G = ENGINE.game({ spread: c.spread, total: c.total, home: c.home, outdoors: c.out, recv2h: c.recv, pt: c.pt, dt: c.dt }), s = { ...c, ytg: Math.min(c.ytg, c.yl) }, r = G.fourth(s), g = c.id.split('_').slice(0, 4).join('_'), k = O.before(KK.g[c.tm], w), wx = c.out ? O.hour(H, g, c.h) : null;
  const o = O.adjust(r, G, s, { kick: k && O.kicker(KK, k, season * 100 + w, season + w / 22), punt: (p => p && [p[0], p[1]])(TC.punter[w]?.[c.tm]), temp: c.out ? wx?.[0] ?? X.wx[g]?.[1] : null, backup: TC.qb[c.id], rz: DF.r[w]?.[NW(c.op)] });
  out.n[c.id] = [O.VERSION, r4(r.edge), r4(o.edge), r4(r.pc), r4(o.pc), r4(r.fp), r4(o.fp), old ? 0 : 1]; add++; if ((r.edge > 0) !== (o.edge > 0)) flips++; big.push([Math.abs(o.edge - r.edge), c.id, r4(r.edge), r4(o.edge), o.steps.map(x => x.k + (x.d * 100).toFixed(2)).join(' ')]);
}
fs.writeFileSync(F, JSON.stringify(out)); big.sort((a, b) => b[0] - a[0]); console.log('our numbers: added', add, 'of', Object.keys(out.n).length, 'answers changed', flips, 'average move', (big.reduce((a, b) => a + b[0], 0) / (big.length || 1) * 100).toFixed(2)); big.slice(0, 6).forEach(b => console.log(b.join(' ')));
