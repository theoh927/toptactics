/* Plain-language reasons for a recommendation, built only from the model's own numbers. */
(function (root) {
  const p1 = x => (Math.abs(x) * 100).toFixed(1), p0 = x => Math.round(x * 100) + '%', pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  function why(s, r, tm = 'the offense', op = 'the defense') {
    const out = [], Tm = tm[0].toUpperCase() + tm.slice(1), late = s.q === 4 && s.t <= 300;
    if (s.k === '2') {
      const gain = r.w2 - r.w1, loss = r.w1 - r.w0;
      out.push(`Getting 2 instead of 1 adds ${p1(gain)} points of win probability. Getting 0 instead of 1 costs ${p1(loss)}.`);
      out.push(Math.abs(r.edge) < .005 ? 'Those nearly cancel out, so this one hardly matters.' : r.edge > 0 ? `The second point is worth ${gain > loss ? 'more than the first here, so the gamble pays' : 'enough here to justify the gamble'}.` : 'The first point matters more here, so take it.');
      const a = s.sd + 1, b = s.sd + 2, say = n => n === 0 ? 'ties it' : n > 0 ? `leads by ${n}` : `trails by ${-n}`;
      out.push(`With 1 point ${tm} ${say(a)}. With 2, ${tm} ${say(b)}.`);
      return out;
    }
    const kick = Math.max(r.fg, r.punt ?? 0), fgBest = r.fg >= (r.punt ?? 0), k = fgBest ? 'a field goal try' : 'a punt', up = r.succ - kick, down = kick - r.fail;
    if (r.succ > .985 && s.sd > 0 && late) out.push(`A first down all but ends it: ${tm} could run out the clock, because ${op} has ${s.dt ? 'only ' + pl(s.dt, 'timeout') : 'no timeouts'} left.`);
    else if (s.sd < 0 && s.q === 4 && !fgBest && s.t <= 420) out.push(`${Tm} is running out of possessions. After a punt it may not get the ball back with enough time.`);
    else if (!fgBest && s.yl >= 34 && s.yl <= 50) out.push(`This is the in-between zone: ${r.fp > .02 ? s.yl + 18 > 62 ? `a ${s.yl + 18}-yard field goal is a long shot (about ${p0(r.fp)}, and very few have ever been made)` : `a ${s.yl + 18}-yard field goal is only ${p0(r.fp)}` : 'it is too far to kick'}${s.yl < 44 ? ', and a punt gains little field position' : ', so the real choice is going for it or punting'}.`);
    else if (fgBest && r.edge < 0) out.push(`The ${s.yl + 18}-yard field goal is a ${p0(r.fp)} kick${s.sd < 0 && s.sd >= -3 ? (s.sd === -3 ? ' and ties the game' : ' and takes the lead') : s.sd > 0 && s.sd + 3 > 8 && s.sd <= 8 ? ' and makes it a two-score game' : ''}.`);
    else if (r.edge < 0 && s.yl > 60) out.push(`A miss would hand ${op} the ball ${100 - s.yl} yards from the end zone.`);
    if (down <= 0) out.push(`Even a failed try leaves ${tm} no worse off than ${k}, so there is nothing to lose.`);
    else if (up <= 0) out.push(`Even a first down would not beat ${k} here.`);
    else { const be = down / (up + down); out.push(`Converting beats ${k} by ${p1(up)} points. Failing costs ${p1(down)}. That makes the break-even ${p0(be)}, and ${tm} converts about ${p0(r.pc)} of the time.`); }
    if (r.fp > .02 && r.punt != null && Math.abs(r.fg - r.punt) < .01) out.push('Punting and kicking a field goal are about equal here.');
    return out;
  }
  // what a player's own picks have in common
  const G = [
    ['Short: 4th & 1 or 2', c => c.k === '4' && c.ytg <= 2], ['Medium: 4th & 3 to 5', c => c.k === '4' && c.ytg > 2 && c.ytg <= 5], ['Long: 4th & 6 or more', c => c.k === '4' && c.ytg > 5],
    ['In your own half', c => c.k === '4' && c.yl > 50], ['Midfield to the 21', c => c.k === '4' && c.yl <= 50 && c.yl > 20], ['Red zone', c => c.k === '4' && c.yl <= 20],
    ['Leading', c => c.sd > 0], ['Tied', c => c.sd === 0], ['Trailing', c => c.sd < 0], ['Last 5 minutes', c => c.q === 4 && c.t <= 300], ['2-point tries', c => c.k === '2']
  ];
  const go = p => p === 'go' || p === 'two';
  function spots(rec) {
    return G.map(([name, f]) => { const a = rec.filter(f), n = a.length; return { name, n, cost: n ? a.reduce((s, c) => s + c.cost, 0) / n : 0, timid: a.filter(c => c.cost >= .01 && c.e > 0 && !go(c.p)).length, bold: a.filter(c => c.cost >= .01 && c.e <= 0 && go(c.p)).length }; }).filter(x => x.n);
  }
  root.EXPLAIN = { why, spots };
})(typeof window === 'undefined' ? globalThis : window);
