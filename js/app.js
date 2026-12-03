/* App shell: one login for everyone, header, router, home page */
const GUEST_OK = CONFIG.ALLOW_GUEST !== false || !CONFIGURED;   // add  ALLOW_GUEST: false  to config.js to force login
let loginScene = null, bannerScene = null, authMode = 'in';
const redirectUrl = () => location.origin + location.pathname;

/* ---------- login / register ---------- */
function showLogin() {
  $('#app').hidden = true; $('#login').hidden = false;
  showAuthPanel('form'); setAuthMode('in');
  $('#btnGuest').hidden = !GUEST_OK;
  if (!loginScene) loginScene = Scene.create($('#loginScene'), 'full'); else loginScene.update();
  window.scrollTo(0, 0);
}
function showAuthPanel(which) {            // 'form' | 'verify' | 'newpass'
  $('#authForm').hidden = which !== 'form';
  $('.auth-tabs').hidden = which !== 'form';
  $('#verifyBox').hidden = which !== 'verify';
  $('#newPassForm').hidden = which !== 'newpass';
  $('#btnGuest').hidden = !GUEST_OK || which === 'newpass';
}
function setAuthMode(m) {
  authMode = m;
  const up = m === 'up';
  $$('.auth-tabs button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  $('#aPass2Wrap').hidden = !up; $('#aPass2').required = up;
  $('#aGo').textContent = up ? 'Create account' : 'Sign in';
  $('#aPass').autocomplete = up ? 'new-password' : 'current-password';
  $('#aForgot').hidden = up; $('#aResend').hidden = true;
  authMsg('');
}
function authMsg(t, bad = false, id = 'aMsg') {
  const el = $('#' + id); el.textContent = t || ''; el.hidden = !t;
  el.classList.toggle('err-text', !!bad); el.classList.toggle('ok-text', !bad);
}
function friendlyAuth(e) {
  const m = (e && e.message) || String(e);
  if (/invalid login credentials/i.test(m)) return 'Wrong email or password.';
  if (/email not confirmed/i.test(m)) { $('#aResend').hidden = false; return 'Please verify your email first. Open the link we sent you (check the spam folder too).'; }
  if (/rate limit|too many|over_email_send/i.test(m)) return 'Too many emails were requested. Please wait a few minutes and try again.';
  if (/already registered|already been registered/i.test(m)) return 'This email is already registered. Please sign in instead.';
  if (/password/i.test(m) && /(short|least|weak)/i.test(m)) return 'Password is too weak. Use at least 8 characters.';
  if (/signup.*disabled|signups not allowed/i.test(m)) return 'New sign-ups are turned off right now.';
  if (/fetch|network/i.test(m)) return 'Network problem. Check your internet connection.';
  return m;
}
function afterLogin() {
  authMsg('');
  $('#aPass').value = ''; $('#aPass2').value = '';
  if (isAdmin()) { toast('Welcome back, developer'); location.hash = '#/admin'; } else toast('Signed in ✓');
  enterApp();
}
function bindLogin() {
  $$('.auth-tabs button').forEach(b => b.onclick = () => setAuthMode(b.dataset.m));
  $('#aShow').onchange = e => { const t = e.target.checked ? 'text' : 'password'; $('#aPass').type = t; $('#aPass2').type = t; };
  $('#btnGuest').onclick = enterApp;
  $('#vBack').onclick = () => { showAuthPanel('form'); setAuthMode('in'); };

  $('#authForm').onsubmit = async e => {
    e.preventDefault(); authMsg('');
    if (!sb) { authMsg('The website is not connected to Supabase yet. Open js/config.js and add your URL and key.', true); return; }
    const email = $('#aEmail').value.trim(), pass = $('#aPass').value, btn = $('#aGo');
    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Please wait…';
    try {
      if (authMode === 'in') {
        const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
        SESSION = data.session; afterLogin();
      } else {
        if (pass.length < 8) throw new Error('Password must be at least 8 characters.');
        if (pass !== $('#aPass2').value) throw new Error('The two passwords do not match.');
        const { data, error } = await sb.auth.signUp({ email, password: pass, options: { emailRedirectTo: redirectUrl() } });
        if (error) throw error;
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error('This email is already registered. Please sign in instead.');
        if (data.session) { SESSION = data.session; afterLogin(); }
        else { $('#vEmail').textContent = email; showAuthPanel('verify'); }
      }
    } catch (err) { authMsg(friendlyAuth(err), true); }
    btn.disabled = false; btn.textContent = label;
  };

  $('#aForgot').onclick = async () => {
    const email = $('#aEmail').value.trim();
    if (!sb) { authMsg('The website is not connected to Supabase yet.', true); return; }
    if (!email) { authMsg('Type your email above first, then tap “Forgot password?”.', true); return; }
    try { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl() }); if (error) throw error; authMsg('If this email has an account, a password reset link is on its way.'); }
    catch (err) { authMsg(friendlyAuth(err), true); }
  };
  $('#aResend').onclick = async () => {
    const email = $('#aEmail').value.trim(); if (!email || !sb) return;
    try { const { error } = await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectUrl() } }); if (error) throw error; authMsg('Verification email sent again. Check your inbox.'); }
    catch (err) { authMsg(friendlyAuth(err), true); }
  };

  $('#newPassForm').onsubmit = async e => {
    e.preventDefault(); authMsg('', false, 'npMsg');
    const p = $('#npPass').value;
    if (p.length < 8) return authMsg('Password must be at least 8 characters.', true, 'npMsg');
    if (p !== $('#npPass2').value) return authMsg('The two passwords do not match.', true, 'npMsg');
    const btn = $('#npGo'); btn.disabled = true;
    try { const { error } = await sb.auth.updateUser({ password: p }); if (error) throw error; $('#npPass').value = ''; $('#npPass2').value = ''; toast('Password updated ✓'); enterApp(); }
    catch (err) { authMsg(friendlyAuth(err), true, 'npMsg'); }
    btn.disabled = false;
  };
}

/* ---------- account / header ---------- */
async function doSignOut() {
  try { if (sb) await sb.auth.signOut(); } catch { /* ignore */ }
  SESSION = null; store.del('entered'); updateHeader(); showLogin(); toast('Signed out');
}
function updateHeader() {
  const el = $('#hdrRight'); if (!el) return;
  const av = SESSION && SESSION.user ? `<a class="avatar-btn" href="#/profile" aria-label="My profile">${esc((SESSION.user.email || '?')[0].toUpperCase())}</a>` : '';
  if (isAdmin()) el.innerHTML = `<a class="icon-btn hdr-btn" href="#/admin" aria-label="Admin panel">${icon('shield', 22)}</a>${av}`;
  else if (SESSION && SESSION.user) el.innerHTML = av;
  else el.innerHTML = `<button class="icon-btn hdr-btn" id="hdrLogin" aria-label="Sign in">${icon('user', 22)}</button>`;
  const l = $('#hdrLogin'); if (l) l.onclick = showLogin;
}
function bindAccount() {
  const ic = $('#installClose'); if (ic) ic.onclick = () => $('#installDlg').close();
  const it = $('#installTxt'); if (it) it.textContent = isIOS() ? 'On iPhone/iPad: tap the Share button in Safari, then “Add to Home Screen”.' : 'Open the browser menu (⋮) and choose “Install app” or “Add to Home screen”. If you do not see it, open this site in Chrome (Android) or Edge/Chrome (desktop).';
}
function enterApp() {
  $('#login').hidden = true; $('#app').hidden = false;
  store.set('entered', true); updateHeader(); route();
}

/* ---------- Router ---------- */
const ROUTES = { home: renderHome, prayer: renderPrayer, qibla: renderQibla, quran: renderQuran, library: renderLibraryRoute, read: renderReader, admin: renderAdmin, profile: renderProfile };
async function route() {
  if ($('#app').hidden) return;
  runCleanup();
  const view = $('#view'); view.onclick = null;
  const [, name = 'home', a, b] = location.hash.split('/');
  const fn = ROUTES[name] || renderHome;
  const key = name === 'profile' ? 'home' : name === 'read' || name === 'admin' ? 'library' : (ROUTES[name] ? name : 'home');
  $$('.nav-b, .hdr-nav a').forEach(x => x.classList.toggle('on', x.dataset.go === key));
  document.body.classList.toggle('is-home', key === 'home' && name !== 'profile');
  const banner = $('#banner');
  if (key === 'home') banner.hidden = true;
  else { banner.hidden = false; if (!bannerScene) bannerScene = Scene.create(banner, 'banner'); else bannerScene.update(); }
  window.scrollTo(0, 0);
  try { await fn(a, b); } catch (e) { console.error(e); view.innerHTML = errorBlock('Something went wrong', e.message || String(e)); }
}

/* ---------- Home ---------- */
async function renderHome() {
  const v = $('#view');
  let loc = Loc.get();
  const last = store.get('lastRead');
  v.innerHTML = `
    <section class="hero-full" id="heroBox">
      <div id="heroScene"></div>
      <div class="hero-copy">
        <h1>EXPLORE OUR<br>COLLECTION</h1>
        <p>DIVE INTO KNOWLEDGE, DISCOVER HERITAGE.</p>
        <a class="pill-btn" href="#/library">LEARN MORE</a>
      </div>
    </section>
    <div class="cat-wrap"><div class="cat-row">
      <a class="cat" href="#/quran"><span class="cat-badge">${icon('quran', 24)}</span><h3>Qur’anic<br>Texts</h3><span class="cat-art">${icon('quran', 54)}</span><span class="cat-go">Al-Quran</span></a>
      <a class="cat" href="#/prayer"><span class="cat-badge">${icon('moon', 24)}</span><h3>Prayer<br>Times</h3><span class="cat-art">${icon('moon', 54)}</span><span class="cat-go">Salah Today</span></a>
      <a class="cat" href="#/qibla"><span class="cat-badge">${icon('compass', 24)}</span><h3>Qibla<br>Compass</h3><span class="cat-art">${icon('compass', 54)}</span><span class="cat-go">Find Makkah</span></a>
      <a class="cat" href="#/library"><span class="cat-badge">${icon('books', 24)}</span><h3>Islamic<br>Library</h3><span class="cat-art">${icon('books', 54)}</span><span class="cat-go">Browse Books</span></a>
    </div></div>
    <section class="green-band"><div class="band-in">
      <div class="clock-card">
        <div class="clock" id="clock">--:--<small>:--</small></div>
        <div class="hero-date" id="hDate"></div>
        <div class="hero-hijri" id="hHijri"></div>
        <div class="hero-next" id="hNext"></div>
      </div>
      ${last ? `<a class="card resume" href="#/quran/${last.surah}/${last.ayah}"><span class="resume-ic">${icon('bookmark', 22)}</span>
        <div><span class="eyebrow">Continue reading</span><strong>${esc(last.name)} · Ayah ${last.ayah}</strong></div>${icon('right')}</a>` : ''}
      ${isStandalone() ? '' : `<button class="card install-bar" id="homeInstall" type="button"><span class="resume-ic">${icon('download', 22)}</span><div><strong>Install the app</strong><small>Add to your home screen</small></div>${icon('right')}</button>`}
      <div id="recent"></div>
      <p class="verse" dir="auto"><span class="ar" dir="rtl">وَقُل رَّبِّ زِدْنِي عِلْمًا</span><small>“And say: My Lord, increase me in knowledge.” — Surah Ta-Ha 20:114</small></p>
    </div></section>`;

  const hasPhoto = await new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = 'images/hero.jpg'; });
  if (hasPhoto && $('#heroBox')) { $('#heroBox').classList.add('photo'); $('#heroScene').innerHTML = heroPhotoHtml(); }
  else { const scene = Scene.create($('#heroScene'), 'hero'); onLeave(() => scene.destroy()); }
  const hi = $('#homeInstall'); if (hi) hi.onclick = installApp;
  let hijri = '';
  try { hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch { /* ignore */ }
  const tick = () => {
    const n = new Date();
    const h = n.getHours() % 12 || 12, p = x => String(x).padStart(2, '0');
    const el = $('#clock'); if (!el) return;
    el.innerHTML = `${h}:${p(n.getMinutes())}<small>:${p(n.getSeconds())} ${n.getHours() < 12 ? 'AM' : 'PM'}</small>`;
    $('#hDate').textContent = n.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('#hHijri').textContent = hijri;
    const nx = Prayer.next(n, loc);
    $('#hNext').innerHTML = `<span>Next: <b>${esc(nx.name)}</b> <span class="ar">${nx.ar}</span></span><span>${fmtTime(nx.time)} · in ${fmtCountdown(nx.time - n)}</span>`;
  };
  const dn = () => {
    const b = $('#heroBox'); if (!b) return; const st = Scene.helpers.state(Scene.helpers.nowFn());
    const k = st.k, cl = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
    b.classList.toggle('night', k < 0.5);
    b.style.setProperty('--ni', cl(1 - k).toFixed(3));                 // how dark the night is
    b.style.setProperty('--tw', cl(1 - Math.abs(k - 1)).toFixed(3));   // sunrise / sunset glow
    b.style.setProperty('--lt', cl(3 * (1 - k)).toFixed(3));           // mosque lights
    placeSkyBodies(b, st);
  };
  tick(); dn(); const iv = setInterval(() => { tick(); dn(); }, 1000); onLeave(() => clearInterval(iv));
  Loc.auto().then(l => { loc = l; Scene.refresh(); dn(); });

  if (sb) {
    try {
      const books = (await loadBooks()).slice(0, 8);
      if (books.length && $('#recent')) {
        $('#recent').innerHTML = `<div class="sec-head"><h3>Recently added</h3><a href="#/library">See all</a></div>
          <div class="h-scroll">${books.map(b => `<a class="book sm" href="#/read/${esc(b.id)}"><div class="cover">${coverHtml(b)}</div><div class="b-title">${esc(b.title)}</div></a>`).join('')}</div>`;
      }
    } catch { /* library not ready — ignore on home */ }
  }
}

/* ---------- Boot ---------- */
async function countSiteView() {
  try {
    if (!sb || isAdmin() || sstore.get('counted')) return;
    sstore.set('counted', '1');
    await sb.rpc('add_site_view');
  } catch { /* ignore */ }
}
function registerSW() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
}
async function init() {
  registerSW();
  bindLogin(); bindAccount();
  $$('.nav-b').forEach(b => b.onclick = () => { location.hash = '#/' + b.dataset.go; });
  window.addEventListener('hashchange', route);
  if (sb) {
    sb.auth.onAuthStateChange((event, s) => {          // registered first so no event is missed
      SESSION = s; updateHeader();
      if (event === 'PASSWORD_RECOVERY') { showLogin(); showAuthPanel('newpass'); }
    });
    try { const { data } = await sb.auth.getSession(); SESSION = data.session; } catch { /* ignore */ }
  }
  if (SESSION && /type=recovery/.test(ARRIVED_HASH)) { showLogin(); showAuthPanel('newpass'); }
  else if (SESSION) enterApp();
  else if (GUEST_OK && store.get('entered')) enterApp();
  else showLogin();
  $('#splash').classList.add('gone'); setTimeout(() => $('#splash').remove(), 600);
  if (/error_code|error_description/.test(ARRIVED_HASH)) toast('That email link has expired or was already used. Please request a new one.', 6000);
  else if (SESSION && /type=signup/.test(ARRIVED_HASH)) toast('Email verified — welcome! ✓', 5000);
  countSiteView();
}
init();


/* ---------- photo hero: your picture stays exactly as it is; motion + light are layered on top ---------- */
const HERO_LIGHTS = [ // [x%, y%, kind, scale] — centre of each light, as % of the picture
  [20.0, 19.4, 'red'], [64.6, 30.4, 'red'],                                         // minaret tops (red beacons)
  [20.1, 46.2, 'tow'], [20.0, 33, 'tow'], [64.7, 52, 'tow'], [64.7, 40, 'tow'],      // minaret slit windows
  [27.2, 73.2, 'arch'], [31.5, 74.2, 'arch'], [35.9, 75.4, 'arch'], [45.2, 75.4, 'arch', 1.45],
  [53.8, 74.6, 'arch'], [57.3, 75.6, 'arch'], [60.7, 76, 'arch'], [65.8, 74.6, 'arch'],
  [36.4, 59, 'dome'], [38.1, 59.3, 'dome'], [39.8, 59.4, 'dome'], [41.5, 59.5, 'dome'], [43.2, 59.6, 'dome'], [44.9, 59.6, 'dome'],
  [47.3, 59.6, 'dome'], [49, 59.4, 'dome'], [50.7, 59.3, 'dome'], [52.4, 59, 'dome'], [66.4, 59.6, 'dome'],
  [21.8, 80.4, 'lamp'], [50.1, 83.1, 'lamp'], [61.6, 83.5, 'lamp'], [69.1, 83.5, 'lamp'], [80.9, 82.1, 'lamp'], [97.2, 82.5, 'lamp']
];
function heroPhotoHtml() {
  const layer = c => `<div class="ph-layer ${c}"></div>`;
  const glows = '<i class="wash"></i><i class="wash w2"></i>' + HERO_LIGHTS.map(([x, y, k, sc], i) => `<i class="glow ${k}" style="left:${x}%;top:${y}%;--sc:${sc || 1};--d:${((i * 0.73) % 4).toFixed(2)}s"></i>`).join('');
  let stars = ''; let n = 0, seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  while (n < 90) {
    const x = rnd() * 100, y = rnd() * 52;
    if ((x < 28 && y > 6) || (x > 14 && x < 26 && y < 70) || (x > 58 && x < 70 && y > 20) || (x > 30 && x < 54 && y > 34) || (x > 70 && y > 44)) continue;
    stars += `<b style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--s:${(1 + rnd() * 2).toFixed(1)}px;--d:${(rnd() * 4).toFixed(1)}s;--t:${(2 + rnd() * 3).toFixed(1)}s"></b>`; n++;
  }
  return `<div class="ph-sky"></div><div class="ph-stage">
    <div class="ph-art"><div class="ph-layer base"></div>
    ${layer('leaf1')}${layer('leaf2')}${layer('leaf3')}${layer('leaf4')}${layer('cloud1')}${layer('cloud2')}${layer('cloud3')}</div>
    <div class="ph-warm"></div><div class="ph-dawn"></div><div class="ph-tint"></div>
    <div class="ph-lights">${glows}</div>
    <div class="ph-stars">${stars}</div>
    <div class="ph-sun" id="phSun"></div><div class="ph-moon" id="phMoon"></div>
  </div>`;
}
function placeSkyBodies(box, st) {
  const sun = $('#phSun'), moon = $('#phMoon'); if (!sun || !moon) return;
  const tw = parseFloat(box.style.getPropertyValue('--tw')) || 0;
  const sT = st.sunT, mT = st.moonT;
  // sun: rises on the right (east side of the picture), climbs, sets on the left; low + big + red near the horizon
  if (sT !== null && sT >= 0 && sT <= 1) {
    const t = sT; sun.style.left = (76 - 50 * t) + '%'; sun.style.top = (50 - 43 * Math.sin(Math.PI * t)) + '%';
    sun.style.opacity = Math.min(1, t * 25, (1 - t) * 25);
  } else sun.style.opacity = 0;
  sun.classList.toggle('low', tw > 0.25);
  if (mT !== null && mT >= 0 && mT <= 1 && st.k < 1.5) {
    moon.style.left = (30 + 36 * mT) + '%'; moon.style.top = (22 - 15 * Math.sin(Math.PI * mT)) + '%';
    moon.style.opacity = Math.min(1, mT * 12, (1 - mT) * 12) * (1 - Math.min(1, Math.max(0, st.k - 1) * 2));
  } else moon.style.opacity = 0;
}

function renderLibraryRoute(sub, id) { return sub === "album" && id ? renderAlbum(id) : renderLibrary(); }
