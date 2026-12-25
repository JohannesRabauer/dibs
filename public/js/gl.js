// A small 3D engine for this game: rounded solids drawn in batches, sun shadow, soft sky light, glass, text in the scene.
// Every solid is one of three meshes whose corner radius is set per copy, so thousands of parts need only a few draw calls.

// ---- maths: 3x4 matrices as [x-axis, y-axis, z-axis, position], taken from a ring so that nothing is thrown away each frame
const ring = Array.from({ length: 6000 }, () => new Float32Array(12)); let ringAt = 0;
const next = () => ring[ringAt = (ringAt + 1) % ring.length];
export const M = {
  at(x, y, z, s = 1) { const m = next(); m.fill(0); m[0] = m[4] = m[8] = s; m[9] = x; m[10] = y; m[11] = z; return m; },
  mul(a, b) { const m = next(); for (let c = 0; c < 4; c++) { const x = b[c * 3], y = b[c * 3 + 1], z = b[c * 3 + 2]; for (let r = 0; r < 3; r++) m[c * 3 + r] = a[r] * x + a[3 + r] * y + a[6 + r] * z + (c === 3 ? a[9 + r] : 0); } return m; },
  move(a, x, y, z) { const m = next(); m.set(a); for (let r = 0; r < 3; r++) m[9 + r] = a[r] * x + a[3 + r] * y + a[6 + r] * z + a[9 + r]; return m; },
  /** Turn around x, then y, then z of the joint itself. */
  turn(a, x, y = 0, z = 0) { let m = a; if (y) m = rot(m, 6, 0, y); if (x) m = rot(m, 3, 6, x); if (z) m = rot(m, 0, 3, z); return m; },
  scale(a, x, y = x, z = x) { const m = next(); m.set(a); for (let r = 0; r < 3; r++) { m[r] *= x; m[3 + r] *= y; m[6 + r] *= z; } return m; },
};
function rot(a, i, j, w) { const m = next(), c = Math.cos(w), s = Math.sin(w); m.set(a); for (let r = 0; r < 3; r++) { const p = a[i + r], q = a[j + r]; m[i + r] = p * c + q * s; m[j + r] = q * c - p * s; } return m; }
const mul4 = (a, b) => { const m = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) m[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return m; };
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function look(eye, to, up = [0, 1, 0]) { const z = norm(eye.map((v, i) => v - to[i])), x = norm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]); }
const persp = (f, a, n, r) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); };
const ortho = (w, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / w, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);

// ---- colours: written as hex, used as linear light
const cache = new Map();
export function rgb(hex) { let c = cache.get(hex); if (!c) { const n = parseInt(hex.slice(1), 16); c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2); cache.set(hex, c); } return c; }

// ---- meshes: core = corner of the inner body, n = direction from there to the surface
function boxMesh(steps) {
  const v = [], ix = [], n = steps.length;
  for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
    const base = v.length / 6;
    for (const [a, sa] of steps) for (const [b, sb] of steps) { const p = [0, 0, 0], c = [0, 0, 0]; p[ax] = sg; p[(ax + 1) % 3] = Math.tan(a * Math.PI / 4); p[(ax + 2) % 3] = Math.tan(b * Math.PI / 4); c[ax] = sg; c[(ax + 1) % 3] = sa; c[(ax + 2) % 3] = sb; v.push(...c, ...norm(p)); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const q = base + i * n + j, t = [q, q + n, q + n + 1, q, q + n + 1, q + 1]; ix.push(...(sg > 0 ? t : t.reverse())); }
  }
  return { v, ix };
}
const side = (list) => [...list.map((x) => [-x, -1]).reverse(), ...list.map((x) => [x, 1])];
function tubeMesh(seg, prof, loop) { // prof: [core radius, core y, normal out, normal y]
  const v = [], ix = [], n = prof.length;
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const [cr, cy, nr, ny] of prof) v.push(c * cr, cy, s * cr, c * nr, ny, s * nr); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < n - (loop ? 0 : 1); j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; ix.push(a, b, d, a, d, c); }
  return { v, ix };
}
const arc = (k) => { const p = [[0, -1, 0, -1]]; for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 + i / k * Math.PI / 2; p.push([1, -1, Math.cos(a), Math.sin(a)]); } for (let i = 0; i <= k; i++) { const a = i / k * Math.PI / 2; p.push([1, 1, Math.cos(a), Math.sin(a)]); } p.push([0, 1, 0, 1]); return p; };
const round = (k) => Array.from({ length: k }, (_, i) => { const a = i / k * Math.PI * 2; return [1, 0, Math.cos(a), Math.sin(a)]; });
/** Turns every triangle so that it faces outwards. */
function outward(m) { const at = (i) => { const o = i * 6; return [0, 1, 2].map((k) => m.v[o + k] * 0.7 + m.v[o + 3 + k] * 0.3); }; for (let i = 0; i < m.ix.length; i += 3) { const [a, b, c] = [m.ix[i], m.ix[i + 1], m.ix[i + 2]], p = at(a), q = at(b), r = at(c), f = cross(q.map((v, k) => v - p[k]), r.map((v, k) => v - p[k])), n = [0, 1, 2].map((k) => m.v[a * 6 + 3 + k] + m.v[b * 6 + 3 + k] + m.v[c * 6 + 3 + k]); if (dot(f, n) < 0) { m.ix[i + 1] = c; m.ix[i + 2] = b; } } return m; }
const MESHES = [boxMesh(side([0, 0.36, 0.7, 1])), boxMesh(side([0, 1])), tubeMesh(28, arc(2)), tubeMesh(12, arc(1)), tubeMesh(30, round(8), true)].map(outward);
export const BOX = 0, CYL = 2, RING = 4;
const F = 24; // numbers per copy

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aCore; layout(location=1) in vec3 aN;
layout(location=2) in vec3 mx; layout(location=3) in vec3 my; layout(location=4) in vec3 mz; layout(location=5) in vec3 mp;
layout(location=6) in vec4 aSize; layout(location=7) in vec4 aColor; layout(location=8) in vec4 aMat;
uniform mat4 uView, uSun; uniform vec2 uBend; uniform vec3 uEye;
out vec3 vN, vW; out vec4 vC, vS; out vec3 vM; out float vFar;
void main(){
  vec3 h=max(aSize.xyz-aSize.w,vec3(0.)); vec3 p=aCore*h+aN*aSize.w; vec3 n=aN;
  float k=mix(1.,aMat.x,clamp(p.y/max(aSize.y,.001)*.5+.5,0.,1.)); p.xz*=k; n.y+=(1.-aMat.x)*aSize.x/max(aSize.y,.001)*.5*(1.-abs(n.y));
  vec3 w=mx*p.x+my*p.y+mz*p.z+mp;
  vec3 s2=vec3(dot(mx,mx),dot(my,my),dot(mz,mz)); vN=normalize(mx*n.x/s2.x+my*n.y/s2.y+mz*n.z/s2.z);
  vS=uSun*vec4(w+vN*.03,1.); float z=max(0.,-w.z); w.xy+=uBend*z*z; vW=w; vC=aColor; vM=aMat.yzw; vFar=z;
  gl_Position=uView*vec4(w,1.);
}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN, vW; in vec4 vC, vS; in vec3 vM; in float vFar; out vec4 o;
uniform vec3 uEye, uSunDir, uSky, uSunCol; uniform sampler2DShadow uShadow; uniform float uTexel, uSoft, uTime;
float lit(){ vec3 q=vS.xyz*.5+.5; if(uSoft<0.||q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.; q.z-=.0012; float s=0.;
  if(uSoft<1.){ s=texture(uShadow,q)*4.; for(int i=0;i<4;i++) s+=texture(uShadow,q+vec3((float(i&1)-.5)*1.6,(float(i>>1)-.5)*1.6,0.)*uTexel); s/=8.; }
  else { for(int x=-1;x<2;x++) for(int y=-1;y<2;y++) s+=texture(uShadow,q+vec3(float(x),float(y),0.)*uTexel*1.35); s/=9.; }
  vec2 e=smoothstep(.0,.06,q.xy)*smoothstep(.0,.06,1.-q.xy); return mix(1.,s,e.x*e.y); }
void main(){
  vec3 n=normalize(vN), e=normalize(uEye-vW), c=vC.rgb; float d=dot(n,uSunDir), sh=d>-.1?lit():0.;
  float diff=smoothstep(-.12,1.,d)*sh, up=n.y*.5+.5;
  vec3 amb=mix(vec3(.30,.33,.46),vec3(.62,.74,.92),up); vec3 h=normalize(uSunDir+e);
  float gl=vM.x, spec=pow(max(dot(n,h),0.),mix(14.,110.,gl))*(.12+gl*1.5)*sh*step(0.,d), rim=pow(1.-max(dot(n,e),0.),3.);
  vec3 col=c*(amb*.62+uSunCol*diff)+spec*mix(vec3(1.),c,gl*.4)+rim*(.10+gl*.35)*uSky; col=mix(col,c*1.25,vM.y);
  col=min(col,vec3(1.)); float a=vC.a; if(a<.99) a=clamp(a+rim*.45,0.,1.);
  float f=smoothstep(34.,72.,vFar); col=mix(col,uSky,f); o=vec4(pow(col,vec3(1./2.2)),a*(a<.99?1.-f:1.));
}`;
const DS = `#version 300 es
precision mediump float; void main(){}`;
const TV = `#version 300 es
precision highp float; layout(location=0) in vec2 q; layout(location=1) in vec4 aP; layout(location=2) in vec4 aUV; layout(location=3) in vec4 aC;
uniform mat4 uView; uniform vec2 uBend; uniform float uTilt; out vec2 uv; out vec4 vC;
void main(){ vec3 w=aP.xyz+vec3(q.x*aP.w,q.y*aP.w*aUV.w/aUV.z,0.); float z=max(0.,-aP.z); w.xy+=uBend*z*z; uv=aUV.xy+vec2(q.x+.5,.5-q.y)*aUV.zw; vC=vec4(aC.rgb,aC.a*(1.-smoothstep(38.,58.,z))); gl_Position=uView*vec4(w,1.); }`;
const TF = `#version 300 es
precision mediump float; in vec2 uv; in vec4 vC; uniform sampler2D uTex; out vec4 o;
void main(){ vec4 t=texture(uTex,uv); float a=t.a*vC.a; if(a<.02) discard; o=vec4(mix(vec3(.10,.12,.22),vC.rgb,t.r/max(t.a,.01)),a); }`;

export function engine(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); const u = {}; return { p, u: (n) => u[n] ??= gl.getUniformLocation(p, n) }; };
  let solid, depth, text, vaos, buf, tex, glyphs = {}, sh = null, qvao, tbuf;
  const batches = MESHES.map(() => ({ d: new Float32Array(F * 256), n: 0 })), glass = MESHES.map(() => ({ d: new Float32Array(F * 32), n: 0 })), words = { d: new Float32Array(12 * 1200), n: 0 };
  function setup() {
    solid = prog(VS, FS); depth = prog(VS, DS); text = prog(TV, TF); buf = gl.createBuffer(); sh = null;
    vaos = MESHES.map((m) => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
      for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.ix), gl.STATIC_DRAW);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); let o = 0; [3, 3, 3, 3, 4, 4, 4].forEach((n, i) => { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, n, gl.FLOAT, false, F * 4, o * 4); gl.vertexAttribDivisor(2 + i, 1); o += n; });
      return { vao, ib, n: m.ix.length };
    });
    qvao = gl.createVertexArray(); gl.bindVertexArray(qvao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    tbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tbuf); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    gl.bindVertexArray(null); atlas();
  }
  /** Digits, signs and gate symbols: white with a dark edge (red channel = inside). */
  function atlas() {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), S = 128; g.font = '900 96px "Arial Black", "Roboto Black", Roboto, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineCap = 'round';
    [...'0123456789+-×÷.k!?SMGC'].forEach((ch, i) => {
      const x = (i % 8) * S, y = Math.floor(i / 8) * S; g.save(); g.translate(x + 64, y + 64);
      const draw = (stroke) => {
        g.lineWidth = stroke ? 22 : 0; g.strokeStyle = '#000'; g.fillStyle = '#fff'; const go = (p) => { if (stroke) g.stroke(p); else g.fill(p); };
        if (ch === 'S') go(new Path2D('M0-46L38-32V2Q36 32 0 48Q-36 32-38 2V-32Z'));
        else if (ch === 'M') go(new Path2D('M-38-40H-14V4A14 14 0 0 0 14 4V-40H38V6A38 38 0 0 1-38 6Z'));
        else if (ch === 'G') go(new Path2D('M0-48L40-4H18V44H-18V-4H-40Z'));
        else if (ch === 'C') { go(new Path2D('M-46 34L-46-26L-20-4L0-40L20-4L46-26L46 34Z')); }
        else { const t = ch === '-' ? '–' : ch; if (stroke) g.strokeText(t, 0, 35); else g.fillText(t, 0, 35); }
      };
      draw(true); draw(false); if (ch === 'M') { g.fillStyle = '#000'; g.fillRect(-42, -22, 32, 9); g.fillRect(10, -22, 32, 9); } const w = 'SMGC'.includes(ch) ? 0.95 : Math.min(1, g.measureText(ch === '-' ? '–' : ch).width / 100); g.restore();
      glyphs[ch] = [x / 1024, y / 1024, w];
    });
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  function shadowMap(size) {
    if (sh?.size === size) return; if (sh) { gl.deleteTexture(sh.t); gl.deleteFramebuffer(sh.f); } const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); sh = { t, f, size };
  }
  setup();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); self.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { setup(); self.lost = false; });
  const SUN = norm([-0.42, 1, 0.36]);
  const self = {
    lost: false, low: false, count: 0, quality: 2, bend: [0, 0], sky: '#a9dcf5', sun: 0.66,
    begin() { for (const b of batches) b.n = 0; for (const b of glass) b.n = 0; words.n = 0; },
    /** One solid. half sizes x,y,z; r = corner radius. taper = width of the top against the bottom. */
    put(mesh, m, x, y, z, r, color, o) {
      if (self.low && mesh < 4) mesh |= 1; const c = typeof color === 'string' ? rgb(color) : color, alpha = o?.alpha ?? 1, b = (alpha < 1 ? glass : batches)[mesh];
      if ((b.n + 1) * F > b.d.length) { const d = new Float32Array(b.d.length * 2); d.set(b.d); b.d = d; } const d = b.d, i = b.n++ * F; d.set(m, i);
      d[i + 12] = x; d[i + 13] = y; d[i + 14] = z; d[i + 15] = Math.min(r, x, mesh === RING ? r : y, z); const w = o?.flash ?? 0; d[i + 16] = c[0] + (1 - c[0]) * w; d[i + 17] = c[1] * (1 - w * 0.6); d[i + 18] = c[2] * (1 - w * 0.6); d[i + 19] = alpha;
      d[i + 20] = o?.taper ?? 1; d[i + 21] = o?.gloss ?? 0.15; d[i + 22] = o?.glow ?? 0; d[i + 23] = 0;
    },
    /** Text facing the runner, centred on x. Characters: 0-9 + - × ÷ . k ! ? and S M G C for symbols. */
    text(str, x, y, z, size, color = '#ffffff', alpha = 1) {
      let w = 0; for (const ch of str) w += glyphs[ch]?.[2] ?? 0; const c = rgb(color); let at = x - w * size * 0.5; for (const ch of str) { const g = glyphs[ch]; if (!g || words.n >= 1200) continue; const i = words.n++ * 12, d = words.d; at += g[2] * size * 0.5; d[i] = at; d[i + 1] = y; d[i + 2] = z; d[i + 3] = size * 1.28; d[i + 4] = g[0]; d[i + 5] = g[1]; d[i + 6] = d[i + 7] = 0.125; d[i + 8] = c[0] ** (1 / 2.2); d[i + 9] = c[1] ** (1 / 2.2); d[i + 10] = c[2] ** (1 / 2.2); d[i + 11] = alpha; at += g[2] * size * 0.5; }
    },
    resize(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } },
    /** Where a point of the scene is on the page, 0..1 */
    project(x, y, z) { const q = Math.max(0, -z); x += self.bend[0] * q * q; y += self.bend[1] * q * q; const v = self.vp, w = v[3] * x + v[7] * y + v[11] * z + v[15]; return [(v[0] * x + v[4] * y + v[8] * z + v[12]) / w * 0.5 + 0.5, 0.5 - (v[1] * x + v[5] * y + v[9] * z + v[13]) / w * 0.5]; },
    render(eye, to, fov, roll = 0) {
      if (self.lost) return; const W = canvas.width, H = canvas.height, view = mul4(persp(fov, W / H, 0.3, 110), look(eye, to, [Math.sin(roll), Math.cos(roll), 0])); self.vp = view;
      const c = [0, 0, -11], sun = mul4(ortho(self.quality ? 19 : 15, 1, 70), look(c.map((v, i) => v + SUN[i] * 34), c, [0, 0, -1])), size = [1024, 1536, 2048][self.quality];
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); self.count = 0;
      const upload = (list) => list.forEach((b, i) => { if (b.n) { gl.bindBuffer(gl.ARRAY_BUFFER, vaos[i].ib); gl.bufferData(gl.ARRAY_BUFFER, b.d.subarray(0, b.n * F), gl.DYNAMIC_DRAW); } });
      const draw = (list) => list.forEach((b, i) => { if (b.n) { gl.bindVertexArray(vaos[i].vao); gl.drawElementsInstanced(gl.TRIANGLES, vaos[i].n, gl.UNSIGNED_SHORT, 0, b.n); self.count += b.n; } });
      const common = (p) => { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('uView'), false, p === depth ? sun : view); gl.uniformMatrix4fv(p.u('uSun'), false, sun); gl.uniform2f(p.u('uBend'), ...(p === depth ? [0, 0] : self.bend)); };
      upload(batches); shadowMap(size); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sh.f); gl.viewport(0, 0, size, size); gl.clear(gl.DEPTH_BUFFER_BIT); common(depth); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); draw(batches); gl.disable(gl.POLYGON_OFFSET_FILL);
      const sky = rgb(self.sky), show = sky.map((v) => v ** (1 / 2.2)); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(...show, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      common(solid); gl.bindTexture(gl.TEXTURE_2D, sh.t); gl.uniform1i(solid.u('uShadow'), 0); gl.uniform3f(solid.u('uEye'), ...eye); gl.uniform3f(solid.u('uSunDir'), ...SUN); gl.uniform3f(solid.u('uSky'), ...sky); gl.uniform3f(solid.u('uSunCol'), self.sun, self.sun * 0.93, self.sun * 0.8); gl.uniform1f(solid.u('uTexel'), 1 / size); gl.uniform1f(solid.u('uSoft'), self.quality > 1 ? 1 : 0);
      draw(batches);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); upload(glass); draw(glass);
      if (words.n) { gl.useProgram(text.p); gl.uniformMatrix4fv(text.u('uView'), false, view); gl.uniform2f(text.u('uBend'), ...self.bend); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(text.u('uTex'), 0); gl.bindVertexArray(qvao); gl.bindBuffer(gl.ARRAY_BUFFER, tbuf); gl.bufferData(gl.ARRAY_BUFFER, words.d.subarray(0, words.n * 12), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, words.n); }
      gl.depthMask(true); gl.bindVertexArray(null);
    },
  };
  return self;
}
