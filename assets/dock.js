// The floating panel: cursor or skater, light or dark. The skater is drawn from a few lines and circles,
// lives in the panel, and when picked skates after the mouse (or your scrolling, on a phone).
(() => {
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches, mouse = matchMedia('(hover: hover)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, near = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  const keep = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
  const mk = (t, a, p) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; };

  // ---------- the skater ----------
  // feet at 0,0, about 80 units tall, facing right. Every limb is one line with a pale outline behind it.
  function Skater(parent) {
    const g = mk('g', { class: 'sk' }, parent), halo = mk('g', { class: 'halo' }, g);
    const limb = (w, cls) => { const h = mk('path', { 'stroke-width': w + 5 }, halo), b = mk('path', { class: cls, 'stroke-width': w }, g); return (...p) => { const d = 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'); h.setAttribute('d', d); b.setAttribute('d', d); }; };
    const skate = cls => {
      const h = mk('path', { d: 'M-6-9V-17H1L3-13 9-9V-3H-8Z', 'stroke-width': 6 }, halo), b = mk('g', { class: 'skate ' + cls }, g);
      mk('path', { d: 'M-7-6.500V-17.500Q-7-19-5-19H1.500L3.500-13.500Q10-12.500 10.500-6.500Z'.replace(/00/g, '') }, b); mk('path', { class: 'frame', d: 'M-8-5H10' }, b);
      [-7, 1, 9].forEach(x => mk('circle', { cx: x, cy: -2.8, r: 2.8 }, b));
      return (p, a) => { const t = `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(a * 57.3).toFixed(1)})`; h.setAttribute('transform', t); b.setAttribute('transform', t); };
    };
    const armB = limb(6, 'far'), legB = limb(8, 'far'), footB = skate('far'), legA = limb(8, 'suit'), footA = skate('near'), body = limb(13, 'suit');
    const hh = mk('circle', { r: 13, 'stroke-width': 5 }, halo), hd = mk('g', {}, g);
    mk('circle', { class: 'helmet', r: 13 }, hd); [['#dd9350', -6.4], ['#fbfbf6', -3.6], ['#5f9a70', -.8]].forEach(([c, y]) => mk('path', { d: `M-10 ${y}H-3.5`, stroke: c, 'stroke-width': 2, 'stroke-linecap': 'round' }, hd));
    mk('path', { class: 'visor', d: 'M3-6H11.500A13 13 0 0 1 11.500 6H5Q0 6 0 1V-3Q0-6 3-6Z'.replace(/00/g, '') }, hd);
    const eyes = mk('g', { class: 'eyes' }, hd); mk('ellipse', { cx: 5, rx: 1.6, ry: 2.6 }, eyes); mk('ellipse', { cx: 9.8, rx: 1.6, ry: 2.6 }, eyes);
    const armA = limb(6, 'near');
    const bend = (a, b, l, way) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), 2 * l - .01) || .01, k = Math.sqrt(l * l - d * d / 4) * way; return [(a[0] + b[0]) / 2 + dy / d * k, (a[1] + b[1]) / 2 - dx / d * k]; };
    const s = { ph: 0, go: 0, low: 0, air: 0, wave: 0, lx: 0, ly: 0, blink: 0, t: 0 };
    s.g = g;
    s.pose = () => {
      const { ph, go, low, air } = s, hip = [-6 * low, -(41 - 9 * low) + Math.sin(ph * 2) * 1.3 * go], lean = .06 + .95 * low;
      const neck = [hip[0] + 19 * Math.sin(lean), hip[1] - 19 * Math.cos(lean)], head = [neck[0] + 11 * Math.sin(lean * .45) + 1, neck[1] - 11 * Math.cos(lean * .45)];
      const foot = i => {
        const u = ((ph / 6.283 + i * .5) % 1 + 1) % 1; let p, a;
        if (u < .55) { const k = u / .55; p = [mix(12, -21, k), 0]; a = Math.max(0, k - .75) * 1.6; } else { const k = (u - .55) / .45, e = k * k * (3 - 2 * k); p = [mix(-21, 12, e), -10 * Math.sin(Math.PI * k)]; a = .5 * (1 - e); }
        p = near([i ? -7 : 6, 0], p, go); return [near(p, [hip[0] + (i ? -5 : 8), hip[1] + 29], air), a * go * (1 - air) + air * .25];
      };
      [[footA, legA, 0], [footB, legB, 1]].forEach(([f, l, i]) => { const [p, a] = foot(i), an = [p[0] - 2 * Math.cos(a) + 15 * Math.sin(a), p[1] - 15 * Math.cos(a)]; f(p, a); l(hip, bend(hip, an, 14.5, 1), an); });
      body(hip, neck);
      const sh = near(neck, hip, .16), hang = w => { const a = .12 + w * Math.sin(ph) * 1.1 * go + .25 * low; return [sh[0] + 18 * Math.sin(a), sh[1] + 18 * Math.cos(a)]; };
      let A = near(hang(-1), [sh[0] + 16, sh[1] + 5], air), B = near(hang(1), [sh[0] - 16, sh[1] - 8], air);
      B = near(B, [sh[0] + 21 + 2 * Math.sin(s.t * 13), sh[1] - 13 + 5 * Math.sin(s.t * 13)], s.wave); // waves with the arm behind the head, so the face stays clear
      armA(sh, bend(sh, A, 10, -1), A); armB(sh, bend(sh, B, 10 + 3 * s.wave, -1), B);
      const ht = `translate(${head[0].toFixed(1)} ${head[1].toFixed(1)}) rotate(${(low * 9).toFixed(1)})`; hh.setAttribute('transform', ht); hd.setAttribute('transform', ht);
      eyes.setAttribute('transform', `translate(${(s.lx * 1.5).toFixed(2)} ${(s.ly * 1.6).toFixed(2)}) scale(1 ${(1 - .9 * s.blink).toFixed(2)})`);
    };
    s.pose(); return s;
  }
  window.Skater = still ? null : Skater;

  // ---------- panel ----------
  const dock = document.createElement('div'); dock.id = 'dock'; dock.setAttribute('role', 'group'); dock.setAttribute('aria-label', 'Page controls');
  const btn = (tip, label, svg) => `<button type="button" data-tip="${tip}" aria-label="${label}">${svg}</button>`;
  dock.innerHTML = (still ? '' : `<div class="seg" role="group" aria-label="Cursor"><i></i>${btn('Cursor', 'Normal cursor', '<svg viewBox="0 0 24 24"><path d="M5 3l14 8.200-6 1.700-3.100 5.900z" fill="currentColor" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/></svg>'.replace(/00/g, ''))}${btn('Skater', mouse ? 'Skater follows the cursor' : 'Skater follows your scrolling', '<svg class="mini" viewBox="-30 -86 60 90"></svg>')}</div><span aria-hidden="true"></span>`)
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
  if (still) return;

  // ---------- skater out on the page ----------
  const tools = segs[0], [arrow, pick] = tools.querySelectorAll('button'), mini = Skater(pick.querySelector('svg'));
  const rink = mk('svg', { id: 'rink', 'aria-hidden': 'true' }, document.body), tr1 = mk('path', {}, rink), tr2 = mk('path', {}, rink), him = Skater(rink), say = document.createElement('div');
  say.id = 'say'; say.setAttribute('aria-hidden', 'true'); document.body.append(say); him.g.style.display = 'none';
  let mode = 'dock', x = 0, y = 0, vx = 0, vy = 0, z = 0, vz = 0, spin = 0, f = 1, fs = 1, sc = .46, rot = 0, tx = 0, ty = 0, cx = 0, cy = 0, moving = false, last = 0, on = false, talk = 0, hail = 0, nap = 0, idle = 0, path = [], run = 0, pin = 0;
  const FULL = mouse ? .86 : .74, spot = () => { const r = pick.getBoundingClientRect(); return [r.left + r.width / 2, r.bottom - 5]; };
  const wake = () => { if (!on && mode !== 'dock') { on = true; last = 0; requestAnimationFrame(step); } };
  const hop = (v = 430, turn = 1) => { if (z > 0) return; vz = v; z = .1; spin = turn ? .001 : 0; wake(); };
  const speak = (t, ms = 2600) => { say.textContent = t; talk = performance.now() + ms; say.classList.add('on'); wake(); };
  const aim = () => { // stop beside the cursor, never on top of what is being pointed at
    if (mode === 'home') { [tx, ty] = spot(); return; }
    if (mode === 'hello') return;
    if (mouse) { tx = cx + (x < cx ? -50 : 50); if (tx < 30 || tx > innerWidth - 30) tx = cx + (x < cx ? 50 : -50); ty = clamp(cy + 34, 84, innerHeight - 8); }
    else if (performance.now() > pin) { const w = innerWidth - 90, k = (run % (2 * w) + 2 * w) % (2 * w); tx = 45 + (k < w ? k : 2 * w - k); ty = innerHeight - 88; }
  };
  function step(now) {
    const dt = last ? clamp((now - last) / 1000, .001, .034) : .016; last = now; aim();
    const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy); if (!moving && d > (mode === 'out' && mouse ? 46 : 6)) moving = true; if (moving && d < 5) moving = false;
    const want = moving ? Math.min(d * 5, 1700) : 0, e = 1 - Math.exp(-dt * 7); vx += ((d ? dx / d : 0) * want - vx) * e; vy += ((d ? dy / d : 0) * want - vy) * e; x += vx * dt; y += vy * dt;
    const v = Math.hypot(vx, vy);
    if (z > 0) { z += vz * dt; vz -= 1500 * dt; if (spin) spin = Math.min(1, spin + dt / .56); if (z <= 0) { z = 0; spin = 0; him.low = .9; } }
    if (Math.abs(vx) > 40) f = Math.sign(vx); else if (mode === 'out' && mouse && !moving) f = Math.sign(cx - x) || 1; fs += (f - fs) * (1 - Math.exp(-dt * 16));
    sc += ((mode === 'home' && d < 110 ? .46 : FULL) - sc) * (1 - Math.exp(-dt * 7));
    rot += ((moving ? clamp(Math.atan2(vy, Math.abs(vx) + 140) * .6, -.65, .65) : 0) - rot) * (1 - Math.exp(-dt * 9));
    him.t += dt; him.ph += dt * (5 + v * .0105) * (him.go > .02 ? 1 : 0); him.go += (clamp((v - 14) / 200) - him.go) * (1 - Math.exp(-dt * 9)); him.low += (.1 + .9 * clamp(v / 560) - him.low) * (1 - Math.exp(-dt * 8));
    him.air += ((z > 6 ? 1 : 0) - him.air) * (1 - Math.exp(-dt * 16)); him.wave += ((now < hail ? 1 : 0) - him.wave) * (1 - Math.exp(-dt * 12)); him.blink = now < nap ? Math.sin(clamp((nap - now) / 170) * Math.PI) : 0;
    him.lx += (clamp((cx - x) * f / 260, -1, 1) - him.lx) * e; him.ly += (clamp((cy - y + 60) / 260, -1, 1) - him.ly) * e; him.pose();
    const turn = spin ? Math.cos(spin * 6.283) : 1, w = fs * turn; him.g.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - z).toFixed(1)}) rotate(${(rot * Math.sign(fs || 1) * 57.3).toFixed(1)}) scale(${(Math.abs(w) < .08 ? .08 * (Math.sign(w) || 1) : w) * sc} ${sc})`);
    // two lane lines trail behind the skates and fade
    if (z === 0 && v > 60) path.push([x, y - 1, now]); while (path.length && now - path[0][2] > 520) path.shift();
    const line = (a, o) => a.length > 1 ? 'M' + a.map(p => p[0].toFixed(1) + ' ' + (p[1] + o).toFixed(1)).join('L') : ''; const half = path.filter(p => now - p[2] < 260); tr1.setAttribute('d', line(path, 0) + line(path, -5)); tr2.setAttribute('d', line(half, 0) + line(half, -5));
    if (talk) { const wd = say.offsetWidth; say.style.transform = `translate(${clamp(x - wd / 2, 10, innerWidth - wd - 10).toFixed(1)}px,${(y - z - 96 * sc - 40).toFixed(1)}px)`; if (now > talk) { talk = 0; say.classList.remove('on'); } }
    if (mode === 'home' && d < 9 && z === 0) { mode = 'dock'; on = false; path = []; tr1.setAttribute('d', ''); tr2.setAttribute('d', ''); talk = 0; say.classList.remove('on'); him.g.style.display = 'none'; dock.classList.remove('empty'); return; }
    const busy = moving || v > 3 || z > 0 || talk || path.length || now < nap || now < hail || him.wave > .01 || him.go > .01 || him.air > .01 || Math.abs(rot) > .004 || Math.abs(fs - f) > .004 || Math.abs(sc - FULL) > .004 || him.low > .115;
    if (busy) requestAnimationFrame(step); else on = false; // standing still costs nothing
  }
  const leave = to => { if (mode === 'dock') { [x, y] = spot(); vx = vy = rot = him.go = 0; sc = .46; f = fs = 1; him.g.style.display = ''; dock.classList.add('empty'); } mode = to; rink.classList.toggle('hi', to === 'hello'); };
  const out = () => { set(tools, 1); keep.set('buddy', '1'); leave('out'); if (!cx) { cx = x; cy = y - 130; } hop(470); };
  const home = () => { set(tools, 0); keep.set('buddy', '0'); if (mode !== 'dock') { mode = 'home'; moving = true; wake(); } };
  set(tools, 0); arrow.addEventListener('click', home); pick.addEventListener('click', () => { if (tools.dataset.on === '1' && mode === 'out') hop(); else { out(); speak(mouse ? 'I follow your mouse. Click for a jump!' : 'Scroll and I skate. Tap for a jump!', 3200); } });

  if (mouse) addEventListener('pointermove', e => { cx = e.clientX; cy = e.clientY; idle = 0; if (mode === 'out') wake(); }, { passive: true });
  else { let was = scrollY; addEventListener('scroll', () => { run += (scrollY - was) * .55; was = scrollY; idle = 0; if (mode === 'out') wake(); }, { passive: true }); }
  addEventListener('pointerdown', e => { if (mode !== 'out' || dock.contains(e.target)) return; if (!mouse) { cx = tx = clamp(e.clientX, 40, innerWidth - 40); cy = ty = clamp(e.clientY + 30, 100, innerHeight - 88); pin = performance.now() + 1500; } hop(); }, { passive: true });
  addEventListener('resize', () => { if (mode !== 'dock') wake(); });
  // small signs of life while standing: a blink, now and then a wave
  setInterval(() => { if (document.hidden) return; if (mode === 'out' && !on) { nap = performance.now() + 170; if (++idle % 4 === 3) hail = performance.now() + 1100; wake(); } else if (mode === 'dock') { const t0 = performance.now(); (function b(t) { const k = clamp((t - t0) / 170); mini.blink = Math.sin(k * Math.PI); mini.pose(); if (k < 1) requestAnimationFrame(b); })(t0); } }, 2600);
  let greet = 0; pick.addEventListener('pointerenter', () => { if (mode !== 'dock' || greet) return; const t0 = performance.now(); greet = 1; (function g(t) { const k = clamp((t - t0) / 900); mini.t = k * .9; mini.wave = Math.min(1, 6 * Math.min(k, 1 - k)); mini.pose(); if (k < 1) requestAnimationFrame(g); else greet = 0; })(t0); });

  // a word about whatever part of the page is in the middle of the window, once each
  const LINES = { athleteiq: 'Real academies use this one.', experience: 'From Persistent to NVIDIA to Gruve.', research: 'Try the three buttons here.', projects: 'Click a panel to look inside.', about: "That's the Shiv Chhatrapati Award.", recognition: 'Nine national titles!', contact: 'Last bend. Say hello!' };
  let place = ''; const talkOf = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) { if (place === e.target.id) place = ''; return; } const id = place = e.target.id; setTimeout(() => { if (place === id && mode === 'out' && LINES[id] && !talk) { speak(LINES[id]); LINES[id] = ''; } }, 500); }), { rootMargin: '-48% 0px -48% 0px' });
  Object.keys(LINES).forEach(id => { const s = document.getElementById(id); if (s) talkOf.observe(s); });

  // say hello once per visit, when the opening is over
  (function ready() {
    if (root.classList.contains('boot') || document.hidden) return setTimeout(ready, 250);
    if (keep.get('buddy') === '1') { setTimeout(out, 500); return; }
    if (keep.get('hello')) return;
    setTimeout(() => {
      if (mode !== 'dock') return; keep.set('hello', '1');
      if (innerWidth < 700) { // small screens: he waves from inside the panel
        const r = dock.getBoundingClientRect(); say.textContent = 'Hi! Tap me and I skate with you'; say.style.transform = `translate(${(innerWidth - say.offsetWidth) / 2}px,${r.top - 44}px)`; say.classList.add('on');
        const t0 = performance.now(); greet = 1; (function g(t) { const k = clamp((t - t0) / 3200); if (mode !== 'dock') return; mini.t = k * 3.2; mini.wave = Math.min(1, 12 * Math.min(k, 1 - k)); mini.pose(); if (k < 1) requestAnimationFrame(g); else { greet = 0; say.classList.remove('on'); } })(t0); return;
      }
      leave('hello'); const [a, b] = spot(); tx = a; ty = b - 56; hop(520); hail = performance.now() + 3000; speak(mouse ? 'Hi! Click me and I skate with you' : 'Hi! Tap me and I skate with you', 3600);
      setTimeout(() => { if (mode === 'hello') { mode = 'home'; rink.classList.remove('hi'); moving = true; wake(); } }, 4000);
    }, 1400);
  })();
  him.g.addEventListener('click', () => { if (mode === 'hello') out(); });
})();
