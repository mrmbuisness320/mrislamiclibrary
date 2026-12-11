/* Shared helpers, icons, Supabase client, location */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));

const store = {
  get(k, d = null) { try { const v = localStorage.getItem('mrm_' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mrm_' + k, JSON.stringify(v)); } catch { /* ignore */ } },
  del(k) { try { localStorage.removeItem('mrm_' + k); } catch { /* ignore */ } }
};
const sstore = {
  get(k) { try { return sessionStorage.getItem('mrm_' + k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem('mrm_' + k, v); } catch { /* ignore */ } }
};

/* ---------- Supabase ---------- */
const ARRIVED_HASH = location.hash;   // email-link info; supabase clears the hash after reading it
const safeUrl = u => (/^https?:\/\//i.test(String(u || '')) ? String(u) : '#');
const CONFIGURED = !/PASTE_/.test(CONFIG.SUPABASE_URL) && !/PASTE_/.test(CONFIG.SUPABASE_ANON_KEY);
const sb = (CONFIGURED && window.supabase) ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY) : null;
let SESSION = null;
const isAdmin = () => !!(SESSION && SESSION.user && SESSION.user.email &&
  SESSION.user.email.toLowerCase() === String(CONFIG.ADMIN_EMAIL).toLowerCase());
/* extra admins ("staff") with per-person permissions; the developer (isAdmin) can do everything */
let STAFF = null;
const isStaff = () => isAdmin() || !!(STAFF && STAFF.perms && STAFF.perms.length);
const can = p => isAdmin() || !!(STAFF && STAFF.perms && STAFF.perms.includes(p));
async function refreshStaff() {
  STAFF = null;
  if (sb && SESSION && SESSION.user && !isAdmin()) {
    try { const { data } = await sb.from('staff').select('perms').eq('user_id', SESSION.user.id).maybeSingle(); if (data) STAFF = { perms: data.perms || [] }; } catch { /* table not created yet */ }
  }
  if (typeof updateHeader === 'function') updateHeader();
  if (STAFF && /^#\/admin/.test(location.hash) && typeof renderAdmin === 'function') renderAdmin();   // the panel opened before we knew the permissions
}

/* ---------- Icons (24x24 stroke icons) ---------- */
const ICONS = {
  volume: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M6.5 17A2.5 2.5 0 0 0 4 19.5V21h16"/>',
  home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  quran: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M6.5 17H20v4H6.5a2.5 2.5 0 0 1 0-4z"/>',
  books: '<rect x="3" y="4" width="4" height="16" rx="1"/><rect x="9" y="4" width="4" height="16" rx="1"/><path d="M15.5 5.5l3.8-1 3.2 13.5-3.8 1z"/>',
  shield: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  upload: '<path d="M12 15V3M7 8l5-5 5 5M5 21h14"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  left: '<path d="M15 18l-6-6 6-6"/>',
  right: '<path d="M9 18l6-6-6-6"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const icon = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* ---------- Formatting ---------- */
function fmtBytes(b) {
  b = Number(b) || 0;
  if (b < 1024) return b + ' B';
  const u = ['KB', 'MB', 'GB', 'TB']; let i = -1;
  do { b /= 1024; i++; } while (b >= 1024 && i < u.length - 1);
  return (b >= 100 ? b.toFixed(0) : b >= 10 ? b.toFixed(1) : b.toFixed(2)) + ' ' + u[i];
}
const fmtNum = n => (Number(n) || 0).toLocaleString('en-US');
const fmtTime = d => d ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '--:--';
function fmtCountdown(ms) {
  ms = Math.max(0, ms);
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const p = n => String(n).padStart(2, '0');
  return h > 0 ? `${h}h ${p(m)}m ${p(r)}s` : `${m}m ${p(r)}s`;
}

/* ---------- UI helpers ---------- */
let toastTimer;
function toast(msg, ms = 2800) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
const pageHead = (title, sub = '', right = '') => `
  <div class="page-head"><div><h2>${esc(title)}</h2>${sub ? `<p class="muted">${esc(sub)}</p>` : ''}</div>${right}</div>`;
const loadingBlock = (txt = 'Loading…') => `<div class="loading"><div class="spinner"></div><p>${esc(txt)}</p></div>`;
const errorBlock = (title, msg) => `<div class="card notice err"><h3>${esc(title)}</h3><p>${esc(msg)}</p></div>`;
const notConnectedBlock = () => `
  <div class="card notice">
    <h3>Library is not connected yet</h3>
    <p>Open <code>js/config.js</code>, paste your Supabase URL and anon key, then upload the site again.
    Quran, prayer times and Qibla work without it.</p>
  </div>`;

/* cleanup functions run on every page change */
const CLEANUP = [];
const onLeave = fn => CLEANUP.push(fn);
function runCleanup() { try { Speech.stop(); } catch { /* ignore */ } while (CLEANUP.length) { try { CLEANUP.pop()(); } catch { /* ignore */ } } }

/* ---------- Location ---------- */
const Loc = {
  get() { return store.get('loc') || { name: 'Badarganj, Rangpur', lat: 25.6747, lng: 89.0536, source: 'default' }; },
  request() {
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error('This browser does not support location.'));
      navigator.geolocation.getCurrentPosition(p => {
        const loc = { name: (+p.coords.latitude > 20.3 && +p.coords.latitude < 26.8 && +p.coords.longitude > 87.9 && +p.coords.longitude < 92.8) ? 'Your location (Bangladesh)' : 'Your location', lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4), source: 'gps' };
        store.set('loc', loc); res(loc);
      }, e => rej(new Error(e.code === 1 ? 'Location permission was denied.' : 'Could not get your location.')),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 600000 });
    });
  },
  async auto() {
    try {
      if (navigator.permissions) {
        const st = await navigator.permissions.query({ name: 'geolocation' });
        if (st.state === 'granted') return await this.request();
      }
    } catch { /* fall through */ }
    return this.get();
  }
};


/* ---------- Google Drive links ---------- */
function driveId(url) {
  const m = String(url || '').match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{15,})/i) || String(url || '').match(/[?&]id=([\w-]{20,})/);
  return /drive\.google\.com/i.test(url || '') && m ? m[1] : null;
}
const drivePreview = id => `https://drive.google.com/file/d/${id}/preview`;
const driveDownload = id => `https://drive.google.com/uc?export=download&id=${id}`;
const driveThumb = id => `https://drive.google.com/thumbnail?id=${id}&sz=w480`;

/* ---------- Read aloud (browser text-to-speech) ---------- */
const Speech = (() => {
  let on = false, timer = null;
  const ok = () => 'speechSynthesis' in window;
  const stop = () => { on = false; clearInterval(timer); if (ok()) speechSynthesis.cancel(); document.body.classList.remove('speaking'); $$('.say.on').forEach(b => b.classList.remove('on')); };
  function voiceFor(lang) {
    const vs = speechSynthesis.getVoices(), base = lang.split('-')[0];
    return vs.find(v => v.lang === lang) || vs.find(v => v.lang.replace('_', '-').startsWith(base)) || null;
  }
  // split long text into sentence-sized chunks (browsers cut off long utterances)
  const chunks = t => { const out = []; String(t).replace(/\s+/g, ' ').split(/(?<=[।.!?؟])\s+/).forEach(s => { while (s.length > 220) { let i = s.lastIndexOf(' ', 220); if (i < 50) i = 220; out.push(s.slice(0, i)); s = s.slice(i).trim(); } if (s) out.push(s); }); return out; };
  function say(text, lang = 'bn-BD', btn, onEnd) {
    if (!ok()) { toast('Your browser cannot read aloud.'); return; }
    const was = btn && btn.classList.contains('on'); stop(); if (was) return;
    const list = chunks(text); if (!list.length) return;
    on = true; if (btn) btn.classList.add('on'); document.body.classList.add('speaking');
    const v = voiceFor(lang);
    if (!v && !sstore.get('noVoiceTip')) { sstore.set('noVoiceTip', '1'); toast('No ' + (lang.startsWith('bn') ? 'Bengali' : 'matching') + ' voice found. Install one in your phone/computer text-to-speech settings.', 5000); }
    let i = 0;
    const next = () => {
      if (!on) return;
      if (i >= list.length) { stop(); onEnd && onEnd(); return; }
      const u = new SpeechSynthesisUtterance(list[i++]); u.lang = lang; if (v) u.voice = v; u.rate = 0.92;
      u.onend = next; u.onerror = () => { if (on) next(); };
      speechSynthesis.speak(u);
    };
    next();
    timer = setInterval(() => { if (on && speechSynthesis.speaking && speechSynthesis.paused) speechSynthesis.resume(); }, 5000);
  }
  return { say, stop, ok };
})();

/* Hijri date in Bengali, e.g. "২৬ জমাদিউস সানি ১৪৪৮ হিজরি". Month names come from a fixed list, not from the browser. */
const HIJRI_BN = ['মুহাররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ'];
function hijriBn(d) {
  try {
    const adj = (typeof Site !== 'undefined' && Site.times && Number(Site.times.hijriAdj)) || 0;
    const dd = new Date((d || new Date()).getTime() + adj * 86400000);
    const p = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(dd).forEach(x => { p[x.type] = x.value; });
    const bn = s => String(s).replace(/\d/g, c => '০১২৩৪৫৬৭৮৯'[c]);
    return `${bn(p.day)} ${HIJRI_BN[+p.month - 1] || ''} ${bn(p.year)} হিজরি`;
  } catch { return ''; }
}
