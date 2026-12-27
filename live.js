/* Reads ESPN's public game feed and turns it into 4th down and 2-point decisions. */
(function (root) {
  const API = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/';
  const AB = { WSH: 'WAS', JAC: 'JAX', LA: 'LAR', HST: 'HOU', BLT: 'BAL', CLV: 'CLE', ARZ: 'ARI' }, ab = t => AB[t] || t;
  const secs = c => { const [m, s] = String(c || '0:00').split(':').map(Number); return (m || 0) * 60 + (s || 0); };
  const RUNPASS = / pass |sacked|scrambles|(up the middle|(left|right) (end|tackle|guard)).* for /i;
  const NOTPLAY = /timeout|two-minute|end (period|of)|coin toss/i;
  // ESPN's yardsToEndzone is flipped on many home-team punts, so read the yard line text ("MIA 38") first
  const toGoal = (x, own) => { const m = String(x?.possessionText || '').match(/^([A-Z]{2,3}) (\d+)$/); return m ? (ab(m[1]) === own ? 100 - m[2] : +m[2]) : /^50$/.test(x?.possessionText || '') ? 50 : x?.yardsToEndzone; };
  // Flags that give the other team a real choice. Same lists as scripts/penalties.py
  const FLAG = /penalty on ([A-Z]{2,3})(?:-[^,]*)?, ([^,]+), (declined|offsetting|superseded|\d+ yards?)(, enforced at|, enforced between)?/gi;
  const TEN = /^(Offensive Holding|Offensive Pass Interference|Illegal Use of Hands|Tripping)$/, FIVE = /^(Illegal Shift|Illegal Motion|Illegal Formation|Ineligible Downfield Pass|Offensive Too Many Men on Field|Offensive Offside)$/;
  const D5F = /^(Defensive Holding|Illegal Contact)$/, D5 = /^(Defensive Offside|Defensive Too Many Men on Field|Neutral Zone Infraction)$/, K5 = /^(Defensive Offside|Illegal Formation|Running Into the Kicker|Defensive Too Many Men on Field|Neutral Zone Infraction)$/, K5F = /^(Defensive Holding|Illegal Use of Hands)$/;
  const PF = /^(Leverage|Leaping|Roughing the Kicker|Unnecessary Roughness|Unsportsmanlike Conduct|Disqualification|Taunting|Face Mask|Low Block|Roughing the Passer|Horse Collar Tackle|Lowering the Head to Initiate Contact)$/, DUR = /^(Leverage|Leaping|Roughing the Kicker)$/;
  const isKO = p => /kickoff/i.test(p.type?.text || '');

  // ESPN sometimes sends AccuWeather's icon number in place of words
  const SKY = { 1: 'Sunny', 2: 'Mostly sunny', 3: 'Partly sunny', 4: 'Some clouds', 5: 'Hazy', 6: 'Mostly cloudy', 7: 'Cloudy', 8: 'Overcast', 11: 'Fog', 12: 'Showers', 13: 'Showers', 14: 'Showers', 15: 'Rain and thunderstorms', 16: 'Rain and thunderstorms', 17: 'Rain and thunderstorms', 18: 'Rain', 19: 'Flurries', 20: 'Flurries', 21: 'Flurries', 22: 'Snow', 23: 'Snow', 24: 'Ice and sleet', 25: 'Sleet', 26: 'Freezing rain', 29: 'Rain and snow', 30: 'Hot', 31: 'Cold', 32: 'Windy', 33: 'Clear', 34: 'Mostly clear', 35: 'Partly cloudy', 36: 'Some clouds', 37: 'Hazy', 38: 'Mostly cloudy', 39: 'Showers', 40: 'Showers', 41: 'Rain and thunderstorms', 42: 'Rain and thunderstorms', 43: 'Flurries', 44: 'Snow' };
  const sky = v => { v = String(v ?? '').trim(); return /^\d+$/.test(v) ? SKY[+v] || '' : v };
  // events: one scoreboard event; g: the summary for that game
  function parse(g, ev) {
    const comp = g.header.competitions[0], T = {};
    for (const c of comp.competitors) T[c.id] = { id: c.id, home: c.homeAway === 'home', ab: ab(c.team.abbreviation), name: c.team.displayName || '', loc: c.team.location || '' };
    const ids = Object.keys(T), home = ids.find(i => T[i].home), away = ids.find(i => !T[i].home), other = i => i === home ? away : home;
    const idOf = a => ids.find(i => T[i].ab === ab(a));
    const pick = (g.pickcenter || []).find(p => p.spread != null) || {}, spHome = -(pick.spread ?? 0), total = pick.overUnder ?? 45;
    const outdoors = ev?.competitions?.[0]?.venue?.indoor === false;
    const seen = new Set(), drives = [...(g.drives?.previous || [])];
    if (g.drives?.current && !drives.some(d => d.id === g.drives.current.id)) drives.push(g.drives.current);
    const plays = drives.flatMap((d, di) => (d.plays || []).map(p => ({ ...p, di }))).filter(p => !seen.has(p.id) && seen.add(p.id));
    const first = plays.find(p => p.start?.team?.id && !isKO(p) && p.start.down > 0)?.start.team.id;
    const to = { [home]: 3, [away]: 3 }, st = { [home]: stat(), [away]: stat() }, out = [], pens = [], log = [];
    // every timeout: who, when, how many that makes this half, and the snap it came before
    const spent = (t, n, k, q, clock, p, x) => { const h = q <= 2 ? 1 : 2; if (q > 4 || log.some(r => r.tm === T[t].ab && r.h === h && r.n === n)) return; log.push({ tm: T[t].ab, g: `${T[away].ab} at ${T[home].ab}`, n, k, q, t: clock, h, hs: q % 2 ? clock + 900 : clock, sd: margin(t), wall: p.wallclock, id: `${g.header.id}-${p.id}-to`, ...x }) };
    let half = 1, hs = 0, as = 0, prev = null, prevClock = 900;
    const margin = t => t === home ? hs - as : as - hs;
    const row = (t, q, clock) => ({ q, t: clock, sd: margin(t), pt: to[t], dt: to[other(t)], spread: t === home ? spHome : -spHome, total, home: t === home ? 1 : 0, out: outdoors, recv: first ? t !== first : false,
      pts: hs + as, bk: cold(t), qn: st[t].qb.at(-1), tm: T[t].ab, op: T[other(t)].ab, g: `${T[away].ab} at ${T[home].ab}`, gid: g.header.id, po: st[t].db.slice(), pd: st[other(t)].db.slice(), cx: [ctx(t), ctx(other(t))] });
    // a backup who came in during the game: the last two dropbacks were his, and he did not start
    const cold = t => { const q = st[t].qb, n = q.length; return n > 2 && q[n - 1] === q[n - 2] && q[n - 1] !== q[0] ? [q[n - 1], q[0]] : undefined };
    const done = [], P = [];
    function ctx(t) { const s = st[t], best = o => Object.entries(o).sort((a, b) => b[1].y - a[1].y)[0]; const pl = [];
      const q = Object.entries(s.pass).sort((a, b) => b[1].a - a[1].a)[0]; if (q) pl.push(`${q[0]} ${q[1].c}/${q[1].a}, ${q[1].y} yds, ${q[1].td} TD, ${q[1].i} INT`);
      const r = best(s.rush); if (r) pl.push(`${r[0]} ${r[1].n} rush, ${r[1].y} yds`); const w = best(s.rec); if (w) pl.push(`${w[0]} ${w[1].n} rec, ${w[1].y} yds`);
      return { t: T[t].ab, dr: done.filter(d => d.t === t).map(d => d.r), ypp: s.n ? +(s.y / s.n).toFixed(1) : null, td: [s.c3, s.a3], pl }; }
    let lastDi = -1, pend = null;
    for (const p of plays) {
      // where the ball was for the first snap after a punt
      if (pend && !NOTPLAY.test(p.type?.text || '')) { const o = p.start?.team?.id, y = T[o] && toGoal(p.start, T[o].ab); if (p.start?.down === 1 && y > 0 && Math.ceil((p.period?.number || 1) / 2) === Math.ceil(pend.r.q / 2)) pend.r.px = o === pend.own ? [y, 1] : [100 - y, 0]; if (p.start?.down > 0 || isKO(p)) pend = null; }
      const text = p.text || '', type = p.type?.text || '', q = p.period?.number || 1;
      if (q >= 3 && half === 1) { half = 2; to[home] = to[away] = 3; }
      if (p.di !== lastDi) { if (lastDi >= 0) { const d = drives[lastDi]; if (d.team?.abbreviation || d.team?.id) { const id = d.team.id || idOf(d.team.abbreviation); done.push({ t: id, r: short(d) }); } } lastDi = p.di; }
      const tm = text.match(/Timeout #(\d) by ([A-Z]{2,3})/); if (tm && idOf(tm[2])) { to[idOf(tm[2])] = Math.min(to[idOf(tm[2])], Math.max(0, 3 - tm[1])); if (!/challenged/i.test(text)) { const s = p.end?.down > 0 ? p.end : p.start, own = s?.team?.id, y = T[own] && s.down > 0 && toGoal(s, T[own].ab); spent(idOf(tm[2]), +tm[1], /injur/i.test(text) ? 'i' : 'u', q, secs(p.clock?.displayValue), p, y > 0 ? { dn: s.down, ytg: Math.min(s.distance, y), yl: y, off: own === idOf(tm[2]) ? 1 : 0 } : {}); } }
      // a lost challenge costs a timeout, and ESPN often doesn't list that timeout on its own
      const lost = /challenged.*?\bUpheld\b/i.test(text), ch = text.match(/challenged.*?\(Timeout #(\d)/), cht = (ch || lost) && ids.find(i => [T[i].name, T[i].loc].some(n => n && text.includes(n + ' challenged')));
      const own = p.start?.team?.id, clock = secs(p.clock?.displayValue), play = !NOTPLAY.test(type);
      // the same list of plays scripts/clock.py makes, for the clock review
      if (q <= 4 && !/end (period|of)|coin toss|official timeout|two-minute/i.test(type + ' ' + text)) {
        const w = p.wallclock ? Date.parse(p.wallclock) / 1000 : null, base = { q, t: clock, w, e: null, hs, as, wall: p.wallclock, drive: p.di, to: { [T[home].ab]: to[home], [T[away].ab]: to[away] } };
        if (tm && !/challenged/i.test(text)) { if (idOf(tm[2])) { const by = idOf(tm[2]), b4 = { ...base.to }; b4[T[by].ab] = Math.max(b4[T[by].ab], 4 - tm[1]); P.push({ ...base, id: p.id, to: b4, k: 'timeout', by: T[by].ab, n: +tm[1], lost: 0, inj: /injur/i.test(text) ? 1 : 0 }); } }
        else if (own && T[own]) {
          const yl = toGoal(p.start, T[own].ab), k = /kneel/i.test(text) ? 'kneel' : /spiked/i.test(text) ? 'spike' : /punt/i.test(type) || /\bpunts\b/.test(text) ? 'punt' : /field goal/i.test(type + text) ? 'fg' : isKO(p) || !(p.start.down > 0) ? 'other' : / pass |sacked|scrambles/i.test(text) ? 'pass' : RUNPASS.test(text) ? 'run' : 'other';
          kept = text.replace(/Penalty on .*?declined\.?/gi, ''); // a declined flag changes nothing
          const ok = !/penalty|TOUCHDOWN|INTERCEPT|FUMBLES|SAFETY|REVERSED|challenged|no play/i.test(kept), m = text.match(/for (-?\d+) yards?/);
          P.push({ ...base, id: p.id, k, tm: T[own].ab, dn: p.start.down, ytg: Math.min(p.start.distance, yl), yl, gain: m ? +m[1] : 0, ok: ok ? 1 : 0, pen: /penalty|no play|Aborted|FUMBLES, (?:recovered by|and recovers).*(?:pass|sacked)/i.test(kept) ? 1 : 0, y: +((st[own].db[2] - 5.9 * st[own].db[0]) / (st[own].db[0] + 20)).toFixed(1), res: /INTERCEPT|FUMBLES.*RECOVERED by/.test(text) ? 'to' : /TOUCHDOWN/.test(text) ? 'td' : /incomplete/i.test(text) ? 'inc' : '', live: ok && (k === 'run' || k === 'pass') && !/incomplete|pushed ob|ran ob/i.test(text) ? 1 : 0 });
          if (cht) P.push({ ...base, id: p.id + 'c', k: 'timeout', by: T[cht].ab, n: 4 - to[cht], lost: 1, inj: 0 });
        }
      }
      // a penalty on the defense gave them the first down on a real run or pass
      const flag = /no play/i.test(text) && / pass |sacked|scrambles|up the middle|(left|right) (end|tackle|guard)/i.test(text) && !/punt|field goal|neutral zone|encroachment/i.test(text) && p.end?.down === 1 && p.end?.team?.id === own;
      if (play && own && T[own] && q <= 4 && p.start.down === 4 && (!/no play/i.test(text) || flag) && !/kneel|spiked/i.test(text)) {
        const c = flag ? 'go' : /field goal/i.test(type) || /field goal is/i.test(text) ? 'fg' : /punt/i.test(type) || /\bpunts\b|punt is BLOCKED/i.test(text) ? 'punt' : type === 'Penalty' ? null : 'go';
        const yl = toGoal(p.start, T[own].ab), t0 = Math.min(900, clock + (c === 'fg' ? 4 : /TOUCHDOWN/.test(text) ? 5 : 0)), h = q % 2 ? t0 + 900 : t0, gs = q <= 2 ? h + 1800 : h;
        if (c && gs > 15) out.push({ ...row(own, q, t0), k: '4', ytg: Math.min(p.start.distance, yl), yl, ch: c, ok: flag || (c === 'go' ? /TOUCHDOWN/.test(text) && !/INTERCEPT|FUMBLES/.test(text) || (p.end?.team?.id === own && p.end?.down === 1) : c === 'fg' ? /is GOOD/i.test(text) : null), desc: text, wall: p.wallclock, id: `${g.header.id}-${prev ? prev.id : 0}-4` });
        if (c === 'punt' && gs > 15) { const r = out.at(-1); if (p.scoringPlay || /TOUCHDOWN/.test(text) && !/NULLIFIED|REVERSED/i.test(text)) { const h = (p.homeScore ?? hs) - hs, a = (p.awayScore ?? as) - as, me = own === home ? h : a, them = own === home ? a : h; if (them >= 6) r.px = [100, 0]; else if (me >= 6) r.px = [0, 1]; } else pend = { r, own }; }
      }
      if (play && own && T[own] && q <= 4) choice(p, text, own, q, clock);
      if (play) tally(p, text, type, own);
      if (cht) { to[cht] = ch ? Math.min(to[cht], Math.max(0, 3 - ch[1])) : Math.max(0, to[cht] - 1); spent(cht, 3 - to[cht], 'c', q, clock, p, {}); }
      // a kick wiped out by a flag: ESPN still shows the points on that play, so keep the old score
      const wiped = /NULLIFIED/.test(text) && /No Play/i.test(text), nh = wiped ? hs : p.homeScore ?? hs, na = wiped ? as : p.awayScore ?? as;
      const scorer = nh - hs >= 6 ? home : na - as >= 6 ? away : null;
      if (scorer && q <= 4) {
        const pat = p.pointAfterAttempt, kick = /extra point is/i.test(text) && !/TWO-POINT CONVERSION ATTEMPT/i.test(text.split(/extra point is/i).at(-1)), two = !kick && /two-point/i.test(text);
        if (scorer === home) hs += 6; else as += 6;
        const left = q === 4 && clock <= 0;
        if (!left) { const r = { ...row(scorer, q, Math.max(clock, 1)), k: '2', ytg: 2, yl: 2, desc: text, wall: p.wallclock, id: `${g.header.id}-${p.id}-2` };
          if (two) out.push({ ...r, ch: 'two', ok: /ATTEMPT SUCCEEDS/i.test(text) ? true : /ATTEMPT FAILS/i.test(text) ? false : null }); else if (kick || pat) out.push({ ...r, ch: 'kick', ok: /extra point is GOOD/i.test(text) ? true : /extra point is/i.test(text) ? false : null }); else if (p === plays.at(-1)) out.push({ ...r, ch: null }); }
      }
      hs = nh; as = na;
      if (play) { prev = p; prevClock = clock; }
    }
    // a 4th down that hasn't been snapped yet
    const s = ev?.status || comp.status || {}, on = s.type?.state === 'in', e = prev?.end;
    if (on && e?.down === 4 && e.team?.id && T[e.team.id] && (s.period || prev.period.number) <= 4)
      out.push({ ...row(e.team.id, s.period || prev.period.number, Math.max(1, secs(s.displayClock) || prevClock)), k: '4', ytg: Math.min(e.distance, toGoal(e, T[e.team.id].ab)), yl: toGoal(e, T[e.team.id].ab), ch: null, desc: '', id: `${g.header.id}-${prev.id}-4` });
    const calls = out.filter(c => c.yl > 0 && c.yl < 99 && c.ytg > 0); calls.pens = pens; calls.tos = { left: { [T[home].ab]: to[home], [T[away].ab]: to[away] }, q: s.period || prev?.period?.number || 1, log }; calls.film = { id: g.header.id, w: 0, g: `${T[away].ab} at ${T[home].ab}`, home: T[home].ab, away: T[away].ab, spread: spHome, total, out: outdoors ? 1 : 0, recvHome: first ? (first !== home ? 1 : 0) : 0, P }; return calls;

    // a flag where the other team had a real choice. Two flags on a play, scores, turnovers and holding on runs are left out
    function choice(p, text, own, q, clock) {
      const flags = t => [...t.matchAll(FLAG)].map(m => ({ id: idOf(m[1].toUpperCase()), foul: m[2].trim(), what: m[3].toLowerCase(), at: /at$/i.test(m[4] || '') })), n = t => (t.match(/penalty on/gi) || []).length;
      const add = (o, sd) => { const h = { ...row(own, q, Math.max(clock, 1)), wall: p.wallclock, desc: text, id: `${g.header.id}-${p.id}-p${o.k}`, ...o }; if (sd != null) h.sd = sd; h.late = q % 2 === 0 && clock <= 40; pens.push(h); };
      const end = p.end, at = end?.down > 0 && end.team?.id === own ? { dn: end.down, ytg: Math.max(1, end.distance), yl: toGoal(end, T[own].ab) } : null;
      const yl = toGoal(p.start, T[own].ab), snap = { dn: p.start.down, ytg: Math.min(p.start.distance, yl), yl };
      const i = text.search(/\S+ extra point is|TWO-POINT CONVERSION ATTEMPT/i), td = /TOUCHDOWN/.test(text) && !/NULLIFIED|REVERSED/.test(i < 0 ? text : text.slice(0, i));
      if (td) {
        const scored = p.homeScore - hs >= 6 ? home : p.awayScore - as >= 6 ? away : null; if (!scored || i < 0) return;
        const me = { tm: T[scored].ab, op: T[other(scored)].ab, ...(scored === own ? {} : row(scored, q, Math.max(clock, 1))) }, sd = margin(scored) + 6, a = flags(text.slice(0, i)), b = text.slice(i), x = flags(b), kick = /extra point is GOOD/i.test(b), two = /TWO-POINT CONVERSION ATTEMPT/i.test(b), ok = two ? /ATTEMPT SUCCEEDS/i.test(b) : kick;
        if (a.some(f => f.id === other(scored) && PF.test(f.foul) && f.what !== 'declined' && !f.what.startsWith('off'))) add({ ...me, k: 't', foul: a.find(f => f.id === other(scored)).foul, yds: 15, ch: two && !/extra point is/i.test(b) ? 'two' : 'kick', ok }, sd);
        if (kick && x.length === 1 && n(b) === 1 && x[0].id === other(scored) && !/^(off|sup)/.test(x[0].what)) { const f = x[0].foul, y = K5.test(f) || K5F.test(f) ? 5 : PF.test(f) ? 15 : 0, took = x[0].at && two; if (y && (took || y === 5 || DUR.test(f))) add({ ...me, k: 'x', foul: f, yds: y, ch: took ? 'take' : 'keep', ok: took ? ok : undefined }, sd); }
        return;
      }
      const F = flags(text); if (F.length !== 1 || n(text) !== 1 || /^(off|sup)/.test(F[0].what)) return; const f = F[0], off = f.id === own, dec = f.what === 'declined';
      if (/field goal is GOOD/i.test(text)) {
        if (off || !f.id) return; const five = K5.test(f.foul), hold = K5F.test(f.foul), big = PF.test(f.foul); if (!five && !hold && !big) return;
        const took = f.at; if (took ? !at : big && !DUR.test(f.foul)) return;
        return add({ ...snap, k: 'f', foul: f.foul, yds: big ? 15 : 5, first: hold || big ? 1 : 0, ko: big ? 1 : 0, ch: took ? 'take' : 'keep', at: took ? at : undefined });
      }
      if (!(snap.dn >= 1 && snap.dn <= 3) || !f.id || (snap.dn === 1 && yl <= 20)) return;
      const yds = off ? TEN.test(f.foul) ? 10 : FIVE.test(f.foul) ? 5 : 0 : D5F.test(f.foul) || D5.test(f.foul) ? 5 : 0, before = text.split(/penalty on/i)[0]; if (!yds) return;
      if (off && /^(Offensive Holding|Tripping|Illegal Use of Hands)$/.test(f.foul) && !/pass|sacked|scramble/.test(before)) return;
      if (/INTERCEPT|FUMBLE|MUFF|TOUCHDOWN|SAFETY|REVERSED|NULLIFIED/.test(before)) return;
      const m = before.match(/for (-?\d+) yards?/), gain = /incomplete/.test(before) ? 0 : m ? +m[1] : /for no gain/.test(before) ? 0 : null; if (gain === null) return;
      if (!dec && (!at || (off && at.dn !== snap.dn))) return;
      add({ ...snap, k: 'p', gain, by: off ? 'off' : 'def', foul: f.foul, yds, first: !off && D5F.test(f.foul) ? 1 : 0, ch: dec ? 'decline' : 'accept', at: dec ? undefined : at });
    }

    function stat() { return { qb: [], db: [0, 0, 0], n: 0, y: 0, a3: 0, c3: 0, pass: {}, rush: {}, rec: {} }; }
    function tally(p, text, type, own) {
      if (!own || !st[own] || !(p.start.down > 0) || /no play/i.test(text) || /punt|field goal|kickoff/i.test(type) || /\b(punts|kicks)\b/.test(text) || (/penalty/i.test(type) && !RUNPASS.test(text.split(/PENALTY on/i)[0]))) return;
      // ESPN folds penalty yards into the play, so on flagged plays read the gain from the words before the flag
      const before = text.split(/PENALTY on/i)[0], gain = before !== text && before.match(/for (-?\d+) yards?|for (no gain)/), y = gain ? +(gain[1] || 0) : before !== text && /incomplete/i.test(before) ? 0 : p.statYardage || 0;
      const s = st[own], td = /TOUCHDOWN/.test(text) && !/return/i.test(type), t0 = text.split(/TWO-POINT/)[0];
      const N = "([A-Z][A-Za-z]{0,2}\\.\\s?[A-Z][\\w'\\-]*(?: (?:Jr|Sr|II|III|IV)\\.?)?)";
      s.n++; s.y += y; if (p.start.down === 3) { s.a3++; if (td || (p.end?.down === 1 && p.end?.team?.id === own)) s.c3++; }
      const qb = t0.match(new RegExp(N + ' (?:pass |sacked|scrambles)')); if (qb) { s.qb.push(qb[1]); if (!/spiked/i.test(t0)) { const it = /INTERCEPTED/.test(t0) || /interception/i.test(type), g = it ? 0 : y; s.db[0]++; s.db[1] += g; s.db[2] += g + (it ? -45 : td && !/FUMBLES/.test(t0) ? 20 : 0); } }
      const ps = t0.match(new RegExp(N + ' pass ')); if (ps && !/sacked/.test(t0)) { const o = s.pass[ps[1]] ||= { c: 0, a: 0, y: 0, td: 0, i: 0 }; o.a++; if (/interception/i.test(type) || /INTERCEPTED/.test(t0)) o.i++; else if (!/incomplet/i.test(type + t0)) { o.c++; o.y += y; if (td) o.td++; const r = t0.match(new RegExp(' to ' + N)); if (r) { const w = s.rec[r[1]] ||= { n: 0, y: 0 }; w.n++; w.y += y; } } }
      else if (/rush/i.test(type) || (/penalty/i.test(type) && !/sacked/.test(t0))) { const r = t0.match(new RegExp(N + ' (?:up|left|right|scrambles|rushes|kneels|FUMBLES)')); if (r) { const w = s.rush[r[1]] ||= { n: 0, y: 0 }; w.n++; w.y += y; } }
    }
    function short(d) { const r = (d.displayResult || d.result || '').toLowerCase(); return /missed|blocked field/.test(r) ? 'Missed FG' : /field goal|^fg/.test(r) ? 'FG' : /downs/.test(r) ? 'Downs' : /punt/.test(r) ? 'Punt' : /interception|fumble/.test(r) ? (/touchdown/.test(r) ? 'Def. TD' : 'Turnover') : /touchdown|^td/.test(r) ? 'TD' : /half|game/.test(r) ? 'Half' : /safety/.test(r) ? 'Safety' : d.displayResult || 'Drive'; }
  }

  const get = async u => { const r = await fetch(API + u, { cache: 'no-store' }); if (!r.ok) throw new Error('ESPN ' + r.status); return r.json(); };
  const cache = {};
  // ESPN often leaves the weather out, so read the airport near each stadium from the National Weather Service. Second choice if the first is silent
  const AIR = { ATL: 'ATL', BAL: 'BWI', BUF: 'BUF', CAR: 'CLT', CHI: 'MDW ORD', CIN: 'LUK CVG', CLE: 'BKL CLE', DAL: 'GKY DFW', DEN: 'BKF DEN', GB: 'GRB', HOU: 'HOU', IND: 'IND', JAX: 'CRG JAX', KC: 'MKC MCI', LAR: 'HHR LAX', LAC: 'HHR LAX', MIA: 'OPF MIA', NE: 'OWD BOS', NYG: 'TEB EWR', NYJ: 'TEB EWR', PHI: 'PHL', PIT: 'PIT', SEA: 'BFI SEA', SF: 'SJC', TB: 'TPA', TEN: 'BNA', WAS: 'ADW DCA' };
  const num = (v, f) => v?.value == null ? null : f(v.value), mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  async function air(G, tm) {
    const c = cache[G.id + 'wx']; if (c && (c.done || Date.now() - c.at < 3e5)) return c.o;
    const k = Date.parse(G.date), iso = t => new Date(t).toISOString().slice(0, 19) + 'Z', end = k + 5 * 36e5; let o = c?.o || [];
    for (const s of (AIR[tm] || '').split(' ').filter(Boolean)) try {
      const r = await fetch(`https://api.weather.gov/stations/K${s}/observations?start=${iso(k - 36e5)}&end=${iso(end)}`); if (!r.ok) continue;
      const x = (await r.json()).features.map(({ properties: p }) => { const w = `${p.textDescription || ''} ${(p.presentWeather || []).map(z => z.weather).join(' ')}`.toLowerCase(), m = ' ' + (p.rawMessage || '').split(' RMK')[0] + ' ';
        return { t: Date.parse(p.timestamp), f: num(p.temperature, v => v * 1.8 + 32), w: num(p.windSpeed, v => v / 1.609), g: num(p.windGust, v => v / 1.609), p: num(p.precipitationLastHour, v => v / 25.4), fall: /snow|sleet|ice pel/.test(w) || / [-+]?(SH|BL)?(SN|PL)\w* /.test(m) ? (/light snow|flurr/.test(w) || / -(SH)?SN/.test(m) ? 1.5 : 2) : /rain|drizzle|thunder/.test(w) || / [-+]?(TS|SH|FZ)?(RA|DZ)\w* /.test(m) ? 1 : 0, d: p.textDescription }; });
      if (x.filter(z => z.w != null).length > 1 || (x.length && !o.length)) { o = x; if (x.some(z => z.w != null)) break }
    } catch {}
    cache[G.id + 'wx'] = { o, at: Date.now(), done: o.length > 0 && Date.now() > end }; return o;
  }
  // the hour before the snap: latest temperature, average wind, highest gust, and whether anything was falling
  function near(o, t, base) {
    const x = o.filter(z => z.t <= t + 6e5 && z.t > t - 39e5); if (!x.length) return base;
    x.sort((a, b) => b.t - a.t); const R = v => v == null ? null : Math.round(v), g = x.map(z => z.g).filter(v => v != null), F = x.map(z => z.fall), fall = F.includes(2) ? 'Snow' : F.includes(1) ? (x.some(z => z.p >= .02 || z.fall === 1 && z.d && !/light|drizzle/i.test(z.d)) || (x.every(z => z.p == null) && !x.some(z => /light|drizzle/i.test(z.d || ''))) ? 'Rain' : 'Light rain') : F.includes(1.5) ? 'Light snow' : '';
    return ['outdoors', R(x.find(z => z.f != null)?.f) ?? base[1], R(mean(x.map(z => z.w).filter(v => v != null))), fall || (base[3] && !/rain|shower|storm|snow|flurr|sleet/i.test(base[3]) ? base[3] : x.find(z => z.d)?.d || ''), g.length ? R(Math.max(...g)) : base[4]];
  }
  // one pass over today's games. Finished games are read once.
  async function poll() {
    const sb = await get('scoreboard'), games = [];
    await Promise.all(sb.events.map(async ev => {
      const c = ev.competitions[0], s = ev.status.type.state, h = c.competitors.find(x => x.homeAway === 'home'), a = c.competitors.find(x => x.homeAway === 'away');
      const G = { id: ev.id, name: `${ab(a.team.abbreviation)} at ${ab(h.team.abbreviation)}`, state: s, score: s === 'pre' ? '' : `${a.score}-${h.score}`, detail: s === 'pre' ? '' : ev.status.type.shortDetail, date: ev.date, week: sb.season?.type === 3 ? { 1: 19, 2: 20, 3: 21, 5: 22 }[sb.week?.number] : sb.week?.number, calls: [], pens: [] };
      games.push(G); if (s === 'pre') return;
      if (cache[ev.id]?.final) { G.calls = cache[ev.id].calls; G.pens = cache[ev.id].pens; G.tos = cache[ev.id].tos; G.film = cache[ev.id].film; G.wx = cache[ev.id].wx; return; }
      try { const sm = await get('summary?event=' + ev.id), w = sm.gameInfo?.weather || {}, W = ev.weather || {}; G.wx = c.venue?.indoor ? ['dome', null, null, ''] : ['outdoors', w.temperature ?? W.temperature ?? null, null, sky(W.displayValue || W.conditionId || w.conditionId), w.gust ?? null]; G.calls = parse(sm, ev); G.pens = G.calls.pens; G.tos = G.calls.tos; G.film = G.calls.film; G.film.wet = /rain|shower|storm|snow/i.test(G.wx[3] || '') && !/light|drizzle|flurr/i.test(G.wx[3] || '') ? 1 : 0; if (!c.venue?.indoor && !c.neutralSite) { const o = await air(G, ab(h.team.abbreviation)), now = s === 'in' ? Date.now() : Date.parse(ev.date); if (o.length) { for (const x of G.calls) x.wx = near(o, Date.parse(x.wall) || now, G.wx); G.wx = near(o, s === 'in' ? Date.now() : Math.max(...o.map(z => z.t)), G.wx); } } cache[ev.id] = { final: s === 'post' && (G.wx[0] === 'dome' || G.wx[1] != null || !AIR[ab(h.team.abbreviation)] || c.neutralSite), calls: G.calls, pens: G.pens, tos: G.tos, film: G.film, wx: G.wx }; } catch (e) { G.calls = cache[ev.id]?.calls || []; G.pens = cache[ev.id]?.pens || []; G.tos = cache[ev.id]?.tos; G.err = String(e.message || e); }
    }));
    games.sort((x, y) => x.date.localeCompare(y.date)); return games;
  }
  root.LIVE = { parse, poll, near };
})(typeof window === 'undefined' ? globalThis : window);
