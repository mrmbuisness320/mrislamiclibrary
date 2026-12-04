/* Adhan (optional, per user) + Ramadan Sehri alarm (set by the developer in Admin).
   Works while the site/app is open in the browser. */
const Alerts = (() => {
  const A = {};
  const DEF = { on: false, start: '', end: '', alarmMin: 40 };
  A.ramadan = { ...DEF, ...(store.get('ramadanCfg') || {}) };
  A.adhanOn = () => !!store.get('adhanOn');
  A.setAdhan = on => { store.set('adhanOn', !!on); if (on) A.unlock(); };

  const mk = (src, loop) => { const a = new Audio(src); a.preload = 'none'; a.loop = !!loop; return a; };
  let aFajr, aAdhan, aSehri, unlocked = false, playing = null;
  const audios = () => { aFajr = aFajr || mk('audio/azan-fajr.mp3'); aAdhan = aAdhan || mk('audio/azan.mp3'); aSehri = aSehri || mk('audio/sehri.mp3', true); };
  // browsers only allow sound after a tap: the first tap anywhere unlocks it
  A.unlock = () => {
    if (unlocked) return; audios();
    [aFajr, aAdhan, aSehri].forEach(a => { a.muted = true; const p = a.play(); if (p && p.then) p.then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; }); });
    unlocked = true;
  };
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => A.unlock(), { once: true, passive: true }));

  A.stop = () => { [aFajr, aAdhan, aSehri].forEach(a => { if (a) { a.pause(); a.currentTime = 0; } }); playing = null; $('#alertBox') && $('#alertBox').remove(); };
  A.play = (kind) => {
    audios(); const a = kind === 'fajr' ? aFajr : kind === 'sehri' ? aSehri : aAdhan;
    [aFajr, aAdhan, aSehri].forEach(x => { if (x !== a) x.pause(); });
    a.currentTime = 0; a.play().catch(() => toast('Tap the screen once so the sound can play', 4000)); playing = kind;
  };

  A.loadSettings = async () => {
    try {
      if (!sb) return;
      const { data, error } = await sb.from('site_settings').select('value').eq('key', 'ramadan').maybeSingle();
      if (!error && data && data.value) { A.ramadan = { ...DEF, ...data.value }; store.set('ramadanCfg', A.ramadan); }
    } catch { /* table not created yet — Ramadan mode stays off */ }
  };
  A.saveSettings = async cfg => {
    const { error } = await sb.from('site_settings').upsert({ key: 'ramadan', value: cfg });
    if (error) throw error;
    A.ramadan = { ...DEF, ...cfg }; store.set('ramadanCfg', A.ramadan);
  };
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  A.ramadanActive = (loc = Loc.get()) => {
    const r = A.ramadan; if (!r.on) return false;
    const t = ymd(Prayer.today(loc));
    return !(r.start && t < r.start) && !(r.end && t > r.end);
  };
  A.sehriAlarm = (times) => times.fajr ? new Date(times.fajr.getTime() - (+A.ramadan.alarmMin || 40) * 60000) : null;

  /* ---- the ticking scheduler ---- */
  const fired = {}; let snoozeUntil = 0;
  function showBox(html, onStop) {
    let b = $('#alertBox'); if (!b) { b = document.createElement('div'); b.id = 'alertBox'; document.body.appendChild(b); }
    b.className = 'alert-box'; b.innerHTML = html; const st = b.querySelector('[data-stop]'); if (st) st.onclick = onStop;
  }
  function tick() {
    const loc = Loc.get(), now = new Date(), day = Prayer.today(loc), key = ymd(day);
    const t = Prayer.compute(day, loc.lat, loc.lng);
    // Adhan (only if this user switched it on)
    if (A.adhanOn()) {
      for (const k of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
        const tm = t[k]; if (!tm) continue; const diff = now - tm, id = key + k;
        if (diff >= 0 && diff < 90000 && !fired[id]) {
          fired[id] = 1; A.play(k === 'fajr' ? 'fajr' : 'adhan');
          const nm = (Prayer.LIST.find(x => x[0] === k) || [])[1] || k;
          showBox(`<div><span class="eyebrow">Adhan</span><h2>${esc(nm)} time</h2><p>${Prayer.fmt(tm, loc)}</p><button class="btn btn-gold" data-stop>Stop adhan</button></div>`, A.stop);
        }
      }
    }
    // Ramadan: Sehri alarm every day, rings until fajr (a stop only snoozes it for 3 minutes)
    if (A.ramadanActive(loc)) {
      const al = A.sehriAlarm(t);
      if (al && now >= al && now < t.fajr && now.getTime() > snoozeUntil && playing !== 'sehri') {
        A.play('sehri');
        showBox(`<div><span class="eyebrow">Ramadan</span><h2>Sehri time</h2><p>Sehri ends at ${Prayer.fmt(t.fajr, loc)} (Fajr)</p><button class="btn btn-gold" data-stop>Stop for 3 minutes</button></div>`,
          () => { snoozeUntil = Date.now() + 180000; A.stop(); });
      }
      if (playing === 'sehri' && now >= t.fajr) A.stop();
    }
  }
  A.start = () => { A.loadSettings(); setInterval(tick, 1000); };
  return A;
})();
