/* Service worker — makes the site installable and lets it work offline */
const VERSION = 'mrm-islamic-v27';
const SHELL = [
  './', 'index.html', 'css/style.css', 'manifest.json',
  'js/config.js', 'js/util.js', 'js/drivekey.js', 'js/prayer.js', 'js/alerts.js', 'js/pages.js', 'js/pay.js', 'js/staff.js', 'js/brain.js', 'js/native.js', 'js/aikey.js', 'js/ai.js', 'js/i18n.js', 'js/scene.js', 'js/scene3d.js', 'js/photo.js', 'images/hero.jpg', 'images/hero-rise.jpg', 'images/hero-set.jpg', 'images/hero-night.jpg', 'images/hero-lights.png', 'js/profile.js', 'js/qibla.js', 'js/quran.js', 'js/library.js', 'js/admin.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && !k.startsWith('mrm-books')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const cacheable = res => res && (res.ok || res.type === 'opaque');

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('googleapis.com') && url.pathname.startsWith('/drive')) return;   // big book files: never cache here
  if (req.headers.has('range') || url.pathname.endsWith('.apk')) return;   // big files: never cache
  if (url.hostname.endsWith('supabase.co') || url.hostname.endsWith('supabase.in')) return; // always live

  // Your own files: network first (so edits show up), cache when offline
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req).then(res => {
        if (cacheable(res)) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
    );
    return;
  }

  // Quran API, fonts, libraries: cache first
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (cacheable(res)) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
