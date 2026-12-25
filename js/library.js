/* Library — book list, search, reader (PDF / text / link) */
const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
let BOOKS = null;

async function loadBooks(force = false) {
  if (!sb) throw new Error('NOT_CONFIGURED');
  if (BOOKS && !force) return BOOKS;
  const { data, error } = await sb.from('books').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  BOOKS = data || [];
  return BOOKS;
}

let ALBUMS = null;
async function loadAlbums(force = false) {
  if (ALBUMS && !force) return ALBUMS;
  try {
    const { data, error } = await sb.from('albums').select('*').order('sort', { ascending: true }).order('created_at', { ascending: true });
    if (error) throw error;
    ALBUMS = data || [];
  } catch { ALBUMS = []; }   // albums table not created yet → library still works
  return ALBUMS;
}
const sortInAlbum = (a, b) => (a.volume ?? 9999) - (b.volume ?? 9999) || (a.page_from ?? 0) - (b.page_from ?? 0) || String(a.title).localeCompare(String(b.title), 'bn');
const bookTag = b => b.page_from ? `Pages ${b.page_from}–${b.page_to}` : (b.volume ? `Volume ${b.volume}` : '');

const coverFallback = b => `<div class="cover-fb"><span>${esc(b.title)}</span></div>`;
const coverHtml = b => b.cover_url
  ? `<img loading="lazy" src="${esc(b.cover_url)}" alt="Cover of ${esc(b.title)}" onerror="this.outerHTML=coverFallback({title:this.alt.replace('Cover of ','')})">`
  : coverFallback(b);

/* ---------- Sections: Islamic / Job preparation / General … (names are edited in Admin → লাইব্রেরির সেকশন) ---------- */
const DEFAULT_SECTIONS = [
  { key: 'islamic', name: 'ইসলামিক বই', albums: true },
  { key: 'job', name: 'চাকরির প্রস্তুতি', albums: false },
  { key: 'general', name: 'সাধারণ বই', albums: false }
];
let SECTIONS = null;
async function loadSections(force = false) {
  if (SECTIONS && !force) return SECTIONS;
  try {
    const { data } = await sb.from('site_settings').select('value').eq('key', 'sections').maybeSingle();
    const v = data && data.value;
    SECTIONS = Array.isArray(v) && v.length && v.every(x => x && x.key && x.name) ? v : DEFAULT_SECTIONS;
  } catch { SECTIONS = DEFAULT_SECTIONS; }
  return SECTIONS;
}
// a book/album whose section no longer exists falls into the first section, so nothing disappears
const secKey = x => { const k = (x && x.section) || 'islamic', S = SECTIONS || DEFAULT_SECTIONS; return S.some(s => s.key === k) ? k : S[0].key; };
const secCfg = key => (SECTIONS || DEFAULT_SECTIONS).find(s => s.key === key) || (SECTIONS || DEFAULT_SECTIONS)[0];

async function renderLibrary() {
  const v = $('#view');
  if (!sb) { v.innerHTML = pageHead('Library', 'Islamic books & biographies') + notConnectedBlock(); return; }
  v.innerHTML = pageHead('Library', 'বই ও সংকলন', isAdmin() ? `<a class="btn btn-gold btn-sm" href="#/admin">${icon('plus', 16)} Add</a>` : '') +
    `<div class="sec-tabs" id="secTabs"></div>
     <div class="search-box">${icon('search', 18)}<input id="bq" type="search" placeholder="বইয়ের নাম, লেখক বা বিষয় খুঁজুন…" autocomplete="off"></div>
     <div id="bGrid">${loadingBlock('Loading books…')}</div>`;
  let books;
  try { books = await loadBooks(true); await loadSections(true); }
  catch (e) { $('#bGrid').innerHTML = errorBlock('Could not load the library', friendlyErr(e)); return; }
  if (!books.length) {
    $('#bGrid').innerHTML = `<div class="card notice"><h3>The library is empty</h3><p>${isAdmin() ? 'Open the admin panel to add your first book.' : 'Books will appear here soon, in shaa Allah.'}</p></div>`;
    return;
  }
  const albums = await loadAlbums(true), S = SECTIONS;
  let sec = store.get('libSec'); if (!S.some(x => x.key === sec)) sec = S[0].key;
  let q = '';
  const bookCount = id => books.filter(b => b.album_id === id).length;
  const drawTabs = () => {
    $('#secTabs').innerHTML = S.map(x => `<button type="button" class="sec-tab ${x.key === sec ? 'on' : ''}" data-s="${esc(x.key)}"><span>${esc(x.name)}</span><small>${books.filter(b => secKey(b) === x.key).length}</small></button>`).join('');
  };
  const card = b => `<a class="book" href="#/read/${esc(b.id)}">
        <div class="cover">${coverHtml(b)}</div>
        <div class="b-title">${esc(b.title)}</div>
        <div class="b-author">${esc(b.author || '')}</div>
        <div class="b-meta">${icon('eye', 14)} ${fmtNum(b.views)}</div>
      </a>`;
  const drawGrid = () => {
    const cfg = secCfg(sec), mine = books.filter(b => secKey(b) === sec);
    const match = b => !q || (b.title + ' ' + (b.author || '') + ' ' + (b.category || '')).toLowerCase().includes(q);
    const f = mine.filter(match);
    let html = '';
    if (cfg.albums !== false) {
      const searching = !!q, myAlbums = albums.filter(a => secKey(a) === sec), rest = f.filter(b => searching || !b.album_id);
      const al = !searching && myAlbums.length ? `<h3 class="sec-h">${icon('books', 18)} অ্যালবাম</h3><div class="books albums">${myAlbums.map(a => `
        <a class="book album" href="#/library/album/${esc(a.id)}">
          <div class="cover stack">${a.cover_url ? `<img loading="lazy" src="${esc(a.cover_url)}" alt="">` : albumCover(a, books)}</div>
          <div class="b-title">${esc(a.title)}</div>
          <div class="b-meta">${bookCount(a.id)} ${bookCount(a.id) === 1 ? 'book' : 'books'}</div>
        </a>`).join('')}</div>${rest.length ? `<h3 class="sec-h">${icon('book', 18)} অন্যান্য বই</h3>` : ''}` : '';
      html = al + (rest.length ? `<div class="books">${rest.map(card).join('')}</div>` : '');
    } else html = f.length ? `<div class="books">${f.map(card).join('')}</div>` : '';      // job / general: a plain list, no albums
    if (!html) {
      const other = q ? S.map(x => ({ x, n: books.filter(b => secKey(b) === x.key && x.key !== sec && match(b)).length })).filter(o => o.n) : [];
      html = `<p class="muted center pad">${mine.length ? 'এই সেকশনে কোনো বই মেলেনি।' : 'এই সেকশনে এখনো কোনো বই নেই।'}</p>` +
        (other.length ? `<p class="center small">অন্য সেকশনে আছে: ${other.map(o => `<a href="#" class="sec-jump" data-s="${esc(o.x.key)}">${esc(o.x.name)} (${o.n})</a>`).join(' · ')}</p>` : '');
    }
    $('#bGrid').innerHTML = html;
  };
  drawTabs(); drawGrid();
  $('#bq').oninput = e => { q = e.target.value.trim().toLowerCase(); drawGrid(); };
  const pick = k => { sec = k; store.set('libSec', k); drawTabs(); drawGrid(); };
  $('#secTabs').onclick = e => { const b = e.target.closest('.sec-tab'); if (b) pick(b.dataset.s); };
  $('#bGrid').onclick = e => { const a = e.target.closest('.sec-jump'); if (a) { e.preventDefault(); pick(a.dataset.s); } };
}

function albumCover(a, books) {
  const first = books.filter(b => b.album_id === a.id).sort(sortInAlbum).find(b => b.cover_url);
  return first ? `<img loading="lazy" src="${esc(first.cover_url)}" alt="">` : coverFallback(a);
}

async function renderAlbum(id) {
  const v = $('#view');
  if (!sb) { v.innerHTML = notConnectedBlock(); return; }
  v.innerHTML = loadingBlock('Opening album…');
  let books, albums;
  try { books = await loadBooks(true); albums = await loadAlbums(true); }
  catch (e) { v.innerHTML = errorBlock('Could not open album', friendlyErr(e)); return; }
  const a = albums.find(x => String(x.id) === String(id));
  if (!a) { v.innerHTML = errorBlock('Album not found', 'It may have been removed.') + `<p class="center"><a class="btn btn-green" href="#/library">Back to library</a></p>`; return; }
  let list = books.filter(b => b.album_id === a.id).sort(sortInAlbum);
  // Albums made from a Drive folder follow the folder live: deleted files disappear at once
  if (a.drive_folder && window.driveSync && typeof DRIVE_API_KEY !== 'undefined') {
    try {
      const files = await Promise.race([driveSync.driveList(a.drive_folder), new Promise((_, rj) => setTimeout(() => rj(new Error('t')), 8000))]);
      const ids = new Set(files.map(f => f.id)), fid = u => (String(u || '').match(/drive\/v3\/files\/([\w-]+)/) || [])[1];
      const gone = list.filter(b => fid(b.file_url) && !ids.has(fid(b.file_url)));
      list = list.filter(b => !fid(b.file_url) || ids.has(fid(b.file_url)));
      if (isAdmin() && gone.length) { await sb.from('books').delete().in('id', gone.map(b => b.id)); BOOKS = null; }
    } catch { /* offline or key problem: show what is saved */ }
  }
  v.innerHTML = `<div class="reader-head"><a class="icon-btn" href="#/library" aria-label="Back">${icon('left')}</a>
      <div class="rh-mid"><strong>${esc(a.title)}</strong><small>${list.length} ${list.length === 1 ? 'book' : 'books'}</small></div><button class="icon-btn" id="shBtn" type="button" aria-label="শেয়ার করুন"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg></button></div>
    ${typeof Pay !== 'undefined' && list.length && Pay.albumButtonHtml(a, list.length) ? `<div class="dl-row">${Pay.albumButtonHtml(a, list.length)}</div>` : ''}
    ${(() => { const w = list.find(b => b.about); return w ? aboutCard(w) : ''; })()}
    ${a.description ? `<p class="muted center pad">${esc(a.description)}</p>` : ''}
    ${list.length ? `<div class="alist">${list.map(b => `
      <a class="arow" href="#/read/${esc(b.id)}">
        <div class="cover sm">${coverHtml(b)}</div>
        <div class="a-mid"><strong>${esc(b.title)}</strong><small>${esc([bookTag(b), b.author].filter(Boolean).join(' · '))}</small></div>
        ${icon('right', 18)}
      </a>`).join('')}</div>` : '<div class="card notice"><p>This album has no books yet.</p></div>'}`;
  if (typeof Pay !== 'undefined') Pay.bindAlbum(a, list);
  $('#shBtn').onclick = () => shareItem(a.title, '#/library/album/' + a.id);
  window.scrollTo(0, 0);
}

function friendlyErr(e) {
  const m = (e && e.message) || String(e);
  if (/relation .* does not exist|schema cache/i.test(m)) return 'The database tables are missing. Run supabase_setup.sql in the Supabase SQL Editor first.';
  if (/permission denied/i.test(m)) return 'The database is missing access permissions. Run supabase_fix_permissions.sql in the Supabase SQL Editor once, then refresh.';
  if (/fetch|network/i.test(m)) return 'Network problem. Check your internet connection.';
  return m;
}

/* ---------- Reader ---------- */
/* Share a book or album: the link opens the very same one on this website. */
/* Paste your Cloudflare Worker address here (e.g. 'https://mrm-share.YOURNAME.workers.dev') so shared links show the cover photo. Empty = plain site links. */
const SHARE_BASE = '';
async function shareItem(title, hash) {
  let url = location.origin + location.pathname + hash;
  const mm = SHARE_BASE && hash.match(/^#\/(read|library\/album)\/(.+)$/);
  if (mm) url = SHARE_BASE.replace(/\/$/, '') + (mm[1] === 'read' ? '/b/' : '/a/') + mm[2];
  const text = title + ' — MRM Islamic Library';
  if (navigator.share) { try { await navigator.share({ title, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('লিংক কপি হয়েছে ✓ — যাকে খুশি পাঠান'); }
  catch { prompt('এই লিংকটি কপি করুন:', url); }
}

/* "বই সম্পর্কে" — the description (AI-written from Google, or the developer's own) shown above the reader */
function aboutCard(book) {
  let t = book.about, ai = book.about_ai;
  if (!t && book.album_id && Array.isArray(BOOKS)) { const sib = BOOKS.find(x => x.album_id === book.album_id && x.about); if (sib) { t = sib.about; ai = sib.about_ai; } }
  if (!t) return '';
  const rows = String(t).split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^(লেখক|বিবরণ|মূল বিষয়)\s*:\s*(.+)$/); return m ? `<p><b>${esc(m[1])}:</b> ${esc(m[2])}</p>` : `<p>${esc(l)}</p>`; }).join('');
  return `<details class="about-card card" open><summary>বই সম্পর্কে</summary>${rows}</details>`;
}

async function renderReader(id) {
  const v = $('#view');
  if (!sb) { v.innerHTML = notConnectedBlock(); return; }
  v.innerHTML = loadingBlock('Opening book…');
  let book;
  try {
    const { data: fresh } = await sb.from('books').select('*').eq('id', id).maybeSingle();   // always fresh, so a new price shows at once
    book = fresh;
    if (!book) { const books = await loadBooks(); book = books.find(b => String(b.id) === String(id)); }
    if (!book) { const { data, error } = await sb.from('books').select('*').eq('id', id).single(); if (error) throw error; book = data; }
  } catch (e) {
    const r = offReg.get()[id];
    if (r) book = { id, title: r.title, author: '', file_type: 'pdf', file_url: '' };
    else { v.innerHTML = errorBlock('Book not found', friendlyErr(e)) + `<p class="center"><a class="btn btn-green" href="#/library">Back to library</a></p>`; return; } }

  countBookView(book);
  let alb = null, albBooks = [];
  if (book.album_id && typeof Pay !== 'undefined') { try { alb = (await loadAlbums(true)).find(x => x.id === book.album_id); if (alb && +alb.price > 0) albBooks = (await loadBooks()).filter(x => x.album_id === alb.id); else alb = null; } catch { alb = null; } }
  v.innerHTML = `
    <div class="reader-head">
      <a class="icon-btn" href="${book.album_id ? '#/library/album/' + esc(book.album_id) : '#/library'}" aria-label="Back">${icon('left')}</a>
      <div class="rh-mid"><strong>${esc(book.title)}</strong><small>${esc(book.author || '')}${book.category ? ' · ' + esc(book.category) : ''}</small></div>
<button class="icon-btn" id="shBtn" type="button" aria-label="শেয়ার করুন"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg></button>
      ${offlineOk(book) ? `<button class="icon-btn off-btn" id="offBtn" type="button">${icon('download', 18)}<span>Read offline</span></button>` : ''}
    </div>
    ${typeof Pay !== 'undefined' && (Pay.buttonHtml(book) || alb) ? `<div class="dl-row">${Pay.buttonHtml(book)}${alb ? Pay.albumButtonHtml(alb, albBooks.length) : ''}<small>${book.free_download ? 'এই বইটি ফ্রিতে ডাউনলোড করা যায়' : 'পড়া সম্পূর্ণ বিনামূল্যে — ডাউনলোডের জন্য পেমেন্ট লাগে'}</small></div>` : ''}
    ${aboutCard(book)}
    <div id="rBody">${loadingBlock('Loading…')}</div>`;
  const host = $('#rBody');
  bindOffline(book);
  if (typeof Pay !== 'undefined') { Pay.bindButton(book); if (alb) Pay.bindAlbum(alb, albBooks); }
  $('#shBtn').onclick = () => shareItem(book.title, '#/read/' + book.id);
  try {
    const did = driveApiId(book.file_url) || driveId(book.file_url), hasKey = typeof driveReadKeys === 'function' && driveReadKeys().length;
    if ((book.file_type === 'drive' || book.file_type === 'pdf') && did && (hasKey || await offlineHas(book.id))) {   // Drive books are read inside the site; the key with room left is used
      try { await mountPdf(book, host); }
      catch { mountDrive({ ...book, file_url: `https://drive.google.com/file/d/${did}/view` }, host); }
    }
    else if (book.file_type === 'pdf') await mountPdf(book, host);
    else if (book.file_type === 'txt') await mountText(book, host);
    else if (book.file_type === 'drive' || did) mountDrive(book, host);
    else mountOpen(book, host);
  } catch (e) {
    host.innerHTML = `<div class="card notice"><h3>Could not display inside the app</h3><p>${esc(friendlyErr(e))}</p>
      <p>The website that hosts this file may block in-app reading. You can still open it directly.</p>
      <a class="btn btn-gold" href="${esc(safeUrl(book.file_url))}" target="_blank" rel="noopener">${icon('external', 16)} Open the book</a></div>`;
  }
}

async function countBookView(book) {
  try {
    if (!sb || isAdmin()) return;
    const k = 'bv_' + book.id;
    if (sstore.get(k)) return;
    sstore.set(k, '1');
    await sb.rpc('add_book_view', { book: book.id });
    book.views = (book.views || 0) + 1;
  } catch { /* ignore */ }
}

const dlUrl = b => { const d = driveId(b.file_url); return safeUrl(d ? driveDownload(d) : b.file_url); };
function mountDrive(book, host) {
  const id = driveId(book.file_url);
  if (!id) return mountOpen(book, host);
  host.innerHTML = `<div class="drive-wrap"><iframe class="drive-frame" src="${esc(drivePreview(id))}" allow="autoplay" loading="lazy" title="${esc(book.title)}"></iframe></div>`;
}

function mountOpen(book, host) {
  host.innerHTML = `<div class="card center open-card">
    <div class="cover big">${coverHtml(book)}</div>
    <h3>${esc(book.title)}</h3><p class="muted">${esc(book.author || '')}</p>
    <a class="btn btn-gold" href="${esc(safeUrl(book.file_url))}" target="_blank" rel="noopener">${icon('external', 16)} ${book.file_type === 'link' ? 'Open link' : 'Open / download'}</a></div>`;
}

async function mountText(book, host) {
  const r = await fetch(book.file_url);
  if (!r.ok) throw new Error('File could not be loaded (' + r.status + ').');
  const text = await r.text();
  let size = store.get('txtSize') || 19;
  host.innerHTML = `<div class="text-tools"><button class="icon-btn say" id="tSay" aria-label="Listen">${icon('volume', 18)}</button><button class="icon-btn" id="tM">${icon('minus', 16)}</button><span>Aa</span><button class="icon-btn" id="tP">${icon('plus', 16)}</button></div>
    <article class="text-reader" id="txt" style="font-size:${size}px"></article>`;
  $('#txt').textContent = text;
  $('#tSay').onclick = e => Speech.say(text, /[\u0980-\u09FF]/.test(text.slice(0, 400)) ? 'bn-BD' : 'en-US', e.currentTarget);
  const set = d => { size = Math.min(34, Math.max(14, size + d)); $('#txt').style.fontSize = size + 'px'; store.set('txtSize', size); };
  $('#tM').onclick = () => set(-2); $('#tP').onclick = () => set(2);
  const key = 'scroll_' + book.id, y = store.get(key);
  if (y) setTimeout(() => window.scrollTo(0, y), 50);
  const sv = () => store.set(key, window.scrollY);
  window.addEventListener('scroll', sv, { passive: true }); onLeave(() => window.removeEventListener('scroll', sv));
}

async function mountPdf(book, host) {
  if (!window.pdfjsLib) throw new Error('The PDF viewer could not be loaded. Check your internet connection.');
  pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  const pdf = await openPdfDoc(book);
  const key = 'pg_' + book.id;
  const lo = Math.min(pdf.numPages, Math.max(1, book.page_from || 1)), hi = Math.min(pdf.numPages, Math.max(lo, book.page_to || pdf.numPages));
  const sec = !!book.page_from;
  let page = Math.min(hi, Math.max(lo, store.get(key) || lo)), zoom = 1, token = 0, cur = null;
  host.innerHTML = `
    <div class="pdf-bar">
      <button class="icon-btn" id="pPrev" aria-label="Previous page">${icon('left')}</button>
      <span class="pg"><input id="pNo" type="number" min="${lo}" max="${hi}" value="${page}"> / ${hi}</span>
      <button class="icon-btn" id="pNext" aria-label="Next page">${icon('right')}</button>
      <span class="sp"></span>
      <button class="icon-btn" id="zM" aria-label="Zoom out">${icon('minus', 16)}</button>
      <button class="icon-btn" id="zP" aria-label="Zoom in">${icon('plus', 16)}</button>
    </div>
    <div class="pdf-stage" id="stage"><canvas id="cv"></canvas></div>`;
  const stage = $('#stage'), cv = $('#cv'), ctx = cv.getContext('2d');
  async function draw() {
    const my = ++token;
    if (cur) { try { cur.cancel(); await cur.promise; } catch { /* cancelled */ } }
    if (my !== token) return;
    const pg = await pdf.getPage(page);
    if (my !== token) return;
    const w = Math.max(200, stage.clientWidth - 4);
    const base = pg.getViewport({ scale: 1 });
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const vp = pg.getViewport({ scale: (w / base.width) * zoom * dpr });
    cv.width = vp.width; cv.height = vp.height;
    cv.style.width = (vp.width / dpr) + 'px'; cv.style.height = (vp.height / dpr) + 'px';
    cur = pg.render({ canvasContext: ctx, viewport: vp });
    try { await cur.promise; } catch (e) { if (!e || e.name !== 'RenderingCancelledException') throw e; }
    $('#pNo').value = page; store.set(key, page);
  }
  const go = p => { p = Math.min(hi, Math.max(lo, p | 0)); if (p === page) return; page = p; draw(); stage.scrollTop = 0; window.scrollTo(0, 0); };
  $('#pPrev').onclick = () => go(page - 1); $('#pNext').onclick = () => go(page + 1);
  $('#pNo').onchange = e => go(+e.target.value || lo);
  $('#zP').onclick = () => { zoom = Math.min(3, zoom + 0.25); draw(); };
  $('#zM').onclick = () => { zoom = Math.max(0.5, zoom - 0.25); draw(); };
  const key2 = e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowRight') go(page + 1); if (e.key === 'ArrowLeft') go(page - 1); };
  document.addEventListener('keydown', key2); onLeave(() => document.removeEventListener('keydown', key2));
  let sx = null;
  stage.addEventListener('touchstart', e => { sx = zoom === 1 && e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  stage.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 70) go(page + (dx < 0 ? 1 : -1)); sx = null; });
  let rt; const onR = () => { clearTimeout(rt); rt = setTimeout(draw, 200); };
  window.addEventListener('resize', onR); onLeave(() => { window.removeEventListener('resize', onR); token++; try { cur && cur.cancel(); pdf.destroy(); } catch { /* ignore */ } });
  await draw();
}


/* ---------- Offline reading: the PDF is saved on the phone and opens without internet ---------- */
const OFF_CACHE = 'mrm-books-v1';
const offReg = {
  get() { try { return JSON.parse(localStorage.getItem('offBooks') || '{}') || {}; } catch { return {}; } },
  set(o) { try { localStorage.setItem('offBooks', JSON.stringify(o)); } catch { /* ignore */ } }
};
const offReq = id => new Request(location.origin + '/__offline__/' + encodeURIComponent(id));
const offlineOk = b => !!(window.caches && (b.file_type === 'pdf' || ((driveApiId(b.file_url) || driveId(b.file_url)) && b.file_type === 'drive')) && (b.file_url || offReg.get()[b.id]));
async function offlineHas(id) { try { return !!offReg.get()[id] && !!(await (await caches.open(OFF_CACHE)).match(offReq(id))); } catch { return false; } }
async function offlineGet(id) {
  try { if (!offReg.get()[id]) return null; const r = await (await caches.open(OFF_CACHE)).match(offReq(id)); return r ? await r.arrayBuffer() : null; } catch { return null; }
}
function pdfSources(book) {
  const did = driveApiId(book.file_url) || driveId(book.file_url);
  return did && typeof driveReadKeys === 'function' ? driveReadKeys().map(k => driveReadUrl(did, k)) : [book.file_url];
}
async function openPdfDoc(book) {
  const data = await offlineGet(book.id);
  if (data) return pdfjsLib.getDocument({ data }).promise;
  let last;
  for (const url of pdfSources(book)) { try { return await pdfjsLib.getDocument({ url }).promise; } catch (e) { last = e; } }
  throw last || new Error('The book could not be opened.');
}
async function offlineSave(book, onProgress) {
  let res, last;
  for (const url of pdfSources(book)) { try { const r = await fetch(url); if (r.ok) { res = r; break; } last = new Error('HTTP ' + r.status); } catch (e) { last = e; } }
  if (!res) throw last || new Error('Download failed');
  const total = +res.headers.get('content-length') || 0, chunks = []; let got = 0;
  if (res.body && res.body.getReader) {
    const rd = res.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); got += value.length; if (total) onProgress(Math.round(got / total * 100)); }
  } else { const b = await res.arrayBuffer(); chunks.push(new Uint8Array(b)); got = b.byteLength; }
  const blob = new Blob(chunks, { type: 'application/pdf' });
  await (await caches.open(OFF_CACHE)).put(offReq(book.id), new Response(blob, { headers: { 'content-type': 'application/pdf' } }));
  const reg = offReg.get(); reg[book.id] = { title: book.title, size: blob.size, at: Date.now() }; offReg.set(reg);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* ignore */ }
}
async function offlineRemove(id) {
  try { await (await caches.open(OFF_CACHE)).delete(offReq(id)); } catch { /* ignore */ }
  const reg = offReg.get(); delete reg[id]; offReg.set(reg);
}
function bindOffline(book) {
  const btn = $('#offBtn'); if (!btn) return;
  const label = t => { btn.querySelector('span').textContent = t; };
  const refresh = async () => { const has = await offlineHas(book.id); btn.classList.toggle('on', has); label(has ? 'Saved offline ✓' : 'Read offline'); return has; };
  refresh();
  btn.onclick = async () => {
    if (btn.disabled) return;
    if (await offlineHas(book.id)) { if (confirm('Remove this book from this phone?')) { await offlineRemove(book.id); refresh(); toast('Removed from this phone'); } return; }
    btn.disabled = true; label('Saving…');
    try { await offlineSave(book, p => label('Saving ' + p + '%')); toast('Saved — you can read it without internet ✓'); }
    catch (e) { toast('Could not save: ' + ((e && e.message) || 'network problem'), 5000); }
    btn.disabled = false; refresh();
  };
}
async function renderOffline() {
  const v = $('#view'), reg = offReg.get(), ids = Object.keys(reg);
  const mb = n => (n / 1048576).toFixed(1) + ' MB';
  v.innerHTML = `<div class="reader-head"><a class="icon-btn" href="#/home" aria-label="Back">${icon('left')}</a>
    <div class="rh-mid"><strong>Offline books</strong><small>Books saved on this phone</small></div></div>
    ${ids.length ? `<div class="alist">${ids.map(id => `
      <div class="arow off-row"><a class="a-mid" href="#/read/${esc(id)}"><strong>${esc(reg[id].title)}</strong><small>${mb(reg[id].size || 0)}</small></a>
      <button class="btn btn-sm off-del" data-id="${esc(id)}" type="button">Remove</button></div>`).join('')}</div>`
      : '<div class="card notice"><p>No saved books yet. Open a book and press “Read offline”.</p></div>'}`;
  v.querySelectorAll('.off-del').forEach(b => { b.onclick = async () => { await offlineRemove(b.dataset.id); renderOffline(); }; });
}
