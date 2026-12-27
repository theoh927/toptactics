// The penalties page: a real play to call, accept or decline, flags on a touchdown, and this season's real choices
window.FLAGS = (() => {
  let T, $, L = null;
  const P1 = x => (x * 100).toFixed(1) + '%', P0 = x => Math.round(x * 100) + '%', pts = x => Math.abs(x * 100).toFixed(1);
  const get = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json() }), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const seg = (id, opts, now, go) => { $(id).querySelectorAll('button').forEach(b => b.remove()); for (const [v, t] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.ariaPressed = v === now(); b.onclick = () => { go(v); seg(id, opts, now, go) }; $(id).append(b) } };
  const bar = (n, x, k) => `<div class="opt w3"><span>${n}</span><span><i class="${k}" style="width:${Math.max(1, x * 100)}%"></i></span><b>${P1(x)}</b></div>`;
  const game = (o = {}) => window.ENGINE.game({ spread: 0, total: 45, home: .5, outdoors: true, recv2h: false, pt: 3, dt: 3, a: { b: 1 }, ...o });
  const dd = x => `${['', '1st', '2nd', '3rd', '4th'][x.dn]} & ${x.yl <= x.ytg ? 'goal' : x.ytg} at ${T.spot(x.yl)}`;
  const sp = (x, r) => dd(x).replace(/own (\d+)/, `${r.tm} $1`).replace(/opp\. (\d+)/, `${r.op} $1`);
  const size = e => Math.abs(e) < .01 ? 'Toss-up' : Math.abs(e) < .02 ? 'Close' : '';
  // say it as a change in win chance, so it never gets mixed up with points on the scoreboard
  const lift = (who, name, hi, lo) => `<p>${name} ${Math.abs(hi - lo) < .001 ? 'barely changes' : 'raises'} ${who} chance to win${Math.abs(hi - lo) < .001 ? '' : ` from ${P1(Math.min(hi, lo))} to <b>${P1(Math.max(hi, lo))}</b>`}.${Math.abs(hi - lo) < .01 ? ' That is too close to call it wrong either way.' : ''}</p>`;
  const lab = (e, a, b) => { const k = size(e), n = e > 0 ? a : b; return k ? `${k}, leans ${n.toLowerCase()}` : n };

  /* real ones, with the answer hidden until you pick. Both from Bears against Packers, Christmas Day 2026, priced with that game's spread */
  function real() {
    const g = game({ spread: 3.5, total: 47.5, home: 1, recv2h: true }), P = [
      () => { const s = { q: 3, t: 418, sd: -3, dn: 4, ytg: 5, yl: 8 }, r = PENALTY.fieldgoal(g, s, 4, 0, 0, { dn: 4, ytg: 1, yl: 4 });
        return ['pn-q', 'pn-a', [['take', 'Take the points off'], ['keep', 'Keep the 3 and tie it']], v => `<p class="big">${lab(r.edge, 'Take them off', 'Keep the 3')}</p><p>${v === 'take' ? 'Same call Chicago made, and the numbers agree.' : 'Chicago took them off, and the numbers agree with the Bears.'}</p>${bar('Take them off', r.take, 'go')}${bar('Keep the 3', r.keep, 'fg')}<p class="gap"><b>What happened:</b> Kyle Monangai got the 1st down. Four plays later, on 4th & goal from the 1, D'Andre Swift scored. Instead of a 10-10 tie, the Bears led 14-10.</p><p class="mut sm gap">One play does not prove it. Before this, teams that took 3 off and still faced 4th down did it 13 times since 2015: 6 touchdowns, 2 field goals and 5 times nothing.</p>`] },
      () => { const s = { q: 1, t: 211, sd: 6 }, r = PENALTY.touchdown(g, s), k = PENALTY.during(g, s, 15).keep, say = { kick: 'You kicked, and so did Chicago. The numbers lean the other way, but not by much.', two: 'The numbers agree with you, by a little. Chicago kicked.', ko: 'That is not allowed anymore. Since the 2024 kickoff change, a flag on a touchdown has to be used on the try.' };
        return ['pn-q2', 'pn-a2', [['kick', 'Kick from closer'], ['two', 'Go for 2 from the 1'], ['ko', 'Save it for the kickoff']], v => `<p class="big">${lab(r.edge, 'Go for 2', 'Kick')}</p><p>${say[v]}</p>${bar('Go for 2', r.go, 'go')}${bar('Kick', r.kick, 'fg')}<p class="gap">Going for 2 works ${P0(r.c2)} of the time from the 1, and here it only had to work ${P0((r.kick - r.w0) / (r.w2 - r.w0))} to be the better choice. The shorter kick is good ${P0(r.k)} of the time, but a normal one already goes in about 96%. <b>So the penalty hardly helps a kicker and helps a 2-point try a lot.</b></p><p class="gap"><b>If the old rule still stood,</b> the best choice was to kick the normal extra point and take the 15 yards on the kickoff: ${P1(k)}. ${v === 'ko' ? 'Good instinct, wrong year.' : ''}</p>`] }];
    for (const f of P) { const [q, a, o, say] = f(); seg(q, o, () => null, v => { $(q).hidden = true; $(a).hidden = false; $(a).innerHTML = say(v) }) }
  }

  /* accept or decline */
  const F = { hold: ['off', 'Holding or pass interference (10)', 10, 0], five: ['off', 'Illegal shift or formation (5)', 5, 0], offs: ['def', 'Offside (5)', 5, 0], dh: ['def', 'Holding (5 and a 1st down)', 5, 1] };
  const s = { f: 'hold', dn: 3, ytg: 10, yl: 60, gain: 6, sd: 0, q: 2, t: 600 }; let sets = [];
  const LAST = { off: 'hold', def: 'offs' }, NM = { hold: 'called for holding', five: 'called for an illegal shift', offs: 'offside', dh: 'called for holding' };
  const foul = () => ({ by: F[s.f][0], yds: F[s.f][2], first: F[s.f][3] });
  function choice() {
    s.ytg = Math.min(s.ytg, s.yl); $('pn-g').max = Math.min(30, s.yl - 1); s.gain = Math.min(s.gain, s.yl - 1); sets.forEach(f => f());
    const G = game(), off = foul().by === 'off', r = PENALTY.flag(G, s, s.gain, foul()), w = x => off ? 1 - x : x, e = r.best === 'accept' ? r.edge : -Math.abs(r.edge), who = off ? 'The defense' : 'The offense';
    const g = s.gain, did = g < 0 ? `loses ${-g}` : g === 0 ? 'gains nothing' : `gains ${g}`;
    $('pn-ex').innerHTML = `<b>The example:</b> ${T.esc(dd({ dn: s.dn, ytg: s.ytg, yl: s.yl }))}. The play ${did}, but the ${off ? 'offense' : 'defense'} is ${NM[s.f]}. <b>${who} chooses.</b> Change anything below.`;
    $('pn-out').innerHTML = `<p class="mut">${who} chooses. The numbers say</p><p class="big">${lab(e, 'Accept', 'Decline')}</p>${lift(off ? 'the defense\u2019s' : 'the offense\u2019s', e > 0 ? 'Accepting' : 'Declining', w(r.A), w(r.B))}${bar('Accept', w(r.A), 'go')}${bar('Decline', w(r.B), 'fg')}` +
      `<table class="tb"><tbody><tr><th scope="row">Accept</th><td>${T.cap(dd(r.acc))}</td></tr><tr><th scope="row">Decline</th><td>${T.cap(dd(r.dec))}</td></tr></tbody></table><p class="gap">${why(r, off)}</p>${late() ? '<p class="gap"><b>Rough this late.</b> Clock rules after a penalty matter here, and this does not count them.</p>' : ''}`;
    const lo = Math.max(-10, s.yl - 99), hi = Math.min(20, s.yl - 1), V = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), R = V.map(v => PENALTY.flag(G, s, v, foul()));
    $('pn-c').replaceChildren(...V.map((v, i) => { const x = R[i], a = x.best === 'accept', b = document.createElement('button'); b.type = 'button'; b.className = (a ? 'go' : 'fg') + (Math.abs(x.edge) < .01 ? ' toss' : '') + (v === s.gain ? ' now' : ''); b.title = b.ariaLabel = `${v < 0 ? 'Loss of ' + -v : 'Gain of ' + v}: ${a ? 'accept' : 'decline'} by ${pts(x.edge)}`; b.onclick = () => { s.gain = v; choice() }; return b }));
    $('pn-cx').innerHTML = `<span>${lo < 0 ? 'Loss of ' + -lo : 'No gain'}</span><span>Gain of ${hi}</span>`;
    // the shortest gain where the answer settles
    const clear = V.filter((v, i) => R[i].best === (off ? 'accept' : 'decline') && Math.abs(R[i].edge) >= .02), f = clear.find(v => V.filter(u => u >= v).every(u => clear.includes(u)));
    $('pn-r').textContent = f == null ? 'No gain here makes it a clear call.' : off ? `The defense should clearly accept once the play gained ${f <= 0 ? 'anything' : f + ' or more'}.` : `The offense should clearly decline once the play gained ${f <= 0 ? 'anything' : f + ' or more'}.`;
  }
  const late = () => (s.q === 2 && s.t <= 120) || (s.q === 4 && s.t <= 300);
  function why(r, off) {
    if (off && r.dec.dn === 4) { const p = PENALTY.convert(3, r.acc.ytg, r.acc.yl); return `Declining brings up 4th down. Accepting gives the offense another 3rd down, but teams convert only ${P0(p)} from that far. It also costs them ${r.acc.yl - r.dec.yl} yards of field position.` }
    if (off) return r.dec.dn === 1 ? 'The play got a first down, so the defense gives that up by declining.' : `Declining moves on to the next down. Accepting replays this one from ${r.acc.yl - r.dec.yl} yards farther back.`;
    return r.dec.dn === 1 ? 'The play already got the first down, so it comes down to yards.' : r.acc.dn === 1 ? 'The penalty gives them a new set of downs, which the play did not.' : 'Accepting replays the down from closer. Declining keeps the yards but uses up the down.';
  }

  /* flags on a touchdown */
  const d = { m: 'td', sd: 1, q: 3, t: 480 }; let dset = [];
  function touch() {
    const G = game(), o = $('pt-out'), td = d.m === 'td', r = td ? PENALTY.touchdown(G, d) : PENALTY.during(G, d, d.m === 'k15' ? 15 : 5), other = td ? r.kick : r.keep, b = td ? 'Kick' : 'Keep the point';
    $('pt-ex').innerHTML = `<b>The example:</b> a team is ${T.sc(d.sd)} after its touchdown, ${T.mmss(d.t)} left in Q${d.q}. ${td ? 'The defense is flagged 15 yards on the play.' : `The extra point is good, but the defense is flagged ${d.m === 'k15' ? '15 yards' : 'for offside'}.`} <b>The scoring team chooses.</b> Change anything below.`;
    o.innerHTML = `<p class="mut">The numbers say</p><p class="big">${lab(r.edge, 'Go for 2', b)}</p>${lift('their', r.edge > 0 ? 'Going for 2' : td ? 'Kicking' : 'Keeping the point', r.go, other)}${bar('Go for 2', r.go, 'go')}${bar(b, other, 'fg')}<p class="gap">${td ? `The kick moves up to about the 7 and is good ${P0(r.k)} of the time.` : `Keeping the point moves the kickoff to ${d.m === 'k15' ? 'midfield, and the other team starts near its own 20' : 'the 40, which gains only a couple of yards'}. An average kickoff leaves them near their own 31.`} Going for 2 is from the 1, which works ${P0(r.c2)} of the time. <b>It has to work ${P0((other - r.w0) / (r.w2 - r.w0))} of the time to be the better choice.</b></p>`;
  }

  /* points off the board */
  const FF = { five: ['Offside or running into the kicker (5)', 5, 0, 0, 'offside'], hold: ['Defensive holding (5 and a 1st down)', 5, 1, 0, 'called for holding'], big: ['Personal foul or leverage (15 and a 1st down)', 15, 1, 1, 'flagged for a personal foul'] };
  const k = { f: 'five', dn: 4, ytg: 6, yl: 15, sd: 0, q: 2, t: 600 }; let ksets = [];
  function points() {
    k.ytg = Math.min(k.ytg, k.yl); ksets.forEach(f => f()); const G = game(), [, y, first, ko, nm] = FF[k.f], r = PENALTY.fieldgoal(G, k, y, first, ko), one = r.acc.dn === 1;
    $('pf-ex').innerHTML = `<b>The example:</b> a ${k.yl + 18}-yard field goal is good on ${T.esc(dd(k))}, but the defense is ${nm}. <b>The offense chooses.</b> Change anything below.`;
    $('pf-out').innerHTML = `<p class="mut">The numbers say</p><p class="big">${lab(r.edge, 'Take them off', 'Keep the 3')}</p>${lift('their', r.edge > 0 ? 'Taking the 3 off' : 'Keeping the 3', r.take, r.keep)}${bar('Take them off', r.take, 'go')}${bar('Keep the 3', r.keep, 'fg')}<table class="tb"><tbody><tr><th scope="row">Take them off</th><td>${T.cap(dd(r.acc))}</td></tr><tr><th scope="row">Keep the 3</th><td>${T.cap(T.sc(k.sd + 3))}, kicking off${ko ? ' from midfield' : ''}</td></tr></tbody></table><p class="gap">${one ? 'A new 1st down this close scores a touchdown often enough to risk the 3, and another field goal is usually still there if it stalls.' : 'It is still 4th down, so they can go for it or just kick again from closer. It only pays if going for it is worth the risk.'}</p>${lateK() ? '<p class="gap"><b>Rough this late.</b> With little time left, the clock matters more than this counts.</p>' : ''}`;
    $('pf-st').hidden = !!first; if (first) return;
    const V = Array.from({ length: Math.min(15, k.yl) }, (_, i) => i + 1), R = V.map(v => PENALTY.fieldgoal(G, { ...k, ytg: v }, y, first, ko));
    $('pf-c').replaceChildren(...V.map((v, i) => { const x = R[i], a = x.edge > 0, b = document.createElement('button'); b.type = 'button'; b.className = (a ? 'go' : 'fg') + (Math.abs(x.edge) < .01 ? ' toss' : '') + (v === k.ytg ? ' now' : ''); b.title = b.ariaLabel = `4th & ${v}: ${a ? 'take them off' : 'keep the 3'} by ${pts(x.edge)}`; b.onclick = () => { k.ytg = v; points() }; return b }));
    $('pf-cx').innerHTML = `<span>4th & 1</span><span>4th & ${V.at(-1)}</span>`; const n = R.filter(x => x.edge >= .02).length, seq = R.findIndex(x => x.edge < .02);
    $('pf-r').textContent = !n ? 'No distance here makes it a clear call to take them off.' : seq < 0 ? 'Taking them off is the clear call at every distance here.' : seq ? `Taking them off is the clear call on 4th & ${seq === 1 ? '1' : '1 to ' + seq}.` : '';
  }
  const lateK = () => (k.q === 2 && k.t <= 120) || (k.q === 4 && k.t <= 300);

  /* this season */
  let open = false;
  function season() {
    const yr = Math.max(...L.map(r => r.se)), S = L.filter(r => r.se === yr), p = S.filter(r => r.k === 'p'), t = S.filter(r => r.k === 't'), K = L.filter(r => r.k === 'f'), two = t.filter(r => r.ch === 'two').length, D = p.filter(r => r.by === 'off'), O = S.filter(r => r.k !== 'p' || r.by === 'def'), pt = O.filter(r => r.k !== 'p'), n = (a, x) => a.filter(r => r.cost >= x).length, srt = a => [...a].sort((x, y) => y.cost - x.cost), avg = a => a.reduce((x, r) => x + r.edge, 0) / a.length;
    $('pn-h').innerHTML = `<b>Teams rarely get this wrong.</b> Of ${S.length} penalty choices we could grade this season, only ${n(S, .02)} cost a team 2% or more of its chance to win. The biggest:`;
    $('pn-hd').textContent = `${D.length} choices. ${n(D, .02) || 'None'} cost 2% or more of their win chance, ${n(D, .01) || 'none'} cost 1% or more. The usual mistake is declining to bring up the next down and giving away field position.`;
    $('pn-ho').textContent = `${O.length} choices, ${pt.length} of them with points on the board. ${n(O, .02) || 'None'} cost 2% or more of their win chance, ${n(O, .01) || 'none'} cost 1% or more. Their costliest were ${srt(O).slice(0, 5).filter(r => r.k !== 'p').length >= 3 ? 'mostly ' : 'partly '}about points on the board.`;
    const what = (r, dd = x => sp(x, r)) => r.k === 't' ? [r.ch === 'two' ? 'went for 2' : 'kicked instead of going for 2', `${r.foul} on ${r.op} on the touchdown`] : r.k === 'x' ? [r.ch === 'take' ? 'took a good extra point off' : 'kept the extra point', `${r.foul} on ${r.op} during a good extra point`] : [r.ch === 'take' ? 'took 3 points off' : 'kept the 3', `${r.foul} on ${r.op} during a made ${r.yl + 18}-yard field goal, ${dd(r)}`];
    const pick = (r, dd = x => sp(x, r)) => r.k === 'f' ? `<span class="mut">Taking them off meant ${dd(r.acc)}. ${r.ch === 'take' ? `That drive: ${T.esc(({ 'Turnover on downs': 'stopped on 4th down' })[r.res] || String(r.res).toLowerCase())}.` : ''}</span>` : `<span class="mut">${r.best === 'two' || r.best === 'take' ? 'Going for 2 from the 1' : r.k === 't' ? 'Kicking' : 'Keeping the point'} was better.${r.ok == null ? '' : r.ok ? ' It worked anyway.' : ' It failed.'}</span>`;
    const row = r => { const dd = x => sp(x, r); if (r.k !== 'p') { const [a, b] = what(r); return `<li><b>${T.esc(r.me)} ${a}</b> <b class="bad">−${pts(r.cost)}% win chance</b><br>${T.esc(b)}. ${r.se === yr ? '' : r.se + ', '}${r.w > 18 || (r.se < 2021 && r.w > 17) ? 'Playoffs' : (r.se === yr ? 'Week ' : 'week ') + r.w}, ${T.esc(r.g)}, ${T.mmss(r.t)} left in Q${r.q}, ${T.sc(r.sd)}${r.k === 'f' ? ' before the kick' : ' after the touchdown'}.<br>${pick(r)}</li>` }
      const did = r.ch === 'accept' ? 'Accepted' : 'Declined'; return `<li><b>${T.esc(r.me)} ${did.toLowerCase()}</b> <b class="bad">−${pts(r.cost)}% win chance</b><br>${T.esc(r.foul)} on ${T.esc(r.by === 'off' ? r.tm : r.op)}, ${dd(r)}. Week ${r.w}, ${T.esc(r.g)}, ${T.mmss(r.t)} left in Q${r.q}, ${r.by === 'off' ? T.sc(-r.sd) : T.sc(r.sd)}.<br><span class="mut">${did === 'Declined' ? 'They took' : 'They gave up'} ${dd(r.dec)}. ${did === 'Declined' ? 'Accepting made it' : 'They took'} ${dd(r.acc)}.</span></li>` };
    $('pn-top').innerHTML = srt(S).slice(0, 3).map(row).join('');
    $('pn-l').innerHTML = srt(D).filter(r => r.cost >= .01).map(row).join(''); $('pn-lo').innerHTML = srt(O).filter(r => r.cost >= .002).slice(0, 8).map(row).join('');
    const tk = K.filter(r => r.ch === 'take'), one = K.filter(r => r.acc.dn === 1), four = K.filter(r => r.acc.dn === 4), res = x => tk.filter(r => r.res === x).length, td = res('Touchdown'), fg = res('Field goal'), kept = four.filter(r => r.ch === 'keep');
    $('pf-h').innerHTML = `<b>What teams have done.</b> Since 2015 we could grade ${K.length} of these. Teams took the points off ${tk.length} times and kept them ${K.length - tk.length} times. After taking them off, they scored a touchdown ${P0(td / tk.length)} of the time (${td}), another field goal ${P0(fg / tk.length)} (${fg}) and nothing ${P0((tk.length - td - fg) / tk.length)} (${tk.length - td - fg}).`;
    $('pf-h2').innerHTML = `<b>These matter more than usual.</b> The gap between the two choices averages ${(avg(K) * 100).toFixed(1)}% of win chance here, against ${(avg(p) * 100).toFixed(1)}% for an ordinary accept or decline. When the flag gave a new 1st down, teams took it ${one.filter(r => r.ch === 'take').length} of ${one.length} times. When it was still 4th down, they kept the 3 in ${kept.length} of ${four.length}, and ${n(kept, .02)} of those cost 2% or more of their win chance.`;
    $('pf-l').innerHTML = srt(K).filter(r => r.cost >= .005).map(row).join('');
    $('pt-l').innerHTML = `<b>This season:</b> a personal foul on a touchdown set this up ${t.length} times. Teams kicked ${t.length - two} times and went for 2 ${[, 'once', 'twice'][two] || two + ' times'}. Going for 2 was better in ${t.filter(r => r.best === 'two').length} of the ${t.length}, mostly by under 1%.`;
    $('pt-ls').innerHTML = [...t].reverse().map(r => `<li><b>${T.esc(r.me)} ${r.ch === 'two' ? 'went for 2' : 'kicked'}</b>, ${r.ok ? 'good' : 'no good'}. Week ${r.w}, ${T.esc(r.g)}, ${T.sc(r.sd)} after the touchdown, Q${r.q}. <span class="mut">${r.best === 'two' ? 'Going for 2' : 'Kicking'} was better by ${pts(r.edge)}% win chance.</span></li>`).join('');
  }
  async function init(t) {
    T = t; $ = t.$; PENALTY.data = await get('downs.json');
    const slide = (id, st, key, fn, f) => { const e = $(id), o = $(id + '-o'), set = () => { e.value = st[key]; o.textContent = f(st[key]) }; e.oninput = () => { st[key] = +e.value; set(); fn() }; set(); return set };
    const TABS = [['td', 'A touchdown'], ['fg', 'A made field goal'], ['any', 'Any other play']]; let tab = 'fg'; const showTab = v => { tab = v; for (const [k] of TABS) $('pc-' + k).hidden = k !== v }; const draw = () => { seg('pc-t', TABS, () => tab, showTab); showTab(tab) }; draw(); goTab = v => { tab = v; draw() }; if (want) { const v = want; want = null; go(v) }
    real();
    const c = () => choice(), Q = [1, 2, 3, 4].map(x => [x, x]), gain = v => v < 0 ? 'Loss of ' + -v : v === 0 ? 'No gain' : v;
    const fouls = () => { const by = F[s.f][0]; $('pn-f').innerHTML = Object.entries(F).filter(([, v]) => v[0] === by).map(([i, v]) => `<option value="${i}">${v[1]}</option>`).join(''); $('pn-f').value = s.f };
    seg('pn-w', [['off', 'Defense chooses'], ['def', 'Offense chooses']], () => F[s.f][0], v => { if (v === F[s.f][0]) return; LAST[F[s.f][0]] = s.f; s.f = LAST[v]; fouls(); c() }); fouls(); $('pn-f').onchange = e => { s.f = e.target.value; c() };
    seg('pn-d', [[1, '1st'], [2, '2nd'], [3, '3rd']], () => s.dn, v => { s.dn = v; c() }); seg('pn-qt', Q, () => s.q, v => { s.q = v; c() });
    sets = [slide('pn-y', s, 'ytg', c, v => v), slide('pn-yl', s, 'yl', c, v => T.cap(T.spot(v))), slide('pn-g', s, 'gain', c, gain), slide('pn-s', s, 'sd', c, v => T.cap(T.sc(v))), slide('pn-t', s, 't', c, T.mmss)]; choice();
    const h = () => touch(); seg('pt-m', [['td', 'On the touchdown'], ['k15', 'Personal foul on a good kick'], ['k5', 'Offside on a good kick']], () => d.m, v => { d.m = v; h() }); seg('pt-q', Q, () => d.q, v => { d.q = v; h() });
    dset = [slide('pt-s', d, 'sd', h, v => T.cap(T.sc(v))), slide('pt-t', d, 't', h, T.mmss)]; touch();
    const pf = () => points(); $('pf-f').innerHTML = Object.entries(FF).map(([i, v]) => `<option value="${i}">${v[0]}</option>`).join(''); $('pf-f').value = k.f; $('pf-f').onchange = e => { k.f = e.target.value; pf() }; seg('pf-q', Q, () => k.q, v => { k.q = v; pf() });
    ksets = [slide('pf-d', k, 'ytg', pf, v => v), slide('pf-y', k, 'yl', pf, v => T.cap(T.spot(v))), slide('pf-s', k, 'sd', pf, v => T.cap(T.sc(v))), slide('pf-t', k, 't', pf, T.mmss)]; points();
    L = await get('penalties.json'); season();
  }
  // one penalty choice on the Live page. Tap it for both options
  const FL = { p: r => `${r.ch === 'accept' ? 'accepted' : 'declined'} ${/^[AEIOU]/.test(r.foul) ? 'an' : 'a'} ${r.foul.toLowerCase().replace(/^(offensive|defensive) /, '')} penalty`.replace(/ an? (offside|holding|pass interference|ineligible|illegal|tripping|too many)/, ' $1').replace(/^(\w+) (.*?) penalty$/, '$1 the $2 penalty'), f: r => r.ch === 'take' ? 'took 3 points off the board' : 'kept the 3 with a flag on the kick', x: r => r.ch === 'take' ? 'took the extra point off to go for 2' : 'kept the extra point with a flag on it', t: r => r.ch === 'two' ? 'went for 2 after a flag on the touchdown' : 'kicked after a flag on the touchdown' };
  function live(r, helpers, open, toggle) {
    T ??= helpers; // the Live page can need these before the penalties page has been opened
    const b = document.createElement('button'), d = document.createElement('div'), box = document.createElement('div'), sd = r.k === 'p' && r.by === 'off' ? -r.sd : r.sd, N = { p: ['Accept', 'Decline'], f: ['Take them off', 'Keep the 3'], x: ['Go for 2', 'Keep the point'], t: ['Go for 2', 'Kick'] }[r.k];
    const tag = r.late ? 'Late, not graded' : r.cost >= .02 ? 'Wrong, −' + pts(r.cost) : r.edge < .02 ? 'Toss-up' : 'Right'; b.type = 'button'; b.className = 'call'; b.ariaExpanded = open; b.dataset.p = r.id;
    b.innerHTML = `<b>${T.esc(r.me)}: ${T.esc(FL[r.k](r))}</b><span class="r ${r.late || (r.cost < .02 && r.edge < .02) ? '' : r.cost >= .02 ? 'bad' : 'good'}">${tag}</span><span class="mut">${T.esc(r.g)}. ${T.esc(T.cap(T.sc(sd)))}, ${T.mmss(r.t)} left in Q${r.q}</span><span class="r mut">Penalty</span>`;
    const sp = (x, tm) => T.esc(dd(x).replace(/own (\d+)/, `${r.tm} $1`).replace(/opp\. (\d+)/, `${r.op} $1`)), sit = r.k === 'p' ? `${sp(r)}. The play ${r.gain < 0 ? 'lost ' + -r.gain : r.gain ? 'gained ' + r.gain : 'gained nothing'}.` : r.k === 'f' ? `${sp(r)}. The ${r.yl + 18}-yard field goal was good.` : r.k === 'x' ? 'The extra point was good.' : 'The touchdown counted.';
    const opt = r.k === 'p' ? `Accepting meant ${sp(r.acc)}. Declining meant ${r.dec ? sp(r.dec) : 'the touchdown stands'}.` : r.k === 'f' ? `Taking them off meant ${sp(r.acc)}. Keeping them meant ${T.sc(r.sd + 3)}.` : r.k === 'x' ? 'Taking the point off meant going for 2 from the 1.' : 'They could kick from about the 7 or go for 2 from the 1.';
    d.className = 'lp'; d.hidden = !open; d.innerHTML = `<p>${sit} ${T.esc(r.foul)} on ${T.esc(r.k === 'p' && r.by === 'off' ? r.tm : r.op)}. ${opt}</p>` + (r.late ? '<p class="gap">This late, clock rules after a penalty decide too much for us to grade it yet.</p>' : `${bar(N[0], r.A, 'go')}${bar(N[1], r.B, 'fg')}<p class="gap">${{ accept: 'Accepting', decline: 'Declining', two: 'Going for 2', kick: 'Kicking', take: r.k === 'f' ? 'Taking them off' : 'Going for 2', keep: r.k === 'f' ? 'Keeping the 3' : 'Keeping the point' }[r.best]} gave them the better chance to win${r.edge < .02 ? ', but not by enough to call it wrong' : ''}.</p>`) + '<p class="gap"><a href="/penalties">Try your own on the penalties page</a></p>';
    b.onclick = () => { d.hidden = !d.hidden; b.ariaExpanded = !d.hidden; toggle(r.id, !d.hidden) }; box.append(b, d); return box;
  }
  // links from the front page open the right calculator
  let goTab = null, want = null;
  function go(v) { if (v !== 'real' && !goTab) { want = v; return } if (v !== 'real') goTab(v); document.getElementById(v === 'real' ? 'flag-real' : 'flag-try')?.scrollIntoView() }
  return { init, live, go };
})();
