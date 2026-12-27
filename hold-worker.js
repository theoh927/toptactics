// Runs hold.js in the background, so the page never freezes while it plays out a game
self.window = self; const v = self.location.search; importScripts('model.js' + v, 'engine.js' + v, 'clock.js' + v, 'moments.js' + v, 'hold.js' + v);
const ready = fetch('hold.json' + v).then(r => r.json()).then(d => { HOLD.data = d });
onmessage = async e => { const { id, c } = e.data; try { await ready; postMessage({ id, v: MOMENTS.price(c) }) } catch (x) { postMessage({ id, err: String(x) }) } };
