/* Animated mosque scene.
   - The sun crosses the sky between the real sunrise and sunset of the visitor's location.
   - At night the sky darkens, stars appear and the moon (with today's real phase) crosses the sky.
   - The mosque always glows and glitters.
   Used on the login screen, the home page and as a banner on the other pages. */
const Scene = (() => {
  const ALL = [];
  let uidn = 0;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
  const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const nowFn = () => (window.__sceneNow ? new Date(window.__sceneNow) : new Date());
  const f2 = n => n.toFixed(2);

  /* palettes: [night, dusk/dawn, day] */
  const PAL = {
    skyTop: ['#031a14', '#2f6f5e', '#9fd8c6'], skyBot: ['#0a4a37', '#f3b95f', '#fff4cf'],
    body: ['#0d4a37', '#ead9a8', '#fbf7ea'], dome: ['#0f6a4c', '#0f7a55', '#0f7a55'],
    ground: ['#052b1e', '#0b5d3f', '#12805a'], win: ['#ffd35a', '#ffe08a', '#d9efe5']
  };
  for (const k in PAL) PAL[k] = PAL[k].map(hex);
  const pick = (arr, k) => (k <= 1 ? mix(arr[0], arr[1], k) : mix(arr[1], arr[2], k - 1));

  /* ---------- mosque drawing ---------- */
  const crescent = (cx, cy, r) => {
    const ri = r * 0.81, d = r * 0.38, x0 = (d * d + r * r - ri * ri) / (2 * d), y0 = Math.sqrt(r * r - x0 * x0);
    return [`M${f2(cx + x0)} ${f2(cy - y0)}A${f2(r)} ${f2(r)} 0 1 0 ${f2(cx + x0)} ${f2(cy + y0)}A${f2(ri)} ${f2(ri)} 0 1 1 ${f2(cx + x0)} ${f2(cy - y0)}Z`, `rotate(-45 ${cx} ${cy})`];
  };
  const arch = (cx, w, top, bottom) => `M${cx - w / 2} ${bottom}V${top}A${w / 2} ${w / 2} 0 0 1 ${cx + w / 2} ${top}V${bottom}Z`;
  const SHAPES = [
    ['body', 'M70 200V146H104V124H296V146H330V200Z'],
    ['body', 'M148 124V100H252V124Z'],
    ['dome', 'M144 100C144 66 170 48 200 34C230 48 256 66 256 100Z'],
    ['dome', 'M106 124C106 104 116 94 128 84C140 94 150 104 150 124Z'],
    ['dome', 'M250 124C250 104 260 94 272 84C284 94 294 104 294 124Z'],
    ['body', 'M54 200V90H70V200Z'], ['body', 'M56 90V64H68V90Z'], ['dome', 'M53 64L62 34L71 64Z'], ['gold', 'M46 86H78V92H46Z'],
    ['body', 'M330 200V90H346V200Z'], ['body', 'M332 90V64H344V90Z'], ['dome', 'M329 64L338 34L347 64Z'], ['gold', 'M322 86H354V92H322Z'],
    ['gold', 'M104 124H296V128H104Z'],
    ['gold', 'M198.5 34H201.5V18H198.5Z'], ['gold', ...crescent(200, 10, 8)],
    ['gold', 'M127 84H129V72H127Z'], ['gold', 'M271 84H273V72H271Z'],
    ['gold', 'M61 34H63V22H61Z'], ['gold', ...crescent(62, 16, 5.5)], ['gold', 'M337 34H339V22H337Z'], ['gold', ...crescent(338, 16, 5.5)],
    ['win', arch(200, 30, 160, 200)],
    ...[130, 160, 240, 270].map(x => ['win', arch(x, 14, 150, 176)]),
    ['win', arch(87, 9, 166, 182)], ['win', arch(313, 9, 166, 182)],
    ...[104, 128, 152, 176].flatMap(y => [['win', `M60 ${y}h4v12h-4Z`], ['win', `M336 ${y}h4v12h-4Z`]])
  ];
  const SPARKS = [[200, 10], [62, 16], [338, 16], [128, 74], [272, 74], [200, 62], [124, 150], [276, 150], [90, 134], [310, 134], [200, 112], [62, 100], [338, 100]];
  const SPARK = 'M0 -7L1.6 -1.6L7 0L1.6 1.6L0 7L-1.6 1.6L-7 0L-1.6 -1.6Z';

  function mosqueSvg(n) {
    const vis = SHAPES.map(([c, d, t]) => `<path class="${c}" d="${d}"${t ? ` transform="${t}"` : ''}/>`).join('');
    const clip = SHAPES.map(([, d, t]) => `<path d="${d}"${t ? ` transform="${t}"` : ''}/>`).join('');
    const sparks = SPARKS.map(([x, y], i) => `<g transform="translate(${x} ${y})"><path class="spark" style="--d:${(i * 0.37 % 2.4).toFixed(2)}s" d="${SPARK}"/></g>`).join('');
    return `<svg class="mq" viewBox="0 0 400 200" aria-hidden="true" focusable="false">
      <defs><clipPath id="mqc${n}">${clip}</clipPath>
        <linearGradient id="mqs${n}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff3b8" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      ${vis}<g clip-path="url(#mqc${n})"><rect class="shine" x="0" y="0" width="70" height="210" fill="url(#mqs${n})"/></g>${sparks}</svg>`;
  }

  function starsHtml(n) {
    let s = '', seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const sz = 1 + rnd() * 2.3;
      s += `<i style="left:${f2(rnd() * 100)}%;top:${f2(rnd() * 66)}%;width:${f2(sz)}px;height:${f2(sz)}px;animation-delay:${f2(rnd() * 5)}s;animation-duration:${f2(2 + rnd() * 3)}s"></i>`;
    }
    return s;
  }

  /* ---------- sky maths ---------- */
  function moonPhase(d) { // 0 = new moon, 0.5 = full
    const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
    const age = (((d.getTime() - ref) / 86400000) % syn + syn) % syn;
    return age / syn;
  }
  function moonPath(p, r) {
    const k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r;
    return p < 0.5
      ? `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${f2(rx)} ${r} 0 0 ${k > 0 ? 0 : 1} 0 ${-r}Z`
      : `M0 ${-r}A${r} ${r} 0 0 0 0 ${r}A${f2(rx)} ${r} 0 0 ${k > 0 ? 1 : 0} 0 ${-r}Z`;
  }
  let dayCache = null;
  function times(now) {
    const loc = Loc.get(), key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}|${loc.lat},${loc.lng}`;
    if (dayCache && dayCache.key === key) return dayCache.v;
    const d = o => new Date(now.getFullYear(), now.getMonth(), now.getDate() + o, 12);
    const v = { prev: Prayer.compute(d(-1), loc.lat, loc.lng), today: Prayer.compute(d(0), loc.lat, loc.lng), next: Prayer.compute(d(1), loc.lat, loc.lng) };
    dayCache = { key, v }; return v;
  }
  const H0 = 84, A = 62; // horizon line and arc height, in % of the scene height

  /* shared state for the 3D scene: day level k (0 night, 1 dusk, 2 day), sun / moon progress, moon phase */
  function state(now) {
    const T = times(now), sr = T.today.sunrise, ss = T.today.maghrib;
    let k, sunT = null, moonT = null;
    if (sr && ss) {
      const w = 35 * 60000;
      k = clamp(1 + Math.min((now - sr) / w, (ss - now) / w), 0, 2);
      sunT = (now - sr) / (ss - sr);
      if (now >= ss && T.next.sunrise) moonT = (now - ss) / (T.next.sunrise - ss);
      else if (now < sr && T.prev.maghrib) moonT = (now - T.prev.maghrib) / (sr - T.prev.maghrib);
    } else {
      const h = now.getHours() + now.getMinutes() / 60;
      k = h >= 6 && h < 18 ? 2 : 0; sunT = k === 2 ? (h - 6) / 12 : null; moonT = k === 0 ? ((h + 6) % 24) / 12 : null;
    }
    return { k, sunT, moonT, phase: moonPhase(now) };
  }

  function create(host, variant) {
    if (typeof Photo !== 'undefined') {
      const ph = Photo.create(host, variant, () => createFallback(host, variant));
      ALL.push(ph); const d = ph.destroy;
      ph.destroy = () => { d(); const i = ALL.indexOf(ph); if (i >= 0) ALL.splice(i, 1); };
      return ph;
    }
    return createFallback(host, variant);
  }

  function createFallback(host, variant) {
    try {
      if (typeof Scene3D !== "undefined" && Scene3D.supported()) {
        const s3 = Scene3D.create(host, variant);
        const d = s3.destroy; ALL.push(s3);
        s3.destroy = () => { d(); const i = ALL.indexOf(s3); if (i >= 0) ALL.splice(i, 1); };
        return s3;
      }
    } catch (e) { console.warn('3D scene failed, using the flat scene instead:', e); }
    return create2d(host, variant);
  }

  function create2d(host, variant) {
    const n = ++uidn;
    const el = document.createElement('div');
    el.className = 'scene ' + variant;
    el.innerHTML = `<div class="sky"></div><div class="stars">${starsHtml(variant === 'banner' ? 26 : 46)}</div>
      <div class="cloud c1"></div><div class="cloud c2"></div><div class="cloud c3"></div>
      <div class="orb sun"></div>
      <div class="orb moon"><svg viewBox="-22 -22 44 44"><circle r="20" class="m-dim"/><path class="m-lit" d=""/></svg></div>
      <div class="ground"></div><div class="mq-glow"></div>${mosqueSvg(n)}`;
    host.appendChild(el);
    const sun = el.querySelector('.sun'), moon = el.querySelector('.moon'), lit = el.querySelector('.m-lit');
    const set = (k, v) => el.style.setProperty(k, v);

    function update() {
      const now = nowFn(), T = times(now), sr = T.today.sunrise, ss = T.today.maghrib;
      let k, sunT = null, moonT = null;
      if (sr && ss) {
        const w = 35 * 60000;
        k = clamp(1 + Math.min((now - sr) / w, (ss - now) / w), 0, 2);
        sunT = (now - sr) / (ss - sr);
        if (now >= ss && T.next.sunrise) moonT = (now - ss) / (T.next.sunrise - ss);
        else if (now < sr && T.prev.maghrib) moonT = (now - T.prev.maghrib) / (sr - T.prev.maghrib);
      } else { // polar fallback
        const h = now.getHours() + now.getMinutes() / 60;
        k = h >= 6 && h < 18 ? 2 : 0; sunT = k === 2 ? (h - 6) / 12 : null; moonT = k === 0 ? ((h + 6) % 24) / 12 : null;
      }
      set('--sky-top', rgb(pick(PAL.skyTop, k))); set('--sky-bot', rgb(pick(PAL.skyBot, k)));
      set('--mq-body', rgb(pick(PAL.body, k))); set('--mq-dome', rgb(pick(PAL.dome, k)));
      const g = pick(PAL.ground, k); set('--ground', rgb(g)); set('--ground-hi', rgb(mix(g, [255, 255, 255], 0.16)));
      set('--mq-win', rgb(pick(PAL.win, k)));
      set('--stars', f2(clamp(1 - k * 0.8))); set('--clouds', f2(clamp(k - 0.5)));
      set('--glow', f2(lerp(0.62, 0.22, k / 2)));

      if (sunT !== null && sunT > -0.07 && sunT < 1.07) {
        const alt = Math.sin(Math.PI * clamp(sunT));
        sun.style.display = 'block'; sun.style.left = (8 + 84 * sunT) + '%'; sun.style.top = (H0 - A * Math.sin(Math.PI * sunT)) + '%';
        sun.style.setProperty('--sun', rgb(mix(hex('#ff8a2b'), hex('#fff1a8'), clamp(alt * 1.7))));
      } else sun.style.display = 'none';

      if (moonT !== null && moonT > -0.05 && moonT < 1.05) {
        moon.style.display = 'block'; moon.style.left = (8 + 84 * moonT) + '%'; moon.style.top = (H0 - A * 0.92 * Math.sin(Math.PI * moonT)) + '%';
        lit.setAttribute('d', moonPath(moonPhase(now), 20));
      } else moon.style.display = 'none';
    }
    const timer = setInterval(update, 15000);
    const onVis = () => { if (!document.hidden) update(); };
    document.addEventListener('visibilitychange', onVis);
    update();
    const api = {
      el, update,
      destroy() { clearInterval(timer); document.removeEventListener('visibilitychange', onVis); el.remove(); const i = ALL.indexOf(api); if (i >= 0) ALL.splice(i, 1); }
    };
    ALL.push(api);
    return api;
  }
  const helpers = { clamp, lerp, hex, mix, PAL, pick, nowFn, state };
  return { create, helpers, refresh() { dayCache = null; ALL.forEach(s => s.update()); } };
})();
