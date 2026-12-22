// Panels that behave like a banked piece of track: near the top and bottom of the window
// their edges flare out and the lane lines curve with them. Plain WebGL2, no libraries.
// Every <div class="bank"> gets a canvas behind its content. Pictures inside it are drawn
// into the panel at the place CSS gives them; text on top is ordinary HTML and never bends.
(() => {
  const PAD = 48, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const board = document.createElement('canvas'), gl = board.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return;

  const VS = `#version 300 es
  layout(location=0) in vec2 g; uniform vec4 uRect; uniform vec2 uPanel, uOrg, uView, uCan; uniform float uFlare, uLean;
  out vec2 p, q; out float bent;
  void main(){
    q=g*uRect.zw; p=uRect.xy+q; vec2 v=uOrg+p;
    float n=(p.x-uPanel.x*.5)/(uPanel.x*.5);
    float lo=pow(smoothstep(uView.y*.76,uView.y*1.06,v.y),1.4), hi=pow(1.-smoothstep(-uView.y*.02,uView.y*.27,v.y),1.4);
    bent=max(lo,hi);
    v.x+=n*uFlare*bent+uLean*(p.y/uPanel.y-.5);
    v.y+=(lo-hi)*28.*n*n;
    gl_Position=vec4(v.x/uCan.x*2.-1., 1.-2.*(v.y-uOrg.y+${PAD}.)/uCan.y, 0., 1.);
  }`;
  const FS = `#version 300 es
  precision highp float; in vec2 p, q; in float bent; out vec4 o;
  uniform vec4 uRect; uniform vec2 uPanel; uniform vec3 uTone; uniform float uShift, uTile, uGhost, uKind, uAlpha, uLane, uLine, uPx, uR, uM; uniform sampler2D uTex;
  float box(vec2 c, vec2 h, float r){ vec2 d=abs(c)-h+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
  float ln(float x, float c, float w){ float f=max(fwidth(x),1e-3); return clamp((w*.5-abs(x-c))/f+.5,0.,1.); }
  void main(){
    float a=clamp(.5-box(p-uPanel*.5,uPanel*.5,20.)/uPx,0.,1.);
    if(uKind<.5){
      float s=min(p.x,uPanel.x-p.x), l=ln(s,uLane,2.)+step(fract(p.y/34.),.52)*ln(s,uLane*2.,2.);
      vec3 c=uTone*(1.-.07*bent); c=mix(c,vec3(.99),l*uLine); o=vec4(c*a,a); return;
    }
    if(uKind>1.5){ // painted words, with two paler prints that slide out from under them
      float x=(p.x+uShift)/uTile, y=q.y/uRect.w, e=uGhost*(1.+2.6*bent)/uTile; float a0=texture(uTex,vec2(x,y)).a, a1=texture(uTex,vec2(x-e,y)).a, a2=texture(uTex,vec2(x-2.*e,y)).a;
      vec3 c=mix(mix(vec3(.32,.46,.37),vec3(.58,.70,.60),a1),vec3(.975,.98,.96),a0); float al=max(a0,max(a1,a2))*a; o=vec4(c*al,al); return;
    }
    vec2 h=(uRect.zw-2.*uM)*.5; float d=box(q-uRect.zw*.5,h,uR), k=clamp(.5-d/uPx,0.,1.);
    vec2 t=(q-uM)/(2.*h); float f=.0028*bent*(t.x-.5)*2.;
    vec3 c=vec3(texture(uTex,t+vec2(f,0.)).r,texture(uTex,t).g,texture(uTex,t-vec2(f,0.)).b);
    float sh=.30*pow(1.-clamp((box(q-uRect.zw*.5-vec2(0.,uM*.3),h,uR)+uM*.3)/(uM*.95),0.,1.),2.);
    float al=max(k,sh)*uAlpha*a; o=vec4(mix(vec3(.05,.08,.06),c,k)*al,al);
  }`;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(), u = {};
  try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); } catch (e) { console.error(e); return; }
  for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(pr, i).name; u[a] = gl.getUniformLocation(pr, a); }
  gl.useProgram(pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const NX = 20, NY = 44, g = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = i / NX, y = j / NY, X = (i + 1) / NX, Y = (j + 1) / NY; g.push(x, y, X, y, X, Y, x, y, X, Y, x, Y); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // ---------- one entry per panel ----------
  const banks = [...document.querySelectorAll('.bank')].map((el, i) => {
    const cv = document.createElement('canvas'); cv.className = 'bend'; cv.width = cv.height = 1; cv.setAttribute('aria-hidden', 'true'); el.prepend(cv);
    return { el, cv, cx: cv.getContext('2d'), side: i % 2 ? -1 : 1, px: 0, py: 0, mx: 0, my: 0, rows: [...el.querySelectorAll(':scope > p')].filter(() => el.classList.contains('tape')).map(m => ({ m })), layers: [...el.querySelectorAll('[data-depth]')].map(m => ({ m, depth: +m.dataset.depth, tex: null, born: 0, movie: m.tagName === 'VIDEO' })) };
  });
  let vw = 0, vh = 0, flare = 0, dpr = 1, q = 1, queued = false, last = 0, lastY = scrollY, lean = 0, dead = false;
  const pace = Pace(5, () => { if (q <= .5) return false; q -= .25; measure(); return true; }, () => { q = 1; measure(); });
  const ask = () => { if (!queued && !dead) { queued = true; requestAnimationFrame(frame); } };
  function measure() {
    vw = root.clientWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, vw > 760 ? 1.5 : 2) * q;
    const y0 = scrollY; let W = 1, H = 1;
    banks.forEach(b => {
      const r = b.el.getBoundingClientRect(); b.x = r.left; b.top = r.top + y0; b.w = r.width; b.h = r.height;
      b.cw = Math.round(vw * dpr); b.ch = Math.round((b.h + PAD * 2) * dpr); W = Math.max(W, b.cw); H = Math.max(H, b.ch);
      b.cv.style.cssText = `left:${-b.x}px;top:${-PAD}px;width:${vw}px;height:${b.h + PAD * 2}px`;
      b.tone = (getComputedStyle(b.el).getPropertyValue('--tone').trim().match(/[0-9a-f]{2}/gi) || ['e0', 'e6', 'd7']).slice(0, 3).map(h => parseInt(h, 16) / 255);
      b.layers.forEach(l => { l.x = l.m.offsetLeft; l.y = l.m.offsetTop; l.w = l.m.offsetWidth; l.h = l.m.offsetHeight; });
      b.rows.forEach(r => { r.y = r.m.offsetTop; r.h = r.m.offsetHeight; });
    });
    flare = Math.min(banks[0].x * .92, 118);
    if (board.width !== W || board.height !== H) { board.width = W; board.height = H; }
    ask();
  }
  function upload(l, src) {
    if (!l.tex) { l.tex = gl.createTexture(); l.born = performance.now(); }
    gl.bindTexture(gl.TEXTURE_2D, l.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (!l.movie) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, l.movie ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  // pictures are decoded off the main thread, one at a time, when their panel is close
  let line = Promise.resolve();
  function fetchLayer(l) {
    if (l.asked) return; l.asked = true;
    if (l.movie) {
      const poster = new Image(); poster.src = l.m.poster; poster.decode().then(() => { if (!l.tex) { upload(l, poster); ask(); } }, () => {});
      const tick = () => { l.fresh = true; ask(); if (l.m.requestVideoFrameCallback) l.m.requestVideoFrameCallback(tick); };
      if (l.m.requestVideoFrameCallback) l.m.requestVideoFrameCallback(tick); else l.m.addEventListener('timeupdate', () => { l.fresh = true; ask(); });
      return;
    }
    l.m.loading = 'eager';
    line = line.then(() => l.m.decode()).then(() => window.createImageBitmap ? createImageBitmap(l.m) : l.m).then(b => { upload(l, b); if (b.close) b.close(); ask(); }).catch(() => {});
  }
  const FONT = '"Instrument Sans"'; document.fonts.load(`700 100px ${FONT}`, 'India').catch(() => {}).then(() => banks.forEach(b => b.rows.forEach(r => {
    const c = document.createElement('canvas'), k = c.getContext('2d'), f = `700 210px ${FONT}, sans-serif`, t = r.m.textContent; k.font = f; c.width = Math.ceil(k.measureText(t).width + 120); c.height = 256; k.font = f; k.textBaseline = 'alphabetic'; k.fillStyle = '#fff'; k.fillText(t, 60, 196);
    r.ratio = c.width / 256; r.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, r.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); ask();
  })));
  function quad(x, y, w, h) { gl.uniform4f(u.uRect, x, y, w, h); gl.drawArrays(gl.TRIANGLES, 0, NX * NY * 6); }
  function draw(b, now) {
    const top = b.top - scrollY, dark = root.dataset.theme === 'dark', deep = b.tone[0] < .4 && !dark;
    if (b.cv.width !== b.cw || b.cv.height !== b.ch) { b.cv.width = b.cw; b.cv.height = b.ch; }
    gl.viewport(0, board.height - b.ch, b.cw, b.ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uPanel, b.w, b.h); gl.uniform2f(u.uOrg, b.x, top); gl.uniform2f(u.uView, vw, vh); gl.uniform2f(u.uCan, vw, b.h + PAD * 2);
    gl.uniform1f(u.uFlare, flare); gl.uniform1f(u.uLean, lean * b.side); gl.uniform1f(u.uPx, 1 / dpr); gl.uniform3fv(u.uTone, b.tone);
    gl.uniform1f(u.uKind, 0); gl.uniform1f(u.uLane, vw > 760 ? 16 : 8); gl.uniform1f(u.uLine, dark ? .16 : deep ? .42 : .85); quad(0, 0, b.w, b.h);
    const off = clamp((top + b.h / 2 - vh / 2) / vh, -1, 1); let more = false;
    gl.uniform1f(u.uKind, 1);
    b.layers.forEach(l => {
      if (!l.tex) return;
      if (l.fresh && l.m.readyState > 1) { upload(l, l.m); l.fresh = false; }
      const a = clamp((now - l.born) / 450), M = Math.min(60, l.w * .16), dy = off * l.depth * vh, big = 1 - .07 * Math.max(0, off) * (l.movie || l.depth < .1 ? 1 : 0); if (a < 1) more = true;
      const w = l.w * big, h = l.h * big, x = l.x + (l.w - w) / 2 - b.mx * l.depth * 90, y = l.y + (l.h - h) / 2 + dy - b.my * l.depth * 60;
      gl.bindTexture(gl.TEXTURE_2D, l.tex); gl.uniform1f(u.uAlpha, a); gl.uniform1f(u.uM, M); gl.uniform1f(u.uR, Math.min(12, l.w * .03)); quad(x - M, y - M, w + M * 2, h + M * 2);
    });
    b.rows.forEach((r, i) => { // the two lines run past each other as the page moves
      if (!r.tex) return; const way = i % 2 ? 1 : -1; gl.uniform1f(u.uKind, 2); gl.bindTexture(gl.TEXTURE_2D, r.tex); gl.uniform1f(u.uTile, r.ratio * r.h); gl.uniform1f(u.uShift, way * (top + b.h / 2 - vh / 2) * 1.15 - r.h * (i ? .45 : .1)); gl.uniform1f(u.uGhost, way * r.h * .022 + lean * .9); quad(0, r.y, b.w, r.h);
    });
    b.cx.clearRect(0, 0, b.cw, b.ch); b.cx.drawImage(board, 0, 0, b.cw, b.ch, 0, 0, b.cw, b.ch);
    if (!b.on) { b.on = true; b.el.classList.add('gl'); }
    return more;
  }
  function frame(now) {
    queued = false; if (dead || document.hidden) return;
    const gap = now - last, dt = clamp(gap / 1000, .004, .05), y = scrollY; last = now;
    const goal = gap < 200 ? clamp((y - lastY) / dt * .012, -34, 34) : 0; lastY = y;
    lean += (goal - lean) * (1 - Math.exp(-dt * 8)); if (Math.abs(lean) < .15) lean = 0;
    // a computer that can't keep up gets fewer pixels, never a stutter
    pace(gap);
    let more = lean !== 0;
    banks.forEach(b => {
      const top = b.top - y, near = top < vh * 2 && top + b.h > -vh;
      if (near) b.layers.forEach(fetchLayer);
      if (top < vh + PAD && top + b.h > -PAD) {
        b.mx += (b.px - b.mx) * (1 - Math.exp(-dt * 6)); b.my += (b.py - b.my) * (1 - Math.exp(-dt * 6));
        if (Math.abs(b.px - b.mx) + Math.abs(b.py - b.my) > .004) more = true;
        if (draw(b, now)) more = true;
      } else if (!near && b.cv.width > 1) b.cv.width = b.cv.height = 1; // give the memory back
    });
    if (more) ask();
  }
  if (matchMedia('(hover: hover)').matches) banks.forEach(b => {
    if (!b.layers.length) return;
    b.el.addEventListener('pointermove', e => { b.px = clamp((e.clientX - b.x) / b.w) * 2 - 1; b.py = clamp((e.clientY - b.top + scrollY) / b.h) * 2 - 1; ask(); });
    b.el.addEventListener('pointerleave', () => { b.px = b.py = 0; ask(); });
  });
  addEventListener('scroll', ask, { passive: true }); addEventListener('themechange', () => measure()); document.addEventListener('visibilitychange', ask);
  board.addEventListener('webglcontextlost', () => { dead = true; banks.forEach(b => { b.el.classList.remove('gl'); b.cv.remove(); }); });
  new ResizeObserver(measure).observe(document.querySelector('.page')); addEventListener('resize', measure); measure();
})();
