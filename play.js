// A tiny piece of the game: drop an animal on its twin and it pops, on another and they fuse.
(() => {
  const tray = document.querySelector('.tray'), hint = document.querySelector('.hint'), slots = [...tray.children];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NAME = { 0: 'chicken', 2: 'frog', 3: 'rabbit', 4: 'elephant', 6: 'panda', 7: 'fox', 20: 'Frogicken', '02': 'Chickog', 34: 'Hopphant', 43: 'Elebunny', 76: 'Foxda', 67: 'Panox' };
  const ROUNDS = [[2, 0], [3, 4], [7, 6]];
  let round = 0, tiles = [], picked = null, drag = null, touched = false;
  const name = (h) => NAME[h.join('')], cap = (s) => s[0].toUpperCase() + s.slice(1), a = (s) => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
  const src = (h, happy) => `img/t-${h.join('')}${happy && h.length === 1 ? '-yay' : ''}.webp`;
  const mix = (t, s) => { const gone = t.filter((h) => s.includes(h)); return { gone, heads: [...t, ...s].filter((h) => !gone.includes(h)) }; };
  const move = (el, frames, ms, easing = 'cubic-bezier(.3,1.5,.5,1)') => calm ? null : el.animate(frames, { duration: ms, easing });

  function show(t) { t.img.src = src(t.heads, t.happy); t.el.setAttribute('aria-label', cap(name(t.heads))); }
  function unmark() { for (const t of tiles) t.el.classList.remove('fuse', 'pop', 'picked', 'up'); }
  function start() {
    const [x, y] = ROUNDS[round % ROUNDS.length]; tray.querySelector('.again')?.remove(); picked = null;
    tiles = [[x], [x, y], [y]].map((heads, i) => {
      const el = document.createElement('button'), img = new Image(504, 616); el.type = 'button'; el.className = 'tile'; img.alt = ''; img.draggable = false; el.append(img);
      const t = { heads, el, img, happy: false }; show(t); slots[i].replaceChildren(el); listen(t);
      if (round) move(el, [{ transform: 'translateY(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 280 + i * 90);
      return t;
    });
    for (const f of [src([y, x]), src([x], 1), src([y], 1), `img/h-${x}.webp`, `img/h-${y}.webp`]) new Image().src = f;
    hint.textContent = `Try it: drag the ${name([x])} onto the ${name([x, y])}.`;
  }
  function fly(slot, head) {
    if (calm) return;
    for (const d of [-1, 1]) {
      const i = new Image(260, 260); i.alt = ''; i.className = 'fly'; i.src = `img/h-${head}.webp`; slot.append(i);
      i.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${d * 75}%, -55%) rotate(${d * 50}deg)`, opacity: 1, offset: .5 }, { transform: `translate(${d * 115}%, 30%) rotate(${d * 110}deg)`, opacity: 0 }], { duration: 850, easing: 'ease-out' }).onfinish = () => i.remove();
    }
  }
  function drop(s, t, keys) {
    touched = true; const { gone, heads } = mix(t.heads, s.heads), slot = t.el.parentNode; unmark(); s.el.remove(); tiles = tiles.filter((q) => q !== s); picked = null;
    gone.forEach((h) => fly(slot, h));
    if (heads.length) { t.heads = heads; t.happy = gone.length > 0; show(t); move(t.img, [{ transform: 'scale(1.18,.7)' }, { transform: 'scale(.93,1.1)', offset: .5 }, { transform: 'none' }], 420, 'ease-out'); if (keys) t.el.focus(); }
    else { t.el.remove(); tiles = tiles.filter((q) => q !== t); }
    if (!tiles.length) {
      hint.textContent = 'All matched off. In the game, the piles are bigger.';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'again'; b.textContent = 'Two more animals'; b.onclick = () => { round++; start(); if (!b.isConnected) tiles[0].el.focus({ focusVisible: keys }); }; tray.append(b);
      move(b, [{ transform: 'scale(0)' }, { transform: 'none' }], 380); if (keys) b.focus();
    } else if (!gone.length) hint.textContent = `Oops, two heads! That is ${a(name(heads))}. It counts as both.`;
    else hint.textContent = tiles.length === 1 ? `One ${name(heads)} left.` : `The ${name([gone[0]])} half popped off. Now match the two ${name(tiles[0].heads)}s.`;
  }
  function preview(s, t) {
    const { gone, heads } = mix(t.heads, s.heads), c = gone.length ? 'pop' : 'fuse';
    s.el.classList.add(c); t.el.classList.add(c); s.img.src = heads.length ? src(heads, gone.length) : src(s.heads, 1);
  }
  function tap(t, keys) {
    if (!picked) { picked = t; t.el.classList.add('picked'); touched = true; hint.textContent = `Now choose where the ${name(t.heads)} goes.`; }
    else if (picked === t) { picked = null; unmark(); hint.textContent = 'Pick an animal and drop it on another.'; }
    else drop(picked, t, keys);
  }
  function listen(t) {
    const el = t.el;
    el.onpointerdown = (e) => { if (drag || e.button) return; touched = true; el.setPointerCapture(e.pointerId); drag = { t, id: e.pointerId, x: e.clientX, y: e.clientY, on: null, moved: false }; };
    el.onpointermove = (e) => {
      if (!drag || drag.t !== t || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved) { if (Math.hypot(dx, dy) < 7) return; drag.moved = true; picked = null; unmark(); el.classList.add('up'); el.parentNode.style.zIndex = 5; }
      el.style.transform = `translate(${dx}px, ${dy}px)`;
      const w = el.offsetWidth, me = el.getBoundingClientRect(); let on = null, best = w * .72;
      for (const q of tiles) if (q !== t) { const r = q.el.getBoundingClientRect(), d = Math.hypot(r.x - me.x, r.y - me.y); if (d < best) { best = d; on = q; } }
      if (on !== drag.on) { drag.on = on; unmark(); el.classList.add('up'); show(t); if (on) preview(t, on); }
    };
    const end = (e, ok) => {
      if (!drag || drag.t !== t || drag.id !== e.pointerId) return; const { on, moved } = drag; drag = null; el.parentNode.style.zIndex = '';
      if (!moved) return ok && tap(t, false);
      const from = el.style.transform; el.style.transform = ''; unmark(); show(t);
      if (on && ok) drop(t, on, false); else move(el, [{ transform: from }, { transform: 'none' }], 260);
    };
    el.onpointerup = (e) => end(e, true); el.onpointercancel = (e) => end(e, false);
    el.onclick = (e) => { if (e.detail === 0) tap(t, true); };
  }
  start();
  // Until somebody touches it, the first animal leans towards the mutant now and then.
  if (!calm) { const id = setInterval(() => { if (touched) return clearInterval(id); if (!document.hidden) tiles[0].el.animate([{ transform: 'none' }, { transform: 'translate(26%, -5%) rotate(5deg)' }, { transform: 'translate(26%, -5%) rotate(5deg)' }, { transform: 'none' }], { duration: 1100, easing: 'ease-in-out' }); }, 3200); }
})();
