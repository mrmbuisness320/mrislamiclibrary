/* MRM Islamic Library — share preview (Cloudflare Worker, free plan).
   A link like  https://YOUR-WORKER.workers.dev/b/<book id>  opens a tiny page that WhatsApp / Facebook / Telegram / Messenger read:
   they show the book's COVER PHOTO, title and author under the link. People who tap the link are sent straight to the book on your site.
   Fill in the three values below, then deploy (see SHARE_BN.md). */

const SUPABASE_URL = 'https://pgqfarfqdsrdvdezvoiz.supabase.co';
const SUPABASE_ANON_KEY = 'PASTE_YOUR_ANON_KEY_HERE';          // the same public anon key that is in js/config.js (never the service-role key!)
const SITE_URL = 'https://mrmbuisness320.github.io/mrislamiclibrary/';   // your website, with the / at the end
const SITE_NAME = 'MRM Islamic Library';

const FALLBACK_IMAGE = SITE_URL + 'icons/icon-512.png';          // used when a book has no cover yet
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const okId = s => /^[A-Za-z0-9_-]{6,64}$/.test(s || '');

async function rest(path) {
  const r = await fetch(SUPABASE_URL + '/rest/v1/' + path, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY } });
  if (!r.ok) return null;
  const j = await r.json();
  return Array.isArray(j) ? j : null;
}

function page({ title, desc, image, url, target }) {
  return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} — ${esc(SITE_NAME)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="book"><meta property="og:site_name" content="${esc(SITE_NAME)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}"><meta property="og:image:alt" content="${esc(title)}"><meta property="og:url" content="${esc(url)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:12px;background:#0b5d3f;color:#f6ecc4;font-family:system-ui,sans-serif;text-align:center;padding:24px}img{max-width:200px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.4)}a{color:#e6c65a}</style>
</head><body><img src="${esc(image)}" alt=""><b>${esc(title)}</b><a href="${esc(target)}">বইটি খুলুন →</a>
<script>location.replace(${JSON.stringify(target)});</script></body></html>`;
}

export default {
  async fetch(req) {
    const u = new URL(req.url), m = u.pathname.match(/^\/(b|a)\/([^/]+)\/?$/);
    if (!m || !okId(m[2])) return Response.redirect(SITE_URL, 302);
    const [, kind, id] = m;
    let info = null;
    try {
      if (kind === 'b') {
        const r = await rest(`books?id=eq.${id}&select=title,author,category,cover_url&limit=1`);
        if (r && r[0]) info = {
          title: r[0].title, image: r[0].cover_url || FALLBACK_IMAGE, target: SITE_URL + '#/read/' + id,
          desc: [r[0].author, r[0].category].filter(Boolean).join(' · ') + (r[0].author || r[0].category ? ' — ' : '') + 'বিনামূল্যে পড়ুন, ' + SITE_NAME + '-এ'
        };
      } else {
        const r = await rest(`albums?id=eq.${id}&select=title,description,cover_url&limit=1`);
        if (r && r[0]) {
          let img = r[0].cover_url;
          if (!img) { const c = await rest(`books?album_id=eq.${id}&cover_url=not.is.null&select=cover_url&order=volume.asc&limit=1`); img = c && c[0] && c[0].cover_url; }
          info = { title: r[0].title, image: img || FALLBACK_IMAGE, target: SITE_URL + '#/library/album/' + id, desc: (r[0].description ? r[0].description + ' — ' : '') + 'পুরো সংকলন পড়ুন, ' + SITE_NAME + '-এ' };
        }
      }
    } catch { info = null; }
    if (!info) return Response.redirect(SITE_URL, 302);
    return new Response(page({ ...info, url: req.url }), { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'public, max-age=300' } });
  }
};
