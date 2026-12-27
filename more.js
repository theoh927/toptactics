// Overtime, closing out a half, worst calls, league averages and the decision tree.
// `T` is the small set of helpers the main page passes in.
window.MORE = (() => {
  let T, $, NW;
  const P0 = x => Math.round(x * 100) + '%', P1 = x => (x * 100).toFixed(1) + '%', pts = x => Math.abs(x * 100).toFixed(1);
  const get = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r });
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const seg = (id, opts, now, go) => { $(id).querySelectorAll('button').forEach(b => b.remove()); for (const [v, t] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.ariaPressed = v === now(); b.onclick = () => { go(v); seg(id, opts, now, go) }; $(id).append(b) } };
  const slide = (id, st, key, fn, lab) => { const e = $(id), o = $(id + '-o'); const set = () => { e.value = st[key]; o.textContent = lab(st[key]) }; e.oninput = () => { st[key] = +e.value; set(); fn() }; set(); return set };

  /* ---------- decision tree ---------- */
  // rows: [{k, name, wp, out: [[label, chance, wp], ...]}]. Branch thickness is the chance of each result
  function treeSVG(rows, best) {
    const H = 112, top = 30, h = top + rows.length * H, C = { go: 'var(--go)', two: 'var(--go)', fg: 'var(--fg)', kick: 'var(--fg)', punt: 'var(--punt)' };
    let s = `<svg class="tree" viewBox="-3 0 386 ${h}" role="img" aria-label="${rows.map(r => `${r.name}: ${r.out.map(([l, p, w]) => `${l} ${P0(p)}, then a ${P0(w)} chance to win`).join('; ')}. Overall ${P1(r.wp)}.`).join(' ')}"><g class="hd"><text x="46" y="16">Choice</text><text x="205" y="16">What can happen</text><text x="334" y="16">Win chance</text></g>`;
    rows.forEach((r, i) => {
      const y = top + i * H, m = y + 50, on = r.k === best, two = r.out.length > 1, ys = two ? [y + 4, y + 54] : [y + 29];
      s += r.out.map(([, p], j) => { const c = ys[j] + 21, w = Math.max(1.5, p * 11); return `<path d="M92 ${m}C112 ${m} 108 ${c} 130 ${c}M280 ${c}C298 ${c} 292 ${m} 306 ${m}" fill="none" stroke="${C[r.k]}" stroke-width="${w}" opacity="${on ? .95 : .45}"/>` }).join('');
      s += `<rect x="0" y="${m - 25}" width="92" height="50" rx="5" class="${on ? 'on' : ''}" ${on ? `style="stroke:${C[r.k]}"` : ''}/><text x="46" y="${m + 6}" class="ch">${r.name}</text>`;
      r.out.forEach(([l, p, w], j) => { const Y = ys[j]; s += `<rect x="130" y="${Y}" width="150" height="42" rx="4"/><text x="205" y="${Y + 18}" class="a">${l}${two ? ' ' + P0(p) : ''}</text><text x="205" y="${Y + 35}" class="b">then win ${P0(w)}</text>` });
      s += `<circle cx="342" cy="${m}" r="35" ${on ? `style="stroke:${C[r.k]};stroke-width:5"` : ''}/><text x="342" y="${m + 8}" class="t">${P0(r.wp)}</text>`;
    });
    return s + '</svg>';
  }
  function treeOf(r, four) {
    if (!four) return treeSVG([{ k: 'two', name: 'Go for 2', wp: r.go2, out: [['Good', r.c2, r.w2], ['No good', 1 - r.c2, r.w0]] }, { k: 'kick', name: 'Kick', wp: r.go1, out: [['Good', r.c1, r.w1], ['Missed', 1 - r.c1, r.w0]] }], r.best);
    const a = [{ k: 'go', name: 'Go for it', wp: r.go, out: [['Works', r.pc, r.succ], ['Stopped', 1 - r.pc, r.fail]] }];
    if (r.fp > .1) a.push({ k: 'fg', name: 'Field goal', wp: r.fg, out: [['Good', r.fp, r.make], ['Missed', 1 - r.fp, r.miss]] });
    if (r.punt != null) a.push({ k: 'punt', name: 'Punt', wp: r.punt, out: [['Other team\u2019s ball', 1, r.punt]] });
    return treeSVG(a, r.best);
  }

  /* ---------- overtime ---------- */
  const OY = [1, 2, 3, 4, 5, 6, 8, 10, ...Array.from({ length: 29 }, (_, i) => 13 + 3 * i)], OG = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15], OT = [540, 420, 300, 180, 90, 30];
  const COIN = { reg: [.395,.398,.405,.409,.415,.433,.437,.45,.464,.48,.503,.518,.54,.546,.546,.55,.554,.57,.587,.6,.621,.628,.646,.656,.668,.674,.68,.684,.686], post: [.36,.365,.372,.375,.383,.402,.408,.423,.44,.46,.485,.504,.528,.535,.535,.539,.544,.563,.583,.598,.621,.63,.649,.661,.674,.68,.685,.691,.694] };
  const FG0 = y => window.MODEL.fg['11'][y - 1] || 0, FG = y => window.ENGINE.longer(window.MODEL.fg['11'], y);
  let OB = null; const ot = { r: 'reg', s: 0, d: 2, yl: 45, t: 420, sp: 0 };
  const br = (a, x) => { // two nearest grid points and the weight of the second
    const up = a[0] < a[a.length - 1]; let i = 0; while (i < a.length - 2 && (up ? a[i + 1] < x : a[i + 1] > x)) i++;
    return [i, clamp((x - a[i]) / (a[i + 1] - a[i]), 0, 1)] };
  // the saved overtime numbers use the standard kick chances. A made kick is worth about what a 19-yard try is worth, so the extra chance on a long kick is priced against that
  const longFG = (fg, o) => { const p0 = FG0(o.yl), p = FG(o.yl); return p > p0 && p0 < 1 ? fg + (p - p0) * Math.max(0, otRaw({ ...o, yl: 1, d: 1 })[1] - fg) / (1 - p0) : fg };
  function otRaw(o) {
    const [gi, gw] = br(OG, Math.min(o.d, o.yl)), [yi, yw] = br(OY, clamp(o.yl, 1, 97)), [ti, tw] = o.r === 'post' ? [6, 0] : br(OT, o.t), [si, sw] = br([-7, 0, 7], o.sp), v = [0, 0, 0, 0], na = [0, 0, 0, 0];
    for (const [a, x] of [[0, 1 - gw], [1, gw]]) for (const [b, y] of [[0, 1 - yw], [1, yw]]) for (const [c, z] of [[0, 1 - tw], [1, tw]]) for (const [e, q] of [[0, 1 - sw], [1, sw]]) {
      const w = x * y * z * q; if (!w) continue;
      const i = ((((si + e) * 4 + o.s) * 7 + ti + c) * 37 + yi + b) * 12 + gi + a;
      for (let k = 0; k < 4; k++) { const n = OB[i * 4 + k]; if (n === 65535) na[k] = 1; else v[k] += w * n / 60000 }
    }
    return [...v, na[2]];
  }
  function otEval(o) {
    const [go, fg0, p, pc, np] = otRaw(o), fg = longFG(fg0, o), punt = np || o.yl < 31 ? null : p, kick = Math.max(fg, punt ?? -1), edge = go - kick;
    return { go, fg, punt, pc, fp: FG(o.yl), edge, best: edge > 0 ? 'go' : punt != null && punt > fg ? 'punt' : 'fg' };
  }
  const OS = [[0, 'First to have it'], [2, 'Second, down 3'], [1, 'Next score wins'], [4, 'Second, down a touchdown']];
  const OWHY = [
    'The other team is guaranteed the ball after this. A field goal does not end the game, and a stop gives them a chance to win with any score.',
    'Either the first team came up empty or both have had the ball and it is tied. Any score ends it, so with a makeable kick there is little reason to risk it.',
    'They have to answer. A field goal keeps the game going, a touchdown wins it, and a punt or a failed try loses it.',
    'Both teams have had the ball and it is still tied. The next score of any kind ends it.',
    ''];
  function overtime() {
    $('ov-t-w').hidden = ot.r === 'post';
    const must = ot.s === 4, box = $('ov-out'); $('ov-strips').hidden = must; $('ov-ctl').querySelectorAll('.x').forEach(e => e.hidden = must);
    if (must) { box.innerHTML = '<p class="big">Go for it, every time</p><p>There is no other choice. Punting or kicking a field goal ends the game with a loss.</p><p>If they score, our model suggests going for 2 and the win. See below.</p>'; return }
    if (!OB) { box.innerHTML = '<p class="mut">Loading the overtime numbers…</p>'; return }
    const r = otEval(ot), l = T.lvl(r.edge), opt = [['go', 'Go', r.go], ['fg', 'Field goal', r.fg], ['punt', 'Punt', r.punt]].filter(x => x[2] != null && !(x[0] === 'fg' && r.fp < .01));
    const head = l === 'go' ? 'Go for it' : l === 't2' ? 'Toss-up, leans go' : l === 't1' ? 'Toss-up' : T.NAME[r.best];
    box.innerHTML = `<p class="mut">${head.startsWith('Toss') ? 'Our model calls it a' : 'Our model suggests'} ${INFO.at('modelot')}</p><p class="big">${head}</p><p>${r.edge > 0 ? 'Going for it' : 'Kicking'} is better by ${pts(r.edge)} points of win probability ${INFO.at('pts')}.${Math.abs(r.edge) < .02 && r.edge <= 0 ? ' That is close.' : ''}</p>` +
      opt.map(([k, n, x]) => `<div class="opt"><span>${n}</span><span><i class="${k}" style="width:${Math.max(1, x * 100)}%"></i></span><b>${P1(x)}</b></div>`).join('') +
      `<p style="margin-top:14px">${OWHY[ot.s]}</p><p class="mut sm">Chance to convert: ${P0(r.pc)}.${r.fp > .01 ? ` Field goal from ${ot.yl + 18}: ${P0(r.fp)}.` : ''}</p>`;
    const cells = (id, vals, mk, lab, now) => $(id).replaceChildren(...vals.map(v => { const q = otEval({ ...ot, ...mk(v) }), c = T.lvl(q.edge), b = document.createElement('button'); b.type = 'button'; b.className = (c === 'kick' ? q.best : c) + (now(v) ? ' now' : ''); b.title = b.ariaLabel = `${lab(v)}: ${c === 'kick' ? T.NAME[q.best] : c === 'go' ? 'Go for it' : 'toss-up, going better'} by ${pts(q.edge)}`; b.onclick = () => { Object.assign(ot, mk(v)); oset.forEach(f => f()); overtime() }; return b }));
    const D = Array.from({ length: 10 }, (_, i) => i + 1).filter(d => d <= ot.yl), Y = Array.from({ length: 19 }, (_, i) => 95 - i * 5), ny = Y.reduce((b, y) => Math.abs(y - ot.yl) < Math.abs(b - ot.yl) ? y : b, 95);
    cells('ov-c1', D, v => ({ d: v }), v => '4th & ' + v, v => v === Math.min(ot.d, ot.yl)); cells('ov-c2', Y, v => ({ yl: v }), T.spot, v => v === ny);
    $('ov-c1x').innerHTML = `<span>4th & 1</span><span>4th & ${D.at(-1)}</span>`;
  }
  let oset = [];
  function coin() {
    const f = s => { const a = COIN[ot.r], i = clamp(s + 14, 0, 28); return a[i] }, s = +$('ov-f').value, take = f(s), kick = 1 - f(-s);
    $('ov-f-o').textContent = s === 0 ? 'Even' : (s > 0 ? 'Favored by ' : 'Underdog by ') + Math.abs(s);
    $('ov-coin').innerHTML = [['Take it first', take, 'go'], ['Kick off', kick, 'punt']].map(([n, x, k]) => `<div class="opt"><span>${n}</span><span><i class="${k}" style="width:${x * 100}%"></i></span><b>${P1(x)}</b></div>`).join('');
  }
  async function otGames() {
    const a = await get('otgames.json').then(r => r.json()), n = a.length, c = k => a.filter(g => g.win === k).length, t = a.filter(g => g.two), ok = t.filter(g => g.two[1]).length, td = a.filter(g => g.d[0][1] === 'Touchdown');
    $('ov-rec').innerHTML = `<b>What has happened so far:</b> in ${n} overtimes under these rules, the team with the ball first won ${c('first')}, the other team won ${c('second')}, and ${c('tie')} ended tied. That is too few games to settle it, but it points the same way.`;
    $('ov-two').innerHTML = `<b>So far:</b> the first team opened with a touchdown ${td.length} times. The other team answered with its own ${t.length} times and went for 2 and the win all ${t.length} times. It worked ${ok === 1 ? 'once' : ok + ' times'}.`;
    const R = { 'Turnover on downs': 'stopped on 4th down', 'Missed field goal': 'missed field goal', 'End of half': 'time ran out' };
    $('ov-list').innerHTML = [...a].reverse().map(g => `<li><b>${T.esc(g.g)}</b>, ${g.y} ${T.PO[g.w] ? T.PO[g.w].toLowerCase() : 'week ' + g.w}. ${g.d.map(([m, r]) => `${T.esc(m)} ${R[r] || r.toLowerCase()}`).join(', then ')}.${g.two ? ` ${T.esc(g.two[0])} went for 2: ${g.two[1] ? 'good' : 'no good'}.` : ''} <span class="mut">Final ${g.fin.join('-')}</span></li>`).join('');
  }
  function initOT() {
    const go = () => overtime();
    seg('ov-r', [['reg', 'Regular season'], ['post', 'Playoffs']], () => ot.r, v => { ot.r = v; go(); coin() }); seg('ov-s', OS, () => ot.s, v => { ot.s = v; if (v === 2 && ot.d > ot.yl) ot.d = ot.yl; go() });
    oset = [slide('ov-d', ot, 'd', go, v => v), slide('ov-y', ot, 'yl', go, v => T.cap(T.spot(v))), slide('ov-t', ot, 't', go, T.mmss), slide('ov-p', ot, 'sp', go, v => v === 0 ? 'Even' : (v > 0 ? 'Favored by ' : 'Underdog by ') + Math.abs(v))];
    $('ov-f').oninput = coin; coin(); overtime();
    get('ot.bin').then(r => r.arrayBuffer()).then(b => { OB = new Uint16Array(b); overtime() }).catch(() => { $('ov-out').innerHTML = '<p>The overtime numbers did not load. Refresh to try again.</p>' });
    otGames().catch(() => { $('ov-rec').textContent = '' });
  }

  /* ---------- closing out the game: 3rd down with a lead ---------- */
  const logis = x => 1 / (1 + Math.exp(-x)), CONV = { run: d => logis(.434 - 1.145 * Math.log(d)), pas: d => logis(1.038 - .839 * Math.log(d)) };
  const cl = { sd: 4, t: 150, pt: 3, dt: 2, d: 5, yl: 60 };
  function third(c) {
    const games = {}, G = dt => games[dt] ??= window.ENGINE.game({ spread: 0, total: 45, home: .5, outdoors: true, recv2h: false, pt: c.pt, dt, a: { b: 1 } }), Y = clamp(c.yl, 1, 98), d = Math.min(c.d, Y);
    // the clock after a play in bounds: they call time if they can and it helps them, otherwise about 40 seconds run off. The two-minute warning stops it at 2:00
    const after = f => { const a = Math.max(0, c.t - 6), run = c.t > 120 && a > 120 ? Math.max(120, c.t - 45) : Math.max(0, c.t - 45), w = f(run, c.dt); return c.dt > 0 ? Math.min(w, f(a, c.dt - 1)) : w };
    const first = y => after((t, dt) => t <= 0 ? 1 : G(dt).value({ own: true, yl: y, sd: c.sd, h: t, g: t, q: 4 }));
    const best4 = (y, n, t, dt) => { if (t <= 0) return 1; const r = G(dt).fourth({ q: 4, t, ytg: Math.max(1, Math.min(n, y)), yl: clamp(y, 1, 98), sd: c.sd }); return Math.max(r.go, r.fg, r.punt ?? 0) };
    const td = () => { const r = G(c.dt).two({ q: 4, t: Math.max(1, c.t - 6), sd: c.sd + 6 }); return Math.max(r.go1, r.go2) };
    const won = extra => Y - d - extra <= 0 ? td() : first(Y - d - extra);
    const run = CONV.run(d), pas = CONV.pas(d), gone = (y, n) => after((t, dt) => best4(y, n, t, dt)), still = best4(Y, d, Math.max(1, c.t - 6), c.dt), tl = Math.max(1, c.t - 6);
    const lost = G(c.dt).value({ own: false, yl: clamp(100 - Y + 10, 1, 99), sd: -c.sd, h: tl, g: tl, q: 4 }), gain = Math.min(d - 1, 2), sackY = Math.min(99, Y + 7);
    const rf = .987 * gone(Math.max(1, Y - gain), d - gain) + .013 * lost;
    // failed passes: 47% incomplete, 16% sacks, 4% turnovers, the rest caught short in bounds
    const pf = .471 * still + .164 * gone(sackY, d + sackY - Y) + .037 * lost + .328 * gone(Math.max(1, Y - gain), d - gain);
    const rw = won(2), pw = won(5);
    return { run, pas, rw, pw, rf, pf, R: run * rw + (1 - run) * rf, P: pas * pw + (1 - pas) * pf };
  }
  // time a kneel-down offense can run off starting on 1st down
  const KN = dt => 12 + 40 * Math.max(3 - dt, 0);
  function closing() {
    const r = third(cl), e = r.P - r.R, near = Math.abs(e) < .01, k = Math.min(KN(cl.dt), 120);
    $('k-out').innerHTML = `<p class="mut">On 3rd & ${Math.min(cl.d, cl.yl)}, our model ${near ? 'says' : 'suggests'} ${INFO.at('model3')}</p><p class="big">${near ? 'Either one is fine' : e > 0 ? 'Throw it' : 'Run it'}</p><p>${e > 0 ? 'Throwing' : 'Running'} is better by ${pts(e)} points of win probability ${INFO.at('pts')}${near ? ', which is too close to matter' : ''}.</p>` +
      [['Pass', r.P, 'go'], ['Run', r.R, 'fg']].map(([n, x, c]) => `<div class="opt"><span>${n}</span><span><i class="${c}" style="width:${Math.max(1, x * 100)}%"></i></span><b>${P1(x)}</b></div>`).join('') +
      `<table class="tb"><thead><tr><td></td><th scope="col">Pass</th><th scope="col">Run</th></tr></thead><tbody><tr><th scope="row">Gets the first down</th><td>${P0(r.pas)}</td><td>${P0(r.run)}</td></tr><tr><th scope="row">Win chance if it does</th><td>${P1(r.pw)}</td><td>${P1(r.rw)}</td></tr><tr><th scope="row">Win chance if it does not</th><td>${P1(r.pf)}</td><td>${P1(r.rf)}</td></tr></tbody></table>` +
      `<p style="margin-top:12px">A failed run costs less because it ${cl.dt ? 'takes a timeout or burns the clock' : 'burns about 40 seconds'}. A pass moves the chains more often. ${cl.t <= k ? '<b>One first down ends it:</b> after that they can kneel.' : `A first down lets them kneel it out once there is about ${T.mmss(k)} left.`}</p>`;
  }

  /* ---------- end of the first half ---------- */
  const hf = { t: 60, yl: 70, to: 2 }; let HD = null;
  function halftime() {
    if (!HD) { $('h-out').innerHTML = '<p class="mut">Finding similar drives…</p>'; return }
    let m, dt, dy, dto; for (const [a, b, c] of [[8, 6, 0], [10, 8, 1], [14, 10, 1], [18, 14, 1], [25, 20, 2], [40, 30, 3], [60, 99, 3]]) { [dt, dy, dto] = [a, b, c]; m = HD.filter(x => Math.abs(x[0] - hf.t) <= a && Math.abs(x[1] - hf.yl) <= b && Math.abs(x[2] - hf.to) <= c); if (m.length >= 40) break }
    const tr = m.filter(x => !x[6]), n = tr.length, c = f => tr.filter(f).length, avg = i => tr.reduce((a, x) => a + x[i], 0) / n, td = c(x => x[3] === 2), fg = c(x => x[3] === 1), op = c(x => x[4] > 0), kn = m.length - n;
    if (n < 15) { $('h-out').innerHTML = `<p class="big">Nearly everyone kneels</p><p>${kn} of ${m.length} teams in a spot like this let the clock run out, so there are too few tries to judge.</p>`; return }
    const own = avg(5), opp = avg(4), d = own - opp;
    $('h-out').innerHTML = `<p class="mut">Teams that tried to score from a spot like this ${INFO.at('half')}</p><p class="big">${d >= .6 ? 'It has paid off' : d >= .15 ? 'A small gain' : d > -.15 ? 'About even' : 'It has backfired'}</p><p>They scored <b>${own.toFixed(1)}</b> points on average before halftime and gave up <b>${opp.toFixed(1)}</b>.</p>` +
      [['Touchdown', td, 'go'], ['Field goal', fg, 'fg'], ['Other team scored', op, 'badb']].map(([t, x, k]) => `<div class="opt w3"><span>${t}</span><span><i class="${k}" style="width:${Math.max(.8, x / n * 100)}%"></i></span><b>${P0(x / n)}</b></div>`).join('') +
      `<p class="mut sm" style="margin-top:12px">${n} drives since 2015 that started with ${T.mmss(clamp(hf.t - dt, 1, 120))} to ${T.mmss(clamp(hf.t + dt, 1, 120))} left, from ${T.spot(clamp(hf.yl + dy, 1, 99))} to ${T.spot(clamp(hf.yl - dy, 1, 99))}, with ${dto === 0 ? hf.to : `${Math.max(0, hf.to - dto)} to ${Math.min(3, hf.to + dto)}`} timeout${dto === 0 && hf.to === 1 ? '' : 's'}.${kn ? ` ${kn} more knelt or let it run out.` : ''} Teams choose when to try, so better offenses are probably overcounted.</p>`;
  }
  function initClock() {
    const g = () => closing(), h = () => halftime(), v0 = [0, 1, 2, 3].map(x => [x, x]);
    slide('k-sd', cl, 'sd', g, v => 'Up ' + v); slide('k-t', cl, 't', g, T.mmss); slide('k-d', cl, 'd', g, v => v); slide('k-y', cl, 'yl', g, v => T.cap(T.spot(v))); seg('k-dt', v0, () => cl.dt, v => { cl.dt = v; g() });
    slide('h-t', hf, 't', h, T.mmss); slide('h-y', hf, 'yl', h, v => T.cap(T.spot(v))); seg('h-to', v0, () => hf.to, v => { hf.to = v; h() });
    $('k-kn').innerHTML = v0.map(([n]) => `<tr><th scope="row">${n === 0 ? 'None' : n}</th><td>${T.mmss(Math.min(120, KN(n)))}</td></tr>`).join('');
    closing(); halftime(); get('half.json').then(r => r.json()).then(j => { HD = j; halftime() }).catch(() => { $('h-out').innerHTML = '<p>The drive data did not load. Refresh to try again.</p>' });
  }

  /* ---------- worst calls ---------- */
  let LG = null, wn = 25; const league = async () => LG ??= await get('league.json').then(r => r.json());
  function worst() {
    const y = $('w-y').value, k = $('w-k').value, t = $('w-t').value;
    const a = LG.worst.filter(r => (y === 'all' || +y === r[0]) && (k === 'all' || (k === 'kick') === (r[9] !== 0)) && (!t || NW(r[2]) === t) && ($('w-p').value === 'all' || r[1] > 18 - (r[0] < 2021)));
    $('w-n').textContent = a.length ? `${a.length} calls that gave up 3 points of win probability or more.` : 'No calls fit. Try another season or team.';
    $('w-l').replaceChildren(...a.slice(0, wn).map((r, i) => {
      const [yr, w, tm, op, q, tt, d, yl, sd, c, ok, cost, wp, f, o] = r, b = document.createElement('button'), po = w > (yr < 2021 ? 17 : 18), wl = po ? T.PO[w + (yr < 2021 ? 1 : 0)] : 'Week ' + w; b.type = 'button'; b.className = 'call';
      b.innerHTML = `<b>${T.esc(tm)}: ${T.esc(T.title({ k: '4', ytg: d, yl }))}</b><span class="r bad">−${cost.toFixed(1)}</span><span class="mut">${yr} ${T.esc(wl)}, against ${T.esc(op)}. ${T.esc(T.when({ sd, t: tt, q }))}</span><span class="r mut">${c === 0 ? 'Went for it' + (ok ? ', made it' : ', stopped') : c === 1 ? 'Kicked' + (ok ? ', good' : ', missed') : 'Punted'}${f == null ? '' : `. ${f > o ? 'Won' : f < o ? 'Lost' : 'Tied'} ${f}-${o}`}</span>`;
      b.onclick = () => T.past(r); return b }));
    $('w-m').hidden = a.length <= wn;
  }
  async function initWorst() {
    await league(); const ys = Object.keys(LG.years).sort((a, b) => b - a);
    $('w-y').innerHTML = `<option value="${ys[0]}">This season</option><option value="all">Since 2015</option>` + ys.slice(1).map(y => `<option>${y}</option>`).join('');
    $('w-t').innerHTML = '<option value="">All teams</option>' + [...new Set(LG.worst.map(r => NW(r[2])))].sort().map(t => `<option>${t}</option>`).join('');
    for (const i of ['w-y', 'w-k', 'w-t', 'w-p']) $(i).onchange = () => { wn = 25; worst() }; $('w-m').onclick = () => { wn += 50; worst() }; worst();
  }

  /* ---------- league averages ---------- */
  function lines(el, xs, series, unit) { // series: [{n, c, v}] labelled at the right end
    const nar = innerWidth <= 760, W = nar ? 380 : 700, H = nar ? 280 : 320, L = 44, R = nar ? 84 : 110, Tp = 12, B = 30, mx = 100, x = i => L + i * (W - L - R) / (xs.length - 1), y = v => Tp + (1 - v / mx) * (H - Tp - B);
    const lab = series.map(s => ({ s, y: y(s.v.at(-1)) })).sort((a, b) => a.y - b.y); for (let i = 1; i < lab.length; i++) lab[i].y = Math.max(lab[i].y, lab[i - 1].y + 36);
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${T.esc(series.map(s => `${s.n}: ${Math.round(s.v[0])}% in ${xs[0]}, ${Math.round(s.v.at(-1))}% in ${xs.at(-1)}`).join('. '))}">${[0, 25, 50, 75, 100].map(v => `<path d="M${L} ${y(v)}H${W - R}" class="gr"/><text x="${L - 6}" y="${y(v) + 5}" text-anchor="end" class="ax">${v}%</text>`).join('')}${xs.map((v, i) => (xs.length - 1 - i) % (nar ? 3 : 2) ? '' : `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="ax">${v}</text>`).join('')}${series.map(s => `<path d="M${s.v.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}" fill="none" stroke="${s.c}" stroke-width="3" stroke-linejoin="round"/><circle cx="${x(xs.length - 1)}" cy="${y(s.v.at(-1))}" r="5" fill="${s.c}" stroke="var(--bg)" stroke-width="2"/>`).join('')}${lab.map(({ s, y: v }) => `<text x="${W - R + 12}" y="${v + 1}" class="nm">${s.n}</text><text x="${W - R + 12}" y="${v + 17}" class="ax">${Math.round(s.v.at(-1))}%</text>`).join('')}<path class="cr" d="M0 0" hidden/></svg><div class="rd mut sm" aria-live="polite"></div><details class="more"><summary>See the numbers</summary><div class="sx"><table class="tb"><thead><tr><td>Season</td>${series.map(s => `<th scope="col">${s.n}</th>`).join('')}</tr></thead><tbody>${xs.map((v, i) => `<tr><th scope="row">${v}</th>${series.map(s => `<td>${Math.round(s.v[i])}%</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
    const S = el.querySelector('svg'), rd = el.querySelector('.rd'), cr = S.querySelector('.cr'), base = 'Tap or slide across the chart to read a season.'; rd.textContent = base; S.style.touchAction = 'pan-y';
    const mv = e => { const q = S.getBoundingClientRect(), i = clamp(Math.round(((e.clientX - q.left) / q.width * W - L) / (W - L - R) * (xs.length - 1)), 0, xs.length - 1); cr.removeAttribute('hidden'); cr.setAttribute('d', `M${x(i)} ${Tp}V${H - B}`); rd.innerHTML = `<b>${xs[i]}:</b> ${series.map(s => `${s.n} ${Math.round(s.v[i])}%`).join(', ')}` };
    S.onpointermove = S.onpointerdown = mv; S.onpointerleave = e => { if (e.pointerType === 'mouse') { cr.setAttribute('hidden', ''); rd.textContent = base } };
  }
  const bars = (el, rows, c = 'var(--go)') => { el.innerHTML = rows.map(([n, g, t, col]) => `<div class="opt w3"><span>${n}</span><span><i style="width:${Math.max(.8, g / t * 100)}%;background:${col || c}"></i></span><b>${P0(g / t)}</b><span class="mut sm">${g.toLocaleString('en-US')} of ${t.toLocaleString('en-US')}</span></div>`).join('') };
  async function initAvg() {
    await league(); const ys = Object.keys(LG.years).sort(), Y = ys.map(y => LG.years[y]), p = ([g, n]) => n ? g / n * 100 : 0, a = Y[0], z = Y.at(-1);
    const LC = ['light-dark(#0f4d2c,#7fd6a4)', 'var(--go)', 'var(--t2)', 'light-dark(#8a97a5,#8f9caa)'];
    $('a-h').innerHTML = `When going for it was better by 4 points or more, teams did it <b>${Math.round(p(a.b[0]))}%</b> of the time in ${ys[0]} and <b>${Math.round(p(z.b[0]))}%</b> this season. When it was a near coin flip, they still almost always kick.`;
    lines($('a-1'), ys, [['4 or more', 0], ['2 to 4', 1], ['1 to 2', 2], ['0 to 1', 3]].map(([n, i]) => ({ n, c: LC[i], v: Y.map(y => p(y.b[i])) })));
    const dn = ['4th & 1', '4th & 2', '4th & 3']; lines($('a-2'), ys, dn.map((n, i) => ({ n, c: [LC[0], LC[1], LC[2]][i], v: Y.map(y => p(y.d[i])) })));
    $('a-2t').innerHTML = `Teams went for it on 4th & 1 <b>${Math.round(p(a.d[0]))}%</b> of the time in ${ys[0]}. This season it is <b>${Math.round(p(z.d[0]))}%</b>. Overall they go for it on <b>${(z.go / z.n * 100).toFixed(1)}%</b> of 4th downs, up from ${(a.go / a.n * 100).toFixed(1)}%.`;
    bars($('a-3'), Object.entries(LG.conv).map(([d, v]) => [`4th & ${d === '11' ? '11 or more' : d}`, ...v]));
    bars($('a-4'), Object.entries(LG.fg).filter(([, v]) => v[1] >= 20).map(([d, v]) => [d === '60' ? '60 or more' : `${d} to ${+d + 4}`, ...v]), 'var(--fg)');
    const TR = T.tries(); if (TR) { const m = [2, 5, 1, 0, -1, -2, -8].map(s => { const v = TR.by[s], k = v.reduce((x, y) => x + y[0], 0), n = v.reduce((x, y) => x + y[1], 0); return [T.cap(T.sc(s)), n - k, n] }).sort((x, y) => y[1] / y[2] - x[1] / x[2]); bars($('a-5'), m) }
    $('a-w').textContent = `Through week ${LG.week} of ${LG.season}. The first two charts count each full season; the bars pool several.`;
  }

  /* ---------- two-point guide ---------- */
  const TW = { '-14': 'Two scores behind either way. Nearly even.', '-13': 'Two makes it 11, which is still two scores. Nearly even.', '-12': 'Two makes it a 10-point game, a touchdown and a field goal. One leaves 11, which then needs a 2-point try.', '-11': 'Two makes it 9, one makes it 10. Slight lean to going late, when you need to know what is left to chase.', '-10': 'Two makes it a one-score game at 8. A small lean to going in the 4th quarter.', '-9': 'Two makes it 7, one makes it 8. Both are one score, but going now tells you early what you will need.', '-8': 'This is the one people argue about. You trailed by 14 and need another touchdown anyway. Make it and a normal kick wins it next time. Miss and a later 2-point try still ties.', '-7': 'Two makes it 5, one makes it 6. Either way you need a touchdown to win.', '-6': 'One makes it 5, two makes it 4. Either way a field goal is not enough.', '-5': 'Two makes it 3, so a field goal ties. One leaves 4, which still needs a touchdown.', '-4': 'Two makes it 2, so a field goal wins. One makes it 3, so it only ties. Matters most late.', '-3': 'Two makes it 1, one makes it 2. A field goal wins either way.', '-2': 'Two ties it. One leaves you behind. Go.', '-1': 'The kick ties it. Going for 2 takes the lead but risks staying behind. Close in most spots. In the last 2 minutes, kick.', '0': 'One gives you the lead. Kick late.', '1': 'Two makes it 3, so a field goal only ties them. One makes it 2, and a field goal still beats you. Going gets better as the 4th quarter runs down.', '2': 'One makes it 3. Two makes it 4, but a miss leaves 2. Kick late.', '3': 'One makes it 4, two makes it 5. They need a touchdown either way.', '4': 'Two makes it 6. One makes it 5. A small lean to going.', '5': 'Two makes it 7, so a touchdown and kick only tie. One makes it 6. The case for going grows as time runs out. With 10 minutes left it is even, because there is time for more scores.', '6': 'Two makes it a full 8. One makes it 7.', '7': 'One makes it 8, so they need a touchdown and a 2-point try. Two makes it 9, which is two scores. Close, with a small lean to kicking late.', '8': 'One makes it 9, which is two scores. Kick.', '9': 'One makes it 10. Two makes it 11.', '10': 'One makes it 11. Kick.', '11': 'One makes it 12. Nearly even.', '12': 'Two makes it 14, two touchdowns. One makes it 13. The model sees almost no difference.', '13': 'One makes it 14, two full touchdowns.', '14': 'Already two touchdowns up. Nearly even.' };
  async function initTwo() {
    const t = await get('two.json').then(r => r.json()), k = v => v >= 2 ? 'go' : v >= 1 ? 't2' : v >= .25 ? 't1' : v > -.25 ? 'ev' : 'fg', lab = v => v >= .25 ? '+' + v.toFixed(1) : v > -.25 ? 'even' : '\u2212' + Math.abs(v).toFixed(1), say1 = v => v >= .25 ? `Go for 2 by ${v.toFixed(1)}` : v > -.25 ? 'Even' : `Kick by ${Math.abs(v).toFixed(1)}`;
    const H = ['1st half', 'Q3', 'Q4 to 10:00', 'Q4 to 5:00', 'Q4 to 2:00', 'Last 2:00'];
    $('g-t').innerHTML = `<table class="g2"><thead><tr><th scope="col">Score</th>${H.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: 29 }, (_, i) => i - 14).map(s => `<tr><th scope="row"><button type="button" data-s="${s}">${T.cap(T.sc(s))}</button></th>${t.rows[s].map(v => `<td class="${k(v)}" aria-label="${say1(v)}">${lab(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const say = s => { const v = T.tries()?.by[s], n = v?.reduce((a, b) => a + b[1], 0), g = v ? n - v.reduce((a, b) => a + b[0], 0) : 0; $('g-w').innerHTML = `<b>${T.cap(T.sc(s))} after the touchdown.</b> ${TW[s]}${n ? ` Teams have gone for 2 here ${P0(g / n)} of the time since 2015 (${g} of ${n}).` : ''}${by(s)}`; $('g-t').querySelectorAll('button').forEach(b => b.ariaPressed = +b.dataset.s === s) };
    const by = s => { // the same answer minute by minute, for two even teams
      const g = window.ENGINE.game({ spread: 0, total: 45, home: .5, outdoors: true, recv2h: false, pt: 3, dt: 3 }), W = v => v >= .02 ? 'Go for 2' : v >= .0025 ? 'Leans go' : v > -.0025 ? 'Even' : v > -.02 ? 'Leans kick' : 'Kick';
      return `<table class="tb gm"><thead><tr><th scope="col">Left in the 4th</th><th scope="col">Answer</th><th scope="col">Needs to work ${INFO.at('even')}</th></tr></thead><tbody>${[840, 720, 600, 480, 360, 300, 240, 180, 120, 60].map(t => { const r = g.two({ q: 4, t, sd: s }), n = (r.go1 - r.w0) / (r.w2 - r.w0); return `<tr><th scope="row">${t / 60}:00</th><td>${W(r.edge)}${Math.abs(r.edge) >= .0025 ? ` by ${Math.abs(r.edge * 100).toFixed(1)}` : ''}</td><td>${n > 0 && n < 1 ? Math.round(n * 100) + '%' : n >= 1 ? 'Going never pays' : 'Any chance is enough'}</td></tr>` }).join('')}</tbody></table>`;
    };
    $('g-t').onclick = e => { const b = e.target.closest('tr')?.querySelector('button'); if (b) say(+b.dataset.s) }; say(-8);
  }
  function example() { // Colts against Texans, week 15 of 2020
    const r = window.ENGINE.game({ spread: 7.5, total: 52.5, home: 1, outdoors: false, recv2h: false, pt: 3, dt: 3 }).fourth({ q: 4, t: 201, ytg: 1, yl: 36, sd: 0 });
    const kick = Math.max(r.fg, r.punt ?? 0); $('x-tree').innerHTML = treeOf(r, true);
    $('x-say').innerHTML = `Read it left to right. Going for it works ${P0(r.pc)} of the time. If it works they win ${P0(r.succ)} of the time, and if not, ${P0(r.fail)}. Blend those together and going for it is worth <b>${P0(r.go)}</b>. The best kick is worth ${P0(kick)}. So going for it is better by about <b>${pts(r.edge)} points</b>. Indianapolis went for it, a sneak gained 2 yards, and they scored a touchdown five plays later to win.`;
  }
  const done = {}, INIT = { overtime: initOT, clock: initClock, penalties: () => window.FLAGS.init(T), twopt: () => window.TWO.init(T), timeouts: () => window.BURNS.init(T), worst: initWorst, averages: initAvg, learn: async () => { example(); await initTwo() } };
  return {
    treeOf, init(t) { T = t; $ = t.$; NW = t.NW; t.why2 = s => TW[s] },
    show(v) { if (INIT[v] && !done[v] && T) { done[v] = 1; Promise.resolve().then(INIT[v]).catch(e => { done[v] = 0; const m = $({ penalties: 'pn-h', twopt: 't2-n', timeouts: 'ck-n', worst: 'w-n', averages: 'a-h', learn: 'g-w' }[v] || 'load'); if (m) m.textContent = 'This did not load. Refresh to try again.'; console.error(e) }) } },
    _: { third, otEval, set OB(x) { OB = x } }
  };
})();
