/* Developer admin panel: stats, add books (link or file), covers, edit, delete */
const ADMIN = { mode: 'upload' };

/* ---------- helpers ---------- */
const extOf = s => { const m = String(s).split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i); return m ? m[1].toLowerCase() : ''; };
function typeFromName(name, fallback) {
  const e = extOf(name);
  if (e === 'pdf') return 'pdf';
  if (e === 'txt' || e === 'md') return 'txt';
  if (e === 'epub' || e === 'doc' || e === 'docx') return 'file';
  return fallback;
}
const MIME = { pdf: 'application/pdf', txt: 'text/plain; charset=utf-8', file: 'application/octet-stream' };
const safeName = n => n.normalize('NFKD').replace(/[^\w.\-]+/g, '_').replace(/_+/g, '_').slice(-80);
const titleFromName = n => decodeURIComponent(n.replace(/\.[a-z0-9]+$/i, '')).replace(/[_\-+]+/g, ' ').replace(/\s+/g, ' ').trim();
function titleFromUrl(u) {
  try {
    const x = new URL(u); const last = decodeURIComponent(x.pathname.split('/').filter(Boolean).pop() || '');
    return titleFromName(last) || x.hostname.replace(/^www\./, '');
  } catch { return 'Untitled book'; }
}
const bucket = () => sb.storage.from(CONFIG.STORAGE_BUCKET);
async function uploadTo(path, blob, type) {
  const { error } = await bucket().upload(path, blob, { contentType: type || 'application/octet-stream', cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return bucket().getPublicUrl(path).data.publicUrl;
}

/* ---------- cover generation ---------- */
function star8(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * i / 8 - Math.PI / 2, rr = i % 2 ? r * 0.62 : r;
    const x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function wrapLines(ctx, text, maxW) {
  const words = text.split(/\s+/).filter(Boolean), lines = []; let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}
async function generateCover(title, author) {
  const W = 600, H = 840, c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  try { await Promise.all([document.fonts.load('700 54px "Cormorant Garamond"'), document.fonts.load('700 54px "Noto Serif Bengali"', title), document.fonts.load('600 28px "Poppins"')]); } catch { /* ignore */ }
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0f7a55'); g.addColorStop(1, '#063d2a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(230,198,90,.16)'; ctx.lineWidth = 1.5;
  for (let y = 40; y < H; y += 80) for (let x = ((y / 80) % 2) * 40 + 40; x < W; x += 80) { star8(ctx, x, y, 24); ctx.stroke(); }
  ctx.strokeStyle = '#e6c65a'; ctx.lineWidth = 7; ctx.strokeRect(26, 26, W - 52, H - 52);
  ctx.lineWidth = 2; ctx.strokeRect(44, 44, W - 88, H - 88);
  ctx.fillStyle = 'rgba(6,61,42,.88)'; ctx.fillRect(70, 190, W - 140, 400);
  ctx.strokeStyle = '#e6c65a'; ctx.lineWidth = 1.5; ctx.strokeRect(70, 190, W - 140, 400);
  const sg = ctx.createLinearGradient(0, 90, 0, 170); sg.addColorStop(0, '#f6ecc4'); sg.addColorStop(1, '#c9a227');
  ctx.fillStyle = sg; star8(ctx, W / 2, 128, 46); ctx.fill();
  ctx.fillStyle = '#063d2a'; star8(ctx, W / 2, 128, 18); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f6ecc4';
  const fam = '"Cormorant Garamond","Noto Serif Bengali",serif';
  let size = 58, lines;
  do { ctx.font = `700 ${size}px ${fam}`; lines = wrapLines(ctx, title, W - 190); size -= 3; }
  while ((lines.length > 6 || lines.length * size * 1.25 > 330) && size > 22);
  const lh = (size + 3) * 1.22, y0 = 390 - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + i * lh));
  ctx.fillStyle = '#e6c65a'; ctx.fillRect(W / 2 - 60, 620, 120, 3);
  ctx.font = `600 28px "Poppins","Noto Sans Bengali",sans-serif`; ctx.fillStyle = '#ffffff';
  if (author) wrapLines(ctx, author, W - 140).slice(0, 2).forEach((l, i) => ctx.fillText(l, W / 2, 675 + i * 36));
  ctx.font = '500 20px "Poppins",sans-serif'; ctx.fillStyle = '#e6c65a'; ctx.fillText('MRM ISLAMIC LIBRARY', W / 2, H - 72);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.86));
}
async function pdfCover(source) {
  if (!window.pdfjsLib) throw new Error('pdf.js missing');
  pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  const pdf = await pdfjsLib.getDocument(source).promise;
  const pg = await pdf.getPage(1), base = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 600 / base.width });
  const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await pg.render({ canvasContext: ctx, viewport: vp }).promise;
  try { pdf.destroy(); } catch { /* ignore */ }
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
}

/* ---------- panel ---------- */
async function renderAdmin() {
  const v = $('#view');
  if (!sb) { v.innerHTML = pageHead('Admin') + notConnectedBlock(); return; }
  if (!isAdmin()) {
    v.innerHTML = pageHead('Admin panel') + `<div class="card notice center"><h3>Developer access only</h3>
      <p>Please sign in with the developer account.</p><button class="btn btn-gold" id="goLogin">${icon('shield', 16)} Sign in</button></div>`;
    $('#goLogin').onclick = () => showLogin(); return;
  }
  v.innerHTML = pageHead('Admin panel', 'Signed in as ' + SESSION.user.email) + loadingBlock('Loading dashboard…');
  let books, albums = [], views = 0, users = null, recent = [];
  try {
    books = await loadBooks(true); albums = await loadAlbums(true);
    const r = await sb.from('site_stats').select('total_views').eq('id', 1).maybeSingle();
    views = r.data ? Number(r.data.total_views) || 0 : 0;
    try {
      const c = await sb.from('profiles').select('id', { count: 'exact', head: true });
      if (!c.error) users = c.count;
      const u = await sb.from('profiles').select('email,created_at').order('created_at', { ascending: false }).limit(8);
      if (!u.error) recent = u.data || [];
    } catch { /* profiles table not created yet */ }
  } catch (e) { v.innerHTML = pageHead('Admin panel') + errorBlock('Could not load data', friendlyErr(e)); return; }

  const limit = CONFIG.STORAGE_LIMIT_GB * 1024 ** 3;
  const used = books.reduce((s, b) => s + (Number(b.file_size) || 0) + (Number(b.cover_size) || 0), 0);
  const free = Math.max(0, limit - used), pct = Math.min(100, used / limit * 100);
  const bookViews = books.reduce((s, b) => s + (Number(b.views) || 0), 0);
  const ranked = [...books].sort((a, b) => (b.views || 0) - (a.views || 0));
  const maxV = Math.max(1, ...ranked.map(b => b.views || 0));
  const cats = [...new Set(books.map(b => b.category || 'General'))];

  v.innerHTML = pageHead('Admin panel', 'Signed in as ' + SESSION.user.email, `<button class="btn btn-ghost btn-sm" id="aOut2">${icon('logout', 16)} Sign out</button>`) + `
    <div class="stat-grid">
      <div class="stat"><span class="st-ic">${icon('database', 20)}</span><b>${fmtBytes(used)}</b><small>Storage used</small></div>
      <div class="stat"><span class="st-ic">${icon('database', 20)}</span><b>${fmtBytes(free)}</b><small>Storage free</small></div>
      <div class="stat"><span class="st-ic">${icon('eye', 20)}</span><b>${fmtNum(views)}</b><small>Website visits</small></div>
      <div class="stat"><span class="st-ic">${icon('user', 20)}</span><b>${users === null ? '—' : fmtNum(users)}</b><small>Registered users</small></div>
      <div class="stat"><span class="st-ic">${icon('books', 20)}</span><b>${fmtNum(books.length)}</b><small>Books</small></div>
      <div class="stat"><span class="st-ic">${icon('chart', 20)}</span><b>${fmtNum(bookViews)}</b><small>Book reads</small></div>
    </div>
    <div class="card">
      <div class="bar-head"><strong>Storage</strong><span>${(used / 1024 ** 3).toFixed(2)} GB of ${CONFIG.STORAGE_LIMIT_GB} GB (${pct.toFixed(1)}%)</span></div>
      <div class="progress ${pct > 85 ? 'warn' : ''}"><i style="width:${pct}%"></i></div>
      <p class="muted small">Calculated from the files you uploaded here. Change the limit in <code>js/config.js</code> if you upgrade your Supabase plan. Books added only by link use no storage.</p>
    </div>

    <div class="card">
      <h3 class="card-title">Fix old Google Drive books</h3>
      <p class="muted small">Books added earlier by Drive link show “Open link”. This converts them so they are read inside the site, and makes their cover from the first page.</p>
      <button class="btn btn-gold btn-block" id="dvFix" type="button">Convert Drive books now</button><p class="small muted" id="dvStatus"></p>
    </div>

    <div class="card" id="rmAdmin">
      <h3 class="card-title">Ramadan mode</h3>
      <label class="toggle"><input type="checkbox" id="rmOn"><i></i><span>Ramadan mode on (Sehri alarm + Sehri/Iftar times for everyone)</span></label>
      <div class="row2"><label class="field"><span>First day (optional)</span><input type="date" id="rmStart"></label>
        <label class="field"><span>Last day (optional)</span><input type="date" id="rmEnd"></label></div>
      <label class="field"><span>Sehri alarm: minutes before Fajr</span><input type="number" id="rmMin" min="5" max="120"></label>
      <button class="btn btn-gold" id="rmSave">Save Ramadan settings</button>
      <p class="muted small">Needs <code>supabase_update_v4.sql</code> run once. With dates set, the alarm runs automatically only from the first to the last day.</p>
    </div>

    <div class="card">
      <h3 class="card-title">${icon('user', 18)} Recent sign-ups</h3>
      ${users === null ? '<p class="muted small">Run <code>supabase_update_v2.sql</code> in Supabase to see registered users here.</p>'
        : recent.length ? recent.map(u => `<div class="vrow urow"><span class="vt">${esc(u.email)}</span><span class="muted small">${esc(new Date(u.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }))}</span></div>`).join('')
        : '<p class="muted small">No users yet.</p>'}
    </div>

    <div class="card">
      <h3 class="card-title">${icon('books', 18)} Albums <small class="muted">(a series, e.g. “Hadith books” or “Prophets”)</small></h3>
      ${albums.length ? albums.map(a => `<div class="vrow urow"><span class="vt">${esc(a.title)}</span><span class="muted small">${books.filter(b => b.album_id === a.id).length} books</span>
        <button class="icon-btn" data-al="ren" data-id="${esc(a.id)}" aria-label="Rename">${icon('edit', 16)}</button><button class="icon-btn danger" data-al="del" data-id="${esc(a.id)}" aria-label="Delete album">${icon('trash', 16)}</button></div>`).join('') : '<p class="muted small">No albums yet. Create the first one below. <b>If this shows an error, run <code>supabase_update_v3.sql</code> once.</b></p>'}
      <div class="two"><label class="field"><span>New album name</span><input id="alTitle" placeholder="e.g. Hadith"></label>
        <label class="field"><span>Short note (optional)</span><input id="alDesc" placeholder="e.g. All volumes"></label></div>
      <button class="btn btn-gold btn-block" id="alGo" type="button">${icon('plus', 18)} Create album</button>
    </div>

    <div class="card">
      <h3 class="card-title">${icon('books', 18)} Album from a Google Drive folder</h3>
      <p class="muted small">Put all volumes (PDF) of a book in one Drive folder, set the folder to “Anyone with the link – Viewer”, paste the link here. Every PDF becomes a volume in a new album, with its first page as the cover. People read it inside the site.</p>
      <label class="field"><span>Drive folder link</span><input id="dfUrl" placeholder="https://drive.google.com/drive/folders/…"></label>
      <div class="two"><label class="field"><span>Album name (optional)</span><input id="dfTitle" placeholder="uses the folder name"></label>
        <label class="field"><span>Category</span><input id="dfCat" placeholder="e.g. Hadith"></label></div>
      <label class="field"><span>Author (optional)</span><input id="dfAuthor"></label>
      <button class="btn btn-gold btn-block" id="dfGo" type="button">${icon('plus', 18)} Import folder</button>
      <p class="small muted" id="dfStatus"></p>
    </div>

    <div class="card">
      <h3 class="card-title">${icon('book', 18)} Split one PDF into sections</h3>
      <p class="muted small">Make separate entries (e.g. one per prophet) from a single PDF — no extra storage used. Each line: <b>Name | first page | last page</b>.</p>
      <label class="field"><span>Book (PDF)</span><select id="secParent">${books.filter(b => b.file_type === 'pdf' && !b.page_from).map(b => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}</select></label>
      <div class="two"><label class="field"><span>Put into album</span><select id="secAlbum"><option value="">— none —</option>${albums.map(a => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}</select></label>
        <label class="field"><span>Category</span><input id="secCat" value="Prophets"></label></div>
      <div class="seg"><button type="button" class="seg-b" data-pre="1">Prophets · Part 1</button><button type="button" class="seg-b" data-pre="2">Prophets · Part 2</button></div>
      <label class="field"><span>Sections</span><textarea id="secLines" rows="8" placeholder="Name | 12 | 50"></textarea></label>
      <button class="btn btn-green btn-block" id="secGo" type="button">${icon('plus', 18)} Create sections</button>
      <p class="muted small" id="secStatus" role="status"></p>
    </div>

    <div class="card">
      <h3 class="card-title">${icon('plus', 18)} Add a book</h3>
      <div class="seg"><button class="seg-b ${ADMIN.mode === 'upload' ? 'on' : ''}" data-m="upload">${icon('upload', 16)} Upload file</button>
        <button class="seg-b ${ADMIN.mode === 'link' ? 'on' : ''}" data-m="link">${icon('link', 16)} From link</button></div>
      <form id="addForm" autocomplete="off">
        <div id="srcUpload" ${ADMIN.mode === 'upload' ? '' : 'hidden'}>
          <label class="field"><span>PDF or text file</span><input type="file" id="fFile" accept=".pdf,.txt,.md,.epub,.doc,.docx,application/pdf,text/plain"></label>
        </div>
        <div id="srcLink" ${ADMIN.mode === 'link' ? '' : 'hidden'}>
          <label class="field"><span>Book link <small class="muted">(Google Drive “Anyone with the link” works too)</small></span><input type="url" id="fUrl" placeholder="https://…/book.pdf"></label>
          <label class="check"><input type="checkbox" id="fCopy"> <span>Save a copy in my storage <small class="muted">(only works if the other website allows copying)</small></span></label>
        </div>
        <label class="field"><span>Title <small class="muted">(leave empty to detect automatically)</small></span><input type="text" id="fTitle" placeholder="e.g. Bangla Behesti Zewar — Part 1"></label>
        <div class="two">
          <label class="field"><span>Author</span><input type="text" id="fAuthor" placeholder="Author name"></label>
          <label class="field"><span>Category</span><input type="text" id="fCat" list="catList" placeholder="Seerah, Hadith, Fiqh…" value="General"><datalist id="catList">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
        </div>
        <div class="two"><label class="field"><span>Album <small class="muted">(optional)</small></span><select id="fAlbum"><option value="">— none —</option>${albums.map(a => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}</select></label>
          <label class="field"><span>Volume no. <small class="muted">(optional)</small></span><input type="number" id="fVol" min="1" placeholder="1"></label></div>
        <label class="field"><span>Cover photo <small class="muted">(optional — made automatically if empty)</small></span><input type="file" id="fCover" accept="image/*"></label>
        <button class="btn btn-green btn-block" id="fGo" type="submit">${icon('plus', 18)} Add book</button>
        <p class="muted small" id="fStatus" role="status"></p>
      </form>
    </div>

    <div class="card">
      <h3 class="card-title">${icon('chart', 18)} Views per book</h3>
      ${ranked.length ? ranked.map(b => `<div class="vrow"><span class="vt">${esc(b.title)}</span>
        <span class="vbar"><i style="width:${(b.views || 0) / maxV * 100}%"></i></span><b>${fmtNum(b.views)}</b></div>`).join('') : '<p class="muted">No books yet.</p>'}
    </div>

    <div class="card">
      <h3 class="card-title">${icon('books', 18)} Manage books <small class="muted">(${books.length})</small></h3>
      ${books.length ? `<div class="bulk"><label class="toggle"><input type="checkbox" id="bkAll"><i></i><span>Select all</span></label>
        <select id="bkAlbum"><option value="">Select by album…</option>${albums.map(a => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}</select>
        <button class="btn btn-sm danger-btn" id="bkDel" type="button" disabled>${icon('trash', 16)} Delete selected (<span id="bkN">0</span>)</button></div>` : ''}
      ${books.length ? books.map(b => `<div class="mrow" data-id="${esc(b.id)}">
        <label class="m-chk"><input type="checkbox" class="bk-sel" value="${esc(b.id)}" aria-label="Select"></label>
        <div class="m-cover"><div class="cover">${coverHtml(b)}</div></div>
        <div class="m-mid"><strong>${esc(b.title)}</strong><small>${esc(b.author || '—')} · ${esc(b.category || 'General')}</small>
          <small>${esc((b.file_type || '').toUpperCase())}${b.page_from ? ' · pages ' + b.page_from + '–' + b.page_to : ''}${b.album_id && albums.find(a => a.id === b.album_id) ? ' · ' + esc(albums.find(a => a.id === b.album_id).title) : ''} · ${fmtBytes((b.file_size || 0) + (b.cover_size || 0))} · ${fmtNum(b.views)} views</small></div>
        <div class="m-act"><button class="icon-btn" data-act="edit" aria-label="Edit">${icon('edit', 18)}</button>
          <button class="icon-btn danger" data-act="del" aria-label="Delete">${icon('trash', 18)}</button></div></div>`).join('') : '<p class="muted">No books yet.</p>'}
    </div>

    <dialog id="editDlg"><form method="dialog" id="editForm" class="dlg">
      <h3>Edit book</h3>
      <label class="field"><span>Title</span><input id="eTitle" required></label>
      <div class="two"><label class="field"><span>Author</span><input id="eAuthor"></label>
        <label class="field"><span>Category</span><input id="eCat" list="catList"></label></div>
      <div class="two"><label class="field"><span>Album</span><select id="eAlbum"><option value="">— none —</option>${albums.map(a => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}</select></label>
        <label class="field"><span>Volume no.</span><input type="number" id="eVol" min="1"></label></div>
      <label class="field"><span>Replace cover photo</span><input type="file" id="eCover" accept="image/*"></label>
      <label class="check"><input type="checkbox" id="eRegen"> <span>Generate a new automatic cover</span></label>
      <label class="check"><input type="checkbox" id="eReset"> <span>Reset view counter to 0</span></label>
      <p class="muted small" id="eStatus"></p>
      <div class="dlg-act"><button class="btn btn-ghost" value="cancel" id="eCancel" type="button">Cancel</button>
        <button class="btn btn-green" id="eSave" type="submit">Save</button></div>
    </form></dialog>`;

  $('#aOut2').onclick = doSignOut;
  (async () => {
    await Alerts.loadSettings(); const r = Alerts.ramadan;
    $('#rmOn').checked = !!r.on; $('#rmStart').value = r.start || ''; $('#rmEnd').value = r.end || ''; $('#rmMin').value = r.alarmMin || 40;
    $('#rmSave').onclick = async () => {
      try { await Alerts.saveSettings({ on: $('#rmOn').checked, start: $('#rmStart').value, end: $('#rmEnd').value, alarmMin: +$('#rmMin').value || 40 }); toast('Ramadan settings saved ✓'); }
      catch (e) { toast('Could not save — run supabase_update_v4.sql first. ' + friendlyErr(e), 6000); }
    };
  })();
  $$('.seg-b').forEach(b => b.onclick = () => { ADMIN.mode = b.dataset.m; $$('.seg-b').forEach(x => x.classList.toggle('on', x === b)); $('#srcUpload').hidden = ADMIN.mode !== 'upload'; $('#srcLink').hidden = ADMIN.mode !== 'link'; });
  $('#alGo').onclick = adminCreateAlbum;
  $('#dfGo').onclick = adminImportFolder;
  $('#dvFix').onclick = adminFixDriveBooks;
  $('#secGo').onclick = adminCreateSections;
  $$('[data-pre]').forEach(b => b.onclick = () => { $('#secLines').value = PROPHET_PRESETS[b.dataset.pre]; $('#secCat').value = 'Prophets'; });
  $$('[data-al]').forEach(b => b.onclick = async () => {
    const a = albums.find(x => String(x.id) === b.dataset.id); if (!a) return;
    if (b.dataset.al === 'ren') { const t = prompt('Album name', a.title); if (!t || !t.trim()) return; const { error } = await sb.from('albums').update({ title: t.trim() }).eq('id', a.id); if (error) toast(friendlyErr(error), 4000); else renderAdmin(); }
    else if (confirm(`Delete the album “${a.title}”?\n\nThe books inside are kept — they just leave the album.`)) { const { error } = await sb.from('albums').delete().eq('id', a.id); if (error) toast(friendlyErr(error), 4000); else { toast('Album deleted'); renderAdmin(); } }
  });
  $('#addForm').onsubmit = async e => { e.preventDefault(); await adminAddBook(); };
  const sels = () => $$('.bk-sel'), chosen = () => sels().filter(c => c.checked);
  const upd = () => { const n = chosen().length; if ($('#bkN')) { $('#bkN').textContent = n; $('#bkDel').disabled = !n; } };
  if ($('#bkAll')) {
    $('#bkAll').onchange = e => { sels().forEach(c => { c.checked = e.target.checked; }); upd(); };
    $('#bkAlbum').onchange = e => { const id = e.target.value; if (!id) return; sels().forEach(c => { const b = books.find(x => String(x.id) === c.value); c.checked = !!b && String(b.album_id) === id; }); upd(); };
    $('#bkDel').onclick = () => adminDeleteMany(chosen().map(c => c.value));
  }
  $('#view').addEventListener('change', e => { if (e.target.classList.contains('bk-sel')) upd(); });
  $('#view').onclick = async e => {
    const btn = e.target.closest('[data-act]'); if (!btn) return;
    const row = btn.closest('.mrow'); const book = books.find(b => String(b.id) === row.dataset.id);
    if (btn.dataset.act === 'edit') openEdit(book); else await adminDelete(book);
  };
}


/* Prophet chapters of "Nobider Kahini" (Dr. Asadullah Al-Ghalib) — page numbers = PDF page numbers */
const PROPHET_PRESETS = {
  1: `হযরত আদম (আঃ) | 12 | 50
হযরত নূহ (আঃ) | 51 | 72
হযরত ইদরীস (আঃ) | 73 | 75
হযরত হূদ (আঃ) | 76 | 90
হযরত ছালেহ (আঃ) | 91 | 104
হযরত ইবরাহীম (আঃ) | 105 | 151
হযরত লূত (আঃ) | 152 | 162
হযরত ইসমাঈল (আঃ) | 163 | 168
হযরত ইসহাক (আঃ) | 169 | 169
হযরত ইয়াকূব (আঃ) | 170 | 173
হযরত ইউসুফ (আঃ) | 174 | 252
হযরত আইয়ূব (আঃ) | 253 | 261
হযরত শু‘আইব (আঃ) | 262 | 273`,
  2: `হযরত মূসা ও হারূণ (আঃ) | 9 | 111
হযরত ইউনুস (আঃ) | 112 | 118
হযরত দাঊদ (আঃ) | 119 | 137
হযরত সুলায়মান (আঃ) | 138 | 164
হযরত ইলিয়াস (আঃ) | 165 | 170
হযরত আল-ইয়াসা‘ (আঃ) | 171 | 171
হযরত যুল-কিফল (আঃ) | 172 | 177
হযরত যাকারিয়া ও ইয়াহইয়া (আঃ) | 178 | 184
হযরত ঈসা (আঃ) | 185 | 210`
};

async function adminCreateAlbum() {
  const t = $('#alTitle').value.trim(); if (!t) { toast('Type an album name first'); return; }
  const { error } = await sb.from('albums').insert({ title: t, description: $('#alDesc').value.trim(), sort: albums.length });
  if (error) { toast('Could not create: ' + friendlyErr(error), 5000); return; }
  toast('Album created ✓'); renderAdmin();
}

const driveKey = () => (typeof DRIVE_API_KEY !== 'undefined' && DRIVE_API_KEY) || CONFIG.DRIVE_API_KEY || '';
const driveFileUrl = id => `https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true&key=${driveKey()}`;
async function driveApi(path, params) {
  const q = new URLSearchParams({ ...params, supportsAllDrives: 'true', includeItemsFromAllDrives: 'true', key: driveKey() });
  const r = await fetch(`https://www.googleapis.com/drive/v3/${path}?${q}`);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || ('Google Drive said HTTP ' + r.status));
  return j;
}
const natKey = n => { const m = String(n).match(/\d+/g); return m ? +m[m.length - 1] : 1e9; };

const folderIdOf = u => { const m = String(u).match(/folders\/([\w-]{10,})/) || String(u).match(/[?&]id=([\w-]{10,})/); return m ? m[1] : null; };
const fileIdOf = u => { const m = String(u || '').match(/drive\/v3\/files\/([\w-]+)/); return m ? m[1] : null; };
async function driveList(folderId) {
  const out = []; let tok = '';
  do {
    const j = await driveApi('files', { q: `'${folderId}' in parents and trashed=false and mimeType='application/pdf'`, fields: 'nextPageToken,files(id,name)', pageSize: '200', ...(tok ? { pageToken: tok } : {}) });
    out.push(...(j.files || [])); tok = j.nextPageToken || '';
  } while (tok);
  return out.sort((a, b) => natKey(a.name) - natKey(b.name) || a.name.localeCompare(b.name, undefined, { numeric: true }));
}
/* Make the album match the Drive folder exactly: add new PDFs, remove deleted ones, keep order. */
async function syncDriveAlbum(album, files, opt = {}, say = () => {}) {
  const { data: have, error: he } = await sb.from('books').select('*').eq('album_id', album.id);
  if (he) throw he;
  const live = new Set(files.map(f => f.id)), known = new Map();
  let removed = 0, added = 0;
  for (const b of have || []) {
    const fid = fileIdOf(b.file_url);
    if (fid && !live.has(fid)) {
      say('Removing a book that is no longer in Drive…');
      await sb.from('books').delete().eq('id', b.id); removed++;
      if (b.cover_path) { try { await bucket().remove([b.cover_path]); } catch { /* ignore */ } }
    } else if (fid) known.set(fid, b);
  }
  for (const [i, f] of files.entries()) {
    const name = f.name.replace(/\.pdf$/i, '').replace(/_+/g, ' ').trim(), old = known.get(f.id);
    if (old) { if (old.volume !== i + 1 || old.title !== name) await sb.from('books').update({ volume: i + 1, title: name }).eq('id', old.id); continue; }
    say(`Volume ${i + 1} of ${files.length}: making the cover…`);
    const url = driveFileUrl(f.id); let cover = null;
    try { cover = await Promise.race([pdfCover({ url }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 90000))]); } catch { cover = null; }
    if (!cover) cover = await generateCover(name, opt.author || '');
    const path = `covers/${uid()}.jpg`; const cover_url = await uploadTo(path, cover, 'image/jpeg');
    const { error } = await sb.from('books').insert({ title: name, author: opt.author || '', category: opt.category || 'General', file_url: url, file_path: null, file_type: 'pdf', file_size: 0, cover_url, cover_path: path, cover_size: cover.size, album_id: album.id, volume: i + 1 });
    if (error) throw error; added++;
  }
  await sb.from('albums').update({ description: files.length + (files.length === 1 ? ' volume' : ' volumes') }).eq('id', album.id);
  return { added, removed };
}
window.driveSync = { driveList, syncDriveAlbum, folderIdOf };

async function adminImportFolder() {
  const st = $('#dfStatus'), go = $('#dfGo'); const say = t => { st.textContent = t; st.classList.remove('err-text'); };
  const fid = folderIdOf($('#dfUrl').value);
  if (!fid) { st.textContent = 'Paste the folder link (it contains /folders/…).'; return; }
  go.disabled = true;
  try {
    say('Reading the folder…');
    const folder = await driveApi('files/' + fid, { fields: 'name' });
    const files = await driveList(fid);
    if (!files.length) throw new Error('No PDF files found in that folder. Check it is shared as “Anyone with the link”.');
    // same folder imported before? reuse that album instead of making a new one
    let album = null;
    { const r = await sb.from('albums').select('*').eq('drive_folder', fid).maybeSingle(); if (r.error && /drive_folder/.test(r.error.message || '')) throw new Error('Run supabase_update_v5.sql in Supabase first (one time).'); album = r.data; }
    if (!album) {   // an album from an earlier import with the same name? take it over
      const nm = $('#dfTitle').value.trim() || folder.name;
      const r2 = await sb.from('albums').select('*').eq('title', nm).is('drive_folder', null).limit(1);
      if (r2.data && r2.data[0]) { album = r2.data[0]; await sb.from('albums').update({ drive_folder: fid }).eq('id', album.id); }
    }
    if (!album) {
      const { data, error } = await sb.from('albums').insert({ title: $('#dfTitle').value.trim() || folder.name, description: '', sort: 99, drive_folder: fid }).select().single();
      if (error) throw error; album = data;
    }
    const r = await syncDriveAlbum(album, files, { author: $('#dfAuthor').value.trim(), category: $('#dfCat').value.trim() }, say);
    toast(`Album matches Drive: ${files.length} volumes (+${r.added} new, −${r.removed} removed) ✓`, 5000); BOOKS = null; renderAdmin();
  } catch (e) { st.textContent = 'Stopped: ' + friendlyErr(e); st.classList.add('err-text'); }
  go.disabled = false;
}

async function adminFixDriveBooks() {
  const st = $('#dvStatus'), go = $('#dvFix'); st.classList.remove('err-text');
  go.disabled = true;
  try {
    const { data, error } = await sb.from('books').select('*').eq('file_type', 'drive');
    if (error) throw error;
    if (!data.length) { st.textContent = 'No old Drive books found — nothing to convert.'; go.disabled = false; return; }
    let ok = 0, skipped = 0;
    for (const [i, b] of data.entries()) {
      const id = driveId(b.file_url); st.textContent = `Converting ${i + 1} of ${data.length}: ${b.title}…`;
      if (!id) { skipped++; continue; }
      try {
        const meta = await driveApi('files/' + id, { fields: 'mimeType' });
        if (meta.mimeType !== 'application/pdf') { skipped++; continue; }
        const url = driveFileUrl(id); let cover = null;
        try { cover = await Promise.race([pdfCover({ url }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 90000))]); } catch { cover = null; }
        const upd = { file_url: url, file_type: 'pdf' };
        if (cover) { const path = `covers/${uid()}.jpg`; upd.cover_url = await uploadTo(path, cover, 'image/jpeg'); upd.cover_path = path; upd.cover_size = cover.size; }
        const { error: ue } = await sb.from('books').update(upd).eq('id', b.id); if (ue) throw ue;
        if (cover && b.cover_path) { try { await bucket().remove([b.cover_path]); } catch { /* ignore */ } }
        ok++;
      } catch { skipped++; }
    }
    st.textContent = `Done: ${ok} converted, ${skipped} skipped (not a shared PDF).`; BOOKS = null; toast('Drive books converted ✓');
  } catch (e) { st.textContent = 'Stopped: ' + friendlyErr(e); st.classList.add('err-text'); }
  go.disabled = false;
}

async function adminCreateSections() {
  const st = $('#secStatus'); const say = t => { st.textContent = t; };
  const parent = BOOKS.find(b => String(b.id) === $('#secParent').value);
  if (!parent) { say('Choose the book (PDF) first.'); return; }
  if (parent.file_type !== 'pdf') { say('Sections only work with PDF books that are uploaded or linked as a direct PDF (not Google Drive links).'); return; }
  const rows = $('#secLines').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => l.split('|').map(x => x.trim()));
  const bad = rows.find(r => r.length < 3 || !(+r[1] > 0) || !(+r[2] >= +r[1]));
  if (!rows.length || bad) { say('Each line must look like:  Name | first page | last page' + (bad ? '   — check: ' + bad.join(' | ') : '')); return; }
  const album_id = $('#secAlbum').value || null;
  $('#secGo').disabled = true;
  try {
    let n = 0;
    for (const [i, r] of rows.entries()) {
      say(`Making ${i + 1} of ${rows.length}: ${r[0]}…`);
      const cover = await generateCover(r[0], parent.author || '');
      const path = `covers/${uid()}.jpg`; const cover_url = await uploadTo(path, cover, 'image/jpeg');
      const { error } = await sb.from('books').insert({ title: r[0], author: parent.author || '', category: $('#secCat').value.trim() || parent.category || 'General',
        file_url: parent.file_url, file_path: null, file_type: 'pdf', file_size: 0, cover_url, cover_path: path, cover_size: cover.size,
        album_id, volume: i + 1, page_from: +r[1], page_to: +r[2] });
      if (error) throw error; n++;
    }
    toast(n + ' sections created ✓'); BOOKS = null; renderAdmin();
  } catch (e) { say('Stopped: ' + friendlyErr(e)); }
  $('#secGo').disabled = false;
}

async function adminAddBook() {
  const st = $('#fStatus'), go = $('#fGo'); const say = t => { st.textContent = t; };
  go.disabled = true; st.classList.remove('err-text');
  const uploaded = [];
  try {
    let title = $('#fTitle').value.trim(), author = $('#fAuthor').value.trim(), category = $('#fCat').value.trim() || 'General';
    let file_url, file_path = null, file_type, file_size = 0, driveCover = null, coverBlob = null, coverType = 'image/jpeg';
    if (ADMIN.mode === 'upload') {
      const f = $('#fFile').files[0]; if (!f) throw new Error('Please choose a file first.');
      file_type = typeFromName(f.name, 'file'); if (!title) title = titleFromName(f.name);
      say('Uploading file… (large PDFs can take a while)');
      file_path = `files/${uid()}-${safeName(f.name)}`;
      file_url = await uploadTo(file_path, f, f.type || MIME[file_type]); uploaded.push(file_path); file_size = f.size;
      if (file_type === 'pdf' && !$('#fCover').files[0]) { say('Making cover from the first page…'); try { coverBlob = await pdfCover({ data: new Uint8Array(await f.arrayBuffer()) }); } catch { coverBlob = null; } }
    } else {
      const url = $('#fUrl').value.trim();
      if (!/^https?:\/\//i.test(url)) throw new Error('Please paste a full link starting with http:// or https://');
      const did = driveId(url);
      file_type = did ? 'drive' : typeFromName(url, 'link'); if (!title && !(did && driveKey())) title = did ? 'Untitled book (edit the title)' : titleFromUrl(url);
      if (did && driveKey()) {   // read inside the site: use the PDF directly, cover from its first page
        say('Reading the Drive file…');
        let meta = {}; try { meta = await driveApi('files/' + did, { fields: 'name,mimeType' }); } catch (e) { throw new Error('Google Drive could not open the file. Set it to “Anyone with the link – Viewer”. (' + friendlyErr(e) + ')'); }
        if (!title) title = String(meta.name || '').replace(/\.pdf$/i, '').replace(/_+/g, ' ').trim() || 'Untitled book';
        if (meta.mimeType === 'application/pdf') {
          file_type = 'pdf'; file_url = driveFileUrl(did);
          if (!$('#fCover').files[0]) { say('Making the cover from the first page…'); try { coverBlob = await Promise.race([pdfCover({ url: file_url }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 90000))]); } catch { coverBlob = null; } }
        } else { file_url = url; driveCover = driveThumb(did); }
      }
      else if (did) { file_url = url; driveCover = driveThumb(did); }
      else if ($('#fCopy').checked) {
        say('Downloading from the link…');
        let blob; try { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); blob = await r.blob(); }
        catch { throw new Error('That website does not allow copying. Untick “Save a copy” to add it as a link, or download the file and upload it.'); }
        if (file_type === 'link') file_type = blob.type.includes('pdf') ? 'pdf' : blob.type.startsWith('text/') ? 'txt' : 'file';
        say('Uploading to your storage…');
        const nm = safeName(decodeURIComponent(new URL(url).pathname.split('/').pop() || 'book')) || 'book';
        file_path = `files/${uid()}-${nm}`; file_url = await uploadTo(file_path, blob, blob.type || MIME[file_type]); uploaded.push(file_path); file_size = blob.size;
        if (file_type === 'pdf' && !$('#fCover').files[0]) { try { coverBlob = await pdfCover({ data: new Uint8Array(await blob.arrayBuffer()) }); } catch { coverBlob = null; } }
      } else {
        file_url = url;
        if (file_type === 'pdf' && !$('#fCover').files[0]) { say('Trying to make a cover from the PDF…'); try { coverBlob = await pdfCover({ url }); } catch { coverBlob = null; } }
      }
    }
    const custom = $('#fCover').files[0];
    if (custom) { coverBlob = custom; coverType = custom.type || 'image/jpeg'; }
    if (driveCover && !custom) {
      say('Saving book…');
      const { error: e2 } = await sb.from('books').insert({ title, author, category, file_url, file_path: null, file_type: 'drive', file_size: 0, cover_url: driveCover, cover_path: null, cover_size: 0, album_id: $('#fAlbum').value || null, volume: +$('#fVol').value || null });
      if (e2) throw e2;
      toast('Book added ✓ — Drive books keep their files in Google Drive'); BOOKS = null; renderAdmin(); return;
    }
    if (!coverBlob) { say('Designing a cover…'); coverBlob = await generateCover(title, author); coverType = 'image/jpeg'; }
    say('Saving cover…');
    const cover_path = `covers/${uid()}.${coverType.includes('png') ? 'png' : coverType.includes('webp') ? 'webp' : 'jpg'}`;
    const cover_url = await uploadTo(cover_path, coverBlob, coverType); uploaded.push(cover_path);
    say('Saving book…');
    const { error } = await sb.from('books').insert({ title, author, category, file_url, file_path, file_type, file_size, cover_url, cover_path, cover_size: coverBlob.size, album_id: $('#fAlbum').value || null, volume: +$('#fVol').value || null });
    if (error) throw error;
    toast('Book added ✓'); BOOKS = null; renderAdmin();
  } catch (e) {
    if (uploaded.length) { try { await bucket().remove(uploaded); } catch { /* ignore */ } }
    say('Could not add the book: ' + friendlyErr(e)); st.classList.add('err-text'); go.disabled = false;
  }
}

function openEdit(book) {
  const dlg = $('#editDlg'); $('#eTitle').value = book.title; $('#eAuthor').value = book.author || ''; $('#eCat').value = book.category || 'General';
  $('#eAlbum').value = book.album_id || ''; $('#eVol').value = book.volume || ''; $('#eCover').value = ''; $('#eRegen').checked = false; $('#eReset').checked = false; $('#eStatus').textContent = '';
  $('#eCancel').onclick = () => dlg.close();
  $('#editForm').onsubmit = async e => {
    e.preventDefault(); const s = $('#eStatus'), b = $('#eSave'); b.disabled = true; s.textContent = 'Saving…';
    try {
      const patch = { title: $('#eTitle').value.trim() || book.title, author: $('#eAuthor').value.trim(), category: $('#eCat').value.trim() || 'General', album_id: $('#eAlbum').value || null, volume: +$('#eVol').value || null };
      const f = $('#eCover').files[0]; let blob = null, type = 'image/jpeg';
      if (f) { blob = f; type = f.type || 'image/jpeg'; } else if ($('#eRegen').checked) blob = await generateCover(patch.title, patch.author);
      if (blob) {
        const p = `covers/${uid()}.${type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg'}`;
        patch.cover_url = await uploadTo(p, blob, type); patch.cover_path = p; patch.cover_size = blob.size;
        if (book.cover_path) { try { await bucket().remove([book.cover_path]); } catch { /* ignore */ } }
      }
      if ($('#eReset').checked) patch.views = 0;
      const { error } = await sb.from('books').update(patch).eq('id', book.id);
      if (error) throw error;
      dlg.close(); toast('Saved ✓'); BOOKS = null; renderAdmin();
    } catch (err) { s.textContent = 'Could not save: ' + friendlyErr(err); }
    b.disabled = false;
  };
  dlg.showModal();
}

async function adminDeleteMany(ids) {
  if (!ids.length) return;
  if (!confirm(`Delete ${ids.length} selected books?\n\nThey are removed from this website (and their uploaded files/covers from your storage). Files in Google Drive are NOT touched.`)) return;
  try {
    const { data, error: ge } = await sb.from('books').select('id,file_path,cover_path').in('id', ids);
    if (ge) throw ge;
    const paths = (data || []).flatMap(b => [b.file_path, b.cover_path]).filter(Boolean);
    for (let i = 0; i < paths.length; i += 50) { try { await bucket().remove(paths.slice(i, i + 50)); } catch { /* keep going */ } }
    const { error } = await sb.from('books').delete().in('id', ids);
    if (error) throw error;
    toast(ids.length + ' books deleted ✓'); BOOKS = null; renderAdmin();
  } catch (e) { toast('Could not delete: ' + friendlyErr(e), 5000); }
}

async function adminDelete(book) {
  if (!confirm(`Delete “${book.title}”?\n\nThe book, its cover and its uploaded file will be removed permanently.`)) return;
  try {
    const paths = [book.file_path, book.cover_path].filter(Boolean);
    if (paths.length) { const { error: e1 } = await bucket().remove(paths); if (e1) throw e1; }
    const { error } = await sb.from('books').delete().eq('id', book.id);
    if (error) throw error;
    toast('Book deleted'); BOOKS = null; renderAdmin();
  } catch (e) { toast('Could not delete: ' + friendlyErr(e), 4000); }
}
