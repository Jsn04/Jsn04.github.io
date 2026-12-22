// The track in the opening screen and again at the finish, with small one-time movements in the sections between.
(() => {
  const $ = q => document.querySelector(q), root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t);

  // ---------- track ----------
  const canvas = $('#track'), hero = $('.hero'), scene = window.Track && Track(canvas), frame = $('.frame'), cue = $('.cue'), last = $('#contact');
  if (!scene) { canvas.remove(); if (innerWidth > 900) hero.style.height = '100vh'; root.classList.add('flat'); root.classList.remove('boot'); }
  else {
    // scroll progress: metres along the lap, metres out, height, how far ahead we look, at what height
    const KEYS = [[0, 12, 4.5, 3.4, 14, .9], [.3, 19, 4.4, 2.9, 14, .85], [.62, 32, 3.8, 2.2, 15, .8], [1, 52, 3.2, 1.7, 14, .9]];
    const at = p => {
      let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
      const a = KEYS[i], b = KEYS[i + 1], z = KEYS[i - 1] || a, y = KEYS[i + 2] || b, d = b[0] - a[0], t = clamp((p - a[0]) / d), t2 = t * t, t3 = t2 * t;
      return [1, 2, 3, 4, 5].map(k => {
        const m0 = i ? (b[k] - z[k]) / (b[0] - z[0]) * d : 0, m1 = KEYS[i + 2] ? (y[k] - a[k]) / (y[0] - a[0]) * d : 0;
        return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1;
      });
    };
    const dark = () => root.dataset.theme === 'dark' ? 1 : 0;
    const boot = root.classList.contains('boot'), marks = [...document.querySelectorAll('.marks svg')], wheel = $('.wheel');
    window.lap = true; try { sessionStorage.setItem('lap', '1'); } catch {}
    const mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), io = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
    const END = boot ? 2.75 : 1.3;
    let sill = 0, ending = false, T = still ? 9 : boot ? -.15 : 0, rate = 1, shown = -1, flown = !boot, landed = !boot, queued = false, then = 0, vh = 1, pass = -1, trail = 1, px = 0, py = 0, mx = 0, my = 0;
    const land = () => { if (landed) return; landed = true; root.classList.remove('boot'); $('h1').classList.add('in'); };
    // the last symbol is the wheel; it rolls from the middle of the oval up to the name
    const fly = () => {
      if (flown) return; flown = true; marks.forEach(m => m.classList.replace('on', 'off')); wheel.classList.add('go');
      const r = wheel.getBoundingClientRect(), v = canvas.getBoundingClientRect(), x = v.left + v.width / 2 - r.left - r.width / 2, y = v.top + v.height / 2 - r.top - r.height / 2, big = 84 / r.width;
      wheel.animate([{ transform: `translate(${x}px,${y}px) scale(${big * .3}) rotate(-120deg)`, opacity: 0, easing: 'cubic-bezier(.3,1.4,.5,1)' }, { transform: `translate(${x}px,${y}px) scale(${big}) rotate(0deg)`, opacity: 1, offset: .24, easing: 'cubic-bezier(.6,0,.2,1)' }, { transform: 'none', opacity: 1 }].map((k, i) => i === 2 ? { ...k, transform: 'translate(0,0) scale(1) rotate(-720deg)' } : k), { duration: 1250 });
    };
    scene.night = dark();
    const full = scene.scale, pace = Pace(3, () => { if (scene.scale <= .75) return false; scene.scale -= .25; scene.resize(); return true; }, () => { scene.scale = full; scene.resize(); });
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    function draw(ms) {
      queued = false;
      const gap = then ? ms - then : 0, dt = clamp(gap / 1000, .001, .05); then = ms;
      if (document.hidden) return;
      const down = scrollY > hero.offsetHeight, left = last.getBoundingClientRect();
      if (down && boot) { T = 9; flown = true; land(); }
      if (down && left.top > vh * 1.3) return; // off screen: no work at all
      if (down !== ending) { ending = down; (down ? end : view).prepend(canvas); size(); } // the same track serves both ends of the page
      if (scrollY > 8) rate = 5; // scrolling skips ahead
      if (T < END) T += clamp(gap / 1000, .001, .1) * rate;
      if (boot && !landed) {
        const n = clamp(Math.floor(T / .26), 0, marks.length - 1); if (!flown && n !== shown) { if (shown >= 0) marks[shown].classList.replace('on', 'off'); marks[n].classList.add('on'); shown = n; }
        if (T > 1.02) fly(); if (T > 2.2) land();
      }
      mx += (px - mx) * (1 - Math.exp(-dt * 5)); my += (py - my) * (1 - Math.exp(-dt * 5)); if (Math.abs(px - mx) + Math.abs(py - my) < .003) { mx = px; my = py; }
      if (pass >= 0) { pass += dt / 1.7; if (pass >= 1) { pass = -1; trail = 0; if (scene.wipe > 0) { scene.word = scene.next; scene.wipe = 0; } } } else trail = Math.min(1, trail + dt * 2);
      const settling = T < END || pass >= 0 || trail < 1 || mx !== px || my !== py || Math.abs(dark() - scene.night) > .004;
      if (settling || runs) pace(gap);
      scene.night += (dark() - scene.night) * (still ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(dark() - scene.night) <= .004) scene.night = dark();
      if (ending) { if (finish(left, dt) || settling) ask(); return; }
      const p = still ? 0 : clamp(scrollY / (vh * (innerWidth > 900 ? 1.35 : 3.6))), [s, o, h0, ahead, lh0] = at(p);
      // the horizon sits just under the words; lens and height follow the room left below it
      const cw = canvas.clientWidth, ch = canvas.clientHeight, asp = cw / ch, open = still || innerWidth <= 900 ? 0 : ease(clamp(p * 2.2)), deep = ch - sill;
      const lens = clamp(cw * .42, 440, 820), h = mix(h0, clamp(9 * deep / (clamp(1.4 - .25 * cw / deep, .8, 1.2) * cw), 2.6, 7), 1 - open), lh = mix(lh0, h, 1 - open);
      cue.style.opacity = scrollY > 0 ? 1 - clamp(scrollY / 140) : '';
      // from straight above the oval, down to the start line
      const wide = asp > 1, over = clamp(2 * Math.atan(.42 / asp), .92, 1.5), ty = Math.tan(over / 2), H = wide ? Math.max(62 / (.62 * ty * asp), 27 / (.5 * ty)) : Math.max(27 / (.74 * ty * asp), 62 / (.7 * ty));
      const k = still ? 1 : boot ? io(clamp((T - 1.05) / 1.7)) : mix(.6, 1, 1 - (1 - clamp(T / END)) ** 3), near = 1 - p;
      const kk = 1 - (1 - k) ** 2; // sideways first, so the track stays in view on the way down
      const slim = 6.5 * clamp(2 - cw / deep) * near; // stand further back on a narrow screen
      const eye = scene.at(s - slim, o + mx * .7 * near, h - my * .35 * near), aim = scene.at(s + ahead, mix(4.5, o * .75 + 1.1, clamp(p * 2)) + mx * 1.5 * near, lh + scene.bank(s + ahead) * .3 - my * .5 * near);
      const fov = 2 * Math.atan(mix(ty, ch / 2 / mix(lens, Math.max(lens, cw * .5), open), ease(k)));
      let lead = s + 13 * clamp(p * 3) + 1.5, tr = trail;
      if (pass >= 0) { lead = mix(8, 130, pass * pass * (1.6 - .6 * pass)); if (scene.next !== scene.word) scene.wipe = clamp((lead - scene.mark.s) / scene.mark.len, 0, 1.05); }
      if (boot && T < END) { lead = -99; tr = 0; if (T >= END - dt * 2) trail = 0; }
      scene.draw({
        eye: k < 1 ? [mix(0, eye[0], kk), H * (eye[1] / H) ** k, mix(.01, eye[2], kk)] : eye, aim: k < 1 ? mix3([0, 0, 0], aim, kk) : aim, up: k < 1 ? mix3(wide ? [-1, 0, 0] : [0, 0, -1], [0, 1, 0], k) : [0, 1, 0],
        fov, lead, trail: tr, fog: k * k, draw: boot ? io(clamp(T / 1.2)) * .999 + (T > 1.2 ? .001 : 0) : 1, rise: boot ? ease(clamp((T - .95) / .6)) : 1, sx: 0, sy: (1 - sill / ch * 2) * (1 - open) * ease(k)
      });
      canvas.classList.add('on');
      if (settling) ask();
    }
    // the ending: round the last bend while the section arrives, then up to the finish line
    const view = $('.view'), end = $('.end'), hello = $('.hello'); last.classList.add('rink');
    let runs = false, q = 0, him = null, foot = 9, glow = -20, ph = 0, look = '', dir = 1; const HOME = 20.8;
    function finish(r, dt) {
      const cw = canvas.clientWidth, ch = canvas.clientHeight, deep = ch - sill, from = vh * .5; q = still ? 1 : clamp((from - r.top) / (from + r.height - vh));
      const e = 1 - (1 - q) ** 2, slim = clamp(1.7 - cw / deep) * 5, lens = clamp(cw * .42, 400, 820), s = mix(-34, -2.8, e) - slim, h = mix(8, clamp((deep - 78) * (13.4 + slim) / lens - 1.3, 1.2, 6.4), e); // low enough for the lettering to clear the panel
      const eye = scene.at(s, mix(13, 7, e) + mx * .5, h - my * .25), aim = scene.at(s + mix(40, 22, e), 4.5 + mx, 0); aim[1] = eye[1]; // level, so the horizon stays put
      if (runs) { foot += dt * clamp((HOME - foot) * 1.6 + 1.2, 0, 11); ph += dt * 9; if (foot >= HOME) { foot = HOME; runs = false; } }
      // a streak of light runs ahead round the bend: to the line, or to where the skater steps on
      const to = him && him.on ? foot : mix(-20, him && cw > 900 ? foot : 19, clamp(q * 1.15)); glow += (to - glow) * (still || runs ? 1 : 1 - Math.exp(-dt * 9)); if (Math.abs(to - glow) < .03) glow = to;
      scene.draw({ eye, aim, up: [0, 1, 0], fov: 2 * Math.atan(ch / 2 / lens), lead: glow, trail: 1, fog: 1, draw: 1, rise: 1, sx: cw > 900 ? .3 : 0, sy: 1 - sill / ch * 2, end: true });
      canvas.classList.add('on');
      if (him && !him.on) { foot = 4; while (foot < 16 && scene.spot(foot, scene.path(foot))[1] > ch - 74) foot += .3; } // the first bit of track above the panel
      if (him) stand();
      return runs || glow !== to;
    }
    // the pixel skater leaves the panel, takes the straight and cheers past the line
    const spot = () => scene.spot(foot, scene.path(foot));
    function stand() {
      const [x, y] = spot(), [x2] = scene.spot(foot + 1, scene.path(foot + 1)); if (runs && Math.abs(x2 - x) > 1) dir = x2 < x ? -1 : 1;
      const f = runs ? Math.floor(ph) % 4 : Math.floor(performance.now() / 200) % 8, now = [runs, f, dir, dark()].join();
      if (now !== look) { look = now; const g = him.c.getContext('2d'); g.clearRect(0, 0, 36, 36); Pixel.guy(g, 18, 33, dir, { k: runs ? 'skate' : 'cheer', f }, Pixel.PAL[dark() ? 'night' : 'day']); }
      him.c.style.transform = `translate(${(x - 36).toFixed(1)}px,${(y - 66).toFixed(1)}px)`;
    }
    if (!still) {
      him = { c: document.createElement('canvas'), on: false }; him.c.className = 'lapper'; him.c.width = him.c.height = 36; him.c.setAttribute('aria-hidden', 'true'); him.c.style.visibility = 'hidden'; end.append(him.c);
      window.Lap = { near: () => ending && q > .9, pos: () => { const p = spot(), r = end.getBoundingClientRect(); return [p[0] + r.left, p[1] + r.top]; }, show: v => { him.on = v; him.c.style.visibility = v ? 'visible' : 'hidden'; runs = v; look = ''; ask(); } };
      setInterval(() => { if (him.on && !runs && !document.hidden) stand(); }, 200);
    }
    const size = () => { vh = innerHeight; sill = ending ? Math.max(hello.offsetTop + hello.offsetHeight + (innerWidth > 900 ? 74 : 98), canvas.clientHeight * .5) : Math.max(frame.offsetTop + 86, canvas.clientHeight * .46); scene.resize(); ask(); };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', size); addEventListener('themechange', e => { if (e.detail === 'now') scene.night = dark(); ask(); }); document.addEventListener('visibilitychange', ask);
    canvas.addEventListener('webglcontextlost', () => canvas.classList.remove('on'));
    size();
    // every few seconds a streak of light races by and repaints the words on the track
    if (!still) setInterval(() => { if (T >= END && pass < 0 && scene.ready && !document.hidden && scrollY < vh * .3) { scene.next = (scene.word + 1) % scene.words; pass = 0; ask(); } }, 5200);
    if (!still && matchMedia('(hover: hover)').matches) { [hero, last].forEach(el => { el.addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / vh * 2 - 1; ask(); }, { passive: true }); el.addEventListener('pointerleave', () => { px = py = 0; ask(); }); }); }
    if (boot) { setTimeout(() => { if (!document.hidden) land(); }, 6000); ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(t => addEventListener(t, () => { rate = 5; }, { once: true, passive: true })); }
    const paint = () => { scene.letters(); size(); };
    Promise.race([document.fonts.load('700 100px "Instrument Sans"', 'Jinesh'), new Promise(r => setTimeout(r, 2000))]).then(paint, paint);
  }

  // ---------- headings roll up word by word ----------
  document.querySelectorAll('.up').forEach(h => {
    const words = [...h.childNodes].flatMap(c => c.nodeType === 3 ? c.textContent.trim().split(/\s+/) : [c]);
    h.textContent = ''; words.forEach((t, n) => { if (t.nodeType) return h.append(t); const o = document.createElement('span'), i = document.createElement('span'); o.className = 'w'; i.style.setProperty('--n', n); i.textContent = t; o.append(i); h.append(o, ' '); });
  });

  root.classList.remove('pre');

  // ---------- things rise into place once ----------
  const seen = (els, opt, fn) => { const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), opt); els.forEach(e => io.observe(e)); };
  const rv = [...document.querySelectorAll('.rv, .up, svg.bend')].filter(e => !(e.tagName === 'H1' && root.classList.contains('boot')));
  rv.forEach(e => { const kin = [...e.parentElement.children].filter(x => x.classList.contains('rv')); if (!e.closest('.lap, .news ol')) e.style.setProperty('--i', kin.indexOf(e) % 4); });
  seen(rv, { rootMargin: '0px 0px -4% 0px' }, e => e.classList.add('in'));

  // numbers count up to whatever the element says
  const roll = (el, from, to, show, ms) => {
    cancelAnimationFrame(el.frame); if (still) { el.textContent = show(to); return; }
    const t0 = performance.now();
    (function step(t) { const k = clamp((t - t0) / ms); el.textContent = show(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) el.frame = requestAnimationFrame(step); })(t0);
  };
  const whole = n => Math.round(n).toLocaleString('en-IN');
  seen([$('.lanes')], { threshold: .5 }, el => el.querySelectorAll('dd').forEach(d => { d.up = true; roll(d, 0, parseInt(d.textContent.replace(/\D/g, '')), whole, 1300); }));

  // the bio darkens word by word as it passes the middle of the window
  const ink = [...document.querySelectorAll('.ink')].flatMap(p => { const t = p.textContent.trim().split(/\s+/); p.textContent = ''; return t.map(x => { const s = document.createElement('span'); s.textContent = x; p.append(s, ' '); return s; }); }), bio = $('.bio');
  if (!still) { let lit = -1; const read = () => { const r = bio.getBoundingClientRect(); if (r.top > innerHeight * 1.2 || r.bottom < -200) return; const n = Math.round(clamp((innerHeight * .86 - r.top) / (r.height + innerHeight * .12)) * ink.length); if (n !== lit) { lit = n; ink.forEach((s, i) => s.classList.toggle('dim', i >= n)); } }; ink.forEach(s => s.classList.add('dim')); addEventListener('scroll', read, { passive: true }); read(); }

  const dark2 = () => root.dataset.theme === 'dark';
  // pixel icons in the opening words
  document.querySelectorAll('.pill').forEach(p => { const c = document.createElement('canvas'); c.width = c.height = 9; c.className = 'ico'; c.setAttribute('aria-hidden', 'true'); const put = () => { const g = c.getContext('2d'); g.clearRect(0, 0, 9, 9); Pixel.art(g, p.dataset.icon, 0, 0, Pixel.PAL[dark2() ? 'night' : 'day']); }; put(); addEventListener('themechange', put); p.prepend(c); });

  // research cards tip towards the mouse
  if (!still && matchMedia('(hover: hover)').matches) document.querySelectorAll('.papers article').forEach(c => {
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.setProperty('--mx', (x + .5) * 100 + '%'); c.style.setProperty('--my', (y + .5) * 100 + '%'); c.style.rotate = `${(-y).toFixed(3)} ${x.toFixed(3)} 0 ${(Math.hypot(x, y) * 9).toFixed(2)}deg`; });
    c.addEventListener('pointerleave', () => { c.style.rotate = ''; });
  });

  // a round "Open" label follows the mouse over project pictures
  if (!still && matchMedia('(hover: hover)').matches) {
    const cur = document.createElement('div'); cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true'); cur.innerHTML = '<span>Open</span>'; document.body.append(cur);
    let x = 0, y = 0, tx = 0, ty = 0, k = 0, to = 0, busy = false; const put = () => { cur.style.transform = `translate(${x}px,${y}px) scale(${k})`; }; put();
    const go = () => { x += (tx - x) * .2; y += (ty - y) * .2; k += (to - k) * .2; if (Math.abs(to - k) < .004) k = to; put(); if (k > 0 || to > 0) requestAnimationFrame(go); else busy = false; };
    document.querySelectorAll('.shot').forEach(s => { s.addEventListener('pointerenter', e => { tx = e.clientX; ty = e.clientY; if (!busy) { x = tx; y = ty; busy = true; requestAnimationFrame(go); } to = 1; }); s.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; }); s.addEventListener('pointerleave', () => { to = 0; }); });
  }

  // the job level with the tip of the lane is highlighted
  const near = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle('now', e.isIntersecting)), { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('.lap li').forEach(li => near.observe(li));

  // product clip: fetched when close, plays only while visible
  const clip = $('#clip');
  seen([clip], { rootMargin: '500px 0px' }, () => { clip.src = clip.dataset.src; if (still) clip.controls = true; });
  if (!still) new IntersectionObserver(l => { if (l[l.length - 1].isIntersecting) { const p = clip.play(); if (p) p.catch(() => {}); } else clip.pause(); }, { threshold: .2 }).observe(clip);

  // ---------- 100 dots, one per image ----------
  const test = $('#test'), dots = test.querySelector('.dots'), num = test.querySelector('.score b'), say = test.querySelector('.score p'), picks = [...test.querySelectorAll('button')];
  for (let i = 0; i < 100; i++) { const d = document.createElement('i'); d.style.setProperty('--d', (i * 37) % 100 * .6); dots.append(d); }
  let score = 0;
  const pick = b => {
    const v = +b.dataset.v; picks.forEach(x => x.setAttribute('aria-pressed', x === b));
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i < Math.round(v)));
    roll(num, score, v, n => n.toFixed(2) + '%', 800); score = v; say.textContent = b.dataset.t;
  };
  let touched = false;
  picks.forEach(b => b.addEventListener('click', () => { touched = true; test.querySelector('.score').setAttribute('aria-live', 'polite'); pick(b); }));
  if (still) pick(picks[1]);
  else seen([test], { threshold: .45 }, () => { if (touched) return; pick(picks[0]); setTimeout(() => { if (!touched) pick(picks[1]); }, 2200); });

  // ---------- live AthleteIQ counts ----------
  const SUPA = 'https://zoahnwhvzyptdortdspo.supabase.co';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpvYWhud2h2enlwdGRvcnRkc3BvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1MDk3NDksImV4cCI6MjA5MDA4NTc0OX0.h0BLCUXlGU1qBKxfVL9hCmrIVDiuZtylw0yXm57Ik4s';
  const headers = { apikey: KEY, Authorization: 'Bearer ' + KEY, Prefer: 'count=exact', Range: '0-0' };
  const count = (t, id) => fetch(`${SUPA}/rest/v1/${t}?select=id&limit=1`, { headers }).then(r => { const n = parseInt((r.headers.get('Content-Range') || '').split('/')[1]); if (!(n > 0)) throw 0; const d = document.getElementById(id); if (d.up) roll(d, n, n, whole, 1); else d.textContent = whole(n); });
  Promise.all([count('academies', 'm-academies'), count('athletes', 'm-athletes'), count('checkins', 'm-checkins'), count('training_logs', 'm-logs')]).then(() => { $('#m-note').textContent = 'Live from the production database.'; }, () => {});
})();
