// A small 3D engine for this game: rounded solids drawn in batches, sun shadow, soft sky light, glass, text in the scene.
// Two kinds of solids: rounded boxes, cylinders and rings, and "tubes" that bend smoothly over a joint and swell like muscle.
// All copies of a mesh are drawn in one call. Wood, fur, metal, cloth and so on are worked out in the shader, there are no image files.

// ---- maths: 3x4 matrices as [x-axis, y-axis, z-axis, position], taken from a ring so that nothing is thrown away each frame
const ring = Array.from({ length: 12000 }, () => new Float32Array(12)); let ringAt = 0;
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
/** Point of a joint in the scene. */
const spots = Array.from({ length: 6000 }, () => new Float32Array(3)); let spotAt = 0;
export function P(m, x, y, z) { const p = spots[spotAt = (spotAt + 1) % 6000]; for (let r = 0; r < 3; r++) p[r] = m[r] * x + m[3 + r] * y + m[6 + r] * z + m[9 + r]; return p; }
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
/** A limb: t along the bone (0..1), cap angle, position around. The shader bends and swells it. */
function limbMesh(around, along, caps) { const rows = [], v = [], ix = []; for (let i = 0; i <= caps; i++) rows.push([0, -Math.PI / 2 * (1 - i / caps)]); for (let i = 1; i < along; i++) rows.push([i / along, 0]); for (let i = 0; i <= caps; i++) rows.push([1, Math.PI / 2 * i / caps]); for (const [q, a] of rows) for (let i = 0; i <= around; i++) { const w = i / around * Math.PI * 2; v.push(q, a, 0, Math.cos(w), Math.sin(w), 0); } const n = around + 1; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < around; i++) { const a = j * n + i; ix.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } return { v, ix }; }
/** Turns every triangle so that it faces outwards. */
function outward(m) { const at = (i) => { const o = i * 6; return [0, 1, 2].map((k) => m.v[o + k] * 0.7 + m.v[o + 3 + k] * 0.3); }; for (let i = 0; i < m.ix.length; i += 3) { const [a, b, c] = [m.ix[i], m.ix[i + 1], m.ix[i + 2]], p = at(a), q = at(b), r = at(c), f = cross(q.map((v, k) => v - p[k]), r.map((v, k) => v - p[k])), n = [0, 1, 2].map((k) => m.v[a * 6 + 3 + k] + m.v[b * 6 + 3 + k] + m.v[c * 6 + 3 + k]); if (dot(f, n) < 0) { m.ix[i + 1] = c; m.ix[i + 2] = b; } } return m; }
const MESHES = [boxMesh(side([0, 0.36, 0.7, 1])), boxMesh(side([0, 1])), tubeMesh(28, arc(2)), tubeMesh(12, arc(1)), tubeMesh(30, round(8), true)].map(outward).concat([limbMesh(14, 12, 4), limbMesh(8, 6, 2)]);
export const BOX = 0, CYL = 2, RING = 4, TUBE = 5;
/** Surfaces, worked out in the shader. */
export const WOOD = 1, SPOTS = 2, STRIPES = 3, STEEL = 4, CLOTH = 5, HAZARD = 6, HALO = 7, FUR = 8, HOLO = 9, TILE = 10, SKIN = 11, LEATHER = 12, HAIR = 13, SCALES = 14;
const F = 24; // numbers per copy

const HEAD = `#version 300 es
precision highp float;
uniform mat4 uView, uSun; uniform vec2 uBend; out vec3 vN, vW, vL, vM; out vec4 vC, vS; out float vFar;
void finish(vec3 w,vec3 n){ vN=n; vS=uSun*vec4(w+n*.03,1.); float z=max(0.,-w.z); w.xy+=uBend*z*z; vW=w; vFar=z; gl_Position=uView*vec4(w,1.); }`;
const VS = HEAD + `
layout(location=0) in vec3 aCore; layout(location=1) in vec3 aN;
layout(location=2) in vec3 mx; layout(location=3) in vec3 my; layout(location=4) in vec3 mz; layout(location=5) in vec3 mp;
layout(location=6) in vec4 aSize; layout(location=7) in vec4 aColor; layout(location=8) in vec4 aMat;
void main(){
  vec3 h=max(aSize.xyz-aSize.w,vec3(0.)); vec3 p=aCore*h+aN*aSize.w; vec3 n=aN;
  float k=mix(1.,aMat.x,clamp(p.y/max(aSize.y,.001)*.5+.5,0.,1.)); p.xz*=k; n.y+=(1.-aMat.x)*aSize.x/max(aSize.y,.001)*.5*(1.-abs(n.y));
  vec3 s2=vec3(dot(mx,mx),dot(my,my),dot(mz,mz)); vL=aMat.w>6.5&&aMat.w<7.5||aMat.w>8.5&&aMat.w<10.5?p/max(aSize.xyz,vec3(.001)):p*sqrt(s2.x); vC=aColor; vM=aMat.yzw;
  finish(mx*p.x+my*p.y+mz*p.z+mp,normalize(mx*n.x/s2.x+my*n.y/s2.y+mz*n.z/s2.z));
}`;
const LS = HEAD + `
layout(location=0) in vec3 aT; layout(location=1) in vec3 aA;
layout(location=2) in vec4 q0; layout(location=3) in vec4 q1; layout(location=4) in vec4 q2; layout(location=5) in vec4 aColor; layout(location=6) in vec4 aMat; layout(location=7) in vec4 aSide;
void main(){
  float t=aT.x, bend=step(1.5,aMat.w), cap=aT.y>0.?fract(aMat.z+.001)/.4:aMat.w-2.*bend, w=mix(.2,.4999,bend); vec3 c,T;
  if(abs(t-.5)<w){ vec3 a=mix(q0.xyz,q1.xyz,1.-2.*w), b=mix(q1.xyz,q2.xyz,2.*w); float s=(t-.5+w)/(2.*w); c=mix(mix(a,q1.xyz,s),mix(q1.xyz,b,s),s); T=mix(q1.xyz-a,b-q1.xyz,s); }
  else if(t<.5){ c=mix(q0.xyz,q1.xyz,t*2.); T=q1.xyz-q0.xyz; } else { c=mix(q1.xyz,q2.xyz,t*2.-1.); T=q2.xyz-q1.xyz; }
  float len=length(q1.xyz-q0.xyz)+length(q2.xyz-q1.xyz); T=normalize(T+vec3(0.,1e-5,0.));
  float r=max(.0005,q0.w*(1.-t)*(1.-2.*t)+q1.w*4.*t*(1.-t)+q2.w*t*(2.*t-1.)), dr=q0.w*(4.*t-3.)+q1.w*(4.-8.*t)+q2.w*(4.*t-1.);
  vec3 X=normalize(aSide.xyz-T*dot(aSide.xyz,T)), Y=cross(T,X); float cs=cos(aT.y), sn=sin(aT.y), f=aSide.w;
  vec3 o=X*aA.x+Y*aA.y*f, n=normalize(X*aA.x*f+Y*aA.y+vec3(1e-6)); vec3 p=c+o*r*cs+T*sn*r*cap;
  n=aT.y==0.||cs>.999?normalize(n-T*dr/max(len,.001)):normalize(n*cs*max(cap,.05)+T*sn);
  vL=vec3(aA.x*r,t*len,aA.y*r); vC=aColor; vM=vec3(aMat.xy,floor(aMat.z+.001)); finish(p,n);
}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN, vW, vL, vM; in vec4 vC, vS; in float vFar; out vec4 o;
uniform vec3 uEye, uSunDir, uSky, uSunCol; uniform vec2 uBend; uniform sampler2DShadow uShadow; uniform float uTexel, uSoft, uTime, uFine;
float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ns(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float lit(){ vec3 q=vS.xyz*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.; q.z-=.0012; float s=0.;
  if(uSoft<1.){ s=texture(uShadow,q)*4.; for(int i=0;i<4;i++) s+=texture(uShadow,q+vec3((float(i&1)-.5)*1.6,(float(i>>1)-.5)*1.6,0.)*uTexel); s/=8.; }
  else { for(int x=-1;x<2;x++) for(int y=-1;y<2;y++) s+=texture(uShadow,q+vec3(float(x),float(y),0.)*uTexel*1.35); s/=9.; }
  vec2 e=smoothstep(.0,.06,q.xy)*smoothstep(.0,.06,1.-q.xy); return mix(1.,s,e.x*e.y); }
/** A bright studio around everything, so that metal has something to mirror. */
vec3 room(vec3 r){ vec3 c=mix(vec3(.55,.60,.70),vec3(.16,.19,.28),smoothstep(-.02,-.5,r.y)); c=mix(c,vec3(.42,.66,.92),smoothstep(0.,.7,r.y)); c+=vec3(1.5,1.45,1.3)*smoothstep(.72,.86,r.y)*smoothstep(-.5,-.1,r.x+r.z*.4); c+=vec3(.9)*smoothstep(.10,.0,abs(r.y-.22))*smoothstep(.1,.6,r.x); return c; }
void main(){
  vec3 n=normalize(vN), e=normalize(uEye-vW), c=vC.rgb; float gl=vM.x, a=vC.a, pat=floor(vM.z+.5), soft=0., warm=0.; vec3 L=vL;
  if(pat==7.){ float q=length(vL.xz); o=vec4(pow(c,vec3(1./2.2)),a*pow(max(0.,1.-q),1.6)); return; }
  if(pat>0.&&(uFine>0.||pat==6.||pat==9.||pat==10.)){
    if(pat==1.){ float g=ns(vec3(L.xz*26.,L.y*3.5)), k=ns(vec3(L.xz*90.,L.y*7.)); c*=.72+.42*g; c*=.88+.2*k; }
    else if(pat==2.){ float g=ns(L*13.+3.), k=ns(L*30.); c=mix(c,c*vec3(.24,.16,.13),smoothstep(.60,.66,g)*(.75+.25*k)); c*=.9+.16*k; soft=.5; }
    else if(pat==3.) c=mix(c,vec3(1.,.55,.05),step(.5,fract(L.y*14.)));
    else if(pat==4.){ float g=ns(vec3(L.x*60.,L.y*5.,L.z*60.)), k=ns(L*9.); c*=.90+.14*g; gl*=.86+.2*k; }
    else if(pat==5.){ vec2 q=vec2(atan(L.z,L.x)*8.,L.y*70.); float g=ns(L*6.), k=ns(L*vec3(110.,110.,110.)); c*=.86+.16*g+.10*k; n=normalize(n+.10*(vec3(ns(L*7.+4.),ns(L*7.+9.),ns(L*7.+1.))-.5)); soft=.7; }
    else if(pat==6.){ float s=smoothstep(.46,.5,abs(fract((L.x+L.y+L.z*.4)*2.6)-.5)*2.); s=step(.5,fract((L.x+L.y)*2.4)); c=mix(vec3(.93),c,s); }
    else if(pat==8.){ float g=ns(vec3(L.xz*38.,L.y*9.)), k=ns(L*5.); c*=.62+.42*g+.22*k; n=normalize(n+.35*(vec3(ns(vec3(L.xz*40.,L.y*10.)+7.),0.,ns(vec3(L.xz*40.,L.y*10.)+3.))-vec3(.5,0.,.5))); soft=1.; }
    else if(pat==9.){ vec2 q=vL.xy; float d=vM.y>.5?1.:-1., ch=abs(fract(q.y*1.7+d*(abs(q.x)*.55)-d*uTime*.55)-.5)*2.; float edge=max(smoothstep(.80,1.,abs(q.x)),smoothstep(.86,1.,abs(q.y))); a*=.55+.38*smoothstep(.62,.72,ch)+.9*edge+.35*(-q.y*.5+.5); c=mix(c,vec3(1.),edge*.35+.12*smoothstep(.62,.72,ch)); o=vec4(pow(c,vec3(1./2.2)),clamp(a,0.,.92)*(1.-smoothstep(34.,72.,vFar))); return; }
    else if(pat==10.){ if(n.y>.5){ vec2 q=abs(vL.xz); float lane=smoothstep(.018,.0,abs(abs(vW.x-uBend.x*vFar*vFar)-.97))*step(.5,fract(vL.z*2.)); float rim=smoothstep(.90,.915,q.x)*smoothstep(.965,.95,q.x); c=mix(c,vec3(.50,.70,.90),rim*.85); c=mix(c,vec3(.72,.82,.92),lane*.55); c*=.985+.03*ns(vec3(vL.xz*22.,0.)); } }
    else if(pat==11.){ warm=1.; c*=.97+.05*ns(L*30.); }
    else if(pat==12.){ float g=ns(L*24.), k=ns(L*70.); c*=.74+.3*g+.14*k; n=normalize(n+.12*(vec3(ns(L*40.),ns(L*40.+5.),ns(L*40.+9.))-.5)); }
    else if(pat==13.){ float g=ns(vec3(L.xz*70.,L.y*5.)); c*=.66+.6*g; soft=.4; }
    else if(pat==14.){ vec2 q=vec2(atan(L.z,L.x)*3.5,L.y*13.); q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q)-.5; float s=length(f); c*=.74+.45*smoothstep(.62,.2,s); n=normalize(n+vec3(f.x,-f.y,0.)*.25); }
  }
  float d=dot(n,uSunDir), sh=d>-.1?lit():0., up=n.y*.5+.5, ne=max(dot(n,e),0.);
  float diff=smoothstep(-.12-.1*soft,1.,d)*sh; vec3 h=normalize(uSunDir+e), key=normalize(vec3(.35,.45,.85));
  vec3 amb=mix(vec3(.34,.34,.44),vec3(.60,.72,.90),up)*.60+vec3(.34,.30,.26)*max(0.,dot(n,key));
  float metal=smoothstep(.62,.85,gl), rough=mix(14.,120.,gl), spec=pow(max(dot(n,h),0.),rough)*(.10+gl*1.3)*sh*step(0.,d)*(1.-.8*soft), fr=pow(1.-ne,4.);
  vec3 col=c*(amb+uSunCol*diff); col+=warm*vec3(.30,.07,.03)*c.r*(smoothstep(-.35,.15,d)-smoothstep(.1,.6,d))*.9;
  if(metal>0.){ vec3 m=room(reflect(-e,n)); col=mix(col,c*(m*.92+.10)+c*uSunCol*diff*.22+m*fr*.3,metal*.88); }
  col+=spec*mix(vec3(1.),c,metal*.6)+pow(1.-ne,3.)*(.07+gl*.16+soft*.16)*mix(uSky,c,soft*.6);
  col=mix(col,c*1.25,vM.y); col=mix(min(col,vec3(1.)),1.-exp(-col*1.6),.18);
  if(a<.99) a=clamp(a+pow(1.-ne,3.)*.45,0.,1.);
  float f=smoothstep(34.,72.,vFar); col=mix(col,uSky,f); o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),a*(a<.99?1.-f:1.));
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
  let solid, depth, limb, limbDepth, text, vaos, buf, tex, glyphs = {}, sh = null, qvao, tbuf;
  const batches = MESHES.map(() => ({ d: new Float32Array(F * 256), n: 0 })), glass = MESHES.map(() => ({ d: new Float32Array(F * 32), n: 0 })), words = { d: new Float32Array(12 * 1200), n: 0 };
  function setup() {
    solid = prog(VS, FS); depth = prog(VS, DS); limb = prog(LS, FS); limbDepth = prog(LS, DS); text = prog(TV, TF); buf = gl.createBuffer(); sh = null;
    vaos = MESHES.map((m, mi) => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
      for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.ix), gl.STATIC_DRAW);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); let o = 0; (mi < TUBE ? [3, 3, 3, 3, 4, 4, 4] : [4, 4, 4, 4, 4, 4]).forEach((n, i) => { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, n, gl.FLOAT, false, F * 4, o * 4); gl.vertexAttribDivisor(2 + i, 1); o += n; });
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
    lost: false, low: false, time: 0, fine: true, count: 0, quality: 2, bend: [0, 0], sky: '#a9dcf5', sun: 0.66,
    begin() { for (const b of batches) b.n = 0; for (const b of glass) b.n = 0; words.n = 0; },
    /** One solid. half sizes x,y,z; r = corner radius. taper = width of the top against the bottom. */
    put(mesh, m, x, y, z, r, color, o) {
      if (self.low && mesh < 4) mesh |= 1; const c = typeof color === 'string' ? rgb(color) : color, alpha = o?.alpha ?? 1, b = (alpha < 1 ? glass : batches)[mesh];
      if ((b.n + 1) * F > b.d.length) { const d = new Float32Array(b.d.length * 2); d.set(b.d); b.d = d; } const d = b.d, i = b.n++ * F; d.set(m, i);
      d[i + 12] = x; d[i + 13] = y; d[i + 14] = z; d[i + 15] = Math.min(r, x, mesh === RING ? r : y, z); const w = o?.flash ?? 0; d[i + 16] = c[0] + (1 - c[0]) * w; d[i + 17] = c[1] * (1 - w * 0.6); d[i + 18] = c[2] * (1 - w * 0.6); d[i + 19] = alpha;
      d[i + 20] = o?.taper ?? 1; d[i + 21] = o?.gloss ?? 0.15; d[i + 22] = o?.glow ?? 0; d[i + 23] = o?.pat ?? 0;
    },
    /** One limb through the points p, q (the joint) and s with three thicknesses. o.flat squeezes it across o.side, o.cap rounds the ends, o.curve bends it all the way. */
    tube(p, q, s, r0, r1, r2, color, o) {
      const c = typeof color === 'string' ? rgb(color) : color, alpha = o?.alpha ?? 1, b = (alpha < 1 ? glass : batches)[self.low ? TUBE + 1 : TUBE]; if ((b.n + 1) * F > b.d.length) { const d = new Float32Array(b.d.length * 2); d.set(b.d); b.d = d; }
      const d = b.d, i = b.n++ * F, w = o?.flash ?? 0; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = r0; d[i + 4] = q[0]; d[i + 5] = q[1]; d[i + 6] = q[2]; d[i + 7] = r1; d[i + 8] = s[0]; d[i + 9] = s[1]; d[i + 10] = s[2]; d[i + 11] = r2;
      d[i + 12] = c[0] + (1 - c[0]) * w; d[i + 13] = c[1] * (1 - w * 0.6); d[i + 14] = c[2] * (1 - w * 0.6); d[i + 15] = alpha; d[i + 16] = o?.gloss ?? 0.15; d[i + 17] = o?.glow ?? 0; d[i + 18] = (o?.pat ?? 0) + Math.min(1, o?.end ?? o?.cap ?? 1) * 0.4; d[i + 19] = Math.min(1, o?.cap ?? 1) + (o?.curve ? 2 : 0);
      let x, y, z; if (o?.side) [x, y, z] = o.side; else { const ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], bx = s[0] - q[0], by = s[1] - q[1], bz = s[2] - q[2]; x = ay * bz - az * by; y = az * bx - ax * bz; z = ax * by - ay * bx; const l = Math.hypot(x, y, z), k = Math.hypot(ax, ay, az) * Math.hypot(bx, by, bz); if (l < k * 0.02 + 1e-9) { const tx = s[0] - p[0], ty = s[1] - p[1], tz = s[2] - p[2]; if (Math.abs(tx) > Math.abs(ty) + Math.abs(tz)) { x = -ty; y = tx; z = 0; } else { x = 0; y = tz; z = -ty; } } }
      d[i + 20] = x; d[i + 21] = y; d[i + 22] = z; d[i + 23] = o?.flat ?? 1;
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
      const draw = (list, shade) => list.forEach((b, i) => { if (b.n) { gl.useProgram((i < TUBE ? (shade ? solid : depth) : shade ? limb : limbDepth).p); gl.bindVertexArray(vaos[i].vao); gl.drawElementsInstanced(gl.TRIANGLES, vaos[i].n, gl.UNSIGNED_SHORT, 0, b.n); self.count += b.n; } });
      const common = (p) => { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('uView'), false, p === depth || p === limbDepth ? sun : view); gl.uniformMatrix4fv(p.u('uSun'), false, sun); gl.uniform2f(p.u('uBend'), ...(p === depth || p === limbDepth ? [0, 0] : self.bend)); };
      upload(batches); shadowMap(size); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sh.f); gl.viewport(0, 0, size, size); gl.clear(gl.DEPTH_BUFFER_BIT); common(depth); common(limbDepth); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); draw(batches); gl.disable(gl.POLYGON_OFFSET_FILL);
      const sky = rgb(self.sky), show = sky.map((v) => v ** (1 / 2.2)); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(...show, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, sh.t); for (const p of [solid, limb]) { common(p); gl.uniform1i(p.u('uShadow'), 0); gl.uniform3f(p.u('uEye'), ...eye); gl.uniform3f(p.u('uSunDir'), ...SUN); gl.uniform3f(p.u('uSky'), ...sky); gl.uniform3f(p.u('uSunCol'), self.sun, self.sun * 0.94, self.sun * 0.82); gl.uniform1f(p.u('uTexel'), 1 / size); gl.uniform1f(p.u('uSoft'), self.quality > 1 ? 1 : 0); gl.uniform1f(p.u('uTime'), self.time % 1000); gl.uniform1f(p.u('uFine'), self.fine ? 1 : 0); }
      draw(batches, true);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); upload(glass); draw(glass, true);
      if (words.n) { gl.useProgram(text.p); gl.uniformMatrix4fv(text.u('uView'), false, view); gl.uniform2f(text.u('uBend'), ...self.bend); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(text.u('uTex'), 0); gl.bindVertexArray(qvao); gl.bindBuffer(gl.ARRAY_BUFFER, tbuf); gl.bufferData(gl.ARRAY_BUFFER, words.d.subarray(0, words.n * 12), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, words.n); }
      gl.depthMask(true); gl.bindVertexArray(null);
    },
  };
  return self;
}
