// The front page: what the site is, what is on right now, and where to go. html() runs when pages are built, so it is there before anything loads. live() keeps the top box current.
(function (root) {
  const pc = (a, b) => (a / b * 100).toFixed(1) + '%', esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // the menu is laid out like a coach's call sheet. On a computer every box is open; on a phone the headings fit on one screen and a tap opens one
  const row = ([u, t, d]) => `<li><a href="${u}"><b>${t}</b><span>${d}</span></a></li>`, box = (k, t, d, r, u = r[0][0]) => `<div class="cs ${k}"><h2><a href="${u}" class="csh"><b>${t}</b><span>${d}</span></a></h2><ul>${r.map(row).join('')}</ul></div>`;
  function html(D) {
    const n = D.acc.now.go, N = D.n.toLocaleString('en-US');
    return `<section id="home" hidden>
<div class="hero"><p class="ht">Think one play ahead</p>
<p class="hl">What NFL teams should do, what they really did, and why. No math needed.</p><div class="pdh hq">${INFO.page('home', 'What is this site?')}</div>
<a id="h-live" href="/live"><span class="hk">Live</span><b>Every big decision, graded as it happens</b><span class="hd">4th downs, kicks, 2-point tries, penalties and the clock</span><i>Open Live</i></a></div>
<div class="sheet">${box('g', 'Make the call', 'Real plays. You decide first', [['/calls', 'This season\'s plays', `${N} real decisions`], ['/live', 'Call it live', 'During games, before the coach decides'], ['/record', 'Your record', 'How your picks compare with the coaches']])
}${box('b', 'Decision tools', 'Any score, clock and spot', [['/fourth-down', '4th down', 'Go for it, kick or punt'], ['/two-point', '2-point tries', 'Kick it or go for 2, and every try since 2015'], ['/overtime', 'Overtime', 'Who should want the ball first'], ['/end-of-half', 'End of a half', 'Run or throw, kneel, or push to score'], ['/timeouts', 'Clock and timeouts', 'Who wasted time, and what it cost them']])
}${box('y', 'Penalties', 'The coach\'s choice after a flag', [['/penalties#flag-week', 'Decision of the week', 'The biggest choice after a flag'], ['/penalties#flag-any', 'Accept or decline', 'For the offense or the defense'], ['/penalties#flag-fg', 'Flag on a field goal', 'Keep the 3, or take them off the board'], ['/penalties#flag-td', 'Flag on a touchdown', 'Kick, or go for 2 from the 1'], ['/penalties#flag-real', 'The costliest choices', 'What they picked, and what it cost'], ['/penalties#flag-coach', 'Every coach', 'Each choice he made after a flag']], '/penalties')
}${box('r', 'Teams', 'How every coach decides', [['/teams/', 'Find your team', 'How its coach decides, and what it has cost'], ['/coaches/', 'Coach careers', 'Every head coach since 1999, season by season'], ['/worst-calls', 'The worst calls since 2015', 'By season, team or playoffs'], ['/averages', 'NFL averages', 'How often teams go, and how often it works']])
}${box('t', 'Learn the game', 'For new fans and experts', [['/learn/wp', 'Start here', 'What a chance of winning really means'], ['/learn/', 'All the lessons', 'Pick your level'], ['/learn/tossup', 'Why some calls are a toss-up', 'And why we do not blame the coach']])
}${box('k', 'Our accuracy', 'What we said, what happened', [['/accuracy', 'How accurate are we?', `We said ${pc(n[1], n[0])} of 4th downs would work. ${pc(n[2], n[0])} did`], ['/what-matters', 'What matters, and what does not', 'Weather, backup quarterbacks, kickers and more'], ['/math', 'The math', 'How it works, and its limits']])}</div>
</section>`;
  }
  // T: { title, when, verdict, open }. A waiting 4th down comes first, then the games that are on, then the next kickoff
  function live(G, T) {
    const E = root.document?.getElementById('h-live'); if (!E) return; const on = G.filter(g => g.state === 'in'), calls = on.flatMap(g => g.calls.map(c => ({ c, g }))), wait = calls.filter(x => x.c.ch == null).at(-1), last = calls.filter(x => x.c.ch != null).sort((a, b) => String(a.c.wall || '').localeCompare(String(b.c.wall || ''))).at(-1);
    const score = g => esc(g.name.replace(' at ', ` ${g.score.split('-')[0]}, `) + ' ' + g.score.split('-')[1]);
    // several games at once: every score, always in the same order, so nothing moves under your thumb. A game turns yellow while a 4th down is waiting
    let M = document.getElementById('h-multi'); if (!M) { M = document.createElement('div'); M.id = 'h-multi'; M.hidden = true; E.after(M) }
    E.hidden = on.length > 1; M.hidden = !E.hidden;
    if (E.hidden) {
      const tile = g => {
        const w = g.calls.filter(c => c.ch == null).at(-1), l = g.calls.filter(c => c.ch != null).sort((a, b) => String(a.wall || '').localeCompare(String(b.wall || ''))).at(-1);
        return `<button type="button" data-g="${esc(g.id)}"${w ? ' class="now"' : ''}><b>${score(g)}</b><span>${w ? `${esc(w.tm)}: ${w.k === '2' ? 'kick or go for 2?' : esc(T.title(w).split(' at ')[0]) + '. Your call'}` : esc(g.err ? 'Feed problem, retrying' : g.detail || '')}</span><span class="hw2">${w ? esc(g.detail || '') : l ? `Last: ${esc(l.tm)}, ${esc(T.title(l))}` : 'No big decision yet'}</span></button>`;
      };
      const h = `<div class="hmt"><b>${on.length} games live</b><a href="/live">All live calls</a></div><div class="hmg">${on.map(tile).join('')}</div>`;
      M.onclick = e => { const t = e.target.closest('button[data-g]'); if (t) { const g = on.find(x => x.id === t.dataset.g), w = g?.calls.filter(c => c.ch == null).at(-1); w ? T.open(w) : T.pick(t.dataset.g) } };
      if (M.dataset.h !== h) { const f = document.activeElement?.dataset?.g; M.dataset.h = h; M.innerHTML = h; if (f) M.querySelector(`[data-g="${f}"]`)?.focus() } return;
    }
    let k = 'Live', b, d = '', go = 'Open Live', cls = ''; E.onclick = null;
    if (wait) { cls = 'now'; k = wait.c.k === '2' ? 'Try after a touchdown' : '4th down'; b = `${esc(wait.c.tm)}: ${esc(T.title(wait.c))}`; d = esc(T.when(wait.c)) + '. ' + score(wait.g); go = 'Make your call'; E.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); T.open(wait.c) } }
    else if (on.length) { cls = 'on'; k = 'Live now'; b = `${score(on[0])} <small>${esc(on[0].detail || '')}</small>`; d = last ? `Latest: ${esc(last.c.tm)}, ${esc(T.title(last.c))}. ${T.verdict(last.c)}` : 'The first big decision will show up here' }
    else { const nx = G.filter(g => g.state === 'pre' && new Date(g.date) > Date.now() - 36e5).sort((a, b) => new Date(a.date) - new Date(b.date))[0];
      if (nx) { const t = new Date(nx.date), today = t.toDateString() === new Date().toDateString(); const same = G.filter(g => g.state === 'pre' && g.date === nx.date).length; k = same > 1 ? 'Next up' : 'Next game'; b = same > 1 ? `${same} games at once` : esc(nx.name); d = `${today ? 'Today' : t.toLocaleDateString([], { weekday: 'long' })} at ${t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. Every big decision, graded as it happens`; go = 'See the latest calls' } else return }
    const h = `<span class="hk">${k}</span><b>${b}</b><span class="hd">${d}</span><i>${go}</i>`; E.className = cls; if (E.dataset.h !== h) { E.dataset.h = h; E.innerHTML = h }
  }
  if (root.document) {
    const Q = matchMedia('(max-width:760px)');
    document.addEventListener('click', e => { const a = e.target.closest?.('.csh'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; if (!Q.matches) return; e.preventDefault(); e.stopImmediatePropagation(); const b = a.closest('.cs'), on = !b.classList.contains('open'); document.querySelectorAll('.cs.open').forEach(x => { x.classList.remove('open'); x.querySelector('.csh').ariaExpanded = 'false' }); b.classList.toggle('open', on); a.ariaExpanded = String(on); if (on) b.scrollIntoView({ block: 'nearest' }) }, true);
  }
  root.HOME = { html, live }; if (typeof module !== 'undefined') module.exports = root.HOME;
})(typeof window === 'undefined' ? globalThis : window);
