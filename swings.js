// The flags that mattered most: how far each one moved the chance to win. The data only loads when the page is opened
window.SWINGS = (() => {
  let D; const P = x => Math.round(x * 100) + '%', esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), nm = t => (window.TEAM?.N[t] || t).split(' ').pop(), mm = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'), sc = n => n ? (n < 0 ? 'down ' : 'up ') + Math.abs(n) : 'tied', ord = ['', '1st', '2nd', '3rd', '4th'];
  const spot = (y, r) => y === 50 ? 'midfield' : y > 50 ? `${r.tm} ${100 - y}` : `${r.op} ${y}`, dd = (x, r) => `${ord[x.dn]} & ${x.yl <= x.ytg ? 'goal' : x.ytg} at ${spot(x.yl, r)}`, wk = w => w > 18 ? 'Playoffs' : 'Week ' + w;
  function none(r) { const w = r.without; return w.k === 'td' ? `a touchdown for the ${nm(r.tm)}` : w.k === 'pick6' ? `an interception returned for a touchdown by the ${nm(r.op)}` : w.k === 'int' ? `an interception, ${nm(r.op)} ball` : w.k === 'snap' ? dd(w, r) : w.dn > 4 ? `a stop on 4th down, ${nm(r.op)} ball` : dd(w, r) }
  function row(r) {
    const up = r.sw > 0, t = up ? r.tm : r.op, [a, b] = up ? [r.B, r.A] : [1 - r.B, 1 - r.A], sd = up ? r.sd : -r.sd;
    return `<li><details><summary><b>${esc(nm(t))}, ${P(a)} to ${P(b)}</b><span class="mut">${esc(r.foul)} on the ${esc(nm(r.by === 'off' ? r.tm : r.op))}. ${wk(r.w)}, ${esc(r.g)}. ${mm(r.t)} left in Q${r.q}, ${esc(nm(t))} ${sc(sd)}</span></summary><div class="cd"><p>${dd(r, r)}. ${esc(r.desc)}</p><table class="tb dz"><tbody><tr><th scope="row">Without the flag<span class="mut sm">${esc(none(r))}</span></th><td>${P(a)}</td></tr><tr><th scope="row">With it<span class="mut sm">${esc(dd(r.to, r))}</span></th><td>${P(b)}</td></tr></tbody></table><p class="mut sm">The ${esc(nm(t))}' chance to win. Final: ${esc(r.g.split(' at ')[0])} ${r.aw}, ${esc(r.g.split(' at ')[1])} ${r.hw}.</p></div></details></li>`;
  }
  const $ = i => document.getElementById(i);
  function list() { const t = $('sw-t').value, A = D.plays.filter(r => !t || r.tm === t || r.op === t); $('sw-l').innerHTML = A.slice(0, t ? 8 : 12).map(row).join(''); $('sw-m').innerHTML = t ? '' : A.slice(12, 40).map(row).join(''); $('sw-r').hidden = !!t }
  async function show() {
    if (D) return; try { D = await fetch('/swings.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json() }) } catch { $('sw-h').textContent = 'This page did not load. Refresh to try again.'; return }
    $('sw-h').textContent = `The ${D.se} season through ${D.w > 18 ? 'the playoffs' : 'week ' + D.w}, from ${D.n.toLocaleString('en-US')} flags.`;
    const T = [...new Set(D.plays.flatMap(r => [r.tm, r.op]))].sort(); $('sw-t').innerHTML = '<option value="">All teams</option>' + T.map(t => `<option value="${t}">${esc(window.TEAM?.N[t] || t)}</option>`).join(''); $('sw-t').onchange = list; list();
    const m = D.fouls[0][2]; $('sw-f').innerHTML = D.fouls.slice(0, 10).map(([f, n, a]) => `<div class="opt w3"><span>${esc(f)}</span><span><i class="go" style="width:${a / m * 100}%"></i></span><b>${(a * 100).toFixed(1)}%</b></div>`).join('');
  }
  return { show };
})();
