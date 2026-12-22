// The play tools next to the panel: colour, stickers, writing, drawing, a dice, sound and a clean-up.
// Whatever you add sticks to the part of the page it was made on and stays until the tab is closed.
(() => {
  if (!window.Buddy) return;
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches, { deck, keep, dye } = Buddy, KEY = 'ink:' + location.pathname;
  const pickOne = a => a[Math.floor(Math.random() * a.length)], el = (tag, cls = '') => { const e = document.createElement(tag); e.className = cls; return e; };

  // ---------- the buttons ----------
  const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const btn = (id, tip, inner, more = '') => `<button type="button" data-id="${id}" data-tip="${tip}" aria-label="${tip}" ${more}>${inner}</button>`;
  const PIPS = [[8, 8], [16, 8], [8, 12], [12, 12], [16, 12], [8, 16], [16, 16]], FACE = { 1: [3], 2: [0, 6], 3: [0, 3, 6], 4: [0, 1, 5, 6], 5: [0, 1, 3, 5, 6], 6: [0, 1, 2, 4, 5, 6] };
  const COLOURS = ['Green', 'Black or white', 'Orange', 'Gold', 'Red', 'Blue'], STICKERS = { skate: ['Skate', 5], cone: ['Cone', 6], cup: ['Cup', 7], star: ['Star', 6], heart: ['Heart', 7], chip: ['Chip', 6], skater: ['Skater', 4] };
  const PENS = { pen: ['Pen', '<path d="M4 17c3-9 6-11 7.5-9.5S9 15 11 16s4-5 9-6"/>'], glow: ['Highlighter', '<path d="M4 15h16" stroke-width="7" opacity=".45"/><path d="M4 8h9"/>'], track: ['Skate track', '<path d="M3 18C5 7 19 17 21 6" stroke-width="8"/><path class="lane" d="M3 18C5 7 19 17 21 6" stroke-width="1.5" stroke-dasharray="2.5 3.5"/>'], erase: ['Eraser', '<path d="M8 19l-4.5-4.5a1.5 1.5 0 0 1 0-2L12 4a1.5 1.5 0 0 1 2 0l5.5 5.5a1.5 1.5 0 0 1 0 2L12 19zM7.5 8.5l7.5 7.5M8 19h12"/>'] };
  const kit = el('div', 'plate'); kit.id = 'kit'; kit.setAttribute('role', 'group'); kit.setAttribute('aria-label', 'Play tools');
  kit.innerHTML = btn('back', 'Close the tools', icon('<path d="M15 5l-7 7 7 7"/>')) + btn('colour', 'Colour', '<b class="hue"></b>', 'aria-expanded="false"') + btn('stick', 'Stickers', icon('<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>'), 'aria-pressed="false"') + btn('text', 'Text', icon('<path d="M5 8V5h14v3M12 5v14M9 19h6"/>'), 'aria-pressed="false"')
    + btn('pen', 'Draw', icon('<path d="M4 20l1.2-4.8L16 4.4a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.8 18.8zM14 6.5l3.5 3.5"/>'), 'aria-pressed="false"') + btn('dice', 'Roll the dice', icon(`<rect x="3.5" y="3.5" width="17" height="17" rx="4"/>${PIPS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="currentColor" stroke="none"/>`).join('')}`)) + '<span aria-hidden="true"></span>'
    + btn('sound', 'Sound', icon('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="on" d="M15.5 9.5a4 4 0 0 1 0 5M18 7a7.5 7.5 0 0 1 0 10"/><path class="off" d="M16 10l4.5 4.5M20.5 10L16 14.5"/>'), 'aria-pressed="false"') + btn('clear', 'Clear my marks', icon('<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.5 11v5M13.5 11v5"/>'), 'aria-disabled="true"')
    + `<div class="plate pop" data-of="colour" role="group" aria-label="Colour" hidden>${COLOURS.map((n, i) => btn('c' + i, n, `<b style="background:var(--c${i})"></b>`)).join('')}<label title="Any colour"><b class="any"></b><input type="color" aria-label="Any colour" value="#7a5c9e"></label></div>`
    + `<div class="plate pop" data-of="stick" role="group" aria-label="Stickers" hidden>${Object.entries(STICKERS).map(([k, [n]]) => btn('s-' + k, n, '<canvas></canvas>')).join('')}</div>`
    + `<div class="plate pop" data-of="pen" role="group" aria-label="Pens" hidden>${Object.entries(PENS).map(([k, [n, d]]) => btn('p-' + k, n, icon(d))).join('')}<span aria-hidden="true"></span>${btn('undo', 'Undo', icon('<path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11H9"/>'), 'aria-disabled="true"')}</div>`;
  deck.append(kit); const dock = deck.firstChild; dock.insertAdjacentHTML('beforeend', '<span class="slim" aria-hidden="true"></span>' + btn('more', 'Draw and play', icon('<path d="M4 20l1.2-4.8L16 4.4a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.8 18.8zM14 6.5l3.5 3.5"/>'), 'class="slim"'));
  const B = Object.fromEntries([...deck.querySelectorAll('[data-id]')].map(b => [b.dataset.id, b])), pops = [...kit.querySelectorAll('.pop')], any = kit.querySelector('input');
  const news = el('div', 'unseen'); news.setAttribute('role', 'status'); const sheet = el('div'), ink = el('div'), ghost = el('canvas', 'ghost'); sheet.id = 'sheet'; ink.id = 'ink'; ghost.hidden = true; ghost.setAttribute('aria-hidden', 'true');
  ink.innerHTML = '<svg width="1" height="1" aria-hidden="true"><g></g><g></g><g></g><g></g></svg>'; const [glows, roads, rims, lines] = ink.querySelectorAll('g'); document.body.append(sheet, ink, ghost, news);

  // ---------- sound: a few short 8-bit blips, silent until asked for ----------
  let ac = null, loud = false, hiss = null, scratch = null, pushed = 0;
  const gainAt = (v, d, t = 0) => { const g = ac.createGain(), n = ac.currentTime + t; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); g.connect(ac.destination); return g; };
  const beep = (a, b, d, v = .045, t = 0, type = 'square') => { const o = ac.createOscillator(), n = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(a, n); o.frequency.exponentialRampToValueAtTime(b, n + d); o.connect(gainAt(v, d, t)); o.start(n); o.stop(n + d); };
  const rush = (f, d, v) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(); s.buffer = hiss; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; s.connect(q).connect(gainAt(v, d)); s.start(0, Math.random()); s.stop(ac.currentTime + d); };
  const SOUNDS = { tick: () => beep(620, 520, .05), pop: () => beep(300, 760, .09), hop: () => beep(240, 620, .16), land: () => rush(420, .1, .16), push: () => { const n = performance.now(); if (n - pushed > 260) { pushed = n; rush(1500, .16, .035); } }, roll: () => [0, 1, 2, 3, 4].forEach(i => beep(180 + 40 * (i % 3), 120, .04, .05, i * .09)), hit: () => [523, 659, 784].forEach((f, i) => beep(f, f, .11, .035, i * .07)), sweep: () => { rush(900, .32, .14); beep(520, 130, .28, .03); } };
  const start = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); };
  window.Sfx = name => { if (loud && ac && ac.state === 'running') SOUNDS[name](); };
  const rub = v => { // the pen on paper, louder the faster it moves
    if (!loud || !ac) return; if (!scratch) { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; q.type = 'bandpass'; q.frequency.value = 2600; q.Q.value = .7; g.gain.value = 0; s.connect(q).connect(g).connect(ac.destination); s.start(); scratch = g; }
    scratch.gain.setTargetAtTime(Math.min(.05, v * .0022), ac.currentTime, .03);
  };
  const sound = (yes, quiet) => { loud = yes; keep.set('sound', yes ? '1' : '0'); B.sound.setAttribute('aria-pressed', yes); B.sound.dataset.tip = yes ? 'Sound is on' : 'Sound is off'; if (yes && !quiet) { start(); setTimeout(() => Sfx('hit'), 60); } };
  addEventListener('pointerdown', () => { if (loud) start(); }, { passive: true, capture: true }); // browsers only allow sound after a click

  // ---------- what is on the page ----------
  let marks = [], past = [], hue = keep.get('hue') || '0', tool = '', pen = 'pen', stamp = 'skate'; const shown = new Map();
  const css = c => c[0] === '#' ? c : `var(--c${c})`, hex = c => c[0] === '#' ? c : getComputedStyle(root).getPropertyValue('--c' + c).trim(), suit = c => c === '0' ? '' : hex(c);
  const places = [...document.querySelectorAll('main > *, section')], topOf = e => { let y = 0; for (; e; e = e.offsetParent) y += e.offsetTop; return y; }, origin = a => [root.clientWidth / 2, places[a] ? topOf(places[a]) : 0];
  const home = y => { let a = -1, best = -1; places.forEach((p, i) => { const t = topOf(p); if (t <= y && t >= best && p.offsetHeight) { best = t; a = i; } }); return a; };
  const pin = (x, y) => { const a = home(y), [ox, oy] = origin(a); return { a, x: Math.round(x - ox), y: Math.round(y - oy) }; };
  const curve = q => { let s = `M${q[0]} ${q[1]}`; if (q.length < 4) return s + 'h.01'; for (let i = 2; i < q.length - 2; i += 2) s += `Q${q[i]} ${q[i + 1]} ${(q[i] + q[i + 2]) / 2} ${(q[i + 1] + q[i + 3]) / 2}`; return s + `L${q.at(-2)} ${q.at(-1)}`; };
  const strokes = (kind, c, q) => {
    const k = innerWidth < 760 ? .75 : 1, d = curve(q), line = (g, w, col, more = '') => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.style.cssText = `stroke:${col};stroke-width:${w}px;${more}`; g.append(p); return p; };
    return kind === 'glow' ? [line(glows, 24, c, 'opacity:.36')] : kind === 'track' ? [line(roads, 40 * k, c), line(roads, 40 * k - 8, 'var(--lane)'), line(roads, 40 * k - 11, c), line(roads, 2, 'var(--lane)', 'stroke-dasharray:11 13')] : [line(rims, 9, 'var(--bg)'), line(lines, 4.5, c)];
  };
  function print(cv, name, c) { // a sticker: blocks with a paper-coloured edge
    const P = dye(suit(c)), a = Pixel.ART[name], g = cv.getContext('2d'), w = cv.width = a ? a[0].length + 2 : 20, h = cv.height = a ? a.length + 2 : 26;
    if (!a) return Pixel.guy(g, 10, 25, 1, { k: 'jump' }, P), w; const edge = Object.fromEntries(Object.keys(P).map(k => [k, P.rim])); [[0, 1], [2, 1], [1, 0], [1, 2]].forEach(([x, y]) => Pixel.art(g, name, x, y, edge)); Pixel.art(g, name, 1, 1, P); return w;
  }
  const sticker = (cv, name, c) => { cv.style.width = print(cv, name, c) * STICKERS[name][1] * (innerWidth < 760 ? .8 : 1) + 'px'; };
  function make(m) {
    if (m.d) return strokes(m.t, css(m.c), m.d);
    const e = el(m.t === 'stick' ? 'canvas' : 'div', 'bit ' + m.t); if (m.t === 'stick') { sticker(e, m.n, m.c); e.style.rotate = m.r + 'deg'; } else { e.textContent = m.s; e.style.color = css(m.c); } ink.append(e); return [e];
  }
  const put = (m, list) => { const [ox, oy] = origin(m.a); list.forEach(e => { if (m.d) e.setAttribute('transform', `translate(${ox} ${oy})`); else { e.style.left = ox + m.x + 'px'; e.style.top = oy + m.y + 'px'; } }); };
  const putAll = () => shown.forEach((list, m) => put(m, list));
  function sync(bye, pop) {
    let n = 0; shown.forEach((list, m) => { if (marks.includes(m)) return; shown.delete(m); list.forEach(e => { if (!bye || still) return e.remove(); e.animate({ opacity: [e.style.opacity || 1, 0] }, { duration: 220, delay: Math.min(n * 24, 300), fill: 'forwards' }).onfinish = () => e.remove(); }); n++; });
    marks.forEach(m => { if (shown.has(m)) return; const list = make(m); shown.set(m, list); put(m, list); if (pop && !still) list.forEach(e => e.animate(m.d ? { opacity: [0, 1] } : { scale: [.2, 1.18, 1], opacity: [0, 1, 1] }, { duration: 320, easing: 'cubic-bezier(.3,1.4,.5,1)' })); });
    B.clear.setAttribute('aria-disabled', !marks.length); B.undo.setAttribute('aria-disabled', !past.length); keep.set(KEY, JSON.stringify(marks));
  }
  const change = (next, bye, pop) => { past.push(marks); if (past.length > 60) past.shift(); marks = next; sync(bye, pop); };
  const undo = () => { if (!past.length) return; marks = past.pop(); sync(true); Sfx('tick'); };
  const stick = (x, y, n = stamp) => ({ t: 'stick', n, c: hue, r: Math.round(Math.random() * 24 - 12), ...pin(x, y) });

  // ---------- choosing ----------
  const open = name => { pops.forEach(p => p.hidden = p.dataset.of !== name); ['colour', 'stick', 'pen'].forEach(k => B[k].setAttribute('aria-expanded', k === name)); };
  const chosen = () => { kit.style.setProperty('--ink', css(hue)); COLOURS.forEach((_, i) => B['c' + i].setAttribute('aria-pressed', hue === String(i))); Object.keys(PENS).forEach(k => B['p-' + k].setAttribute('aria-pressed', k === pen)); Object.keys(STICKERS).forEach(k => { const b = B['s-' + k]; b.setAttribute('aria-pressed', k === stamp); print(b.firstChild, k, hue); }); if (!ghost.hidden) sticker(ghost, stamp, hue); root.dataset.pen = pen; };
  const colour = c => { hue = c; keep.set('hue', c); chosen(); Buddy.kit(suit(c)); };
  const use = t => { tool = tool === t ? '' : t; if (tool) root.dataset.tool = tool; else delete root.dataset.tool; ['stick', 'text', 'pen'].forEach(k => B[k].setAttribute('aria-pressed', k === tool)); open(tool); ghost.hidden = true; };
  const middle = () => [innerWidth / 2 + scrollX, innerHeight * .45 + scrollY];
  const told = {}, tell = (k, t) => { if (!told[k]) { told[k] = 1; Buddy.say(t, 2800); } };

  // ---------- drawing ----------
  let live = null, rubbing = false, due = false, pan = null; const fingers = new Map();
  const at = e => [Math.round(e.clientX + scrollX), Math.round(e.clientY + scrollY)];
  const drop = () => { live?.list.forEach(e => e.remove()); live = null; rub(0); };
  const near = (m, x, y) => { const [ox, oy] = origin(m.a); if (!m.d) { const r = shown.get(m)[0].getBoundingClientRect(), X = x - scrollX, Y = y - scrollY; return X > r.left - 6 && X < r.right + 6 && Y > r.top - 6 && Y < r.bottom + 6; } const q = m.d, far = m.t === 'pen' ? 13 : 22; for (let i = 0; i < q.length; i += 2) { const ax = q[i] + ox, ay = q[i + 1] + oy, bx = (q[i + 2] ?? q[i]) + ox, by = (q[i + 3] ?? q[i + 1]) + oy, l = (bx - ax) ** 2 + (by - ay) ** 2, k = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0; if (Math.hypot(ax + (bx - ax) * k - x, ay + (by - ay) * k - y) < far) return true; } return false; };
  const wipe = (x, y) => { const left = marks.filter(m => !near(m, x, y)); if (left.length === marks.length) return; if (rubbing === 'new') { past.push(marks); rubbing = true; } marks = left; sync(true); Sfx('tick'); };
  const redraw = () => { due = false; if (!live) return; const d = curve(live.q); live.list.forEach(e => e.setAttribute('d', d)); };
  sheet.addEventListener('pointerdown', e => {
    if (tool !== 'pen' || e.button) return; e.preventDefault(); sheet.setPointerCapture(e.pointerId); if (e.pointerType === 'touch') { fingers.set(e.pointerId, e.clientY); if (fingers.size > 1) { drop(); rubbing = false; pan = e.pointerId; return; } }
    const [x, y] = at(e); if (pen === 'erase') { rubbing = 'new'; wipe(x, y); } else live = { id: e.pointerId, kind: pen, q: [x, y], list: strokes(pen, css(hue), [x, y]) };
  });
  sheet.addEventListener('pointermove', e => {
    if (tool === 'stick' && e.pointerType === 'mouse') { if (ghost.hidden) { ghost.hidden = false; sticker(ghost, stamp, hue); } ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)`; return; }
    if (fingers.size > 1) { if (e.pointerId === pan) { scrollBy({ top: fingers.get(pan) - e.clientY, behavior: 'instant' }); fingers.set(pan, e.clientY); } return; } // two fingers scroll
    if (rubbing) return wipe(...at(e)); if (!live || e.pointerId !== live.id) return;
    (e.getCoalescedEvents?.() || []).concat(e).forEach(p => { const [x, y] = at(p), q = live.q, d = Math.hypot(x - q.at(-2), y - q.at(-1)); if (d < 2.5) return; q.push(x, y); rub(d); }); if (!due) { due = true; requestAnimationFrame(redraw); }
  });
  const lift = e => {
    fingers.delete(e.pointerId); if (fingers.size) return; rubbing = false; if (!live || e.pointerId !== live.id) return; const { kind, q } = live; drop(); if (e.type === 'pointercancel') return;
    if (kind === 'track') lay(q); else addPath(kind, q); if (kind !== 'track') tell('pen', 'Try the skate track. I ride it!');
  };
  sheet.addEventListener('pointerup', lift); sheet.addEventListener('pointercancel', lift); sheet.addEventListener('pointerleave', () => { ghost.hidden = true; });
  const addPath = (t, q, pop) => { const a = home(q[1]), [ox, oy] = origin(a); change([...marks, { t, c: hue, a, d: q.map((v, i) => Math.round((v - (i % 2 ? oy : ox)) * 10) / 10) }], false, pop); };
  function lay(q, pop) { // evens out the wobbles, joins the ends of a loop, and sends the skater along it
    let p = []; for (let i = 0; i < q.length; i += 2) p.push([q[i], q[i + 1]]); let len = 0; p.forEach((v, i) => { if (i) len += Math.hypot(v[0] - p[i - 1][0], v[1] - p[i - 1][1]); });
    const loop = len > 300 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 70, n = p.length;
    for (let r = 0; r < 4 && n > 4; r++) p = p.map((v, i) => { const a = p[i - 1] || (loop ? p[n - 1] : null), b = p[i + 1] || (loop ? p[0] : null); return a && b ? [(a[0] + 2 * v[0] + b[0]) / 4, (a[1] + 2 * v[1] + b[1]) / 4] : v; });
    if (loop) p.push(p[0]); addPath('track', p.flat(), pop); if (len > 90) { Buddy.ride(loop ? [...p, ...p.slice(1)] : p); tell('track', 'Nice track!'); }
  }

  // ---------- writing, stickers, and moving either ----------
  let typed = 0;
  function write(x, y, old) {
    const e = el('div', 'bit text now'); try { e.contentEditable = 'plaintext-only'; } catch { e.contentEditable = 'true'; } e.setAttribute('role', 'textbox'); e.setAttribute('aria-label', 'Your text'); e.style.color = css(old ? old.c : hue); e.style.left = Math.max(12, Math.min(x, root.clientWidth - 150)) + 'px'; e.style.top = y + 'px'; if (old) { e.textContent = old.s; shown.get(old)[0].hidden = true; } ink.append(e); e.focus({ preventScroll: true });
    if (old) getSelection().selectAllChildren(e), getSelection().collapseToEnd();
    e.addEventListener('keydown', k => { k.stopPropagation(); if (k.key === 'Escape' || (k.key === 'Enter' && !k.shiftKey)) { k.preventDefault(); e.blur(); } });
    e.addEventListener('blur', () => { typed = performance.now(); const s = e.innerText.trim().slice(0, 280), rest = marks.filter(m => m !== old), left = parseFloat(e.style.left); e.remove(); if (old) shown.get(old)[0].hidden = false; if (old ? s !== old.s : s) { change(s ? [...rest, { t: 'text', c: old ? old.c : hue, s, ...pin(left, y) }] : rest); Sfx('pop'); } }, { once: true });
  }
  sheet.addEventListener('click', e => { const [x, y] = at(e); if (tool === 'stick') { change([...marks, stick(x, y)], false, true); Sfx('pop'); } else if (tool === 'text' && performance.now() - typed > 350) write(x, y - 20); });
  const owner = e => { const b = e.target.closest('.bit'); return b && [...shown].find(([, l]) => l[0] === b); };
  let held = null;
  ink.addEventListener('pointerdown', e => { const o = owner(e); if (!o || e.button) return; e.preventDefault(); document.activeElement?.blur?.(); held = { m: o[0], e: o[1][0], x: e.clientX, y: e.clientY, px: scrollX, py: scrollY, dx: 0, dy: 0 }; held.e.setPointerCapture(e.pointerId); });
  ink.addEventListener('pointermove', e => { if (!held) return; held.dx = e.clientX + scrollX - held.x - held.px; held.dy = e.clientY + scrollY - held.y - held.py; if (!held.go && Math.hypot(held.dx, held.dy) < 5) return; held.go = true; held.e.classList.add('held'); held.e.style.translate = `calc(var(--tx) + ${held.dx}px) calc(var(--ty) + ${held.dy}px)`; });
  const release = e => { if (!held) return; const h = held; held = null; h.e.classList.remove('held'); h.e.style.translate = ''; if (!h.go || e.type === 'pointercancel') return; const [ox, oy] = origin(h.m.a); change(marks.map(m => m === h.m ? { ...m, ...pin(ox + m.x + h.dx, oy + m.y + h.dy) } : m)); Sfx('tick'); };
  ink.addEventListener('pointerup', release); ink.addEventListener('pointercancel', release);
  ink.addEventListener('dblclick', e => { const o = owner(e); if (o && o[0].t === 'text') { const [ox, oy] = origin(o[0].a); write(ox + o[0].x, oy + o[0].y, o[0]); } });

  // ---------- the dice: every number does something ----------
  let face = 5, rolling = false; const pips = B.dice.querySelectorAll('circle'), show = n => { face = n; pips.forEach((p, i) => p.style.opacity = FACE[n].includes(i) ? 1 : 0); };
  const others = () => COLOURS.map((_, i) => String(i)).filter(c => c !== hue);
  function confetti() { const r = deck.getBoundingClientRect(); for (let i = 0; i < 46; i++) { const b = el('i', 'puff'), s = pickOne([4, 6, 8]), a = (Math.random() - .5) * Math.min(innerWidth, 900), h = 160 + Math.random() * innerHeight * .5; b.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top}px;width:${s}px;height:${s}px;background:var(--c${i % 6})`; document.body.append(b); b.animate([{ transform: 'none', opacity: 1, easing: 'cubic-bezier(.1,.7,.4,1)' }, { transform: `translate(${a * .75}px,${-h}px)`, opacity: 1, offset: .42, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${a}px,60px)`, opacity: 1 }], { duration: 1500 + Math.random() * 900 }).onfinish = () => b.remove(); } }
  function oval() { const w = Math.min(innerWidth * .62, 640), r = Math.min(innerHeight * .17, 130, w / 2 - 20), [cx, cy] = middle(), k = w / 2 - r, q = []; for (let i = 0; i <= 8; i++) q.push(cx - k + 2 * k * i / 8, cy + r); for (let i = 1; i <= 14; i++) { const a = Math.PI / 2 - Math.PI * i / 14; q.push(cx + k + Math.cos(a) * r, cy + Math.sin(a) * r); } for (let i = 1; i <= 8; i++) q.push(cx + k - 2 * k * i / 8, cy - r); for (let i = 1; i < 14; i++) { const a = -Math.PI / 2 - Math.PI * i / 14; q.push(cx - k + Math.cos(a) * r, cy + Math.sin(a) * r); } told.track = 1; lay(q, true); }
  const PLAY = {
    1: ['One big jump', () => Buddy.jump(760)], 2: ['New colour', () => colour(pickOne(others()))], 4: ['Confetti', confetti], 5: ['Five jumps', () => Buddy.jump(340, 5)], 6: ['A fresh track', oval],
    3: ['Three stickers', () => change([...marks, ...[.2, .5, .8].map(k => stick(innerWidth * (k + (Math.random() - .5) * .16) + scrollX, innerHeight * (.24 + Math.random() * .4) + scrollY, pickOne(Object.keys(STICKERS))))], false, true)],
  };
  function roll() {
    if (rolling) return; const n = pickOne((still ? [2, 3] : [1, 2, 3, 4, 5, 6]).filter(k => k !== face)), end = () => { rolling = false; show(n); Sfx('hit'); Buddy.say(`${n}: ${PLAY[n][0].toLowerCase()}!`, 1900); news.textContent = `Rolled ${n}. ${PLAY[n][0]}.`; PLAY[n][1](); }; if (still) return end();
    rolling = true; Sfx('roll'); const svg = B.dice.firstChild; svg.animate({ rotate: ['0deg', '360deg'], translate: ['0 0', '0 -9px', '0 0'] }, { duration: 520, easing: 'cubic-bezier(.3,.2,.3,1)' }); const t = setInterval(() => show(1 + face % 6), 80); setTimeout(() => { clearInterval(t); end(); }, 520);
  }

  // ---------- clicks and keys ----------
  const DO = {
    more: () => { deck.classList.add('open'); B.back.focus({ preventScroll: true }); }, back: () => { deck.classList.remove('open'); if (tool) use(tool); open(''); B.more.focus({ preventScroll: true }); },
    colour: () => open(B.colour.getAttribute('aria-expanded') === 'true' ? tool : 'colour'), stick: () => use('stick'), pen: () => use('pen'), text: e => { use('text'); if (tool && !e.detail) { const [x, y] = middle(); write(x - 80, y); } else if (tool) tell('text', 'Click anywhere and type'.replace('Click', matchMedia('(hover: hover)').matches ? 'Click' : 'Tap')); },
    dice: roll, sound: () => sound(!loud), undo, clear: () => { if (!marks.length) return; change([], true); Sfx('sweep'); news.textContent = 'Cleared.'; tell('clear', matchMedia('(hover: hover)').matches ? 'All clean. Undo brings it back' : 'All clean!'); },
  };
  kit.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id; if (!['dice', 'sound', 'clear', 'undo'].includes(id)) Sfx('tick');
    if (DO[id]) return DO[id](e); const [, k, v] = id.match(/^(c|s-|p-)(.+)$/);
    if (k === 'c') { colour(v); open(tool); } else if (k === 's-') { stamp = v; chosen(); if (!e.detail) change([...marks, stick(...middle())], false, true); } else { pen = v; chosen(); if (v === 'track') tell('lay', 'Draw me a track!'); }
  });
  B.more.addEventListener('click', DO.more); any.addEventListener('input', () => colour(any.value));
  addEventListener('pointerdown', e => { if (!kit.contains(e.target) && B.colour.getAttribute('aria-expanded') === 'true') open(tool); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea, [contenteditable]') && e.target !== any) return;
    if (e.key === 'Escape') { if (B.colour.getAttribute('aria-expanded') === 'true') open(tool); else if (tool) use(tool); } else if (e.key.toLowerCase() === 'z' && (e.metaKey || e.ctrlKey) && !e.shiftKey && past.length) { e.preventDefault(); undo(); }
  });
  addEventListener('themechange', () => { chosen(); Buddy.kit(suit(hue)); shown.forEach((l, m) => { if (m.t === 'stick') print(l[0], m.n, m.c); }); });

  show(5); sound(keep.get('sound') === '1', true); chosen(); if (hue !== '0') Buddy.kit(suit(hue));
  try { marks = JSON.parse(keep.get(KEY)) || []; } catch {} sync(); new ResizeObserver(() => requestAnimationFrame(putAll)).observe(document.body);
})();
