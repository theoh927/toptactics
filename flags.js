// The penalties page: a real play to call, accept or decline, flags on a touchdown, and this season's real choices
window.FLAGS = (() => {
  let T, $, L = null;
  const P1 = x => (x * 100).toFixed(1) + '%', P0 = x => Math.round(x * 100) + '%', pts = x => Math.abs(x * 100).toFixed(1);
  const get = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json() }), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const seg = (id, opts, now, go) => { $(id).querySelectorAll('button').forEach(b => b.remove()); for (const [v, t] of opts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.ariaPressed = v === now(); b.onclick = () => { go(v); seg(id, opts, now, go) }; $(id).append(b) } };
  const bar = (n, x, k) => `<div class="opt w3"><span>${n}</span><span><i class="${k}" style="width:${Math.max(1, x * 100)}%"></i></span><b>${P1(x)}</b></div>`;
  const game = (o = {}) => window.ENGINE.game({ spread: 0, total: 45, home: .5, outdoors: true, recv2h: false, pt: 3, dt: 3, ...o });
  const dd = x => `${['', '1st', '2nd', '3rd', '4th'][x.dn]} & ${x.yl <= x.ytg ? 'goal' : x.ytg} at ${T.spot(x.yl)}`;
  const size = e => Math.abs(e) < .01 ? 'Toss-up' : Math.abs(e) < .02 ? 'Close' : '';
  const lab = (e, a, b) => { const k = size(e), n = e > 0 ? a : b; return k ? `${k}, leans ${n.toLowerCase()}` : n };

  /* a real one, with the answer hidden until you pick */
  function real() {
    const s = { q: 1, t: 211, sd: 6 }, g = game(), r = PENALTY.touchdown(g, s), k = PENALTY.during(g, s, 15).keep;
    const say = { kick: 'You kicked, and so did Chicago. The numbers lean the other way, but not by much.', two: 'The numbers agree with you, by a little. Chicago kicked.', ko: 'That is not allowed anymore. Since the 2024 kickoff change, a flag on a touchdown has to be used on the try.' };
    seg('pn-q', [['kick', 'Kick from closer'], ['two', 'Go for 2 from the 1'], ['ko', 'Save it for the kickoff']], () => null, v => {
      $('pn-q').hidden = true; $('pn-a').hidden = false;
      $('pn-a').innerHTML = `<p class="big">${lab(r.edge, 'Go for 2', 'Kick')}</p><p>${say[v]}</p>${bar('Go for 2', r.go, 'go')}${bar('Kick', r.kick, 'fg')}<p class="gap">Going for 2 works ${P0(r.c2)} of the time from the 1. The shorter kick is good ${P0(r.k)} of the time, but a normal one already goes in about 96%. <b>So the penalty hardly helps a kicker and helps a 2-point try a lot.</b></p><p class="gap"><b>If the old rule still stood,</b> the best choice was to kick the normal extra point and take the 15 yards on the kickoff: ${P1(k)}. ${v === 'ko' ? 'Good instinct, wrong year.' : ''}</p><p class="mut sm gap">Priced as two even teams. Chicago led 6-0 with 3:31 left in the 1st quarter.</p>`;
    });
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
    $('pn-out').innerHTML = `<p class="mut">${who} chooses. The numbers say</p><p class="big">${lab(e, 'Accept', 'Decline')}</p><p>${e > 0 ? 'Accepting' : 'Declining'} is better by ${pts(e)} points of win probability.</p>${bar('Accept', w(r.A), 'go')}${bar('Decline', w(r.B), 'fg')}` +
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
    o.innerHTML = `<p class="mut">The numbers say</p><p class="big">${lab(r.edge, 'Go for 2', b)}</p><p>${r.edge > 0 ? 'Going for 2' : td ? 'Kicking' : 'Keeping the point'} is better by ${pts(r.edge)} points of win probability.</p>${bar('Go for 2', r.go, 'go')}${bar(b, other, 'fg')}<p class="gap">${td ? `The kick moves up to about the 7 and is good ${P0(r.k)} of the time.` : `Keeping the point moves the kickoff to ${d.m === 'k15' ? 'midfield, and the other team starts near its own 20' : 'the 40, which gains only a couple of yards'}. An average kickoff leaves them near their own 31.`} Going for 2 is from the 1, which works ${P0(r.c2)} of the time.</p>`;
  }

  /* this season */
  let open = false;
  function season() {
    const p = L.filter(r => r.k === 'p'), t = L.filter(r => r.k === 't'), two = t.filter(r => r.ch === 'two').length, D = p.filter(r => r.by === 'off'), O = p.filter(r => r.by === 'def'), n = (a, x) => a.filter(r => r.cost >= x).length, srt = a => [...a].sort((x, y) => y.cost - x.cost);
    $('pn-h').innerHTML = `<b>Teams almost never get this wrong.</b> Of ${p.length} accept or decline choices we could grade this season, ${n(p, .02)} cost 2 points or more.`;
    const line = a => `${a.length} choices. ${n(a, .02) || 'None'} cost 2 points or more, ${n(a, .01) || 'none'} cost 1 or more.`;
    $('pn-hd').textContent = line(D) + (n(D, .01) ? ' The usual mistake is declining to bring up the next down and giving away field position.' : ''); $('pn-ho').textContent = line(O) + (n(O, .01) ? '' : ' These were the costliest, and all of them are close calls.');
    const row = r => { const acc = r.ch === 'accept', did = acc ? 'Accepted' : 'Declined'; return `<li><b>${T.esc(r.me)} ${did.toLowerCase()}</b> <b class="bad">−${pts(r.cost)}</b><br>${T.esc(r.foul)} on ${T.esc(r.by === 'off' ? r.tm : r.op)}, ${dd(r)}. Week ${r.w}, ${T.esc(r.g)}, ${T.mmss(r.t)} left in Q${r.q}, ${r.by === 'off' ? T.sc(-r.sd) : T.sc(r.sd)}.<br><span class="mut">${did === 'Declined' ? 'They took' : 'They gave up'} ${dd(r.dec)}. ${did === 'Declined' ? 'Accepting made it' : 'They took'} ${dd(r.acc)}.</span></li>` };
    $('pn-l').innerHTML = srt(D).filter(r => r.cost >= .01).map(row).join(''); $('pn-lo').innerHTML = (n(O, .01) ? srt(O).filter(r => r.cost >= .01) : srt(O).filter(r => r.cost >= .001).slice(0, 5)).map(row).join('');
    $('pt-l').innerHTML = `<b>This season:</b> a personal foul on a touchdown set this up ${t.length} times. Teams kicked ${t.length - two} times and went for 2 ${[, 'once', 'twice'][two] || two + ' times'}. Going for 2 was better in ${t.filter(r => r.best === 'two').length} of the ${t.length}, mostly by under 1 point.`;
    $('pt-ls').innerHTML = [...t].reverse().map(r => `<li><b>${T.esc(r.me)} ${r.ch === 'two' ? 'went for 2' : 'kicked'}</b>, ${r.ok ? 'good' : 'no good'}. Week ${r.w}, ${T.esc(r.g)}, ${T.sc(r.sd)} after the touchdown, Q${r.q}. <span class="mut">${r.best === 'two' ? 'Going for 2' : 'Kicking'} was better by ${pts(r.edge)}.</span></li>`).join('');
  }
  async function init(t) {
    T = t; $ = t.$; PENALTY.data = await get('downs.json');
    const slide = (id, st, key, fn, f) => { const e = $(id), o = $(id + '-o'), set = () => { e.value = st[key]; o.textContent = f(st[key]) }; e.oninput = () => { st[key] = +e.value; set(); fn() }; set(); return set };
    real();
    const c = () => choice(), Q = [1, 2, 3, 4].map(x => [x, x]), gain = v => v < 0 ? 'Loss of ' + -v : v === 0 ? 'No gain' : v;
    const fouls = () => { const by = F[s.f][0]; $('pn-f').innerHTML = Object.entries(F).filter(([, v]) => v[0] === by).map(([i, v]) => `<option value="${i}">${v[1]}</option>`).join(''); $('pn-f').value = s.f };
    seg('pn-w', [['off', 'Defense chooses'], ['def', 'Offense chooses']], () => F[s.f][0], v => { if (v === F[s.f][0]) return; LAST[F[s.f][0]] = s.f; s.f = LAST[v]; fouls(); c() }); fouls(); $('pn-f').onchange = e => { s.f = e.target.value; c() };
    seg('pn-d', [[1, '1st'], [2, '2nd'], [3, '3rd']], () => s.dn, v => { s.dn = v; c() }); seg('pn-qt', Q, () => s.q, v => { s.q = v; c() });
    sets = [slide('pn-y', s, 'ytg', c, v => v), slide('pn-yl', s, 'yl', c, v => T.cap(T.spot(v))), slide('pn-g', s, 'gain', c, gain), slide('pn-s', s, 'sd', c, v => T.cap(T.sc(v))), slide('pn-t', s, 't', c, T.mmss)]; choice();
    const h = () => touch(); seg('pt-m', [['td', 'On the touchdown'], ['k15', 'Personal foul on a good kick'], ['k5', 'Offside on a good kick']], () => d.m, v => { d.m = v; h() }); seg('pt-q', Q, () => d.q, v => { d.q = v; h() });
    dset = [slide('pt-s', d, 'sd', h, v => T.cap(T.sc(v))), slide('pt-t', d, 't', h, T.mmss)]; touch();
    L = await get('penalties.json'); season();
  }
  return { init };
})();
