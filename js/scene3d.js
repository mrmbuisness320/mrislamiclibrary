/* Real 3D mosque scene (three.js).
   - a modelled mosque: domes, four minarets, arched facade, portico, courtyard, reflecting pool, cypress trees, lamps
   - sun and moon cross the sky using the real sunrise / sunset of the visitor's location, with the real moon phase
   - drifting clouds, twinkling stars, glittering gold, glowing windows at night
   Falls back to the flat scene (scene.js) when WebGL is not available. */
const Scene3D = (() => {
  const { clamp, lerp, pick, PAL, nowFn, state } = Scene.helpers;
  const D2R = Math.PI / 180;
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let _ok = null;
  const supported = () => {
    if (_ok !== null) return _ok;
    try {
      const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
      _ok = !!(window.THREE && gl);
      const e = gl && gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext();
    } catch { _ok = false; }
    return _ok;
  };

  /* ---------- procedural textures (shared) ---------- */
  const TEX = {};
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    return new THREE.CanvasTexture(c);
  }
  const glowTex = () => TEX.glow || (TEX.glow = canvasTex(256, 256, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.22, 'rgba(255,255,255,.6)'); r.addColorStop(0.55, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  }));
  const cloudTex = () => TEX.cloud || (TEX.cloud = canvasTex(256, 128, (g, w, h) => {
    const rnd = rng(5);
    for (let i = 0; i < 30; i++) {
      const x = w * (0.16 + 0.68 * rnd()), y = h * (0.52 + 0.2 * (rnd() - 0.5)) - Math.sin((x / w) * Math.PI) * h * 0.1, r = h * (0.16 + 0.2 * rnd());
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  }));
  const moonTex = () => TEX.moon || (TEX.moon = canvasTex(512, 256, (g, w, h) => {
    const rnd = rng(17);
    g.fillStyle = '#d6d3c6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { // dark maria
      const x = rnd() * w, y = h * (0.2 + 0.6 * rnd()), r = 20 + rnd() * 52, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(110,108,100,.5)'); gr.addColorStop(1, 'rgba(110,108,100,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    for (let i = 0; i < 150; i++) { // craters
      const x = rnd() * w, y = rnd() * h, r = 2 + rnd() * 9, gr = g.createRadialGradient(x, y, r * 0.2, x, y, r);
      gr.addColorStop(0, 'rgba(90,88,82,.4)'); gr.addColorStop(0.8, 'rgba(90,88,82,.15)'); gr.addColorStop(1, 'rgba(255,255,250,.35)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  }));
  const tileTex = () => {
    if (TEX.tile) return TEX.tile;
    const t = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#f1e6c6'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#0f7a55'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
      g.strokeStyle = '#c9a227'; g.lineWidth = 3;
      for (const rot of [0, Math.PI / 4]) { g.save(); g.translate(w / 2, h / 2); g.rotate(rot); g.strokeRect(-70, -70, 140, 140); g.restore(); }
      g.fillStyle = '#0f7a55'; g.beginPath(); g.arc(w / 2, h / 2, 20, 0, 7); g.fill();
      g.fillStyle = '#e6c65a'; g.beginPath(); g.arc(w / 2, h / 2, 9, 0, 7); g.fill();
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.25, 0.25); t.anisotropy = 4;
    return (TEX.tile = t);
  };

  /* ---------- geometry helpers ---------- */
  const shadowOn = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const place = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const box = (w, h, d, mat, x, y, z) => place(shadowOn(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)), x, y, z);
  const cyl = (rt, rb, h, seg, mat, x, y, z) => place(shadowOn(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat)), x, y, z);
  const cone = (r, h, seg, mat, x, y, z) => place(shadowOn(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat)), x, y, z);
  const ball = (r, mat, x, y, z) => place(shadowOn(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat)), x, y, z);

  let _dome = null;
  function domeGeo() {
    if (_dome) return _dome;
    const pts = [[2.55, 0], [2.75, 0.35], [2.95, 0.9], [2.92, 1.5], [2.6, 2.1], [1.95, 2.65], [1.25, 3.05], [0.6, 3.4], [0.18, 3.7], [0, 3.9]].map(p => new THREE.Vector2(p[0], p[1]));
    return (_dome = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(48), 56));
  }
  function crescentGeo(r) {
    const ri = r * 0.8, d = r * 0.38, x0 = (d * d + r * r - ri * ri) / (2 * d), y0 = Math.sqrt(r * r - x0 * x0);
    const a = Math.atan2(y0, x0), b = Math.atan2(y0, x0 - d), s = new THREE.Shape();
    s.absarc(0, 0, r, a, 2 * Math.PI - a, false);
    s.absarc(d, 0, ri, 2 * Math.PI - b, b, true);
    const g = new THREE.ExtrudeGeometry(s, { depth: r * 0.28, bevelEnabled: false, curveSegments: 24 });
    g.translate(0, 0, -r * 0.14); return g;
  }
  function archPath(x, w, h) {
    const hs = h - w * 0.78, p = new THREE.Path();
    p.moveTo(x - w / 2, 0); p.lineTo(x - w / 2, hs);
    p.quadraticCurveTo(x - w / 2, hs + w * 0.45, x, hs + w * 0.78);
    p.quadraticCurveTo(x + w / 2, hs + w * 0.45, x + w / 2, hs);
    p.lineTo(x + w / 2, 0); p.closePath(); return p;
  }

  /* ---------- the mosque ---------- */
  function buildMosque(M) {
    const g = new THREE.Group(), add = m => (g.add(m), m);
    const domeAt = (x, y, z, s, mat) => { const m = shadowOn(new THREE.Mesh(domeGeo(), mat || M.dome)); m.position.set(x, y, z); m.scale.setScalar(s); return add(m); };
    const crescentAt = (x, y, z, s) => { const m = shadowOn(new THREE.Mesh(crescentGeo(1), M.gold)); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.z = Math.PI / 2.3; return add(m); };

    // platform + steps
    add(box(19, 0.5, 13, M.stone, 0, 0.25, 0));
    add(box(11, 0.22, 1, M.stone, 0, 0.11, 7.0));
    add(box(9.4, 0.4, 0.7, M.stone, 0, 0.2, 6.85));
    // hall + cornice
    add(box(9, 3.7, 6, M.plaster, 0, 2.35, 0));
    add(box(9.5, 0.3, 6.5, M.trim, 0, 4.35, 0));
    for (let i = 0; i < 19; i++) add(box(0.34, 0.42, 0.26, M.trim, -4.5 + i * 0.5, 4.71, 3.15));
    // central drum + dome
    add(cyl(2.6, 2.7, 1.5, 48, M.plaster, 0, 5.25, 0));
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, w = box(0.5, 0.85, 0.14, M.glow, Math.sin(a) * 2.64, 5.25, Math.cos(a) * 2.64); w.rotation.y = a; w.castShadow = false; add(w);
    }
    add(cyl(2.9, 2.9, 0.2, 48, M.trim, 0, 6.1, 0));
    domeAt(0, 6.2, 0, 1);
    add(place(shadowOn(new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.07, 8, 56), M.gold)), 0, 6.3, 0)).rotation.x = Math.PI / 2;
    add(cyl(0.05, 0.1, 1.1, 10, M.gold, 0, 10.65, 0)); add(ball(0.17, M.gold, 0, 10.2, 0));
    crescentAt(0, 11.55, 0, 0.62);
    // side domes
    for (const sx of [-1, 1]) {
      add(cyl(1.02, 1.07, 0.9, 32, M.plaster, sx * 3.7, 4.95, 0));
      domeAt(sx * 3.7, 5.4, 0, 0.4);
      add(cyl(0.035, 0.06, 0.55, 8, M.gold, sx * 3.7, 7.2, 0)); crescentAt(sx * 3.7, 7.7, 0, 0.26);
    }
    // corner domelets
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add(cyl(0.5, 0.55, 0.6, 20, M.plaster, sx * 4.1, 4.8, sz * 2.6)); domeAt(sx * 4.1, 5.1, sz * 2.6, 0.2); add(ball(0.07, M.gold, sx * 4.1, 5.95, sz * 2.6));
    }
    // arched facade (real openings) with glowing interior behind
    const sh = new THREE.Shape(); sh.moveTo(-4.5, 0); sh.lineTo(4.5, 0); sh.lineTo(4.5, 3.7); sh.lineTo(-4.5, 3.7); sh.closePath();
    [[0, 2.2, 3.3], [-2.35, 1.1, 2.4], [2.35, 1.1, 2.4], [-3.8, 0.8, 2.1], [3.8, 0.8, 2.1]].forEach(o => sh.holes.push(archPath(o[0], o[1], o[2])));
    const facade = shadowOn(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false, curveSegments: 18 }), M.plaster));
    facade.position.set(0, 0.5, 3.0); add(facade);
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.7), M.glow); inner.position.set(0, 2.35, 3.02); add(inner);
    // portico
    add(box(4.0, 0.28, 1.9, M.trim, 0, 4.1, 3.9));
    for (const sx of [-1, 1]) { add(cyl(0.17, 0.21, 3.5, 16, M.plaster, sx * 1.75, 2.25, 4.6)); add(ball(0.24, M.gold, sx * 1.75, 4.0, 4.6)); add(cyl(0.3, 0.3, 0.12, 16, M.gold, sx * 1.75, 0.56, 4.6)); }
    add(box(4.4, 0.12, 0.2, M.gold, 0, 4.28, 4.85));
    // minarets
    const minaret = (x, z) => {
      const m = new THREE.Group(); m.position.set(x, 0, z); const a = o => (m.add(o), o);
      a(box(1.1, 3.4, 1.1, M.plaster, 0, 2.2, 0)); a(box(1.35, 0.25, 1.35, M.trim, 0, 4.0, 0));
      a(cyl(0.46, 0.52, 4.0, 8, M.plaster, 0, 6.1, 0));
      a(cyl(0.9, 0.75, 0.3, 18, M.trim, 0, 8.25, 0));
      const rail = (r, y, n) => {
        const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 8, 28), M.gold); t.rotation.x = Math.PI / 2; t.position.y = y; a(t);
        for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2; a(cyl(0.035, 0.035, y - (y > 9 ? 11.0 : 8.4) + 0.4, 6, M.gold, Math.sin(an) * r, (y + (y > 9 ? 11.0 : 8.4) - 0.4) / 2, Math.cos(an) * r)); }
      };
      rail(0.86, 8.85, 14);
      a(cyl(0.34, 0.4, 2.3, 12, M.plaster, 0, 9.5, 0));
      a(cyl(0.64, 0.52, 0.26, 16, M.trim, 0, 10.78, 0));
      rail(0.6, 11.2, 10);
      a(cyl(0.26, 0.3, 1.3, 12, M.plaster, 0, 11.7, 0));
      a(cone(0.5, 1.8, 16, M.dome, 0, 13.25, 0));
      a(cyl(0.03, 0.045, 0.7, 6, M.gold, 0, 14.5, 0));
      const cr = shadowOn(new THREE.Mesh(crescentGeo(1), M.gold)); cr.scale.setScalar(0.26); cr.position.y = 15.0; cr.rotation.z = Math.PI / 2.3; a(cr);
      for (const sz of [-1, 1]) for (const y of [1.6, 2.5, 3.3]) { const w = box(0.16, 0.5, 0.05, M.glow, 0, y + 0.5, sz * 0.57); w.castShadow = false; a(w); }
      for (const sz of [-1, 1]) { const w = box(0.12, 0.55, 0.05, M.glow, 0, 6.2, sz * 0.5); w.castShadow = false; a(w); }
      g.add(m);
    };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) minaret(sx * 5.9, sz * 3.2);
    return g;
  }

  const VARIANTS = {
    hero: { vfov: 40, fitW: 19, needH: 44, ground: 0.25, camY: 3.5, pr: 1.75, shadows: true, stars: 900, drag: true, sunEl: 24, ampX: 0.9 },
    banner: { vfov: 40, fitW: 20, needH: 12.5, ground: -0.33, camY: 5, pr: 1.25, shadows: false, stars: 500, drag: false, fps: 30, sunEl: 32, ampX: 0.9 },
    full: { vfov: 52, fitW: 20, needH: 30, ground: 0.16, camY: 3, pr: 1.5, shadows: true, stars: 1200, drag: false, sunEl: 34, ampX: 0.85 }
  };

  /* ---------- shaders ---------- */
  const SKY_V = 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
  const SKY_F = `uniform vec3 uTop,uMid,uBot,uSunDir,uSunCol,uMoonDir; uniform float uSunI,uMoonI; varying vec3 vDir;
    void main(){ vec3 d = normalize(vDir); float h = d.y;
      vec3 col = mix(uBot, uMid, smoothstep(-0.02, 0.22, h)); col = mix(col, uTop, smoothstep(0.18, 0.85, h));
      float s = max(dot(d, uSunDir), 0.0); col += uSunCol*(pow(s,5.0)*0.35 + pow(s,40.0)*0.5 + pow(s,400.0)*1.2)*uSunI;
      float m = max(dot(d, uMoonDir), 0.0); col += vec3(0.55,0.68,0.9)*pow(m,60.0)*0.35*uMoonI;
      col *= mix(0.5, 1.0, smoothstep(-0.35, 0.0, h));
      gl_FragColor = vec4(col,1.0); }`;
  const STAR_V = `attribute float aSize; attribute float aPh; uniform float uTime,uScale; varying float vA;
    void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv;
      float tw = 0.5+0.5*sin(uTime*(1.2+aPh*2.0)+aPh*40.0); vA = 0.35+0.65*tw; gl_PointSize = aSize*uScale*(0.8+0.6*tw); }`;
  const STAR_F = `uniform float uNight; varying float vA; void main(){ vec2 c = gl_PointCoord-0.5; float a = smoothstep(0.5,0.0,length(c)); gl_FragColor = vec4(1.0,0.96,0.82,a*vA*uNight); }`;
  const SPARK_V = `attribute float aSize; attribute float aPh; uniform float uTime,uScale; varying float vA;
    void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv;
      float tw = pow(max(0.0, sin(uTime*(1.1+aPh*1.6)+aPh*50.0)), 5.0); vA = tw; gl_PointSize = aSize*uScale*tw*(60.0/-mv.z); }`;
  const SPARK_F = `varying float vA; void main(){ vec2 c = gl_PointCoord-0.5;
      float cr = max(exp(-abs(c.x)*26.0)*exp(-abs(c.y)*3.5), exp(-abs(c.y)*26.0)*exp(-abs(c.x)*3.5)); float core = exp(-length(c)*10.0);
      gl_FragColor = vec4(1.0,0.93,0.65,(cr+core)*vA); }`;
  const MOON_V = 'varying vec3 vN; varying vec2 vUv; void main(){ vN = normalize(mat3(modelMatrix)*normal); vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
  const MOON_F = `uniform sampler2D uTex; uniform vec3 uL; varying vec3 vN; varying vec2 vUv;
    void main(){ float l = clamp(dot(normalize(vN), normalize(uL)), 0.0, 1.0); float lit = smoothstep(0.0, 0.18, l)*(0.35+0.75*l);
      vec3 tex = texture2D(uTex, vUv).rgb; gl_FragColor = vec4(tex*(0.045+lit*1.05), 1.0); }`;

  /* ---------- scene instances ---------- */
  const LIVE = new Set(); let raf = 0;
  function loop(ms) { raf = requestAnimationFrame(loop); if (document.hidden) return; LIVE.forEach(s => s.tick(ms)); }

  function create(host, variant) {
    const V = VARIANTS[variant] || VARIANTS.hero;
    const el = document.createElement('div'); el.className = 'scene s3d ' + variant;
    const canvas = document.createElement('canvas'); el.appendChild(canvas); host.appendChild(el);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, V.pr));
    renderer.shadowMap.enabled = V.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x0a4a37, 60, 420);
    const camera = new THREE.PerspectiveCamera(V.vfov, 1.2, 0.5, 2500);
    const disposables = [];
    const own = o => (disposables.push(o), o);

    /* materials */
    const M = {
      plaster: own(new THREE.MeshStandardMaterial({ color: 0xf4ebd3, roughness: 0.9 })),
      trim: own(new THREE.MeshStandardMaterial({ color: 0xe6d6a6, roughness: 0.8 })),
      stone: own(new THREE.MeshStandardMaterial({ color: 0xd9ccaa, roughness: 0.95 })),
      dome: own(new THREE.MeshPhongMaterial({ color: 0x0f8c68, specular: 0x9bffe0, shininess: 70, emissive: 0x03281d, side: THREE.DoubleSide })),
      gold: own(new THREE.MeshPhongMaterial({ color: 0xe9c95a, specular: 0xfff3b0, shininess: 100, emissive: 0x2f2300 })),
      glow: own(new THREE.MeshStandardMaterial({ color: 0x1f3a33, roughness: 0.4, emissive: 0xffc650, emissiveIntensity: 0.12 }))
    };

    /* sky, stars, sun, moon, clouds */
    const skyU = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, -1, 0) }, uSunCol: { value: new THREE.Color(1, 0.7, 0.4) }, uMoonDir: { value: new THREE.Vector3(0, -1, 0) }, uSunI: { value: 0 }, uMoonI: { value: 0 } };
    const sky = new THREE.Mesh(own(new THREE.SphereGeometry(1800, 32, 20)), own(new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false })));
    sky.renderOrder = -10; scene.add(sky);

    const rnd = rng(23), sp = new Float32Array(V.stars * 3), ss = new Float32Array(V.stars), sph = new Float32Array(V.stars);
    for (let i = 0; i < V.stars; i++) {
      const u = rnd(), v = 0.03 + rnd() * 0.97, th = u * Math.PI * 2, r = Math.sqrt(1 - v * v), R = 1500;
      sp[i * 3] = Math.cos(th) * r * R; sp[i * 3 + 1] = v * R; sp[i * 3 + 2] = Math.sin(th) * r * R; ss[i] = 1.6 + rnd() * rnd() * 5; sph[i] = rnd();
    }
    const sg = own(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aSize', new THREE.BufferAttribute(ss, 1)); sg.setAttribute('aPh', new THREE.BufferAttribute(sph, 1));
    const starU = { uTime: { value: 0 }, uScale: { value: 1 }, uNight: { value: 0 } };
    const stars = new THREE.Points(sg, own(new THREE.ShaderMaterial({ uniforms: starU, vertexShader: STAR_V, fragmentShader: STAR_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    stars.renderOrder = -9; stars.frustumCulled = false; scene.add(stars);

    const spriteMat = (map, color, add) => own(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
    const sunGlow = new THREE.Sprite(spriteMat(glowTex(), 0xffd27a, true)); sunGlow.scale.set(260, 260, 1); scene.add(sunGlow);
    const sunCore = new THREE.Sprite(spriteMat(glowTex(), 0xfff6d0, true)); sunCore.scale.set(80, 80, 1); scene.add(sunCore);
    const moonU = { uTex: { value: moonTex() }, uL: { value: new THREE.Vector3(0, 0, 1) } };
    const moon = new THREE.Mesh(own(new THREE.SphereGeometry(24, 40, 28)), own(new THREE.ShaderMaterial({ uniforms: moonU, vertexShader: MOON_V, fragmentShader: MOON_F, fog: false })));
    scene.add(moon);
    const moonGlow = new THREE.Sprite(spriteMat(glowTex(), 0x9bb8ff, true)); moonGlow.scale.set(190, 190, 1); scene.add(moonGlow);

    const clouds = [], cr = rng(41);
    for (let i = 0; i < 15; i++) {
      const sc = 90 + cr() * 150, c = new THREE.Sprite(spriteMat(cloudTex(), 0xffffff, false));
      c.scale.set(sc, sc * 0.45, 1); c.position.set(-380 + cr() * 760, 70 + cr() * 190, -520 - cr() * 400); c.userData.v = 3 + cr() * 7; scene.add(c); clouds.push(c);
    }

    /* lights */
    const hemi = new THREE.HemisphereLight(0xbfe6d8, 0x2a6a4c, 0.8); scene.add(hemi);
    const sunL = new THREE.DirectionalLight(0xfff0d0, 1.2); sunL.target.position.set(0, 4, 0); scene.add(sunL, sunL.target);
    if (V.shadows) {
      sunL.castShadow = true; sunL.shadow.mapSize.set(1536, 1536); const sc = sunL.shadow.camera; sc.left = -17; sc.right = 17; sc.top = 20; sc.bottom = -9; sc.near = 5; sc.far = 130; sunL.shadow.bias = -0.0006; sunL.shadow.normalBias = 0.06;
    }
    const moonL = new THREE.DirectionalLight(0x9fb4ff, 0); moonL.target.position.set(0, 4, 0); scene.add(moonL, moonL.target);
    const warm1 = new THREE.PointLight(0xffc86b, 0, 26, 2); warm1.position.set(0, 3, 8.5); scene.add(warm1);
    const warm2 = new THREE.PointLight(0xffd98a, 0, 22, 2); warm2.position.set(0, 9, 4); scene.add(warm2);
    const glint = new THREE.PointLight(0xfff0c0, 0, 40, 2); scene.add(glint);

    /* ground, courtyard, pool, trees, lamps */
    const courtyard = new THREE.Shape(); courtyard.moveTo(-16, -16); courtyard.lineTo(16, -16); courtyard.lineTo(16, 8); courtyard.lineTo(-16, 8); courtyard.closePath();
    const poolHole = new THREE.Path(); poolHole.moveTo(-2.1, -15.2); poolHole.lineTo(2.1, -15.2); poolHole.lineTo(2.1, -8.2); poolHole.lineTo(-2.1, -8.2); poolHole.closePath();
    courtyard.holes.push(poolHole);
    const floor = new THREE.Mesh(own(new THREE.ShapeGeometry(courtyard)), own(new THREE.MeshStandardMaterial({ map: tileTex(), roughness: 0.75, side: THREE.DoubleSide })));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const field = new THREE.Shape(); field.absarc(0, 0, 1700, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hole.moveTo(-16, -16); hole.lineTo(-16, 8); hole.lineTo(16, 8); hole.lineTo(16, -16); hole.closePath(); field.holes.push(hole);
    const grass = new THREE.Mesh(own(new THREE.ShapeGeometry(field, 48)), own(new THREE.MeshStandardMaterial({ color: 0x2b8057, roughness: 1, side: THREE.DoubleSide })));
    grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
    const poolMat = own(new THREE.MeshPhongMaterial({ color: 0x0b5a55, specular: 0xffffff, shininess: 160, transparent: true, opacity: 0.55, depthWrite: false }));
    const pool = new THREE.Mesh(own(new THREE.PlaneGeometry(4.2, 7)), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.03, 11.7); scene.add(pool);
    for (const [w, d, x, z] of [[4.8, 0.3, 0, 8.05], [4.8, 0.3, 0, 15.35], [0.3, 7.3, -2.25, 11.7], [0.3, 7.3, 2.25, 11.7]]) { const b = box(w, 0.22, d, M.trim, x, 0.11, z); b.castShadow = false; scene.add(b); }

    const treeMat = own(new THREE.MeshStandardMaterial({ color: 0x1b5e3c, roughness: 1 }));
    const swayers = [];
    for (const [x, z] of [[-10.5, 8], [10.5, 8], [-10.5, 15], [10.5, 15]]) {
      const t = new THREE.Group(); t.position.set(x, 0, z);
      [[1.1, 2.6, 1.3], [0.85, 2.4, 2.9], [0.55, 2.0, 4.3]].forEach(c => t.add(cone(c[0], c[1], 14, treeMat, 0, c[2], 0)));
      t.add(cyl(0.12, 0.16, 0.8, 8, M.stone, 0, 0.4, 0)); scene.add(t); swayers.push({ g: t, ph: x + z, amp: 0.018 });
    }
    // leafy broadleaf trees (sway in the wind, day and night)
    const leafGeo = own(new THREE.IcosahedronGeometry(1, 1)), barkMat = own(new THREE.MeshStandardMaterial({ color: 0x5b4330, roughness: 1 }));
    const leafMats = [0x2f8a4f, 0x3f9f5a, 0x237548, 0x57b06a].map(c => own(new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true })));
    const rr = rng(7);
    for (const [x, z, sc] of [[-13, 3, 1.25], [13.5, 2, 1.35], [-17, 11, 1.5], [17.5, 10, 1.45], [-11.5, -5, 1.1], [12, -6, 1.15], [-21, 2, 1.7], [21, 3, 1.7]]) {
      const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(sc);
      const trunk = cyl(0.22, 0.34, 3.2, 7, barkMat, 0, 1.6, 0); t.add(trunk);
      const crown = new THREE.Group(); crown.position.y = 3.4; t.add(crown);
      for (let i = 0; i < 7; i++) {
        const b = new THREE.Mesh(leafGeo, leafMats[i % 4]); b.castShadow = true;
        const a = rr() * 6.28, r = i ? 0.9 + rr() * 0.8 : 0; b.position.set(Math.cos(a) * r, (i ? rr() * 1.6 - 0.4 : 0.6), Math.sin(a) * r); b.scale.setScalar(i ? 0.95 + rr() * 0.5 : 1.5);
        crown.add(b); swayers.push({ g: b, ph: rr() * 6, amp: 0.05, leaf: true, y: b.position.y });
      }
      scene.add(t); swayers.push({ g: crown, ph: x * 0.7 + z, amp: 0.035 });
    }
    const lampMat = own(new THREE.MeshBasicMaterial({ color: 0x555a50 })), lampGlows = [];
    for (const x of [-3.3, 3.3]) for (const z of [8.8, 11.8, 14.8]) {
      scene.add(cyl(0.05, 0.07, 1.8, 8, M.gold, x, 0.9, z)); scene.add(place(new THREE.Mesh(own(new THREE.SphereGeometry(0.2, 12, 10)), lampMat), x, 1.95, z));
      const gl = new THREE.Sprite(spriteMat(glowTex(), 0xffc860, true)); gl.scale.set(2.2, 2.2, 1); gl.position.set(x, 1.95, z); scene.add(gl); lampGlows.push(gl);
    }

    /* mosque + its reflection in the pool */
    const mosque = buildMosque(M); scene.add(mosque);
    const refl = mosque.clone(true), rmats = new Map(), rlist = [];
    refl.traverse(o => {
      if (!o.isMesh) return; o.castShadow = false; o.receiveShadow = false;
      const src = o.material; if (!rmats.has(src)) { const m = own(new THREE.MeshBasicMaterial({ color: src.color.clone() })); rmats.set(src, m); rlist.push([m, src]); }
      o.material = rmats.get(src);
    });
    refl.scale.y = -1; refl.position.y = -0.01; scene.add(refl);

    /* glitter on domes and minaret tips */
    const keys = [[0, 10.3, 0], [0, 7.8, 2.0], [-3.7, 6.9, 0], [3.7, 6.9, 0], [-5.9, 14.2, 3.2], [5.9, 14.2, 3.2], [-5.9, 14.2, -3.2], [5.9, 14.2, -3.2], [0, 6.2, 3.2], [-2.4, 8.8, 1.4], [2.4, 8.8, 1.4]];
    const gr = rng(77), N = 110, gp = new Float32Array(N * 3), gs = new Float32Array(N), gph = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const k = keys[i % keys.length]; gp[i * 3] = k[0] + (gr() - 0.5) * 3; gp[i * 3 + 1] = k[1] + (gr() - 0.5) * 2.4; gp[i * 3 + 2] = k[2] + (gr() - 0.3) * 2.6; gs[i] = 14 + gr() * 24; gph[i] = gr();
    }
    const gg = own(new THREE.BufferGeometry()); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('aSize', new THREE.BufferAttribute(gs, 1)); gg.setAttribute('aPh', new THREE.BufferAttribute(gph, 1));
    const sparkU = { uTime: { value: 0 }, uScale: { value: 1 } };
    const sparks = new THREE.Points(gg, own(new THREE.ShaderMaterial({ uniforms: sparkU, vertexShader: SPARK_V, fragmentShader: SPARK_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    sparks.frustumCulled = false; scene.add(sparks);

    /* ---------- time of day ---------- */
    let S = null, sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3(), W = 0, Hh = 0, aspect = 1.2, yaw = 0, userYaw = 0, last = 0, inView = true, night = 0, day = 1;
    const tmpC = new THREE.Color();
    const setRGB = (c, a) => c.setRGB(a[0] / 255, a[1] / 255, a[2] / 255);
    const skyVec = (t, mul) => {
      const tn = Math.tan(camera.fov * D2R / 2), a = Math.PI * t;
      return new THREE.Vector3(-Math.cos(a) * tn * aspect * V.ampX, Math.sin(a) * Math.tan(V.sunEl * mul * D2R), -1).normalize();
    };
    function update() {
      const s = (S = state(nowFn())), k = s.k; night = clamp(1 - k * 0.8); day = k / 2;
      const top = pick(PAL.skyTop, k), bot = pick(PAL.skyBot, k);
      setRGB(skyU.uTop.value, top); setRGB(skyU.uBot.value, bot); setRGB(skyU.uMid.value, [(top[0] + bot[0]) / 2, (top[1] + bot[1]) / 2, (top[2] + bot[2]) / 2]);
      setRGB(scene.fog.color, bot);
      const sunUp = s.sunT !== null && s.sunT > -0.07 && s.sunT < 1.07;
      const alt = sunUp ? Math.sin(Math.PI * clamp(s.sunT, -0.07, 1.07)) : -1;
      if (sunUp) {
        sunDir.copy(skyVec(s.sunT, 1)); sunGlow.position.copy(sunDir).multiplyScalar(1400); sunCore.position.copy(sunGlow.position);
        tmpC.setRGB(1, lerp(0.5, 0.95, clamp(alt * 1.7)), lerp(0.2, 0.8, clamp(alt * 1.7)));
        sunGlow.material.color.copy(tmpC); sunCore.material.color.setRGB(1, lerp(0.7, 1, clamp(alt * 2)), lerp(0.45, 0.9, clamp(alt * 2)));
        skyU.uSunDir.value.copy(sunDir); skyU.uSunCol.value.copy(tmpC); skyU.uSunI.value = clamp(1.25 - alt) * (alt > -0.12 ? 1 : 0);
        sunGlow.visible = sunCore.visible = true;
      } else { sunGlow.visible = sunCore.visible = false; skyU.uSunI.value = 0; }
      const sa = sunUp ? Math.max(alt, 0) : 0, lel = (10 + 52 * sa) * D2R, lx = -Math.cos(Math.PI * clamp(s.sunT === null ? 0.5 : s.sunT, 0, 1));
      sunL.position.set(lx * Math.cos(lel) * 60, Math.sin(lel) * 60 + 4, Math.cos(lel) * 34);
      sunL.intensity = sunUp ? clamp(alt * 2.4 + 0.05, 0, 1) * 1.05 : 0;
      sunL.color.setRGB(1, lerp(0.62, 0.96, clamp(sa * 2.5)), lerp(0.36, 0.88, clamp(sa * 2.5)));

      const moonUp = s.moonT !== null && s.moonT > -0.05 && s.moonT < 1.05, illum = (1 - Math.cos(2 * Math.PI * s.phase)) / 2;
      if (moonUp) {
        moonDir.copy(skyVec(s.moonT, 0.92)); moon.position.copy(moonDir).multiplyScalar(1250); moonGlow.position.copy(moon.position);
        const th = 2 * Math.PI * s.phase; moonU.uL.value.set(Math.sin(th), 0.12, -Math.cos(th));
        moonGlow.material.opacity = (0.2 + 0.8 * illum) * 0.9; moon.visible = moonGlow.visible = true; skyU.uMoonDir.value.copy(moonDir); skyU.uMoonI.value = night * (0.3 + illum);
        moonL.position.set(moonDir.x * 40, 14 + moonDir.y * 40, 30); moonL.intensity = night * (0.12 + 0.5 * illum);
      } else { moon.visible = moonGlow.visible = false; skyU.uMoonI.value = 0; moonL.intensity = 0; }

      setRGB(hemi.color, [lerp(120, 200, day), lerp(150, 230, day), lerp(190, 216, day)].map(Math.round));
      setRGB(hemi.groundColor, pick(PAL.ground, k)); hemi.intensity = 0.3 + 0.22 * day + 0.1 * night;
      M.glow.emissiveIntensity = 0.12 + night * 1.9;
      warm1.intensity = night * 1.5; warm2.intensity = night * 1.3; glint.intensity = lerp(0.35, 0.9, night);
      starU.uNight.value = night;
      lampMat.color.setRGB(lerp(0.45, 1, night), lerp(0.45, 0.82, night), lerp(0.4, 0.4, night));
      lampGlows.forEach(g => { g.material.opacity = night; g.visible = night > 0.02; });
      const cloudTint = k < 1 ? [lerp(0.14, 1, k), lerp(0.19, 0.72, k), lerp(0.28, 0.5, k)] : [1, lerp(0.72, 1, k - 1), lerp(0.5, 1, k - 1)];
      clouds.forEach(c => { c.material.color.setRGB(cloudTint[0], cloudTint[1], cloudTint[2]); c.material.opacity = 0.2 + 0.75 * clamp(k * 0.9, 0, 1); });
      const f = lerp(0.2, 0.8, day);
      rlist.forEach(([m, src]) => {
        if (src === M.glow) m.color.setRGB(src.emissive.r * (0.1 + night * 1.1), src.emissive.g * (0.1 + night * 1.1), src.emissive.b * (0.1 + night * 1.1));
        else m.color.copy(src.color).multiplyScalar(f);
      });
      poolMat.color.setRGB(lerp(0.02, 0.05, day), lerp(0.1, 0.38, day), lerp(0.1, 0.4, day)); poolMat.opacity = lerp(0.7, 0.5, day);
      renderer.setClearColor(scene.fog.color);
    }

    /* ---------- sizing, camera, drawing ---------- */
    function resize() {
      W = el.clientWidth || 300; Hh = el.clientHeight || 200; aspect = W / Hh;
      renderer.setSize(W, Hh, false);
      const pr = renderer.getPixelRatio(); starU.uScale.value = pr * Math.max(0.6, Hh / 520); sparkU.uScale.value = pr * Math.max(0.6, Hh / 520);
      if (S) update();
      draw(performance.now());
    }
    function placeCamera(t) {
      const tn = Math.tan(V.vfov * D2R / 2), wide = V.drag && aspect > 1.3, nh = V.needH * (wide ? 0.66 : 1), ox = wide ? 5 : 0, d = Math.max((V.fitW / 2) / (tn * aspect), (nh / 2) / tn), hv = 2 * d * tn, ty = hv * (0.5 - V.ground);
      const a = yaw + userYaw; camera.fov = V.vfov; camera.aspect = aspect; camera.updateProjectionMatrix();
      camera.position.set(Math.sin(a) * d + ox, V.camY + Math.sin(t * 0.3) * 0.18, Math.cos(a) * d); camera.lookAt(ox, ty, 0);
      sky.position.copy(camera.position); stars.position.copy(camera.position);
    }
    function draw(ms) {
      const t = ms / 1000;
      yaw = Math.sin(t * 0.1) * 0.2;
      placeCamera(t);
      starU.uTime.value = t; sparkU.uTime.value = t;
      const dt = Math.min(0.1, (ms - last) / 1000 || 0.016); last = ms;
      swayers.forEach(o => { const w = t * (o.leaf ? 1.9 : 1.1) + o.ph; o.g.rotation.z = Math.sin(w) * o.amp; o.g.rotation.x = Math.cos(w * 0.8) * o.amp * 0.7; if (o.leaf) o.g.position.y = o.y + Math.sin(w * 1.3) * 0.05; });
      clouds.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > 480) c.position.x = -480; });
      glint.position.set(Math.sin(t * 0.35) * 15, 9 + Math.sin(t * 0.5) * 2, 9 + Math.cos(t * 0.35) * 5);
      M.gold.emissiveIntensity = 1 + Math.sin(t * 2.1) * 0.25; M.dome.emissiveIntensity = 1 + Math.sin(t * 1.3 + 1) * 0.2;
      renderer.render(scene, camera);
    }
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const api = {
      el, update,
      tick(ms) {
        if (!el.isConnected || !el.offsetWidth || !inView) return;
        if (reduce) return; if (V.fps && ms - (api._t || 0) < 1000 / V.fps) return; api._t = ms; draw(ms);
      },
      destroy() {
        LIVE.delete(api); if (!LIVE.size) { cancelAnimationFrame(raf); raf = 0; }
        ro.disconnect(); io.disconnect(); disposables.forEach(o => o.dispose && o.dispose()); renderer.dispose();
        try { renderer.forceContextLoss(); } catch { /* ignore */ } el.remove();
      }
    };
    const ro = new ResizeObserver(resize); ro.observe(el);
    const io = new IntersectionObserver(e => { inView = e[0].isIntersecting; }); io.observe(el);
    if (V.drag) {
      let down = false, sx = 0, base = 0; canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
      canvas.addEventListener('pointerdown', e => { down = true; sx = e.clientX; base = userYaw; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
      canvas.addEventListener('pointermove', e => { if (down) userYaw = clamp(base - (e.clientX - sx) / 220, -1.1, 1.1); if (down && reduce) draw(performance.now()); });
      const up = () => { down = false; canvas.style.cursor = 'grab'; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('dblclick', () => { userYaw = 0; });
    }
    update(); resize();
    LIVE.add(api); if (!raf) raf = requestAnimationFrame(loop);
    const iv = setInterval(update, 15000); const d0 = api.destroy; api.destroy = () => { clearInterval(iv); d0(); };
    return api;
  }
  return { create, supported };
})();
