// The pixel skater: every part is a few square blocks on a small grid, drawn in steps like an old game.
// Heights are counted up from the ground, and x runs forwards from the middle of the skater.
window.Pixel = (() => {
  const common = { v: '#17201a', w: '#fbfcf6', b: '#f4f1e6', c: '#cdc8b4', o: '#e0914a', k: '#17201a', red: '#d4735e', wood: '#b88d62', gold: '#e3b04f' };
  const PAL = {
    day: { ...common, s: '#4a7a5a', d: '#2f4a37', f: '#263d2e', n: '#5d9170', h: '#93b39b', e: '#6f8a75', line: '#6f8a75', pale: '#d5dfcf', rim: '#fcfcfa' },
    night: { ...common, s: '#9dbba4', d: '#789480', f: '#5a7261', n: '#b9d1be', h: '#e6eee4', e: '#b4c6b6', line: '#86a18b', pale: '#2c3a30', rim: '#111412' },
  };
  PAL.deep = { ...PAL.night, line: '#8fae97', pale: '#476451', rim: '#2f4a37' }; PAL.deepNight = { ...PAL.night, pale: '#3a5243', rim: '#22362a' };
  const mix = (a, b, t) => a + (b - a) * t;

  // pose: stand, wave, skate, tuck, jump, type, hold, cheer; f is the frame number
  function guy(g, ox, gy, dir, q, P, rim = true) {
    const cells = [], r = (x, y, w, h, c) => cells.push([x, y, w, h, c]), f = q.f || 0, k = q.k || 'stand';
    const skate = (x, y) => { r(x - 2, y + 3, 3, 2, P.b); r(x - 2, y + 2, 5, 1, P.b); r(x - 2, y + 2, 1, 3, P.c); r(x - 2, y + 1, 5, 1, P.k); r(x - 2, y, 1, 1, P.o); r(x, y, 1, 1, P.o); r(x + 2, y, 1, 1, P.o); };
    const leg = (hx, hy, x, y, c) => { const n = Math.max(1, hy - y - 5), w = 3 + Math.max(0, Math.ceil(Math.abs(hx - x + 2) / n) - 1); for (let i = 0; i < n; i++) r(Math.round(mix(x - 2, hx, (i + .5) / n)) - (hx < x ? w - 3 : 0), y + 5 + i, w, 1, c); };
    let bx = 0, by = 8, hx = 0, hy = 14, near = [3, 0], far = [-3, 0];
    if (k === 'skate') { bx = 1; by = 7; hx = 3; hy = 13; [near, far] = [[[4, 0], [-7, 1]], [[1, 0], [-3, 2]], [[-7, 1], [4, 0]], [[-3, 2], [1, 0]]][f % 4]; }
    else if (k === 'tuck') { bx = 0; by = 6; hx = 5; hy = 9; [near, far] = [[[3, 0], [-9, 1]], [[1, 0], [-4, 1]], [[-9, 1], [3, 0]], [[-4, 1], [1, 0]]][f % 4]; }
    else if (k === 'jump') { near = [3, 2]; far = [-3, 1]; }
    else if (f % 8 > 3) { by--; hy--; } // breathing
    // far side first
    if (k === 'skate' && f % 4 === 0) r(bx + 4, by + 2, 3, 2, P.f); if (k === 'skate' && f % 4 === 2) r(bx - 7, by + 2, 4, 2, P.f);
    if (k === 'jump') r(bx - 8, by + 3, 4, 2, P.f);
    if (k === 'wave') { r(bx + 4, by + 3, 3, 2, P.d); r(bx + 5 + f % 2, by + 5, 2, 4, P.d); r(bx + 5 + f % 2, by + 9, 2, 1, P.b); }
    if (k === 'cheer') { r(bx + 4, by + 3, 3, 2, P.d); r(bx + 6, by + 4, 2, 6, P.d); }
    leg(bx - 4, by, ...far, P.f); skate(...far); leg(bx, by, ...near, P.d); skate(...near);
    if (k === 'tuck') { r(bx - 5, by, 11, 5, P.s); r(bx - 5, by, 2, 5, P.d); r(bx - 9, by + 3, 5, 2, P.n); }
    else { r(bx - 4, by, 8, 6, P.s); r(bx - 4, by, 2, 6, P.d); r(bx - 2, by, 6, 1, P.d); }
    r(hx - 5, hy, 10, 7, P.h); r(hx - 4, hy + 7, 8, 1, P.h); r(hx - 5, hy, 2, 7, P.e); r(hx - 4, hy + 7, 1, 1, P.e);
    r(hx - 3, hy + 5, 3, 1, '#e08a3c'); r(hx - 3, hy + 4, 3, 1, '#ffffff'); r(hx - 3, hy + 3, 3, 1, '#4f9a63');
    r(hx, hy + 1, 5, 4, P.v); [1, 3].forEach(x => r(hx + x, hy + 2, 1, q.blink ? 1 : 2, P.w));
    if (k === 'skate') f % 4 === 0 ? r(bx - 7, by + 2, 4, 2, P.n) : f % 4 === 2 ? r(bx + 3, by + 2, 4, 2, P.n) : r(bx - 1, by + 1, 2, 3, P.n);
    else if (k === 'jump') r(bx + 3, by + 3, 5, 2, P.n);
    else if (k === 'type') r(bx + 2, by + 2 + f % 2, 5, 2, P.n);
    else if (k === 'hold') r(bx + 2, by + 2, 5, 2, P.n);
    else if (k !== 'tuck') r(bx - 1, by + 1, 2, 4, P.n);
    const put = (dx, dy, c) => cells.forEach(([x, y, w, h, col]) => { g.fillStyle = c || col; g.fillRect(ox + (dir > 0 ? x : -x - w) + dx, gy - y - h + dy, w, h); });
    if (rim) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => put(a, b, P.rim)); put(0, 0);
  }

  // pictures from letters: one letter, one block
  const ART = {
    heart: ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], small: ['.......', '..r.r..', '.rrrrr.', '..rrr..', '...r...', '.......'],
    cup: ['gggggggg', 'g.gggg.g', 'g.gggg.g', '.gggggg.', '..gggg..', '...gg...', '...gg...', '.kkkkkk.'],
    chip: ['..n.n.n..', '.ddddddd.', 'nd.....dn', '.d.ooo.d.', 'nd.ooo.dn', '.d.ooo.d.', 'nd.....dn', '.ddddddd.', '..n.n.n..'],
    beat: ['.........', '.rrr.rrr.', 'rrrrrrrrr', 'rrrwrrrrr', 'wwwwrwwww', '.rrrwrrr.', '..rrrrr..', '...rrr...', '....r....'],
    skate: ['..ddddd......', '..ddddd......', '..bbbbb......', '..ddddd......', '..dddddd.....', '..bbbbbbbd...', '..dddddddddd.', '..ddddddddddd', '..kkkkkkkkkk.', '.oo.oo.oo.oo.', '.oo.oo.oo.oo.'],
    cone: ['....o....', '....o....', '...ooo...', '...www...', '..ooooo..', '..ooooo..', '..wwwww..', '.ooooooo.', 'ooooooooo'],
    star: ['....g....', '....g....', '...ggg...', 'ggggggggg', '.ggggggg.', '..ggggg..', '..ggggg..', '.ggg.ggg.', '.g.....g.'],
    lens: ['..dddd...', '.dppppd..', 'dppwpppd.', 'dpwppppd.', 'dppppppd.', '.dppppd..', '..ddddoo.', '.......oo', '........o'],
  };
  const art = (g, name, x, y, P) => ART[name].forEach((row, j) => [...row].forEach((c, i) => { if (c === '.') return; g.fillStyle = { r: P.red, g: P.gold, k: P.k, w: P.w, d: P.s, n: P.line, o: P.o, p: P.pale, b: P.b }[c]; g.fillRect(x + i, y + j, 1, 1); }));

  // ---------- scenes: 56 blocks wide, 32 high. Without the skater the props just wait there.
  const W = 56, H = 32, frac = x => x - Math.floor(x), noise = i => frac(Math.sin(i * 127.1) * 43758.5);
  const DIGIT = { 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'], 3: ['##.', '..#', '.#.', '..#', '##.'] };
  const stage = (g, P) => ({ r: (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), H - Math.round(y) - h, w, h); }, floor: (off = 0) => { g.fillStyle = P.line; for (let x = -6; x < W; x += 6) g.fillRect(x + 6 - Math.floor(off) % 6, H - 1, 4, 1); } });
  const SCENES = {
    // on the move, with a heartbeat running past
    pulse: { x: 17, y: 1, draw(g, t, here, P) {
      const { r, floor } = stage(g, P), off = here ? t * 14 : 0, wave = x => ({ 8: 1, 9: 2, 10: 1, 13: -2, 14: 3, 15: 8, 16: 3, 17: -4, 18: -1, 22: 1, 23: 2, 24: 1 }[((Math.floor(x) % 32) + 32) % 32] || 0);
      for (let x = 0; x < W; x++) { const a = wave(x + off), b = wave(x + 1 + off); r(x, 12 + Math.min(a, b), 1, Math.abs(a - b) + 1, P.pale); }
      floor(off); art(g, here && frac(t * 1.4) > .3 ? 'heart' : 'small', 40, 6, P); if (here) guy(g, 17, H - 1, 1, { k: 'skate', f: Math.floor(t * 7), blink: frac(t / 3) < .05 }, P);
    } },
    // at the desk, code filling the screen
    desk: { x: 15, y: 1, draw(g, t, here, P) {
      const { r, floor } = stage(g, P); floor(); r(23, 9, 30, 2, P.wood); r(25, 1, 2, 8, P.wood); r(49, 1, 2, 8, P.wood); r(33, 13, 18, 13, P.k); r(34, 14, 16, 11, '#22332a'); r(40, 11, 4, 2, P.k); r(24, 11, 7, 1, P.c);
      const typed = here ? Math.floor(t * 9) % 58 : 22, L = [[0, 9, P.o], [2, 8, '#8fcf9f'], [2, 11, P.w], [4, 7, '#8fcf9f'], [0, 5, P.o]]; let left = typed; L.forEach(([a, n, c], i) => { const m = Math.min(n, left); if (m > 0) r(35 + a, 23 - i * 2, m, 1, c); left -= n; });
      if (here) guy(g, 15, H - 1, 1, { k: typed < 41 ? 'type' : 'stand', f: Math.floor(t * 9), blink: frac(t / 2.7) < .06 }, P);
    } },
    // going over a paper with a magnifying glass
    lens: { x: 15, y: 1, draw(g, t, here, P) {
      const { r, floor } = stage(g, P); floor(); r(34, 1, 2, 5, P.wood); r(46, 1, 2, 5, P.wood); r(32, 5, 18, 23, P.c); r(33, 6, 16, 21, P.b); r(35, 23, 9, 2, P.s); [20, 18, 16, 14].forEach((y, i) => r(35, y, i === 3 ? 7 : 12, 1, P.c)); r(35, 8, 3, 3, P.e); r(39, 8, 3, 5, P.o); r(43, 8, 3, 2, P.e);
      const s = Math.floor(t * 4), lx = here ? [27, 30, 33, 36, 33, 30][s % 6] : 0, ly = here ? [17, 17, 16, 16, 13, 13][s % 6] : 0;
      if (here) { guy(g, 15, H - 1, 1, { k: 'hold', f: Math.floor(t * 5), blink: frac(t / 3.4) < .05 }, P); r(21, 11, 3, 2, P.wood); for (let i = 0; i < lx - 23; i++) r(23 + i, 12 + Math.round((ly - 12) * i / (lx - 23)), 2, 2, P.wood); r(lx, ly - 2, 9, 9, P.k); r(lx + 1, ly - 1, 7, 7, P.w); r(lx + 2, ly + 1, 5, 1, P.o); r(lx + 2, ly + 3, 4, 1, P.o); r(lx + 5, ly + 4, 1, 1, P.pale); }
    } },
    // hopping over cones
    cones: { x: 15, y: 1, draw(g, t, here, P) {
      const { r, floor } = stage(g, P), off = here ? t * 20 : 0; floor(off);
      [0, 38, 76].forEach(i => { const x = Math.round(((i + 30 - off) % 76 + 76) % 76) - 6; r(x - 3, 1, 7, 1, P.o); r(x - 2, 2, 5, 2, P.o); r(x - 1, 4, 3, 2, P.w); r(x - 1, 6, 3, 1, P.o); r(x, 7, 1, 2, P.o); });
      if (here) { let z = 0; [30, 68].forEach(i => { const d = (((i - off - 6 - 15) % 76 + 76 + 38) % 76 - 38) / 9; if (Math.abs(d) < 1) z = Math.round(9 * (1 - d * d)); }); guy(g, 15, H - 1 - z, 1, z > 1 ? { k: 'jump' } : { k: 'skate', f: Math.floor(t * 9) }, P); }
    } },
    // top step, cup in the air
    podium: { x: 26, y: 9, draw(g, t, here, P) {
      const { r } = stage(g, P), num = (n, x, y, c) => DIGIT[n].forEach((row, j) => [...row].forEach((q, i) => { if (q === '#') r(x + i, y + 4 - j, 1, 1, c); }));
      r(2, 0, 16, 7, P.e); r(18, 0, 17, 9, P.h); r(35, 0, 16, 6, P.e); r(18, 0, 2, 9, P.e); r(18, 8, 17, 1, P.w); num(2, 8, 1, P.rim); num(1, 25, 2, P.rim); num(3, 42, 0, P.rim);
      if (here) { for (let i = 0; i < 20; i++) { const y = 31 - ((t * (5 + 5 * noise(i)) + 40 * noise(i + 40)) % 34); if (y > 3) r(noise(i + 9) * 54 + Math.sin(t * 3 + i) * 1.5, y, 1, i % 3 ? 1 : 2, [P.o, P.w, P.gold, '#7fc090'][i % 4]); } const f = Math.floor(t * 5); guy(g, 26, H - 9, 1, { k: 'cheer', f, blink: frac(t / 2.9) < .06 }, P); art(g, 'cup', 32, H - 31 + (f % 8 > 3 ? 1 : 0), P); }
      else art(g, 'cup', 22, H - 17, P);
    } },
    // the morning paper
    paper: { x: 17, y: 1, draw(g, t, here, P) {
      const { r, floor } = stage(g, P); floor(); [0, 1, 2].forEach(i => { r(38 + i % 2, 1 + i * 3, 14, 2, P.b); r(38 + i % 2, 3 + i * 3, 14, 1, P.c); }); r(40, 7, 6, 1, P.s);
      if (here) { const turn = frac(t / 3), w = turn > .92 ? 3 : turn > .86 ? 7 : 11; guy(g, 17, H - 1, 1, { k: 'hold', f: Math.floor(t * 5), blink: frac(t / 2.6) < .06 }, P); r(24, 8, w, 13, P.c); r(25, 9, w - 1, 11, P.b); if (w > 8) { r(26, 17, 8, 2, P.s); r(26, 10, 4, 5, P.e); [14, 12, 10].forEach(y => r(31, y, 3, 1, P.c)); } }
    } },
  };
  return { guy, art, ART, SCENES, W, H, PAL };
})();
