// The clock and timeouts page: today's lesson from a real game, the season's clock calls, what teams do against what wins, teams, and two tools. Also the clock items on Live
window.BURNS = (() => {
  let T, $, D = null, C = null, X;
  const P1 = x => (x * 100).toFixed(1) + '%', P0 = x => Math.round(x * 100) + '%', pts = x => Math.abs(x * 100).toFixed(1);
  const get = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json() });
  const seg = (id, opts, now, go) => { $(id).querySelectorAll('button').forEach(b => b.remove()); for (const [v, t] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.ariaPressed = v === now(); b.onclick = () => { go(v); seg(id, opts, now, go) }; $(id).append(b) } };
  const bar = (n, x, k, t = P1(x), of = 1) => `<div class="opt w3"><span>${n}</span><span><i class="${k}" style="width:${Math.max(1, x / of * 100)}%"></i></span><b>${t}</b></div>`;
  const game = (o = {}) => window.ENGINE.game({ spread: 0, total: 45, home: .5, outdoors: true, recv2h: false, pt: 3, dt: 3, ...o });
  const dn = x => ['', '1st', '2nd', '3rd', '4th'][x.dn], down = x => `${dn(x)} & ${x.yl <= x.ytg ? 'goal' : x.ytg}`, dd = x => `${down(x)} at ${T.spot(x.yl)}`, sp = (x, own, op) => dd(x).replace(/own (\d+)/, `${own} $1`).replace(/opp\. (\d+)/, `${op} $1`);
  const ONE = ['', 'last', 'second', 'first'], to = n => n === 1 ? '1 timeout' : (n || 'no') + ' timeouts', secs = n => n === 1 ? '1 second' : n + ' seconds';
  const pips = n => `<span class="pip" role="img" aria-label="${n} timeouts left">${[1, 2, 3].map(i => `<i${i <= n ? '' : ' class="x"'}></i>`).join('')}</span>`;
  const mark = c => c >= .02 ? 'bad' : '', when = u => `${T.mmss(u.t)} in Q${u.q}`, wk = w => w ? (w > 18 ? 'Playoffs' : 'Week ' + w) + ', ' : '';

  /* one clock call. The same card on this page and on Live */
  const NAME = { def: m => m.cost >= .01 ? m.L.some(x => !x.to && x.cost >= .005) ? 'waited to use timeouts' : 'used a timeout too soon' : 'late timeout decisions', slow: m => `let ${m.used} seconds run`, late: m => `waited ${m.used} seconds to call timeout`, bill: () => 'needed a timeout they had already used', run: () => 'ran it with no timeouts and the clock moving', early: m => m.lost ? `lost a challenge, ${to(3 - m.n)} left` : `early timeout, ${to(3 - m.n)} left` };
  const usedBy = u => u.k === 'c' ? `lost challenge at ${when(u)}` : `${when(u)}${u.off && u.pl != null && u.pl <= 3 && u.pl >= -14 ? ' (play clock about out)' : ''}`;
  function body(m) {
    const o = m.op;
    if (m.k === 'def') return `<ul class="cl">${m.L.map(x => `<li><b>${T.mmss(x.t)}</b><span>${down(x)}. ${x.to ? 'Used one' : `Let ${secs(x.ran)} run`}, had ${to(x.n)}<br><span class="mut sm">Use one ${P1(x.A)}, wait ${P1(x.B)}. Teams use one ${P0(x.u)} of the time</span></span><b class="${x.cost >= .01 ? 'bad' : ''}">${x.cost >= .001 ? '−' + pts(x.cost) : ''}</b></li>`).join('')}</ul><p class="mut sm gap">Win chances are for ${T.esc(m.tm)}, on defense.</p>`;
    if (m.k === 'bill') return `<p>${T.mmss(m.t)} left in Q${m.q}, ${sp(m, m.tm, o)}, ${T.sc(m.sd)}, clock running. ${m.did === 'spike' ? `With no timeouts, they had to spike it at ${T.mmss(m.next)}.` : m.did === 'fg' ? `With no timeouts, they rushed out a field goal at ${T.mmss(m.next)}.` : `With no timeouts, the next snap came at ${T.mmss(m.next)}.`}</p>${bar('With one left', m.A, 'go')}${bar('With none', m.B, 'fg')}<p class="gap"><b>${m.use.length > 1 ? 'Where the early ones went' : 'Where an early one went'}:</b> ${T.esc(m.use.map(usedBy).join('; '))}.</p>`;
    if (m.k === 'slow') return `<p>The clock kept running after the last play, and the next snap took ${m.used} seconds. Teams in a hurry usually need about ${m.typ}. ${m.n ? `They had ${to(m.n)} left.` : ''}</p>${bar('Usual pace', m.A, 'go')}${bar('What they did', m.B, 'fg')}`;
    if (m.k === 'late') return `<p>The play ended with ${T.mmss(m.end)} left. They called timeout at ${T.mmss(m.t)}.</p>${bar('Right away', m.A, 'go')}${bar('What they did', m.B, 'fg')}`;
    if (m.k === 'run') return `<p>${sp(m, m.tm, o)}, ${T.mmss(m.t)} left before halftime. Teams with no timeouts run it here only 3% of the time.</p>${bar('Throw', m.A, 'go')}${bar('Run', m.B, 'fg')}`;
    const tv = X.worth(m.q, m.t, m.sd, 4 - m.n);
    return `<p>${m.lost ? 'Losing the challenge cost them a timeout.' : m.why === 'clock' ? 'The play clock was about to run out.' : m.off ? 'The play clock does not look like the reason.' : m.off === false ? 'The defense called this one.' : ''} It is worth about ${pts(tv)}% of win chance here.${m.n === 3 ? ` They are out for the rest of the ${m.q <= 2 ? 'half' : 'game'}.` : ''}</p><p class="gap mut">${m.why === 'clock' ? 'Taking the 5-yard penalty is almost never better, so this is not marked wrong. ' : ''}If they need it later, we will point back to this.</p>`;
  }
  const lead = m => m.k === 'def' ? `${T.sc(m.sd)}, ${T.mmss(m.t)} left in Q4` : `${T.sc(m.sd)}, ${T.mmss(m.t)} left in Q${m.q}`;
  // the one decision in a late drive that teams are split on
  function ask(m) { const x = m.L[m.ask]; return { x, q: `${T.mmss(x.t)} left, ${T.sc(m.sd)}, on defense. ${T.esc(m.op)} faces ${sp(x, m.op, m.tm)} and the clock is running. You have ${to(x.n)}.` } }
  function card(m, opt = {}) {
    const box = document.createElement('div'), b = document.createElement('button'), d = document.createElement('div'), quiz = opt.quiz && m.ask != null && !opt.done?.has(m.id), x = quiz && m.ask != null ? ask(m) : null, early = m.k === 'early', v = early ? X.worth(m.q, m.t, m.sd, 4 - m.n) : m.cost;
    b.type = 'button'; b.className = 'call'; b.ariaExpanded = !!opt.open; b.innerHTML = `<b>${T.esc(m.tm)}: ${quiz ? 'use a timeout?' : T.esc(NAME[m.k](m))}</b><span class="r ${quiz || early ? '' : v >= .02 ? 'bad' : v < .01 ? 'good' : ''}">${quiz ? 'Your call' : v < .001 ? 'Good clock' : early || v >= .01 ? '−' + pts(v) + '%' : 'Fine'}</span><span class="mut">${wk(m.w)}${T.esc(m.g)}. ${T.cap(quiz ? `${T.sc(m.sd)}, ${T.mmss(x.x.t)} left in Q4` : lead(m))}</span><span class="r mut">${early ? 'Timeout' : 'Clock'}</span>`;
    d.className = 'lp'; d.hidden = !opt.open;
    const full = () => body(m) + (opt.live && !early ? '<p class="gap"><a href="/timeouts">How we judge the clock</a></p>' : '');
    if (quiz) {
      d.innerHTML = `<p>${x.q}</p>`; const s = document.createElement('div'); s.className = 'seg gap';
      for (const [k, t] of [[1, 'Use one now'], [0, 'Let it run']]) { const z = document.createElement('button'); z.type = 'button'; z.textContent = t; z.onclick = () => { opt.done?.add(m.id); const y = x.x, best = y.A > y.B ? 1 : 0, e = Math.abs(y.A - y.B); d.innerHTML = `<p class="big">${e < .01 ? 'Toss-up, leans ' + (best ? 'use one' : 'wait') : best ? 'Use one' : 'Wait'}</p><p>${e < .01 ? 'Too close to call either one wrong.' : k === best ? 'The numbers agree with you.' : 'The numbers lean the other way.'} ${T.esc(m.tm)} ${y.to ? 'used one' : 'let it run'}. Teams use one here ${P0(y.u)} of the time.</p>${bar('Use one now', y.A, 'go')}${bar('Let it run', y.B, 'fg')}<h4 class="gap">The whole drive</h4>${full()}` }; s.append(z) } d.append(s);
    } else d.innerHTML = full();
    b.onclick = () => { d.hidden = !d.hidden; b.ariaExpanded = !d.hidden; opt.toggle?.(m.id, !d.hidden) }; box.append(b, d); return box;
  }

  /* Packers at Bears, Christmas Day 2026 */
  function story() {
    const g = { q: 2, sd: 0, spread: -3.5, total: 47.5, home: 0, out: 1, recv: 0, dt: 2 }, m = CLOCK.drive(g), best = (t, ...a) => [t - 1, t, t + 1].reduce((v, x) => v + Math.max(...Object.values(m.choices(x, ...a))), 0) / 3, one = best(15, 4, 1, 4, 1), none = best(15, 4, 1, 4, 0), r = m.play('r', 42, 18, 2, 1, 0), p = m.play('p', 42, 18, 2, 1, 0);
    $('ck-s').innerHTML = `<ul class="cl"><li><b>7:57</b><span>Q1. Lost a challenge<br>${pips(2)}</span></li><li><b>1:18</b><span>Q1. Timeout before 3rd &amp; 9<br>${pips(1)}</span></li><li><b>8:25</b><span>Q2. Timeout before 3rd &amp; 10, play clock about out<br>${pips(0)}</span></li><li><b>0:42</b><span>Q2, tied 7-7. A run on 2nd &amp; 1 is stuffed and the clock keeps moving. The next snap is at 0:20</span></li><li><b>0:15</b><span>Q2. Caught at the Bears 4, with nothing to stop the clock. They spike it with 0:03 left and kick a field goal</span></li></ul>
      <p class="gap">Green Bay's chance to win at 0:15, with 1st &amp; goal at the 4:</p>${bar('With one left', one, 'go')}${bar('With none', none, 'fg')}<p class="gap"><b>One timeout was worth ${pts(one - none)}% there.</b> On average it was worth under 1% when they used each one. They lost 21-19.</p><p class="gap"><b>What about the run?</b> Teams with no timeouts run it there only 3% of the time. Throwing was better, but only by ${pts(p - r)}%, because a run usually gets that yard. Being stuffed is what hurt.</p>`;
  }

  /* the season's calls */
  const done = new Set(); let sort = 'cost', kind = 'all', shown = 6, quiz = true;
  const KIND = { all: () => 1, def: m => m.k === 'def', bill: m => m.k === 'bill', slow: m => ['slow', 'late', 'run'].includes(m.k) };
  function list() {
    const L = C.list.filter(KIND[kind]).sort((a, b) => sort === 'cost' ? b.cost - a.cost : b.w - a.w || b.cost - a.cost), q = L.filter(m => m.ask != null).length; $('ck-l').replaceChildren(...L.slice(0, shown).map(m => card(m, { quiz, done }))); $('ck-m').hidden = L.length <= shown;
    $('ck-n').textContent = `${L.length} calls through week ${C.week}.${quiz && q ? ' You go first when teams are split on what to do.' : ''}`;
  }
  // what defenses do late, against what wins
  function late() {
    const R = [...CLOCK.data.late].reverse(), f = R.filter(r => r[0] >= 150); $('ck-w').innerHTML = f.map(r => `<div class="cw"><b>${T.mmss(r[1])} to ${T.mmss(r[0])}</b><span class="tr"><i class="go" style="width:${r[3] * 100}%"></i></span><b>${P0(r[3])}</b><span class="mut sm">Using one is better by ${r[6].toFixed(1)}% on average</span></div>`).join('');
  }
  const N = tm => window.TEAM.N[tm].split(' ').pop();
  function teams() {
    const f = x => x.toFixed(1), A = Object.entries(C.teams).map(([tm, x]) => ({ tm, ...x, e: x.early / x.n, tot: x.cost + x.bill })).sort((a, b) => b.e - a.e), L = C.lg, by = [...A].sort((a, b) => b.clk - a.clk || b.e - a.e), ce = [...A].sort((a, b) => b.tot - a.tot);
    $('ck-t').innerHTML = `The play clock causes most early timeouts. Of ${L.off} called by offenses this season, <b>${L.clk} came with it about to run out</b>. The ${N(by[0].tm)} (${by[0].clk}) and ${N(by[1].tm)} (${by[1].clk}) have the most. The ${N(ce[0].tm)} have lost the most win chance to the clock.`;
    $('ck-tb').innerHTML = `<thead><tr><th scope="col">Team</th><th scope="col">Early a game</th><th scope="col">Play clock</th><th scope="col">Lost challenges</th><th scope="col">Win chance lost</th></tr></thead><tbody>${A.map(x => `<tr><th scope="row">${T.esc(N(x.tm))}</th><td>${f(x.e)}</td><td>${x.clk}</td><td>${x.chal}</td><td>${x.tot ? pts(x.tot) + '%' : '0'}</td></tr>`).join('')}</tbody>`;
  }

  /* tools */
  const Q = [1, 2, 3, 4].map(x => [x, x]), slide = (id, st, key, fn, f) => { const e = $(id), o = $(id + '-o'), set = () => { e.value = st[key]; o.textContent = f(st[key]) }; e.oninput = () => { st[key] = +e.value; set(); fn() }; set(); return set };
  const s = { t: 195, sd: 4, n: 3, dn: 2, ytg: 8, yl: 60 }; let sets = [], wait;
  function now() {
    s.ytg = Math.min(s.ytg, s.yl); sets.forEach(f => f()); $('tn-ex').innerHTML = `<b>The example:</b> your defense is ${T.sc(-s.sd)} with ${T.mmss(s.t)} left in the 4th quarter. The other team has ${T.esc(dd(s))} and the clock is running. You have ${to(s.n)}.`; clearTimeout(wait);
    wait = setTimeout(() => { const z = CLOCK.trail({ spread: 0, total: 45, home: .5, out: 1, sd: s.sd, on: 3 }).choices(s.t, s.yl, s.dn, s.ytg, s.n), e = z.timeout - z.wait, u = MOMENTS.usual(s.t, s.n, s.sd, s.dn), a = Math.abs(e);
      $('tn-out').innerHTML = `<p class="mut">The numbers say</p><p class="big">${a < .01 ? 'Toss-up, leans ' : a < .02 ? 'Close, leans ' : ''}${a < .02 ? e > 0 ? 'use one' : 'wait' : e > 0 ? 'Use one now' : 'Wait'}</p>${bar('Use one now', z.timeout, 'go')}${bar('Let it run', z.wait, 'fg')}<p class="gap">Teams use one here ${P0(u)} of the time.</p>` }, 60);
  }
  const c = { k: 'catch', q: 3, t: 600, sd: 0, n: 2 }; let csets = [];
  const K = { catch: ['A 20-yard catch on 1st down', d => d({ dn: 1, ytg: 10, yl: 30 }) - d({ dn: 2, ytg: 10, yl: 50 })], first: ['A 1st down on 3rd & 5', d => d({ dn: 1, ytg: 10, yl: 45 }) - d({ dn: 4, ytg: 1, yl: 46 })], spot: ['5 yards of field position', d => d({ dn: 1, ytg: 10, yl: 45 }) - d({ dn: 1, ytg: 10, yl: 50 })], to: ['A turnover', (d, G, x) => d({ dn: 1, ytg: 10, yl: 50 }) - G.value({ own: false, yl: 50, sd: -x.sd, h: X.hs(x.q, x.t), g: X.hs(x.q, x.t) + (x.q <= 2 ? 1800 : 0), q: x.q })] };
  function chal() {
    const min = c.q % 2 ? 1 : 120; $('tc-t').min = min; c.t = Math.max(min, c.t); csets.forEach(f => f()); const G = game(), t = PENALTY.table(G), d = x => t({ q: c.q, t: c.t, sd: c.sd, ...x }, true), sw = K[c.k][1](d, G, c), tv = X.worth(c.q, c.t, c.sd, c.n), n = X.need(sw, tv), h = D.lg.chal;
    $('tc-out').innerHTML = `<p class="mut">To be worth it, the challenge has to work</p><p class="big">${sw <= 0 ? 'It never pays' : P0(n) + ' of the time'}</p>${bar('Winning adds', sw, 'go', pts(sw) + '%', Math.max(sw, tv))}${bar('Losing costs', tv, 'fg', pts(tv) + '%', Math.max(sw, tv))}<p class="gap">Challenges have worked ${P0(h[0] / (h[0] + h[1]))} of the time this season (${h[0]} of ${h[0] + h[1]}), but teams pick ones they expect to win.</p>`;
  }
  function worth() {
    const mx = Math.max(...[1, 2, 3].flatMap(n => [X.worth(2, 600, 0, n), X.worth(4, 600, 0, n)])), row = (q, n) => { const x = X.worth(q, 600, 0, n); return bar(`Your ${ONE[n]}`, x, n === 1 ? 'fg' : 'go', pts(x) + '%', mx) };
    $('th-1').innerHTML = [3, 2, 1].map(n => row(2, n)).join(''); $('th-2').innerHTML = [3, 2, 1].map(n => row(4, n)).join('');
  }

  const load = async () => { X = window.TIMEOUT; const [v, d, dn, k] = await Promise.all([X.data || get('timeout_value.json'), D || get('timeouts.json'), PENALTY.data || get('downs.json'), CLOCK.data || get('clock_plays.json')]); X.data = v; D = d; PENALTY.data = dn; CLOCK.data = k };
  async function init(t) {
    T = t; $ = t.$; await load(); C = await get('clock.json'); story();
    seg('ck-k', [['all', 'All'], ['def', 'Defense, late'], ['bill', 'Missing a timeout'], ['slow', 'Wasted time']], () => kind, v => { kind = v; shown = 6; list() }); seg('ck-o', [['cost', 'Costliest'], ['new', 'Latest']], () => sort, v => { sort = v; shown = 6; list() });
    $('ck-q').onclick = () => { quiz = !quiz; $('ck-q').textContent = `Quiz me first: ${quiz ? 'on' : 'off'}`; $('ck-q').ariaPressed = quiz; list() }; $('ck-m').onclick = () => { shown += 12; list() }; list(); late(); teams(); worth();
    const TABS = [['now', 'Use a timeout now?'], ['chal', 'Challenge or not?']]; let tab = 'now'; const show = v => { tab = v; for (const [k] of TABS) $('tt-' + k).hidden = k !== v }; seg('tt-t', TABS, () => tab, show); show(tab); const n3 = [[1, 1], [2, 2], [3, 3]];
    seg('tn-n', n3, () => s.n, v => { s.n = v; now() }); seg('tn-d', [[1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th']], () => s.dn, v => { s.dn = v; now() }); sets = [slide('tn-t', s, 't', now, T.mmss), slide('tn-s', s, 'sd', now, v => T.cap(T.sc(-v))), slide('tn-y', s, 'ytg', now, v => v), slide('tn-yl', s, 'yl', now, v => v > 50 ? 'Their own ' + (100 - v) : v === 50 ? 'Midfield' : 'Your ' + v)]; now();
    $('tc-k').innerHTML = Object.entries(K).map(([i, v]) => `<option value="${i}">${v[0].replace('&', '&amp;')}</option>`).join(''); $('tc-k').value = c.k; $('tc-k').onchange = e => { c.k = e.target.value; chal() }; seg('tc-n', n3, () => c.n, v => { c.n = v; chal() }); seg('tc-q', Q, () => c.q, v => { c.q = v; chal() }); csets = [slide('tc-s', c, 'sd', chal, v => T.cap(T.sc(v))), slide('tc-t', c, 't', chal, T.mmss)]; chal();
  }

  /* Live */
  const memo = {}; // a game's moments are worked out once and kept, so each check only looks at new plays
  function review(g) { if (!g.film || !CLOCK.data) return []; const o = memo[g.id] ||= { memo: new Map(), n: -1, out: [] }; if (o.n !== g.film.P.length) { o.n = g.film.P.length; try { const A = MOMENTS.find(g.film, g.film.P, o); o.out = [...MOMENTS.pick(A), ...A.filter(m => m.k === 'early')] } catch (e) { console.error(e) } } return o.out }
  function since(r) { const a = D.gone.filter(x => x.h === r.h && x.hs >= r.hs).sort((x, y) => y.se - x.se || y.w - x.w)[0], y = Math.min(...D.gone.map(x => x.se)); return a ? `the earliest since week ${a.w} of ${a.se} (${a.tm})` : `the earliest since at least ${y}` }
  function board(games, helpers) {
    T ??= helpers; return games.filter(g => g.state === 'in' && g.tos?.left).map(g => { const L = g.tos.left, H = g.tos.q <= 2 ? 1 : 2, out = g.tos.log.filter(r => r.n === 3 && r.h === H && r.hs > 300)[0]; return `<div class="tob"><span>${g.name.split(' at ').map(tm => `<b>${T.esc(tm)}</b> ${pips(L[tm])}`).join(' ')}</span><span class="mut sm">Timeouts left</span>${out && D ? `<p>${T.esc(out.tm)} ran out with ${T.mmss(out.t)} left in Q${out.q}, ${since(out)}.</p>` : ''}</div>` }).join('');
  }
  const live = (m, helpers, open, toggle, quizOn) => { T ??= helpers; return card(m, { live: 1, open, toggle, quiz: quizOn, done }) };
  return { init, load, live, board, review, get ready() { return !!(D && CLOCK.data) } };
})();
