/* The last act, after the portrait: Mother Mary and Jesus bless her once, and Gayathri plays in the flowers.
   The Christmas version (data-version="christmas" in index.html) adds snow, Santa and his wish.
   Everything is worked out from the time alone, so the scene can be replayed or jumped into. */
export const WISH = ['May all your', 'wishes come true'];
export const BLESSING = { christmas: ['God bless you,', 'Gayathri'], normal: ['Bless you,', 'Gayathri'] };

export async function lastAct({ festive, THREE, scene, U, material, instanced, FOV, small, calm, PX, avatarMap, flowerMap, figures, T, rnd, smooth, lerp }) {
  const START = T.xmas + 2.5, CYCLE = 46, LANE = -1.5, PITCH = THREE.MathUtils.degToRad(13);
  const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const add = (p, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .62, ...o });
  const cam = { pos: V(0, 1.7, LANE + 15), aspect: 1, d: 20 };
  const fwd = V(0, Math.sin(PITCH), -Math.cos(PITCH)), up = V(0, Math.cos(PITCH), Math.sin(PITCH)), quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(PITCH, 0, 0));
  const spot = (nx, ny, d, out = V()) => out.copy(cam.pos).addScaledVector(fwd, d).addScaledVector(up, ny * d * FOV).add(V(nx * d * FOV * cam.aspect, 0, 0));

  root.add(new THREE.HemisphereLight(0xc8d6ff, 0x4a4470, 1.9));
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.7); sun.position.set(-4, 7, 9); root.add(sun);

  /* ---- Falling snow ---- */
  if (festive) {
    const n = small ? 1900 : 3400, p = [], s = [];
    for (let i = 0; i < n; i++) { p.push(rnd(), rnd(), rnd()); s.push(rnd(), rnd(.5, 1.5)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2));
    const o = new THREE.Points(g, material({
      transparent: true, depthWrite: false, uniforms: { uPx: PX },
      vertexShader: `attribute vec2 aS;uniform float uPx;varying float a;void main(){float t=uT*(uMove*.75+.25);vec3 b=vec3(30.,17.,26.);
        vec3 q=fract(position+vec3(sin(t*.35+aS.x*40.)*.014+t*.006,-t*(.045+.05*aS.y)*.9,0.))*b;vec3 p=vec3(q.x-15.,q.y-1.5,cameraPosition.z-1.4-q.z);
        vec4 v=viewMatrix*vec4(p,1.);float z=-v.z;a=uX*smoothstep(1.2,3.,z)*mix(.95,.5,smoothstep(8.,26.,z));gl_PointSize=clamp(aS.y*uPx*34./z,1.6*uPx,11.*uPx);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.86,.91,1.),a*smoothstep(1.,.25,d)*.9);}`,
    })); o.frustumCulled = false; o.renderOrder = 9; root.add(o);
  }

  /* ---- Snowy pines with lights, far behind ---- */
  root.userData.trees = [];
  if (festive) {
    const spots = []; for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, a = 3 + (i / 26) * 21 + rnd(-.6, .6); spots.push([side * a, LANE - 12 - rnd(0, 9), clamp(1.5 + a * .16, 1.7, 4.2) * rnd(.85, 1.2)]); }
    const cone = new THREE.ConeGeometry(1, 1, 9), green = std(0x1c4a3c, { roughness: .9 }), snow = std(0xc9d8f5, { roughness: .9 }), M = new THREE.Matrix4(), q = new THREE.Quaternion();
    const G = new THREE.InstancedMesh(cone, green, spots.length * 3), S = new THREE.InstancedMesh(cone, snow, spots.length * 3), lp = [], lc = [];
    spots.forEach(([x, z, h], i) => { for (let j = 0; j < 3; j++) { const r = h * (.34 - j * .085), y = h * (.24 + j * .25), H = h * .44; G.setMatrixAt(i * 3 + j, M.compose(V(x, y, z), q, V(r, H, r))); S.setMatrixAt(i * 3 + j, M.compose(V(x, y + H * .17, z + .01), q, V(r * .70, H * .70, r * .70)));
      for (let k = 0; k < 7; k++) { const a = rnd(0, 3.14), f = rnd(.75, 1); lp.push(x + Math.cos(a) * r * f, y - H * .44 + (1 - f) * H, z + Math.sin(a) * r * f + .05); lc.push(Math.floor(rnd(0, 3)), rnd(0, 6)); } } lp.push(x, h * 1.0, z); lc.push(3, 0); });
    G.frustumCulled = S.frustumCulled = false; root.add(G, S);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(lc, 2));
    const o = new THREE.Points(g, material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: PX },
      vertexShader: `attribute vec2 aS;uniform float uPx;varying vec3 c;void main(){c=aS.x<.5?vec3(1.,.12,.12):aS.x<1.5?vec3(.15,1.,.35):aS.x<2.5?vec3(1.,.68,.2):vec3(1.,.85,.4)*1.6;c*=uX*(.55+.45*sin(uT*2.2+aS.y*3.));vec4 v=viewMatrix*vec4(position,1.);gl_PointSize=uPx*(aS.x>2.5?230.:120.)/-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*(exp(-d*d*14.)*1.5+exp(-d*d*3.)*.25)*step(d,1.),1.);}` })); o.frustumCulled = false; root.add(o);
    root.userData.trees = [G, S];
  }

  /* ---- Santa, his sleigh and reindeer (only drawn at Christmas) ---- */
  const santa = new THREE.Group(), rig = new THREE.Group(); santa.add(rig); root.add(santa); const deer = [];
  const sph = new THREE.SphereGeometry(1, 20, 14), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 10), tube = (pts, r, n = 26) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 7);
  const red = std(0xc8102e), fur = std(0xf6f4ff, { roughness: .95 }), gold = std(0xffb42a, { metalness: .55, roughness: .3, emissive: 0x7a4200, emissiveIntensity: .5 }), skin = std(0xf0b48c), black = std(0x1a1620), brown = std(0x96602f), dark = std(0x4c2c18), tan = std(0xd9ab74);
  {
    const s = new THREE.Shape(); s.moveTo(-.62, .02); s.bezierCurveTo(-1.02, .12, -1.0, .6, -1.08, .98); s.bezierCurveTo(-.86, 1.02, -.78, .82, -.62, .6); s.bezierCurveTo(-.4, .4, .02, .44, .3, .5); s.bezierCurveTo(.5, .56, .62, .86, .86, .8); s.bezierCurveTo(.94, .62, .72, .5, .72, .3); s.bezierCurveTo(.7, .08, .5, .02, .3, .02); s.closePath();
    const body = new THREE.ExtrudeGeometry(s, { depth: .74, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3, curveSegments: 14 }); body.translate(0, 0, -.37); add(rig, body, red);
    const edge = s.getSpacedPoints(60).filter(p => p.y > .3).map(p => [p.x, p.y + .02, 0]);
    for (const z of [-.4, .4]) {
      add(rig, tube(edge.map(p => [p[0], p[1], z]), .034, 60), gold);
      add(rig, tube([[-1.0, -.2, z * .9], [-.4, -.24, z * .9], [.6, -.24, z * .9], [1.02, -.12, z * .9], [1.12, .14, z * .9], [.98, .26, z * .9]], .034, 34), gold);
      for (const x of [-.5, .1, .55]) add(rig, tube([[x, -.22, z * .9], [x + .03, .06, z * .8]], .024, 4), gold);
      add(rig, sph, gold, -.2, .28, z * 1.06).scale.set(.09, .09, .02);
    }
    const sack = add(rig, sph, std(0x7b4a24, { roughness: .9 }), -.66, .84, 0); sack.scale.set(.36, .42, .34);
    [[-.58, 1.24, .12, 0x1f9d55], [-.80, 1.18, -.08, 0xffc22e], [-.48, 1.16, -.16, 0x2f6fe0]].forEach(([x, y, z, c], i) => { const b = add(rig, new THREE.BoxGeometry(.22, .2, .2), std(c), x, y, z); b.rotation.set(.2 * i, .5 * i, .25 - .3 * i); add(b, new THREE.BoxGeometry(.226, .206, .05), fur); });
    const man = new THREE.Group(); man.position.set(-.08, .42, 0); rig.add(man); santa.userData.man = man;
    add(man, sph, red, 0, .40, 0).scale.set(.33, .40, .31); add(man, new THREE.TorusGeometry(.32, .035, 8, 28), black, 0, .34, 0).rotation.x = Math.PI / 2; add(man, new THREE.BoxGeometry(.1, .09, .03), gold, .16, .34, .29);
    add(man, sph, fur, .07, .50, .24).scale.set(.05, .26, .08);
    const head = new THREE.Group(); head.position.set(.03, .93, .03); head.rotation.y = -.75; man.add(head); // turned a little towards us
    add(head, sph, skin).scale.set(.185, .19, .185); add(head, sph, std(0xe88a76), 0, -.0, .19).scale.set(.045, .04, .045);
    for (const [x, y, z, r] of [[0, -.16, .11, .14], [-.09, -.11, .10, .10], [.09, -.11, .10, .10], [0, -.27, .09, .09], [-.15, -.04, .03, .07], [.15, -.04, .03, .07]]) add(head, sph, fur, x, y, z).scale.setScalar(r);
    for (const x of [-.055, .055]) { add(head, sph, fur, x, -.055, .185).scale.set(.065, .03, .04); add(head, sph, black, x * 1.25, .045, .172).scale.setScalar(.02); add(head, sph, fur, x * 1.25, .095, .165).scale.set(.04, .014, .02); }
    add(head, new THREE.TorusGeometry(.165, .055, 10, 26), fur, 0, .12, 0).rotation.x = Math.PI / 2 + .08; const hat = add(head, new THREE.ConeGeometry(.17, .38, 20), red, -.05, .30, -.03); hat.rotation.z = .38; add(head, sph, fur, -.13, .47, -.03).scale.setScalar(.07);
    const wave = new THREE.Group(); wave.position.set(.02, .60, .27); man.add(wave); add(wave, cap(.085, .24), red, 0, .19, 0); add(wave, new THREE.TorusGeometry(.085, .035, 8, 18), fur, 0, .34, 0).rotation.x = Math.PI / 2; add(wave, sph, std(0x1f7a45), 0, .43, 0).scale.set(.085, .1, .07); santa.userData.wave = wave;
    const hold = add(man, cap(.08, .26), red, .27, .50, -.16); hold.rotation.z = -1.15; add(man, sph, std(0x1f7a45), .46, .43, -.12).scale.setScalar(.08);
    const bodyG = cap(.17, .40), neckG = cap(.085, .24), headG = cap(.085, .13), leg1 = cap(.042, .17), leg2 = cap(.03, .17);
    for (let i = 0; i < (small ? 4 : 6); i++) {
      const d = new THREE.Group(), z = i % 2 ? .3 : -.3; d.position.set(1.6 + Math.floor(i / 2) * 1.12 + (i % 2 ? .06 : 0), .30, z); rig.add(d); const legs = [];
      add(d, bodyG, brown).rotation.z = Math.PI / 2; add(d, sph, tan, -.02, -.07, 0).scale.set(.27, .12, .14); const nk = add(d, neckG, brown, .37, .22, 0); nk.rotation.z = -.55; const hd = add(d, headG, brown, .56, .40, 0); hd.rotation.z = 1.25; add(d, sph, dark, .68, .365, 0).scale.setScalar(.045);
      for (const k of [-1, 1]) { add(d, sph, tan, .44, .50, k * .11).scale.set(.035, .07, .03); add(d, sph, black, .60, .435, k * .075).scale.setScalar(.018); add(d, tube([[.46, .50, k * .05], [.36, .68, k * .13], [.42, .88, k * .19]], .019, 10), tan); add(d, tube([[.39, .64, k * .11], [.52, .76, k * .16]], .015, 6), tan); add(d, tube([[.38, .76, k * .16], [.27, .86, k * .2]], .014, 6), tan); }
      add(d, sph, fur, -.41, .07, 0).scale.set(.07, .09, .06); add(d, new THREE.TorusGeometry(.145, .026, 8, 22), red, .27, .06, 0).rotation.y = Math.PI / 2 - .3; add(d, sph, gold, .36, -.09, 0).scale.setScalar(.045); add(d, new THREE.TorusGeometry(.176, .02, 8, 22), gold, -.04, 0, 0).rotation.y = Math.PI / 2;
      for (const [x, k, ph] of [[.25, -1, 0], [.25, 1, .5], [-.27, -1, 3.0], [-.27, 1, 3.5]]) { const L = new THREE.Group(), K = new THREE.Group(); L.position.set(x, -.07, k * .09); add(L, leg1, brown, 0, -.11, 0); K.position.y = -.22; L.add(K); add(K, leg2, dark, 0, -.11, 0); d.add(L); legs.push([L, K, ph]); }
      deer.push([d, legs, i]);
    }
    const far = small ? 3.1 : 4.2; for (const z of [-.18, .18]) add(rig, tube([[.42, .86, z * .5], [1.2, .62, z * 1.6], [2.0, .46, z * 2.4], [far, .44, z * 2.4]], .012, 40), gold);
    rig.position.x = small ? -1.05 : -1.6;
  }
  // golden dust behind the sleigh
  const NT = small ? 420 : 700, tp = new Float32Array(NT * 3), ts = new Float32Array(NT * 2), tr = Array.from({ length: NT }, () => [rnd(0, 2.6), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(-1.6, 1.4)]), tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('aS', new THREE.BufferAttribute(ts, 2));
  const dust = new THREE.Points(tg, material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: PX },
    vertexShader: `attribute vec2 aS;uniform float uPx;varying float a;void main(){vec4 v=viewMatrix*vec4(position,1.);a=aS.x*(.5+.5*sin(uT*9.+aS.y*50.));gl_PointSize=uPx*(40.+70.*fract(aS.y*7.))*aS.x/max(-v.z,1.);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.72,.28)*a*(exp(-d*d*12.)*2.+exp(-d*d*3.)*.3)*step(d,1.),1.);}` })); dust.frustumCulled = false; dust.renderOrder = 7; root.add(dust);

  // where Santa is, k seconds into the cycle: the wish, a far pass, and a low pass over the flowers
  function flight(k) {
    const tall = cam.aspect < 1, edge = 1 + (tall ? .95 : .42);
    if (k > -.4 && k < 9.6) { const u = clamp(k / 9.6, 0, 1); return { x: lerp(-edge, edge, u), y: (tall ? .66 : .76) + .05 * Math.sin(u * 7) - .05 * (1 - u), d: tall ? 11 : 13, dir: 1, s: 1 }; }
    if (k > 11.5 && k < 20.5) { const u = (k - 11.5) / 9; return { x: lerp(1.35, -1.35, u), y: (tall ? .85 : .80) - .06 * Math.sin(u * 3.14), d: tall ? 26 : 28, dir: -1, s: 1 }; }
    if (k > 39 && k < 46) { const u = (k - 39) / 7; return { x: lerp(-edge, edge, u), y: -.42 + .5 * (2 * u - 1) ** 2 * .5, d: tall ? 11 : 12, dir: 1, s: .9 }; }
    return null;
  }
  const rigScale = () => cam.aspect < 1 ? clamp(cam.aspect * 1.32, .5, .95) : 1.05;
  const p0 = V(), p1 = V(), qz = new THREE.Quaternion(), qy = new THREE.Quaternion(), Z = V(0, 0, 1), Y = V(0, 1, 0);
  function moveSanta(t, k) {
    const f = flight(k); santa.visible = !!f;
    if (f) {
      const g = flight(k + .05) || f; spot(f.x, f.y, f.d, p0); const slope = Math.atan2((g.y - f.y) * FOV, Math.abs(g.x - f.x) * FOV * cam.aspect + 1e-4) * (g === f ? 0 : 1);
      santa.position.copy(p0); santa.quaternion.copy(quat).multiply(qz.setFromAxisAngle(Z, f.dir * (slope + .03 * Math.sin(t * 2.1)))).multiply(qy.setFromAxisAngle(Y, -.30 * f.dir)); const s = rigScale() * f.s; santa.scale.set(s * f.dir, s, s);
      const w = santa.userData; w.wave.rotation.z = .25 + .45 * Math.sin(t * 6.5); w.wave.rotation.x = .15; w.man.position.y = .42 + .015 * Math.sin(t * 7);
      for (const [d, legs, i] of deer) { const a = t * 8.5 - Math.floor(i / 2) * .9 + (i % 2) * .3; d.position.y = .30 + .07 * Math.sin(a); d.rotation.z = .10 * Math.sin(a + 1.2); for (const [L, K, ph] of legs) { L.rotation.z = .75 * Math.sin(a + ph); K.rotation.z = -.55 - .5 * Math.cos(a + ph); } }
    }
    for (let i = 0; i < NT; i++) {
      const [life, a, b, c, off] = tr[i], age = (t * (.9 + .1 * b) + i * 7.31) % 2.6, h = flight(k - age); let v = 0;
      if (h && k - age > -.4) { spot(h.x, h.y, h.d, p1); const s = rigScale(); tp[i * 3] = p1.x - h.dir * s * (1.6 + .2 * a) + a * .25 * (1 + age) - h.dir * age * .15; tp[i * 3 + 1] = p1.y + s * .1 + b * .20 * (1 + age * 1.2) - age * age * .13; tp[i * 3 + 2] = p1.z + c * .3; v = (1 - age / 2.6) * Math.min(1, age * 5) * 1.5; }
      ts[i * 2] = v; ts[i * 2 + 1] = life;
    }
    tg.attributes.position.needsUpdate = tg.attributes.aS.needsUpdate = true; return f;
  }

  /* ---- Words written in gold ---- */
  await document.fonts.load('600 120px "Dancing Script"').catch(() => {});
  const dots = line => { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), f = '600 120px "Dancing Script",cursive'; x.font = f; const w = Math.ceil(x.measureText(line).width) + 50; c.width = w; c.height = 190; x.font = f; x.fillText(line, 25, 125); const d = x.getImageData(0, 0, w, 190).data, o = []; const st = 2.7; for (let j = 0; j < 190; j += st) for (let i = 0; i < w; i += st) { const a = i + rnd(-.7, .7), b = j + rnd(-.7, .7); if (d[(Math.round(clamp(b, 0, 189)) * w + Math.round(clamp(a, 0, w - 1))) * 4 + 3] > 120) o.push([(a - w / 2) / 120, (95 - b) / 120]); } return { o, w: (w - 50) / 120 }; };
  const blessing = BLESSING[festive ? 'christmas' : 'normal'], lines = [...WISH, ...blessing].map(dots), wg = new THREE.BufferGeometry(), total = lines.reduce((a, l) => a + l.o.length, 0);
  const wp = new Float32Array(total * 3), wa = new Float32Array(total * 4); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); wg.setAttribute('aS', new THREE.BufferAttribute(wa, 4));
  const wu = { uK: { value: -9 }, uB: { value: -9 }, uPS: { value: 1 }, uDot: { value: .03 } };
  const wordsObj = new THREE.Points(wg, material({ transparent: true, depthWrite: false, uniforms: wu,
    vertexShader: `attribute vec4 aS;uniform float uK,uB,uPS,uDot;varying float a;varying vec3 c;void main(){float k=aS.w>30.?uB:uK,in_=ease(aS.x,aS.x+.7,k),out_=1.-ease(aS.w,aS.w+1.6,k);
      vec3 p=position;p+=(1.-in_)*vec3(sin(aS.y*50.),cos(aS.y*33.)+.8,0.)*.55;p+=(1.-out_)*vec3(sin(aS.y*50.)*.5,-1.1*aS.z,0.);vec4 v=viewMatrix*vec4(p,1.);
      float tw=pow(.5+.5*sin(uT*(1.5+aS.z*3.)+aS.y*60.),10.);a=in_*out_;c=mix(vec3(1.,.62,.16),vec3(1.,.93,.72),.45+.4*aS.z)*(1.+tw*1.3+2.2*(1.-in_));gl_PointSize=max(1.5,uPS*uDot*(1.+.5*tw+(1.-in_))/-v.z);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying float a;varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,a*smoothstep(1.,.45,d));}` })); wordsObj.frustumCulled = false; wordsObj.renderOrder = 6; root.add(wordsObj);
  function layWords() {
    const tall = cam.aspect < 1, d = cam.d * 1.01, hw = d * FOV * cam.aspect, hh = d * FOV;                    // half the view, at that depth
    const at = tall ? [[0, .705, 1.05], [0, .60, 1.42], ...(festive ? [[0, .77, 1.24], [0, .665, .74]] : [[0, .765, .92], [0, .655, .80]])] : [[-.60, .30, .52], [.60, .30, .60], [-.60, .80, festive ? .5 : .40], [.60, .80, .34]];
    let n = 0; lines.forEach((l, i) => { const s = Math.min(at[i][2] * hw / l.w, (tall ? .17 : .27) * hh), c = spot(at[i][0], at[i][1], d);
      if (i === 0) wu.uDot.value = s * 2.7 / 120 * 1.75;
      for (const [x, y] of l.o) { wp[n * 3] = c.x + x * s; wp[n * 3 + 1] = c.y + y * s * up.y; wp[n * 3 + 2] = c.z + y * s * up.z; const nx = at[i][0] + x * s / hw, edge = 1 + (tall ? .95 : .42);
        wa[n * 4] = i < 2 ? 9.6 * (nx - (tall ? .75 : .30) + edge) / (2 * edge) + (tall ? 2.0 : 1.1) + rnd(0, .3) : 26 + (i - 2) * .9 + (x / l.w + .5) * 1.4 + rnd(0, .25); wa[n * 4 + 1] = rnd(); wa[n * 4 + 2] = rnd(); wa[n * 4 + 3] = i < 2 ? 19.4 : 35.2; n++; } });
    wg.attributes.position.needsUpdate = wg.attributes.aS.needsUpdate = true;
  }

  /* ---- The blessing: Mother Mary and Jesus, made of light and petals ---- */
  const FN = figures.n, bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), fp = Float32Array.from(new Int16Array(bytes(figures.pos).buffer), v => v / 30000), fm = bytes(figures.misc), fg = new THREE.BufferGeometry(), fpos = new Float32Array(FN * 3), fs = new Float32Array(FN * 4);
  for (let i = 0; i < FN; i++) { fpos.set([fp[i * 2], fp[i * 2 + 1], fm[i * 2]], i * 3); fs.set([rnd(), rnd(), rnd(), fm[i * 2 + 1] / 20000], i * 4); }
  fg.setAttribute('position', new THREE.BufferAttribute(fpos, 3)); fg.setAttribute('aC', new THREE.BufferAttribute(bytes(figures.rgb), 3, true)); fg.setAttribute('aS', new THREE.BufferAttribute(fs, 4));
  const fu = { uK: wu.uB, uPS: wu.uPS, uMary: { value: V() }, uJesus: { value: V() }, uH: { value: 5 }, uUp: { value: up } };
  const holy = new THREE.Points(fg, material({ uniforms: fu, alphaToCoverage: true,
    vertexShader: `attribute vec3 aC;attribute vec4 aS;uniform float uK,uPS,uH;uniform vec3 uMary,uJesus,uUp;varying vec3 c;varying float a;
      void main(){float who=position.z,s0=21.4+who*.5+aS.x*1.3+(.5-position.y)*.9,in_=ease(s0,s0+2.1,uK),go=34.9+aS.y*1.2+(.5+position.y)*1.3,out_=ease(go,go+2.2,uK);
      vec2 q=position.xy;float t=uT*uMove;q.x+=sin(t*.8+q.y*5.)*.004*(1.-q.y);vec3 b=who<.5?uMary:uJesus;b+=uUp*sin(t*.7+who*2.)*.05;
      vec3 p=b+vec3(q.x*uH,0.,0.)+uUp*q.y*uH;float an=aS.x*6.28+uK*1.4;float w=1.-in_;p+=vec3(cos(an)*(.4+aS.z*1.1)*w,0.,sin(an)*w)+uUp*w*(3.+4.*aS.y);
      p+=out_*(vec3(sin(aS.x*40.+uK)*.6,0.,0.)+uUp*(2.5+5.*aS.z));
      vec4 v=viewMatrix*vec4(p,1.);float loose=max(w,out_);a=min(in_*1.6,1.)*(1.-out_);float tw=pow(.5+.5*sin(t*(1.+aS.x*2.)+aS.y*40.),12.);
      c=mix(pow(aC,vec3(2.2))*1.12,vec3(1.,.78,.38)*1.5,clamp(loose*1.3,0.,1.))*(1.+.25*tw);gl_PointSize=max(1.3,uPS*uH*aS.w*mix(1.95,3.2,loose)*a/-v.z);if(a<.02)gl_PointSize=0.;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.,w=fwidth(d);float al=clamp((1.-d)/max(w,.001)+.5,0.,1.);if(al<.02||a<.02)discard;gl_FragColor=vec4(c,al);}` })); holy.frustumCulled = false; holy.renderOrder = 5; root.add(holy);
  const beamMat = who => material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...fu, uC: { value: who ? fu.uJesus.value : fu.uMary.value } },
    vertexShader: `uniform float uH;uniform vec3 uC,uUp;varying vec2 q;void main(){q=position.xy;vec3 p=uC+vec3(q.x*uH*.95,0.,-.3)+uUp*(q.y*.5+.32)*uH*1.95;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uK,uT;varying vec2 q;void main(){float on=smoothstep(20.8,23.,uK)*(1.-smoothstep(35.8,38.6,uK));float y=q.y*.5+.5,w=mix(.62,.26,y);float x=q.x/w;
      float b=exp(-x*x*2.2)*smoothstep(0.,.75,y)*(.75+.25*sin(q.x*26.+sin(uT*.4)*2.))*smoothstep(1.,.75,abs(q.x));float halo=exp(-dot(q*vec2(1.,1.75)+vec2(0.,.42),q*vec2(1.,1.75)+vec2(0.,.42))*2.6)*smoothstep(1.,.6,abs(q.x))*smoothstep(-1.,-.7,q.y);
      gl_FragColor=vec4(vec3(1.,.70,.30)*(b*.13+halo*.22)*on,1.);}` });
  for (const who of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), beamMat(who)); m.frustumCulled = false; m.renderOrder = 4; root.add(m); }

  /* ---- Gayathri, playing in the flowers ---- */
  const girl = new THREE.Group(), tumble = new THREE.Group(), body = new THREE.Group(), figure = new THREE.Group(); root.add(girl); girl.add(tumble); tumble.add(body); body.add(figure);
  const plane = (w, h, u0, u1, v0, v1) => { const g = new THREE.PlaneGeometry(w, h); g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u0, v1, u1, v1], 2)); return g; };
  const sprite = map => new THREE.MeshBasicMaterial({ map, transparent: false, alphaTest: .35, alphaToCoverage: true, side: THREE.DoubleSide });
  const faceMat = sprite(avatarMap); faceMat.color.setRGB(1.06, 1.02, 1.04); const headG = new THREE.Group(); body.add(headG); headG.position.set(0, .93, .05);
  const heads = [0, 1, 2, 3, 4].map(i => { const m = add(headG, plane(.80, .808, i / 5 + .001, (i + 1) / 5 - .001, 0, 1), faceMat, -.012, .285, 0); m.visible = !i; return m; });
  if (festive) { // her Santa cap
    const c = new THREE.Group(); c.position.set(.025, .535, .03); c.rotation.z = -.16; headG.add(c); const b = add(c, new THREE.TorusGeometry(.205, .058, 12, 30), fur); b.rotation.x = Math.PI / 2; b.scale.set(1, .55, 1); const k = add(c, new THREE.ConeGeometry(.20, .36, 22), red, .05, .17, 0); k.rotation.z = -.36; k.scale.z = .6; add(c, sph, fur, .19, .32, .02).scale.setScalar(.072);
  }
  // a red winter frock at Christmas; otherwise her own dark chudidar with its draped dupatta and a gold border
  const cloth = std(festive ? 0xd3122f : 0x3a413d, { side: THREE.DoubleSide, roughness: festive ? .62 : .8 }), trim = festive ? fur : gold, stocking = std(festive ? 0x2b2333 : 0x2a2f2d), arms = [], legsG = [], ring = Math.PI / 2;
  const cut = festive ? [[.075, .955], [.13, .915], [.155, .85], [.14, .76], [.125, .70], [.17, .60], [.25, .49], [.315, .40]] : [[.075, .955], [.135, .915], [.158, .85], [.145, .76], [.132, .69], [.165, .58], [.205, .45], [.25, .31]];
  const hemAt = cut[cut.length - 1], dress = add(figure, new THREE.LatheGeometry(cut.map(p => new THREE.Vector2(...p)), 30), cloth);
  const hem = add(figure, new THREE.TorusGeometry(hemAt[0] - .003, festive ? .042 : .017, 10, 34), trim, 0, hemAt[1], 0); hem.rotation.x = ring;
  let scarf = null;
  if (festive) { add(figure, new THREE.TorusGeometry(.125, .05, 10, 26), fur, 0, .93, 0).rotation.x = ring; add(figure, new THREE.TorusGeometry(.13, .02, 8, 26), gold, 0, .71, 0).rotation.x = ring; for (const y of [.84, .77]) add(figure, sph, gold, 0, y, .148).scale.setScalar(.017); }
  else {
    for (const [r, w, y, tilt] of [[.128, .040, .935, .10], [.148, .036, .895, .22], [.158, .030, .855, .34]]) { const f = add(figure, new THREE.TorusGeometry(r, w, 10, 30), cloth, 0, y, .012); f.rotation.x = ring + tilt; }   // the soft folds round her neck
    const g = new THREE.PlaneGeometry(1, 1, 10, 2); scarf = add(body, g, std(0x4a534e, { side: THREE.DoubleSide, roughness: .8 })); scarf.frustumCulled = false;
    const e = new THREE.PlaneGeometry(1, 1, 10, 1); scarf.userData.edge = add(body, e, gold); scarf.userData.edge.frustumCulled = false; gold.side = THREE.DoubleSide;
  }
  for (const k of [-1, 1]) {
    const S = new THREE.Group(), E = new THREE.Group(); S.position.set(k * .135, .865, 0); figure.add(S); add(S, cap(.052, .13), cloth, 0, -.09, 0); E.position.y = -.19; S.add(E); const hand = std(0xc98a62);
    if (festive) { add(E, cap(.044, .10), cloth, 0, -.06, 0); add(E, new THREE.TorusGeometry(.048, .022, 8, 18), fur, 0, -.125, 0).rotation.x = ring; }
    else { add(E, cap(.046, .03), cloth, 0, -.02, 0); add(E, cap(.034, .10), hand, 0, -.09, 0); for (const y of [-.118, -.134]) add(E, new THREE.TorusGeometry(.040, .008, 6, 18), gold, 0, y, 0).rotation.x = ring; }
    add(E, sph, hand, 0, -.175, 0).scale.set(.042, .052, .042); arms.push([S, E, k]);
    const H = new THREE.Group(), N = new THREE.Group(), shoe = festive ? dark : std(0xc98b2e, { metalness: .35, roughness: .45 }); H.position.set(k * .085, .43, 0); figure.add(H); add(H, cap(.054, .13), stocking, 0, -.09, 0); N.position.y = -.19; H.add(N); add(N, cap(festive ? .047 : .040, .11), stocking, 0, -.07, 0); if (festive) { add(N, cap(.056, .055), dark, 0, -.135, 0); add(N, new THREE.TorusGeometry(.056, .022, 8, 18), fur, 0, -.095, 0).rotation.x = ring; } add(N, sph, shoe, 0, -.185, .035).scale.set(.050, .042, .092); legsG.push([H, N, k]);
  }
  function drape(t, v) { // the loose end of the dupatta flies behind her
    if (!scarf) return; const p = scarf.geometry.attributes.position, e = scarf.userData.edge.geometry.attributes.position, back = clamp(-v * .5, -1, 1);
    for (let i = 0; i <= 10; i++) { const u = i / 10, x = -.10 + back * u * .52 + Math.sin(t * 7 - u * 5) * .035 * u, y = .90 - u * lerp(.50, .20, Math.abs(back)) + Math.sin(t * 9 - u * 6) * .045 * u * Math.abs(back), w = lerp(.07, .13, u); for (let j = 0; j <= 2; j++) p.setXYZ(j * 11 + i, x + (j - 1) * w * (1 - Math.abs(back)) * .9, y + (1 - j) * w * lerp(.15, 1, Math.abs(back)), -.13 - .05 * u + .02 * Math.sin(u * 9 + t * 6)); for (let j = 0; j < 2; j++) e.setXYZ(j * 11 + i, x + w * (1 - Math.abs(back)) * .9, y - w * lerp(.15, 1, Math.abs(back)) - j * .014, -.125 - .05 * u + .02 * Math.sin(u * 9 + t * 6)); }
    p.needsUpdate = e.needsUpdate = true; scarf.geometry.computeVertexNormals();
  }
  const flowerMat = sprite(flowerMap), blossom = (k, s) => plane(s, s, (k % 4) / 4 + .002, (k % 4 + 1) / 4 - .002, (k >> 2) / 2 + .002, ((k >> 2) + 1) / 2 - .002);
  // the flower sheet is stored upside down against the usual texture direction, so flip the rows
  const held = arms.map(([, E], i) => { const m = add(E, blossom(i ? 0 : 1, .26), flowerMat, 0, -.24, .05); return m; });
  const tossed = Array.from({ length: 12 }, (_, i) => { const m = add(root, blossom([0, 4, 5, 6, 3, 1, 7, 2][i % 8], .3), flowerMat); return m; });

  // what she does: where along the lane (9 = beside the name), and when she rolls, dances, jumps or prays
  const FIRST = { keys: [[-1.2, -.6], [0, -.6], [2.4, .35], [4, 1], [7.4, .8], [10, -.3], [11.6, -1], [13.4, -1], [16, -.8], [18, .3], [19.6, .95], [21.4, 9], [37.2, 9], [38.8, -.9], [42.6, .9], [44.4, .1], [46, -.6]], roll: [[2.4, 4], [10, 11.6], [18, 19.6]], dance: [[4.1, 7.5], [13.5, 16.1]], jump: [[11.7, 13.4], [37, 38]], pray: [[21.2, 37]] };
  const AGAIN = { keys: [[0, -.6], [2.4, .35], [4, 1], [7.4, .8], [10, -.3], [11.6, -1], [13.4, -1], [16, -.8], [18, .3], [19.6, .95], [23, .8], [25.6, -.3], [27.2, -1], [31, -.8], [33.4, .3], [35, .95], [38.4, -.7], [42.6, .9], [44.4, .1], [46, -.6]], roll: [[2.4, 4], [10, 11.6], [18, 19.6], [25.6, 27.2], [33.4, 35]], dance: [[4.1, 7.5], [13.5, 16.1], [19.7, 23], [27.3, 31]], jump: [[11.7, 13.4], [35.2, 36.4]], pray: [] };
  const DAY = { keys: [[-1.2, -.6], [0, -.6], [2.4, .35], [4, 1], [7.4, .8], [10, -.3], [11.6, -1], [13.4, 9], [29.4, 9], [31, -.9], [34.6, .6], [36.2, 1], [38.2, .85]], roll: [[2.4, 4], [10, 11.6], [34.6, 36.2]], dance: [[4.1, 7.5]], jump: [[29.3, 30.4]], pray: [[13.2, 29.2]] };
  const PLAY = { keys: [[0, .85], [2.6, -.3], [4.2, -1], [7.6, -.8], [10, .3], [11.6, .95], [13.4, .95], [16.4, .9], [18.8, -.5], [20.4, -1], [23.4, -.6], [26, .85]], roll: [[2.6, 4.2], [10, 11.6], [18.8, 20.4]], dance: [[4.3, 7.6], [13.6, 16.5], [20.5, 23.4]], jump: [[11.7, 13.4]], pray: [] };
  const plan = s => festive ? (s < CYCLE ? [FIRST, s] : [AGAIN, s % CYCLE]) : s < 38.2 ? [DAY, s] : [PLAY, (s - 38.2) % 26];
  const win = (k, a, b, e = .35) => smooth(a, a + e, k) * (1 - smooth(b - e, b, k)), doing = (s, what, e) => { const [p, k] = plan(s); let v = 0; for (const [a, b] of p[what]) v = Math.max(v, win(k, a, b, e)); return v; }, ease2 = u => u * u * (3 - 2 * u);
  const range = () => clamp(15 * FOV * cam.aspect - .75, 1.2, 5.2), side = v => v === 9 ? (cam.aspect < 1 ? 0 : .66) : v;
  const along = s => { const [{ keys }, k] = plan(s); for (let i = 1; i < keys.length; i++) if (k <= keys[i][0]) { const a = keys[i - 1][0], b = keys[i][0], u = (k - a) / (b - a); return lerp(side(keys[i - 1][1]), side(keys[i][1]), lerp(u, ease2(u), .65)); } return keys[keys.length - 1][1]; };
  const rolling = s => { const [p, k] = plan(s); for (const [a, b] of p.roll) if (k > a && k < b) return [(k - a) / (b - a), a]; return null; };
  const cyc = t => { const s = t - START; return s < 0 ? s : s % CYCLE; };
  function playGirl(t, santaAt) {
    const k = t - START, R = range(), x = along(k) * R, v = (along(k + .05) - along(k - .05)) * R / .1, run = smooth(.25, 1.1, Math.abs(v)), dir = v >= 0 ? 1 : -1, first = k < 0;
    const pop = first ? smooth(-1.2, -.35, k) : 1, dance = doing(k, 'dance'), jump = doing(k, 'jump'), pray = doing(k, 'pray', .8), rl = rolling(k);
    girl.visible = t > START - 1.25; const ph = x * (R > 3 ? 4.6 : 6.4), hop = Math.abs(Math.sin(ph)) * .07 * run + Math.abs(Math.sin(t * 4.4)) * (.13 * dance + .30 * jump);
    girl.position.set(x, (pop - 1) * 1.7 + (first ? .9 * Math.sin(clamp((k + 1.2) / 1.2, 0, 1) * Math.PI) : 0) + hop + .02, LANE); girl.scale.setScalar(R > 3 ? 1.5 : 1.16);
    // rolling over the flowers
    let roll = 0, tuck = 0; if (rl) { const [u] = rl; roll = -dir * ease2(u) * Math.PI * 2 * (R > 3 ? 2 : 1); tuck = Math.sin(u * Math.PI); }
    tumble.position.y = .62; body.position.y = -.62; tumble.rotation.z = roll - dir * .10 * run * (1 - tuck); tumble.position.y = .62 - .16 * tuck; body.scale.setScalar(1 - .06 * tuck);
    figure.rotation.y = lerp(0, dir * .95, run * (1 - tuck)) + dance * Math.sin(t * 2.2) * .9; figure.scale.x = 1; headG.rotation.z = .07 * Math.sin(t * 3.1) * (1 - pray) + (dance * .13 * Math.sin(t * 4.4)); headG.position.y = .90 + .012 * Math.sin(ph * 2) * run; drape(t, v * (1 - tuck));
    const up_ = santaAt && !rl; const hi = rl || (dance > .5 && !up_) ? 4 : pray > .5 || jump > .5 ? 3 : run > .3 ? (dir > 0 ? 2 : 1) : up_ ? (santaAt.x * cam.aspect * 15 * FOV > x + 1 ? 2 : santaAt.x * cam.aspect * 15 * FOV < x - 1 ? 1 : 3) : 0; heads.forEach((m, i) => { m.visible = i === hi; });
    for (const [S, E, s] of arms) {
      const sw = Math.sin(ph) * s; let ax = sw * 1.0 * run, az = s * (.28 + .12 * run), ex = -.9 * run - .25;
      const lift = Math.max(dance, jump, tuck); az = lerp(az, s * (2.45 + .35 * Math.sin(t * 5 + s)), lift); ax = lerp(ax, 0, lift); ex = lerp(ex, -.25, lift); az = lerp(az, s * .22, pray); ax = lerp(ax, -.62, pray); ex = lerp(ex, -1.45, pray);
      S.rotation.set(ax, 0, az); E.rotation.set(ex, 0, lerp(0, -s * .62, pray));
    }
    held.forEach(m => { m.visible = pray < .4; m.rotation.z = t * 1.3; });
    for (const [H, N, s] of legsG) { const sw = Math.sin(ph + (s > 0 ? 0 : Math.PI)); H.rotation.x = lerp(-sw * .95 * run, -1.35, tuck) + dance * .3 * Math.sin(t * 4.4 + s); N.rotation.x = lerp((.25 + .85 * Math.max(0, Math.cos(ph + (s > 0 ? 0 : Math.PI)))) * run, 1.7, tuck) + (jump + dance) * .5 * Math.abs(Math.sin(t * 4.4)); H.rotation.z = s * .05; }
    hem.scale.setScalar(!festive ? 1 : 1 + .05 * Math.sin(t * 6) * (dance + run)); dress.scale.z = 1; figure.rotation.x = 0;
    // flowers she throws
    tossed.forEach((m, i) => { const per = 2.0, age = ((t + i * per / 12) % per), k0 = k - age, on = doing(k0, 'dance', .1) > .5 && k0 > 0; m.visible = on; if (!on) return; const a = i * 2.4 + Math.floor((t + i * per / 12) / per) * 1.7, X = along(k0) * R; m.position.set(X + Math.cos(a) * (.12 + age * .75), 1.95 + age * 2.7 - age * age * 1.75, LANE - .16 + Math.sin(a) * age * .25); m.rotation.z = age * 4 + i; m.scale.setScalar(clamp(Math.min(age * 6, (per - age) * 3), .01, 1)); });
    // flowers that fly up where she runs and rolls (the garden's own shader moves them)
    for (let i = 0; i < 12; i++) { const tk = (Math.floor(t / .2) - i) * .2, kk = tk - START, sp = Math.abs(along(kk + .05) - along(kk - .05)) * R / .1, pw = tk < START - 1.2 ? 0 : tk < START - .7 ? 1.25 : rolling(kk) ? 1.25 : smooth(.4, 1.6, sp) * .62 + doing(kk, 'dance', .1) * .35; U.uKick.value[i].set(along(kk) * R, LANE + .1, tk, pw); }
  }

  /* ---- Where her portrait looks ---- */
  const gaze = new THREE.Vector2(), aim = new THREE.Vector2(), face = V();
  function look(f, b, dt) {
    if (f) aim.set((f.x - face.x) * (cam.aspect < 1 ? 1.5 : 1.7), (f.y - face.y) * 1.9);
    else if (b > 22 && b < 36.5) { const s = b < 27.5 || b > 33.5 ? -1 : 1; aim.set(s * (cam.aspect < 1 ? .85 : .8), .45); if (b > 34.8) aim.set(0, 1); } else aim.set(0, 0);
    aim.clampScalar(-1, 1); gaze.lerp(aim, 1 - Math.exp(-dt * 6)); U.uGaze.value.set(gaze.x < 0 ? gaze.x * 7.4 : gaze.x * 4.6, gaze.y > 0 ? -gaze.y * 2.3 : -gaze.y * 1.9);
  }

  let lastT = 0;
  return {
    PITCH, camera: cam,
    ready(renderer, camera) { root.visible = true; renderer.compile(scene, camera); root.visible = false; },   // prepare early, so snow starts without a hitch
    layout(aspect, d, h) { cam.aspect = aspect; cam.d = d; wu.uPS.value = h * PX.value / (2 * FOV) * 1; layWords(); const tall = aspect < 1; spot(tall ? -.66 : -.60, tall ? .27 : .20, d * .93, fu.uMary.value); spot(tall ? .66 : .60, tall ? .27 : .20, d * .93, fu.uJesus.value); fu.uH.value = d * .93 * FOV * (tall ? .56 : .98); },
    update(t, faceNdc) {
      const on = t > T.xmas - .1; root.visible = on; const dt = clamp(Math.abs(t - lastT), 0, .2); lastT = t; if (!on) { U.uGaze.value.set(0, 0); U.uKick.value.forEach(k => k.set(0, 0, -99, 0)); return ''; }
      const k = cyc(t), b = t - START + (festive ? 0 : 8); wu.uK.value = !festive || t < START ? -9 : k; wu.uB.value = t < START ? -9 : b;   // the blessing comes once face.copy(faceNdc); root.userData.trees.forEach(m => { m.scale.y = Math.max(.001, smooth(T.xmas, T.xmas + 3, t)); });
      const f = calm || !festive ? null : moveSanta(t, k); if (!f) santa.visible = false; dust.visible = festive && !calm; playGirl(t, f); look(f, b, dt);
      U.uBless.value = smooth(23, 26, b) * (1 - smooth(35, 38, b)) * (t > START ? 1 : 0);
      return t < START ? '' : b > 26 && b < 35.2 ? blessing.join(' ') : festive && k > 3 && k < 19.4 ? WISH.join(' ') : '';
    },
  };
}
