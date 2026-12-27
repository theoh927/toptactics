// Grades clock calls in the background, so the page never freezes. { c } is one run or throw, { film } is a whole game for Live
self.window = self; const v = self.location.search; importScripts('model.js' + v, 'engine.js' + v, 'clock.js' + v, 'halfclock.js' + v, 'moments.js' + v, 'hold.js' + v);
CLOCK.quick = true; const get = u => fetch(u + v).then(r => r.json()), memo = {};
const ready = Promise.all([get('hold.json').then(d => { HOLD.data = d }), get('clock_plays.json').then(d => { CLOCK.data = d })]);
onmessage = async e => { const { id, c, film } = e.data; try { await ready; if (film) { const A = MOMENTS.find(film, film.P, memo[film.id] ||= { memo: new Map() }); postMessage({ id, v: [...MOMENTS.pick(A), ...A.filter(m => m.k === 'early')] }) } else postMessage({ id, v: MOMENTS.price(c) }) } catch (x) { postMessage({ id, err: String(x) }) } };
