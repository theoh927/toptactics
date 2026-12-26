/* Keeps wrong numbers off the page. status.json is a switch we can flip in about a minute: it hides one kind of answer and leaves the rest of the site alone.
   {"note": "shown at the top of every page", "pause": ["2"], "build": "..."}   pause takes 4 (4th downs), 2 (2-point tries), pen (penalties) or the id of one play */
(function (root) {
  let S = { note: '', pause: [] }, first = null, stale = false; const doc = root.document, ok = x => Number.isFinite(x);
  // a live play whose numbers cannot be right, whatever the reason: do not grade it in public
  function bad(c, now) {
    const v = Object.values(c.v || {}).filter(x => x != null);
    return !(c.q >= 1 && c.q <= 4 && c.t >= 0 && c.t <= 900 * (c.q % 2 ? 2 : 1) && c.yl >= 1 && c.yl <= 99 && c.ytg >= 1 && c.pt >= 0 && c.pt <= 3 && c.dt >= 0 && c.dt <= 3)
      || !ok(c.spread) || Math.abs(c.spread) > 25 || !(c.total >= 25 && c.total <= 75) || Math.abs(c.sd) > c.pts + 8 || now != null && c.pts > now + 8
      || !ok(c.e) || Math.abs(c.e) > .9 || v.some(x => !ok(x) || x < 0 || x > 1);
  }
  const has = x => S.pause.includes(x), paused = c => !!c && (has(c.k) || !!c.id && has(c.id) || !!c.bad);
  function show() {
    let b = doc.getElementById('gnote'); if (!b) { b = doc.createElement('div'); b.id = 'gnote'; b.setAttribute('role', 'status'); doc.querySelector('main').prepend(b) }
    b.hidden = !S.note && !stale; b.textContent = S.note || ''; if (stale) { const a = doc.createElement('button'); a.type = 'button'; a.className = 'ln'; a.textContent = 'Updated numbers are ready. Refresh'; a.onclick = () => location.reload(); b.append(S.note ? ' ' : '', a) }
  }
  // games left out because they do not match ESPN yet
  async function held() { try { const h = await (await fetch('held.json', { cache: 'no-cache' })).json(), n = doc.getElementById('n'); if (!h.length || !n) return; const p = doc.createElement('p'); p.className = 'mut'; p.textContent = `Being checked against ESPN, so not listed yet: ${h.map(g => `${g.game} (week ${g.week})`).join(', ')}.`; n.after(p) } catch {} }
  let changed = () => {};
  async function load() {
    try { const s = await (await fetch('status.json?t=' + Math.floor(Date.now() / 6e4), { cache: 'no-cache' })).json(), was = JSON.stringify([S.note, S.pause]); S = { note: String(s.note || ''), pause: Array.isArray(s.pause) ? s.pause.map(String) : [], build: s.build };
      first ??= s.build; if (s.build !== first) { if (doc.hidden) { location.reload(); return } stale = true } show(); if (was !== JSON.stringify([S.note, S.pause])) changed() } catch {}
  }
  root.GUARD = { bad, paused, has, load, on: f => { changed = f }, start() { load(); held(); setInterval(() => doc.hidden || load(), 60000); doc.addEventListener('visibilitychange', () => doc.hidden || load()) } };
  if (typeof module !== 'undefined') module.exports = root.GUARD;
})(typeof window === 'undefined' ? globalThis : window);
