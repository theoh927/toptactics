// The small "i" next to a term. Tap it for a one-breath explanation, with a link when there is a longer one
window.INFO = (() => {
  const D = {
    model4: ['Where this comes from', 'Our model estimates how often a team wins with each choice, from the score, time, field position, timeouts and point spread. It suggests the one that wins most often. Within 2 points, we call it a toss-up. It is an estimate, and a good choice can still fail.', '/accuracy', 'How accurate are we?'],
    model: ['Where this comes from', 'Our model estimates how often a team wins with each choice, from the score, time, down, distance and field position. It suggests the one that wins more often. Within 1%, we call it a toss-up. It is an estimate, and a good choice can still fail.', '/accuracy', 'How accurate are we?'],
    pts: ['Points given up', 'One point is 1% of a team\u2019s chance to win, not a point on the scoreboard. If going for it wins 79% of the time and punting wins 72%, punting gives up 7 points.', '/learn/point', 'More on points'],
    cost: ['What a choice cost', 'How much lower the team\u2019s chance to win was than with the other choice, at the moment the coach decided. How the next play turned out does not count.'],
    agree: ['Model agreed, or a toss-up', 'How many of his penalty choices matched our model, or came within 1% of it. Most flags are easy, so almost everyone is close to perfect. It is not a ranking.'],
    third: ['Accepted after a 3rd down stop', 'His defense stopped them short on 3rd down, but the offense was flagged. He could decline and make it 4th down, or accept, push them back and let them play 3rd down again. This counts how often he accepted.'],
    edge: ['How big an edge a coach needs', 'Say a coach needs 3 points. Then going for it has to raise his chance to win by about 3% before he does it half the time. A lower number means a bolder coach.']
  };
  const at = k => `<button type="button" class="ib" data-i="${k}" aria-expanded="false" aria-label="What this means: ${D[k][0]}">i</button>`;
  let box, src;
  const shut = back => { if (!src) return; box.hidden = true; src.ariaExpanded = 'false'; if (back) src.focus(); src = null };
  function open(b) {
    const d = D[b.dataset.i]; if (!d) return; if (!box) { box = document.createElement('div'); box.id = 'ibx'; box.setAttribute('role', 'note'); box.setAttribute('aria-live', 'polite') } b.after(box); document.body.append(box);
    box.innerHTML = `<b>${d[0]}</b><p>${d[1]}</p>${d[2] ? `<a href="${d[2]}">${d[3]}</a>` : ''}`; box.hidden = false; src = b; b.ariaExpanded = 'true';
    // under the icon, kept on the screen. It moves with the page
    const r = b.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, foot = innerWidth <= 760 ? 72 : 12, up = r.bottom + 8 + h > innerHeight - foot && r.top - h - 8 > 0;
    box.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px'; box.style.top = (up ? r.top - h - 8 : r.bottom + 8) + scrollY + 'px';
  }
  document.addEventListener('click', e => { const b = e.target.closest?.('.ib'); if (b) { e.preventDefault(); e.stopPropagation(); const same = b === src; shut(); if (!same) open(b) } else if (src && (!box.contains(e.target) || e.target.closest('a'))) shut() }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') shut(true) }); addEventListener('popstate', () => shut()); addEventListener('resize', () => shut());
  return { at };
})();
