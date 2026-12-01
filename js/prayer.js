/* Prayer times — calculated on the device from the sun's position.
   No API and no daily update needed: every day is computed fresh. */
const Prayer = (() => {
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const fix = (a, b) => a - b * Math.floor(a / b);
  const fixH = a => fix(a, 24), fixA = a => fix(a, 360);

  const METHODS = {
    karachi: { name: 'Karachi (Bangladesh, India, Pakistan)', fajr: 18, isha: 18 },
    mwl: { name: 'Muslim World League', fajr: 18, isha: 17 },
    egypt: { name: 'Egyptian General Authority', fajr: 19.5, isha: 17.5 },
    isna: { name: 'ISNA (North America)', fajr: 15, isha: 15 }
  };

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sun(jd) {
    const D = jd - 2451545.0;
    const g = fixA(357.529 + 0.98560028 * D);
    const q = fixA(280.459 + 0.98564736 * D);
    const L = fixA(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)));
    const e = 23.439 - 0.00000036 * D;
    const RA = fixH(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15);
    return { decl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))), eqt: q / 15 - RA };
  }

  function opts() {
    const o = { ...CONFIG.PRAYER, ...(store.get('prayerOpts') || {}) };
    return o;
  }

  function compute(date, lat, lng, tz, o = opts()) {
    if (tz === undefined) tz = -date.getTimezoneOffset() / 60;
    const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
    const eqt = t => sun(jd + t).eqt, decl = t => sun(jd + t).decl;
    const mid = t => fixH(12 - eqt(t));
    const at = (angle, t, ccw) => {
      const d = decl(t);
      const c = (-Math.sin(rad(angle)) - Math.sin(rad(d)) * Math.sin(rad(lat))) / (Math.cos(rad(d)) * Math.cos(rad(lat)));
      if (c < -1 || c > 1) return NaN;
      return mid(t) + (ccw ? -1 : 1) * deg(Math.acos(c)) / 15;
    };
    const asr = (f, t) => {
      const d = decl(t);
      return at(-deg(Math.atan(1 / (f + Math.tan(rad(Math.abs(lat - d)))))), t, false);
    };
    let T = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, isha: 18 };
    for (let i = 0; i < 2; i++) {
      const p = k => T[k] / 24;
      T = {
        fajr: at(o.fajrAngle, p('fajr'), true),
        sunrise: at(0.833, p('sunrise'), true),
        dhuhr: mid(p('dhuhr')),
        asr: asr(o.asrFactor, p('asr')),
        sunset: at(0.833, p('sunset'), false),
        isha: at(o.ishaAngle, p('isha'), false)
      };
    }
    const off = tz - lng / 15;
    const base = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const D = h => Number.isNaN(h) ? null : new Date(base + Math.round((h + off) * 60) * 60000);
    return { fajr: D(T.fajr), sunrise: D(T.sunrise), dhuhr: D(T.dhuhr), asr: D(T.asr), maghrib: D(T.sunset), isha: D(T.isha) };
  }

  const LIST = [
    ['fajr', 'Fajr', 'الفجر'], ['sunrise', 'Sunrise', 'الشروق'], ['dhuhr', 'Dhuhr', 'الظهر'],
    ['asr', 'Asr', 'العصر'], ['maghrib', 'Maghrib', 'المغرب'], ['isha', 'Isha', 'العشاء']
  ];
  const PRAYERS = LIST.filter(x => x[0] !== 'sunrise');

  function next(now, loc) {
    const today = compute(now, loc.lat, loc.lng);
    for (const [k, name, ar] of PRAYERS) {
      if (today[k] && today[k] > now) return { key: k, name, ar, time: today[k] };
    }
    const tm = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const t2 = compute(tm, loc.lat, loc.lng);
    return { key: 'fajr', name: 'Fajr', ar: 'الفجر', time: t2.fajr };
  }
  function current(now, loc) {
    const t = compute(now, loc.lat, loc.lng);
    let cur = null;
    for (const [k] of LIST) if (t[k] && t[k] <= now) cur = k;
    return cur;
  }
  return { compute, next, current, opts, METHODS, LIST };
})();

/* ---------- Prayer page ---------- */
async function renderPrayer() {
  const v = $('#view');
  let loc = Loc.get();
  let day = new Date(); day.setHours(12, 0, 0, 0);
  const todayStr = () => new Date().toDateString();

  v.innerHTML = pageHead('Prayer Times', 'Calculated on your device for every day') + `
    <div class="card loc-card">
      <div class="loc-row">${icon('pin')}<div><strong id="locName"></strong><div class="muted small" id="locCoords"></div></div>
        <button class="btn btn-gold btn-sm" id="useLoc">${icon('compass', 16)} Use my location</button></div>
      <p class="small err-text" id="locErr" hidden></p>
    </div>
    <div class="card next-card" id="nextCard"></div>
    <div class="date-nav">
      <button class="icon-btn" id="dPrev" aria-label="Previous day">${icon('left')}</button>
      <div class="date-label"><strong id="dLabel"></strong><span class="muted small" id="dHijri"></span></div>
      <button class="icon-btn" id="dNext" aria-label="Next day">${icon('right')}</button>
    </div>
    <div class="card" id="pList"></div>
    <div class="card">
      <h3 class="card-title">Calculation settings</h3>
      <label class="field"><span>Method</span><select id="mSel"></select></label>
      <label class="field"><span>Asr</span>
        <select id="aSel"><option value="2">Hanafi (later Asr)</option><option value="1">Shafi'i / Maliki / Hanbali</option></select></label>
      <p class="muted small">Times can differ by 1–2 minutes from your local mosque. Follow your local masjid timetable for fasting and Jama'ah.</p>
    </div>`;

  const mSel = $('#mSel'), aSel = $('#aSel');
  mSel.innerHTML = Object.entries(Prayer.METHODS).map(([k, m]) => `<option value="${k}">${esc(m.name)}</option>`).join('');
  const o = Prayer.opts();
  const curM = Object.entries(Prayer.METHODS).find(([, m]) => m.fajr === o.fajrAngle && m.isha === o.ishaAngle);
  mSel.value = curM ? curM[0] : 'karachi'; aSel.value = String(o.asrFactor);
  mSel.onchange = () => { const m = Prayer.METHODS[mSel.value]; store.set('prayerOpts', { ...Prayer.opts(), fajrAngle: m.fajr, ishaAngle: m.isha }); draw(); };
  aSel.onchange = () => { store.set('prayerOpts', { ...Prayer.opts(), asrFactor: +aSel.value }); draw(); };

  function hijri(d) {
    try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(d); } catch { return ''; }
  }
  function draw() {
    $('#locName').textContent = loc.name;
    $('#locCoords').textContent = `${loc.lat.toFixed(3)}°, ${loc.lng.toFixed(3)}°` + (loc.source === 'default' ? ' · default city' : '');
    $('#dLabel').textContent = day.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('#dHijri').textContent = hijri(day);
    const t = Prayer.compute(day, loc.lat, loc.lng);
    const isToday = day.toDateString() === todayStr();
    const cur = isToday ? Prayer.current(new Date(), loc) : null;
    const nx = isToday ? Prayer.next(new Date(), loc) : null;
    $('#pList').innerHTML = Prayer.LIST.map(([k, name, ar]) => `
      <div class="p-row ${nx && nx.key === k ? 'is-next' : ''} ${cur === k ? 'is-cur' : ''}">
        <span class="p-name">${esc(name)}<small class="ar">${ar}</small></span>
        <span class="p-time">${fmtTime(t[k])}</span>
      </div>`).join('');
    tick();
  }
  function tick() {
    const now = new Date();
    const nx = Prayer.next(now, loc);
    $('#nextCard').innerHTML = `<span class="eyebrow">Next prayer</span>
      <div class="next-name">${esc(nx.name)} <span class="ar">${nx.ar}</span></div>
      <div class="next-time">${fmtTime(nx.time)}</div>
      <div class="next-count">in ${fmtCountdown(nx.time - now)}</div>`;
  }
  $('#dPrev').onclick = () => { day = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1, 12); draw(); };
  $('#dNext').onclick = () => { day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 12); draw(); };
  $('#useLoc').onclick = async () => {
    const b = $('#useLoc'); b.disabled = true; $('#locErr').hidden = true;
    try { loc = await Loc.request(); toast('Location updated'); draw(); }
    catch (e) { const el = $('#locErr'); el.textContent = e.message + ' Showing ' + loc.name + '.'; el.hidden = false; }
    b.disabled = false;
  };
  draw();
  const iv = setInterval(tick, 1000); onLeave(() => clearInterval(iv));
  Loc.auto().then(l => { if (l && (l.lat !== loc.lat || l.lng !== loc.lng)) { loc = l; draw(); } });
}
