// The penalties page: a real play to call, accept or decline, flags on a touchdown, and this season's real choices
window.FLAGS = (() => {
  let T, $, L = null;
  const P1 = x => (x * 100).toFixed(1) + '%', P0 = x => Math.round(x * 100) + '%', pts = x => Math.abs(x * 100).toFixed(1);
  const get = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json() }), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const seg = (id, opts, now, go) => { $(id).querySelectorAll('button').forEach(b => b.remove()); for (const [v, t] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.ariaPressed = v === now(); b.onclick = () => { go(v); seg(id, opts, now, go) }; $(id).append(b) } };
  const bar = (n, x, k) => `<div class="opt w3"><span>${n}</span><span><i class="${k}" style="width:${Math.max(1, x * 100)}%"></i></span><b>${P1(x)}</b></div>`;
  const game = (o = {}) => window.ENGINE.game({ fix: 1, spread: 0, total: 45, home: .5, outdoors: true, recv2h: false, pt: 3, dt: 3, a: { b: 1 }, ...o });
  const dd = x => `${['', '1st', '2nd', '3rd', '4th'][x.dn]} & ${x.yl <= x.ytg ? 'goal' : x.ytg} at ${T.spot(x.yl)}`;
  const sp = (x, r) => dd(x).replace(/own (\d+)/, `${r.tm} $1`).replace(/opp\. (\d+)/, `${r.op} $1`);
  const size = e => Math.abs(e) < .01 ? 'Toss-up' : Math.abs(e) < .02 ? 'Close' : '';
  // say it as a change in win chance, so it never gets mixed up with points on the scoreboard
  const lift = (who, name, hi, lo, sure) => `<p>${name} ${Math.abs(hi - lo) < .001 ? 'barely changes' : 'raises'} ${who} chance to win${Math.abs(hi - lo) < .001 ? '' : ` from ${P1(Math.min(hi, lo))} to <b>${P1(Math.max(hi, lo))}</b>`}.${Math.abs(hi - lo) < .01 && !sure ? ' That is too close to call it wrong either way.' : ''}</p>`;
  const ms = e => { const k = size(e); return k === 'Toss-up' ? 'Our model calls it a' : k ? 'Our model calls it' : 'Our model suggests' };
  const lab = (e, a, b) => { const k = size(e), n = e > 0 ? a : b; return k ? `${k}, leans ${n.toLowerCase()}` : n };

  /* what is this page: one flag where the play decides the answer, worked out live so it always matches the calculator */
  function about() {
    const S = { dn: 3, ytg: 10, yl: 60, sd: 0, q: 2, t: 600 }, G = game();
    $('ab-x').innerHTML = [9, 0].map(g => { const r = PENALTY.flag(G, S, g, { by: 'off', yds: 10, first: 0 }), a = 1 - r.A, d = 1 - r.B, e = a - d, n = x => dd(x).split(' at ')[0];
      return `<div class="pq pd"><h4>${g ? `The play gained ${g}` : 'The play gained nothing'}</h4><p>Decline and it is ${n(r.dec)}. Accept and it is ${n(r.acc)}.</p>${bar('Accept', a, 'go')}${bar('Decline', d, 'fg')}<p class="gap"><b>${Math.abs(e) < .01 ? 'A toss-up.' : e > 0 ? 'Accept.' : 'Decline.'}</b> ${Math.abs(e) < .01 ? 'The two are less than 1% apart, so either is fine.' : `It raises the defense\u2019s chance to win by ${pts(e)}%.`}</p>${g ? '' : `<p class="gap"><b>When declining is the smart pick:</b> if they are going to punt on 4th & 10, declining gets you the ball. Accepting gives them another snap. They convert 3rd & 20 about ${P0(PENALTY.convert(3, r.acc.ytg, r.acc.yl))} of the time, and a flag on your defense could hand them an automatic 1st down. The punt might start you a little deeper, but you have the ball and none of that risk.</p>`}</div>` }).join('');
  }

  /* accept or decline */
  const F = { hold: ['off', 'Holding or pass interference (10)', 10, 0], five: ['off', 'Illegal shift or formation (5)', 5, 0], offs: ['def', 'Offside (5)', 5, 0], dh: ['def', 'Holding (5 and a 1st down)', 5, 1] };
  const s = { f: 'hold', dn: 3, ytg: 10, yl: 60, gain: 6, sd: 0, q: 2, t: 600 }; let sets = [];
  const LAST = { off: 'hold', def: 'offs' }, NM = { hold: 'called for holding', five: 'called for an illegal shift', offs: 'offside', dh: 'called for holding' };
  const foul = () => ({ by: F[s.f][0], yds: F[s.f][2], first: F[s.f][3] });
  function choice() {
    s.ytg = Math.min(s.ytg, s.yl); $('pn-g').max = Math.min(30, s.yl - 1); s.gain = Math.min(s.gain, s.yl - 1); sets.forEach(f => f());
    const G = game(), off = foul().by === 'off', r = PENALTY.flag(G, s, s.gain, foul()), w = x => off ? 1 - x : x, e0 = r.best === 'accept' ? r.edge : -Math.abs(r.edge), ev = r.dec ? PENALTY.even(r.acc, r.dec, foul().by) : 0, pl = PENALTY.plain(r.acc, r.dec, foul().by), dir = pl ? pl === 'accept' ? 1 : -1 : e0 > 0 ? 1 : -1, big = pl ? 1 : Math.max(Math.abs(e0), ev * dir > 0 && (Math.max(w(r.A), w(r.B)) < .2 || Math.min(w(r.A), w(r.B)) > .8) ? Math.abs(ev) : 0), e = dir * big, who = off ? 'The defense' : 'The offense';
    const g = s.gain, did = g < 0 ? `loses ${-g}` : g === 0 ? 'gains nothing' : `gains ${g}`;
    $('pn-ex').innerHTML = `<b>The example:</b> ${T.esc(dd({ dn: s.dn, ytg: s.ytg, yl: s.yl }))}. The play ${did}, but the ${off ? 'offense' : 'defense'} is ${NM[s.f]}. <b>${who} chooses.</b> Change anything below.`;
    $('pn-out').innerHTML = `<p class="mut">${who} chooses. ${ms(e)} ${INFO.at('model')}</p><p class="big">${lab(e, 'Accept', 'Decline')}</p>${lift(off ? 'the defense\u2019s' : 'the offense\u2019s', e > 0 ? 'Accepting' : 'Declining', w(r.A), w(r.B), big >= .01)}${field([['Accept', dd(r.acc), P1(w(r.A)), r.acc, e > 0], ['Decline', r.dec ? dd(r.dec) : 'The touchdown stands', P1(w(r.B)), r.dec, e <= 0]], s.yl)}` +
      `<p class="gap">${why(r, off)}${pl ? ' This one is easy: it is better on every count.' : Math.abs(e0) < .01 && big >= .01 ? ` In a game this lopsided, neither choice moves the chance to win much, but in an even game it would be worth ${pts(ev)}%.` : ''}</p>${r.dec ? record(r.acc, r.dec) : ''}${late() ? '<p class="gap"><b>Rough this late.</b> Under 40 seconds, 10-second runoffs and the clock can decide more than the yards.</p>' : ''}`;
    const lo = Math.max(-10, s.yl - 99), hi = Math.min(20, s.yl - 1), V = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), R = V.map(v => PENALTY.flag(G, s, v, foul()));
    $('pn-c').replaceChildren(...V.map((v, i) => { const x = R[i], a = x.best === 'accept', b = document.createElement('button'); b.type = 'button'; b.className = (a ? 'go' : 'fg') + (Math.abs(x.edge) < .01 ? ' toss' : '') + (v === s.gain ? ' now' : ''); b.title = b.ariaLabel = `${v < 0 ? 'Loss of ' + -v : 'Gain of ' + v}: ${a ? 'accept' : 'decline'} by ${pts(x.edge)}`; b.onclick = () => { s.gain = v; choice() }; return b }));
    $('pn-cx').innerHTML = `<span>${lo < 0 ? 'Loss of ' + -lo : 'No gain'}</span><span>Gain of ${hi}</span>`;
    // the shortest gain where the answer settles
    const clear = V.filter((v, i) => R[i].best === (off ? 'accept' : 'decline') && Math.abs(R[i].edge) >= .02), f = clear.find(v => V.filter(u => u >= v).every(u => clear.includes(u)));
    $('pn-r').textContent = f == null ? 'No gain here makes it a clear call.' : off ? `The defense should clearly accept once the play gained ${f <= 0 ? 'anything' : f + ' or more'}.` : `The offense should clearly decline once the play gained ${f <= 0 ? 'anything' : f + ' or more'}.`;
  }
  const late = () => s.q % 2 === 0 && s.t <= 40;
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
    o.innerHTML = `<p class="mut">${ms(r.edge)} ${INFO.at('model')}</p><p class="big">${lab(r.edge, 'Go for 2', b)}</p>${lift('their', r.edge > 0 ? 'Going for 2' : td ? 'Kicking' : 'Keeping the point', r.go, other)}${bar('Go for 2', r.go, 'go')}${bar(b, other, 'fg')}<p class="gap">${td ? `The kick moves up to about the 7 and is good ${P0(r.k)} of the time.` : `Keeping the point moves the kickoff to ${d.m === 'k15' ? 'midfield, and the other team starts near its own 20' : 'the 40, which gains only a couple of yards'}. An average kickoff leaves them near their own 31.`} Going for 2 is from the 1, which works ${P0(r.c2)} of the time. <b>It has to work ${P0((other - r.w0) / (r.w2 - r.w0))} of the time to be the better choice.</b></p>${thin(r.edge, .08 * (r.w2 - r.w0))}`;
  }

  /* points off the board */
  const FF = { five: ['Offside or running into the kicker (5)', 5, 0, 0, 'offside'], hold: ['Defensive holding (5 and a 1st down)', 5, 1, 0, 'called for holding'], big: ['Personal foul or leverage (15 and a 1st down)', 15, 1, 1, 'flagged for a personal foul'] };
  const k = { f: 'five', dn: 4, ytg: 6, yl: 15, sd: 0, q: 2, t: 600 }; let ksets = [];
  function points() {
    k.ytg = Math.min(k.ytg, k.yl); ksets.forEach(f => f()); const G = game(), [, y, first, ko, nm] = FF[k.f], r = PENALTY.fieldgoal(G, k, y, first, ko), one = r.acc.dn === 1;
    $('pf-ex').innerHTML = `<b>The example:</b> a ${k.yl + 18}-yard field goal is good on ${T.esc(dd(k))}, but the defense is ${nm}. <b>The offense chooses.</b> Change anything below.`;
    $('pf-out').innerHTML = `<p class="mut">${ms(r.edge)} ${INFO.at('model')}</p><p class="big">${lab(r.edge, 'Take them off', 'Keep the 3')}</p>${lift('their', r.edge > 0 ? 'Taking the 3 off' : 'Keeping the 3', r.take, r.keep)}${field([['Take them off', dd(r.acc), P1(r.take), r.acc, r.edge > 0], ['Keep the 3', `${T.cap(T.sc(k.sd + 3))}, kicking off${ko ? ' from midfield' : ''}`, P1(r.keep), null, r.edge <= 0]], k.yl)}<p class="gap">${one ? 'A new 1st down this close scores a touchdown often enough to risk the 3, and another field goal is usually still there if it stalls.' : `It is still 4th down, so taking the 3 off means going for it. Teams convert ${T.esc(dd(r.acc)).split(' at ')[0]} here about ${P0(G.fourth({ q: k.q, t: k.t, sd: k.sd, ytg: r.acc.ytg, yl: r.acc.yl }).pc)} of the time.`}</p>${lateK() ? '<p class="gap"><b>Rough this late.</b> Under 40 seconds, the clock can decide more than the yards.</p>' : ''}`;
    $('pf-st').hidden = !!first; if (first) return;
    const V = Array.from({ length: Math.min(15, k.yl) }, (_, i) => i + 1), R = V.map(v => PENALTY.fieldgoal(G, { ...k, ytg: v }, y, first, ko));
    $('pf-c').replaceChildren(...V.map((v, i) => { const x = R[i], a = x.edge > 0, b = document.createElement('button'); b.type = 'button'; b.className = (a ? 'go' : 'fg') + (Math.abs(x.edge) < .01 ? ' toss' : '') + (v === k.ytg ? ' now' : ''); b.title = b.ariaLabel = `4th & ${v}: ${a ? 'take them off' : 'keep the 3'} by ${pts(x.edge)}`; b.onclick = () => { k.ytg = v; points() }; return b }));
    $('pf-cx').innerHTML = `<span>4th & 1</span><span>4th & ${V.at(-1)}</span>`; const n = R.filter(x => x.edge >= .02).length, seq = R.findIndex(x => x.edge < .02);
    $('pf-r').textContent = !n ? 'No distance here makes it a clear call to take them off.' : seq < 0 ? 'Taking them off is the clear call at every distance here.' : seq ? `Taking them off is the clear call on 4th & ${seq === 1 ? '1' : '1 to ' + seq}.` : '';
  }
  const lateK = () => k.q % 2 === 0 && k.t <= 40;

  /* real choices: the decision of the week, plays to call, where coaches and our model split, the costliest, and every coach */
  const NM1 = r => (window.TEAM?.N[r] || r).split(' ').pop(), the = t => 'the ' + NM1(t), The = t => 'The ' + NM1(t);
  const wk = r => r.w > 18 || (r.se < 2021 && r.w > 17) ? 'Playoffs' : 'Week ' + r.w, mine = r => r.k === 'p' && r.by === 'off' ? -r.sd : r.sd;
  const OPT = { p: ['Accept', 'Decline'], f: ['Take them off', 'Keep the 3'], x: ['Go for 2', 'Keep the point'], t: ['Go for 2', 'Kick'] }, YES = { p: 'accept', f: 'take', x: 'take', t: 'two' };
  const ING = { p: ['Accepting', 'Declining'], f: ['Taking them off', 'Keeping the 3'], x: ['Going for 2', 'Keeping the point'], t: ['Going for 2', 'Kicking'] };
  const low1 = x => x[0].toLowerCase() + x.slice(1);
  const same = r => r.ev != null && (Math.max(r.A, r.B) < .2 || Math.min(r.A, r.B) > .8) && r.ev > 0 === (r.best === 'accept'), power = r => r.sure ? 1 : Math.max(r.edge, same(r) ? Math.abs(r.ev) : 0), toss = r => power(r) < .01, lean = r => !toss(r) && power(r) < .02;
  const hid = r => r.edge < .01 && !toss(r) ? `This one is hidden by a lopsided game. ${r.sure ? `It leaves ${T.esc(the(r.me))} better off on every count, but` : 'But'} ${Math.abs(r.sd) > 8 ? `with ${T.esc(the(r.me))} ${T.sc(mine(r))}` : 'here'}, it only moved their chance to win by ${pts(r.edge)}%.${!r.sure || Math.abs(r.ev) >= .01 ? ` In an even game it would be worth ${pts(r.ev)}%.` : ''}`.replace('. But with', '. With').replace('. But here', '. Here') : '';
  const yes = r => r.ch === YES[r.k], better = r => r.best === YES[r.k];
  const low = s => s.replace(/^(Offensive|Defensive) /, '').toLowerCase();
  // what each choice leads to
  const leads = r => r.k === 'p' ? [sp(r.acc, r), r.dec ? sp(r.dec, r) : 'the touchdown stands'] : r.k === 'f' ? [sp(r.acc, r), `${T.sc(r.sd + 3)}, kicking off`] : r.k === 'x' ? ['a 2-point try from the 1', `${T.sc(r.sd + 1)}, kicking off with the penalty yards`] : ['a 2-point try from the 1', 'an extra point from about the 7'];
  function story(r) {
    const g = r.gain, on = r.k === 'p' && r.by === 'off' ? r.tm : r.op, flag = `${The(on)} are flagged for ${low(r.foul)}`;
    if (r.k === 'p') return `${The(r.tm)} have ${sp(r, r)}. The play ${g < 0 ? 'loses ' + -g : g ? 'gains ' + g : 'gains nothing'}, and ${flag[0].toLowerCase() + flag.slice(1)}. ${The(r.me)} choose.`;
    if (r.k === 'f') return `${The(r.tm)} make a ${r.yl + 18}-yard field goal on ${sp(r, r)}, but ${flag[0].toLowerCase() + flag.slice(1)}.`;
    return r.k === 'x' ? `${The(r.tm)} make the extra point, but ${flag[0].toLowerCase() + flag.slice(1)}.` : `${The(r.tm)} score a touchdown, and ${flag[0].toLowerCase() + flag.slice(1)}. It has to be used on the try.`;
  }
  const ask = r => ({ p: 'Accept it or decline it?', f: 'Take the 3 off the board, or keep it?', x: 'Take the point off and go for 2, or keep it?', t: 'Kick from closer, or go for 2 from the 1?' })[r.k];
  const DID1 = { accept: 'accepted', decline: 'declined', two: 'went for 2', kick: 'kicked' }, did = r => DID1[r.ch] || (r.k === 'f' ? r.ch === 'take' ? 'took the points off' : 'kept the 3' : r.ch === 'take' ? 'went for 2' : 'kept the point');
  const meta = r => `${wk(r)}, ${T.esc(r.g)}. ${T.mmss(r.t)} left in Q${r.q}, ${T.esc(NM1(r.me))} ${T.sc(mine(r))}`;
  // why the numbers lean that way, in a sentence
  function because(r) {
    if (r.k === 'p') return why(r, r.by === 'off');
    if (r.k === 'f') return r.acc.dn === 1 ? 'A new 1st down this close scores a touchdown often enough to risk the 3.' : `It is still 4th down, so taking the 3 off means going for it. Teams convert ${sp(r.acc, r).split(' at ')[0]} here about ${P0(window.ENGINE.game({ spread: r.spread || 0, total: r.total || 45, home: r.home ? 1 : 0, outdoors: true, recv2h: false, pt: 3, dt: 3 }).fourth({ q: r.q, t: r.t, sd: r.sd, ytg: r.acc.ytg, yl: r.acc.yl }).pc)} of the time.`;
    return 'Going for 2 from the 1 works about 57% of the time for an average team.';
  }
  function next(r) {
    const dr = { Punt: 'a punt', Touchdown: 'a touchdown', 'Field goal': 'a field goal', 'Missed field goal': 'a missed field goal', Turnover: 'a turnover', 'Turnover on downs': 'a stop on 4th down', 'End of half': 'the end of the half', 'Opp touchdown': 'a touchdown for the other team', Safety: 'a safety' }[r.dr || r.res];
    if (r.k === 't' || r.k === 'x') return r.ok == null ? '' : `<p class="gap"><b>What happened next:</b> ${r.ch === 'kick' || r.ch === 'keep' ? 'the kick was' : 'the 2-point try was'} ${r.ok ? 'good' : 'no good'}.</p>`;
    if (r.k === 'f' && r.ch === 'keep') return '';
    return dr || r.nx ? `<p class="gap"><b>What happened next:</b> ${dr ? `the drive ended in ${dr}. ` : ''}${r.nx ? `<span class="mut">Next play: ${T.esc(r.nx)}</span>` : ''}</p>` : '';
  }
  // going for 2 from the 1 has only been tried 147 times since 2015. Say so wherever an answer leans on it
  const thin = (e, sw) => `<p class="lim"><b>Limited data.</b> Teams have gone for 2 from the 1 only 147 times since 2015, while most of this site rests on thousands of plays. This is our best guess.${sw ? Math.abs(e) < sw ? ' The real answer could go either way.' : ' It holds up even if the 2-point try works 8% less or more often than we think.' : ''}</p>`;
  // each option as a strip of field, all on the same stretch. O: [name, where it leads, chance to win, the snap, is it the better one]
  function field(O, from) {
    const S = O.filter(o => o[3]).map(o => o[3]), W = S.length ? STRIP.range([...S, ...(from != null ? [{ yl: from }] : [])]) : null;
    return `<div class="ops">${O.map(([n, l, p, st, w]) => `<div class="op${w ? ' dw' : ''}"><div class="oh"><b>${n}</b><span class="mut">${T.esc(l)}</span><strong>${p}</strong></div>${st ? STRIP.lane(st, W, from, T.esc(`${n}: ${l}`)) : ''}</div>`).join('')}</div>${S.length ? `<p class="fk mut sm"><span><i class="bl"></i>Ball</span><span><i class="ln1"></i>1st down</span>${from != null ? '<span><i class="sn"></i>Where the play started</span>' : ''}<span>The offense goes right</span></p>` : ''}`;
  }
  // what has really happened from each spot since 2015: touchdowns when both are goal to go, and otherwise how often teams got a new 1st down
  let RT = null;
  function record(acc, dec) {
    if (!RT || !dec || acc.dn > 3 || dec.dn > 3) return ''; const goal = x => x.ytg >= x.yl, g = goal(acc) && goal(dec); if (!g && (goal(acc) || goal(dec))) return '';
    const get1 = x => g ? RT.g[x.dn + '_' + x.yl] : RT.s[x.dn + '_' + x.ytg], a = get1(acc), d = get1(dec); if (!a || !d) return '';
    const at = (x, r) => `${['', '1st', '2nd', '3rd'][x.dn]} & ${g ? `goal ${r[2] === r[3] ? 'at the ' + r[2] : `from the ${r[2]} to ${r[3]}`}` : r[2] === r[3] ? r[2] : `${r[2]} to ${r[3]}`}`, n = x => x.toLocaleString('en-US');
    return `<p class="gap"><b>What really happens:</b> since 2015, teams have ${g ? 'scored a touchdown' : 'got a new 1st down'} ${P0(a[0])} of the time from ${at(acc, a)} and ${P0(d[0])} from ${at(dec, d)}. <span class="mut sm">${n(a[1])} and ${n(d[1])} plays.</span></p>`;
  }
  // the whole decision: options, what they did, what our model suggests, what came next
  function full(r, me) {
    const [a, b] = leads(r), [x, y] = OPT[r.k], Y = better(r), k = r.cost;
    const X = low1(ING[r.k][Y ? 0 : 1]), say = toss(r) ? 'Our model calls it a toss-up' : lean(r) ? `Our model leans toward ${X}` : `Our model suggests ${X}`, cost = k < .01 ? '' : r.alt == null ? ` That cost them ${pts(k)}% of their chance to win.` : ` That likely cost them ${pts(k)}% of their chance to win, ${r.alt < .0005 ? 'but it may have cost nothing' : `and at least ${pts(r.alt)}%`} ${INFO.at('spot')}.`;
    return `<p class="big">${say} ${INFO.at('model')}</p><p>${me ? `You picked ${low1(ING[r.k][me === YES[r.k] ? 0 : 1])}. ` : ''}${T.esc(The(r.me))} ${did(r)}.${cost}</p>` +
      field([[x, a, P1(r.A), r.acc, Y], [y, b, P1(r.B), r.k === 'p' ? r.dec : null, !Y]], r.k === 'p' ? r.yl : null) + `<p class="mut sm">The percentages are ${T.esc(the(r.me))}' chance to win after each choice.</p>` +
      `<p class="gap">${toss(r) ? `${ING[r.k][Y ? 0 : 1]} is better by ${pts(r.edge)}%, which is too close to call either one wrong.` : hid(r) || `${ING[r.k][Y ? 0 : 1]} is better by ${pts(r.edge)}%${lean(r) ? '. That is a lean, not a sure thing' : ''}.`} ${because(r)}</p>` + (r.k === 'p' ? record(r.acc, r.dec) : '') + (r.k === 't' || r.k === 'x' ? thin(r.edge, r.sw) : r.k === 'p' && r.acc.dn > 1 && r.acc.ytg >= 25 ? '<p class="lim"><b>Rough number.</b> Teams only face 3rd &amp; 25 or longer about 50 times a season, so there is less to go on here than on most plays.</p>' : '') + next(r) +
      `<p class="gap lk"><button type="button" class="ln" data-gm="${r.se === yr0 ? r.w + '|' + T.esc(r.tm) : ''}" ${r.se === yr0 ? '' : 'hidden'}>See the ${T.esc(NM1(r.tm))}' 4th downs in this game</button>${window.TEAM?.has(r.me) ? ` <a href="/teams/${TEAM.SLUG[r.me]}">${T.esc(NM1(r.me))} team page</a>` : ''}<button type="button" class="ln" data-sh="${T.esc((r.id || '') + r.k)}" ${r.se ? '' : 'hidden'}>Share this play</button></p>`;
  }
  let yr0 = 0; const redo = [];
  const srt = a => [...a].sort((x, y) => y.cost - x.cost || y.edge - x.edge);
  // obvious ones teach nothing: a flag that gives up a first down, or a field goal traded for a new set of downs
  const easy = r => r.k === 'p' ? r.dec?.dn === 1 && r.by === 'off' || r.edge >= .03 && !r.cost : r.k === 'f' && r.acc.dn === 1;
  // points on the board first, then the costliest mistake, then the closest call in a one-score game
  function best(w, S) {
    const z = S.filter(r => r.w === w && !easy(r)), pt = z.filter(r => r.k !== 'p' && r.edge >= .01 && Math.abs(r.sd) <= 16).sort((a, b) => (b.k === 'f') - (a.k === 'f') || b.edge - a.edge)[0];
    if (pt) return pt; const bad = srt(z)[0]; if (bad && bad.cost >= .01) return bad;
    return z.filter(r => Math.abs(r.sd) <= 8 && r.q >= 3).sort((a, b) => a.edge - b.edge)[0] || bad;
  }
  /* one decision, either as a question or with the answer showing */
  let ask1 = true; const NO = { p: 'decline', f: 'keep', x: 'keep', t: 'kick' };
  function card(el, r, hide, done) {
    el.innerHTML = `<p class="mut">${r.se == null || r.se === yr0 ? '' : r.se + ', '}${meta(r)}</p><h3>${T.esc(NM1(r.me))}: ${low1(ask(r))}</h3><p>${T.esc(story(r))}</p><div class="ab" aria-live="polite"></div>`; const A = el.querySelector('.ab');
    if (!hide) { A.innerHTML = full(r); return }
    const [a, b] = leads(r), seg = document.createElement('div'); seg.className = 'seg gap pk2';
    const st = r.k === 'p' && r.dec ? [r.acc, r.dec] : [], W = st.length ? STRIP.range([...st, { yl: r.yl }]) : null;
    for (const [v, t, l, z] of [[YES[r.k], OPT[r.k][0], a, st[0]], [NO[r.k], OPT[r.k][1], b, st[1]]]) { const e = document.createElement('button'); e.type = 'button'; e.dataset.v = v; e.innerHTML = `<b>${t}</b><span>${T.esc(l)}</span>${z ? STRIP.lane(z, W, r.yl, '') : ''}`; e.onclick = () => { A.innerHTML = full(r, v); done?.(v === r.best || toss(r), A) }; seg.append(e) } A.append(seg);
    if (!done || done.skip) { const e = document.createElement('button'); e.type = 'button'; e.className = 'ln gap'; e.textContent = 'Just show me the answer'; e.onclick = () => { A.innerHTML = full(r) }; A.append(e) }
  }
  let lead = null;
  function week(S) {
    const W = [...new Set(S.map(r => r.w))].sort((a, b) => b - a), sel = $('pd-w'), draw = w => { lead = best(w, S); if (lead) card($('pd-lead'), lead, ask1); else $('pd-lead').innerHTML = '<p>No close decisions this week yet.</p>' };
    sel.innerHTML = W.map(w => `<option value="${w}">Week ${w}${w === W[0] ? ', this week' : ''}</option>`).join(''); sel.onchange = () => draw(+sel.value); draw(W[0]); if (lead) $('pn-tease').textContent = `Week ${lead.w}. ${NM1(lead.me)}: ${low1(ask(lead))}`; redo.push(() => draw(+sel.value));
  }
  /* you make the call: choices coaches split on, newest week first */
  const hs = x => { let h = 7; for (const c of x) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h };
  function quiz(S, K) {
    const near = S.filter(r => r !== lead && !easy(r) && Math.abs(r.sd) <= 14 && (r.k !== 'p' || r.edge >= .003 && (r.dec?.dn === 4 || r.cost >= .003 || r.by === 'def' && r.gain >= 4 && r.dec?.dn > 1 && r.acc.dn === r.dn))).sort((a, b) => b.w - a.w || (b.k !== 'p') - (a.k !== 'p') || hs(a.id) - hs(b.id));
    const sets = { now: near, pts: [...S.filter(r => r.k !== 'p'), ...K.filter(r => r.se !== yr0)].filter(r => r !== lead && !easy(r) && Math.abs(r.sd) <= 21).sort((a, b) => hs(a.id) - hs(b.id)) };
    let set = 'now', i = 0, n = 0, hit = 0; const Q = $('pq-c'), draw = () => { const p = sets[set]; if (!p.length) { Q.innerHTML = '<p>Real plays will show up here once the season starts.</p>'; return } card(Q, p[i % p.length], true, (ok, A) => { n++; if (ok) hit++; const d = document.createElement('p'); d.className = 'gap'; d.innerHTML = `<button type="button" class="pri">Next flag</button> <span class="mut">You are ${hit} of ${n}</span>`; d.firstChild.onclick = () => { i++; draw(); scrollTo(0, 0) }; A.append(d) }) };
    seg('pq-k', [['now', 'Latest flags'], ['pts', 'Points on the board since 2015']], () => set, v => { set = v; i = 0; draw() }); draw();
  }
  /* a stop on 3rd down with a flag on the offense: how often coaches gave the stop back */
  const two2 = (n, a, b, x, y) => `<div class="opt w3"><span>${x}</span><span><i class="t2" style="width:${a / n * 100}%"></i></span><b>${P0(a / n)}</b></div><div class="opt w3"><span>${y}</span><span><i class="go" style="width:${b / n * 100}%"></i></span><b>${P0(b / n)}</b></div>`;
  function splits(S) {
    const d4 = S.filter(r => r.k === 'p' && r.by === 'off' && r.dec?.dn === 4), G4 = [['They had 1 or 2 yards to go', 1, 2, 'A 4th down that short is one the offense may go for, so pushing them back is usually worth it.'], ['They had 3 to 9 yards to go', 3, 9, 'This is where they differ most. Coaches nearly always take the stop.'], ['They had 10 or more to go', 10, 99, 'The offense is kicking or punting either way, so it matters least here.']], big = d4.filter(r => better(r) && r.edge >= .01);
    $('ch-s').innerHTML = G4.map(([t, a, b, w]) => { const x = d4.filter(r => r.dec.ytg >= a && r.dec.ytg <= b), n = x.length, y = x.filter(yes).length, z = x.filter(better).length; return n ? `<div class="pq"><h4>${t}</h4><p>Out of ${n} stops, coaches took the penalty ${y} time${y === 1 ? '' : 's'}. Our model would have taken it ${z} times.</p>${two2(n, y, z, 'Coaches', 'Our model')}<p class="mut sm">${w}</p></div>` : '' }).join('') + `<p class="gap"><b>Are coaches wrong?</b> Mostly not. Most of these were close enough that either choice was fine. When taking the penalty was better by 1% or more, coaches took it ${big.filter(yes).length} of ${big.length} times.</p>`;
    $('ch-a').innerHTML = [...d4].sort((a, b) => b.edge - a.edge).map(r => `<li><details data-r="${T.esc(r.id + r.k)}"><summary><b>${T.esc(NM1(r.me))}: ${sp(r.dec, r).split(' at ')[0]}, or push them back to ${sp(r.acc, r).split(' at ')[0]}?</b><span class="mut">${T.cap(low(r.foul))}. ${meta(r)}</span></summary><div class="cd"></div></details></li>`).join(''); $('ch-n').textContent = `See all ${d4.length} of these plays`;
  }
  // when we cannot tell where a hold was, the least it could have cost goes next to our best guess
  const loss = r => `−${pts(r.cost)}%` + (r.alt == null || r.cost < .01 ? '' : ` likely, ${r.alt < .0005 ? 'maybe 0' : `at least −${pts(r.alt)}%`}`);
  const row = r => `<li><details data-r="${T.esc(r.id + r.k)}"><summary><b>${T.esc(NM1(r.me))}${ask1 ? `: ${low1(ask(r))}` : ` ${did(r)}`}</b>${ask1 ? '' : ` <b class="bad">${loss(r)}</b>`}<span class="mut">${T.esc(r.foul)}. ${r.se === yr0 ? '' : r.se + ', '}${meta(r)}</span></summary><div class="cd"></div></details></li>`;
  const opened = e => { const d = e.target; if (d.dataset?.r && d.open && !d.dataset.in) { d.dataset.in = 1; const r = L.find(x => x.id + x.k === d.dataset.r); card(d.querySelector('.cd'), r, d.closest('#ph-l,#ph-m') ? false : ask1, d.closest('#pc-ls') ? tally(r) : null); d.querySelector('.cd>.mut')?.remove() } };
  /* take it or decline it: a flag on the offense, by down, by where the play left them. Tap a square to see why */
  const CH = { y: 10, m: 'mid', d: 3, at: [60, 4] }, MOM = { mid: ['Tied, 2nd quarter', { q: 2, t: 480, sd: 0 }], up: ['Defense up 4, 6:00 left', { q: 4, t: 360, sd: -4 }], dn: ['Defense down 4, 6:00 left', { q: 4, t: 360, sd: 4 }] };
  function chart() {
    const G = game(), N = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15], Y = [80, 70, 60, 50, 40, 30, 20], z = MOM[CH.m][1], nx = ['', '2nd', '3rd', '4th'][CH.d];
    const run = (y, n) => { const st = y + 10 - n; return st > 99 || n > y ? null : PENALTY.flag(G, { ...z, dn: CH.d, ytg: 10, yl: st }, 10 - n, { by: 'off', yds: CH.y, first: 0 }) };
    if (!run(...CH.at)) CH.at = [60, 4];
    $('ch-c').innerHTML = `<table class="chg"><thead><tr><th scope="col"><span class="vh">Ball on</span></th>${N.map(n => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>${Y.map(y => `<tr><th scope="row">${T.cap(T.spot(y)).replace('Midfield', '50').replace('Own', 'Their').replace('Opp.', 'Your')}</th>${N.map(n => { const r = run(y, n); if (!r) return '<td></td>'; const a = r.best === 'accept', c = Math.abs(r.edge) < .01, f = CH.at[0] === y && CH.at[1] === n; return `<td><button type="button" class="${c ? 'e' : a ? 'a' : 'd'}" data-y="${y}" data-n="${n}" aria-pressed="${f}" aria-label="${nx} and ${n}, ${T.spot(y)}: ${c ? 'toss-up' : a ? 'accept' : 'decline'}">${c ? '\u00b7' : a ? 'A' : 'D'}</button></td>` }).join('')}</tr>`).join('')}</tbody></table>`;
    $('ch-c').onclick = e => { const b = e.target.closest('[data-y]'); if (b) { CH.at = [+b.dataset.y, +b.dataset.n]; chart() } };
    const [y, n] = CH.at, r = run(y, n), a = r.best === 'accept', e = Math.abs(r.edge), S0 = { dn: CH.d, ytg: 10, yl: y + 10 - n }, sd = x => dd(x).replace(/own (\d+)/, 'their $1').replace(/opp\. (\d+)/, 'your $1');
    $('ch-r').innerHTML = `<div class="pq pd"><p class="mut">${nx} & ${n}, ball on ${T.spot(y) === 'midfield' ? 'the 50' : sd({ dn: 1, ytg: 10, yl: y }).split(' at ')[1]}</p><p class="big">${e < .01 ? 'Toss-up' : e < .02 ? a ? 'Leans accept' : 'Leans decline' : a ? 'Accept' : 'Decline'}</p><p>It was ${sd(S0)}. The play ${n < 10 ? 'gained ' + (10 - n) : n === 10 ? 'gained nothing' : 'lost ' + (n - 10)}, and the offense was flagged ${CH.y} yards.</p>${field([['Accept', sd(r.acc), P1(1 - r.A), r.acc, a], ['Decline', sd(r.dec), P1(1 - r.B), r.dec, !a]], S0.yl)}<p class="mut sm">The percentages are the defense's chance to win.</p><p class="gap">${e < .01 ? `Only ${pts(e)}% apart, so either one is fine.` : `${a ? 'Accepting' : 'Declining'} is better by ${pts(e)}%.`} ${CH.d === 3 ? `If they replay 3rd down, teams get the 1st down from there ${P0(PENALTY.convert(3, r.acc.ytg, r.acc.yl))} of the time.` : `Accepting gives them the down back, ${r.acc.yl - r.dec.yl} yards farther from the end zone than declining.`}</p></div>`;
    $('ch-w').textContent = `Across: how far they still had to go after the play, so ${nx} & 1 through ${nx} & 15. Down: where the ball was, on their side of the field or yours.`;
  }
  /* points off the board: made kicks with a flag on the defense */
  let PT = [];
  function board(K, X1) {
    PT = K.filter(r => r.ch === 'take' && r.res).sort((a, b) => b.se - a.se || b.w - a.w); const of = (A, f) => A.filter(f).length, td = r => r.res === 'Touchdown', fg = r => r.res === 'Field goal', f1 = K.filter(r => r.acc.dn === 1), f4 = K.filter(r => r.acc.dn === 4), sh = f4.filter(r => r.acc.ytg <= 2);
    const line = (t, A, w) => `<div class="pq"><h4>${t}</h4><p>${w}</p>${[['Touchdown', of(A, td), 'go'], ['Another field goal', of(A, fg), 'fg'], ['Nothing', A.length - of(A, td) - of(A, fg), 't2']].map(([n, x, c]) => `<div class="opt w3"><span>${n}</span><span><i class="${c}" style="width:${x / A.length * 100}%"></i></span><b>${P0(x / A.length)}</b></div>`).join('')}</div>`;
    $('ph-f').innerHTML = `<div class="pq"><h4>The flag gives a new 1st down</h4><p>Teams took the 3 off ${f1.filter(yes).length} of ${f1.length} times. Our model suggests it ${f1.filter(better).length} of ${f1.length}.</p>${two2(f1.length, f1.filter(yes).length, f1.filter(better).length, 'Coaches', 'Our model')}</div><div class="pq"><h4>It would still be 4th down</h4><p>Teams took the 3 off ${f4.filter(yes).length} of ${f4.length} times. Our model suggests it ${f4.filter(better).length} of ${f4.length}, and on 4th & 1 or 2 it is ${sh.filter(better).length} of ${sh.length}.</p>${two2(f4.length, f4.filter(yes).length, f4.filter(better).length, 'Coaches', 'Our model')}</div>`;
    $('ph-s').innerHTML = line('After a new 1st down', PT.filter(r => r.acc.dn === 1), 'How the drive ended.') + line('When it was still 4th down', PT.filter(r => r.acc.dn === 4), 'How the drive ended.');
    const tk = X1.filter(yes), md = X1.filter(better), clear = X1.filter(r => r.edge >= .01);
    $('ph-x').innerHTML = `<div class="pq"><h4>What teams did</h4><p>Teams took the point off ${tk.length} of ${X1.length} times since 2015, and made the 2-point try ${tk.filter(r => r.ok).length} of ${tk.length}.</p>${two2(X1.length, tk.length, md.length, 'Coaches', 'Our model')}</div><div class="pq"><h4>Why it is usually close</h4><p>The two choices were within 1% of each other ${X1.length - clear.length} of ${X1.length} times. When it did matter, keeping the point was better ${clear.filter(r => !better(r)).length} of ${clear.length} times.</p></div>`;
    const TM = [...new Set([...K, ...X1].map(r => r.tm))].sort(); $('ph-t').innerHTML = '<option value="">All teams</option>' + TM.map(t => `<option value="${t}">${T.esc(window.TEAM?.N[t] || t)}</option>`).join('');
    const BOX = { took: ['Took points off', r => yes(r)], kept: ['Kept the points', r => !yes(r)], all: ['Everything', () => true] }; $('ph-k').innerHTML = Object.entries(BOX).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
    const end = r => r.k === 'x' ? yes(r) ? r.ok ? 'made the 2' : 'missed the 2' : 'kept the point' : !yes(r) ? 'kept the 3' : { Touchdown: 'touchdown', 'Field goal': 'another field goal' }[r.res] || 'nothing, ' + low1(r.res || 'the drive ended');
    const li = r => `<li><details data-r="${T.esc(r.id + r.k)}"><summary><b>${T.esc(NM1(r.tm))}: ${end(r)}</b><span class="mut">${r.k === 'x' ? 'Extra point' : `${r.yl + 18}-yard field goal, ${sp(r.acc, r)} if they take it off`}. ${r.se} ${low1(wk(r))}, ${T.esc(r.g)}, ${T.sc(r.sd)}</span></summary><div class="cd"></div></details></li>`;
    const all = [...K, ...X1].sort((a, b) => b.se - a.se || b.w - a.w), fill = () => { const t = $('ph-t').value, f = BOX[$('ph-k').value][1], A = all.filter(r => f(r) && (!t || r.tm === t)); $('ph-n').textContent = `${A.length} plays, newest first`; $('ph-l').innerHTML = A.slice(0, 6).map(li).join('') || '<li class="gap">None for this team.</li>'; $('ph-m').innerHTML = A.slice(6).map(li).join(''); $('ph-d').hidden = A.length < 7 }; $('ph-t').onchange = $('ph-k').onchange = fill; fill();
    for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => { goTab(b.dataset.go); open('calc') };
  }
  // a picture of the play, with the answer or as a question
  function sharing(e) {
    const b = e.target.closest?.('[data-sh],[data-sa]'); if (!b) return; if (b.dataset.sh) { const n = document.createElement('span'); n.className = 'shq'; n.innerHTML = `Share it <button type="button" data-sa="q" data-id="${b.dataset.sh}">As a question</button> <button type="button" data-sa="a" data-id="${b.dataset.sh}">With the answer</button>`; b.replaceWith(n); return }
    const r = L?.find(x => x.id + x.k === b.dataset.id); if (!r) return; const q = b.dataset.sa === 'q', [a, c] = leads(r), Y = better(r), O = OPT[r.k];
    STRIP.share({ head: meta(r).replace(/&amp;/g, '&'), title: `${NM1(r.me)}: ${low1(ask(r))}`, story: story(r), from: r.k === 'p' ? r.yl : null, opts: [[O[0], a, q ? '' : P1(r.A), r.acc, Y], [O[1], c, q ? '' : P1(r.B), r.k === 'p' ? r.dec : null, !Y]], foot: q ? 'What would you do?' : `Our model ${toss(r) ? 'calls it a toss-up' : (lean(r) ? 'leans toward ' : 'suggests ') + low1(ING[r.k][Y ? 0 : 1])}. ${The(r.me)} ${did(r)}.${r.cost < .01 ? '' : r.alt == null ? ` Cost: ${pts(r.cost)}%.` : ` Likely cost: ${pts(r.cost)}%, ${r.alt < .0005 ? 'maybe nothing' : `at least ${pts(r.alt)}%`}.`}` }, `top-tactics-${NM1(r.me).toLowerCase()}-week-${r.w}`).then(t => { if (t) b.parentNode.textContent = t + '.' });
  }
  /* every coach, in team order. Not a ranking: one choice can be most of a season. Tap one for every choice */
  let CO = [], co = null, score = {}, pick = 'all';
  function coaches(S) {
    const C = {}, seen = {}; for (const r of S) (C[r.me + '|' + r.c] ??= { tm: r.me, c: r.c, a: [] }).a.push(r);
    CO = Object.values(C).sort((x, y) => x.tm.localeCompare(y.tm) || y.a.length - x.a.length); for (const c of CO) { const n = seen[c.tm] = (seen[c.tm] || 0) + 1; c.id = c.tm + (n > 1 ? '-' + n : ''); c.a.sort((x, y) => y.w - x.w || x.q - y.q || y.t - x.t) }
    const force = a => a.filter(r => r.k === 'p' && r.by === 'off' && r.dec?.dn === 4);
    $('pd-c').innerHTML = `<table class="tb ct"><thead><tr><th scope="col">Coach</th><th scope="col">Model agreed, or a toss-up ${INFO.at('agree')}</th><th scope="col">Accepted after a 3rd down stop ${INFO.at('third')}</th></tr></thead><tbody>${CO.map(c => { const f = force(c.a); return `<tr data-c="${c.id}"><th scope="row"><button type="button" class="ln">${T.esc(c.c || NM1(c.tm))}</button><span class="mut sm">${T.esc(NM1(c.tm))}</span></th><td>${c.a.filter(r => r.cost < .01).length} of ${c.a.length}</td><td>${f.length ? `<button type="button" class="ln" data-st="1">${f.filter(yes).length} of ${f.length}</button>` : 'No chances'}</td></tr>` }).join('')}</tbody></table>`;
    const same = S.filter(r => r.cost < .01).length; $('pc-w').innerHTML = `<b>Why does almost everyone look good?</b> Even with the obvious ones left out, most of these are close enough that either choice is fine. Coaches chose what our model would, or came within 1% of it, ${same} of ${S.length} times. So a high number does not mean a better coach, and this is not a ranking. The fun is in the plays themselves.`;
    $('pd-c').onclick = e => { const r = e.target.closest('[data-c]'); if (r) { pick = e.target.closest('[data-st]') ? 'stop' : 'all'; open('coach-' + r.dataset.c) } };
    redo.push(() => { score = {}; if (co) one(co.id) }); if (cur.startsWith('coach-')) view(cur);
  }
  // one coach: every choice, newest week first
  const stop = r => r.k === 'p' && r.by === 'off' && r.dec?.dn === 4, BY = { all: ['Every choice', () => true], stop: ['3rd down stops', stop], yes: ['Took the penalty', r => r.k !== 't' && yes(r)], no: ['Turned it down', r => r.k !== 't' && !yes(r)] };
  function one(id) {
    co = CO.find(c => c.id === id); if (!co) return false; const a = co.a, n = f => a.filter(BY[f][1]).length, p = a.filter(r => r.k === 'p'), pt = a.length - p.length, bad = a.filter(r => r.cost >= .01).length;
    $('pc-n').textContent = `${co.c || NM1(co.tm)}, ${NM1(co.tm)}`;
    $('pc-s').innerHTML = `He had ${a.length} real decisions this season. He accepted ${p.filter(yes).length} penalties and declined ${p.length - p.filter(yes).length}${pt ? `, plus ${pt} with points on the board` : ''}. Our model went the other way by 1% or more on ${bad || 'none'}${bad ? '' : ' of them'}.`;
    // taking or turning it down is the answer, so those lists only show with the answers on
    if (ask1 && (pick === 'yes' || pick === 'no')) pick = 'all'; const KS = Object.keys(BY).filter(k => !ask1 || k === 'all' || k === 'stop'); seg('pc-f', KS.map(k => [k, `${BY[k][0]} (${n(k)})`]), () => pick, k => { pick = k; list1() }); list1(); return true;
  }
  const where = r => r.k === 'p' ? `${sp(r, r)}, ${low(r.foul)}` : r.k === 'f' ? `Good ${r.yl + 18}-yard field goal, flag on the defense` : r.k === 'x' ? 'Good extra point, flag on the defense' : 'Touchdown, flag on the defense';
  function list1() {
    const A = co.a.filter(BY[pick][1]);
    $('pc-ls').innerHTML = A.map(r => `<li><details data-r="${T.esc(r.id + r.k)}"><summary><b>${T.esc(where(r))}</b><span class="mut">${ask1 ? '' : `<b class="${r.cost >= .01 ? 'bad' : ''}">${T.cap(did(r))}. ${r.cost >= .02 ? 'Model disagrees, ' + loss(r) : r.cost >= .01 ? 'Model leans the other way, ' + loss(r) : toss(r) || r.cost ? 'Toss-up' : 'Model agrees'}</b><br>`}${meta(r)}</span></summary><div class="cd"></div></details></li>`).join('') || '<li class="gap">None this season.</li>'; told();
  }
  const told = () => { const v = Object.values(score), n = v.length, s = co.c ? co.c.split(' ').pop() : 'the coach'; $('pc-k').textContent = !ask1 ? '' : n ? `You: ${v.filter(x => x[0]).length} of ${n} with our model. ${T.cap(s)}: ${v.filter(x => x[1]).length} of ${n}. A toss-up counts for both.` : 'Tap a play and make the call.' };
  function tally(r) { const f = ok => { score[r.id + r.k] = [ok, r.cost < .01]; told() }; f.skip = true; return f }
  function season() {
    const yr = yr0 = Math.max(...L.map(r => r.se)), ALL = L.filter(r => r.se === yr), S = ALL.filter(r => !r.ob), X1 = L.filter(r => r.k === 'x'), p = S.filter(r => r.k === 'p'), t = S.filter(r => r.k === 't'), K = L.filter(r => r.k === 'f'), two = t.filter(r => r.ch === 'two').length, n = (a, x) => a.filter(r => r.cost >= x).length, avg = a => a.reduce((x, r) => x + r.edge, 0) / a.length;
    week(S); quiz(S, [...K, ...X1]); splits(ALL, K);
    const top = srt(S).filter(r => r.cost >= .008), fill = () => { $('pn-h').innerHTML = `We looked at ${ALL.length.toLocaleString('en-US')} choices this season and left out ${ALL.length - S.length} that were obvious or came after the game was decided. Of the ${S.length} still here, ${n(S, .01)} gave up 1% or more of the team's chance to win, and ${n(S, .02)} gave up 2% or more ${INFO.at('cost')}. ${ask1 ? 'These cost the most. Tap one and see if you would have done better.' : 'Tap one to see it.'}`; $('pn-top').innerHTML = top.slice(0, 5).map(row).join(''); $('pn-l').innerHTML = top.slice(5).map(row).join(''); $('pf-l').innerHTML = srt(K).filter(r => r.cost >= .01).map(row).join('') };
    fill(); redo.push(fill); $('penalties').addEventListener('toggle', opened, true);
    const B = document.querySelectorAll('.askb button'), sw = () => { for (const b of B) b.ariaPressed = !!b.dataset.q === ask1 }; for (const b of B) b.onclick = () => { ask1 = !!b.dataset.q; T.put?.('quiz', ask1); sw(); redo.forEach(f => f()) }; sw();
    coaches(S); board(K, X1); $('penalties').addEventListener('click', sharing);
    const tk = K.filter(r => r.ch === 'take'), one = K.filter(r => r.acc.dn === 1), four = K.filter(r => r.acc.dn === 4), res = x => tk.filter(r => r.res === x).length, td = res('Touchdown'), fg = res('Field goal'), kept = four.filter(r => r.ch === 'keep');
    $('pf-h').innerHTML = `<b>What teams have done.</b> Since 2015 we could grade ${K.length} of these. Teams took the points off ${tk.length} times and kept them ${K.length - tk.length} times. After taking them off, they scored a touchdown ${P0(td / tk.length)} of the time (${td}), another field goal ${P0(fg / tk.length)} (${fg}) and nothing ${P0((tk.length - td - fg) / tk.length)} (${tk.length - td - fg}).`;
    $('pf-h2').innerHTML = `<b>These matter more than usual.</b> The gap between the two choices averages ${(avg(K) * 100).toFixed(1)}% of win chance here, against ${(avg(p) * 100).toFixed(1)}% for an ordinary accept or decline. When the flag gave a new 1st down, teams took it ${one.filter(r => r.ch === 'take').length} of ${one.length} times. When it was still 4th down, they kept the 3 in ${kept.length} of ${four.length}, and ${n(kept, .02)} of those cost 2% or more of their win chance.`;
    $('pt-l').innerHTML = `<b>This season:</b> a personal foul on a touchdown set this up ${t.length} times. Teams kicked ${t.length - two} times and went for 2 ${[, 'once', 'twice'][two] || two + ' times'}. Going for 2 was better in ${t.filter(r => r.best === 'two').length} of the ${t.length}, mostly by under 1%.`;
    $('pt-ls').innerHTML = [...t].reverse().map(r => `<li><b>${T.esc(r.me)} ${r.ch === 'two' ? 'went for 2' : 'kicked'}</b>, ${r.ok ? 'good' : 'no good'}. Week ${r.w}, ${T.esc(r.g)}, ${T.sc(r.sd)} after the touchdown, Q${r.q}. <span class="mut">${r.best === 'two' ? 'Going for 2' : 'Kicking'} was better by ${pts(r.edge)}% win chance.</span></li>`).join('');
    $('penalties').addEventListener('click', e => { const b = e.target.closest?.('[data-gm]'); if (b) { const [w, tm] = b.dataset.gm.split('|'); T.game?.(w, tm) } });
  }
  async function init(t) {
    T = t; $ = t.$; ask1 = t.get ? t.get('quiz', true) : true; for (const b of $('pd-nav').querySelectorAll('button')) b.onclick = () => open(b.dataset.v); $('pd-bk').onclick = back; $('ab-b').onclick = () => open('about'); $('ab-go').onclick = () => open('quiz'); if (want && !CALC.includes(want)) { const v = want; want = null; go(v) } else sync(); addEventListener('popstate', sync); document.addEventListener('click', e => { const a = e.target.closest?.('a[href="/penalties"]'); if (a && !e.ctrlKey && !e.metaKey) { if (here()) history.replaceState(null, '', '/penalties'); view('home') } }); PENALTY.data = await get('downs.json'); RT = await get('rates.json').catch(() => null); about(); seg('ch-f', [[10, 'Holding (10 yards)'], [5, 'Illegal shift or formation (5)']], () => CH.y, v => { CH.y = v; chart() }); seg('ch-d', [[3, '3rd down'], [2, '2nd down'], [1, '1st down']], () => CH.d, v => { CH.d = v; chart() }); seg('ch-m', Object.entries(MOM).map(([k, v]) => [k, v[0]]), () => CH.m, v => { CH.m = v; chart() }); chart();
    const slide = (id, st, key, fn, f) => { const e = $(id), o = $(id + '-o'), set = () => { e.value = st[key]; o.textContent = f(st[key]) }; e.oninput = () => { st[key] = +e.value; set(); fn() }; set(); return set };
    const TABS = [['td', 'A touchdown'], ['fg', 'A made field goal'], ['any', 'Any other play']]; let tab = 'fg'; const showTab = v => { tab = v; for (const [k] of TABS) $('pc-' + k).hidden = k !== v }; const draw = () => { seg('pc-t', TABS, () => tab, showTab); showTab(tab) }; draw(); goTab = v => { tab = v; draw() }; if (want) { const v = want; want = null; go(v) }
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
  const LP = {};
  function live(r, helpers, open, toggle, quiz) {
    T ??= helpers; // the Live page can need these before the penalties page has been opened
    const b = document.createElement('button'), d = document.createElement('div'), box = document.createElement('div'), sd = r.k === 'p' && r.by === 'off' ? -r.sd : r.sd, N = { p: ['Accept', 'Decline'], f: ['Take them off', 'Keep the 3'], x: ['Go for 2', 'Keep the point'], t: ['Go for 2', 'Kick'] }[r.k];
    const tag = r.late ? 'Late, not graded' : r.cost >= .02 ? 'Model disagrees, −' + pts(r.cost) : power(r) < .02 || r.cost ? 'Toss-up' : 'Model agrees'; b.type = 'button'; b.className = 'call'; b.ariaExpanded = open; b.dataset.p = r.id;
    b.innerHTML = `<b>${T.esc(r.me)}: ${T.esc(FL[r.k](r))}</b><span class="r ${r.late || (r.cost < .02 && (power(r) < .02 || r.cost)) ? '' : r.cost >= .02 ? 'bad' : 'good'}">${tag}</span><span class="mut">${T.esc(r.g)}. ${T.esc(T.cap(T.sc(sd)))}, ${T.mmss(r.t)} left in Q${r.q}</span><span class="r mut">Penalty</span>`;
    if (quiz && !r.late) {
      const me = LP[r.id + r.k]; if (!me) { b.innerHTML = `<b>${T.esc(r.me)}: ${T.esc(low1(ask(r)))}</b><span class="r">Your call?</span><span class="mut">${T.esc(r.g)}. ${T.esc(T.cap(T.sc(sd)))}, ${T.mmss(r.t)} left in Q${r.q}</span><span class="r mut">Penalty</span>` }
      d.className = 'lp'; d.hidden = !open; if (me) d.innerHTML = full(r, me); else { card(d, r, true, Object.assign(() => { }, { skip: true })); d.querySelector('h3')?.remove(); d.addEventListener('click', e => { const x = e.target.closest('.pk2 button'); if (x) LP[r.id + r.k] = x.dataset.v }) }
      b.onclick = () => { d.hidden = !d.hidden; b.ariaExpanded = !d.hidden; toggle(r.id, !d.hidden) }; box.append(b, d); return box;
    }
    const sp = (x, tm) => T.esc(dd(x).replace(/own (\d+)/, `${r.tm} $1`).replace(/opp\. (\d+)/, `${r.op} $1`)), sit = r.k === 'p' ? `${sp(r)}. The play ${r.gain < 0 ? 'lost ' + -r.gain : r.gain ? 'gained ' + r.gain : 'gained nothing'}.` : r.k === 'f' ? `${sp(r)}. The ${r.yl + 18}-yard field goal was good.` : r.k === 'x' ? 'The extra point was good.' : 'The touchdown counted.';
    const opt = r.k === 'p' ? `Accepting meant ${sp(r.acc)}. Declining meant ${r.dec ? sp(r.dec) : 'the touchdown stands'}.` : r.k === 'f' ? `Taking them off meant ${sp(r.acc)}. Keeping them meant ${T.sc(r.sd + 3)}.` : r.k === 'x' ? 'Taking the point off meant going for 2 from the 1.' : 'They could kick from about the 7 or go for 2 from the 1.';
    d.className = 'lp'; d.hidden = !open; d.innerHTML = `<p>${sit} ${T.esc(r.foul)} on ${T.esc(r.k === 'p' && r.by === 'off' ? r.tm : r.op)}. ${opt}</p>` + (r.late ? '<p class="gap">We do not grade flags in the last 40 seconds of a half. Runoffs and the clock can decide more than the yards.</p>' : `${bar(N[0], r.A, 'go')}${bar(N[1], r.B, 'fg')}<p class="gap">${hid(r)} Our model ${toss(r) ? 'calls it a toss-up, leaning toward' : lean(r) ? 'leans toward' : 'suggests'} ${{ accept: 'accepting', decline: 'declining', two: 'going for 2', kick: 'kicking', take: r.k === 'f' ? 'taking the 3 off' : 'going for 2', keep: r.k === 'f' ? 'keeping the 3' : 'keeping the point' }[r.best]}.</p>`) + '<p class="gap"><a href="/penalties">More penalty decisions</a></p>';
    b.onclick = () => { d.hidden = !d.hidden; b.ariaExpanded = !d.hidden; toggle(r.id, !d.hidden) }; box.append(b, d); return box;
  }
  // the section opens on a home page of six buttons. Each feature takes over the page, with a way back
  const VW = ['week', 'about', 'quiz', 'calc', 'chart', 'season', 'board', 'coach', 'rules'], CALC = ['td', 'fg', 'any'], here = () => location.pathname.includes('penalties'); let cur = 'home';
  function view(v) {
    let c = v.startsWith('coach-') && v.slice(6); if (c && L && !one(c)) c = false, v = 'coach'; cur = v; const top = c ? 'coach' : v;
    $('pd-home').hidden = v !== 'home'; $('pd-r').hidden = v === 'home'; INFO.swap($('pd-r').querySelector('.wb'), 'pd_' + (c ? 'one' : v)); $('pd-bk').textContent = c ? 'Every coach' : 'Penalty Decisions';
    for (const x of VW) $('pv-' + x).hidden = x !== top; $('pc-l').hidden = !!c; $('pc-d').hidden = !c;
  }
  const url = v => v === 'home' ? location.pathname : location.pathname + '#flag-' + v;
  function open(v) { if (here()) history.pushState({ pd: 1 }, '', url(v)); view(v); scrollTo(0, 0) }
  function back() { if (here() && history.state?.pd) return history.back(); const v = cur.startsWith('coach-') ? 'coach' : 'home'; if (here()) history.replaceState(null, '', url(v)); view(v); scrollTo(0, 0) }
  const norm = v => { if (v === 'real') v = 'season'; if (CALC.includes(v)) { if (goTab) goTab(v); else want = v; v = 'calc' } return VW.includes(v) || v.startsWith('coach-') ? v : 'home' };
  const sync = () => { if ($ && here()) view(norm(location.hash.startsWith('#flag-') ? location.hash.slice(6) : 'home')) };
  // links from the front page open the right one
  let goTab = null, want = null;
  function go(v) { if (!$) { want = v; return } if (here()) history.replaceState(history.state, '', url(v)); view(norm(v)); scrollTo(0, 0) }
  return { init, live, go };
})();
