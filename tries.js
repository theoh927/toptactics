// Every try for 2 since 2015: the ones that decided games, the ones teams passed up, run or pass, and every coach. Shown inside the 2-point page (tools.js).
// Data: tries_all.json (scripts/twopt.py, then scripts/twopt.js, every morning)
window.TRIES = (() => {
  let T, $, D = null;
  const P1 = x => x < .0005 ? 'Under 0.1%' : (x * 100).toFixed(1) + '%', P0 = x => Math.round(x * 100) + '%', pts = x => Math.abs(x * 100).toFixed(1), say = s => T.cap(T.sc(s));
  const get = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json() });
  const bar = (n, x, k, t = P1(x)) => `<div class="opt"><span>${n}</span><span><i class="${k}" style="width:${Math.max(1, x * 100)}%"></i></span><b>${t}</b></div>`;
  // columns of twopt.json, in order
  const [Y, W, TM, OP, HM, CO, Q, CL, SD, KD, OK, YL, E, W2, W1, W0, F0, F1, LO] = Array.from({ length: 19 }, (_, i) => i);
  const wk = r => { const p = r[W] - (r[Y] >= 2021 ? 18 : 17); return `${r[Y]} ${p > 0 ? ['', 'wild card round', 'divisional round', 'conference championship', 'Super Bowl'][p] : 'week ' + r[W]}` }, cnt = a => [a.reduce((s, r) => s + r[OK], 0), a.length], of = a => `${a[0]} of ${a[1]}`, rate = a => a[1] ? P0(a[0] / a[1]) : '–', fin = r => r[F0] == null ? '' : `${r[F0] > r[F1] ? 'Won' : r[F0] < r[F1] ? 'Lost' : 'Tied'} ${r[F0]}-${r[F1]}`;
  const KN = ['pass', 'quarterback run', 'run'], sit = r => `${say(r[SD])}, ${T.mmss(r[CL])} left in Q${r[Q]}`, NOW = r => r[Y] === D.season;
  const link = r => NOW(r) ? ` <a href="/two-point?call=${r[W]}-${r[TM]}-${r[Q]}-${r[CL]}-2">See the call</a>` : '';

  /* ---------- the ones that decided games ---------- */
  function big(n = 12) {
    const A = D.a.filter(r => r[W2] - r[W0] >= .4).sort((a, b) => (b[W2] - b[W0]) - (a[W2] - a[W0])), m = cnt(A), won = A.filter(r => r[F0] > r[F1]).length;
    $('tb2-h').innerHTML = `Since 2015, ${A.length} tries have been worth 40% or more of a game: that is the gap between making it and missing it. Teams made <b>${of(m)}</b>.`;
    $('tb2-l').innerHTML = A.slice(0, n).map(r => `<li><div><b>${T.esc(r[TM])} ${r[HM] ? 'against' : 'at'} ${T.esc(r[OP])}, ${wk(r)}</b><span class="mut sm">${T.esc(r[CO])}. ${sit(r)}</span></div><p><b class="${r[OK] ? 'good' : 'bad'}">${r[OK] ? 'Made it' : 'Stopped'}</b> on a ${KN[r[KD]]}. ${fin(r)}</p><p class="mut sm">Making it was worth ${P0(r[W2])} to win, missing it ${r[W0] < .02 ? 'almost nothing' : P0(r[W0])}. ${Math.abs(r[E]) < .02 ? 'Going or kicking was close.' : r[E] > 0 ? `Our model suggests going, by ${pts(r[E])}%.` : `Our model suggests kicking, by ${pts(r[E])}%.`}${link(r)}</p></li>`).join('');
    $('tb2-m').hidden = n >= A.length; $('tb2-m').onclick = () => big(n + 20);
  }
  /* ---------- the ones they passed up ---------- */
  function missed(n = 10) {
    const A = [...D.p].sort((a, b) => b[E] - a[E]), d4 = A.filter(r => r[SD] === -4).length;
    $('tm2-h').innerHTML = `Our model suggests going for 2 by 2% or more, and they kicked. It has happened <b>${A.length} times</b> since 2015, and <b>${d4} of them were down 4</b>. A kick makes it 3, so a field goal ties. Two points makes it 2, so the same field goal wins.`;
    $('tm2-l').innerHTML = A.slice(0, n).map(r => `<li><div><b>${T.esc(r[TM])} ${r[HM] ? 'against' : 'at'} ${T.esc(r[OP])}, ${wk(r)}</b><b>−${pts(r[E])}%</b></div><p>${T.esc(r[CO])}. ${sit(r)}. ${fin(r)}</p><p class="mut sm">With 2 points: ${P0(r[W2])} to win. With 1: ${P0(r[W1])}. With none: ${r[W0] < .02 ? 'almost nothing' : P0(r[W0])}.${link(r)}</p></li>`).join('');
    $('tm2-m').hidden = n >= A.length; $('tm2-m').onclick = () => missed(n + 20);
  }
  /* ---------- run or pass ---------- */
  function plays() {
    const A = D.a.filter(r => r[YL] === 2), k = f => cnt(A.filter(f)), run = k(r => r[KD] > 0), pass = k(r => r[KD] === 0), Ys = [...new Set(A.map(r => r[Y]))].sort(), yr = Ys.map(y => [y, k(r => r[Y] === y && r[KD] > 0), k(r => r[Y] === y && r[KD] === 0)]), up = yr.filter(x => x[1][0] / x[1][1] > x[2][0] / x[2][1]).length, need = D.k[0] / D.k[1] / 2, B = (n, a, c) => bar(n, a[0] / a[1], c, `${P0(a[0] / a[1])} <span class="mut sm">${of(a)}</span>`);
    const one = cnt(D.a.filter(r => r[YL] === 1)), all = k(() => 1), loc = l => [k(r => r[LO] === l && r[KD] > 0), k(r => r[LO] === l && r[KD] === 0)], S = loc('S'), U = loc('U');
    $('tk2-h').innerHTML = `<b>Runs have worked ${P0(run[0] / run[1])} of the time and passes ${P0(pass[0] / pass[1])}</b>, from the 2 since 2015. Teams still throw it ${P0(pass[1] / all[1])} of the time.`;
    $('tk2-b').innerHTML = B('Quarterback run', k(r => r[KD] === 1), 'go') + B('Other run', k(r => r[KD] === 2), 'go') + B('Pass', pass, 'fg') + B('All tries', all, 'punt');
    $('tk2-w').innerHTML = `Runs came out ahead in <b>${up} of ${yr.length} seasons</b>, so this is not one lucky year. But it does not mean always run it. Teams pick a run when the defense gives them the look for it, and if everybody ran, defenses would be waiting. Passes include sacks and scrambles.`;
    $('tk2-n').innerHTML = `A kick has gone in ${P1(D.k[0] / D.k[1])} of the time, so a 2-point try has to work about <b>${P0(need)}</b> to score as many points. The league is at ${P0(all[0] / all[1])}. On points alone it is close to even, which is why the score and the clock decide it.`;
    $('tk2-y').innerHTML = `<thead><tr><th scope="col">Season</th><th scope="col">Runs</th><th scope="col">Passes</th></tr></thead><tbody>${yr.reverse().map(([y, a, b]) => `<tr><th scope="row">${y}</th><td>${rate(a)}<span class="mut sm"> ${of(a)}</span></td><td>${rate(b)}<span class="mut sm"> ${of(b)}</span></td></tr>`).join('')}</tbody>`;
    $('tk2-f').innerHTML = `<li><b>Shotgun or under center.</b> Since 2022, runs from the shotgun worked ${rate(S[0])} (${of(S[0])}) and passes ${rate(S[1])} (${of(S[1])}). Under center, runs worked ${rate(U[0])} (${of(U[0])}) and passes ${rate(U[1])} (${of(U[1])}). The under center numbers are too small to lean on. Formations: FTN Data.</li><li><b>From the 1.</b> After a flag, teams start at the 1 and have made ${of(one)} (${rate(one)}). <a href="/penalties#flag-td">When a flag makes it worth going</a></li>`;
    const N = D.a.filter(NOW), Ts = [...new Set(N.flatMap(r => [r[TM], r[OP]]))].sort(), z = (t, i) => N.filter(r => r[i] === t);
    $('tk2-t').innerHTML = `<thead><tr><th scope="col">Team</th><th scope="col">Runs made</th><th scope="col">Passes made</th><th scope="col">Given up</th></tr></thead><tbody>${Ts.map(t => { const a = z(t, TM), x = cnt(a.filter(r => r[KD] > 0)), p = cnt(a.filter(r => r[KD] === 0)), d = cnt(z(t, OP)), w = v => v[1] ? of(v) : '<span class="mut">0</span>'; return `<tr><th scope="row">${T.esc(t)}</th><td>${w(x)}</td><td>${w(p)}</td><td>${w(d)}</td></tr>` }).join('')}</tbody>`;
  }
  /* ---------- every coach ---------- */
  const sum = c => Object.entries(D.c[c] || {}).reduce((t, [, v]) => t.map((x, i) => x + v[i]), [0, 0, 0, 0, 0]);
  function coaches() {
    const o = $('th2-s').value, L = T.coaches().map(x => ({ ...x, s: sum(x.c), n: D.c[x.c]?.[D.season] || [0, 0, 0, 0, 0] })), F = { team: (a, b) => a.tm.localeCompare(b.tm), go: (a, b) => b.s[3] / b.s[0] - a.s[3] / a.s[0], n: (a, b) => b.s[3] - a.s[3] }[o];
    $('th2-l').innerHTML = L.sort(F).map(x => `<li><button type="button" class="cb" data-c="${T.esc(x.c)}"><b>${T.esc(x.c)}</b><strong>${x.s[3] ? of([x.s[4], x.s[3]]) : 'None yet'}</strong><span class="mut sm">${T.esc(x.tm)}. ${x.s[1] ? `When 2 was better by 1% or more, he went ${x.s[2]} of ${x.s[1]} times` : 'Has not faced a clear one yet'}</span></button></li>`).join('');
  }
  function coach(c) {
    const S = sum(c), A = D.a.filter(r => r[CO] === c).sort((a, b) => b[Y] - a[Y] || b[W] - a[W] || b[Q] - a[Q] || a[CL] - b[CL]), M = D.p.filter(r => r[CO] === c), g = cnt(A.filter(r => r[KD] > 0)), p = cnt(A.filter(r => r[KD] === 0));
    $('th2-d').innerHTML = `<h3 class="sh">${T.esc(c)}</h3><p>Since 2015 his teams have gone for 2 on <b>${of([S[3], S[0]])}</b> tries and made <b>${of([S[4], S[3]])}</b>.${A.length ? ` Runs: ${of(g)}. Passes: ${of(p)}.` : ''}</p><p class="gap">${S[1] ? `When our model favored 2 by 1% or more in a game still in doubt, he went for it <b>${of([S[2], S[1]])}</b> times.` : 'He has not faced a spot where our model favored 2 by 1% or more.'}${M.length ? ` ${M.length === 1 ? 'One kick' : M.length + ' kicks'} gave up 2% or more.` : ''}</p><p class="mut sm gap">Too few tries to call anyone good or bad at this. Read it as his history.</p>
      ${A.length ? `<h4 class="gap">Every try</h4><ul class="clist">${A.map(r => `<li><div><b>${wk(r)}, ${r[HM] ? 'against' : 'at'} ${T.esc(r[OP])}</b><b class="${r[OK] ? 'good' : 'bad'}">${r[OK] ? 'Made it' : 'Stopped'}</b></div><p class="mut sm">${sit(r)}. ${T.cap(KN[r[KD]])}. ${fin(r)}.${link(r)}</p></li>`).join('')}</ul>` : ''}`;
  }

  let done; const data = () => done ??= get('tries_all.json').then(d => { D = d }).catch(e => { done = null; throw e });
  const slug = c => c.toLowerCase().replace(/[.']/g, ' ').replace(/ +/g, ' ').trim().replace(/ /g, '-'), one = on => { $('th2-a').hidden = on; $('th2-d').hidden = !on };
  async function coachView() { await data(); one(false); $('th2-s').onchange = coaches; coaches(); $('th2-l').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { coach(b.dataset.c); $('th2-d').insertAdjacentHTML('afterbegin', '<p><button type="button" class="ln pbk" data-all="1">Every coach</button></p>'); one(true); scrollTo(0, 0) } }; $('th2-d').onclick = e => { if (e.target.closest('[data-all]')) one(false) } }
  const views = { big: async () => { await data(); big() }, missed: async () => { await data(); missed() }, works: async () => { await data(); plays() }, coach: coachView };
  async function note() { await data(); const now = cnt(D.a.filter(NOW)); $('t2-n').innerHTML = `This season teams have made <b>${of(now)}</b> (${rate(now)}).` }
  return { init(t) { T = t; $ = t.$ }, views, note, years: () => Object.fromEntries([...new Set(D.a.map(r => r[Y]))].map(y => [y, cnt(D.a.filter(r => r[Y] === y))])) };
})();
