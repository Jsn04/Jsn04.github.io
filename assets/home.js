// The track in the opening screen, then small one-time movements in the sections below it.
(() => {
  const $ = q => document.querySelector(q), root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t);

  // ---------- track ----------
  const canvas = $('#track'), hero = $('.hero'), text = $('.intro > div'), scene = window.Track && Track(canvas);
  if (!scene) { canvas.remove(); hero.style.height = '100vh'; }
  else {
    // scroll progress: metres along the lap, metres out, height, how far ahead we look, at what height
    const KEYS = [[0, -6.5, 4.5, 11, 13, 0], [.3, -2, 4.3, 7, 14, .1], [.62, 14, 3.6, 2.4, 15, .7], [1, 40, 3.2, 1.7, 14, .9]];
    const at = p => {
      let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
      const a = KEYS[i], b = KEYS[i + 1], z = KEYS[i - 1] || a, y = KEYS[i + 2] || b, d = b[0] - a[0], t = clamp((p - a[0]) / d), t2 = t * t, t3 = t2 * t;
      return [1, 2, 3, 4, 5].map(k => {
        const m0 = i ? (b[k] - z[k]) / (b[0] - z[0]) * d : 0, m1 = KEYS[i + 2] ? (y[k] - a[k]) / (y[0] - a[0]) * d : 0;
        return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1;
      });
    };
    const dark = () => root.dataset.theme === 'dark' ? 1 : 0;
    let intro = still ? 1 : 0, queued = false, last = 0, slow = 0, vh = 1;
    scene.night = dark();
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    function draw(ms) {
      queued = false;
      const gap = ms - last, dt = clamp(gap / 1000, .001, .05); last = ms;
      if (scrollY > hero.offsetHeight || document.hidden) return; // off screen: no work at all
      const settling = intro < 1 || Math.abs(dark() - scene.night) > .004;
      // three slow frames in a row while moving: draw fewer pixels from then on
      if (settling && gap < 250) { slow = gap > 28 ? slow + 1 : 0; if (slow > 2 && scene.scale > .5) { scene.scale -= .25; slow = 0; scene.resize(); } }
      if (scene.ready) intro = clamp(intro + dt / 1.8);
      scene.night += (dark() - scene.night) * (still ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(dark() - scene.night) <= .004) scene.night = dark();
      const p = still ? 0 : clamp(scrollY / (vh * (innerWidth > 900 ? 1.35 : 3.6))), [s, o, h, ahead, lh] = at(p), low = clamp((11 - h) / 9);
      const asp = canvas.clientWidth / canvas.clientHeight, side = innerWidth > 900 ? 1 - ease(clamp(p / .6)) : 0;
      scene.draw({
        s, o, h: h + (1 - ease(intro)) * 5, ls: s + ahead, lo: o * .75 + 1.1, lh: lh + scene.bank(s + ahead) * .3, roll: 0,
        fov: clamp(2 * Math.atan(.42 / asp), .92, 1.5), lead: s + 13 * low + 1.5, hide: 1 - ease(clamp((p - .3) / .3)),
        sx: side * .42, sy: innerWidth > 900 ? 0 : .34 * (1 - .5 * ease(p))
      });
      if (scene.ready) canvas.classList.add('on'); // fade in only once a finished frame exists
      text.style.opacity = innerWidth > 900 && !still ? 1 - clamp((p - .18) / .2) : 1;
      if (settling) ask();
    }
    const size = () => { vh = innerHeight; scene.resize(); ask(); };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', size); addEventListener('themechange', ask); document.addEventListener('visibilitychange', ask);
    canvas.addEventListener('webglcontextlost', () => canvas.classList.remove('on'));
    size();
    const paint = () => { scene.letters(); ask(); };
    Promise.race([document.fonts.load('700 100px "Instrument Sans"', 'Jinesh'), new Promise(r => setTimeout(r, 2000))]).then(paint, paint);
  }

  // ---------- headings roll up word by word ----------
  document.querySelectorAll('.up').forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.textContent = ''; words.forEach((t, n) => { const o = document.createElement('span'), i = document.createElement('span'); o.className = 'w'; i.style.setProperty('--n', n); i.textContent = t; o.append(i); h.append(o, ' '); });
  });

  // ---------- things rise into place once ----------
  const seen = (els, opt, fn) => { const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), opt); els.forEach(e => io.observe(e)); };
  const rv = [...document.querySelectorAll('.rv, .up, svg.bend')];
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

  // lights keep circling the last bend while it is on screen
  if (!still) new IntersectionObserver(l => $('svg.bend').classList.toggle('live', l[0].isIntersecting)).observe($('#contact'));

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
