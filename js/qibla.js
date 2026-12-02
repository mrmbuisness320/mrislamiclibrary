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
      <p class="q-status" id="qStatus">Tap “Start compass”, then hold your phone flat and level.</p>
      <div class="btn-row">
        <button class="btn btn-green" id="qStart">${icon('compass', 18)} Start compass</button>
        <button class="btn btn-ghost" id="qLoc">${icon('pin', 18)} Use my location</button>
      </div>
      <p class="muted small" id="qLocTxt"></p>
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

  let heading = null, smooth = null, aligned = false, listening = false;
  const status = t => { $('#qStatus').textContent = t; };
  function update(h, ios) {
    h = (h + (screen.orientation && screen.orientation.angle ? screen.orientation.angle : 0) + 360) % 360;
    if (smooth === null) smooth = h;
    else { const d = ((h - smooth + 540) % 360) - 180; smooth = (smooth + d * 0.18 + 360) % 360; }
    heading = smooth;
    $('#dial').style.transform = `rotate(${-heading}deg)`;
    const diff = ((qa - heading + 540) % 360) - 180;
    const ok = Math.abs(diff) < 4;
    $('#compass').classList.toggle('aligned', ok);
    if (ok && !aligned && navigator.vibrate) navigator.vibrate(40);
    aligned = ok;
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
    if (e.webkitCompassHeading != null && !isNaN(e.webkitCompassHeading)) return update(e.webkitCompassHeading, true);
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
