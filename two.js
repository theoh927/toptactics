// The 2-point page: a home page of buttons, one feature at a time, with a way back. Data: twopt.json (scripts/twopt.py, then scripts/twopt.js, every morning), two.json (the chart) and tries.json (what teams usually do)
window.TWO = (() => {
  let T, $, D = null, C = null, want = null;
  const P1 = x => x < .0005 ? 'Under 0.1%' : (x * 100).toFixed(1) + '%', P0 = x => Math.round(x * 100) + '%', pts = x => Math.abs(x * 100).toFixed(1), say = s => T.cap(T.sc(s));
  const get = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json() });
  const seg = (id, opts, now, go) => { $(id).querySelectorAll('button').forEach(b => b.remove()); for (const [v, t] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.ariaPressed = v === now(); b.onclick = () => { go(v); seg(id, opts, now, go) }; $(id).append(b) } };
  const bar = (n, x, k, t = P1(x)) => `<div class="opt"><span>${n}</span><span><i class="${k}" style="width:${Math.max(1, x * 100)}%"></i></span><b>${t}</b></div>`;
  // columns of twopt.json, in order
  const [Y, W, TM, OP, HM, CO, Q, CL, SD, KD, OK, YL, E, W2, W1, W0, F0, F1, LO] = Array.from({ length: 19 }, (_, i) => i);
  const wk = r => { const p = r[W] - (r[Y] >= 2021 ? 18 : 17); return `${r[Y]} ${p > 0 ? ['', 'wild card round', 'divisional round', 'conference championship', 'Super Bowl'][p] : 'week ' + r[W]}` }, cnt = a => [a.reduce((s, r) => s + r[OK], 0), a.length], of = a => `${a[0]} of ${a[1]}`, rate = a => a[1] ? P0(a[0] / a[1]) : '–', fin = r => r[F0] == null ? '' : `${r[F0] > r[F1] ? 'Won' : r[F0] < r[F1] ? 'Lost' : 'Tied'} ${r[F0]}-${r[F1]}`;
  const KN = ['pass', 'quarterback run', 'run'], sit = r => `${say(r[SD])}, ${T.mmss(r[CL])} left in Q${r[Q]}`, NOW = r => r[Y] === D.season;
  const link = r => NOW(r) ? ` <a href="/two-point?call=${r[W]}-${r[TM]}-${r[Q]}-${r[CL]}-2">See the call</a>` : '';

  /* ---------- should you go for 2? Nothing shows until the visitor sets something ---------- */
  const NEW = () => ({ q: 4, t: 600, sd: 0, spread: 0, pt: 3, dt: 3, c: null, from: 'two' }), s = NEW(); let set = false, sl = [];
  const SPOTS = [['Down 8, midway through the 4th', { q: 4, t: 450, sd: -8 }], ['Down 2, 5:00 left', { q: 4, t: 300, sd: -2 }], ['Down 4, 7:00 left', { q: 4, t: 420, sd: -4 }], ['Up 1, 6:00 left', { q: 4, t: 360, sd: 1 }], ['Up 5, 8:00 left', { q: 4, t: 480, sd: 5 }], ['Down 1, final seconds', { q: 4, t: 5, sd: -1 }]];
  const model = o => window.ENGINE.game({ spread: o.spread, total: 45, home: .5, outdoors: true, recv2h: false, pt: o.pt, dt: o.dt }).two({ q: o.q, t: o.t, sd: o.sd });
  const lead = n => n === 0 ? 'Tied' : n > 0 ? 'Up ' + n : 'Down ' + -n;
  function calc() {
    const B = $('tc2-out'); $('tc2-s').parentElement.classList.toggle('moved', set);
    if (!set) { B.innerHTML = '<p class="big">Your call to set up</p><p>Pick a spot above, or move the score and the clock. The answer shows up here.</p>'; $('tc2-x').hidden = true; return }
    const r = model(s), base = s.from === 'one' ? window.PENALTY.ONE : r.c2, c = s.c ?? base, g2 = c * r.w2 + (1 - c) * r.w0, e = g2 - r.go1, n = (r.go1 - r.w0) / (r.w2 - r.w0), l = Math.abs(e) < .01 ? 0 : Math.abs(e) < .02 ? 1 : 2, go = e > 0, far = Math.max(g2, r.go1), dec = far < .02 || Math.min(g2, r.go1) > .98;
    const head = dec ? far < .5 ? 'Long shot either way' : 'Big lead either way' : l === 0 ? 'Toss-up' : (l === 1 ? 'Leans ' : '') + (go ? l === 1 ? 'go for 2' : 'Go for 2' : l === 1 ? 'kick' : 'Kick it');
    const u = T.usual({ q: s.q, t: s.t, sd: s.sd });
    B.innerHTML = `<p class="mut">${l === 0 && !dec ? 'Our model calls it a' : 'Our model suggests'}</p><p class="big">${head}</p><p>${Math.abs(e) < .0005 ? 'The two choices come out the same.' : `${go ? 'Going for 2' : 'Kicking'} is better by <b>${pts(e)}%</b> of win chance.${l < 2 && !dec ? ' That is close, so either one is fine.' : ''}`}</p>${bar('Go for 2', g2, 'go')}${bar('Kick', r.go1, 'fg')}
      <p class="gap">${n >= 1 ? '<b>Going never pays here.</b> Even a sure 2 points would not beat the kick.' : n <= 0 ? '<b>Any chance is enough here.</b>' : `<b>It has to work ${P0(n)} of the time.</b> We expect ${P0(c)}${s.c != null ? ', the number you set' : s.from === 'one' ? ' from the 1' : ''}.`}</p>
      <h4 class="gap">What each result leaves you</h4><table class="tb sm3"><thead><tr><th scope="col">Points</th><th scope="col">Score</th><th scope="col">Chance to win</th></tr></thead><tbody>${[[2, r.w2], [1, r.w1], [0, r.w0]].map(([p, w]) => `<tr><th scope="row">${p}</th><td>${lead(s.sd + p)}</td><td>${P1(w)}</td></tr>`).join('')}</tbody></table>
      <p class="gap"><b>Why:</b> ${T.why2(s.sd) || 'The score is far enough apart that one point rarely matters.'}</p>${u ? `<p class="gap"><b>What teams do:</b> ${u[1] - u[0] ? `${u[1] - u[0]} of ${u[1]}` : `none of ${u[1]}`} tried it at this score${u[2]} since ${u[3]}.</p>` : ''}`;
    $('tc2-x').hidden = false; $('tc2-c').value = Math.round(c * 100); $('tc2-c-o').textContent = P0(c) + (s.c == null ? ', our estimate' : ', yours');
  }
  const touch = () => { set = true; calc() };
  function initCalc() {
    const slide = (id, key, f) => { const e = $(id), o = $(id + '-o'), put = () => { e.value = s[key]; o.textContent = f(s[key]) }; e.oninput = () => { s[key] = +e.value; put(); touch() }; put(); return put };
    sl = [slide('tc2-s', 'sd', say), slide('tc2-t', 't', T.mmss), slide('tc2-p', 'spread', v => v === 0 ? 'Even' : `${v > 0 ? 'Favored' : 'Underdog'} by ${Math.abs(v)}`)];
    const segs = () => { seg('tc2-q', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], () => s.q, v => { s.q = v; touch() }); seg('tc2-pt', [0, 1, 2, 3].map(v => [v, String(v)]), () => s.pt, v => { s.pt = v; touch() }); seg('tc2-dt', [0, 1, 2, 3].map(v => [v, String(v)]), () => s.dt, v => { s.dt = v; touch() }); seg('tc2-y', [['two', 'The 2, as usual'], ['one', 'The 1, after a flag']], () => s.from, v => { s.from = v; s.c = null; touch() }) };
    segs(); load = o => { Object.assign(s, NEW(), o); sl.forEach(f => f()); segs(); set = true; calc() };
    $('tc2-k').replaceChildren(...SPOTS.map(([t, o]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => load(o); return b }));
    $('tc2-c').oninput = e => { s.c = +e.target.value / 100; calc() }; $('tc2-c0').onclick = () => { s.c = null; calc() };
    $('tc2-n').onclick = () => { Object.assign(s, NEW()); sl.forEach(f => f()); segs(); set = false; calc() }; calc();
  }
  let load = () => { };

  /* ---------- the chart: every score and part of the game. Tap a square to open it in the calculator ---------- */
  function chart() {
    const k = v => v >= 2 ? 'go' : v >= 1 ? 't2' : v >= .25 ? 't1' : v > -.25 ? 'ev' : 'fg', lab = v => v >= .25 ? '+' + v.toFixed(1) : v > -.25 ? 'even' : '\u2212' + Math.abs(v).toFixed(1), H = ['1st half', 'Q3', 'Q4 to 10:00', 'Q4 to 5:00', 'Q4 to 2:00', 'Last 2:00'], AT = [[2, 600], [3, 450], [4, 750], [4, 450], [4, 210], [4, 60]];
    $('tw-t').innerHTML = `<table class="g2"><thead><tr><th scope="col">Score</th>${H.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: 29 }, (_, i) => i - 14).map(n => `<tr><th scope="row">${say(n)}</th>${C.rows[n].map((v, i) => `<td class="${k(v)}"><button type="button" data-s="${n}" data-i="${i}" aria-label="${say(n)}, ${H[i]}: ${v > -.25 && v < .25 ? 'even' : (v > 0 ? 'go for 2 by ' : 'kick by ') + Math.abs(v).toFixed(1)}">${lab(v)}</button></td>`).join('')}</tr>`).join('')}</tbody></table>`;
    $('tw-t').onclick = e => { const b = e.target.closest('button'); if (!b) return; const [q, t] = AT[+b.dataset.i]; load({ q, t, sd: +b.dataset.s }); open('calc') };
  }

  /* ---------- the ones that decided games ---------- */
  function big(n = 12) {
    const A = D.a.filter(r => r[W2] - r[W0] >= .4).sort((a, b) => (b[W2] - b[W0]) - (a[W2] - a[W0])), m = cnt(A), won = A.filter(r => r[F0] > r[F1]).length;
    $('tb2-h').innerHTML = `Since 2015, ${A.length} tries have been worth 40% or more of a game: that is the gap between making it and missing it. Teams made <b>${of(m)}</b>.`;
    $('tb2-l').innerHTML = A.slice(0, n).map(r => `<li><div><b>${T.esc(r[TM])} ${r[HM] ? 'against' : 'at'} ${T.esc(r[OP])}, ${wk(r)}</b><span class="mut sm">${T.esc(r[CO])}. ${sit(r)}</span></div><p><b class="${r[OK] ? 'good' : 'bad'}">${r[OK] ? 'Made it' : 'Stopped'}</b> on a ${KN[r[KD]]}. ${fin(r)}</p><p class="mut sm">Making it was worth ${P0(r[W2])} to win, missing it ${r[W0] < .02 ? 'almost nothing' : P0(r[W0])}. ${Math.abs(r[E]) < .02 ? 'Going or kicking was close.' : r[E] > 0 ? `Our model suggests going, by ${pts(r[E])}%.` : `Our model leans toward the kick, by ${pts(r[E])}%.`}${link(r)}</p></li>`).join('');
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

  /* ---------- moving around ---------- */
  const VW = ['calc', 'chart', 'big', 'missed', 'plays', 'coach', 'rules'], NM = { calc: 'Should they go for 2?', chart: 'The chart' }, here = () => location.pathname.includes('two-point') && !location.search.includes('call='); let cur = 'home';
  function view(v) {
    let c = v.startsWith('coach-') && decodeURIComponent(v.slice(6)).replace(/-/g, ' '); if (c && D) { c = Object.keys(D.c).find(x => x.toLowerCase().replace(/[-.']/g, ' ').replace(/ +/g, ' ') === c.toLowerCase()); if (!c) v = 'coach' }
    cur = v; const top = c ? 'coach' : v; $('t2-home').hidden = v !== 'home'; $('t2-r').hidden = v === 'home'; $('t2-bk').textContent = c ? 'Every coach' : '2-point tries'; for (const x of VW) $('tv-' + x).hidden = x !== top; $('th2-a').hidden = !!c; $('th2-d').hidden = !c; if (c && D) coach(c);
  }
  const slug = c => c.toLowerCase().replace(/[.']/g, ' ').replace(/ +/g, ' ').trim().replace(/ /g, '-'), url = v => v === 'home' ? '/two-point' : '/two-point#two-' + v;
  function open(v) { if (here()) history.pushState({ t2: 1 }, '', url(v)); view(v); scrollTo(0, 0) }
  function back() { if (here() && history.state?.t2) return history.back(); const v = cur.startsWith('coach-') ? 'coach' : 'home'; if (here()) history.replaceState(null, '', url(v)); view(v); scrollTo(0, 0) }
  const norm = v => VW.includes(v) || v.startsWith('coach-') ? v : 'home', sync = () => { if ($ && here()) view(norm(location.hash.startsWith('#two-') ? location.hash.slice(5) : 'home')) };
  function go(v) { if (!$) { want = v; return } if (here()) history.replaceState(history.state, '', url(norm(v))); view(norm(v)); scrollTo(0, 0) }
  addEventListener('popstate', () => setTimeout(sync)); addEventListener('hashchange', sync);
  async function init(t) {
    T = t; $ = t.$; for (const b of $('t2-nav').querySelectorAll('button[data-v]')) b.onclick = () => b.dataset.v === 'quiz' ? T.quiz2() : open(b.dataset.v); $('t2-bk').onclick = back; initCalc(); if (want) { view(norm(want)); want = null } else sync();
    [D, C] = await Promise.all([get('twopt.json'), get('two.json')]); chart(); big(); missed(); plays(); $('th2-s').onchange = coaches; coaches(); $('th2-l').onclick = e => { const b = e.target.closest('[data-c]'); if (b) open('coach-' + slug(b.dataset.c)) }; if (cur.startsWith('coach-')) view(cur);
    const now = cnt(D.a.filter(NOW)); $('t2-n').innerHTML = `This season teams have made <b>${of(now)}</b> (${rate(now)}).`;
  }
  return { init, go, load: o => load(o) };
})();
