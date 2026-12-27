// A strip of field that shows where the ball and the 1st down line would be, and a picture of a penalty decision to share
window.STRIP = (() => {
  // every strip in one decision uses the same stretch of field, so the options can be compared. yl counts from the end zone they are going for
  const range = S => { const X = S.flatMap(s => [100 - s.yl, Math.min(100, 100 - s.yl + (s.ytg || 0))]); let lo = Math.min(...X) - 5, hi = Math.max(...X) + 5; const add = Math.max(0, 34 - (hi - lo)) / 2; lo -= add; hi += add; if (lo < -4) { hi += -4 - lo; lo = -4 } if (hi > 106) { lo -= hi - 106; hi = 106 } return [Math.max(-4, lo), hi] };
  const marks = ([lo, hi]) => { const a = []; for (let x = Math.ceil(Math.max(0, lo) / 5) * 5; x <= Math.min(100, hi); x += 5) a.push([x, x % 10 || !x || x === 100 ? '' : x > 50 ? 100 - x : x]); return a };
  // s: where they would snap it, W: the shared stretch, from: where the play started
  function lane(s, W, from, say) {
    const [lo, hi] = W, p = x => ((x - lo) / (hi - lo) * 100).toFixed(2) + '%', b = 100 - s.yl, f = Math.min(100, b + s.ytg);
    return `<div class="fl" role="img" aria-label="${say}">${lo < 0 ? `<i class="ez" style="left:0;width:${p(0)}"></i>` : ''}${hi > 100 ? `<i class="ez" style="left:${p(100)};right:0"></i>` : ''}${marks(W).map(([x, n]) => `<i class="yd${n ? ' n' : ''}" style="left:${p(x)}"></i>${n ? `<em style="left:${p(x)}">${n}</em>` : ''}`).join('')}<i class="tg" style="left:${p(b)};width:${((f - b) / (hi - lo) * 100).toFixed(2)}%"></i>${from != null ? `<i class="sn" style="left:${p(100 - from)}"></i>` : ''}<i class="ln1" style="left:${p(f)}"></i><i class="bl" style="left:${p(b)}"></i></div>`;
  }
  /* the picture */
  function wrap(c, t, x, y, w, h, max) { let l = '', n = 0; const W = t.split(' '); for (let i = 0; i < W.length; i++) { const u = l ? l + ' ' + W[i] : W[i]; if (c.measureText(u).width > w && l) { c.fillText(l, x, y); y += h; l = W[i]; if (++n >= max) return y } else l = u } c.fillText(l, x, y); return y + h }
  // o: { head, title, story, opts: [[name, spot, chance, state, best]], from, foot }. chance is left out when it is asked as a question
  async function draw(o) {
    await Promise.all(['700 60px "Barlow Condensed"', '400 26px Barlow', '600 26px Barlow'].map(f => document.fonts.load(f).catch(() => { })));
    const e = document.createElement('canvas'), W = 1200, H = 675; e.width = W; e.height = H; const c = e.getContext('2d'), F = (w, s, n = 'Barlow') => c.font = `${w} ${s}px "${n}",sans-serif`;
    c.fillStyle = '#101512'; c.fillRect(0, 0, W, H); c.fillStyle = '#1f6f43'; c.fillRect(0, 0, W, 72); c.fillStyle = '#fff'; F(700, 38, 'Barlow Condensed'); c.fillText('Top Tactics', 48, 49); F(600, 24); c.textAlign = 'right'; c.fillText('thetoptactics.com/penalties', W - 48, 46); c.textAlign = 'left';
    c.fillStyle = '#a9b5ad'; F(400, 25); c.fillText(o.head, 48, 120); c.fillStyle = '#fff'; F(700, 56, 'Barlow Condensed'); let y = wrap(c, o.title, 48, 178, W - 96, 58, 2); F(400, 27); c.fillStyle = '#dfe6e1'; y = wrap(c, o.story, 48, y - 10, W - 96, 36, 3);
    const S = o.opts.filter(x => x[3]).map(x => x[3]), R = S.length ? range([...S, ...(o.from != null ? [{ yl: o.from }] : [])]) : null, room = (H - 76 - y) / o.opts.length; 
    o.opts.forEach(([n, spot, pct, s, best], i) => {
      const t = y + 4 + i * room; F(700, 36, 'Barlow Condensed'); c.fillStyle = '#fff'; c.fillText(n, 48, t + 32); const nw = c.measureText(n).width; F(400, 25); c.fillStyle = '#a9b5ad'; c.fillText(spot, 48 + nw + 18, t + 31); if (pct) { c.textAlign = 'right'; F(700, 42, 'Barlow Condensed'); c.fillStyle = best ? '#4cc07f' : '#fff'; c.fillText(pct + ' to win', W - 48, t + 34); c.textAlign = 'left' }
      if (!s) return; const h = Math.min(78, room - 62), T = t + 46, [lo, hi] = R, X = v => 48 + (v - lo) / (hi - lo) * (W - 96), b = 100 - s.yl, f = Math.min(100, b + s.ytg);
      c.fillStyle = '#1f6f43'; c.fillRect(48, T, W - 96, h); c.fillStyle = '#12472b'; if (lo < 0) c.fillRect(48, T, X(0) - 48, h); if (hi > 100) c.fillRect(X(100), T, W - 48 - X(100), h);
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(X(b), T, X(f) - X(b), h); for (const [v, k] of marks(R)) { c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(X(v) - 1, T, 2, k ? h - 28 : h); if (k) { F(600, 20); c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.8)'; c.fillText(k, X(v), T + h - 8); c.textAlign = 'left' } }
      c.fillStyle = '#ffd23f'; c.fillRect(X(f) - 3, T, 6, h); c.fillStyle = '#a4572b'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.ellipse(X(b), T + h * .4, 17, 11, 0, 0, 7); c.fill(); c.stroke();
    });
    c.fillStyle = '#fff'; F(600, 28); wrap(c, o.foot, 48, H - 28, W - 96, 34, 1); return e;
  }
  async function share(o, name) {
    const e = await draw(o), blob = await new Promise(r => e.toBlob(r, 'image/png')), file = new File([blob], name + '.png', { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return 'Shared' } catch (x) { if (x.name === 'AbortError') return '' }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return 'Image saved';
  }
  return { range, lane, draw, share };
})();
