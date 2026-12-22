// The floating panel (cursor or skater, light or dark) and the pixel skater's life on the page:
// skating along the panel while you scroll, stopping at each section's scene, or following your mouse.
(() => {
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches, mouse = matchMedia('(hover: hover)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), { guy, SCENES, W, H, PAL } = Pixel;
  const keep = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };

  // ---------- panel ----------
  const dock = document.createElement('div'); dock.id = 'dock'; dock.setAttribute('role', 'group'); dock.setAttribute('aria-label', 'Page controls');
  const btn = (tip, label, svg) => `<button type="button" data-tip="${tip}" aria-label="${label}">${svg}</button>`;
  dock.innerHTML = (still ? '' : `<div class="seg" role="group" aria-label="Cursor"><i></i>${btn('Cursor', 'Normal cursor', '<svg viewBox="0 0 24 24"><path d="M5 3l14 8.200-6 1.700-3.100 5.900z" fill="currentColor" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/></svg>'.replace(/00/g, ''))}${btn('Inline Freestyle Skating', mouse ? 'Skater follows the cursor' : 'Skater comes when you tap', '<canvas class="mini" width="16" height="22"></canvas>')}</div><span aria-hidden="true"></span>`)
    + `<div class="seg" role="group" aria-label="Theme"><i></i>${btn('Light', 'Light mode', '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.400" fill="currentColor" stroke="none"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/></svg>'.replace(/00/g, ''))}${btn('Dark', 'Dark mode', '<svg class="moon" viewBox="0 0 24 24"><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" fill="currentColor"/></svg>'.replace(/00/g, ''))}</div>`;
  document.body.append(dock);
  const segs = [...dock.querySelectorAll('.seg')], theme = segs.at(-1), set = (seg, n) => { seg.dataset.on = n; seg.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === n)); };

  // light or dark: the new look opens out of the button as a growing oval, like a track
  const dark = () => root.dataset.theme === 'dark';
  set(theme, dark() ? 1 : 0);
  theme.querySelectorAll('button').forEach((b, n) => b.addEventListener('click', () => {
    if (dark() === !!n) return;
    const go = () => { root.dataset.theme = n ? 'dark' : 'light'; try { localStorage.setItem('theme', root.dataset.theme); } catch {} set(theme, n); dispatchEvent(new CustomEvent('themechange', { detail: 'now' })); };
    if (still || !document.startViewTransition) return go();
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, w = innerWidth, h = innerHeight, R = Math.max(w, h);
    document.startViewTransition(go).ready.then(() => root.animate({ clipPath: [`inset(${y - 9}px ${w - x - 18}px ${h - y - 9}px ${x - 18}px round ${R}px)`, `inset(${-.55 * h}px ${-.5 * R}px ${-.55 * h}px ${-.5 * R}px round ${R}px)`] }, { duration: 850, easing: 'cubic-bezier(.6,0,.25,1)', pseudoElement: '::view-transition-new(root)' }), () => {});
  }));

  // ---------- scenes beside the headings ----------
  const wide = () => innerWidth > 900, pal = deep => PAL[(deep ? 'deep' : dark() ? 'night' : 'day') + (deep && dark() ? 'Night' : '')], spots = [];
  const SPOTS = [['#athleteiq h2', 'pulse', 1], ['#experience h2', 'desk'], ['#research > h2', 'lens'], ['#projects > h2', 'cones'], ['#recognition > h3', 'podium', 0, 1], ['#news h2', 'paper', 1]];
  function paint(p, t = 0) { p.g.clearRect(0, 0, W, H); if (p.hop) { const k = (performance.now() - p.hop) / 620; if (k >= 1) p.hop = 0; else { const y = Math.round(30 * k * (1 - k)); p.g.save(); p.g.beginPath(); p.g.rect(0, 0, W, H); p.g.clip(); SCENES[p.name].draw(p.g, 0, false, pal(p.deep)); guy(p.g, SCENES[p.name].x, H - SCENES[p.name].y - Math.min(y, H - SCENES[p.name].y - 22), Math.floor(k * 8) % 2 ? -1 : 1, { k: 'jump' }, pal(p.deep)); p.g.restore(); return; } } SCENES[p.name].draw(p.g, t, p.here || still, pal(p.deep)); }
  function place() { // under the heading where that space is free, else at the far end of its line; smaller if the line is short
    spots.forEach(p => {
      const under = p.under && wide(), box = p.h.getBoundingClientRect(), words = [...p.h.querySelectorAll('.w')], end = words.length ? Math.max(...words.map(w => w.getBoundingClientRect().right)) - box.left : 150;
      const room = under ? box.width : box.width - end - 12; p.px = room >= W * 4 && wide() ? 4 : room >= W * 3 ? 3 : 2; p.c.style.width = W * p.px + 'px'; p.c.classList.toggle('under', !!under); p.c.hidden = room < W * 2; paint(p);
    });
  }
  function build() {
    SPOTS.forEach(([q, name, under, deep]) => { const h = document.querySelector(q); if (!h) return; const c = document.createElement('canvas'); c.width = W; c.height = H; c.className = 'perch'; c.setAttribute('aria-hidden', 'true'); h.classList.add('has-perch'); h.append(c); const p = { h, c, g: c.getContext('2d'), name, under, deep, here: false, t: 0 }; spots.push(p); c.addEventListener('click', () => { if (p.here && !p.hop) p.hop = performance.now(); }); });
    place(); document.fonts.ready.then(place); addEventListener('resize', place); addEventListener('themechange', () => spots.forEach(p => paint(p, p.t)));
  }
  if (still) { addEventListener('DOMContentLoaded', build); return; }

  // ---------- the skater between scenes ----------
  const tools = segs[0], [arrow, pick] = tools.querySelectorAll('button'), mini = pick.querySelector('canvas').getContext('2d'), cv = document.createElement('canvas'), g = cv.getContext('2d'), say = document.createElement('div');
  const N = 36, OX = 18, GY = 33; cv.id = 'buddy'; cv.width = cv.height = N; cv.setAttribute('aria-hidden', 'true'); say.id = 'say'; say.setAttribute('aria-hidden', 'true'); document.body.append(cv, say);
  let mode = 'auto', at = null, out = false, x = 0, y = 0, vx = 0, vy = 0, z = 0, vz = 0, turn = 0, f = 1, px = 3, tx = 0, ty = 0, cx = 0, cy = 0, moving = false, last = 0, on = false, talk = 0, hail = 0, wink = 0, ph = 0, tick = 0, seen = '', run = 0, pin = 0, dust = 0, goalIs = null, D = null;
  const showMini = () => { mini.clearRect(0, 0, 16, 22); guy(mini, 8, 22, 1, { blink: performance.now() < wink }, pal(), false); };
  const wake = () => { if (!on && out && !at) { on = true; last = 0; requestAnimationFrame(step); } };
  const hop = (v = 430) => { if (z > 0) return; vz = v; z = .1; turn = 1; wake(); };
  const speak = (t, ms = 2600) => { say.textContent = t; talk = performance.now() + ms; say.classList.add('on'); wake(); };
  // little blocks kicked up by the wheels
  const puff = (X, Y, n, side = 0) => { for (let i = 0; i < n; i++) { const b = document.createElement('i'); b.className = 'puff'; const s = px * (Math.random() < .4 ? 2 : 1); b.style.cssText = `left:${X}px;top:${Y - s}px;width:${s}px;height:${s}px;background:${['#e0914a', 'var(--bar)', 'var(--sage)'][i % 3]}`; document.body.append(b); const a = (side ? side * -1 : Math.random() < .5 ? 1 : -1) * (14 + Math.random() * 34); b.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${a * .7}px,${-10 - Math.random() * 20}px)`, opacity: 1, offset: .45 }, { transform: `translate(${a}px,2px)`, opacity: 0 }], { duration: 380 + Math.random() * 260, easing: 'steps(9)' }).onfinish = () => b.remove(); } };
  const bendSpot = { lap: true, c: {} }; // the contact section's bend, where home.js runs the laps
  const foot = p => { if (p.lap) return Lap.pos(); const r = p.c.getBoundingClientRect(), s = SCENES[p.name]; return [r.left + s.x * p.px, r.bottom - s.y * p.px, r]; };
  function goal() {
    D = dock.getBoundingClientRect();
    if (mode === 'follow') {
      goalIs = null;
      if (mouse) {
        if (cy > D.top - 12 && cx > D.left - 20 && cx < D.right + 20) { tx = clamp(cx, D.left + 20, D.right - 20); ty = D.top + 1; return; } // on top of the panel, not in front of its buttons
        tx = cx + (x < cx ? -30 : 30); if (tx < 20 || tx > innerWidth - 20) tx = cx + (x < cx ? 30 : -30); ty = clamp(cy + 24, 70, innerHeight - 8);
      } else if (performance.now() > pin) { const w = innerWidth - 80, k = (run % (2 * w) + 2 * w) % (2 * w); tx = 40 + (k < w ? k : 2 * w - k); ty = D.top + 1; }
      return;
    }
    let best = null, near = 1e9; spots.forEach(p => { if (p.c.hidden) return; const r = p.c.getBoundingClientRect(); if (r.top < 62 || r.bottom > innerHeight - 6) return; const d = Math.abs((r.top + r.bottom) / 2 - innerHeight * .42) - (p === goalIs ? 160 : 0); if (d < near) { near = d; best = p; } });
    if (wide() && window.Lap && Lap.near()) best = bendSpot;
    goalIs = best; if (best) { [tx, ty] = foot(best); return; }
    // nothing to do here: skate along the top of the panel, as far as you are down the page
    const k = clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight)); tx = D.left + 24 + (D.width - 48) * k; ty = D.top + 1;
  }
  function draw(now, v) {
    const k = z > 5 ? 'jump' : now < hail ? 'wave' : v > 620 ? 'tuck' : v > 26 ? 'skate' : 'stand', fr = Math.floor(k === 'stand' || k === 'wave' ? now / 170 : ph), dir = z > 5 && turn ? (Math.floor(now / 75) % 2 ? -f : f) : f, key = [k, k === 'jump' ? 0 : k === 'stand' ? fr % 8 > 3 : fr % 4, dir, now < wink, dark(), px].join();
    if (key !== seen) { seen = key; g.clearRect(0, 0, N, N); guy(g, OX, GY, dir, { k, f: fr, blink: now < wink }, pal()); }
    cv.style.transform = `translate(${(x - OX * px).toFixed(1)}px,${(y - z - GY * px).toFixed(1)}px)`;
    if (talk) { const w = say.offsetWidth, slim = innerWidth < 700 && x + 9 * px + w < innerWidth - 8; say.style.transform = slim ? `translate(${(x + 9 * px).toFixed(1)}px,${(y - z - 46).toFixed(1)}px)` : `translate(${clamp(x - w / 2, 10, innerWidth - w - 10).toFixed(1)}px,${(y - z - 24 * px - 42).toFixed(1)}px)`; if (now > talk) { talk = 0; say.classList.remove('on'); } }
  }
  function settle(p) { at = p; p.here = true; p.t = 0; p.from = performance.now(); if (p.lap) Lap.show(true); else paint(p); cv.style.display = 'none'; on = false; vx = vy = 0; talk = 0; say.classList.remove('on'); }
  function unsettle() { if (!at) return; const p = at; [x, y] = foot(p); x = clamp(x, 20, innerWidth - 20); y = clamp(y, 40, innerHeight + 40); p.here = false; p.hop = 0; if (p.lap) Lap.show(false); else paint(p); at = null; size(); cv.style.display = 'block'; seen = ''; hop(300); turn = 0; }
  function step(now) {
    const dt = last ? clamp((now - last) / 1000, .001, .034) : .016; last = now; goal();
    const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy); if (!moving && d > (mode === 'follow' && mouse && cy < D.top - 12 ? 28 : 3)) moving = true; if (moving && d < 2.5) moving = false;
    const want = moving ? Math.min(d * (goalIs === bendSpot ? 12 : 5.5) + 30, 2400) : 0, e = 1 - Math.exp(-dt * 9); vx += ((d ? dx / d : 0) * want - vx) * e; vy += ((d ? dy / d : 0) * want - vy) * e; if (!moving && Math.hypot(vx, vy) < 12) vx = vy = 0; x += vx * dt; y += vy * dt;
    const v = Math.hypot(vx, vy); ph += dt * (6 + v * .011);
    if (z > 0) { z += vz * dt; vz -= 1500 * dt; if (z <= 0) { z = 0; puff(x, y, 5); } }
    if (Math.abs(vx) > 34) f = Math.sign(vx); else if (mode === 'follow' && mouse && !moving) f = Math.sign(cx - x) || 1;
    if (z === 0 && v > 420 && now - dust > 70) { dust = now; puff(x - f * 3.5 * px, y, 1, f); }
    if (goalIs && d < (goalIs.lap ? 44 : 9) && z === 0) { settle(goalIs); return; }
    draw(now, v); if (moving || v > 1 || z > 0) requestAnimationFrame(step); else on = false; // standing still, the slow clock below takes over
  }
  const size = () => { px = at && at.px ? at.px : mode === 'follow' ? 2 : wide() ? 4 : 3; cv.style.width = N * px + 'px'; seen = ''; };
  setInterval(() => { // ten steps a second is plenty for a pixel character
    if (document.hidden || !out) return; const now = performance.now(); if (++tick % 32 === 0) wink = now + 160; if (tick % 32 < 3) showMini();
    if (at) { const p = at; goal(); if (mode === 'follow' || goalIs !== p) { unsettle(); return; } if (p.lap) return; p.t = (now - p.from) / 1000; paint(p, p.t); return; }
    if (on) return; if (mode === 'auto' && tick % 90 === 45) hail = now + 1300;
    goal(); if (Math.hypot(tx - x, ty - y) > (mode === 'follow' && mouse ? 30 : 3)) wake(); else draw(now, 0);
  }, 100);

  const follow = yes => { set(tools, yes ? 1 : 0); mode = yes ? 'follow' : 'auto'; keep.set('buddy', yes ? '1' : '0'); if (at && yes) unsettle(); else size(); if (!cx) { cx = x; cy = y - 130; } wake(); };
  set(tools, 0); arrow.addEventListener('click', () => follow(false)); pick.addEventListener('click', () => { if (mode === 'follow') { hop(); return; } if (!out) enter(); follow(true); hop(470); speak(mouse ? 'I follow your mouse. Click for a jump!' : 'Tap anywhere and I skate there!', 3000); });
  if (mouse) addEventListener('pointermove', e => { cx = e.clientX; cy = e.clientY; if (mode === 'follow') wake(); }, { passive: true });
  let was = scrollY; addEventListener('scroll', () => { run += (scrollY - was) * .55; was = scrollY; wake(); }, { passive: true });
  addEventListener('pointerdown', e => { if (mode !== 'follow' || dock.contains(e.target)) return; if (!mouse) { cx = tx = clamp(e.clientX, 40, innerWidth - 40); cy = ty = clamp(e.clientY + 30, 100, innerHeight - 88); pin = performance.now() + 1500; } hop(); }, { passive: true });
  addEventListener('resize', () => { size(); wake(); }); addEventListener('themechange', () => { showMini(); seen = ''; if (out && !at && !on) draw(performance.now(), 0); });

  // while following you, a word about whatever is in the middle of the window, once each
  const LINES = { athleteiq: 'Real academies use this one.', experience: 'From Persistent to NVIDIA to Gruve.', research: 'Try the three buttons here.', projects: 'Click a panel to look inside.', about: "That's the Shiv Chhatrapati Award.", recognition: 'Nine national titles!', contact: 'Last bend. Say hello!' };
  let spot = ''; const talkOf = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) { if (spot === e.target.id) spot = ''; return; } const id = spot = e.target.id; setTimeout(() => { if (spot === id && mode === 'follow' && LINES[id] && !talk) { speak(LINES[id]); LINES[id] = ''; } }, 500); }), { rootMargin: '-48% 0px -48% 0px' });
  Object.keys(LINES).forEach(id => { const s = document.getElementById(id); if (s) talkOf.observe(s); });

  // jumps out of the panel once the opening is over, and says hello on the first page of a visit
  function enter() { if (out) return; out = true; size(); const r = pick.getBoundingClientRect(); x = r.left + r.width / 2; y = r.bottom - 6; cv.style.display = 'block'; hop(560); turn = 0; }
  showMini(); addEventListener('DOMContentLoaded', () => { build(); (function ready() {
    if (root.classList.contains('boot') || document.hidden) return setTimeout(ready, 250);
    setTimeout(() => { enter(); if (keep.get('buddy') === '1') return follow(true); if (keep.get('hello')) return; keep.set('hello', '1'); hail = performance.now() + 2600; speak("Hi! Scroll and I'll skate along", 3200); }, keep.get('hello') ? 300 : 1100);
  })(); });
})();
