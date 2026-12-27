// Head coach careers: careers_past.json holds every season from 1999 to last year, and this season is added from the graded calls. Writes teams/careers.json
const fs = require('fs'), J = f => JSON.parse(fs.readFileSync(f));
module.exports = () => {
  const P = J('careers_past.json'), I = J('season.json'), S = I.season, C = J('coaches.json').coaches, A = I.weeks.flatMap(w => J(`weeks/${w}.json`)), go = x => x.ch === 'go' || x.ch === 'two';
  const who = x => C.find(c => c.tm === x.tm && x.w >= c.wk[0] && x.w <= c.wk[1])?.c, band = e => e >= .05 ? 2 : e >= .02 ? 1 : 0, doubt = x => x.wp >= .05 && x.wp <= .95;
  // the standard model, the same one the older seasons use
  const F = A.filter(x => x.k === '4').map(x => ({ ...x, e: x.e0 ?? x.e, co: who(x) })), T = A.filter(x => x.k === '2' && x.e >= .01 && doubt(x)).map(x => ({ ...x, co: who(x) })), D = F.filter(doubt), G = D.filter(x => x.e >= .02), lg = [0, 1, 2].map(b => { const a = G.filter(x => band(x.e) === b); return a.length ? a.filter(go).length / a.length : 0 });
  const n = (a, f) => [a.filter(f).length, a.length], co = {}, now = {};
  if (!P.league[S]) for (const c of C) {
    const m = x => x.co === c.c && x.tm === c.tm, g = G.filter(m), gm = new Map(); for (const x of A) if (x.fin && who(x) === c.c && x.tm === c.tm) gm.set(x.w, Math.sign(x.fin[0] - x.fin[1]));
    const r = (f, v) => [...gm].filter(([w, s]) => f(w) && s === v).length, reg = w => w <= 18, po = w => w > 18, att = F.filter(x => m(x) && go(x));
    now[c.c] = [S, [c.tm], [r(reg, 1), r(reg, -1), r(reg, 0)], [r(po, 1), r(po, -1)], n(g, go), +g.reduce((a, x) => a + lg[band(x.e)], 0).toFixed(2), n(D.filter(x => m(x) && x.e >= .01 && x.e < .02), go), n(D.filter(x => m(x) && x.e <= -.02), go), [att.filter(x => x.ok).length, att.length]];
    const t = n(T.filter(m), go), o = P.two[c.c] || [0, 0]; if (t[1]) P.two[c.c] = [o[0] + t[0], o[1] + t[1]];
  }
  for (const [c, v] of Object.entries(P.coaches)) co[c] = v; for (const [c, v] of Object.entries(now)) co[c] = [...(co[c] || []), v];
  const L = { ...P.league }; if (G.length && !L[S]) L[S] = n(G, go);
  const out = { season: S, week: I.weeks.at(-1), now: C.map(c => c.c), league: L, two: P.two, coaches: co };
  fs.writeFileSync('teams/careers.json', JSON.stringify(out)); return out;
};
if (require.main === module) { const o = module.exports(); console.log('careers', Object.keys(o.coaches).length, o.league[o.season], JSON.stringify(o.coaches['Andy Reid'].at(-1))) }
