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

const coverFallback = b => `<div class="cover-fb"><span>${esc(b.title)}</span></div>`;
const coverHtml = b => b.cover_url
  ? `<img loading="lazy" src="${esc(b.cover_url)}" alt="Cover of ${esc(b.title)}" onerror="this.outerHTML=coverFallback({title:this.alt.replace('Cover of ','')})">`
  : coverFallback(b);

async function renderLibrary() {
  const v = $('#view');
  if (!sb) { v.innerHTML = pageHead('Library', 'Islamic books & biographies') + notConnectedBlock(); return; }
  v.innerHTML = pageHead('Library', 'Islamic books & biographies', isAdmin() ? `<a class="btn btn-gold btn-sm" href="#/admin">${icon('plus', 16)} Add</a>` : '') +
    `<div class="search-box">${icon('search', 18)}<input id="bq" type="search" placeholder="Search title, author or category…" autocomplete="off"></div>
     <div class="chips" id="chips"></div><div id="bGrid">${loadingBlock('Loading books…')}</div>`;
  let books;
  try { books = await loadBooks(true); }
  catch (e) { $('#bGrid').innerHTML = errorBlock('Could not load the library', friendlyErr(e)); return; }
  if (!books.length) {
    $('#bGrid').innerHTML = `<div class="card notice"><h3>The library is empty</h3><p>${isAdmin() ? 'Open the admin panel to add your first book.' : 'Books will appear here soon, in shaa Allah.'}</p></div>`;
    return;
  }
  let q = '', cat = 'All';
  const cats = ['All', ...new Set(books.map(b => b.category || 'General'))];
  const drawChips = () => { $('#chips').innerHTML = cats.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join(''); };
  const drawGrid = () => {
    const f = books.filter(b => (cat === 'All' || (b.category || 'General') === cat) &&
      (!q || (b.title + ' ' + (b.author || '') + ' ' + (b.category || '')).toLowerCase().includes(q)));
    $('#bGrid').innerHTML = f.length ? `<div class="books">${f.map(b => `
      <a class="book" href="#/read/${esc(b.id)}">
        <div class="cover">${coverHtml(b)}</div>
        <div class="b-title">${esc(b.title)}</div>
        <div class="b-author">${esc(b.author || '')}</div>
        <div class="b-meta">${icon('eye', 14)} ${fmtNum(b.views)}</div>
      </a>`).join('')}</div>` : '<p class="muted center pad">No books match your search.</p>';
  };
  drawChips(); drawGrid();
  $('#bq').oninput = e => { q = e.target.value.trim().toLowerCase(); drawGrid(); };
  $('#chips').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; cat = b.dataset.c; drawChips(); drawGrid(); };
}

function friendlyErr(e) {
  const m = (e && e.message) || String(e);
  if (/relation .* does not exist|schema cache/i.test(m)) return 'The database tables are missing. Run supabase_setup.sql in the Supabase SQL Editor first.';
  if (/permission denied/i.test(m)) return 'The database is missing access permissions. Run supabase_fix_permissions.sql in the Supabase SQL Editor once, then refresh.';
  if (/fetch|network/i.test(m)) return 'Network problem. Check your internet connection.';
  return m;
}

/* ---------- Reader ---------- */
async function renderReader(id) {
  const v = $('#view');
  if (!sb) { v.innerHTML = notConnectedBlock(); return; }
  v.innerHTML = loadingBlock('Opening book…');
  let book;
  try {
    const books = await loadBooks();
    book = books.find(b => String(b.id) === String(id));
    if (!book) { const { data, error } = await sb.from('books').select('*').eq('id', id).single(); if (error) throw error; book = data; }
  } catch (e) { v.innerHTML = errorBlock('Book not found', friendlyErr(e)) + `<p class="center"><a class="btn btn-green" href="#/library">Back to library</a></p>`; return; }

  countBookView(book);
  v.innerHTML = `
    <div class="reader-head">
      <a class="icon-btn" href="#/library" aria-label="Back">${icon('left')}</a>
      <div class="rh-mid"><strong>${esc(book.title)}</strong><small>${esc(book.author || '')}${book.category ? ' · ' + esc(book.category) : ''}</small></div>
      <a class="icon-btn" href="${esc(safeUrl(book.file_url))}" target="_blank" rel="noopener" download aria-label="Download / open original">${icon('download')}</a>
    </div>
    <div id="rBody">${loadingBlock('Loading…')}</div>`;
  const host = $('#rBody');
  try {
    if (book.file_type === 'pdf') await mountPdf(book, host);
    else if (book.file_type === 'txt') await mountText(book, host);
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
  host.innerHTML = `<div class="text-tools"><button class="icon-btn" id="tM">${icon('minus', 16)}</button><span>Aa</span><button class="icon-btn" id="tP">${icon('plus', 16)}</button></div>
    <article class="text-reader" id="txt" style="font-size:${size}px"></article>`;
  $('#txt').textContent = text;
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
  const pdf = await pdfjsLib.getDocument({ url: book.file_url }).promise;
  const key = 'pg_' + book.id;
  let page = Math.min(pdf.numPages, Math.max(1, store.get(key) || 1)), zoom = 1, token = 0, cur = null;
  host.innerHTML = `
    <div class="pdf-bar">
      <button class="icon-btn" id="pPrev" aria-label="Previous page">${icon('left')}</button>
      <span class="pg"><input id="pNo" type="number" min="1" max="${pdf.numPages}" value="${page}"> / ${pdf.numPages}</span>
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
  const go = p => { p = Math.min(pdf.numPages, Math.max(1, p | 0)); if (p === page) return; page = p; draw(); stage.scrollTop = 0; window.scrollTo(0, 0); };
  $('#pPrev').onclick = () => go(page - 1); $('#pNext').onclick = () => go(page + 1);
  $('#pNo').onchange = e => go(+e.target.value || 1);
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
