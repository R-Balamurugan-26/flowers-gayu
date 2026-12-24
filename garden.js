import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { lastAct } from './last-act.js';

const FESTIVE = document.documentElement.dataset.version === 'christmas';   // set on <html> in index.html

/* ---------- The words and the timing. Change these freely. ---------- */
const STORY = [
  { from: 0.9, to: 4.5, text: 'There is a garden that opens only at night.' },
  { from: 5.0, to: 9.2, text: 'Every flower in it was looking for someone.' },
];
const LAST = { from: 20.6, to: 25.8, text: 'It was you.' };   // the words of the last act are at the top of last-act.js
const T = {
  land: 6.6,      // the camera reaches the flowers
  lift: 9.45,     // the beat drops and the petals rise
  gather: 12.2,   // petals start to find the portrait
  halo: 14.4,     // the golden mandala opens behind her
  eyes: 16.9,     // butterflies leave her eyes
  name: 17.9,     // jasmine writes the name
  end: 21.5,
  xmas: 26,       // the last act: the blessing, and Gayathri playing (at Christmas also snow and Santa)
};

/* ---------- Setup ---------- */
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 700;
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setClearColor(0x03051a);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.08, 400);
const FOV = Math.tan(THREE.MathUtils.degToRad(22.5));

let seed = 20261224;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); };
const lerp = (a, b, x) => a + (b - a) * x;

const U = {                       // uniforms every material shares
  uT: { value: 0 }, uBeat: { value: 0 }, uMove: { value: calm ? 0.25 : 1 },
  uG: { value: new THREE.Matrix4() }, uEnd: { value: new THREE.Vector3() },
  uX: { value: 0 }, uSnow: { value: 0 }, uBless: { value: 0 }, uGaze: { value: new THREE.Vector2() }, uEyes: { value: null },
  uKick: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -99, 0)) },
  uTouch: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)) },
};
const GLSL = /* glsl */`
  uniform float uT, uBeat, uMove, uX, uSnow, uBless; uniform vec2 uGaze; uniform vec4 uKick[12]; uniform sampler2D uEyes; uniform mat4 uG; uniform vec3 uEnd; uniform vec4 uTouch[10];
  float ease(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
  float hash(float n){return fract(sin(n*127.1)*43758.5453);}
  mat3 spin(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(k*a.x*a.x+c,k*a.x*a.y+s*a.z,k*a.x*a.z-s*a.y,k*a.x*a.y-s*a.z,k*a.y*a.y+c,k*a.y*a.z+s*a.x,k*a.x*a.z+s*a.y,k*a.y*a.z-s*a.x,k*a.z*a.z+c);}
  #define LIFT ${T.lift.toFixed(2)}
  #define GATHER ${T.gather.toFixed(2)}
  #define HALO ${T.halo.toFixed(2)}
  #define EYES ${T.eyes.toFixed(2)}
  #define NAME ${T.name.toFixed(2)}
`;
const cover = /* glsl */`float cover(float a){return clamp((a-.5)/max(fwidth(a),.0001)+.5,0.,1.);}`;
const material = o => new THREE.ShaderMaterial({
  ...o, uniforms: { ...U, ...(o.uniforms || {}) },
  vertexShader: GLSL + o.vertexShader, side: THREE.DoubleSide,
});
const instanced = (geo, attrs, n) => {
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index;
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  for (const k in attrs) g.setAttribute(k, attrs[k] instanceof THREE.BufferAttribute ? attrs[k] : new THREE.InstancedBufferAttribute(new Float32Array(attrs[k]), attrs[k].length / n));
  g.instanceCount = n; return g;
};
const put = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o; };
const gardenOnly = [];             // left out of the drawing once she has appeared, so phones stay smooth

/* ---------- Files, with real progress ---------- */
const got = {}, FLOWERS = small ? 'flowers-small.webp' : 'flowers.webp', sizes = { [FLOWERS]: small ? 246842 : 482886, 'wing.png': 142401, 'petals.json': 798542, 'beats.json': 7499, 'eyes.png': 163570, 'avatar.webp': 118446, 'figures.json': 110000 };
async function load(name) {
  const r = await fetch(name); if (!r.ok) throw new Error(name);
  if (!r.body) return r.blob();
  const reader = r.body.getReader(), parts = [];
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    parts.push(value); got[name] = (got[name] || 0) + value.length;
    const all = Object.values(sizes).reduce((a, b) => a + b), now = Object.entries(got).reduce((a, [k, v]) => a + Math.min(v, sizes[k]), 0);
    $('enter').textContent = `Planting the flowers, ${Math.round(now / all * 100)}%`;
  }
  return new Blob(parts, { type: r.headers.get('content-type') || '' });
}
async function texture(name, srgb) {
  const blob = await load(name); let bmp;
  try { bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
  catch { bmp = new Image(); bmp.src = URL.createObjectURL(blob); await bmp.decode(); }              // older phones
  const t = new THREE.Texture(bmp); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

/* ---------- The garden ---------- */
const HS = 0.62;                                                   // heart size
const heart = a => [16 * Math.sin(a) ** 3 * HS, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * HS - 1.2];
const outline = Array.from({ length: 220 }, (_, i) => heart(i / 220 * Math.PI * 2));
const inHeart = (x, z) => { let c = false; for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const [a, b] = outline[i], [d, e] = outline[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
const starts = [];                                                 // where petals rise from

function flowers(map) {
  const at = [], look = [], kind = [];
  // kinds: 0 rose 1 daisy 2 jasmine 3 lily 4 camellia 5 cosmos 6 blue 7 marigold
  const add = (x, y, z, s, k, light) => { at.push(x, y, z, s); look.push(rnd(0, 6.283), light, rnd(), rnd(-1, 1)); kind.push(k); };
  const mix = [0, 0, 7, 7, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 1, 1, 2];
  const pick = () => mix[Math.floor(rnd(0, mix.length))];
  const step = 0.42;
  for (let x = -10.5; x < 10.5; x += step) for (let z = -11; z < 10; z += step) {
    const a = x + rnd(-.17, .17), b = z + rnd(-.17, .17); if (!inHeart(a, b)) continue;
    const near = Math.hypot(a, b - 2.5) < 1.0;                      // keep a little clearing for the camera
    const s = rnd() < .12 ? rnd(.42, .60) : rnd(.17, .35), y = rnd(.25, .8) * (near ? .55 : 1);
    add(a, y, b, near ? s * .6 : s, pick(), rnd() < .3 ? rnd(.2, .45) : rnd(.7, 1.15));
    starts.push([a, y, b]);
  }
  for (let i = 0; i < 1150; i++) {                                  // the white border: jasmine and daisies
    const [x, z] = heart(i / 1150 * Math.PI * 2 * 1.0 + rnd(-.004, .004)), o = rnd(-.42, .42);
    add(x + o, rnd(.3, .72), z + rnd(-.42, .42), rnd(.18, .36), rnd() < .68 ? 2 : 1, rnd(.72, 1.0));
  }
  for (let i = 0; i < (small ? 1300 : 1900); i++) {                                  // the wild meadow beyond
    const r = 9 + 44 * Math.pow(rnd(), 1.35), a = rnd(0, 6.283), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (inHeart(x * .93, z * .93)) continue;
    add(x, rnd(.2, .8), z, rnd(.16, .38) * (1 + r * .014), pick(), rnd(.2, .8));
  }
  const g = instanced(new THREE.PlaneGeometry(2, 2), { aAt: at, aLook: look, aKind: kind }, kind.length);
  put(g, material({
    uniforms: { map: { value: map } }, alphaToCoverage: true,
    vertexShader: /* glsl */`
      attribute vec4 aAt, aLook; attribute float aKind; varying vec2 vUv, vP; varying float vK, vL, vFar, vY, vTop, vX;
      void main(){
        vec3 c=aAt.xyz; float t=uT*uMove;
        c.xz+=vec2(sin(t*.9+c.x*.7+c.z*.4),cos(t*.75+c.z*.8))*.045*c.y*1.6;
        float front=smoothstep(-4.2,-2.6,c.z)*uX, path=exp(-pow((c.z+1.)*.75,2.))*uX; c.y*=1.-.62*front-.25*path; float spinK=0.;
        if(uX>.01){float h=hash(aLook.z*91.+aLook.x);for(int i=0;i<12;i++){vec4 k=uKick[i];float g=(uT-k.z)/(1.5+.9*h);if(g<0.||g>1.||k.w<.05)continue;vec2 v=c.xz-k.xy;float w=k.w*exp(-dot(v,v)*1.5)*(v.y>0.?.42:1.);if(w<.12)continue;
          float s=4.*g*(1.-g);c.y+=w*s*(.8+1.15*h);c.xz+=normalize(v+.001)*w*sin(g*3.1416)*(.5+.7*h);spinK+=w*g*(8.*h-4.);}}
        vec3 cam=normalize(cameraPosition-c);
        vec3 lean=vec3(sin(aLook.x*3.)*.42,.55,cos(aLook.x*5.)*.42);
        vec3 n=normalize(mix(lean,cam*1.15,.68));
        vec3 r=normalize(cross(abs(n.y)>.985?vec3(0,0,-1):vec3(0,1,0),n)),u=cross(n,r);
        float a=aLook.x+sin(t*.6+aLook.z*9.)*.06+spinK; vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
        float open=mix(.35,1.,ease(-.2+aLook.z*.6,1.6+aLook.z,uT+1.6));
        float d=length(cameraPosition-c), nearFade=mix(.25,1.,smoothstep(.7,1.9,d))*smoothstep(.3,.7,d);
        float pulse=1.+.07*uBeat*step(uT,LIFT+4.);
        vec3 p=c+(r*q.x+u*q.y)*aAt.w*1.18*(1.+.55*smoothstep(8.,42.,cameraPosition.y))*open*nearFade*pulse*(1.-.22*front-.30*path*(1.-min(1.,abs(spinK)*2.))); vTop=q.y;
        vP=position.xy; vUv=position.xy*vec2(.5,-.5)+.5; vK=aKind; vX=uSnow;
        float tw=.72+.34*sin(t*(1.6+aLook.z*4.)+aLook.x*7.);
        float ring=exp(-pow((length(c.xz)-mod(uT*4.,16.))*.55,2.))*uBeat;
        vL=aLook.y*tw*(1.+ring*.8); vFar=smoothstep(12.,50.,length(c.xz-cameraPosition.xz)); vY=mix(.30,1.,smoothstep(.0,.85,p.y+.25*smoothstep(3.,12.,cameraPosition.y)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map; varying vec2 vUv,vP; varying float vK,vL,vFar,vY,vTop,vX; ${cover}
      void main(){
        vec2 uv=clamp(vUv,.004,.996); float k=floor(vK+.5);vec2 tile=vec2(mod(k,4.),floor(k/4.));
        vec4 t=textureGrad(map,(uv+tile)/vec2(4.,2.),dFdx(vUv)/vec2(4.,2.),dFdy(vUv)/vec2(4.,2.));
        float a=cover(t.a); if(a<.02)discard;
        vec3 c=t.rgb/max(t.a,.2); float l=dot(c,vec3(.3,.59,.11));
        c=mix(vec3(l),c,1.18); c*=mix(.30,1.45,smoothstep(.03,.60,l)); // deep folds, bright edges
        c+=c*vec3(1.,.62,.45)*.75*exp(-dot(vP,vP)*2.2);                  // lit from within
        float edge=smoothstep(.98,.55,textureLod(map,(uv+tile)/vec2(4.,2.),5.).a);
        c+=c*edge*1.1; c*=vL*vY*mix(1.,.62,smoothstep(.55,.9,l)*smoothstep(.75,.95,min(c.r,min(c.g,c.b))/max(max(c.r,c.g),max(c.b,.01))));                                       // rims catch the light
        c=mix(c,vec3(.70,.79,1.)*(.50+.38*l),vX*.86*smoothstep(.02,.62,vTop+.35*(l-.5)));   // snow resting on the petals
        c=mix(c,mix(vec3(.010,.007,.034),vec3(.035,.045,.11),vX)+c*.42,vFar);
        gl_FragColor=vec4(c,a);
      }`,
  }));
}

function ground() {
  const g = new THREE.CircleGeometry(150, 48); g.rotateX(-Math.PI / 2);
  put(g, material({
    vertexShader: `varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uSnow;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      void main(){float d=length(w.xz);vec2 q=w.xz*3.;float n=h(floor(q*4.))*.5+h(floor(q*11.))*.5;
      vec3 c=mix(vec3(.004,.022,.010),vec3(.010,.045,.016),n);c=mix(c,vec3(.20,.26,.44)*(.85+.25*n),uSnow*.92);gl_FragColor=vec4(mix(c,mix(vec3(.020,.010,.058),vec3(.05,.06,.15),uSnow),smoothstep(8.,48.,d)),1.);}`,
  }));
  const n = small ? 6000 : 15000, at = [];
  for (let i = 0; i < n; i++) { const r = 13 * Math.sqrt(rnd()), a = rnd(0, 6.283); at.push(Math.cos(a) * r, Math.sin(a) * r, rnd(.22, .62), rnd(0, 6.283)); }
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.6, .55, 0, .6, .55, 0, 0, 1, 0], 3)); blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  gardenOnly.push(put(instanced(blade, { aAt: at }, n), material({
    vertexShader: /* glsl */`attribute vec4 aAt; varying float vH,vS;
      void main(){float s=sin(aAt.w),c=cos(aAt.w);vec3 p=vec3(position.x*.016*c,position.y*aAt.z,position.x*.016*s);
      float b=position.y*position.y;p.xz+=vec2(c,s)*b*.16+vec2(sin(uT*uMove*1.3+aAt.x),cos(uT*uMove+aAt.y))*b*.05;
      p.xz+=aAt.xy;vH=position.y;vS=fract(aAt.w*7.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying float vH,vS;void main(){gl_FragColor=vec4(mix(vec3(.003,.014,.008),mix(vec3(.02,.16,.05),vec3(.05,.24,.10),vS),vH*vH),1.);}`,
  })));
}

/* ---------- Sky ---------- */
const MOON = new THREE.Vector3(.115, .585, -.80).normalize();
function sky() {
  put(new THREE.SphereGeometry(300, 40, 24), material({
    uniforms: { uMoon: { value: MOON } }, depthWrite: false,
    vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader: /* glsl */`uniform float uT,uSnow;uniform vec3 uMoon;varying vec3 d;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);
      vec3 c=mix(mix(vec3(.020,.010,.058),vec3(.05,.06,.15),uSnow),mix(vec3(.0045,.007,.046),vec3(.006,.013,.062),uSnow),smoothstep(0.,.32,y));c=mix(c,vec3(.0015,.003,.020),smoothstep(.25,.9,y));
      float m=acos(clamp(dot(v,uMoon),-1.,1.));vec3 r=normalize(cross(uMoon,vec3(0,1,0))),u=cross(r,uMoon);vec2 q=vec2(dot(v,r),dot(v,u))/.030;
      float disc=smoothstep(1.02,.96,length(q));float mar=n(q*1.7+3.)*.6+n(q*4.+9.)*.4;
      float dim=1.-.45*smoothstep(12.,16.,uT);
      c+=vec3(1.,.96,.88)*disc*(1.25-.5*smoothstep(.42,.72,mar))*dim+vec3(.42,.48,.95)*(.24*exp(-m*17.)+.035*exp(-m*4.5))*dim;
      gl_FragColor=vec4(c,1.);}`,
  }), -10);
  const n = 2600, p = [], s = [];
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), y = rnd(0, 1) ** .8, r = Math.sqrt(1 - y * y); p.push(Math.cos(a) * r * 260, y * 260, Math.sin(a) * r * 260); s.push(rnd() ** 5 * 3 + .9, rnd(0, 60)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2));
  const stars = new THREE.Points(g, material({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: PX },
    vertexShader: `attribute vec2 aS;uniform float uPx;varying float b;void main(){b=.62+.38*sin(uT*uMove*(1.+fract(aS.y)*2.)+aS.y);gl_PointSize=aS.x*uPx*1.7;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader: `varying float b;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.85,.9,1.)*b*exp(-d*d*4.)*(1.-d),1.);}`,
  })); stars.frustumCulled = false; stars.renderOrder = -9; scene.add(stars);
}
const PX = { value: 1 };
function fireflies() {
  const n = 520, p = [], s = [];
  for (let i = 0; i < n; i++) { p.push(rnd(-13, 13), rnd(.3, 11), rnd(-20, 9)); s.push(rnd(.5, 1.4), rnd(0, 60)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2));
  const o = new THREE.Points(g, material({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: PX },
    vertexShader: `attribute vec2 aS;uniform float uPx;varying float b;void main(){vec3 p=position;float t=uT*uMove;p+=vec3(sin(t*.3+aS.y),sin(t*.23+aS.y*2.)*.7,cos(t*.27+aS.y*3.))*.9;vec4 v=viewMatrix*vec4(p,1.);
      b=pow(.5+.5*sin(t*1.7+aS.y*5.),2.)*smoothstep(.6,2.,-v.z)*(1.-ease(GATHER,GATHER+3.,uT)+.8*uX*(1.-uSnow));gl_PointSize=min(aS.x*uPx*46./max(-v.z,.5),26.*uPx);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying float b;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.74,.36)*b*.8*(exp(-d*d*9.)*1.2+exp(-d*d*2.5)*.18)*step(d,1.),1.);}`,
  })); o.frustumCulled = false; o.renderOrder = 8; scene.add(o);
}

/* ---------- Butterflies ---------- */
function butterflies(map) {
  const n = 230, a = [], b = [], c = [], e = [];
  const looks = [['#0b3bff', '#7fd0ff'], ['#0b3bff', '#ffd35a'], ['#00845c', '#7dffd2'], ['#c4004f', '#ff9ac4'], ['#d0204f', '#ff6d8d'], ['#8d86a8', '#ffffff'], ['#b06a00', '#ffe07a'], ['#6a12d8', '#dd9dff']].map(q => q.map(h => new THREE.Color(h)));
  const eyes = [[-.74, 1.20], [.06, 1.12]];
  for (let i = 0; i < n; i++) {
    const role = i < 8 ? 2 : i < 88 ? 1 : 0;                          // 2 covers the eyes, 1 stays near her, 0 lives in the garden
    const k = role === 2 ? [6, 5, 3, 5][i % 4] : role === 1 ? [3, 4, 3, 6, 5, 7][i % 6] : i % 8, [f, g] = looks[k];
    a.push(rnd(), rnd(), rnd(), rnd()); b.push(f.r, f.g, f.b, role); c.push(g.r, g.g, g.b);
    const q = eyes[i % 2], j = Math.floor(i / 2) % 4;
    e.push(q[0] + [-.17, .17, .0, .02][j] + rnd(-.02, .02), q[1] + [.03, .02, -.13, .12][j], j * .035, [.2, -.25, .1, -.05][j]);
  }
  const g = new THREE.BufferGeometry();                               // two wings, hinged on the body
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0, 0, -1, 0, -1, -1, 0, 0, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]);
  put(instanced(g, { aS: a, aF: b, aGl: c, aE: e }, n), material({
    uniforms: { map: { value: map } }, alphaToCoverage: true,
    vertexShader: /* glsl */`
      attribute vec4 aS,aF,aE; attribute vec3 aGl; varying vec2 vUv; varying vec3 vF,vG; varying float vL;
      vec3 roam(float t){float a=aS.x*6.283+t*(.10+.16*aS.y)*(aS.w>.5?1.:-1.),r=1.5+11.*sqrt(aS.z);
        vec3 p=vec3(cos(a)*r,1.1+3.6*aS.w*aS.w,sin(a)*r-1.); if(aS.z<.32)p=vec3((fract(aS.x*7.)-.5)*(3.4+aS.z*16.),1.15+2.6*aS.w,1.6-24.*aS.z);p+=vec3(sin(t*.9+aS.x*40.),sin(t*1.7+aS.y*50.)*.5,cos(t*.8+aS.z*30.))*.6;
        p.y+=ease(LIFT-1.6,LIFT+2.5,uT)*(2.+6.*aS.y);return p;}
      vec3 near(float t){float a=mix(-.75,3.89,aS.x)+sin(t*.12+aS.y*9.)*.25,k=mix(1.,1.45,aS.z);
        vec3 q=vec3(cos(a)*3.5*k,.35+sin(a)*3.9*k,-.6+1.4*aS.w);q+=vec3(sin(t*.7+aS.x*30.)*.45,sin(t*1.1+aS.y*40.)*.35,cos(t*.6+aS.z*20.)*.4);return (uG*vec4(q,1.)).xyz;}
      vec3 rest(float t){return (uG*vec4(aE.xy,1.32+aE.z+.012*sin(t*2.+aS.x*9.),1.)).xyz;}
      vec3 path(float t){
        vec3 p=roam(t); if(aF.w<.5)return p;
        p=mix(p,near(t),ease(LIFT+1.+aS.y*1.5,GATHER+1.6+aS.y*1.2,t));
        if(aF.w>1.5){float k=ease(GATHER-.6+aS.x*.5,GATHER+1.7+aS.x*.5,t)*(1.-ease(EYES+aS.y*.35,EYES+2.4+aS.y*.6,t));p=mix(p,rest(t),k);}
        return p;}
      void main(){
        float t=uT*mix(1.,uMove,step(20.,uT)); vec3 p=path(uT),v=path(uT+.06)-p;
        float held=aF.w>1.5?ease(GATHER+1.,GATHER+1.8,uT)*(1.-ease(EYES,EYES+.4,uT)):0.;
        vec3 cam=normalize(cameraPosition-p), f=normalize(v+vec3(0,.012,0)+cam*.0001);
        vec3 up=normalize(mix(vec3(0,1,0),cam,.72)-f*.2), r=normalize(cross(f,up)); up=cross(r,f);
        vec3 gr=normalize((uG*vec4(1,0,0,0)).xyz),gu=normalize((uG*vec4(0,1,0,0)).xyz),gn=normalize((uG*vec4(0,0,1,0)).xyz);
        float ta=aE.w; f=normalize(mix(f,gu*cos(ta)+gr*sin(ta),held)); r=normalize(mix(r,gr*cos(ta)-gu*sin(ta),held)); up=normalize(mix(up,gn,held));
        float fl=sin(uT*uMove*(11.+7.*aS.y)+aS.x*20.)*.95+.25; fl=mix(fl,.10+.10*sin(uT*2.4+aS.x*9.),held);
        float s=mix(.13,.30,aS.y*aS.y); if(aF.w>.5)s=mix(s,mix(.17,.27,aS.y),ease(GATHER,GATHER+2.,uT)); if(aF.w>1.5)s=mix(s,.36,held);
        s*=smoothstep(.25,.8,length(cameraPosition-p)); if(aF.w<.5)s*=1.-ease(GATHER-.5,GATHER+2.5,uT); s*=1.-max(uSnow,.75*uBless);
        vec3 w=(r*sign(position.x)*cos(fl)+up*sin(fl))*abs(position.x)+f*position.y*.98;
        vUv=vec2(abs(position.x),.5-position.y*.5); vF=aF.rgb; vG=aGl; vL=(.85+.35*sin(uT*3.+aS.x*30.))*(.7+.3*cos(fl))*(1.+.3*uBeat);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+w*s,1.);
      }`,
    fragmentShader: /* glsl */`uniform sampler2D map;varying vec2 vUv;varying vec3 vF,vG;varying float vL;${cover}
      void main(){vec3 t=texture2D(map,vUv).rgb;float a=cover(t.b);if(a<.02)discard;
      gl_FragColor=vec4((vF*(t.r*.85+.05)+mix(vF,vG,.62)*t.g*2.5)*vL,a);}`,
  }));
}

/* ---------- Petals: the storm, the portrait, the mandala, the name ---------- */
function petals(d) {
  const n = d.n, i16 = new Int16Array(bytes(d.pos).buffer), pos = Float32Array.from(i16, v => v / 1000);
  const from = new Float32Array(n * 3), s = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const q = starts[Math.floor(rnd(0, starts.length))]; from.set([q[0] + rnd(-.2, .2), q[1], q[2] + rnd(-.2, .2)], i * 3); for (let j = 0; j < 4; j++) s[i * 4 + j] = rnd(); }
  const A = (a, k, norm) => new THREE.InstancedBufferAttribute(a, k, norm);
  put(instanced(new THREE.PlaneGeometry(2, 2), { aTo: A(pos, 3), aRgb: A(bytes(d.rgb), 3, true), aM: A(bytes(d.misc), 4, false), aFrom: A(from, 3), aS: A(s, 4) }, n), material({
    alphaToCoverage: true,
    vertexShader: /* glsl */`
      attribute vec3 aTo,aRgb,aFrom; attribute vec4 aM,aS; varying vec2 vP; varying vec3 vC; varying float vK,vL,vF;
      vec3 garden(float h){return h<.34?vec3(1.,.16,.42):h<.56?vec3(1.,.42,.08):h<.72?vec3(1.,.50,.55):h<.86?vec3(.55,.14,.95):h<.94?vec3(.15,.35,1.):vec3(1.,.92,.82);}
      void main(){
        float kind=aM.z, late=aM.w/255.;
        float go=LIFT+aS.x*1.5*aS.y, up=ease(go,go+1.7,uT);
        if(uT<go){gl_Position=vec4(2.,2.,2.,1.);return;}
        bool halo=kind==2.||kind==6.;
        float fine=smoothstep(34.,18.,aM.x)*(kind<1.5?1.:0.);
        float at=halo?HALO+late*1.7:kind==3.?NAME+late*1.7:kind==1.?EYES-.9+late*.5:GATHER+late*2.1;
        float here=ease(at,at+(kind==1.?.8:1.75),uT);
        // storm: a slow whirl around the place where she will appear
        vec3 mid=(uG*vec4(0.,-.6,0.,1.)).xyz; float wait=(halo||kind==3.||kind==1.)?ease(GATHER,GATHER+2.2,uT):0.;
        float a=aS.x*6.283+(uT-LIFT)*(1.25-.6*aS.y)+aS.z*2., r=mix(.8+9.2*sqrt(aS.y),6.5+4.*aS.y,wait);
        vec3 st=mid+vec3(cos(a)*r,(aS.z-.5)*15.+sin(uT*.8+aS.w*20.)*.9,sin(a)*r);
        vec3 p=mix(aFrom,st,up); p.y+=sin(up*3.14159)*1.5*aS.w;
        // the place this petal belongs
        vec3 q=aTo; float ang=-aM.y/255.*6.28318;
        if(halo){vec2 c=vec2(-.32,.25);float w=(uT-HALO)*.035*uMove+(1.-here)*1.2;mat2 R=mat2(cos(w),sin(w),-sin(w),cos(w));q.xy=c+R*(q.xy-c);ang=ang+w;}
        if(kind==3.)q.y-=4.95; else q.x+=.16;
        float m=uT*uMove; q.z+=(.045*sin(q.x*1.7+m*1.25)+.03*sin(q.y*2.3-m*.9))*(halo?2.:1.);
        float rad=length(q.xy-vec2(-.4,.7)); q.z+=.04*uBeat*exp(-pow(rad-mod(uT*3.2,6.5),2.)*2.);
        // touch: petals blow away from the finger, then return
        float blown=0.; for(int i=0;i<10;i++){vec4 k=uTouch[i];float g=uT-k.z;if(g<0.||g>3.)continue;vec2 v=q.xy-k.xy;float w=k.w*exp(-dot(v,v)/(.09+.11*aS.w))*smoothstep(0.,.22,g)*(1.-ease(.45+aS.x*.5,1.9+aS.y,g));
          q.xy+=(normalize(v+.001)+(aS.xy-.5)*1.4)*w*(.45+.8*aS.z);q.z+=w*(.4+1.8*aS.w);blown=max(blown,w);}
        vec3 home=(uG*vec4(q,1.)).xyz; p=mix(p,home,here);
        float loose=max(1.-here,blown);
        float size=aM.x/12./100.; float fly=mix(.08,.19,aS.w*aS.w)*(1.-.72*wait); fly*=1.-.45*fine; if(kind==1.)fly*=1.-wait;
        size=mix(fly*mix(.4,1.,up),size,here); if(kind==1.)size*=mix(1.,here,step(GATHER+1.5,uT));
        size*=smoothstep(.5,1.6,length(cameraPosition-p));
        bool flower=kind==3.||kind==4.||kind==6.;
        vec2 e=position.xy*size*(flower?vec2(kind==3.?.72:.95):vec2(.62,.86)); if(!flower)ang-=1.5708;
        e=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*e;
        vec3 ax=normalize(aS.xyz-.5+.001); float tilt=(aS.w-.5)*.7;
        vec3 o=spin(ax,loose*(aS.y*9.+uT*(1.5+2.5*aS.z)))*(vec3(e,0.));
        vec3 nn=spin(ax,loose*(aS.y*9.+uT*(1.5+2.5*aS.z)))*vec3(sin(tilt),0.,cos(tilt));
        o=(uG*vec4(o,0.)).xyz;
        vec3 own=pow(aRgb,vec3(2.2));
        if(kind<1.5&&uX>0.){vec2 im=vec2(aTo.x*100.+500.,430.-aTo.y*100.);float e=im.x<450.?0.:1.;vec2 o=e<.5?vec2(386.,290.):vec2(458.,297.),ctr=e<.5?vec2(416.6,308.8):vec2(493.3,316.9);vec2 u=(im+.5-o)/vec2(64.,48.);
          if(u.x>.01&&u.x<.99&&u.y>.01&&u.y<.99){float row=e*.5;float open=texture2D(uEyes,vec2((u.x+1.)/3.,row+u.y*.5)).r;if(open>.4){vec3 bs=texture2D(uEyes,vec2(u.x/3.,row+u.y*.5)).rgb;vec2 dl=im-ctr-uGaze;float r=length(dl);
            vec2 iu=(dl+13.)/vec2(64.,48.);vec3 ir=texture2D(uEyes,vec2((iu.x+2.)/3.,row+clamp(iu.y,0.,.53)*.5)).rgb;vec3 nw=pow(mix(bs,ir,smoothstep(9.0,8.0,r)),vec3(2.2));own=mix(own,nw,smoothstep(0.,.35,length(uGaze)));}}}
        if(halo&&uSnow>0.){float h=fract(aS.x*17.+aS.y*3.);vec3 lamp=h<.34?vec3(1.,.05,.06):h<.67?vec3(.04,.75,.16):vec3(1.,.72,.22);own=mix(own,lamp*(.55+1.1*pow(.5+.5*sin(uT*2.4+h*40.),2.)),uSnow*.85);}
        vF=fine*here; vC=mix(garden(fract(aS.z*7.31+aS.x*3.))*mix(.45,1.15,aS.w),own,smoothstep(.15,.9,here));
        float lit=.62+.5*abs(dot(nn,normalize(vec3(-.3,.5,.8))));
        float glint=pow(.5+.5*sin(uT*uMove*(1.+aS.x*2.)+aS.y*40.),14.)*.35;
        vL=mix(lit*1.05,(kind==3.?1.25:halo?1.0:1.06)*mix(mix(.93,1.05,aS.w),1.,fine)+(1.-fine)*glint*((halo||kind==3.)?1.:.12),here)*(1.+.10*uBeat);
        vL*=1.+1.1*exp(-pow((uT-EYES-.35-rad*.22)*3.2,2.))*step(kind,1.5);   // a wave of light as her eyes appear
        vC*=1.+uBless*(halo?.5:kind==3.?.2:.10)*vec3(1.15,1.,.8); vP=position.xy; vK=flower?1.:0.; if(kind==3.)vK=2.;
        gl_Position=projectionMatrix*viewMatrix*vec4(p+o,1.);
      }`,
    fragmentShader: /* glsl */`varying vec2 vP;varying vec3 vC;varying float vK,vL,vF;
      void main(){
        float d,sh; 
        if(vK<.5){d=length(vec2(vP.x*(1.12+.30*vP.y),vP.y));sh=.86+.20*vP.y-.12*exp(-vP.x*vP.x*60.)+.14*smoothstep(.6,.95,d);}
        else{float a=atan(vP.y,vP.x),r=length(vP);d=r/(.60+.40*sqrt(abs(cos(a*2.5))));sh=.72+.42*smoothstep(.1,.8,r);}
        sh=mix(sh,1.,vF*.8); float w=fwidth(d),al=clamp((1.-d)/max(w,.001)+.5,0.,1.);if(al<.02)discard;
        vec3 c=vC*sh; if(vK>.5)c=mix(c,vK>1.5?vec3(1.,.55,.08):vC*1.45,smoothstep(.30,.18,length(vP))*.85);
        gl_FragColor=vec4(c*vL,al);
      }`,
  }), 2);
}

/* ---------- Camera ---------- */
let H0 = 30, D = 14, aspect = 1, START = 0, WIDE = 1.25; const PITCH = THREE.MathUtils.degToRad(19), CENTER = -1.15;
const endPos = new THREE.Vector3(0, 4, 6), group = new THREE.Matrix4(), base = new THREE.Vector3();
const turn = { x: 0, y: 0, tx: 0, ty: 0 };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), pos = new THREE.Vector3(), look = new THREE.Vector3();
let xm = null; const nowPos = new THREE.Vector3(), now = { p: 0, d: 0 };
function view(t) {                                                    // the last act steps back and lowers the camera into the snow
  const s = smooth(T.xmas, T.xmas + 3.8, t); U.uX.value = s; U.uSnow.value = FESTIVE ? s : 0; now.p = lerp(PITCH, xm ? xm.PITCH : PITCH, s); now.d = D * lerp(1, WIDE, s); nowPos.copy(endPos); if (aspect < 1) MOON.set(.115, .585 + .14 * s, -.80).normalize(); if (xm) nowPos.lerp(xm.camera.pos, s);
}
function placeCamera(t) {
  const s = smooth(-0.6, T.land + .3, t), a = (1 - s) * Math.PI * 2, r = lerp(.02, 6.4, Math.pow(s, 1.7));
  const h = Math.exp(lerp(Math.log(H0), Math.log(1.12), s)), sway = calm ? 0 : 1;
  pos.set(Math.sin(a) * r, h, Math.cos(a) * r); look.set(0, lerp(0, .75, s), lerp(-.02, -1, s));
  if (t < 2) { const o = Math.sin(t * 2.2) * .5 * sway * (1 - s); pos.x += o; look.x += o; }
  pos.z += START * (1 - s); look.z += START * (1 - s);                 // lifts the heart above the title
  const g = smooth(T.land - 1.4, T.lift + 1.2, t);                    // glide between the flowers
  v1.set(Math.sin(g * 4.4) * .85, 1.12 + .18 * g, lerp(6.4, 1.6, g)); v2.set(Math.sin(g * 4.4 + .9) * .9, lerp(.75, 2.6, g * g), lerp(-1, -6.5, g));
  const w = smooth(T.land - 1.4, T.land + .6, t); pos.lerp(v1, w); look.lerp(v2, w);
  const e = smooth(T.lift - .5, T.gather + 1.1, t);                    // rise to face her
  v3.set(0, nowPos.y + Math.sin(now.p) * 10, nowPos.z - Math.cos(now.p) * 10);
  pos.lerp(nowPos, e); look.lerp(v3, e);
  if (e > .01) { pos.x += Math.sin(t * .31) * .22 * e * sway; pos.y += Math.sin(t * .23) * .12 * e * sway; }
  const push = 1 + .10 * (1 - smooth(T.gather, T.eyes, t)) * e; pos.z += (push - 1) * D;
  camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(look);
}
function placeGroup() {
  turn.x += (turn.tx - turn.x) * .08; turn.y += (turn.ty - turn.y) * .08;
  v1.set(0, Math.sin(now.p), -Math.cos(now.p)); base.copy(nowPos).addScaledVector(v1, now.d);
  const m = new THREE.Matrix4().makeRotationX(now.p), y = new THREE.Matrix4().makeRotationY(turn.x), x = new THREE.Matrix4().makeRotationX(turn.y);
  group.makeTranslation(base.x, base.y, base.z).multiply(m).multiply(y).multiply(x).multiply(new THREE.Matrix4().makeTranslation(0, -CENTER + U.uX.value * (aspect < 1 ? .30 : .1), 0));
  U.uG.value.copy(group); U.uEnd.value.copy(endPos);
}

/* ---------- Picture finishing ---------- */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .5, .7, .7); composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uFade: { value: 0 }, uAsp: { value: 1 }, uSeed: { value: 0 } },
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse;uniform float uFade,uSeed;varying vec2 v;
    vec3 roll(vec3 c){vec3 h=max(c-.72,0.);return min(c,.72)+h/(1.+h/.30);}
    void main(){vec3 c=texture2D(tDiffuse,v).rgb;c=roll(c);vec2 q=v-.5;c*=1.-.55*smoothstep(.35,.85,length(q*vec2(.95,1.)));
    c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
    c+=(fract(sin(dot(gl_FragCoord.xy+uSeed,vec2(12.9898,78.233)))*43758.5)-.5)*.018;
    gl_FragColor=vec4(mix(vec3(.027,.039,.141),c,uFade),1.);}`,
}); composer.addPass(grade);

const sharp = Math.min(devicePixelRatio || 1, small ? 2.25 : 1.75), floor = Math.min(sharp, small ? 1.4 : 1); let dpr = Math.min(sharp, small ? 1.8 : 1.75), restored = false;
function resize() {
  const w = innerWidth, h = innerHeight; aspect = w / h;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h);
  bloom.setSize(w * dpr / 2, h * dpr / 2); PX.value = dpr;
  camera.aspect = aspect; camera.updateProjectionMatrix();
  H0 = Math.max(12.4 / FOV, 10.9 / (FOV * aspect));
  D = Math.max(6.05 / FOV, 3.55 / (FOV * aspect)); endPos.set(0, 3.4, Math.min(9, D - 6));
  MOON.set(aspect > 1 ? .46 : .115, .585, -.80).normalize(); START = aspect > 1 ? 2.6 : 1.4;
  WIDE = aspect > 1 ? 1.3 : 1.25; view(T.end); placeGroup(); placeLast();
  if (xm) xm.layout(aspect, D * WIDE, h);
}
function placeLast() {                                                // the last line sits right under the name
  camera.position.copy(endPos); v3.set(0, endPos.y + Math.sin(PITCH) * 10, endPos.z - Math.cos(PITCH) * 10); camera.lookAt(v3); camera.updateMatrixWorld();
  v1.set(0, -6.25, 0).applyMatrix4(group).project(camera); $('last').style.top = Math.min((1 - v1.y) / 2 * innerHeight, innerHeight - $('last').offsetHeight - 8) + 'px';
}

/* ---------- Time, music and words ---------- */
const song = $('song'); let beats = null, playing = false, t = -1.2, last = 0, fade = 0, shown = '';
const write = (el, text) => { el.textContent = ''; el.setAttribute('aria-label', text); text.split(/(?<= )/).forEach((w, i) => { const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--i', i); s.ariaHidden = 'true'; el.append(s); }); };
function words() {
  const s = playing && STORY.find(q => t > q.from && t < q.to), k = s ? s.text : '';
  if (k !== shown) { shown = k; if (k) { write($('story'), k); void $('story').offsetWidth; $('story').classList.add('on'); } else $('story').classList.remove('on'); }
  $('last').classList.toggle('on', playing && t > LAST.from && t < LAST.to);
  $('hint').classList.toggle('on', playing && t > T.end + .6 && !touched && t < T.xmas + .6);
  $('tools').classList.toggle('on', playing && t > 1); $('tools').classList.toggle('dim', FESTIVE && t > T.xmas);
}
write($('last'), LAST.text);
function beatNow() {
  if (!beats || !playing) return 0;
  const at = song.paused ? t : song.currentTime, i = Math.floor(at * beats.rate); return (beats.env[i % beats.env.length] || 0) / 255;
}
function draw() {
  for (const o of gardenOnly) o.visible = t < T.gather + 1.5 || (!FESTIVE && t > T.xmas);
  U.uT.value = t; U.uBeat.value = beatNow(); view(t); placeGroup(); placeCamera(t); camera.updateMatrixWorld();
  if (xm) { const s = xm.update(playing ? t : -9, v1.set(-.3, 1.2, .9).applyMatrix4(group).project(camera)); if (s !== spoken) { spoken = s; $('wish').textContent = s; } }
  const p = smooth(T.gather, T.gather + 3, t);
  bloom.strength = lerp(.34, .15, p); bloom.threshold = lerp(.74, .82, p); bloom.radius = .65;
  grade.uniforms.uFade.value = fade; grade.uniforms.uSeed.value = (t * 60 % 97) | 0;
  composer.render();
}
let slow = 0, count = 0;
function frame(now) {
  requestAnimationFrame(frame); if (!ready || document.hidden) { last = now; return; }
  const dt = Math.min(.25, (now - last) / 1000 || .016); const raw = now - last; last = now; fade = Math.min(1, fade + dt * .9);
  if (playing) {
    t += dt;
    if (!song.paused && first) { const d = song.currentTime - t; if (d > 1.2) t = song.currentTime; else if (Math.abs(d) < 1.2) t += d * .12; }   // stay on the beat, even on a slow phone
  } else t = -1.2 + Math.sin(now / 2600) * .12 * (calm ? 0 : 1);
  words(); draw();
  if (raw > 26) slow++; if (++count === 40) { if (slow > 24 && dpr > floor) { dpr = Math.max(floor, dpr * .8); resize(); } slow = count = 0; }
  if (playing && !restored && t > T.eyes + 4) { restored = true; dpr = sharp; slow = count = 0; resize(); }  // full sharpness for her face
}
let first = true, ready = false, touched = false, spoken = '';
function begin() {
  playing = true; first = true; restored = false; t = calm ? T.end : 0; touched = false; turn.tx = turn.ty = 0;
  U.uTouch.value.forEach(q => q.set(0, 0, -99, 0)); $('gate').classList.add('gone'); $('gate').inert = true;
  song.currentTime = 0; song.volume = 1; song.play().catch(() => sound(false));
}
const sound = on => { song.muted = !on; $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on); if (on && song.paused && playing) { first = false; song.play().catch(() => {}); } };
$('enter').onclick = begin; $('again').onclick = begin; $('sound').onclick = () => sound(song.muted);
document.addEventListener('visibilitychange', () => { if (!playing) return; if (document.hidden) song.pause(); else song.play().catch(() => {}); });

/* ---------- Touching the petals ---------- */
const ray = new THREE.Raycaster(), inv = new THREE.Matrix4(), ndc = new THREE.Vector2(); let ti = 0, lx = 0, ly = 0, down = false, lt = 0;
function touch(e, power) {
  if (!playing || t < T.eyes + 1.6) return;
  ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera);
  inv.copy(group).invert(); const o = ray.ray.origin.clone().applyMatrix4(inv), d = ray.ray.direction.clone().transformDirection(inv), k = (.6 - o.z) / d.z;
  U.uTouch.value[ti = (ti + 1) % 10].set(o.x + d.x * k, o.y + d.y * k, t, power);
}
canvas.addEventListener('pointerdown', e => { down = true; lx = e.clientX; ly = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch {} touch(e, 1.15); if (t > T.end) touched = true; });
canvas.addEventListener('pointermove', e => {
  if (down) { turn.tx = Math.max(-.6, Math.min(.6, turn.tx + (e.clientX - lx) * .0045)); turn.ty = Math.max(-.3, Math.min(.3, turn.ty + (e.clientY - ly) * .003)); lx = e.clientX; ly = e.clientY; }
  if (performance.now() - lt > 130 && (down || e.pointerType === 'mouse')) { lt = performance.now(); touch(e, down ? .5 : .32); }
});
for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { down = false; turn.tx *= .25; turn.ty *= .25; });

/* ---------- Go ---------- */
(async () => {
  try {
    const [fl, wing, pj, bj, eyes, avatarMap, fig] = await Promise.all([texture(FLOWERS, true), texture('wing.png', false), load('petals.json').then(b => b.text()), load('beats.json').then(b => b.text()), texture('eyes.png', false), texture('avatar.webp', true), load('figures.json').then(b => b.text())]);
    beats = JSON.parse(bj); beats.env = bytes(beats.env);
    U.uEyes.value = eyes; eyes.generateMipmaps = false; eyes.minFilter = THREE.LinearFilter;
    resize(); let wait; addEventListener('resize', () => { resize(); clearTimeout(wait); wait = setTimeout(resize, 350); });   // phones report the size late after turning
    sky(); ground(); flowers(fl); butterflies(wing); petals(JSON.parse(pj)); fireflies();
    xm = await lastAct({ festive: FESTIVE, THREE, scene, U, material, instanced, FOV, small, calm, PX, avatarMap, flowerMap: fl, figures: JSON.parse(fig), T, rnd, smooth, lerp }); resize();
    xm.ready(renderer, camera);
    ready = true; $('enter').disabled = false; $('enter').textContent = 'Enter the garden'; requestAnimationFrame(frame);
  } catch (err) {
    console.error(err); $('enter').textContent = 'The garden did not load. Refresh the page.';
  }
})();
window.garden = { at(s, f = 1) { ready = false; playing = s >= 0; t = s; fade = f; words(); draw(); }, touch: (x, y, p) => touch({ clientX: x, clientY: y }, p), turn };
