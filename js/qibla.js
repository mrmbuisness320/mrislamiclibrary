/* Qibla compass */
const Qibla = (() => {
  const K = { lat: 21.422487, lng: 39.826206 }; // Kaaba, Makkah
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  function bearing(lat, lng) {
    const p1 = rad(lat), p2 = rad(K.lat), dl = rad(K.lng - lng);
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (deg(Math.atan2(y, x)) + 360) % 360;
  }
  function distanceKm(lat, lng) {
    const R = 6371, dp = rad(K.lat - lat), dl = rad(K.lng - lng);
    const a = Math.sin(dp / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(K.lat)) * Math.sin(dl / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }
  return { bearing, distanceKm };
})();

async function renderQibla() {
  const v = $('#view');
  let loc = Loc.get();
  let qa = Qibla.bearing(loc.lat, loc.lng);

  v.innerHTML = pageHead('Qibla Compass', 'Find the direction of the Kaaba') + `
    <div class="card center">
      <div class="q-info"><div class="q-deg" id="qDeg"></div><div class="muted small" id="qSub"></div></div>
      <div class="compass" id="compass">
        <div class="c-pointer"></div>
        <div class="c-dial" id="dial">
          ${Array.from({ length: 72 }, (_, i) => `<i class="tick ${i % 9 === 0 ? 'big' : ''}" style="transform:rotate(${i * 5}deg)"></i>`).join('')}
          <span class="c-n">N</span><span class="c-e">E</span><span class="c-s">S</span><span class="c-w">W</span>
          <div class="q-layer" id="qLayer"><div class="q-mark"><span class="kaaba"></span></div></div>
        </div>
        <div class="c-hub"></div>
      </div>
      <div class="q-live"><div><small>You face</small><b id="qHead">—</b></div><div><small>Qibla</small><b id="qTarget">—</b></div><div><small>Signal</small><b id="qSig">—</b></div></div>
      <p class="q-status" id="qStatus">Tap “Start compass”, then hold your phone flat and level.</p>
      <div class="btn-row">
        <button class="btn btn-green" id="qStart">${icon('compass', 18)} Start compass</button>
        <button class="btn btn-ghost" id="qLoc">${icon('pin', 18)} Use my location</button>
      </div>
      <p class="muted small" id="qLocTxt"></p>
      <div class="q-fine"><span class="muted small">Fine-tune <small>(if it differs from a trusted compass)</small></span>
        <button class="btn btn-ghost btn-sm" id="qOffM" type="button">−1°</button><b id="qOff">0°</b><button class="btn btn-ghost btn-sm" id="qOffP" type="button">+1°</button></div>
      <p class="muted small">For best accuracy keep the phone level, stay away from magnets and metal, and move it in a figure “8” to calibrate.</p>
    </div>`;

  function setLoc() {
    qa = Qibla.bearing(loc.lat, loc.lng);
    $('#qDeg').textContent = qa.toFixed(1) + '°';
    $('#qSub').textContent = `from North, clockwise · ${fmtNum(Math.round(Qibla.distanceKm(loc.lat, loc.lng)))} km to the Kaaba`;
    $('#qLocTxt').textContent = `Location: ${loc.name} (${loc.lat.toFixed(3)}°, ${loc.lng.toFixed(3)}°)` + (loc.source === 'default' ? ' — default city. Tap “Use my location” for accuracy.' : '');
    $('#qLayer').style.transform = `rotate(${qa}deg)`;
    $('#dial').style.transform = 'rotate(0deg)';
  }
  setLoc();

  let heading = null, smooth = null, aligned = false, listening = false, offset = +(store.get('qOffset') || 0), samples = [], lastIosAcc = null;
  const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  function showOffset() { $('#qOff').textContent = (offset > 0 ? '+' : '') + offset + '°'; }
  showOffset();
  $('#qOffM').onclick = () => { offset = Math.max(-45, offset - 1); store.set('qOffset', offset); showOffset(); };
  $('#qOffP').onclick = () => { offset = Math.min(45, offset + 1); store.set('qOffset', offset); showOffset(); };
  function signal() {
    // spread of recent raw readings: a steady phone gives a small spread; a badly calibrated sensor jumps around
    if (samples.length < 12) return { t: '…', c: '' };
    const rec = samples.slice(-24); let sx = 0, sy = 0; rec.forEach(a => { sx += Math.cos(a * Math.PI / 180); sy += Math.sin(a * Math.PI / 180); });
    const R = Math.hypot(sx, sy) / rec.length, sd = Math.sqrt(-2 * Math.log(Math.max(R, 1e-6))) * 180 / Math.PI;
    let bad = sd > 14 || (lastIosAcc !== null && (lastIosAcc < 0 || lastIosAcc > 25));
    return bad ? { t: 'Weak', c: 'bad' } : sd > 6 ? { t: 'Fair', c: 'mid' } : { t: 'Good', c: 'good' };
  }
  const status = t => { $('#qStatus').textContent = t; };
  function update(h, ios) {
    h = (h + (screen.orientation && screen.orientation.angle ? screen.orientation.angle : 0) + 360) % 360;
    if (smooth === null) smooth = h;
    else { const d = ((h - smooth + 540) % 360) - 180; smooth = (smooth + d * 0.18 + 360) % 360; }
    heading = (smooth + offset + 360) % 360;
    samples.push(h); if (samples.length > 60) samples.shift();
    const sg = signal(); const el = $('#qSig'); el.textContent = sg.t; el.className = sg.c;
    $('#qHead').textContent = Math.round(heading) + '° ' + DIRS[Math.round(heading / 45) % 8];
    $('#qTarget').textContent = Math.round(qa) + '° ' + DIRS[Math.round(qa / 45) % 8];
    $('#dial').style.transform = `rotate(${-heading}deg)`;
    const diff = ((qa - heading + 540) % 360) - 180;
    const ok = Math.abs(diff) < 4;
    $('#compass').classList.toggle('aligned', ok);
    if (ok && !aligned && navigator.vibrate) navigator.vibrate(40);
    aligned = ok;
    if (sg.c === 'bad') { status('Compass signal is weak — move the phone in a figure “8”, away from metal and magnets.'); return; }
    status(ok ? '✓ You are facing the Qibla' : (diff > 0 ? `Turn right ${Math.round(diff)}°` : `Turn left ${Math.round(-diff)}°`));
  }
  // Tilt-compensated compass heading (works when the phone is not perfectly flat)
  function headingFrom(e) {
    const r = Math.PI / 180, al = e.alpha * r, be = (e.beta || 0) * r, ga = (e.gamma || 0) * r;
    const cA = Math.cos(al), sA = Math.sin(al), cB = Math.cos(be), sB = Math.sin(be), cG = Math.cos(ga), sG = Math.sin(ga);
    const x = -cA * sG - sA * sB * cG, y = -sA * sG + cA * sB * cG;
    let h = Math.atan2(x, y) / r; if (h < 0) h += 360;
    return h;
  }
  let gotAbs = false;
  function handler(e) {
    if (e.webkitCompassHeading != null && !isNaN(e.webkitCompassHeading)) { lastIosAcc = e.webkitCompassAccuracy != null ? e.webkitCompassAccuracy : null; return update(e.webkitCompassHeading, true); }
    if (e.alpha == null) return;
    if (e.type === 'deviceorientationabsolute' || e.absolute === true) { gotAbs = true; return update(headingFrom(e), false); }
    if (!gotAbs) update(headingFrom(e), false); // relative fallback (less exact)
  }
  async function start() {
    if (listening) return;
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== 'granted') { status('Compass permission was denied.'); return; }
      }
    } catch { status('Could not access the compass sensor.'); return; }
    if (!('DeviceOrientationEvent' in window)) { status(`No compass sensor found. Face ${qa.toFixed(0)}° from North using a physical compass.`); return; }
    const evts = ['deviceorientationabsolute', 'deviceorientation'];
    evts.forEach(n => window.addEventListener(n, handler, true));
    listening = true; onLeave(() => evts.forEach(n => window.removeEventListener(n, handler, true)));
    $('#qStart').innerHTML = `${icon('check', 18)} Compass on`;
    status('Calibrating… hold the phone flat.');
    setTimeout(() => { if (heading === null) status(`No compass reading received. Face ${qa.toFixed(0)}° from North using a physical compass.`); }, 3500);
  }
  $('#qStart').onclick = start;
  $('#qLoc').onclick = async () => {
    try { loc = await Loc.request(); setLoc(); toast('Location updated'); } catch (e) { toast(e.message, 3500); }
  };
  Loc.auto().then(l => { if (l && (l.lat !== loc.lat || l.lng !== loc.lng)) { loc = l; setLoc(); } });
}
