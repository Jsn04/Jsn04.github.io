// The skating oval behind the homepage's opening screen and its ending. Plain WebGL2, no libraries.
// Nothing here loops: home.js asks for a frame only when the picture changes.
// Every surface is a cross-section pushed around one stadium-shaped line,
// so a point on the oval is always (s = metres along the lap, o = metres outward).
(function () {
  const R = 18, L = 70, W = 9, TURN = Math.PI * R, LAP = 2 * L + 2 * TURN;
  const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  const mod = s => ((s % LAP) + LAP) % LAP;

  function line(s) { // inner edge of the track: position, outward direction, heading
    s = mod(s);
    if (s < L) return { x: R, z: L / 2 - s, ox: 1, oz: 0, tx: 0, tz: -1 };
    s -= L;
    if (s < TURN) { const a = s / R, c = Math.cos(a), n = Math.sin(a); return { x: R * c, z: -L / 2 - R * n, ox: c, oz: -n, tx: -n, tz: -c }; }
    s -= TURN;
    if (s < L) return { x: -R, z: -L / 2 + s, ox: -1, oz: 0, tx: 0, tz: 1 };
    s -= L;
    const a = s / R, c = Math.cos(a), n = Math.sin(a);
    return { x: -R * c, z: L / 2 + R * n, ox: -c, oz: n, tx: n, tz: c };
  }
  function bank(s) { // 0 on the straights, 1 through the turns
    s = mod(s); if (s < 9) s += LAP;
    const one = a => smooth((s - a + 9) / 18) * (1 - smooth((s - a - TURN + 9) / 18));
    return Math.max(one(L), one(2 * L + TURN));
  }
  const rise = (s, o) => o <= 0 ? 0 : bank(s) * 0.3 * Math.pow(Math.min(o, W), 1.6) / Math.pow(W, 0.6);
  function at(s, o, h) { const p = line(s); return [p.x + p.ox * o, rise(s, o) + h, p.z + p.oz * o]; }

  // ---------- geometry ----------
  const verts = [];
  function push(p, u, v, m) { verts.push(p[0], p[1], p[2], u, v, m); }
  function strip(o0, h0, o1, h1, mat, v0, v1, opt) {
    opt = opt || {};
    const n = opt.n || 220, a = opt.from || 0, b = opt.to || LAP;
    for (let i = 0; i < n; i++) {
      const s0 = a + (b - a) * i / n, s1 = a + (b - a) * (i + 1) / n;
      const A = at(s0, o0, h0), B = at(s0, o1, h1), C = at(s1, o1, h1), D = at(s1, o0, h0);
      push(A, s0, v0, mat); push(B, s0, v1, mat); push(C, s1, v1, mat);
      push(A, s0, v0, mat); push(C, s1, v1, mat); push(D, s1, v0, mat);
    }
  }
  function build() {
    strip(-R, 0, -7, 0, 1, -R, -7); strip(-7, 0, 0, 0, 1, -7, 0);
    for (let i = 0; i < 9; i++) strip(i, 0, i + 1, 0, 0, i, i + 1, { n: 180 });
    strip(W, 0, 10.6, 0, 2, 0, 1);
    strip(10.6, 0, 10.6, 1.15, 3, 0, 1);
    strip(10.6, 1.15, 11, 1.15, 5, 0, 1);
    strip(11, 1.15, 12.4, 1.7, 2, 0, 1);
    strip(12.4, 1.7, 24, 7.2, 4, 0, 11);
    strip(21, -.05, 420, -4, 8, 0, 1); // starts under the stands, so no gap shows from above
  }

  // ---------- shaders ----------
  const COMMON = `
  uniform vec3 uEye; uniform float uN, uFog, uEnd;
  vec3 fogc(){ return mix(mix(vec3(.925,.935,.895),vec3(.950,.914,.838),uEnd), mix(vec3(.105,.130,.113),vec3(.140,.142,.116),uEnd), uN); }
  vec3 fogged(vec3 c, vec3 w){ float d=distance(w,uEye); float f=1.-exp(-uFog*pow(d*mix(.0072,.0088,uN),1.7)); return mix(c,fogc(),clamp(f,0.,1.)); }`;
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec2 uv; layout(location=2) in float m;
  uniform mat4 uVP; uniform float uUp; out vec3 w; out vec2 q; flat out float mat;
  void main(){ w=p; q=uv; mat=m; if(m>1.5&&m<7.) w.y*=uUp; gl_Position=uVP*vec4(w,1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 w; in vec2 q; flat in float mat; out vec4 o;
  uniform float uLead, uUp, uDraw, uTrail;${COMMON}
  const float LAP=${LAP.toFixed(4)};
  float ln(float x,float c,float wd){ float f=max(fwidth(x),1e-4); return clamp((wd*.5-abs(x-c))/f+.5,0.,1.)*min(1.,wd/f); }
  float sq(float x){ x*=.5; return clamp((.25-abs(fract(x)-.5))/max(fwidth(x),1e-4)+.5,0.,1.); }
  float path(float s){ float k=6.28318*s/LAP; return 3.7+1.9*cos(2.*k+.9)+.55*sin(5.*k); }
  void main(){
    float s=q.x,v=q.y; vec3 c, page=mix(vec3(.988,.988,.980),vec3(.067,.078,.071),uN);
    vec3 grass=mix(vec3(.842,.880,.800),vec3(.112,.150,.122),uN);
    vec3 surf=mix(vec3(.212,.345,.262),vec3(.176,.262,.208),uN), white=mix(vec3(.988,.988,.980),vec3(.82,.85,.82),uN);
    vec3 stand=mix(vec3(.928,.916,.868),vec3(.140,.166,.146),uN);
    if(mat<.5){ // track surface
      c=surf*(1.+.05*step(3.,v)*(1.-step(6.,v)));
      c=mix(c,white,.9*max(ln(v,.28,.12),ln(v,8.72,.12)));
      c=mix(c,white,.5*clamp((.25-abs(fract(s/4.)-.25))/max(fwidth(s/4.),1e-4)+.5,0.,1.)*max(ln(v,3.,.07),ln(v,6.,.07)));
      c=mix(c,white,.95*(1.-uEnd)*ln(s,18.6,.5)); // start line
      float row=sq((s-18.6)/.75), col=sq(v/.75); vec3 check=mix(surf*.52,white,mix(row,1.-row,col)); // finish line, two rows of squares
      c=mix(c,check,uEnd*ln(s,18.6,1.5)*step(.28,v)*step(v,8.72)); c=mix(c,white,.95*uEnd*max(ln(s,17.72,.14),ln(s,19.48,.14)));
      float d=uLead-s+LAP*uEnd*step(LAP*.5,s), tail=smoothstep(0.,1.5,d)*(1.-smoothstep(50.,110.,d));
      c=mix(c,mix(vec3(.74,.82,.74),vec3(.55,.66,.56),uN),ln(v,path(s),.18)*tail*.9*uTrail);
      float head=uDraw*(LAP+6.); c=mix(c,vec3(.80,.87,.79),smoothstep(7.,0.,head-s)*step(uDraw,.999)); c=mix(page,c,clamp((head-s)*.8,0.,1.));
    } else if(mat<1.5){ float m=fract(s/14.); c=grass*(1.+.018*smoothstep(0.,.02,m)*(1.-smoothstep(.5,.52,m))); c=mix(c,white,.7*ln(v,-.9,.09)); c=mix(page,c,uUp); // infield, mown in bands
    } else if(mat<2.5){ c=mix(surf,stand,.62); // apron
    } else if(mat<3.5){ c=mix(mix(vec3(.935,.945,.92),vec3(.20,.235,.21),uN),surf,.8*clamp((.1-v)/max(fwidth(v),1e-4)+.5,0.,1.)); // barrier
    } else if(mat<4.5){ // stands: quiet steps
      float far=smoothstep(.15,.6,fwidth(v)); c=stand*(1.-.055*mix(step(.5,fract(v)),.5,far));
      c=mix(c,mix(page,stand,.35),ln(fract(s/(LAP/24.)),.5,.03));
    } else if(mat<5.5){ c=mix(vec3(.90,.912,.882),vec3(.16,.188,.168),uN); // barrier top
    } else { c=mix(page,mix(grass,stand,.45),uUp); }
    if(mat>1.5&&mat<7.) c=mix(page,c,uUp);
    c*=mix(vec3(1.),vec3(1.018,.992,.952),uEnd); // evening light
    o=vec4(fogged(c,w),1.);
  }`;
  const DFS = `#version 300 es
  precision highp float; in vec3 w; in vec2 q; out vec4 o; uniform sampler2D uTex; uniform vec2 uCut; uniform float uInk;${COMMON}
  void main(){ float a=texture(uTex,q).a*uInk*clamp((q.y-uCut.x)*uCut.y*26.+.5,0.,1.); vec3 c=mix(vec3(.988,.988,.980),vec3(.84,.87,.84),uN); float d=distance(w,uEye);
    float f=1.-exp(-uFog*pow(d*mix(.0072,.0088,uN),1.7)); o=vec4(c,a*(1.-f)); }`;
  const SVS = `#version 300 es
  layout(location=0) in vec2 p; out vec2 n; void main(){ n=p; gl_Position=vec4(p,.9999,1.); }`;
  const SFS = `#version 300 es
  precision highp float; in vec2 n; out vec4 o; uniform vec3 uF,uU,uRr; uniform vec2 uK; uniform float uN, uEnd; uniform vec2 uS;
  void main(){ vec3 d=normalize(uF+uRr*(n.x-uS.x)*uK.x+uU*(n.y-uS.y)*uK.y); float t=smoothstep(0.,.40,d.y);
    vec3 c=mix(mix(mix(vec3(.972,.948,.888),vec3(.976,.902,.772),uEnd),vec3(.988,.988,.980),t),mix(mix(vec3(.150,.190,.163),vec3(.204,.196,.150),uEnd),vec3(.067,.078,.071),t),uN);
    float a=atan(d.x,-d.z), e=d.y, w=max(fwidth(e),1e-4); vec3 S=normalize(vec3(0.,mix(mix(.090,.104,uN),.072,uEnd),-1.)); float z=dot(S,uF);
    if(z>.05){ float r=length((n-uS)*uK-vec2(dot(S,uRr),dot(S,uU))/z)-mix(mix(.088,.056,uN),mix(.118,.084,uN),uEnd); vec3 glow=mix(mix(vec3(.957,.780,.575),vec3(.953,.706,.463),uEnd),mix(vec3(.800,.850,.800),vec3(.878,.796,.635),uEnd),uN); c=mix(c,glow,mix(.30,.10,uN)*exp(-max(r,0.)*7.)); c=mix(c,glow,clamp(.5-r/max(fwidth(r),1e-4),0.,1.)); } // a low sun, or the moon, always round
    float far=.052+.020*sin(a*3.1+.6)+.010*sin(a*7.3+2.), low=.026+.012*sin(a*4.7+2.4)+.005*sin(a*11.);
    c=mix(c,mix(vec3(.838,.880,.828),vec3(.108,.138,.118),uN),clamp((far-e)/w+.5,0.,1.)); c=mix(c,mix(vec3(.745,.812,.745),vec3(.085,.110,.094),uN),clamp((low-e)/w+.5,0.,1.));
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/170.; // a little grain keeps the sky smooth
    o=vec4(c,1.); }`;

  // ---------- small matrix helpers ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // painted lettering, stretched along the track so it reads right from the start line
  const MARKS = [
    { s: 21.4, len: 5.2, o: [0.9, 8.1], lines: ['Jinesh Nanal'], more: [['Builds with AI'], ['Skates for India']] },
    { s: 50, len: 9, o: [2, 7], lines: ['Team', 'India'] },
    { s: 10.6, len: 6.2, o: [1.2, 7.8], lines: ['Finish'], end: true },
    { s: 19.15, len: 1.15, o: [6.7, 8.4], lines: ['Start'], start: true }
  ];

  window.Track = function (canvas) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    let world, paint, sky;
    try { world = prog(VS, FS); paint = prog(VS, DFS); sky = prog(SVS, SFS); } catch (e) { console.error(e); return null; }

    const mesh = arr => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      [[3, 0], [2, 12], [1, 20]].forEach((a, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[0], gl.FLOAT, false, 24, a[1]); });
      return { vao, n: arr.length / 6 };
    };
    build();
    const ground = mesh(verts); verts.length = 0;
    const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    function letter(lines) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
      const rows = lines.length, h = c.height / rows;
      lines.forEach((t, i) => {
        x.font = '700 200px "Instrument Sans", Arial, sans-serif'; const m = x.measureText(t);
        const asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent, wd = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
        x.save(); x.translate(0, h * i + h * 0.06); x.scale(c.width / wd, h * 0.86 / (asc + desc)); x.fillText(t, m.actualBoundingBoxLeft, asc); x.restore();
      });
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return tex;
    }
    const marks = MARKS.map(m => {
      const a = [], n = 26, k = 8;
      for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
        const P = (ii, jj) => { const v = ii / n, u = jj / k, p = at(m.s + m.len * v, m.o[0] + (m.o[1] - m.o[0]) * u, 0.02); a.push(p[0], p[1], p[2], u, v, 0); };
        P(i, j); P(i, j + 1); P(i + 1, j + 1); P(i, j); P(i + 1, j + 1); P(i + 1, j);
      }
      return Object.assign(mesh(a), { tex: null, def: m });
    });
    const api = { LAP, night: 0, ready: false, word: 0, next: 0, wipe: 0, mark: MARKS[0] };
    api.letters = () => { marks.forEach(m => { m.tex = [m.def.lines, ...(m.def.more || [])].map(letter); }); api.words = marks[0].tex.length; api.ready = true; };

    let cw = 0, ch = 0;
    api.scale = 1;
    api.resize = () => { cw = canvas.clientWidth; ch = canvas.clientHeight; const d = Math.min(window.devicePixelRatio || 1, Math.sqrt(3.4e6 / Math.max(1, cw * ch))) * api.scale; canvas.width = Math.round(cw * d); canvas.height = Math.round(ch * d); gl.viewport(0, 0, canvas.width, canvas.height); };

    // cam: {eye, aim, up, fov, lead, trail, fog, draw, rise, sx, sy, end}; sx/sy slide the picture, so the horizon can sit where the words end;
    // end turns the start of the lap into the finish: evening light, a chequered line and its own lettering
    api.at = at; api.path = s => { const k = 2 * Math.PI * s / LAP; return 3.7 + 1.9 * Math.cos(2 * k + .9) + .55 * Math.sin(5 * k); };
    let seen = null; api.spot = (s, o) => { const p = at(s, o, 0), c = i => seen[i] * p[0] + seen[i + 4] * p[1] + seen[i + 8] * p[2] + seen[i + 12], w = c(3); return [(c(0) / w + 1) / 2 * cw, (1 - c(1) / w) / 2 * ch]; }; // where a point on the track is in the picture
    api.draw = function (cam) {
      if (!cw) api.resize();
      const eye = cam.eye, aim = cam.aim;
      const f = norm(sub(aim, eye)); const r = norm(cross(f, norm(cam.up))), u = cross(r, f);
      const asp = cw / ch, ty = Math.tan(cam.fov / 2), tx = ty * asp, near = 0.15, far = 600;
      const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1];
      const A = 1 / tx, B = 1 / ty, C = (far + near) / (near - far), D = 2 * far * near / (near - far), VP = new Float32Array(16);
      for (let i = 0; i < 4; i++) { const k = i * 4; VP[k] = A * V[k]; VP[k + 1] = B * V[k + 1]; VP[k + 2] = C * V[k + 2] + D * V[k + 3]; VP[k + 3] = -V[k + 2]; VP[k] += cam.sx * VP[k + 3]; VP[k + 1] += cam.sy * VP[k + 3]; }
      seen = VP; const end = cam.end ? 1 : 0;

      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(world.p); gl.uniformMatrix4fv(world.u.uVP, false, VP); gl.uniform3fv(world.u.uEye, eye);
      gl.uniform1f(world.u.uN, api.night); gl.uniform1f(world.u.uLead, cam.lead); gl.uniform1f(world.u.uFog, cam.fog); gl.uniform1f(world.u.uUp, cam.rise); gl.uniform1f(world.u.uDraw, cam.draw); gl.uniform1f(world.u.uTrail, cam.trail); gl.uniform1f(world.u.uEnd, end);
      gl.bindVertexArray(ground.vao); gl.drawArrays(gl.TRIANGLES, 0, ground.n);
      gl.useProgram(sky.p); gl.uniform3fv(sky.u.uF, f); gl.uniform3fv(sky.u.uU, u); gl.uniform3fv(sky.u.uRr, r); gl.uniform2f(sky.u.uK, tx, ty); gl.uniform1f(sky.u.uN, api.night); gl.uniform2f(sky.u.uS, cam.sx, cam.sy); gl.uniform1f(sky.u.uEnd, end);
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!api.ready) return;
      gl.useProgram(paint.p); gl.uniformMatrix4fv(paint.u.uVP, false, VP); gl.uniform3fv(paint.u.uEye, eye); gl.uniform1f(paint.u.uN, api.night); gl.uniform1i(paint.u.uTex, 0); gl.uniform1f(paint.u.uFog, cam.fog); gl.uniform1f(paint.u.uInk, Math.min(1, Math.max(0, cam.draw * 9 - .9)));
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4);
      const say = (m, tex, cut, side) => { gl.uniform2f(paint.u.uCut, cut, side); gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); };
      marks.forEach((m, i) => { // the first mark can be half old word, half new one
        if (m.def.end ? !end : end && (!i || m.def.start)) return;
        if (i || api.wipe <= 0) say(m, m.tex[i ? 0 : api.word], -1, 1);
        else { say(m, m.tex[api.word], api.wipe, 1); say(m, m.tex[api.next], api.wipe, -1); }
      });
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true);
    };
    api.bank = bank;
    return api;
  };
})();
