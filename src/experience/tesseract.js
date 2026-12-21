// Exact #5 "Tesseract" 4D Polytope WebGL Engine (Sharpened Production Edition)
// Includes GLX (WebGL2/WebGL1), crisp HDR Post (tight bloom + ACES, DOF/CA off),
// high-floor Gov quality governor (1.0 start, 0.85 floor), all 6 exact golden-ratio
// regular 4D polychora, drag-to-rotate, 3.5s auto-morph, automatic 2D fallback,
// and IntersectionObserver pause whenever the Hero scrolls out of view.

const QP = new URLSearchParams(location.search);
const LOWMEM =
  QP.has('lowmem') ||
  (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
  (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
const getDpr = () => Math.min(window.devicePixelRatio || 1, 2);
const COARSE = window.matchMedia('(pointer: coarse)').matches;
const MOBILE = COARSE || Math.min(screen.width, screen.height) < 760;
const FORCE1 = QP.has('gl1');
const NOGL = QP.has('nogl');
const LOWQ = QP.has('lowq');
const TAU = Math.PI * 2;
const PI = Math.PI;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const damp = (cur, tgt, k, dt) => cur + (tgt - cur) * (1 - Math.exp(-k * dt));
const WIDE = () => window.innerWidth >= 900 && window.innerWidth / window.innerHeight > 1.15;

const V3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

const M4 = {
  id() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  },
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
    }
    return o;
  },
  persp(fy, asp, n, f, sx = 0, sy = 0) {
    const t = 1 / Math.tan(fy / 2);
    const m = new Float32Array(16);
    m[0] = t / asp;
    m[5] = t;
    m[8] = -sx;
    m[9] = -sy;
    m[10] = (f + n) / (n - f);
    m[11] = -1;
    m[14] = (2 * f * n) / (n - f);
    return m;
  },
  look(e, c, u) {
    const z = V3.norm(V3.sub(e, c));
    const x = V3.norm(V3.cross(u, z));
    const y = V3.cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -V3.dot(x, e), -V3.dot(y, e), -V3.dot(z, e), 1,
    ]);
  },
};

function GLX(canvas) {
  if (NOGL) throw new Error('WebGL disabled');
  const o = {
    alpha: false,
    antialias: true,
    depth: true,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: false,
  };
  let gl = null;
  let v2 = false;
  if (!FORCE1) {
    try { gl = canvas.getContext('webgl2', o); } catch { /* noop */ }
    v2 = !!gl;
  }
  if (!gl) {
    try { gl = canvas.getContext('webgl', o) || canvas.getContext('experimental-webgl', o); } catch { /* noop */ }
  }
  if (!gl) throw new Error('WebGL unavailable');

  const X = { gl, v2, ext: {}, canvas };
  const E = (n) => (X.ext[n] = gl.getExtension(n));
  if (v2) {
    ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'EXT_float_blend'].forEach(E);
  } else {
    [
      'OES_texture_float', 'OES_texture_half_float', 'WEBGL_color_buffer_float',
      'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'OES_texture_half_float_linear',
      'OES_standard_derivatives', 'ANGLE_instanced_arrays', 'OES_element_index_uint', 'EXT_float_blend',
    ].forEach(E);
  }

  const HF = v2 ? gl.HALF_FLOAT : X.ext.OES_texture_half_float ? X.ext.OES_texture_half_float.HALF_FLOAT_OES : 0;
  X.F = {
    f32: { i: v2 ? gl.RGBA32F : gl.RGBA, t: gl.FLOAT, ok: v2 || !!X.ext.OES_texture_float, lin: !!X.ext.OES_texture_float_linear },
    f16: { i: v2 ? gl.RGBA16F : gl.RGBA, t: HF, ok: !!HF, lin: v2 || !!X.ext.OES_texture_half_float_linear },
    u8: { i: gl.RGBA, t: gl.UNSIGNED_BYTE, ok: true, lin: true },
  };
  const probe = (k) => {
    const f = X.F[k];
    if (!f.ok) return false;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, f.i, 4, 4, 0, gl.RGBA, f.t, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(t);
    while (gl.getError());
    return ok;
  };
  X.can = { f32: probe('f32'), f16: probe('f16') };
  X.hdr = X.can.f16 ? 'f16' : X.can.f32 && X.ext.EXT_float_blend ? 'f32' : 'u8';
  X.inst = v2
    ? {
        div: (l, d) => gl.vertexAttribDivisor(l, d),
        el: (m, c, t, off, n) => gl.drawElementsInstanced(m, c, t, off, n),
      }
    : X.ext.ANGLE_instanced_arrays
      ? {
          div: (l, d) => X.ext.ANGLE_instanced_arrays.vertexAttribDivisorANGLE(l, d),
          el: (m, c, t, off, n) => X.ext.ANGLE_instanced_arrays.drawElementsInstancedANGLE(m, c, t, off, n),
        }
      : null;

  const head = (frag) => {
    let h = v2 ? '#version 300 es\n' : '';
    if (!v2 && frag && X.ext.OES_standard_derivatives) h += '#extension GL_OES_standard_derivatives : enable\n';
    h += frag && !v2
      ? '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n'
      : 'precision highp float;\n';
    if (v2) h += 'precision highp sampler2D;\n#define GL2 1\n#define TEX texture\n';
    else h += '#define TEX texture2D\n';
    if (frag) h += v2 ? '#define VAR in\nout vec4 fragColor;\n#define FRAG fragColor\n' : '#define VAR varying\n#define FRAG gl_FragColor\n';
    else h += v2 ? '#define IN in\n#define VAR out\n' : '#define IN attribute\n#define VAR varying\n';
    return h + '#define PI 3.14159265\n#define TAU 6.2831853\n';
  };

  X.prog = (vs, fs, defs = '') => {
    const mk = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
        throw new Error('Shader compile: ' + gl.getShaderInfoLog(s));
      }
      return s;
    };
    const p = gl.createProgram();
    const a = mk(gl.VERTEX_SHADER, head(false) + defs + vs);
    const b = mk(gl.FRAGMENT_SHADER, head(true) + defs + fs);
    gl.attachShader(p, a);
    gl.attachShader(p, b);
    gl.bindAttribLocation(p, 0, 'aP');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error('Program link: ' + gl.getProgramInfoLog(p));
    }
    gl.deleteShader(a);
    gl.deleteShader(b);
    const U = {};
    const A = {};
    const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < nu; i++) {
      const f = gl.getActiveUniform(p, i);
      U[f.name.replace(/\[0\]$/, '')] = { l: gl.getUniformLocation(p, f.name), t: f.type };
    }
    for (let i = 0; i < na; i++) {
      const f = gl.getActiveAttrib(p, i);
      A[f.name] = gl.getAttribLocation(p, f.name);
    }
    return { p, U, A };
  };

  let units = 0;
  X.use = (P) => { gl.useProgram(P.p); units = 0; X.cur = P; };
  X.set = (o, P = X.cur) => {
    for (const k in o) {
      const u = P.U[k];
      if (!u) continue;
      const v = o[k];
      switch (u.t) {
        case gl.FLOAT: gl.uniform1f(u.l, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break;
        case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.l, false, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break;
        default: gl.uniform1i(u.l, v);
      }
    }
  };
  X.tex = (name, t, target = gl.TEXTURE_2D, P = X.cur) => {
    const u = P.U[name];
    if (!u) return;
    gl.activeTexture(gl.TEXTURE0 + units);
    gl.bindTexture(target, t);
    gl.uniform1i(u.l, units);
    units++;
  };

  let live = [];
  X.attrs = (list, P = X.cur) => {
    for (const l of live) {
      gl.disableVertexAttribArray(l);
      if (X.inst) X.inst.div(l, 0);
    }
    live = [];
    for (const [buf, name, size, stride = 0, off = 0, div = 0] of list) {
      const l = P.A[name];
      if (l === undefined || l < 0) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, off);
      if (X.inst) X.inst.div(l, div);
      live.push(l);
    }
  };
  X.buf = (data, usage = gl.STATIC_DRAW, target = gl.ARRAY_BUFFER) => {
    const b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, usage);
    return b;
  };
  X.tri = X.buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
  X.full = () => { X.attrs([[X.tri, 'aP', 2]]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  X.texture = (w, h, kind, { filter = 'linear', wrap = 'clamp', data = null } = {}) => {
    const f = X.F[kind];
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    const lin = filter === 'linear' && f.lin;
    const pot = (w & (w - 1)) === 0 && (h & (h - 1)) === 0;
    const rep = wrap === 'repeat' && (v2 || pot);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lin ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, f.i, w, h, 0, gl.RGBA, f.t, data);
    return t;
  };
  X.rt = (w, h, kind, opt = {}) => {
    w = Math.max(1, w | 0);
    h = Math.max(1, h | 0);
    const t = X.texture(w, h, kind, opt);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let db = null;
    if (opt.depth) {
      db = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, db);
      gl.renderbufferStorage(gl.RENDERBUFFER, v2 ? gl.DEPTH_COMPONENT24 : gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db);
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('Framebuffer incomplete (' + kind + ')');
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return {
      t, fb, db, w, h, kind,
      free() {
        gl.deleteTexture(t);
        gl.deleteFramebuffer(fb);
        if (db) gl.deleteRenderbuffer(db);
      },
    };
  };
  X.bindRT = (r) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.fb : null);
    if (r) gl.viewport(0, 0, r.w, r.h);
    else gl.viewport(0, 0, canvas.width, canvas.height);
  };
  X.reset = () => {
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);
    gl.depthMask(true);
    gl.colorMask(true, true, true, true);
  };
  return X;
}

const FSV = 'IN vec2 aP;VAR vec2 vUv;void main(){vUv=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}';
const GLSL_HASH = `
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;

function Post(X, opt = {}) {
  const K = X.hdr;
  const dofOn = !!opt.dof;
  const DOWN = `uniform sampler2D uS;uniform vec2 uTx;uniform float uThr;VAR vec2 vUv;
vec3 s(vec2 o){return TEX(uS,vUv+o*uTx).rgb;}
void main(){vec3 c=s(vec2(0.))*.125+(s(vec2(-1.,1.))+s(vec2(1.,1.))+s(vec2(-1.,-1.))+s(vec2(1.,-1.)))*.125
+(s(vec2(-2.,2.))+s(vec2(2.,2.))+s(vec2(-2.,-2.))+s(vec2(2.,-2.)))*.03125+(s(vec2(0.,2.))+s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.)))*.0625;
#ifdef PRE
float b=max(c.r,max(c.g,c.b));c*=max(b-uThr,0.)/max(b,1e-4);c=min(c,vec3(48.));
#endif
FRAG=vec4(c,1.);}`;
  const UP = `uniform sampler2D uS,uB;uniform vec2 uTx;uniform float uR;VAR vec2 vUv;
vec3 s(vec2 o){return TEX(uS,vUv+o*uTx).rgb;}
void main(){vec3 c=s(vec2(0.))*4.+(s(vec2(-1.,0.))+s(vec2(1.,0.))+s(vec2(0.,-1.))+s(vec2(0.,1.)))*2.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.));
FRAG=vec4(TEX(uB,vUv).rgb+c*(uR/16.),1.);}`;
  const DOF = `uniform sampler2D uS;uniform vec2 uTx;uniform float uR;VAR vec2 vUv;
void main(){vec4 c0=TEX(uS,vUv);vec3 a=c0.rgb;float w=1.;
for(int i=0;i<NTAP;i++){float f=float(i)+.5;float r=sqrt(f/float(NTAP));float an=f*2.39996;vec2 o=vec2(cos(an),sin(an))*r;
vec4 s=TEX(uS,vUv+o*uR*uTx);float k=smoothstep(r-.2,r+.05,s.a);a+=s.rgb*k;w+=k;}
FRAG=vec4(a/w,c0.a);}`;
  const COMP = GLSL_HASH + `uniform sampler2D uS,uBl,uD;uniform vec2 uRes;uniform float uT,uExp,uBK,uCA,uGr,uVig,uSat,uDofK,uHue;uniform vec3 uLift,uGain;VAR vec2 vUv;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 sc(vec2 uv){vec4 s=TEX(uS,uv);
#ifdef DOF
vec4 d=TEX(uD,uv);s.rgb=mix(s.rgb,d.rgb,smoothstep(.03,.4,d.a)*uDofK);
#endif
return s.rgb;}
vec3 hue(vec3 c,float a){vec3 k=vec3(.57735);float ca=cos(a),sa=sin(a);return c*ca+cross(k,c)*sa+k*dot(k,c)*(1.-ca);}
void main(){vec2 d=vUv-.5;vec2 o=d*dot(d,d)*uCA;
vec3 c=vec3(sc(vUv-o).r,sc(vUv).g,sc(vUv+o).b)+TEX(uBl,vUv).rgb*uBK;
c=hue(c,uHue);c=aces(c*uExp);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);
c=c*uGain+uLift*(1.-c)*(1.-l);
vec2 q=d*vec2(uRes.x/uRes.y,1.);q/=max(1.,uRes.x/uRes.y);
c*=1.-uVig*smoothstep(.25,.95,length(q)*1.35);
c=pow(max(c,0.),vec3(1./2.2));
float g=h12(gl_FragCoord.xy+fract(uT*7.31)*vec2(311.,173.))-.5;c+=g*uGr*(1.-.5*l);
c+=(h12(gl_FragCoord.yx*1.37+fract(uT)*97.)-.5)/255.;
FRAG=vec4(c,1.);}`;

  const NTAP = LOWMEM ? 10 : MOBILE ? 16 : 28;
  const P = {
    pre: X.prog(FSV, DOWN, '#define PRE\n'),
    down: X.prog(FSV, DOWN),
    up: X.prog(FSV, UP),
    comp: X.prog(FSV, COMP, dofOn ? '#define DOF\n' : ''),
    dof: dofOn ? X.prog(FSV, DOF, '#define NTAP ' + NTAP + '\n') : null,
  };
  const S = { scene: null, dof: null, d: [], u: [], cw: 1, ch: 1, sw: 1, sh: 1 };
  S.resize = (cw, ch, scale, depth = false) => {
    S.free();
    S.cw = cw;
    S.ch = ch;
    S.sw = Math.max(16, Math.round(cw * scale));
    S.sh = Math.max(16, Math.round(ch * scale));
    S.scene = X.rt(S.sw, S.sh, K, { depth });
    if (dofOn) S.dof = X.rt(S.sw >> 1, S.sh >> 1, K);
    let w = S.sw >> 1;
    let h = S.sh >> 1;
    const L = Math.max(1, Math.min(LOWMEM ? 4 : MOBILE ? 5 : 6, Math.floor(Math.log2(Math.max(2, Math.min(w, h)))) - 2));
    for (let i = 0; i < L; i++) {
      S.d.push(X.rt(w, h, K));
      S.u.push(X.rt(w, h, K));
      w = Math.max(1, w >> 1);
      h = Math.max(1, h >> 1);
    }
  };
  S.free = () => {
    for (const r of [S.scene, S.dof, ...S.d, ...S.u]) if (r) r.free();
    S.scene = S.dof = null;
    S.d = [];
    S.u = [];
  };
  S.begin = () => { X.bindRT(S.scene); };
  S.run = (p, t) => {
    X.reset();
    if (dofOn) {
      X.bindRT(S.dof);
      X.use(P.dof);
      X.tex('uS', S.scene.t);
      X.set({ uTx: [1 / S.sw, 1 / S.sh], uR: ((p.dofR || 10) * S.sw) / 1280 * (MOBILE ? 1.6 : 1) });
      X.full();
    }
    const L = S.d.length;
    X.bindRT(S.d[0]);
    X.use(P.pre);
    X.tex('uS', S.scene.t);
    X.set({ uTx: [1 / S.sw, 1 / S.sh], uThr: p.thr == null ? 1 : p.thr });
    X.full();
    for (let i = 1; i < L; i++) {
      X.bindRT(S.d[i]);
      X.use(P.down);
      X.tex('uS', S.d[i - 1].t);
      X.set({ uTx: [1 / S.d[i - 1].w, 1 / S.d[i - 1].h], uThr: 0 });
      X.full();
    }
    let src = S.d[L - 1];
    for (let i = L - 2; i >= 0; i--) {
      X.bindRT(S.u[i]);
      X.use(P.up);
      X.tex('uS', src.t);
      X.tex('uB', S.d[i].t);
      X.set({ uTx: [1 / src.w, 1 / src.h], uR: p.spread || 1 });
      X.full();
      src = S.u[i];
    }
    X.bindRT(null);
    X.use(P.comp);
    X.tex('uS', S.scene.t);
    X.tex('uBl', src.t);
    if (dofOn) X.tex('uD', S.dof.t);
    X.set({
      uRes: [S.cw, S.ch],
      uT: t,
      uHue: 0,
      uExp: p.exp || 1,
      uBK: p.bloom == null ? 0.6 : p.bloom,
      uCA: p.ca == null ? 0.012 : p.ca,
      uGr: p.grain == null ? 0.035 : p.grain,
      uVig: p.vig == null ? 0.35 : p.vig,
      uSat: p.sat == null ? 1 : p.sat,
      uLift: p.lift || [0, 0, 0],
      uGain: p.gain || [1, 1, 1],
      uDofK: p.dofK == null ? 1 : p.dofK,
    });
    X.full();
  };
  return S;
}

class Gov {
  constructor(start, min, max) {
    this.cap = false;
    this.s = start;
    this.min = min;
    this.max = max;
    this.ema = 16.7;
    this.t = 0;
    this.cool = 0;
    this.bad = 0;
    this.good = 0;
  }
  reset() { this.t = 0; this.bad = this.good = 0; this.ema = 16.7; this.cool = 0; }
  tick(ms) {
    this.t += ms;
    this.ema += (Math.min(ms, 120) - this.ema) * 0.08;
    if (this.t < 1500) return false;
    if (this.cool > 0) { this.cool -= ms; return false; }
    const hi = this.cap ? 40 : 22.0;
    const lo = this.cap ? -1 : 13.0;
    if (this.ema > hi) { this.bad += ms; this.good = 0; }
    else if (this.ema < lo) { this.good += ms; this.bad = 0; }
    else { this.good = 0; this.bad = Math.max(0, this.bad - ms * 0.5); }
    if (this.bad > 500 && this.s > this.min + 1e-3) { this.s = Math.max(this.min, this.s * 0.92); this.bad = 0; this.cool = 900; return true; }
    if (this.good > 4000 && this.s < this.max - 1e-3) { this.s = Math.min(this.max, this.s * 1.08); this.good = 0; this.cool = 1500; return true; }
    return false;
  }
}

function attachPointer(el, h) {
  let id = null;
  let pl = null;
  const pos = (e) => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height, t: performance.now() };
  };
  el.addEventListener('pointerdown', (e) => {
    // Never hijack clicks on links, buttons, or the hero name bird perch
    if (e.target.closest('a, button, #heroName')) return;
    if (id !== null) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    id = e.pointerId;
    const p = pos(e);
    pl = p;
    h.down && h.down(p, e);
  });
  el.addEventListener('pointermove', (e) => {
    const p = pos(e);
    if (e.pointerId !== id) {
      if (e.pointerType === 'mouse') h.hover && h.hover(p);
      return;
    }
    h.move && h.move(p, pl, e);
    pl = p;
  });
  const end = (e, cancel) => {
    if (e.pointerId !== id) return;
    id = null;
    h.up && h.up(pos(e), cancel);
  };
  el.addEventListener('pointerup', (e) => end(e, false));
  el.addEventListener('pointercancel', (e) => end(e, true));
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && id === null) h.hover && h.hover(null); });
}

function createFallback2D(canvas, heroSection) {
  const c = document.createElement('canvas');
  c.className = canvas.className;
  c.id = canvas.id;
  c.setAttribute('aria-hidden', 'true');
  canvas.replaceWith(c);
  const ctx = c.getContext('2d');
  const pal = ['#e8c27a', '#ff8a3d', '#b98a4a', '#f4ece1'];
  let W = 1;
  let H = 1;
  let P = [];
  let q = null;
  attachPointer(heroSection, { down: (p) => { q = p; }, move: (p) => { q = p; }, up: () => { q = null; } });
  return {
    gov: null,
    resize(w, h) {
      const dpr = getDpr();
      W = w;
      H = h;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      P = Array.from({ length: Math.min(260, Math.round((w * h) / 3600)) }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: 0,
        vy: 0,
        c: pal[i % pal.length],
        r: Math.random() * 1.6 + 0.5,
      }));
    },
    frame(dt, t) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(13, 11, 10, 0.24)';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of P) {
        const a = Math.sin(p.x * 0.004 + t * 0.3) * Math.cos(p.y * 0.005 - t * 0.2) * TAU;
        p.vx += Math.cos(a) * 0.05;
        p.vy += Math.sin(a) * 0.05;
        if (q) {
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const d = Math.hypot(dx, dy) + 1;
          if (d < 160) { p.vx += (dx / d) * 0.35; p.vy += (dy / d) * 0.35; }
        }
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.x = (p.x + p.vx + W) % W;
        p.y = (p.y + p.vy + H) % H;
        ctx.fillStyle = p.c;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    morph() {},
  };
}

function createTesseractCore(canvas, heroSection) {
  const X = GLX(canvas);
  const gl = X.gl;
  if (!X.inst) throw new Error('instancing unavailable');
  const post = Post(X, { dof: false });

  // Exact 4D regular polychora (golden ratio coordinates)
  const PHI = (1 + Math.sqrt(5)) / 2;
  const S5 = Math.sqrt(5);
  const perms = (a) => {
    const out = [];
    const rec = (arr, l) => {
      if (l === 4) { out.push(arr.slice()); return; }
      for (let i = l; i < 4; i++) {
        [arr[l], arr[i]] = [arr[i], arr[l]];
        rec(arr, l + 1);
        [arr[l], arr[i]] = [arr[i], arr[l]];
      }
    };
    rec(a.slice(), 0);
    return out;
  };
  const parity = (p) => {
    let s = 0;
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (p[i] > p[j]) s++;
    return s % 2;
  };
  const evenPerms = (a) => perms([0, 1, 2, 3]).filter((p) => !parity(p)).map((p) => p.map((i) => a[i]));
  const signs = (v) => {
    let out = [v.slice()];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(v[i]) < 1e-12) continue;
      out = out.flatMap((w) => {
        const n = w.slice();
        n[i] = -n[i];
        return [w, n];
      });
    }
    return out;
  };
  const all = (base, even) => (even ? evenPerms(base) : perms(base)).flatMap(signs);

  function poly(k) {
    let V = [];
    if (k === 0) {
      V = [
        ...all([0, 0, 2, 2]),
        ...all([1, 1, 1, S5]),
        ...all([PHI ** -2, PHI, PHI, PHI]),
        ...all([1 / PHI, 1 / PHI, 1 / PHI, PHI * PHI]),
        ...all([0, PHI ** -2, 1, PHI * PHI], true),
        ...all([0, 1 / PHI, PHI, S5], true),
        ...all([1 / PHI, 1, PHI, 2], true),
      ];
    } else if (k === 1) {
      V = [...all([1, 0, 0, 0]), ...all([0.5, 0.5, 0.5, 0.5]), ...all([PHI / 2, 0.5, 1 / (2 * PHI), 0], true)];
    } else if (k === 2) {
      V = all([1, 1, 0, 0]);
    } else if (k === 3) {
      V = signs([0.5, 0.5, 0.5, 0.5]);
    } else if (k === 4) {
      V = all([1, 0, 0, 0]);
    } else {
      const b = [
        [1, -1, 0, 0, 0],
        [1, 1, -2, 0, 0],
        [1, 1, 1, -3, 0],
        [1, 1, 1, 1, -4],
      ].map((v) => {
        const l = Math.hypot(...v);
        return v.map((x) => x / l);
      });
      for (let i = 0; i < 5; i++) {
        const e = [0, 0, 0, 0, 0];
        e[i] = 1;
        V.push(b.map((bv) => bv.reduce((s, x, j) => s + x * (e[j] - 0.2), 0)));
      }
    }
    const seen = new Map();
    for (const v of V) {
      const l = Math.hypot(...v);
      const u = v.map((x) => x / l);
      const key = u.map((x) => Math.round(x * 1e5)).join(',');
      if (!seen.has(key)) seen.set(key, u);
    }
    V = [...seen.values()];
    let md = 9;
    for (let j = 1; j < V.length; j++) {
      const d = Math.hypot(...V[0].map((x, i) => x - V[j][i]));
      if (d > 1e-6 && d < md) md = d;
    }
    const E = [];
    for (let i = 0; i < V.length; i++) {
      for (let j = i + 1; j < V.length; j++) {
        const d = Math.hypot(...V[i].map((x, q) => x - V[j][q]));
        if (Math.abs(d - md) < 1e-4) E.push([i, j]);
      }
    }
    return { V, E, ang: 2 * Math.asin(md / 2) };
  }

  // Zero-dash labels for all 6 regular 4D forms
  const FORMS = [
    ['120 Cell', '120 dodecahedral cells'],
    ['600 Cell', '600 tetrahedral cells'],
    ['24 Cell', '24 octahedral cells'],
    ['Tesseract', '8 cubic cells'],
    ['16 Cell', '16 tetrahedral cells'],
    ['5 Cell', '5 tetrahedral cells'],
  ];
  const cache = [];
  function load(k) {
    if (!cache[k]) {
      const p = poly(k);
      const ib = new Float32Array(p.E.length * 8);
      const jb = new Float32Array(p.V.length * 4);
      p.E.forEach(([a, b], i) => {
        ib.set(p.V[a], i * 8);
        ib.set(p.V[b], i * 8 + 4);
      });
      p.V.forEach((v, i) => jb.set(v, i * 4));
      cache[k] = { nE: p.E.length, nV: p.V.length, eb: X.buf(ib), vb: X.buf(jb), rad: 0.011 + 0.028 * p.ang };
    }
    const c = cache[k];
    canvas.dataset.form = FORMS[k][0];
    return c;
  }

  // Crisp instanced tube & vertex sphere templates
  const SEG = LOWQ ? 12 : MOBILE ? 14 : 20;
  const SIDES = LOWQ ? 6 : MOBILE ? 8 : 10;
  const tv = [];
  const ti = [];
  for (let s = 0; s <= SEG; s++) for (let a = 0; a <= SIDES; a++) tv.push(s / SEG, (a / SIDES) * TAU);
  for (let s = 0; s < SEG; s++) {
    for (let a = 0; a < SIDES; a++) {
      const i0 = s * (SIDES + 1) + a;
      const i1 = i0 + SIDES + 1;
      ti.push(i0, i1, i0 + 1, i0 + 1, i1, i1 + 1);
    }
  }
  const tubeV = X.buf(new Float32Array(tv));
  const tubeI = X.buf(new Uint16Array(ti), gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER);
  const tubeN = ti.length;

  let sv = [];
  let sf = [];
  {
    const t = (1 + Math.sqrt(5)) / 2;
    sv = [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
      [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
      [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
    ].map(V3.norm);
    sf = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
      [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
      [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
    ];
    const m = new Map();
    const nf = [];
    const mid = (a, b) => {
      const key = a < b ? a + '_' + b : b + '_' + a;
      if (!m.has(key)) { m.set(key, sv.length); sv.push(V3.norm(V3.lerp(sv[a], sv[b], 0.5))); }
      return m.get(key);
    };
    for (const [a, b, c] of sf) {
      const ab = mid(a, b);
      const bc = mid(b, c);
      const ca = mid(c, a);
      nf.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    sf = nf;
  }
  const ballV = X.buf(new Float32Array(sv.flat()));
  const ballI = X.buf(new Uint16Array(sf.flat()), gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER);
  const ballN = sf.length * 3;

  // Exact stereographic 4D projection & metallic gold/copper shader
  const PROJ = `uniform mat4 uR4,uVP;uniform float uRad,uCut,uScale;VAR vec3 vW,vN;VAR float vQ;
vec3 pr(vec4 q){return q.xyz/max(1.-q.w,.015);}
float taperAt(vec3 P){return 1.-smoothstep(uCut*.5,uCut,length(P));}`;
  const TUBE_V = PROJ + `IN vec2 aT;IN vec4 aA,aB;
vec4 sl(float t,float om,float so){return (sin((1.-t)*om)*aA+sin(t*om)*aB)/so;}
void main(){float om=acos(clamp(dot(aA,aB),-1.,1.)),so=max(sin(om),1e-4);float t=aT.x;
vec4 q=uR4*sl(t,om,so);vec3 P=pr(q);
vec3 Pa=pr(uR4*sl(max(t-.03,0.),om,so)),Pb=pr(uR4*sl(min(t+.03,1.),om,so));vec3 T=normalize(Pb-Pa+vec3(1e-6,0.,0.));
vec3 P0=pr(uR4*aA),P1=pr(uR4*aB),Pm=pr(uR4*sl(.5,om,so));vec3 B=cross(Pm-P0,P1-P0);
if(dot(B,B)<1e-10)B=cross(T,abs(T.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.));
vec3 N=normalize(cross(B,T));B=normalize(cross(T,N));
float lam=1./max(1.-q.w,.015);vec3 nr=cos(aT.y)*N+sin(aT.y)*B;
float r=uRad*lam*taperAt(P)*uScale;vW=P+nr*r;vN=nr;vQ=q.w;gl_Position=uVP*vec4(vW,1.);}`;
  const BALL_V = PROJ + `IN vec3 aS;IN vec4 aC;
void main(){vec4 q=uR4*aC;float lam=1./max(1.-q.w,.015);vec3 P=q.xyz*lam;float r=uRad*1.75*lam*taperAt(P)*uScale;
vW=P+aS*r;vN=aS;vQ=q.w;gl_Position=uVP*vec4(vW,1.);}`;
  const SHADE = `uniform vec3 uCam;uniform float uFoc,uDk,uKind,uFogS;VAR vec3 vW,vN;VAR float vQ;
vec3 env(vec3 r){vec3 c=vec3(.004,.0032,.0026)+vec3(.024,.019,.015)*smoothstep(-.4,.8,r.y);
c+=vec3(1.25,1.18,1.08)*smoothstep(.7,.86,r.y)*smoothstep(.7,.3,abs(r.x));
c+=vec3(1.15,.78,.46)*smoothstep(.93,.985,dot(r,normalize(vec3(-1.,.28,.35))));
c+=vec3(.42,.5,.7)*smoothstep(.93,.985,dot(r,normalize(vec3(1.,.12,-.25))));
c+=vec3(.32,.21,.13)*smoothstep(.97,.996,dot(r,normalize(vec3(.2,-.1,1.))));
c+=vec3(.04,.03,.022)*smoothstep(0.,-.6,r.y);return c;}
void main(){vec3 N=normalize(vN),V=normalize(uCam-vW);if(dot(N,V)<0.)N=-N;float NV=max(dot(N,V),0.);
vec3 F0=uKind<.5?mix(vec3(1.,.8,.46),vec3(.98,.54,.36),smoothstep(-.7,.85,vQ)):vec3(.93,.91,.88);
vec3 F=F0+(1.-F0)*pow(1.-NV,5.);vec3 R=reflect(-V,N);vec3 col=env(R)*F;
vec3 L=normalize(vec3(-.45,.8,.5)),H=normalize(L+V);float NH=max(dot(N,H),0.),a2=.03;float D=a2/(PI*pow(NH*NH*(a2-1.)+1.,2.));
col+=F*D*max(dot(N,L),0.)*.45;
float z=length(uCam-vW);col*=exp(-max(z-uFogS,0.)*.11);
FRAG=vec4(col,clamp(abs(z-uFoc)*uDk,0.,1.));}`;
  const BG = `uniform vec2 uRes,uC;VAR vec2 vUv;void main(){vec2 p=(vUv-uC)*vec2(uRes.x/uRes.y,1.);float r=length(p);
vec3 c=vec3(.0042,.0034,.0030)+vec3(.028,.018,.011)*exp(-r*r*2.6)+vec3(.008,.005,.003)*exp(-r*r*.55);FRAG=vec4(c,1.);}`;

  const P = { tube: X.prog(TUBE_V, SHADE), ball: X.prog(BALL_V, SHADE), bg: X.prog(FSV, BG) };

  const R4 = M4.id();
  const rot = (i, j, a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let col = 0; col < 4; col++) {
      const ri = R4[col * 4 + i];
      const rj = R4[col * 4 + j];
      R4[col * 4 + i] = c * ri - s * rj;
      R4[col * 4 + j] = s * ri + c * rj;
    }
  };
  const ortho = () => {
    for (let r = 0; r < 4; r++) {
      for (let k = 0; k < r; k++) {
        let d = 0;
        for (let c = 0; c < 4; c++) d += R4[c * 4 + r] * R4[c * 4 + k];
        for (let c = 0; c < 4; c++) R4[c * 4 + r] -= d * R4[c * 4 + k];
      }
      let l = 0;
      for (let c = 0; c < 4; c++) l += R4[c * 4 + r] ** 2;
      l = Math.sqrt(l);
      for (let c = 0; c < 4; c++) R4[c * 4 + r] /= l;
    }
  };
  rot(0, 3, 0.6);
  rot(1, 2, 0.4);
  rot(2, 3, 0.3);

  let form = 0;
  let cur = load(0);
  let scale = 0;
  let scaleT = 1;
  let pending = -1;
  let vxw = 0;
  let vyw = 0;
  let dragging = false;
  let frames = 0;
  let hx = 0;
  let hy = 0;
  let hxs = 0;
  let hys = 0;

  let morphTimer = 0;
  const MORPH_INTERVAL = 3.5;

  // Drag to rotate only (manual click/tap morphing disabled)
  attachPointer(heroSection, {
    down() { dragging = true; },
    move(p, l) {
      const dt = Math.max(0.008, (p.t - l.t) / 1000);
      const dx = (p.x - l.x) * 0.0065;
      const dy = (p.y - l.y) * 0.0065;
      rot(0, 3, dx);
      vxw = dx / dt;
      if (!COARSE) { rot(1, 3, dy); vyw = dy / dt; }
    },
    up() { dragging = false; },
    hover(p) { hx = p ? p.x / p.w - 0.5 : 0; hy = p ? p.y / p.h - 0.5 : 0; },
  });

  // Lock quality governor high: native 1.0 start on desktop & mobile, strict 0.85 minimum floor
  const gov = new Gov(1.0, 0.85, 1.0);
  let cssW = 1;
  let cssH = 1;
  let cw = 1;
  let ch = 1;
  function applyScale() { post.resize(cw, ch, gov.s, true); }

  return {
    gov,
    resetMorphTimer() { morphTimer = 0; },
    resize(w, h) {
      const dpr = getDpr();
      cssW = w;
      cssH = h;
      cw = Math.max(2, Math.round(w * dpr));
      ch = Math.max(2, Math.round(h * dpr));
      canvas.width = cw;
      canvas.height = ch;
      applyScale();
    },
    rescale: applyScale,
    frame(dt, t) {
      frames++;
      if (!dragging) {
        rot(0, 3, (0.15 + vxw) * dt);
        rot(1, 3, vyw * dt);
        vxw *= Math.exp(-dt * 1.6);
        vyw *= Math.exp(-dt * 1.6);
      }
      rot(1, 2, 0.045 * dt);
      rot(2, 3, 0.06 * dt);
      if (frames % 90 === 0) ortho();

      // Automatic 3.5-second polytope morph cycle (paused cleanly when Hero is off-screen or hidden)
      if (pending < 0 && scaleT > 0.5 && scale > 0.94) {
        morphTimer += dt;
        if (morphTimer >= MORPH_INTERVAL) {
          morphTimer = 0;
          pending = (form + 1) % FORMS.length;
          scaleT = 0;
        }
      }

      scale = damp(scale, scaleT, scaleT > scale ? 3.2 : 9, dt);
      if (pending >= 0 && scale < 0.02) {
        form = pending;
        pending = -1;
        cur = load(form);
        scaleT = 1;
      }
      hxs = damp(hxs, hx, 2, dt);
      hys = damp(hys, hy, 2, dt);

      const asp = cssW / cssH;
      const portrait = asp < 0.95;
      const cut = 2.25;
      const D = portrait ? 10.6 : 8.6;
      const az = t * 0.05 + hxs * 0.5;
      const el = 0.22 + hys * 0.25;
      const eye = [Math.sin(az) * Math.cos(el) * D, Math.sin(el) * D, Math.cos(az) * Math.cos(el) * D];
      const fov = (portrait ? 42 : 32) * (PI / 180);
      const shiftX = WIDE() ? 0.34 : 0;
      const shiftY = portrait ? -0.18 : 0;
      const VP = M4.mul(M4.persp(fov, asp, 0.1, 80, shiftX, shiftY), M4.look(eye, [0, 0, 0], [0, 1, 0]));
      const pop = scaleT > 0 ? 1 + Math.sin(Math.min(1, scale) * PI) * 0.06 : 1;
      const radScale = MOBILE || portrait ? 1.18 : 1.05;
      const u = { uR4: R4, uVP: VP, uRad: cur.rad * radScale, uCut: cut, uScale: Math.max(0, scale) * pop, uCam: eye, uFoc: D, uDk: 0, uFogS: D - 1.5 };

      X.reset();
      post.begin();
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      X.use(P.bg);
      X.set({ uRes: [cssW, cssH], uC: [0.5 + shiftX * 0.32, 0.5 + shiftY * 0.3] });
      X.full();
      gl.enable(gl.DEPTH_TEST);

      X.use(P.tube);
      X.set(u);
      X.set({ uKind: 0 });
      X.attrs([[tubeV, 'aT', 2], [cur.eb, 'aA', 4, 32, 0, 1], [cur.eb, 'aB', 4, 32, 16, 1]]);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, tubeI);
      X.inst.el(gl.TRIANGLES, tubeN, gl.UNSIGNED_SHORT, 0, cur.nE);

      X.use(P.ball);
      X.set(u);
      X.set({ uKind: 1 });
      X.attrs([[ballV, 'aS', 3], [cur.vb, 'aC', 4, 16, 0, 1]]);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ballI);
      X.inst.el(gl.TRIANGLES, ballN, gl.UNSIGNED_SHORT, 0, cur.nV);

      X.attrs([]);
      gl.disable(gl.DEPTH_TEST);
      post.run(
        { exp: 0.96, bloom: 0.16, thr: 1.5, spread: 0.8, ca: 0, grain: 0.012, vig: 0.46, sat: 1.06, lift: [0.001, 0.0005, 0.0002], gain: [1.03, 1, 0.96], dofR: 0, dofK: 0 },
        t,
      );
    },
  };
}

export function initHeroTesseract() {
  const heroSection = document.getElementById('heroSection');
  const canvas = document.getElementById('heroTesseractCanvas');
  if (!heroSection || !canvas) return;

  let inst;
  try {
    inst = createTesseractCore(canvas, heroSection);
  } catch (err) {
    console.warn('Hero Tesseract falling back to 2D:', err?.message);
    inst = createFallback2D(canvas, heroSection);
  }

  let w = 0;
  let h = 0;
  let curDpr = 0;
  const fit = () => {
    const r = heroSection.getBoundingClientRect();
    const nw = Math.round(r.width);
    const nh = Math.round(r.height);
    const nd = getDpr();
    if (nw < 2 || nh < 2 || (nw === w && nh === h && nd === curDpr)) return;
    w = nw;
    h = nh;
    curDpr = nd;
    try {
      inst.resize(w, h);
    } catch (err) {
      inst = createFallback2D(document.getElementById('heroTesseractCanvas'), heroSection);
      inst.resize(w, h);
    }
  };
  fit();
  let rT = 0;
  const scheduleFit = () => {
    clearTimeout(rT);
    rT = window.setTimeout(fit, 100);
  };
  const ro = new ResizeObserver(scheduleFit);
  ro.observe(heroSection);
  window.addEventListener('resize', scheduleFit, { passive: true });

  // Strict GPU Pause whenever Hero scrolls out of view or tab is hidden!
  let visible = true;
  let rafId = 0;
  let last = performance.now();
  let lastDraw = 0;
  let slowT = 0;

  const loop = (now) => {
    if (!visible || document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);
    const slow = LOWMEM || slowT > 2500;
    if (slow && now - lastDraw < 27) return;
    lastDraw = now;
    const ms = Math.min(100, now - last);
    const dt = Math.min(0.05, ms / 1000);
    last = now;
    const t = now / 1000;

    if (inst.gov) inst.gov.cap = slow;
    try {
      inst.frame(dt, t);
    } catch (err) {
      inst = createFallback2D(document.getElementById('heroTesseractCanvas'), heroSection);
      inst.resize(w, h);
    }
    if (inst.gov && inst.gov.tick(ms) && inst.rescale) inst.rescale();
    if (inst.gov && inst.gov.s <= inst.gov.min + 1e-3 && inst.gov.ema > 26) slowT += ms;
    else slowT = Math.max(0, slowT - ms * 0.5);
  };

  const sync = () => {
    if (visible && !document.hidden) {
      if (!rafId) {
        last = performance.now();
        inst.gov?.reset?.();
        rafId = requestAnimationFrame(loop);
      }
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      last = performance.now();
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? false;
      sync();
    },
    { threshold: 0.01 },
  );
  io.observe(heroSection);
  document.addEventListener('visibilitychange', sync);
  sync();
}
