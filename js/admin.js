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
  let books, views = 0, users = null, recent = [];
  try {
    books = await loadBooks(true);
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
      <h3 class="card-title">${icon('user', 18)} Recent sign-ups</h3>
      ${users === null ? '<p class="muted small">Run <code>supabase_update_v2.sql</code> in Supabase to see registered users here.</p>'
        : recent.length ? recent.map(u => `<div class="vrow urow"><span class="vt">${esc(u.email)}</span><span class="muted small">${esc(new Date(u.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }))}</span></div>`).join('')
        : '<p class="muted small">No users yet.</p>'}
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
          <label class="field"><span>Book link (direct PDF/text link works best)</span><input type="url" id="fUrl" placeholder="https://…/book.pdf"></label>
          <label class="check"><input type="checkbox" id="fCopy"> <span>Save a copy in my storage <small class="muted">(only works if the other website allows copying)</small></span></label>
        </div>
        <label class="field"><span>Title <small class="muted">(leave empty to detect automatically)</small></span><input type="text" id="fTitle" placeholder="e.g. Bangla Behesti Zewar — Part 1"></label>
        <div class="two">
          <label class="field"><span>Author</span><input type="text" id="fAuthor" placeholder="Author name"></label>
          <label class="field"><span>Category</span><input type="text" id="fCat" list="catList" placeholder="Seerah, Hadith, Fiqh…" value="General"><datalist id="catList">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
        </div>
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
      <h3 class="card-title">${icon('books', 18)} Manage books</h3>
      ${books.length ? books.map(b => `<div class="mrow" data-id="${esc(b.id)}">
        <div class="m-cover"><div class="cover">${coverHtml(b)}</div></div>
        <div class="m-mid"><strong>${esc(b.title)}</strong><small>${esc(b.author || '—')} · ${esc(b.category || 'General')}</small>
          <small>${esc((b.file_type || '').toUpperCase())} · ${fmtBytes((b.file_size || 0) + (b.cover_size || 0))} · ${fmtNum(b.views)} views</small></div>
        <div class="m-act"><button class="icon-btn" data-act="edit" aria-label="Edit">${icon('edit', 18)}</button>
          <button class="icon-btn danger" data-act="del" aria-label="Delete">${icon('trash', 18)}</button></div></div>`).join('') : '<p class="muted">No books yet.</p>'}
    </div>

    <dialog id="editDlg"><form method="dialog" id="editForm" class="dlg">
      <h3>Edit book</h3>
      <label class="field"><span>Title</span><input id="eTitle" required></label>
      <div class="two"><label class="field"><span>Author</span><input id="eAuthor"></label>
        <label class="field"><span>Category</span><input id="eCat" list="catList"></label></div>
      <label class="field"><span>Replace cover photo</span><input type="file" id="eCover" accept="image/*"></label>
      <label class="check"><input type="checkbox" id="eRegen"> <span>Generate a new automatic cover</span></label>
      <label class="check"><input type="checkbox" id="eReset"> <span>Reset view counter to 0</span></label>
      <p class="muted small" id="eStatus"></p>
      <div class="dlg-act"><button class="btn btn-ghost" value="cancel" id="eCancel" type="button">Cancel</button>
        <button class="btn btn-green" id="eSave" type="submit">Save</button></div>
    </form></dialog>`;

  $('#aOut2').onclick = doSignOut;
  $$('.seg-b').forEach(b => b.onclick = () => { ADMIN.mode = b.dataset.m; $$('.seg-b').forEach(x => x.classList.toggle('on', x === b)); $('#srcUpload').hidden = ADMIN.mode !== 'upload'; $('#srcLink').hidden = ADMIN.mode !== 'link'; });
  $('#addForm').onsubmit = async e => { e.preventDefault(); await adminAddBook(); };
  $('#view').onclick = async e => {
    const btn = e.target.closest('[data-act]'); if (!btn) return;
    const row = btn.closest('.mrow'); const book = books.find(b => String(b.id) === row.dataset.id);
    if (btn.dataset.act === 'edit') openEdit(book); else await adminDelete(book);
  };
}

async function adminAddBook() {
  const st = $('#fStatus'), go = $('#fGo'); const say = t => { st.textContent = t; };
  go.disabled = true; st.classList.remove('err-text');
  const uploaded = [];
  try {
    let title = $('#fTitle').value.trim(), author = $('#fAuthor').value.trim(), category = $('#fCat').value.trim() || 'General';
    let file_url, file_path = null, file_type, file_size = 0, coverBlob = null, coverType = 'image/jpeg';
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
      file_type = typeFromName(url, 'link'); if (!title) title = titleFromUrl(url);
      if ($('#fCopy').checked) {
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
    if (!coverBlob) { say('Designing a cover…'); coverBlob = await generateCover(title, author); coverType = 'image/jpeg'; }
    say('Saving cover…');
    const cover_path = `covers/${uid()}.${coverType.includes('png') ? 'png' : coverType.includes('webp') ? 'webp' : 'jpg'}`;
    const cover_url = await uploadTo(cover_path, coverBlob, coverType); uploaded.push(cover_path);
    say('Saving book…');
    const { error } = await sb.from('books').insert({ title, author, category, file_url, file_path, file_type, file_size, cover_url, cover_path, cover_size: coverBlob.size });
    if (error) throw error;
    toast('Book added ✓'); BOOKS = null; renderAdmin();
  } catch (e) {
    if (uploaded.length) { try { await bucket().remove(uploaded); } catch { /* ignore */ } }
    say('Could not add the book: ' + friendlyErr(e)); st.classList.add('err-text'); go.disabled = false;
  }
}

function openEdit(book) {
  const dlg = $('#editDlg'); $('#eTitle').value = book.title; $('#eAuthor').value = book.author || ''; $('#eCat').value = book.category || 'General';
  $('#eCover').value = ''; $('#eRegen').checked = false; $('#eReset').checked = false; $('#eStatus').textContent = '';
  $('#eCancel').onclick = () => dlg.close();
  $('#editForm').onsubmit = async e => {
    e.preventDefault(); const s = $('#eStatus'), b = $('#eSave'); b.disabled = true; s.textContent = 'Saving…';
    try {
      const patch = { title: $('#eTitle').value.trim() || book.title, author: $('#eAuthor').value.trim(), category: $('#eCat').value.trim() || 'General' };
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
