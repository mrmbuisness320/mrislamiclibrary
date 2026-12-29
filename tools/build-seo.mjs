// MRM Islamic Library — builds one small, Google-readable page per book and per album, plus sitemap.xml and robots.txt.
// Runs automatically in GitHub Actions (.github/workflows/seo.yml). Needs Node 18+.
// Env: SUPABASE_URL, SUPABASE_ANON_KEY (public anon key only), SITE_URL (with trailing /)
import fs from 'node:fs';
import path from 'node:path';

const SITE = (process.env.SITE_URL || 'https://mrmbuisness320.github.io/mrislamiclibrary/').replace(/\/?$/, '/');
const SB = (process.env.SUPABASE_URL || 'https://pgqfarfqdsrdvdezvoiz.supabase.co').replace(/\/$/, '');
const KEY = process.env.SUPABASE_ANON_KEY || '';
const ROOT = process.cwd(), NAME = 'MRM Islamic Library';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeId = s => /^[A-Za-z0-9_-]{6,64}$/.test(String(s || ''));

async function getAll(table, select) {
  if (process.env.SEO_TEST_JSON) return JSON.parse(fs.readFileSync(process.env.SEO_TEST_JSON, 'utf8'))[table] || [];
  const out = [];
  for (let from = 0; ; from += 1000) {
    const r = await fetch(`${SB}/rest/v1/${table}?select=${select}&order=created_at.asc`, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, Range: `${from}-${from + 999}`, 'Range-Unit': 'items' } });
    if (!r.ok) throw new Error(`${table}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
    const rows = await r.json(); out.push(...rows); if (rows.length < 1000) break;
  }
  return out;
}

const STYLE = `body{margin:0;background:#0b5d3f;color:#f6ecc4;font-family:system-ui,'Noto Sans Bengali',sans-serif;line-height:1.75}main{max-width:720px;margin:0 auto;padding:22px 16px}img{max-width:220px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.4)}h1{font-size:1.5rem;margin:.6em 0 .2em}a.btn{display:inline-block;background:#e6c65a;color:#0b3d2b;font-weight:700;padding:12px 22px;border-radius:12px;text-decoration:none;margin:14px 8px 14px 0}a{color:#e6c65a}.m{opacity:.85}`;
function page({ url, title, desc, image, author, body, ld, readUrl }) {
  return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} — ${NAME}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="book"><meta property="og:site_name" content="${NAME}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${esc(image)}"><meta property="og:url" content="${esc(url)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(image)}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><style>${STYLE}</style></head>
<body><main><p><a href="${SITE}">← ${NAME}</a></p><img src="${esc(image)}" alt="${esc(title)}" width="220">
<h1>${esc(title)}</h1>${author ? `<p class="m">${esc(author)}</p>` : ''}
<p><a class="btn" href="${esc(readUrl)}">📖 বইটি পড়ুন (বিনামূল্যে)</a></p>${body}
<p class="m">${NAME} — বিনামূল্যে পড়ুন ইসলামিক বই।</p></main></body></html>`;
}
const paras = t => String(t || '').split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => `<p>${esc(l)}</p>`).join('');
const short = (t, n = 160) => { const m = String(t || '').match(/বিবরণ\s*:\s*([^\n]+)/); const s = (m ? m[1] : String(t || '')).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

const books = (await getAll('books', 'id,title,author,category,about,cover_url,album_id,volume,created_at')).filter(b => safeId(b.id) && b.title);
const albums = (await getAll('albums', 'id,title,description,cover_url,created_at')).filter(a => safeId(a.id) && a.title);
const ICON = SITE + 'icons/icon-512.png';
const urls = [{ loc: SITE, pr: '1.0' }];
fs.mkdirSync(path.join(ROOT, 'books'), { recursive: true }); fs.mkdirSync(path.join(ROOT, 'albums'), { recursive: true });
const keep = { books: new Set(), albums: new Set() };

const albTitle = new Map(albums.map(a => [a.id, a.title]));
const albAbout = new Map(); books.forEach(b => { if (b.album_id && b.about && !albAbout.has(b.album_id)) albAbout.set(b.album_id, b.about); });
for (const b of books) {
  const about = b.about || albAbout.get(b.album_id) || '', url = `${SITE}books/${b.id}.html`;
  const desc = short(about) || [b.author, b.category].filter(Boolean).join(' · ') + ' — ' + NAME + '-এ বিনামূল্যে পড়ুন';
  const album = b.album_id && albTitle.get(b.album_id);
  const html = page({ url, title: b.title, desc, image: b.cover_url || ICON, author: b.author, readUrl: `${SITE}#/read/${b.id}`,
    body: (b.category ? `<p class="m">বিষয়: ${esc(b.category)}</p>` : '') + (album ? `<p class="m">সংকলন: <a href="${SITE}albums/${b.album_id}.html">${esc(album)}</a>${b.volume ? ' — খণ্ড ' + esc(b.volume) : ''}</p>` : '') + paras(about),
    ld: { '@context': 'https://schema.org', '@type': 'Book', name: b.title, ...(b.author ? { author: { '@type': 'Person', name: b.author } } : {}), inLanguage: 'bn', image: b.cover_url || ICON, description: desc, url, isAccessibleForFree: true } });
  fs.writeFileSync(path.join(ROOT, 'books', b.id + '.html'), html); keep.books.add(b.id + '.html');
  urls.push({ loc: url, pr: '0.7', lm: (b.created_at || '').slice(0, 10) });
}
for (const a of albums) {
  const list = books.filter(b => b.album_id === a.id).sort((x, y) => (x.volume || 0) - (y.volume || 0)); if (!list.length) continue;
  const about = albAbout.get(a.id) || '', url = `${SITE}albums/${a.id}.html`, cover = a.cover_url || (list.find(b => b.cover_url) || {}).cover_url || ICON;
  const desc = short(about) || `${a.title} — ${list.length}টি খণ্ড, ${NAME}-এ বিনামূল্যে পড়ুন`;
  const html = page({ url, title: a.title, desc, image: cover, author: list[0].author, readUrl: `${SITE}#/library/album/${a.id}`,
    body: paras(about) + `<h2>খণ্ডসমূহ</h2><ul>${list.map(b => `<li><a href="${SITE}books/${b.id}.html">${esc(b.title)}</a></li>`).join('')}</ul>`,
    ld: { '@context': 'https://schema.org', '@type': 'Book', name: a.title, inLanguage: 'bn', image: cover, description: desc, url, isAccessibleForFree: true } });
  fs.writeFileSync(path.join(ROOT, 'albums', a.id + '.html'), html); keep.albums.add(a.id + '.html');
  urls.push({ loc: url, pr: '0.8' });
}
for (const d of ['books', 'albums']) for (const f of fs.readdirSync(path.join(ROOT, d))) if (f.endsWith('.html') && !keep[d].has(f)) fs.unlinkSync(path.join(ROOT, d, f));   // removed books disappear

fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${esc(u.loc)}</loc>${u.lm ? `<lastmod>${u.lm}</lastmod>` : ''}<priority>${u.pr}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(`ok: ${keep.books.size} book pages, ${keep.albums.size} album pages, ${urls.length} sitemap urls`);
