// The tool pages that open on a menu instead of a play: 2-point tries, overtime and end of half.
// HUB runs the menu, one feature at a time, and the way back. Each view has its own address, such as /two-point?v=calc
window.HUB = (() => {
  const H = {};
  const make = (id, base, name, first = {}) => {
    const el = document.getElementById(id), done = {}; let cur = 'home';
    const here = () => location.pathname.replace(/\.html$/, '') === base && !new URLSearchParams(location.search).get('call'), nav = el.querySelector('.hb-h'), row = el.querySelector('.hb-r'), V = [...el.querySelectorAll('.hb-v>[data-view]')];
    const view = v => { cur = V.some(x => x.dataset.view === v) ? v : 'home'; nav.hidden = cur !== 'home'; row.hidden = cur === 'home'; V.forEach(x => x.hidden = x.dataset.view !== cur); if (cur !== 'home' && first[cur] && !done[cur]) { done[cur] = 1; Promise.resolve().then(first[cur]).catch(e => { done[cur] = 0; console.error(e) }) } };
    const go = v => { history.pushState({ hub: 1 }, '', v === 'home' ? base : `${base}?v=${v}`); view(v); scrollTo(0, 0) }, sync = () => { if (here()) view(new URLSearchParams(location.search).get('v') || 'home') };
    el.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go) });
    row.querySelector('.pbk').onclick = () => go('home'); addEventListener('popstate', sync);
    // a link to this page from anywhere: the menu, or one view if the link names it. The site router drops ?v=, so put it back
    document.addEventListener('click', e => { const a = e.target.closest?.(`a[href="${base}"],a[href^="${base}?v="]`); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; const v = new URL(a.href).searchParams.get('v') || 'home'; setTimeout(() => { history.replaceState(history.state, '', a.getAttribute('href')); view(v); scrollTo(0, 0) }, 0) });
    H[id] = { go, view, sync, get cur() { return cur } }; sync();
  };
  return { make, H };
})();

window.TOOLS = (() => {
  let T, $; const J = f => fetch(f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(f); return r.json() });
  const P0 = x => Math.round(x * 100) + '%', P1 = x => (x * 100).toFixed(1) + '%', of = ([a, b]) => `${a} of ${b}`, rate = ([a, b]) => b ? P0(a / b) : 'none yet', add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const seg = (e, opts, now, go) => { e.querySelectorAll('button').forEach(b => b.remove()); for (const [v, t] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.ariaPressed = v === now(); b.onclick = () => { go(v); seg(e, opts, now, go) }; e.append(b) } };
  const bar = (n, x, c, lab) => `<div class="opt w3"><span>${n}</span><span><i class="${c}" style="width:${Math.max(.8, x * 100)}%"></i></span><b>${P0(x)}</b>${lab ? `<span class="mut sm">${lab}</span>` : ''}</div>`;
  // what a margin means late, for the team that just scored
  const means = n => n <= -17 ? 'three scores behind' : n <= -9 ? 'two scores behind' : n === -8 ? 'a touchdown and a 2 only ties it' : n === -7 ? 'a touchdown and a kick ties it' : n <= -4 ? 'a field goal is not enough' : n === -3 ? 'a field goal ties it' : n < 0 ? 'a field goal wins it' : n === 0 ? 'tied' : n < 3 ? 'a field goal still beats you' : n === 3 ? 'a field goal ties it' : n < 6 ? 'a field goal cannot catch you' : n === 6 ? 'a touchdown and a kick beats you' : n === 7 ? 'a touchdown and a kick only ties it' : n === 8 ? 'they need a touchdown and a 2 just to tie' : n <= 16 ? 'they need two scores' : 'they need three scores';
  const sc = n => T.cap(T.sc(n));

  /* ---------- 2-point tries ---------- */
  let D; const data = () => D ??= J('twopt.json').catch(e => { D = null; throw e });
  const c = { sd: null, q: 4, t: 480, sp: 0, out: true, p: null };
  const game = () => window.ENGINE.game({ spread: c.sp, total: 45, home: .5, outdoors: c.out, recv2h: false, pt: 3, dt: 3, a: { b: 1 } });
  let sync = [];
  function calc() {
    const box = $('tp-out'), on = c.sd != null; $('tp-ctl').hidden = $('tp-out').hidden = !on; $('tp-ask').hidden = on; if (!on) return;
    const r = game().two({ q: c.q, t: c.t, sd: c.sd }), own = c.p != null, p = own ? c.p / 100 : r.c2, go2 = own ? p * r.w2 + (1 - p) * r.w0 : r.go2, e = go2 - r.go1, need = (r.go1 - r.w0) / (r.w2 - r.w0), a = Math.abs(e), over = Math.max(go2, r.go1);
    $('tp-p-o').textContent = Math.round(p * 100) + '%' + (own ? '' : ', our estimate'); $('tp-p').value = Math.round(p * 100); $('tp-p-r').hidden = !own;
    const far = over > .98 || over < .02;
    box.innerHTML = `<p class="mut">Our model ${a < .02 ? 'calls it' : 'suggests'} ${window.INFO.at('try2')}</p><p class="big">${far && a < .01 ? 'Barely matters' : a < .0025 ? 'Even' : a < .01 ? 'Toss-up' : a < .02 ? e > 0 ? 'Leans go for 2' : 'Leans kick' : e > 0 ? 'Go for 2' : 'Kick it'}</p><p>${a < .0025 ? 'Both choices leave about the same chance to win.' : `${e > 0 ? 'Going for 2' : 'Kicking'} is better by ${(a * 100).toFixed(1)}% of win chance.`}${far ? ` ${over > .5 ? 'Big lead' : 'Long shot'} either way.` : ''}</p>` +
      [['Go for 2', go2, 'go'], ['Kick', r.go1, 'fg']].map(([n, x, k]) => `<div class="opt"><span>${n}</span><span><i class="${k}" style="width:${Math.max(1, x * 100)}%"></i></span><b>${P1(x)}</b></div>`).join('') +
      `<div class="sx"><table class="tb tp3"><thead><tr><th scope="col">What happens</th><th scope="col">Score</th><th scope="col">Chance to win</th></tr></thead><tbody>${[['The 2 works', 2, r.w2], ['The kick is good', 1, r.w1], ['No points', 0, r.w0]].map(([n, k, w]) => `<tr><th scope="row">${n}<span class="mut sm">${T.cap(means(c.sd + k))}</span></th><td>${sc(c.sd + k)}</td><td>${P1(w)}</td></tr>`).join('')}</tbody></table></div>` +
      `<p class="gap">${need > 0 && need < 1 ? `Going for 2 has to work <b>${P0(need)}</b> of the time to be the better choice ${window.INFO.at('even')}. ${own ? 'You set it at' : 'We expect'} <b>${P0(p)}</b>. The kick is good ${P0(r.c1)} of the time.` : need >= 1 ? 'Even a sure 2 would not beat the kick here.' : 'Any chance at 2 beats the kick here.'}</p>`;
    $('tp-now').textContent = `${sc(c.sd)} after the touchdown, ${T.mmss(c.t)} left in the ${['1st', '2nd', '3rd', '4th'][c.q - 1]}`;
  }
  const setScore = v => { c.sd = v; sync.forEach(f => f()); calc() };
  const PRE = [[-8, 'Down 8'], [-5, 'Down 5'], [-4, 'Down 4'], [-2, 'Down 2'], [-1, 'Down 1'], [0, 'Tied'], [1, 'Up 1'], [5, 'Up 5'], [6, 'Up 6'], ['x', 'Another score']];
  function initCalc() {
    for (const [v, t] of PRE) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { setScore(v === 'x' ? 3 : v); if (v === 'x') $('tp-s').focus() }; $('tp-pre').append(b) }
    const sl = (id, k, lab) => { const e = $(id), o = $(id + '-o'), set = () => { e.value = c[k] ?? 0; o.textContent = lab(c[k] ?? 0) }; e.oninput = () => { c[k] = +e.value; set(); calc() }; set(); return set };
    sync = [sl('tp-s', 'sd', sc), sl('tp-t', 't', T.mmss), sl('tp-sp', 'sp', v => v === 0 ? 'Even' : (v > 0 ? 'Favored by ' : 'Underdog by ') + Math.abs(v))]; const q = () => seg($('tp-q'), [[1, '1'], [2, '2'], [3, '3'], [4, '4']], () => c.q, v => { c.q = v; calc() }); sync.push(q); q();
    seg($('tp-o'), [[true, 'Outdoors'], [false, 'Indoors']], () => c.out, v => { c.out = v; calc() });
    $('tp-p').oninput = e => { c.p = +e.target.value; calc() }; $('tp-p-r').onclick = () => { c.p = null; calc() }; $('tp-new').onclick = () => { c.sd = null; c.p = null; calc() }; calc();
  }
  async function initChart() {
    const t = await J('two.json'), k = v => v >= 2 ? 'go' : v >= 1 ? 't2' : v >= .25 ? 't1' : v > -.25 ? 'ev' : 'fg', lab = v => v >= .25 ? '+' + v.toFixed(1) : v > -.25 ? 'even' : '\u2212' + Math.abs(v).toFixed(1);
    const C = ['1st half', 'Q3', 'Q4 to 10:00', 'Q4 to 5:00', 'Q4 to 2:00', 'Last 2:00'], AT = [[2, 600], [3, 450], [4, 750], [4, 450], [4, 210], [4, 60]];
    $('tp-g').innerHTML = `<table class="g2"><thead><tr><th scope="col">Score</th>${C.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: 25 }, (_, i) => i - 12).map(s => `<tr data-s="${s}"><th scope="row"><button type="button" data-i="3">${sc(s)}</button></th>${t.rows[s].map((v, i) => `<td class="${k(v)}" data-i="${i}">${lab(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    $('tp-g').onclick = e => { const x = e.target.closest('[data-i]'); if (!x) return; [c.q, c.t] = AT[+x.dataset.i]; c.p = null; c.sp = 0; window.HUB.H.twopt.go('calc'); setTimeout(() => setScore(+x.closest('tr').dataset.s), 0) };
  }
  const ROW = r => ({ w: r[0], tm: r[1], op: r[2], g: r[3], q: r[4], t: r[5], sd: r[6], go: !!r[7], ok: !!r[8], e: r[9] / 100, wp: r[10] / 100, ty: r[11], a: r[12], b: r[13], c: r[14] }), TY = ['a pass', 'a run by a back', 'a run by the quarterback'];
  const wk = w => w > 18 ? T.PO[w] || 'Playoffs' : 'Week ' + w, link = r => `/two-point?call=${r.w}-${r.tm}-${r.q}-${r.t}-2`, spotOf = r => `${sc(r.sd)}, ${T.mmss(r.t)} left in the ${['1st', '2nd', '3rd', '4th'][r.q - 1]}`;
  const word = r => { const a = Math.abs(r.e), m = r.go === r.e > 0; return a < .01 ? 'Toss-up' : m ? a < .02 ? 'Our model leans the same way' : 'Our model agrees' : a < .02 ? 'Our model leans the other way' : 'Our model disagrees' };
  const li = r => `<li><a href="${link(r)}"><b>${T.esc(r.tm)}: ${r.go ? 'went for 2' : 'kicked'}${r.ok ? r.go ? ', good' : '' : r.go ? ', no good' : ', missed'}</b><span class="mut">${wk(r.w)}, ${T.esc(r.g)}. ${T.esc(spotOf(r))}</span><span class="sm">${word(r)}${Math.abs(r.e) >= .01 ? `, ${r.e > 0 ? 'going' : 'kicking'} by ${(Math.abs(r.e) * 100).toFixed(1)}%` : ''}</span></a></li>`;
  // the quiz: real tries that took thought, newest first
  let Q, qi = 0; const score = [0, 0];
  async function initQuiz() {
    const d = await data(); Q = d.rows.map(ROW).filter(r => Math.abs(r.e) >= .005 && Math.abs(r.e) < .1 && r.wp > .04 && r.wp < .96).sort((a, b) => b.w - a.w || a.g.localeCompare(b.g) || a.q - b.q || b.t - a.t); quiz();
  }
  function quiz() {
    const r = Q[qi % Q.length], B = $('tp-qz'); B.innerHTML = `<p class="mut">${wk(r.w)}, ${T.esc(r.g)}. ${qi % Q.length + 1} of ${Q.length}</p><p class="big">${T.esc(r.tm)} ${r.sd === 0 ? 'ties it' : r.sd > 0 ? `leads by ${r.sd}` : `trails by ${-r.sd}`} after a touchdown</p><p>${T.mmss(r.t)} left in the ${['1st', '2nd', '3rd', '4th'][r.q - 1]} quarter. A kick makes it ${T.sc(r.sd + 1)}. A 2 makes it ${T.sc(r.sd + 2)}.</p><div class="seg pk2"><button type="button" data-p="1">Go for 2<span>${T.cap(means(r.sd + 2))}</span></button><button type="button" data-p="0">Kick it<span>${T.cap(means(r.sd + 1))}</span></button></div><p><button type="button" class="ln" data-p="s">Skip this one</button></p>`;
    B.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { if (b.dataset.p === 's') { qi++; return quiz() } const p = b.dataset.p === '1', a = Math.abs(r.e), m = p === r.e > 0; if (a >= .01) { score[1]++; if (m) score[0]++ }
      const two = r.e > 0 ? r.wp : r.wp + r.e, kick = r.e > 0 ? r.wp - r.e : r.wp;
      B.innerHTML = `<p class="mut">${wk(r.w)}, ${T.esc(r.g)}. ${T.esc(r.tm)}, ${T.esc(T.sc(r.sd))}, ${T.mmss(r.t)} left in the ${['1st', '2nd', '3rd', '4th'][r.q - 1]}</p><p class="big">${a < .01 ? 'A toss-up. Either is fine' : m ? 'Our model agrees with you' : 'Our model leans the other way'}</p>${[['Go for 2', two, 'go'], ['Kick', kick, 'fg']].map(([n, x, k]) => `<div class="opt"><span>${n}</span><span><i class="${k}" style="width:${Math.max(1, x * 100)}%"></i></span><b>${P1(x)}</b></div>`).join('')}<p>You picked ${p ? 'going for 2' : 'the kick'}. <b>${T.esc(r.c)} ${r.go ? `went for 2 with ${TY[r.ty] || 'a try'}, and it ${r.ok ? 'worked' : 'failed'}` : `kicked, and it was ${r.ok ? 'good' : 'no good'}`}.</b>${r.a == null ? '' : ` ${T.esc(r.tm)} ${r.a > r.b ? 'won' : r.a < r.b ? 'lost' : 'tied'} ${Math.max(r.a, r.b)}-${Math.min(r.a, r.b)}.`}</p><div class="seg"><button type="button" class="pri">Next one</button><a href="${link(r)}">See the full call</a></div>${score[1] ? `<p class="mut sm">You have matched our model on ${of(score)}, toss-ups left out. This is practice, so it is not added to Your picks.</p>` : ''}`;
      B.querySelector('.pri').onclick = () => { qi++; quiz() } });
  }
  const f = { k: 'go', tm: '' };
  async function initSeason() {
    const d = await data(), R = d.rows.map(ROW), S = $('tp-tm'); S.innerHTML = '<option value="">All teams</option>' + [...new Set(R.map(r => r.tm))].sort().map(t => `<option>${T.esc(t)}</option>`).join('');
    $('tp-sn').innerHTML = `Teams have scored ${d.n.toLocaleString('en-US')} touchdowns with a choice to make. They went for 2 on <b>${d.now[1]}</b> of them and made <b>${d.now[0]}</b> (${rate(d.now)}). The kick was good ${rate(d.xp)} of the time.`;
    const draw = () => { const a = R.filter(r => (!f.tm || r.tm === f.tm) && (f.k === 'go' ? r.go : f.k === 'miss' ? !r.go && r.e >= .01 : f.k === 'against' ? r.go && r.e <= -.01 : true)).sort((x, y) => f.k === 'miss' || f.k === 'against' ? Math.abs(y.e) - Math.abs(x.e) : y.w - x.w || x.g.localeCompare(y.g)); $('tp-n').textContent = a.length ? `${a.length} ${a.length === 1 ? 'try' : 'tries'}. Tap one for the full call.` : 'None this season.'; $('tp-l').innerHTML = a.map(li).join('') };
    seg($('tp-f'), [['go', 'Went for 2'], ['miss', 'Kicked, and our model leaned 2'], ['against', 'Went, and our model leaned kick']], () => f.k, v => { f.k = v; draw() }); S.onchange = () => { f.tm = S.value; draw() }; draw();
  }
  async function initWorks() {
    await window.TRIES.views.works(); const YR = window.TRIES.years();
    const d = await data(), Y = Object.entries(d.hist.years);
    const rows = [...Y.map(([y, v]) => [y, ...YR[y], v[2], v[3]]), [d.season, ...d.now, d.xp[1], d.xp[0]]];
    $('tp-yr').innerHTML = `<div class="sx"><table class="tb"><thead><tr><th scope="col">Season</th><th scope="col">Went for 2</th><th scope="col">Made it</th><th scope="col">Kick good</th></tr></thead><tbody>${rows.reverse().map(([y, m, n, k, g]) => `<tr><th scope="row">${y}${y === d.season ? ' so far' : ''}</th><td>${(n / (n + k) * 100).toFixed(1)}%<span class="mut sm">${n} of ${n + k}</span></td><td>${P0(m / n)}<span class="mut sm">${m} of ${n}</span></td><td>${P0(g / k)}</td></tr>`).join('')}</tbody></table></div><p class="mut sm gap">Playoffs are included in finished seasons. One season is only 90 to 160 tries, so a swing of 5% either way is normal luck.</p>`;
  }
  async function initAwk() {
    const d = await data(), row = s => { const x = d.same[s]; return `<tr><th scope="row"><button type="button" class="ln" data-s="${s}">${sc(s)}</button></th><td>${sc(s + 1)}<span class="mut sm">${T.cap(means(s + 1))}</span></td><td>${sc(s + 2)}<span class="mut sm">${T.cap(means(s + 2))}</span></td><td><b>${rate(x)}</b><span class="mut sm">${of(x)}</span></td></tr>` };
    const tb = a => `<div class="sx"><table class="tb awk"><thead><tr><th scope="col">After the touchdown</th><th scope="col">Kick makes it</th><th scope="col">A 2 makes it</th><th scope="col">Coaches went</th></tr></thead><tbody>${a.map(row).join('')}</tbody></table></div>`;
    $('tp-aw').innerHTML = `<h4>The kick leaves you somewhere awkward</h4><p>Coaches go for 2 most of the time here.</p>${tb([5, 1, -2, -5])}<h4>The kick gets you somewhere familiar</h4><p>Going for 2 helps about as much in these spots, but coaches almost always kick.</p>${tb([-1, -8, 6, -4, 3])}<p class="mut sm gap">Only tries where our model favors going for 2 by 1 to 3%, in games still in doubt, since 2015. Tap a score to try it yourself.</p>`;
    $('tp-aw').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { c.q = 4; c.t = 480; c.p = null; window.HUB.H.twopt.go('calc'); setTimeout(() => setScore(+b.dataset.s), 0) } };
  }

  /* ---------- overtime, one step at a time ---------- */
  let G; const games = () => G ??= J('otgames.json').catch(e => { G = null; throw e });
  const RES = { 'Turnover on downs': 'was stopped on 4th down', 'Missed field goal': 'missed a field goal', 'End of half': 'ran out of time', 'Touchdown': 'scored a touchdown', 'Field goal': 'kicked a field goal', 'Punt': 'punted', 'Turnover': 'turned it over', 'Safety': 'gave up a safety' }, did = r => RES[r] || r.toLowerCase();
  const win = g => g.win === 'first' ? g.f : g.win === 'second' ? g.s : null;
  const story = g => { const w = win(g), d = g.d.map(([m, r], i) => `<li><b>${i === 0 ? 'First drive' : i === 1 ? 'The answer' : 'Next score wins'}</b><span>${T.esc(m)} ${did(r)}${g.two && i === g.d.map(x => x[0]).lastIndexOf(g.two[0]) ? `, then went for 2 and ${g.two[1] ? 'made it' : 'missed'}` : ''}.</span></li>`).join(''); return `<li class="otg"><b>${T.esc(g.g)}</b> <span class="mut">${g.y} ${T.PO[g.w] ? T.PO[g.w].toLowerCase() : 'week ' + g.w}</span><ol>${d}</ol><p>${w ? `<b>${T.esc(w)} won</b>` : '<b>It ended tied</b>'}, ${Math.max(...g.fin)}-${Math.min(...g.fin)}.</p></li>` };
  const ev = o => { try { return window.MORE._.otEval({ r: 'reg', t: 420, sp: 0, ...o }) } catch { return null } };
  const ex = (o, t) => { const r = ev(o); if (!r) return ''; const k = Math.max(r.fg, r.punt ?? 0), a = Math.abs(r.edge); return `<div class="pq"><p class="mut">For example, ${t}</p><p><b>${a < .01 ? 'A toss-up' : r.edge > 0 ? a < .02 ? 'Leans go' : 'Go for it' : T.NAME[r.best]}.</b></p>${[['Go', r.go, 'go'], [r.punt != null && r.punt > r.fg ? 'Punt' : 'Field goal', k, r.punt != null && r.punt > r.fg ? 'punt' : 'fg']].map(([n, x, c]) => `<div class="opt"><span>${n}</span><span><i class="${c}" style="width:${Math.max(1, x * 100)}%"></i></span><b>${P1(x)}</b></div>`).join('')}<p><button type="button" class="ln" data-ot="${o.s}">Change this situation</button></p></div>` };
  let step = 1, ans = 'TD';
  async function walk() {
    const g = await games(), B = $('ow'), n = (f, h) => [g.filter(x => f(x) && (!h || h(x))).length, g.filter(f).length], d1 = x => x.d[0][1], d2 = x => x.d[1]?.[1], none = x => d1(x) !== 'Touchdown' && d1(x) !== 'Field goal', c1 = k => g.filter(x => d1(x) === k).length, W = f => [f.filter(x => x.win === 'first').length, f.filter(x => x.win === 'second').length, f.filter(x => x.win === 'tie').length];
    const say = ([a, b, t]) => `the first team won ${a}, the second team won ${b || 'none'}${t ? ` and ${t} ended tied` : ''}`;
    const S = { 1: () => { const w = W(g); return ['Take the ball or kick off?', `<p class="big">Take it, by a little</p><p>Both teams are promised the ball, so it is not about getting the only chance. If both drives end the same way, the team that went first is <b>also first in line when the next score wins</b>.</p><p class="gap">Kicking has a real case too. The second team always knows exactly what it needs, so it knows when to use all four downs.</p><p class="gap"><b>So far, in ${g.length} games:</b> ${say(w)}. That is too few games to prove it.</p><p class="gap"><button type="button" class="ln" data-go="coin">See how team strength changes it</button></p>`] },
      2: () => ['The first drive', `<p class="big">A field goal does not win it</p><p>The other team still gets the ball, and now it only needs a field goal to tie or a touchdown to win. So touchdowns are worth more than usual here.</p><p class="gap"><b>What first drives have done:</b> ${[['Touchdown', 'touchdown'], ['Field goal', 'field goal'], ['Punt', 'punt']].map(([k, t]) => `${c1(k)} ${t}${c1(k) === 1 ? '' : 's'}`).join(', ')}, and ${g.length - c1('Touchdown') - c1('Field goal') - c1('Punt')} that ended in a turnover, a miss or a stop on 4th down.</p>${ex({ s: 0, d: 2, yl: 20 }, 'it is 4th & 2 at their 20, tied, on the first drive.')}`],
      3: () => { const o = { TD: ['TD', () => { const f = g.filter(x => d1(x) === 'Touchdown'), t = f.filter(x => d2(x) === 'Touchdown'), two = t.filter(x => x.two); return `<p class="big">Touchdown or lose</p><p>There is no punting and no field goal. Every 4th down is a go.</p><p class="gap"><b>If you do score, our model suggests going for 2 and the win.</b> That is worth 51.8%, against 44.8% for a kick that ties it, because the other team would get the ball next with any score winning.</p><p class="gap"><b>So far:</b> the second team answered with its own touchdown ${of([t.length, f.length])} times. It went for 2 ${two.length === t.length ? `all ${t.length}` : of([two.length, t.length])} times and made it ${two.filter(x => x.two[1]).length === 1 ? 'once' : two.filter(x => x.two[1]).length + ' times'}.</p><p class="gap"><button type="button" class="ln" data-go="after">More on the try after a touchdown</button></p>` }],
        FG: ['FG', () => { const f = g.filter(x => d1(x) === 'Field goal'); return `<p class="big">A tie is not a win</p><p>A field goal keeps you alive, but it gives the ball back with any score winning. A touchdown ends it. A punt loses, so you always have four downs.</p><p class="gap"><b>So far, in ${f.length} games:</b> ${say(W(f))}.</p>${ex({ s: 2, d: 2, yl: 20 }, 'it is 4th & 2 at their 20, down 3.')}` }],
        NO: ['NO', () => { const f = g.filter(none); return `<p class="big">A field goal is enough</p><p>They came up empty, so now a field goal is as good as a touchdown. Get in range and kick it.</p><p class="gap"><b>So far, in ${f.length} games:</b> ${say(W(f))}. The second team won on that very next drive ${f.filter(x => x.d.length === 2 && x.win === 'second').length} times.</p>${ex({ s: 1, d: 2, yl: 20 }, 'it is 4th & 2 at their 20, tied.')}` }] }; return ['The answer', `<p>The second team knows what it needs. What did the first team do?</p><div class="seg" id="ow-a"></div>${o[ans][1]()}`] },
      4: () => { const f = g.filter(x => x.d.length > 2 ); return ['Next score wins', `<p class="big">Any score wins it</p><p>Both teams have had the ball and it is still tied. From here any score ends it, so the job is to reach field goal range, and field position matters more.</p><p class="gap"><b>So far:</b> ${of([f.length, g.length])} games got this far. In those, ${say(W(f))}.</p>${ex({ s: 1, d: 3, yl: 28 }, 'it is 4th & 3 at their 28, tied.')}`] } };
    const [h, b] = S[step](), N = ['The toss', 'First drive', 'The answer', 'Next score']; B.innerHTML = `<ol class="stp">${N.map((t, i) => `<li><button type="button" data-st="${i + 1}" ${step === i + 1 ? 'aria-current="step"' : ''}><b>${i + 1}</b> ${t}</button></li>`).join('')}</ol><div class="stb"><h4>${h}</h4>${b}</div><div class="seg gap">${step > 1 ? `<button type="button" data-st="${step - 1}">Back</button>` : ''}${step < 4 ? `<button type="button" class="pri" data-st="${step + 1}">Next: ${N[step].toLowerCase()}</button>` : '<button type="button" class="pri" data-go="games">See the real games</button>'}</div>`;
    if (step === 3) seg($('ow-a'), [['TD', 'A touchdown'], ['FG', 'A field goal'], ['NO', 'Nothing']], () => ans, v => { ans = v; walk() });
  }
  async function initWalk() {
    $('ow').onclick = e => { const b = e.target.closest('[data-st]'); if (b) { step = +b.dataset.st; walk(); $('ow').scrollIntoView({ block: 'nearest' }); return } const o = e.target.closest('[data-ot]'); if (o) { window.HUB.H.overtime.go('calc'); $('ov-s').querySelectorAll('button')[{ 0: 0, 2: 1, 1: 2 }[+o.dataset.ot]]?.click() } };
    await walk(); for (let i = 0; i < 40 && !ev({ s: 0, d: 2, yl: 20 }); i++) await new Promise(r => setTimeout(r, 200)); walk();
  }
  let gf = 'all'; async function initGames() {
    const g = [...await games()].reverse(), draw = () => { const a = g.filter(x => gf === 'all' || (gf === 'td' ? x.d[0][1] === 'Touchdown' : gf === 'long' ? x.d.length > 2 : x.win === gf)); $('og-n').textContent = `${a.length} game${a.length === 1 ? '' : 's'}, newest first.`; $('og-l').innerHTML = a.map(story).join('') };
    seg($('og-f'), [['all', 'All'], ['first', 'First team won'], ['second', 'Second team won'], ['tie', 'Tied'], ['td', 'Opened with a touchdown'], ['long', 'Went past two drives']], () => gf, v => { gf = v; draw() }); draw();
  }

  /* ---------- before halftime, the whole picture ---------- */
  let hk = 'net'; async function initHalf() {
    const D = await J('half.json'), X = [[91, 120, '2:00 to 1:31'], [61, 90, '1:30 to 1:01'], [31, 60, '1:00 to 0:31'], [5, 30, '0:30 or less']], Y = [[81, 99, 'Inside own 20'], [66, 80, 'Own 20 to 34'], [50, 65, 'Own 35 to midfield'], [30, 49, 'Their 49 to 30']];
    const cell = (x, y) => { const a = D.filter(d => d[0] >= x[0] && d[0] <= x[1] && d[1] >= y[0] && d[1] <= y[1]), t = a.filter(d => !d[6]), n = t.length, s = i => t.reduce((p, d) => p + d[i], 0) / n; return { n, all: a.length, net: s(5) - s(4), own: t.filter(d => d[3] > 0).length / n, opp: t.filter(d => d[4] > 0).length / n } };
    const draw = () => { $('hc-t').innerHTML = `<div class="sx"><table class="g2 hc"><thead><tr><th scope="col">Drive starts</th>${X.map(x => `<th scope="col">${x[2]}</th>`).join('')}</tr></thead><tbody>${Y.map(y => `<tr><th scope="row">${y[2]}</th>${X.map(x => { const q = cell(x, y); if (q.n < 25) return `<td class="ev">Too few<small>${q.n} drives</small></td>`; const v = q[hk], k = hk === 'net' ? v >= 1 ? 'go' : v >= .5 ? 't2' : v >= .15 ? 't1' : v > -.15 ? 'ev' : 'fg' : hk === 'own' ? v >= .4 ? 'go' : v >= .25 ? 't2' : v >= .1 ? 't1' : 'ev' : v >= .1 ? 'fg' : v >= .05 ? 't1' : 'ev'; return `<td class="${k}">${hk === 'net' ? (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(1) : P0(v)}<small>${q.n} drives</small></td>` }).join('')}</tr>`).join('')}</tbody></table></div>`; $('hc-s').textContent = { net: 'Points scored before halftime, minus points given up. Above zero means trying has paid off.', own: 'How often the drive ended in points.', opp: 'How often the other team scored before halftime instead.' }[hk] };
    seg($('hc-k'), [['net', 'Net points'], ['own', 'They scored'], ['opp', 'It backfired']], () => hk, v => { hk = v; draw() }); draw();
  }
  /* ---------- after a stop before halftime: use a timeout or let it run? ---------- */
  const hs = { end: 80, py: 62, sd: 0, to: 3, dto: 3, recv: 0, spread: 0 };
  async function initStop() {
    const draw = () => { const o = { ...hs, total: 45, home: .5, out: 1 }, c = window.HALF.choose(o), f = x => x && { any: x.any, opp: x.opp, t: x.t, to: x.to, v: x.v }; $('hs-out').innerHTML = `<p class="mut">Our model suggests</p>` + window.BURNS.half({ A: c.A, B: c.B, use: f(c.use), wait: f(c.wait), sit: c.sit, yl: c.yl, n: hs.to, m: hs.dto, recv: hs.recv, t: hs.end }, 'Your team', 'The other team', T) };
    const sl = (id, k, lab) => { const e = $(id), o = $(id + '-o'), set = () => { e.value = hs[k]; o.textContent = lab(hs[k]) }; e.oninput = () => { hs[k] = +e.value; set(); draw() }; set(); return set };
    const S = [sl('hs-t', 'end', T.mmss), sl('hs-y', 'py', v => v === 50 ? 'Midfield' : v > 50 ? 'Their own ' + (100 - v) : 'Your ' + v), sl('hs-s', 'sd', sc), sl('hs-sp', 'spread', v => v === 0 ? 'Even' : (v > 0 ? 'Favored by ' : 'Underdog by ') + Math.abs(v))], G = () => { seg($('hs-to'), [[1, 1], [2, 2], [3, 3]], () => hs.to, v => { hs.to = v; draw() }); seg($('hs-dt'), [[0, 0], [1, 1], [2, 2], [3, 3]], () => hs.dto, v => { hs.dto = v; draw() }); seg($('hs-r'), [[1, 'You'], [0, 'Them']], () => hs.recv, v => { hs.recv = v; draw() }) }; G();
    for (const [t, o] of [['1:25, tied, both teams have 3', {}], ['1:25, they have none left', { end: 85, dto: 0 }], ['0:50, you have one left', { end: 50, to: 1 }], ['1:45, down 7', { end: 105, sd: -7 }], ['1:10, underdog by 7', { end: 70, spread: -7 }]]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { Object.assign(hs, { end: 85, py: 62, sd: 0, to: 3, dto: 3, recv: 0, spread: 0 }, o); S.forEach(f => f()); G(); draw() }; $('hs-p').append(b) }
    const H = await J('halfclock.json'); $('hs-n').innerHTML = `Since ${H.since}, a defense got a stop with 1:05 to 1:59 left before halftime, had a timeout, and forced a punt <b>${H.n} times</b>. It let 25 seconds or more run only <b>${H.let}</b> times, through Christmas 2026.`;
    $('hs-l').innerHTML = H.list.map(x => { const e = x.A - x.B; return `<li><b>${T.mmss(x.end)}</b><span>${T.esc(x.tm)} against ${T.esc(x.op)}, ${x.y} ${T.PO[x.w] && x.w > (x.y >= 2021 ? 18 : 17) ? T.PO[x.y >= 2021 ? x.w : x.w + 1].toLowerCase() : 'week ' + x.w}<br><span class="mut sm">${sc(x.sd)}, ${x.to} timeout${x.to === 1 ? '' : 's'} left, ${T.esc(x.op)} had ${x.dto}. Let ${x.end - x.next} seconds run</span></span><b>${Math.abs(e) < .01 ? 'Toss-up' : e > 0 ? 'Leans timeout' : 'Leans let it run'}</b></li>` }).join('');
  }
  const safe = (id, f) => async () => { try { await f() } catch (e) { const x = $(id); if (x) x.textContent = 'This did not load. Refresh to try again.'; throw e } };
  return {
    init(t) { T = t; $ = t.$;
      window.HUB.make('twopt', '/two-point', '2-point tries', { calc: initCalc, chart: safe('tp-g', initChart), quiz: safe('tp-qz', initQuiz), season: safe('tp-n', initSeason), works: safe('tk2-h', initWorks), big: safe('tb2-h', window.TRIES.views.big), missed: safe('tm2-h', window.TRIES.views.missed), awkward: safe('tp-aw', initAwk), coach: safe('th2-l', window.TRIES.views.coach) });
      window.HUB.make('overtime', '/overtime', 'Overtime', { walk: safe('ow', initWalk), games: safe('og-n', initGames) });
      window.HUB.make('clock', '/end-of-half', 'End of half', { stop: safe('hs-out', initStop), chart: safe('hc-t', initHalf) }) }
  };
})();
