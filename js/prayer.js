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

  function compute(date, lat, lng, _tz, o = opts()) {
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
    // absolute instants: independent of the phone's own time-zone setting
    const base = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    const D = h => Number.isNaN(h) ? null : new Date(base + Math.round((h - lng / 15) * 60) * 60000);
    return { fajr: D(T.fajr), sunrise: D(T.sunrise), dhuhr: D(T.dhuhr), asr: D(T.asr), maghrib: D(T.sunset), isha: D(T.isha) };
  }

  // Time-zone of the place (Bangladesh is always Asia/Dhaka, UTC+6)
  function tz(loc) {
    if (loc && loc.lat > 20.3 && loc.lat < 26.8 && loc.lng > 87.9 && loc.lng < 92.8) return 'Asia/Dhaka';
    return undefined; // device time-zone
  }
  // calendar day (as a local Date at 12:00) that it currently is at the place
  function today(loc, now = new Date()) {
    const z = tz(loc); if (!z) return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map(x => [x.type, x.value]));
    return new Date(+p.year, +p.month - 1, +p.day, 12);
  }
  const fmt = (d, loc) => d ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz(loc) }) : '--:--';

  const LIST = [
    ['fajr', 'Fajr', 'الفجر'], ['sunrise', 'Sunrise', 'الشروق'], ['dhuhr', 'Dhuhr', 'الظهر'],
    ['asr', 'Asr', 'العصر'], ['maghrib', 'Maghrib', 'المغرب'], ['isha', 'Isha', 'العشاء']
  ];
  const PRAYERS = LIST.filter(x => x[0] !== 'sunrise');

  function next(now, loc) {
    const today = compute(Prayer.today(loc, now), loc.lat, loc.lng);
    for (const [k, name, ar] of PRAYERS) {
      if (today[k] && today[k] > now) return { key: k, name, ar, time: today[k] };
    }
    const d0 = Prayer.today(loc, now), tm = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + 1, 12);
    const t2 = compute(tm, loc.lat, loc.lng);
    return { key: 'fajr', name: 'Fajr', ar: 'الفجر', time: t2.fajr };
  }
  function current(now, loc) {
    const t = compute(Prayer.today(loc, now), loc.lat, loc.lng);
    let cur = null;
    for (const [k] of LIST) if (t[k] && t[k] <= now) cur = k;
    return cur;
  }
  return { compute, next, current, opts, METHODS, LIST, tz, today, fmt };
})();

/* ---------- Prayer page ---------- */
async function renderPrayer() {
  const v = $('#view');
  let loc = Loc.get();
  let day = Prayer.today(loc);
  const todayStr = () => Prayer.today(loc).toDateString();

  v.innerHTML = pageHead('Prayer Times', 'Calculated on your device for every day') + `
    <div class="card loc-card">
      <div class="loc-row">${icon('pin')}<div><strong id="locName"></strong><div class="muted small" id="locCoords"></div></div>
        <button class="btn btn-gold btn-sm" id="useLoc">${icon('compass', 16)} Use my location</button></div>
      <p class="small err-text" id="locErr" hidden></p>
    </div>
    <div class="card next-card" id="nextCard"></div>
    <div class="card rm-card" id="rmCard" hidden></div>
    <div class="date-nav">
      <button class="icon-btn" id="dPrev" aria-label="Previous day">${icon('left')}</button>
      <div class="date-label"><strong id="dLabel"></strong><span class="muted small" id="dHijri"></span></div>
      <button class="icon-btn" id="dNext" aria-label="Next day">${icon('right')}</button>
    </div>
    <div class="card" id="pList"></div>
    <div class="card">
      <label class="toggle"><input type="checkbox" id="adhanT"><i></i><span>Play Adhan at prayer time <small class="muted">(while the site is open)</small></span></label>
    </div>
    <div class="card">
      <h3 class="card-title">Monthly timetable</h3>
      <div class="date-nav"><button class="icon-btn" id="mPrev" aria-label="Previous month">${icon('left')}</button>
        <div class="date-label"><strong id="mLabel"></strong></div>
        <button class="icon-btn" id="mNext" aria-label="Next month">${icon('right')}</button></div>
      <div class="tt-wrap" id="ttBox"></div>
    </div>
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
    try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(d).filter(x => x.type !== 'era').map(x => x.value).join('').replace(/\s+(AH|BC|AD)\b/g, '').trim() + ' AH'; } catch { return ''; }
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
    const fri = day.getDay() === 5;
    $('#pList').innerHTML = Prayer.LIST.map(([k, name0, ar]) => { const name = (k === 'dhuhr' && fri) ? "Jumu'ah" : name0; return `
      <div class="p-row ${nx && nx.key === k ? 'is-next' : ''} ${cur === k ? 'is-cur' : ''}">
        <span class="p-name">${esc(name)}<small class="ar">${ar}</small></span>
        <span class="p-time">${Prayer.fmt(t[k], loc)}</span>
      </div>`; }).join('');
    drawRamadan(t); drawTable();
    tick();
  }
  let mon = new Date(day.getFullYear(), day.getMonth(), 1);
  function drawTable() {
    const rm = Alerts.ramadanActive(loc);
    $('#mLabel').textContent = mon.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const n = new Date(mon.getFullYear(), mon.getMonth() + 1, 0).getDate(), td = Prayer.today(loc);
    let rows = '';
    for (let i = 1; i <= n; i++) {
      const d = new Date(mon.getFullYear(), mon.getMonth(), i, 12), t = Prayer.compute(d, loc.lat, loc.lng), f = Prayer.fmt;
      rows += `<tr class="${d.toDateString() === td.toDateString() ? 'today' : ''} ${d.getDay() === 5 ? 'fri' : ''}"><td>${i}${d.getDay() === 5 ? ' Fri' : ''}</td>` +
        (rm ? `<td>${f(t.fajr, loc)}</td>` : '') + `<td>${f(t.fajr, loc)}</td><td>${f(t.sunrise, loc)}</td><td>${f(t.dhuhr, loc)}</td><td>${f(t.asr, loc)}</td><td>${f(t.maghrib, loc)}</td><td>${f(t.isha, loc)}</td></tr>`;
    }
    $('#ttBox').innerHTML = `<table class="tt"><thead><tr><th>Day</th>${rm ? '<th>Sehri ends</th>' : ''}<th>Fajr</th><th>Sunrise</th><th>Dhuhr / Jumu'ah</th><th>Asr</th><th>Maghrib${rm ? ' (Iftar)' : ''}</th><th>Isha</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  function drawRamadan(t) {
    const b = $('#rmCard');
    if (!Alerts.ramadanActive(loc)) { b.hidden = true; return; }
    b.hidden = false;
    const al = Alerts.sehriAlarm(t);
    b.innerHTML = `<h3 class="card-title" style="color:#fdf3cc">Ramadan Mubarak</h3>
      <div class="p-row"><span class="p-name">Sehri alarm</span><span class="p-time">${Prayer.fmt(al, loc)}</span></div>
      <div class="p-row"><span class="p-name">Sehri ends</span><span class="p-time">${Prayer.fmt(t.fajr, loc)}</span></div>
      <div class="p-row"><span class="p-name">Iftar</span><span class="p-time">${Prayer.fmt(t.maghrib, loc)}</span></div>`;
  }
  const at = $('#adhanT'); at.checked = Alerts.adhanOn();
  at.onchange = () => { Alerts.setAdhan(at.checked); toast(at.checked ? 'Adhan is on — it plays while the site is open' : 'Adhan is off'); };
  $('#mPrev').onclick = () => { mon = new Date(mon.getFullYear(), mon.getMonth() - 1, 1); drawTable(); };
  $('#mNext').onclick = () => { mon = new Date(mon.getFullYear(), mon.getMonth() + 1, 1); drawTable(); };
  function tick() {
    const now = new Date();
    const nx = Prayer.next(now, loc);
    $('#nextCard').innerHTML = `<span class="eyebrow">Next prayer</span>
      <div class="next-name">${esc(nx.name)} <span class="ar">${nx.ar}</span></div>
      <div class="next-time">${Prayer.fmt(nx.time, loc)}</div>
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
