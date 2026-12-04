/* Photo scene — uses YOUR picture (images/hero.jpg) as the background everywhere.
   Day / sunrise / sunset / night are colour-graded versions of the same picture
   (hero.jpg, hero-rise.jpg, hero-set.jpg, hero-night.jpg) that cross-fade with the real sun time.
   On top: leaves swaying, clouds drifting, sun, moon, twinkling stars, mosque lights. */
const Photo = (() => {
  const HERO_LIGHTS = [ // [x%, y%, kind, scale] centres on the picture
    [20.0, 19.4, 'red'], [64.6, 30.4, 'red'],
    [20.1, 46.2, 'tow'], [20.0, 33, 'tow'], [64.7, 52, 'tow'], [64.7, 40, 'tow'],
    [27.2, 73.2, 'arch'], [31.5, 74.2, 'arch'], [35.9, 75.4, 'arch'], [45.2, 75.4, 'arch', 1.45],
    [53.8, 74.6, 'arch'], [57.3, 75.6, 'arch'], [60.7, 76, 'arch'], [65.8, 74.6, 'arch'],
    [36.4, 59, 'dome'], [38.1, 59.3, 'dome'], [39.8, 59.4, 'dome'], [41.5, 59.5, 'dome'], [43.2, 59.6, 'dome'], [44.9, 59.6, 'dome'],
    [47.3, 59.6, 'dome'], [49, 59.4, 'dome'], [50.7, 59.3, 'dome'], [52.4, 59, 'dome'], [66.4, 59.6, 'dome'],
    [21.8, 80.4, 'lamp'], [50.1, 83.1, 'lamp'], [61.6, 83.5, 'lamp'], [69.1, 83.5, 'lamp'], [80.9, 82.1, 'lamp'], [97.2, 82.5, 'lamp']
  ];
  const SKY = { day: [18, 120, 232], gold: [66, 88, 152], night: [4, 8, 28] };
  const LAYERS = ['base', 'leaf1', 'leaf2', 'leaf3', 'leaf4', 'cloud1', 'cloud2', 'cloud3'];
  const cl = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const imgs = () => '<i class="g-day"></i><i class="g-rise"></i><i class="g-set"></i><i class="g-night"></i>';

  function html() {
    const glows = '<i class="wash"></i><i class="wash w2"></i>' + HERO_LIGHTS.map(([x, y, k, sc], i) =>
      `<i class="glow ${k}" style="left:${x}%;top:${y}%;--sc:${sc || 1};--d:${((i * 0.73) % 4).toFixed(2)}s"></i>`).join('');
    const mk = (n, area) => {
      let s = '', c = 0, seed = 11 + n; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      while (c < n) {
        const x = rnd() * 100, y = rnd() * area;
        if (area < 100 && ((x < 28 && y > 6) || (x > 14 && x < 26 && y < 70) || (x > 58 && x < 70 && y > 20) || (x > 30 && x < 54 && y > 34) || (x > 70 && y > 44))) continue;
        s += `<b style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--s:${(1 + rnd() * 2).toFixed(1)}px;--d:${(rnd() * 4).toFixed(1)}s;--t:${(2 + rnd() * 3).toFixed(1)}s"></b>`; c++;
      }
      return s;
    };
    return `<div class="ph-sky"><div class="ph-stars sky">${mk(70, 100)}</div></div><div class="ph-stage">
      <div class="ph-art">${LAYERS.map(l => `<div class="ph-layer ${l}">${imgs()}</div>`).join('')}</div>
      <div class="ph-lights">${glows}</div>
      <div class="ph-stars">${mk(90, 52)}</div>
      <div class="ph-sun"></div><div class="ph-moon"></div></div>`;
  }

  function create(host, variant, fallback) {
    const el = document.createElement('div');
    el.className = 'photo-scene ' + variant;
    el.innerHTML = html();
    const box = host.closest('.hero-full');
    const sun = el.querySelector('.ph-sun'), moon = el.querySelector('.ph-moon');
    let timer = null, dead = false, inner = null;

    function tick() {
      if (typeof Scene === "undefined") return;
      const st = Scene.helpers.state(Scene.helpers.nowFn()), k = st.k;
      const d = cl(k - 1), tw = cl(1 - Math.abs(k - 1)), n = cl(1 - k);
      const am = st.sunT === null || st.sunT === undefined ? (Scene.helpers.nowFn().getHours() < 12 ? 1 : 0) : (st.sunT < 0.5 ? 1 : 0);
      const w = [d, tw * am, tw * (1 - am), n]; let cum = 0;
      ['day', 'rise', 'set', 'night'].forEach((nm, i) => { cum += w[i]; el.style.setProperty('--o-' + nm, cum > 0.0001 ? (w[i] / cum).toFixed(3) : 0); });
      const mix = SKY.day.map((_, i) => Math.round(SKY.day[i] * d + SKY.gold[i] * tw + SKY.night[i] * n));
      el.style.setProperty('--skyc', `rgb(${mix})`);
      el.style.setProperty('--ni', n.toFixed(3)); el.style.setProperty('--tw', tw.toFixed(3)); el.style.setProperty('--lt', cl(3 * (1 - k)).toFixed(3));
      if (box) box.classList.toggle('night', k < 0.5);
      const sT = st.sunT, mT = st.moonT;
      if (sT !== null && sT !== undefined && sT >= 0 && sT <= 1) {
        sun.style.left = (am ? 76 - 50 * sT : 76 - 50 * sT) + '%'; sun.style.top = (50 - 43 * Math.sin(Math.PI * sT)) + '%';
        sun.style.opacity = Math.min(1, sT * 25, (1 - sT) * 25);
      } else sun.style.opacity = 0;
      sun.classList.toggle('low', tw > 0.25);
      if (mT !== null && mT !== undefined && mT >= 0 && mT <= 1 && k < 1.5) {
        moon.style.left = (30 + 36 * mT) + '%'; moon.style.top = (22 - 15 * Math.sin(Math.PI * mT)) + '%';
        moon.style.opacity = Math.min(1, mT * 12, (1 - mT) * 12) * (1 - cl((k - 1) * 2));
      } else moon.style.opacity = 0;
    }

    function fail() {
      if (dead) return; clearInterval(timer); el.remove(); if (box) box.classList.remove('photo');
      if (fallback) inner = fallback();
    }
    const probe = new Image(); probe.onerror = fail;
    probe.onload = () => { if (!dead && box) box.classList.add('photo'); };
    probe.src = 'images/hero.jpg';

    host.appendChild(el); tick(); timer = setInterval(tick, 1000);
    return {
      update: tick,
      destroy() { dead = true; clearInterval(timer); el.remove(); if (box) box.classList.remove('photo', 'night'); if (inner && inner.destroy) inner.destroy(); }
    };
  }
  return { create };
})();
