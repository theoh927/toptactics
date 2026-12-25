// The timeouts page: two real Packers choices, what a timeout is worth in each half, three tools, and this season's early ones
window.BURNS = (() => {
  let T, $, D = null, H = null, X;
  const P1 = x => (x * 100).toFixed(1) + '%', P0 = x => Math.round(x * 100) + '%', pts = x => Math.abs(x * 100).toFixed(1);
  const get = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json() });
  const seg = (id, opts, now, go) => { $(id).querySelectorAll('button').forEach(b => b.remove()); for (const [v, t] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.ariaPressed = v === now(); b.onclick = () => { go(v); seg(id, opts, now, go) }; $(id).append(b) } };
  const bar = (n, x, k, t = P1(x), of = 1) => `<div class="opt w3"><span>${n}</span><span><i class="${k}" style="width:${Math.max(1, x / of * 100)}%"></i></span><b>${t}</b></div>`;
  const game = (o = {}) => window.ENGINE.game({ spread: 0, total: 45, home: .5, outdoors: true, recv2h: false, pt: 3, dt: 3, ...o });
  const dd = x => `${['', '1st', '2nd', '3rd', '4th'][x.dn]} & ${x.yl <= x.ytg ? 'goal' : x.ytg} at ${T.spot(x.yl)}`;
  const lab = (e, a, b) => { const n = e > 0 ? a : b; return Math.abs(e) < .01 ? `Toss-up, leans ${n[0].toLowerCase() + n.slice(1)}` : Math.abs(e) < .02 ? `Close, leans ${n[0].toLowerCase() + n.slice(1)}` : n };
  const ONE = ['', 'last', 'second', 'first'], many = n => ['none', '1', '2', 'all 3'][n], one = x => { const n = Math.round(1 / x); return `about 1 time in ${n}` };
  const pips = (n, t) => `<span class="pip" role="img" aria-label="${n} timeouts left">${[1, 2, 3].map(i => `<i${i <= n ? '' : ' class="x"'}></i>`).join('')}</span>`;

  /* Packers at Bears, Christmas Day 2026 */
  function real() {
    const chi = game({ spread: 3.5, total: 47.5, home: 1 }), gb = game({ spread: -3.5, total: 47.5, home: 0 });
    const P = [() => {
      // an interception about 20 yards past the line, no return
      const stay = 1 - PENALTY.table(chi)({ q: 1, t: 477, sd: 0, dn: 2, ytg: 10, yl: 58 }, true), win = gb.value({ own: true, yl: 62, sd: 0, h: 1377, g: 3177, q: 1 }), tv = X.worth(1, 477, 0, 3), n = X.need(win - stay, tv), c = D.lg.chal;
      return ['to-q', 'to-a', [['yes', 'Challenge it'], ['no', 'Let it go']], v => `<p class="big">Worth it if it works ${one(n)}</p><p>${v === 'yes' ? 'Green Bay did too.' : 'Green Bay challenged.'} An interception there would add about ${pts(win - stay)}% to their chance to win. Losing the challenge costs a timeout, worth about ${pts(tv)}%. That is why it needs to work so rarely.</p><p class="gap">This season, challenges have worked ${c[0]} of ${c[0] + c[1]} times.</p><p class="gap"><b>What happened:</b> the call stood, and Green Bay was down to two timeouts.</p>`] },
    () => {
      const r = X.five(gb, { q: 2, t: 505, sd: -7, dn: 3, ytg: 10, yl: 71, n: 1, own: true });
      return ['to-q2', 'to-a2', [['burn', 'Use the last timeout'], ['take', 'Take the 5-yard flag']], v => `<p class="big">${lab(r.edge, 'Use the timeout', 'Take the 5 yards')}</p>${bar('Use the timeout', r.burn, 'go')}${bar('Take the 5 yards', r.take, 'fg')}<p class="gap">${v === 'burn' ? 'The numbers lean your way.' : 'Closer than it feels, but the numbers lean the other way.'} Going from 3rd &amp; 10 to 3rd &amp; 15 costs about ${pts(r.yards)}% of their chance to win. Their last timeout of the half was worth about ${pts(r.tv)}%.</p><p class="gap"><b>What happened:</b> they used it and gained 1 yard.</p>`] }];
    for (const f of P) { const [q, a, o, say] = f(); seg(q, o, () => null, v => { $(q).hidden = true; $(a).hidden = false; $(a).innerHTML = say(v); if (q === 'to-q2') $('to-bill').hidden = false }) }
    const v = n => game({ spread: -3.5, total: 47.5, home: 0, pt: n, dt: 2 }).value({ own: true, yl: 37, sd: 0, h: 113, g: 1913, q: 2 });
    $('to-bill').innerHTML = `<h3>Then the bill came</h3><p>Tied 7-7 just before halftime, Green Bay completed a pass to the Bears 4. With no timeouts, they had to line up and spike the ball. That left 3 seconds, enough for a field goal and nothing else.</p><p class="gap">A timeout would have stopped the clock with roughly 10 to 15 seconds left on 1st &amp; goal. Since 2015, teams in about that spot scored a touchdown <b>37 of 62 times</b>.</p><p class="gap">When that drive reached the Bears 37 with 1:53 left, having all three back would have been worth about <b>${pts(v(3) - v(0))}% of win chance</b>. Each choice looks reasonable on its own. Together they still cost something.</p><p class="gap"><b>Green Bay lost 21-19.</b> A touchdown there would have been worth four more points. That does not prove the ending changes, but it shows where early timeouts come back.</p>`;
  }

  /* first half against second half */
  function halves() {
    const mx = Math.max(...[1, 2, 3].flatMap(n => [X.worth(2, 600, 0, n), X.worth(4, 600, 0, n)])), row = (q, n) => { const x = X.worth(q, 600, 0, n); return bar(`Your ${ONE[n]}`, x, n === 1 ? 'fg' : 'go', pts(x) + '%', mx) };
    $('th-1').innerHTML = [3, 2, 1].map(n => row(2, n)).join(''); $('th-2').innerHTML = [3, 2, 1].map(n => row(4, n)).join('');
    const a = X.worth(2, 600, 0, 1), b = X.worth(4, 600, 0, 1);
    $('th-t').innerHTML = `<b>Before halftime, each one is worth about the same.</b> They only help you score on the last drive, and you get three new ones after the break. <b>In the second half, the last one matters most,</b> about ${(b / a).toFixed(1)} times as much as in the first half. It can be the difference between getting the ball back and watching the other team kneel.`;
  }

  /* tools */
  const Q = [1, 2, 3, 4].map(x => [x, x]), slide = (id, st, key, fn, f) => { const e = $(id), o = $(id + '-o'), set = () => { e.value = st[key]; o.textContent = f(st[key]) }; e.oninput = () => { st[key] = +e.value; set(); fn() }; set(); return set };
  const s = { own: true, dn: 3, ytg: 5, yl: 60, sd: 0, q: 4, t: 600, n: 1 }; let sets = [];
  function five() {
    const min = s.q === 4 ? 300 : s.q === 2 ? 120 : 1; $('tf-t').min = min; s.t = Math.max(min, s.t); s.ytg = Math.min(s.ytg, s.yl); sets.forEach(f => f());
    const r = X.five(game({ pt: s.own ? s.n : 3, dt: s.own ? 3 : s.n }), s), o = { dn: s.dn, ytg: s.ytg, yl: s.yl };
    $('tf-ex').innerHTML = `<b>The example:</b> ${s.own ? 'your offense has' : 'your defense faces'} ${T.esc(dd(o))}, ${T.sc(s.sd)}, ${T.mmss(s.t)} left in Q${s.q}. ${s.own ? 'The play clock is about to run out.' : 'You have 12 men on the field.'} You have ${s.n === 1 ? '1 timeout' : s.n + ' timeouts'} left. Change anything below.`;
    $('tf-out').innerHTML = `<p class="mut">The numbers say</p><p class="big">${lab(r.edge, 'Use the timeout', 'Take the 5 yards')}</p>${bar('Use the timeout', r.burn, 'go')}${bar('Take the 5 yards', r.take, 'fg')}<table class="tb"><tbody><tr><th scope="row">The 5 yards cost</th><td>${r.yards < 0 ? 'nothing' : pts(r.yards) + '%'}</td></tr><tr><th scope="row">The timeout costs</th><td>${pts(r.tv)}%</td></tr><tr><th scope="row">After the flag</th><td>${T.cap(dd(r.flag))}</td></tr></tbody></table>`;
  }
  const c = { k: 'catch', q: 3, t: 600, sd: 0, n: 2 }; let csets = [];
  // each one from midfield. Win chances for the team that challenges, before and after
  const K = { catch: ['A 20-yard catch on 1st down', d => d({ dn: 1, ytg: 10, yl: 30 }) - d({ dn: 2, ytg: 10, yl: 50 })], first: ['A 1st down on 3rd & 5', d => d({ dn: 1, ytg: 10, yl: 45 }) - d({ dn: 4, ytg: 1, yl: 46 })], spot: ['5 yards of field position', d => d({ dn: 1, ytg: 10, yl: 45 }) - d({ dn: 1, ytg: 10, yl: 50 })], to: ['A turnover', (d, G, x) => d({ dn: 1, ytg: 10, yl: 50 }) - G.value({ own: false, yl: 50, sd: -x.sd, h: X.hs(x.q, x.t), g: X.hs(x.q, x.t) + (x.q <= 2 ? 1800 : 0), q: x.q })] };
  function chal() {
    const min = c.q === 4 ? 120 : c.q === 2 ? 120 : 1; $('tc-t').min = min; c.t = Math.max(min, c.t); csets.forEach(f => f()); const G = game(), t = PENALTY.table(G), d = x => t({ q: c.q, t: c.t, sd: c.sd, ...x }, true), sw = K[c.k][1](d, G, c), tv = X.worth(c.q, c.t, c.sd, c.n), n = X.need(sw, tv), h = D.lg.chal, all = h[0] / (h[0] + h[1]);
    $('tc-out').innerHTML = `<p class="mut">To be worth it, the challenge has to work</p><p class="big">${sw <= 0 ? 'It never pays' : P0(n) + ' of the time'}</p>${bar('Winning it adds', sw, 'go', pts(sw) + '%', Math.max(sw, tv))}${bar('Losing it costs', tv, 'fg', pts(tv) + '%', Math.max(sw, tv))}<p class="gap">Challenges have worked ${P0(all)} of the time this season (${h[0]} of ${h[0] + h[1]}), but teams pick ones they expect to win.${c.n === 1 ? ' With one timeout left, losing also means you cannot challenge again.' : ''}</p>`;
  }
  const b = { t: 180, n: 3 }; let bsets = [];
  function back() {
    bsets.forEach(f => f()); const L = [3, 2, 1, 0].map(n => [n, Math.max(0, X.left(b.t, n) - 8)]), me = L.find(x => x[0] === b.n)[1], less = b.n ? L.find(x => x[0] === b.n - 1)[1] : null;
    $('tb-out').innerHTML = `<p class="mut">You get the ball back with about</p><p class="big">${me ? T.mmss(me) + ' left' : 'No time left'}</p>${L.map(([n, x]) => bar(n === 1 ? '1 timeout' : n + ' timeouts', x, n === b.n ? 'go' : 'punt', x ? T.mmss(x) : '0:00', Math.max(60, L[0][1]))).join('')}<p class="gap">${less == null ? 'With none left, all you can do is stop them and hope.' : `One fewer timeout would cost you ${me - less} seconds.${me - less < 15 ? ' The two-minute warning is doing some of the work here.' : ''}`}</p>`;
  }

  /* this season */
  const N = tm => window.TEAM.N[tm].split(' ').pop(), wk = (w, se) => w > 18 ? 'Playoffs' : 'Week ' + w, last = () => D.lg.rate[D.season - 1];
  const how = u => u.k === 'c' ? 'a lost challenge' : `before a ${['', '1st', '2nd', '3rd', '4th'][u.dn] || ''} down`.replace('  ', ' ');
  const when = u => `Q${u.q} ${T.mmss(u.t)}`;
  function season() {
    const L = D.lg, B = D.bills, G = Object.entries(D.teams).map(([tm, x]) => ({ tm, ...x, all: (x.e[0] + x.e[1] + x.c) / x.g })).sort((a, z) => z.all - a.all || z.g - a.g), yrs = Object.keys(L.rate).sort(), y0 = L.rate[yrs[0]], r0 = y0[0] + y0[1] + y0[2], r1 = L.e[0] + L.e[1] + L.c;
    $('ts-h').innerHTML = `<b>Early timeouts usually cost less than it feels like.</b> Teams have used ${D.n} this season with more than 5:00 left in a half, counting lost challenges. Usually it costs well under 1% of win chance by the time timeouts matter. It cost 1% or more in ${D.n1} of the ${D.nb} halves where a team did it. The biggest:`;
    const row = x => `<li><b>${T.esc(x.tm)} ${x.use.length === 1 ? 'used one' : `used ${many(x.use.length)}`} early</b> <b class="bad">−${pts(x.cost)}% win chance</b><br>${T.cap(x.use.map(u => `${when(u)}, ${how(u)}`).join('; '))}.<br>${wk(x.w)}, ${T.esc(x.g)}. With ${T.mmss(x.t)} left in Q${x.q}, ${T.sc(x.sd)} ${x.own ? 'with the ball' : 'and on defense'}, they had ${x.n || 'none'} left. <span class="mut">Keeping the early ${x.use.length === 1 ? 'one' : 'ones'}: ${P1(x.b)} to win instead of ${P1(x.a)}. They ${x.fin[0] > x.fin[1] ? 'won' : x.fin[0] < x.fin[1] ? 'lost' : 'tied'} ${Math.max(...x.fin)}-${Math.min(...x.fin)}.</span></li>`;
    $('ts-top').innerHTML = B.slice(0, 3).map(row).join(''); $('ts-l').innerHTML = B.slice(3, 12).map(row).join('');
    const S = D.gone.filter(r => r.h === 1), one = (r, i) => `<li><b>${T.esc(r.tm)}, ${T.mmss(r.t)} left in Q${r.q}</b><br><span class="mut">${wk(r.w)} of ${r.se}, ${T.esc(r.g)}</span></li>`; $('ts-g1').innerHTML = S.slice(0, 6).map(one).join(''); $('ts-g2').innerHTML = D.gone.filter(r => r.h === 2).slice(0, 6).map(one).join('');
    const f = x => x.toFixed(1), hi = G.slice(0, 3).map(x => `${N(x.tm)} (${f(x.all)})`), lo = G.slice(-3).reverse().map(x => `${N(x.tm)} (${f(x.all)})`);
    $('ts-t').innerHTML = `Per game, the ${hi[0]}, ${hi[1]} and ${hi[2]} burn the most. The ${lo[0]}, ${lo[1]} and ${lo[2]} burn the fewest. The league average is ${f(r1)}${r1 < r0 - .05 ? `, down from ${f(r0)} in ${yrs[0]}` : ''}.`;
    $('ts-tb').innerHTML = `<thead><tr><th scope="col">Team</th><th scope="col">1st half</th><th scope="col">2nd half</th><th scope="col">Lost challenges</th><th scope="col">Per game</th></tr></thead><tbody>${G.map(x => `<tr><th scope="row">${T.esc(N(x.tm))}</th><td>${x.e[0]}</td><td>${x.e[1]}</td><td>${x.c}</td><td>${f(x.all)}</td></tr>`).join('')}</tbody>`;
    $('ts-w').textContent = `Through week ${D.week}. ${D.own[0]} of the ${D.own[1]} that were not challenges had the team on offense, and ${D.dn3} of those came before 3rd down.`;
  }

  const load = async () => { X = window.TIMEOUT; const [v, d, dn] = await Promise.all([X.data || get('timeout_value.json'), D || get('timeouts.json'), PENALTY.data || get('downs.json')]); X.data = v; D = d; PENALTY.data = dn };
  async function init(t) {
    T = t; $ = t.$; await load();
    const TABS = [['five', 'Timeout or 5 yards?'], ['chal', 'Challenge or not?'], ['back', 'When you trail late']]; let tab = 'five'; const show = v => { tab = v; for (const [k] of TABS) $('tt-' + k).hidden = k !== v }; seg('tt-t', TABS, () => tab, show); show(tab);
    real(); halves();
    const up = f => T.cap(T.sc(f)); seg('tf-w', [[true, 'On offense: play clock running out'], [false, 'On defense: 12 men on the field']], () => s.own, v => { s.own = v; five() }); seg('tf-n', [[1, 1], [2, 2], [3, 3]], () => s.n, v => { s.n = v; five() }); seg('tf-d', [[1, '1st'], [2, '2nd'], [3, '3rd']], () => s.dn, v => { s.dn = v; five() }); seg('tf-q', Q, () => s.q, v => { s.q = v; five() });
    sets = [slide('tf-y', s, 'ytg', five, v => v), slide('tf-yl', s, 'yl', five, v => T.cap(T.spot(v))), slide('tf-s', s, 'sd', five, up), slide('tf-t', s, 't', five, T.mmss)]; five();
    $('tc-k').innerHTML = Object.entries(K).map(([i, v]) => `<option value="${i}">${v[0].replace('&', '&amp;')}</option>`).join(''); $('tc-k').value = c.k; $('tc-k').onchange = e => { c.k = e.target.value; chal() }; seg('tc-n', [[1, 1], [2, 2], [3, 3]], () => c.n, v => { c.n = v; chal() }); seg('tc-q', Q, () => c.q, v => { c.q = v; chal() }); csets = [slide('tc-s', c, 'sd', chal, up), slide('tc-t', c, 't', chal, T.mmss)]; chal();
    seg('tb-n', [[0, 0], [1, 1], [2, 2], [3, 3]], () => b.n, v => { b.n = v; back() }); bsets = [slide('tb-t', b, 't', back, T.mmss)]; back();
    season();
  }

  /* Live: timeouts left in every game that is on, and early ones in the feed */
  function since(r) { // how rare it is to be out this early, this half
    const a = D.gone.filter(x => x.h === r.h && x.hs >= r.hs).sort((x, y) => y.se - x.se || y.w - x.w)[0], y = Math.min(...D.gone.map(x => x.se));
    return a ? `the earliest since week ${a.w} of ${a.se} (${a.tm})` : `the earliest since at least ${y}`;
  }
  function board(games, helpers) {
    T ??= helpers; return games.filter(g => g.state === 'in' && g.tos?.left).map(g => {
      const L = g.tos.left, H = g.tos.q <= 2 ? 1 : 2, out = g.tos.log.filter(r => r.n === 3 && r.h === H && r.hs > 300)[0];
      return `<div class="tob"><span>${g.name.split(' at ').map(tm => `<b>${T.esc(tm)}</b> ${pips(L[tm])}`).join(' ')}</span><span class="mut sm">Timeouts left</span>${out && D ? `<p>${T.esc(out.tm)} ran out with ${T.mmss(out.t)} left in Q${out.q}, ${since(out)}.</p>` : ''}</div>` }).join('');
  }
  function live(r, helpers, open, toggle) {
    T ??= helpers; const tv = X.worth(r.q, r.t, r.sd, 4 - r.n), left = 3 - r.n, b = document.createElement('button'), d = document.createElement('div'), box = document.createElement('div');
    b.type = 'button'; b.className = 'call'; b.ariaExpanded = open; b.innerHTML = `<b>${T.esc(r.tm)}: ${r.k === 'c' ? 'lost a challenge' : 'early timeout'}, ${left || 'none'} left</b><span class="r">−${pts(tv)}</span><span class="mut">${T.esc(r.g)}. ${T.esc(T.cap(T.sc(r.sd)))}, ${T.mmss(r.t)} left in Q${r.q}</span><span class="r mut">Timeout</span>`;
    d.className = 'lp'; d.hidden = !open; d.innerHTML = `<p>${r.k === 'c' ? 'Losing the challenge cost them a timeout' : `This was their ${['', 'first', 'second', 'last'][r.n]} timeout of the half`}, worth about ${pts(tv)}% of win chance here.${r.dn ? ` It came before ${T.esc(dd(r))}.` : ''} ${left ? '' : `They are out for the rest of the ${r.h === 1 ? 'half' : 'game'}.`}</p><p class="gap">We do not call these right or wrong. The feed does not say why a timeout was used, and avoiding a 5-yard penalty is usually worth it.</p><p class="gap"><a href="/timeouts">See what a timeout is worth</a></p>`;
    b.onclick = () => { d.hidden = !d.hidden; b.ariaExpanded = !d.hidden; toggle(r.id, !d.hidden) }; box.append(b, d); return box;
  }
  return { init, load, live, board, get ready() { return !!D } };
})();
