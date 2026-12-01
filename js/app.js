/* App shell: login, header, router, home page */
function showLogin(force = false) {
  $('#app').hidden = true; $('#login').hidden = false;
  $('#loginForm').hidden = !force; $('#loginChoices').hidden = !!force;
  if (force) setTimeout(() => $('#lEmail').focus(), 50);
}
function enterApp() {
  $('#login').hidden = true; $('#app').hidden = false;
  store.set('entered', true); updateHeader(); route();
}
function updateHeader() {
  const el = $('#hdrRight'); if (!el) return;
  el.innerHTML = isAdmin()
    ? `<a class="icon-btn hdr-btn" href="#/admin" aria-label="Admin panel">${icon('shield', 22)}</a>`
    : `<button class="icon-btn hdr-btn" id="hdrLogin" aria-label="Developer login">${icon('user', 22)}</button>`;
  const b = $('#hdrLogin'); if (b) b.onclick = () => showLogin(true);
}

function bindLogin() {
  $('#btnReader').onclick = enterApp;
  $('#btnDev').onclick = () => { $('#loginChoices').hidden = true; $('#loginForm').hidden = false; $('#lEmail').focus(); };
  $('#lBack').onclick = () => { $('#loginForm').hidden = true; $('#loginChoices').hidden = false; $('#lErr').hidden = true; };
  $('#lShow').onchange = e => { $('#lPass').type = e.target.checked ? 'text' : 'password'; };
  $('#loginForm').onsubmit = async e => {
    e.preventDefault();
    const err = $('#lErr'); err.hidden = true;
    if (!sb) { err.textContent = 'The backend is not connected yet. Open js/config.js and add your Supabase URL and key.'; err.hidden = false; return; }
    const btn = $('#lGo'); btn.disabled = true; btn.textContent = 'Signing in…';
    const { data, error } = await sb.auth.signInWithPassword({ email: $('#lEmail').value.trim(), password: $('#lPass').value });
    btn.disabled = false; btn.textContent = 'Sign in';
    if (error) { err.textContent = error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message; err.hidden = false; return; }
    SESSION = data.session;
    if (!isAdmin()) { await sb.auth.signOut(); SESSION = null; err.textContent = 'This account is not the developer account.'; err.hidden = false; return; }
    $('#lPass').value = ''; toast('Welcome back, developer'); enterApp(); location.hash = '#/admin';
  };
}

/* ---------- Router ---------- */
const ROUTES = { home: renderHome, prayer: renderPrayer, qibla: renderQibla, quran: renderQuran, library: renderLibrary, read: renderReader, admin: renderAdmin };
async function route() {
  if ($('#app').hidden) return;
  runCleanup();
  const view = $('#view'); view.onclick = null;
  const [, name = 'home', a, b] = location.hash.split('/');
  const fn = ROUTES[name] || renderHome;
  const key = name === 'read' || name === 'admin' ? 'library' : (ROUTES[name] ? name : 'home');
  $$('.nav-b').forEach(x => x.classList.toggle('on', x.dataset.go === key));
  window.scrollTo(0, 0);
  try { await fn(a, b); } catch (e) { console.error(e); view.innerHTML = errorBlock('Something went wrong', e.message || String(e)); }
}

/* ---------- Home ---------- */
async function renderHome() {
  const v = $('#view');
  let loc = Loc.get();
  const last = store.get('lastRead');
  v.innerHTML = `
    <section class="hero card">
      <div class="hero-pat"></div>
      <div class="clock" id="clock">--:--<small>:--</small></div>
      <div class="hero-date" id="hDate"></div>
      <div class="hero-hijri" id="hHijri"></div>
      <div class="hero-next" id="hNext"></div>
    </section>
    <div class="tiles">
      <a class="tile" href="#/prayer"><span class="t-ic">${icon('moon', 28)}</span><b>Prayer Times</b><small>Daily, calculated live</small></a>
      <a class="tile" href="#/qibla"><span class="t-ic">${icon('compass', 28)}</span><b>Qibla</b><small>Compass to Makkah</small></a>
      <a class="tile" href="#/quran"><span class="t-ic">${icon('quran', 28)}</span><b>Al-Quran</b><small>Arabic · Bengali</small></a>
      <a class="tile" href="#/library"><span class="t-ic">${icon('books', 28)}</span><b>Library</b><small>Books & biographies</small></a>
    </div>
    ${last ? `<a class="card resume" href="#/quran/${last.surah}/${last.ayah}"><span class="resume-ic">${icon('bookmark', 22)}</span>
      <div><span class="eyebrow">Continue reading</span><strong>${esc(last.name)} · Ayah ${last.ayah}</strong></div>${icon('right')}</a>` : ''}
    <div id="recent"></div>
    <p class="verse" dir="auto"><span class="ar" dir="rtl">وَقُل رَّبِّ زِدْنِي عِلْمًا</span><small>“And say: My Lord, increase me in knowledge.” — Surah Ta-Ha 20:114</small></p>`;

  let hijri = '';
  try { hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch { /* ignore */ }
  const tick = () => {
    const n = new Date();
    let h = n.getHours() % 12 || 12; const p = x => String(x).padStart(2, '0');
    const el = $('#clock'); if (!el) return;
    el.innerHTML = `${h}:${p(n.getMinutes())}<small>:${p(n.getSeconds())} ${n.getHours() < 12 ? 'AM' : 'PM'}</small>`;
    $('#hDate').textContent = n.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('#hHijri').textContent = hijri;
    const nx = Prayer.next(n, loc);
    $('#hNext').innerHTML = `<span>Next: <b>${esc(nx.name)}</b> <span class="ar">${nx.ar}</span></span><span>${fmtTime(nx.time)} · in ${fmtCountdown(nx.time - n)}</span>`;
  };
  tick(); const iv = setInterval(tick, 1000); onLeave(() => clearInterval(iv));
  Loc.auto().then(l => { loc = l; });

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
  bindLogin();
  $$('.nav-b').forEach(b => b.onclick = () => { location.hash = '#/' + b.dataset.go; });
  window.addEventListener('hashchange', route);
  if (sb) {
    try { const { data } = await sb.auth.getSession(); SESSION = data.session; } catch { /* ignore */ }
    sb.auth.onAuthStateChange((_e, s) => { SESSION = s; updateHeader(); });
  }
  if (SESSION || store.get('entered')) enterApp(); else showLogin();
  $('#splash').classList.add('gone'); setTimeout(() => $('#splash').remove(), 600);
  countSiteView();
}
init();
