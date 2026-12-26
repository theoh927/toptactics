// Looks for spots where nearly every coach does one thing and we say something else. We can be right, but it is how a real mistake would look,
// so each new one gets a person's eyes. Looked at and fine: add its name to scripts/review_ok.json. Prints nothing when there is nothing new.
const fs = require('fs'), J = f => JSON.parse(fs.readFileSync(f)), D = process.argv[2] || 'weeks';
const R = J('season.json').weeks.flatMap(w => J(`${D}/${w}.json`)), G = {}, part = r => r.q <= 2 ? 'first half' : r.q === 3 ? '3rd quarter' : r.t > 600 ? '4th quarter before 10:00' : r.t > 300 ? '4th quarter, 10:00 to 5:00' : '4th quarter, last 5:00';
const score = s => s ? `${s > 0 ? 'up' : 'down'} ${Math.abs(s)}` : 'tied', zone = y => y <= 10 ? 'inside the 10' : y <= 40 ? 'from the 11 to 40' : y <= 60 ? 'near midfield' : 'in their own end';
for (const r of R) { const go = r.ch === 'go' || r.ch === 'two', add = k => { const g = G[k] ??= [0, 0, 0, r.k]; g[0]++; g[1] += go; g[2] += r.e };
  if (r.k === '2') { add(`Try, ${score(r.sd)}, ${part(r)}`); if (r.q === 4) add(`Try, ${score(r.sd)}, all 4th quarter`) } else add(`4th & ${r.ytg <= 3 ? r.ytg : r.ytg <= 6 ? '4 to 6' : '7+'} ${zone(r.yl)}, ${part(r)}, ${Math.abs(r.sd) <= 8 ? 'one score' : r.sd > 0 ? 'ahead by 9+' : 'behind by 9+'}`) }
const ok = J('scripts/review_ok.json'), out = [];
for (const [k, [n, go, e, kind]] of Object.entries(G)) { const p = go / n, m = e / n * 100; if (n < 5 || ok.includes(k)) continue;
  if (p >= .85 && m < (kind === '2' ? .5 : -1)) out.push(`${k}: ${go} of ${n} went for it, we say ${m < 0 ? 'kick by ' + -m.toFixed(1) : 'go by only ' + m.toFixed(1)}`);
  if (kind === '2' && p <= .1 && m > 1.5) out.push(`${k}: ${n - go} of ${n} kicked, we say go for 2 by ${m.toFixed(1)}`) }
if (out.length) console.log(out.join('\n'));
