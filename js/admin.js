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
  title = String(title || '').replace(/\s*[\[(]\s*[\])]/g, '').trim(); if (/[\u0980-\u09FF]/.test(title)) title = title.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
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
  const pg = await pdf.getPage(1), base = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 520 / base.width });
  const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await pg.render({ canvasContext: ctx, viewport: vp }).promise;
  try { pdf.destroy(); } catch { /* ignore */ }
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
}

/* shrink a picture: keeps the look, cuts the megabytes */
async function shrinkImage(file, maxW = 560, q = 0.8) {
  try {
    const bmp = await createImageBitmap(file); const k = Math.min(1, maxW / bmp.width);
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
    return b && b.size < file.size ? b : file;
  } catch { return file; }
}

/* ---------- panel ---------- */
async function renderAdmin() {
  const v = $('#view');
  if (!sb) { v.innerHTML = pageHead('Admin') + notConnectedBlock(); return; }
  if (!isStaff()) {
    v.innerHTML = pageHead('Admin panel') + `<div class="card notice center"><h3>শুধু অ্যাডমিনদের জন্য</h3>
      <p>Please sign in with the developer account.</p><button class="btn btn-gold" id="goLogin">${icon('shield', 16)} Sign in</button></div>`;
    $('#goLogin').onclick = () => showLogin(); return;
  }
  v.innerHTML = pageHead('Admin panel', 'Signed in as ' + SESSION.user.email) + loadingBlock('Loading dashboard…');
  let books, albums = [], views = 0, users = null, recent = [];
  try {
    books = await loadBooks(true); albums = await loadAlbums(true); await loadSections(true);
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

    <div class="card" id="siteAdmin">
      <h3 class="card-title">Site info, contact &amp; terms</h3>
      <p class="muted small">Shown on the Developer, Contact, Support and Terms pages. Empty fields are hidden.</p>
      <label class="field"><span>Developer line</span><input id="sdName" placeholder="Developed by MRM App Development"></label>
      <div class="two"><label class="field"><span>Developer e-mail</span><input id="sdEmail" type="email"></label><label class="field"><span>Developer phone</span><input id="sdPhone"></label></div>
      <label class="field"><span>Developer Facebook page link</span><input id="sdFb" placeholder="https://facebook.com/…"></label>
      <div class="two"><label class="field"><span>Website Telegram link</span><input id="scTg" placeholder="https://t.me/… or @name"></label><label class="field"><span>Website contact e-mail</span><input id="scMail" type="email"></label></div>
      <label class="field"><span>Website Facebook link (optional)</span><input id="scFb"></label>
      <div class="two"><label class="field"><span>Dhuhr time (your mosque, optional)</span><input id="stDhuhr" type="time"></label><label class="field"><span>Jumu'ah time (optional)</span><input id="stJum" type="time"></label></div>
      <label class="field"><span>Hijri date shift (days)</span><input id="stHij" type="number" min="-2" max="2" step="1" placeholder="0"></label>
      <label class="field"><span>Terms &amp; Conditions text <small class="muted">(empty = built-in text)</small></span><textarea id="stTerms" rows="6"></textarea></label>
      <button class="btn btn-gold btn-block" id="siteSave" type="button">Save site info</button>
    </div>

    <div class="card" id="shrinkCard">
      <h3 class="card-title">${icon('refresh', 18)} Shrink covers</h3>
      <p class="muted small">Makes covers you added earlier much smaller (same look, fewer megabytes). New covers are shrunk automatically.</p>
      <button class="btn btn-gold btn-block" id="shGo" type="button">Shrink all covers now</button><p class="small muted" id="shStatus"></p>
    </div>

    <div class="card" id="driveCheck">
      <h3 class="card-title">${icon('book', 18)} Drive check</h3>
      <p class="muted small">Paste a Google Drive file link and press Check. It tests every API key and tells you exactly why a book does not open.</p>
      <p class="small muted" id="dcSrv" data-noi18n></p>
      <input id="dcUrl" placeholder="https://drive.google.com/file/d/…" autocomplete="off">
      <button class="btn btn-gold btn-block" id="dcGo" type="button">Check</button>
      <pre class="dc-out" id="dcOut" data-noi18n></pre>
    </div>

    <div class="card"><h3 class="card-title">${icon('download', 18)} অর্ডার</h3><div id="ordAdmin">${loadingBlock('লোড হচ্ছে…')}</div></div>
    <div class="card"><h3 class="card-title">${icon('database', 18)} পেমেন্ট মাধ্যম</h3><div id="pmAdmin">${loadingBlock('লোড হচ্ছে…')}</div></div>

    <div class="card"><h3 class="card-title">${icon('book', 18)} বইগুলো অ্যালবামে গোছান</h3><p class="muted small">অ্যালবামের বাইরে থাকা বইগুলোর নাম দেখে একই বইয়ের খণ্ডগুলো খুঁজে বের করবে, তারপর আপনি অনুমতি দিলে অ্যালবাম বানিয়ে খণ্ড নম্বরসহ সাজিয়ে দেবে।</p><p id="aaOut" class="small"></p><button class="btn btn-green btn-block" id="aaGo" type="button">খুঁজে দেখুন</button></div>
    <div class="card"><h3 class="card-title">${icon('book', 18)} বইয়ের বিবরণ ও অটো-দাম</h3><p class="muted small">নতুন বইয়ের বিবরণ সার্ভার নিজেই (প্রতি মিনিটে কয়েকটি করে) গুগলে খুঁজে বাংলায় লিখে দেয়। পুরোনো বইগুলো এখনই ভরতে নিচের বাটন চাপুন। দাম বসে পৃষ্ঠা সংখ্যা দেখে — ১০০-র নিচে ৳৯৯, ১০০–১৯৯ ৳১৪৯, ২০০–২৯৯ ৳১৯৯, ৩০০–৩৯৯ ৳২৯৯, ৪০০–৪৯৯ ৳৩৯৯, ৫০০–৫৯৯ ৳৪৯৯ — এভাবে প্রতি ১০০ পৃষ্ঠায় ১০০ বাড়ে। আপনার হাতে বসানো দাম কখনো বদলায় না।</p><p id="abOut" class="small"></p><button class="btn btn-green btn-block" id="abGo" type="button">বিবরণ ছাড়া বইগুলোর বিবরণ লিখুন</button><button class="btn btn-ghost btn-block" id="ptGo" type="button" style="margin-top:8px">পেমেন্ট টেস্ট করুন (কিছু সেভ হবে না)</button><button class="btn btn-gold btn-block" id="apGo" type="button" style="margin-top:8px">পৃষ্ঠা অনুযায়ী অটো-দাম বসান (দাম ০ বইগুলোয়)</button></div>
    <div class="card"><h3 class="card-title">${icon('book', 18)} পেজ সংখ্যা গুনুন</h3><p class="muted small">যে বইগুলোর পেজ সংখ্যা জানা নেই, সেগুলো খুলে পেজ গুনে রাখবে (এআই দাম ঠিক করতে এটা কাজে লাগে)। একটু সময় লাগে; ইন্টারনেট চালু রাখুন।</p><p id="pgOut" class="small"></p><button class="btn btn-green btn-block" id="pgGo" type="button">পেজ গোনা শুরু করুন</button></div>
    ${isAdmin() ? `<div class="card"><h3 class="card-title">${icon('books', 18)} লাইব্রেরির সেকশন</h3><div id="secAdmin"></div></div>` : ''}
    ${isAdmin() ? `<div class="card"><h3 class="card-title">${icon('database', 18)} এআই ব্রেন (এআই-কে শেখান)</h3><div id="brainAdmin">${loadingBlock('লোড হচ্ছে…')}</div></div>` : ''}
    ${isAdmin() ? `<div class="card"><h3 class="card-title">${icon('user', 18)} অ্যাডমিন ও অনুমতি</h3><div id="staffAdmin">${loadingBlock('লোড হচ্ছে…')}</div></div>` : ''}
    <div class="card"><h3 class="card-title">${icon('search', 18)} এআই সহকারী</h3><p class="muted small">বইয়ের নাম, ক্যাটাগরি, অ্যালবাম ও দাম ঠিক করতে এআই প্রস্তাব দেবে; আপনি ক্লিকে অনুমোদন দেবেন।</p><a class="btn btn-green btn-block" href="#/ai">সহকারী খুলুন</a></div>

    <div class="card" id="textsAdmin">
      <h3 class="card-title">${icon('edit', 18)} Site texts</h3>
      <p class="muted small">Change any word or sentence of the site. Search, type the new text and press Save. Everyone sees it. Empty = original text.</p>
      <input id="txQ" class="tx-q" placeholder="Search a word…" autocomplete="off">
      <div id="txList"></div>
      <button class="btn btn-gold btn-block" id="txSave" type="button">Save texts</button><p class="small muted" id="txStatus"></p>
    </div>

    <div class="card" id="inbox">
      <h3 class="card-title">Requests &amp; support messages</h3>
      <div id="inboxList"><p class="muted small">Loading…</p></div>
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
        <button class="btn btn-sm btn-gold" data-al="price" data-id="${esc(a.id)}" type="button">${+a.price > 0 ? '৳' + a.price : '৳ দাম'}</button><button class="icon-btn" data-al="ren" data-id="${esc(a.id)}" aria-label="Rename">${icon('edit', 16)}</button><button class="icon-btn danger" data-al="del" data-id="${esc(a.id)}" aria-label="Delete album">${icon('trash', 16)}</button></div>`).join('') : '<p class="muted small">No albums yet. Create the first one below. <b>If this shows an error, run <code>supabase_update_v3.sql</code> once.</b></p>'}
      <div class="two"><label class="field"><span>New album name</span><input id="alTitle" placeholder="e.g. Hadith"></label>
        <label class="field"><span>Short note (optional)</span><input id="alDesc" placeholder="e.g. All volumes"></label></div>
      <button class="btn btn-gold btn-block" id="alGo" type="button">${icon('plus', 18)} Create album</button>
    </div>

    <div class="card">
      <h3 class="card-title">${icon('books', 18)} Album from a Google Drive folder</h3>
      <p class="muted small">Put all volumes (PDF) of a book in one Drive folder, set the folder to “Anyone with the link – Viewer”, paste the link here. Files with the same name (Part 1, Part 2 …) become one album; different names become separate books. Website names and “copy” are cut from the names; the cover is the first page. People read it inside the site.</p>
      <label class="field"><span>Drive folder link</span><input id="dfUrl" placeholder="https://drive.google.com/drive/folders/…"></label>
      <label class="field"><span>সেকশন <small class="muted">(এই ফোল্ডারের সব বই এই ভাগে ঢুকবে; চাকরি/সাধারণে অ্যালবাম হয় না, সরাসরি তালিকা)</small></span>${secSelect('dfSec')}</label>
      <div class="two"><label class="field"><span>Category</span><input id="dfCat" placeholder="e.g. Hadith"></label>
        <label class="field"><span>Author (optional)</span><input id="dfAuthor"></label></div>
      <label class="field"><span>প্রতিটি বইয়ের ডাউনলোড মূল্য (৳)</span><input id="dfPrice" type="number" min="0" value="0"></label>
      <label class="field"><span>Words to cut from file names <small class="muted">(website names, watermarks — comma separated)</small></span><textarea id="dfWords" rows="2" placeholder="e.g. boimate.com, mysite, scanned by xyz"></textarea></label>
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
        <label class="field"><span>সেকশন <small class="muted">(লাইব্রেরির কোন ভাগে দেখাবে)</small></span>${secSelect('fSec', store.get('libSec'))}</label>
        <div class="two"><label class="field"><span>Album <small class="muted">(optional)</small></span><select id="fAlbum"><option value="">— none —</option>${albums.map(a => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}</select></label>
          <label class="field"><span>Volume no. <small class="muted">(optional)</small></span><input type="number" id="fVol" min="1" placeholder="1"></label></div>
        <label class="field"><span>ডাউনলোড মূল্য (৳) <small class="muted">(০ = ডাউনলোড বন্ধ)</small></span><input type="number" id="fPrice" min="0" step="1" value="0"></label>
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
        <button class="btn btn-sm danger-btn" id="bkDel" type="button" disabled ${can('books_delete') ? '' : 'hidden'}>${icon('trash', 16)} Delete selected (<span id="bkN">0</span>)</button>
        <button class="btn btn-sm btn-gold" id="bkPrice" type="button" disabled>৳ দাম বসান</button>
        <button class="btn btn-sm btn-green" id="bkFree" type="button" disabled>পেমেন্ট বন্ধ (ফ্রি)</button>
        <button class="btn btn-sm btn-ghost" id="bkPaid" type="button" disabled>পেমেন্ট চালু</button>
        <select id="bkMoveTo"><option value="">অ্যালবামে ঢোকাতে বেছে নিন…</option>${albums.map(a => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}</select>
        <button class="btn btn-sm btn-green" id="bkMove" type="button" disabled>অ্যালবামে ঢোকান</button>
        <button class="btn btn-sm" id="bkOut" type="button" disabled>অ্যালবাম থেকে বের করুন</button>
        <select id="bkSecTo"><option value="">সেকশন বেছে নিন…</option>${(SECTIONS || []).map(x => `<option value="${esc(x.key)}">${esc(x.name)}</option>`).join('')}</select>
        <button class="btn btn-sm btn-green" id="bkSec" type="button" disabled>সেকশনে সরান</button></div>` : ''}
      ${books.length ? books.map(b => `<div class="mrow" data-id="${esc(b.id)}">
        <label class="m-chk"><input type="checkbox" class="bk-sel" value="${esc(b.id)}" aria-label="Select"></label>
        <div class="m-cover"><div class="cover">${coverHtml(b)}</div></div>
        <div class="m-mid"><strong>${esc(b.title)}</strong><small>${esc(b.author || '—')} · ${esc(b.category || 'General')} · <b>${esc(secCfg(secKey(b)).name)}</b></small>
          <small>${esc((b.file_type || '').toUpperCase())}${b.page_from ? ' · pages ' + b.page_from + '–' + b.page_to : ''}${b.album_id && albums.find(a => a.id === b.album_id) ? ' · ' + esc(albums.find(a => a.id === b.album_id).title) : ''} · ${fmtBytes((b.file_size || 0) + (b.cover_size || 0))} · ${fmtNum(b.views)} views · ${+b.price > 0 ? '৳' + b.price : 'ডাউনলোড বন্ধ'}</small></div>
        <div class="m-act"><button class="icon-btn" data-act="edit" aria-label="Edit">${icon('edit', 18)}</button>
          <button class="icon-btn danger" data-act="del" aria-label="Delete" ${can('books_delete') ? '' : 'hidden'}>${icon('trash', 18)}</button></div></div>`).join('') : '<p class="muted">No books yet.</p>'}
    </div>

    <dialog id="editDlg"><form method="dialog" id="editForm" class="dlg">
      <h3>Edit book</h3>
      <label class="field"><span>Title</span><input id="eTitle" required></label>
      <div class="two"><label class="field"><span>Author</span><input id="eAuthor"></label>
        <label class="field"><span>Category</span><input id="eCat" list="catList"></label></div>
      <label class="field"><span>সেকশন</span>${secSelect('eSec')}</label>
      <div class="two"><label class="field"><span>Album</span><select id="eAlbum"><option value="">— none —</option>${albums.map(a => `<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}</select></label>
        <label class="field"><span>Volume no.</span><input type="number" id="eVol" min="1"></label></div>
      <label class="field"><span>ডাউনলোড মূল্য (৳) <small class="muted">(০ = বন্ধ)</small></span><input type="number" id="ePrice" min="0"></label>
      <label class="field"><span>বই সম্পর্কে (পাঠক দেখবে) <small class="muted">(বাংলায়)</small></span><textarea id="eAbout" rows="6" placeholder="লেখক, বইয়ে কী আছে…"></textarea></label>
      <button class="btn btn-sm btn-gold" id="eAboutAi" type="button">এআই দিয়ে গুগল থেকে লিখুন</button>
      <label class="field"><span>Replace cover photo</span><input type="file" id="eCover" accept="image/*"></label>
      <label class="check"><input type="checkbox" id="eFree"> <span>পেমেন্ট বন্ধ — এই বই সবাই ফ্রিতে ডাউনলোড করতে পারবে</span></label>
      <label class="check"><input type="checkbox" id="eRegen"> <span>Generate a new automatic cover</span></label>
      <label class="check"><input type="checkbox" id="eReset"> <span>Reset view counter to 0</span></label>
      <p class="muted small" id="eStatus"></p>
      <div class="dlg-act"><button class="btn btn-ghost" value="cancel" id="eCancel" type="button">Cancel</button>
        <button class="btn btn-green" id="eSave" type="submit">Save</button></div>
    </form></dialog>`;

  adminAccordion();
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
  $('#pgGo').onclick = () => adminCountPages(false);
  if (!window.__pgAuto) { window.__pgAuto = 1; setTimeout(() => adminCountPages(true), 5000); }   // quietly counts a few books each visit; prices follow
  $('#aaGo').onclick = adminAutoAlbums; $('#abGo').onclick = adminFillAbout; $('#apGo').onclick = () => adminAutoPrices(false); $('#ptGo').onclick = () => Pay.test();
  $('#dfWords').value = store.get('nameWords') || '';
  adminSiteInfo(); adminInbox(); adminTexts(); adminDriveCheck(); adminShrinkCovers(); if (typeof Pay !== 'undefined') { Pay.adminOrders(); Pay.adminMethods(); } if (typeof adminStaff === 'function') adminStaff(); adminSections(); if (typeof Brain !== 'undefined') Brain.admin();
  $('#secGo').onclick = adminCreateSections;
  $$('[data-pre]').forEach(b => b.onclick = () => { $('#secLines').value = PROPHET_PRESETS[b.dataset.pre]; $('#secCat').value = 'Prophets'; });
  $$('[data-al]').forEach(b => b.onclick = async () => {
    const a = albums.find(x => String(x.id) === b.dataset.id); if (!a) return;
    if (b.dataset.al === 'price') { const v = prompt('“' + a.title + '” — পুরো অ্যালবাম ডাউনলোডের মূল্য (৳), ০ = বন্ধ:', a.price || '0'); if (v === null) return; const p = +v; if (!(p >= 0)) { toast('সঠিক সংখ্যা দিন'); return; } const { error } = await sb.from('albums').update({ price: p }).eq('id', a.id); if (error) toast(friendlyErr(error) + ' — supabase_update_v9.sql চালিয়েছেন?', 5000); else { toast('দাম সেট হয়েছে ✓'); ALBUMS = null; renderAdmin(); } }
    else if (b.dataset.al === 'ren') adminAlbumEdit(a.id);
    else if (confirm(`Delete the album “${a.title}”?\n\nThe books inside are kept — they just leave the album.`)) { const { error } = await sb.from('albums').delete().eq('id', a.id); if (error) toast(friendlyErr(error), 4000); else { toast('Album deleted'); renderAdmin(); } }
  });
  $('#addForm').onsubmit = async e => { e.preventDefault(); await adminAddBook(); };
  const sels = () => $$('.bk-sel'), chosen = () => sels().filter(c => c.checked);
  const upd = () => { const n = chosen().length; if ($('#bkN')) { $('#bkN').textContent = n; $('#bkDel').disabled = !n; $('#bkPrice').disabled = !n; $('#bkFree').disabled = !n; $('#bkPaid').disabled = !n; $('#bkMove').disabled = !n; $('#bkSec').disabled = !n; $('#bkOut').disabled = !n; } };
  if ($('#bkAll')) {
    $('#bkAll').onchange = e => { sels().forEach(c => { c.checked = e.target.checked; }); upd(); };
    $('#bkAlbum').onchange = e => { const id = e.target.value; if (!id) return; sels().forEach(c => { const b = books.find(x => String(x.id) === c.value); c.checked = !!b && String(b.album_id) === id; }); upd(); };
    $('#bkDel').onclick = () => adminDeleteMany(chosen().map(c => c.value));
    const moveBooks = async (albumId) => {
      const ids = chosen().map(c => c.value); const patch = { album_id: albumId, album_locked: true };
      if (albumId) { const mx = Math.max(0, ...books.filter(b => String(b.album_id) === String(albumId)).map(b => +b.volume || 0)); const noVol = ids.filter(i => !(books.find(b => String(b.id) === i) || {}).volume);
        if (noVol.length) { /* give volume numbers in the order the books were picked, only to books that have none */ let n = mx; for (const i of noVol) { n++; await sb.from('books').update({ album_id: albumId, volume: n, album_locked: true }).eq('id', i); } }
        const withVol = ids.filter(i => !noVol.includes(i)); if (withVol.length) { const { error } = await sb.from('books').update(patch).in('id', withVol); if (error) { toast('হয়নি: ' + friendlyErr(error)); return; } }
      } else { const { error } = await sb.from('books').update({ album_id: null, album_locked: true }).in('id', ids); if (error) { toast('হয়নি: ' + friendlyErr(error)); return; } }
      toast(albumId ? 'অ্যালবামে ঢুকেছে ✓' : 'অ্যালবাম থেকে বেরিয়েছে ✓'); BOOKS = null; renderAdmin();
    };
    $('#bkMove').onclick = () => { const a = $('#bkMoveTo').value; if (!a) { toast('আগে অ্যালবাম বেছে নিন'); return; } moveBooks(a); };
    $('#bkSec').onclick = async () => {
      const k = $('#bkSecTo').value; if (!k) { toast('আগে সেকশন বেছে নিন'); return; }
      const cfg = secCfg(k), patch = { section: k }; if (cfg.albums === false) { patch.album_id = null; patch.volume = null; }
      const { error } = await sb.from('books').update(patch).in('id', chosen().map(c => c.value));
      toast(error ? 'হয়নি: ' + friendlyErr(error) : '“' + cfg.name + '” সেকশনে সরানো হয়েছে ✓'); if (!error) { BOOKS = null; renderAdmin(); }
    };
    $('#bkOut').onclick = () => { if (confirm('নির্বাচিত বইগুলো অ্যালবাম থেকে বের করবেন? (বই মুছবে না)')) moveBooks(null); };
    const setFree = async f => { const { error } = await sb.from('books').update({ free_download: f }).in('id', chosen().map(c => c.value)); toast(error ? 'হয়নি — supabase_update_v18.sql চালিয়েছেন? ' + friendlyErr(error) : (f ? 'পেমেন্ট বন্ধ — এখন ফ্রি ডাউনলোড ✓' : 'পেমেন্ট চালু ✓')); if (!error) { BOOKS = null; renderAdmin(); } };
    $('#bkFree').onclick = () => setFree(true); $('#bkPaid').onclick = () => setFree(false);
    $('#bkPrice').onclick = async () => {
      const v = prompt('নির্বাচিত ' + chosen().length + 'টি বইয়ের ডাউনলোড মূল্য (৳) — ০ দিলে ডাউনলোড বন্ধ:', '50'); if (v === null) return;
      const p = +v; if (!(p >= 0)) { toast('সঠিক সংখ্যা দিন'); return; }
      const { error } = await sb.from('books').update({ price: p, price_manual: true }).in('id', chosen().map(c => c.value));
      toast(error ? 'হয়নি: ' + friendlyErr(error) : 'দাম বসানো হয়েছে ✓'); if (!error) { BOOKS = null; renderAdmin(); }
    };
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
  const { data, error } = await sb.from('albums').insert({ title: t, description: $('#alDesc').value.trim(), sort: albums.length, section: store.get('libSec') || 'islamic' }).select().single();
  if (error) { toast('Could not create: ' + friendlyErr(error), 5000); return; }
  toast('অ্যালবাম তৈরি হয়েছে ✓ — এবার বই বেছে ঢোকান'); const row = Array.isArray(data) ? data[0] : data; ALBUMS = null;
  if (row && row.id) { await renderAdmin(); adminAlbumEdit(row.id); } else renderAdmin();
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
/* Folder → smart import: same base name (Part 1, Part 2 …) = one album, different names = separate books */
async function importFolderSmart(fid, opt, say) {
  const extra = opt.words || [], sec = opt.section || 'islamic', noAlb = secCfg(sec).albums === false;   // job / general sections: plain list, no albums
  const files = await driveList(fid);
  if (!files.length) throw new Error('No PDF files found in that folder. Check it is shared as “Anyone with the link”.');
  // clean names, drop duplicate copies
  const seen = new Set(), items = [];
  for (const f of files) {
    const p = NameTools.parse(f.name, extra), id = p.key + '|' + (p.vol ?? '');
    if (seen.has(id)) continue; seen.add(id); items.push({ f, ...p });
  }
  let groups = new Map(); items.forEach(it => { if (!groups.has(it.key)) groups.set(it.key, []); groups.get(it.key).push(it); });
  groups = noAlb ? new Map(items.map((it, i) => ['f' + i, [it]])) : NameTools.mergeGroups(groups);
  const live = new Set(items.map(i => i.f.id));
  const { data: albs } = await sb.from('albums').select('*'); const albums = albs || [];
  const { data: allBooks, error: be } = await sb.from('books').select('*').like('file_url', '%drive/v3/files/%'); if (be) throw be;
  const byFile = new Map(); let removed = 0, added = 0;
  const myAlbum = a => a.drive_folder === fid;
  for (const b of allBooks || []) {
    const id = fileIdOf(b.file_url); if (!id) continue;
    const mine = b.drive_folder === fid || albums.some(a => myAlbum(a) && a.id === b.album_id);
    if (mine && !live.has(id)) {                       // file was deleted from Drive → remove from site
      await sb.from('books').delete().eq('id', b.id); removed++;
      if (b.cover_path) { try { await bucket().remove([b.cover_path]); } catch { /* ignore */ } }
    } else byFile.set(id, b);
  }
  const lockedFiles = new Set(); for (const [fid2, bb] of byFile) if (bb.album_locked) lockedFiles.add(fid2);   // books placed by hand: leave their album/volume alone
  if (lockedFiles.size) { const keep = items.filter(i => !lockedFiles.has(i.f.id)); groups = new Map(); keep.forEach(it => { if (!groups.has(it.key)) groups.set(it.key, []); groups.get(it.key).push(it); }); groups = noAlb ? new Map(keep.map((it, i) => ['f' + i, [it]])) : NameTools.mergeGroups(groups); }
  let n = 0, total = items.length, albumCount = 0, singles = 0;
  for (const [, g] of groups) {
    g.sort((x, y) => (x.vol ?? 1e9) - (y.vol ?? 1e9) || x.title.localeCompare(y.title, undefined, { numeric: true }));
    if (g.length >= 2) { const used = new Set(g.map(x => x.vol).filter(v => v != null)); let nx = 1; g.forEach(x => { if (x.vol == null) { while (used.has(nx)) nx++; x._v = nx; used.add(nx); } else x._v = x.vol; }); }
    let album = null;
    if (g.length >= 2) {
      const t = g[0].base;
      album = albums.find(a => myAlbum(a) && a.title === t) || albums.find(a => a.title === t && !a.drive_folder);
      if (album && !album.drive_folder) { await sb.from('albums').update({ drive_folder: fid }).eq('id', album.id); album.drive_folder = fid; }
      if (!album) { const { data, error } = await sb.from('albums').insert({ title: t, description: '', sort: 99, drive_folder: fid, section: sec }).select().single(); if (error) throw error; album = data; albums.push(album); }
      albumCount++;
    } else singles++;
    for (const [i, it] of g.entries()) {
      n++; const old = byFile.get(it.f.id), vol = album ? (it._v) : null, aid = album ? album.id : null;
      if (old) {
        const upd = {}; if (old.title !== it.title) upd.title = it.title; if (old.volume !== vol) upd.volume = vol; if ((old.album_id || null) !== aid) upd.album_id = aid; if (old.drive_folder !== fid) upd.drive_folder = fid; if ((old.section || 'islamic') !== sec) upd.section = sec;
        if (Object.keys(upd).length) await sb.from('books').update(upd).eq('id', old.id);
        continue;
      }
      say(`Book ${n} of ${total}: making the cover…`);
      const url = driveFileUrl(it.f.id); let cover = null;
      try { cover = await Promise.race([pdfCover({ url }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 90000))]); } catch { cover = null; }
      if (!cover) cover = await generateCover(it.title, opt.author || '');
      const path = `covers/${uid()}.jpg`; const cover_url = await uploadTo(path, cover, 'image/jpeg');
      const { error } = await sb.from('books').insert({ title: it.title, author: opt.author || '', category: opt.category || 'General', section: sec, file_url: url, file_path: null, file_type: 'pdf', file_size: 0, cover_url, cover_path: path, cover_size: cover.size, album_id: aid, volume: vol, drive_folder: fid, price: +opt.price || 0 });
      if (error) throw error; added++;
    }
  }
  // tidy: albums of this folder that are now empty are removed; others get a fresh count
  const { data: left } = await sb.from('books').select('album_id');
  const cnt = {}; (left || []).forEach(b => { if (b.album_id) cnt[b.album_id] = (cnt[b.album_id] || 0) + 1; });
  for (const a of albums.filter(myAlbum)) {
    if (!cnt[a.id]) await sb.from('albums').delete().eq('id', a.id);
    else await sb.from('albums').update({ description: cnt[a.id] + (cnt[a.id] === 1 ? ' volume' : ' volumes') }).eq('id', a.id);
  }
  return { albumCount, singles, added, removed, total };
}
window.driveSync = { driveList, folderIdOf };

/* ---------- Saved Drive folders keep themselves up to date ----------
   Whenever the developer opens the site, every folder imported before is checked: new PDFs are added with covers,
   deleted ones disappear. No link and no button. */
async function rememberFolder(fid, opts) {
  try {
    const { data } = await sb.from('site_settings').select('value').eq('key', 'folders').maybeSingle();
    const v = (data && data.value) || {}; v[fid] = { author: opts.author || '', category: opts.category || '', section: opts.section || 'islamic', words: opts.words || [], price: +opts.price || 0 };
    await sb.from('site_settings').upsert({ key: 'folders', value: v });
  } catch { /* table not ready */ }
}
let autoSyncing = false;
async function fixPendingCovers() {
  try {
    const { data } = await sb.from('books').select('id,title,author,file_url').is('cover_url', null).like('file_url', '%drive/v3/files/%').limit(30);
    let n = 0;
    for (const b of data || []) {
      const id = fileIdOf(b.file_url); if (!id) continue;
      let cover = null;
      try { cover = await Promise.race([pdfCover({ url: driveFileUrl(id) }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 90000))]); } catch { cover = null; }
      if (!cover) cover = await generateCover(b.title, b.author);
      const path = `covers/${uid()}.jpg`, url = await uploadTo(path, cover, 'image/jpeg');
      await sb.from('books').update({ cover_url: url, cover_path: path, cover_size: cover.size, file_url: driveFileUrl(id) }).eq('id', b.id); n++;
    }
    if (n) { BOOKS = null; toast(`${n} new book covers made ✓`, 4000); if (/^#\/(library|admin|home)/.test(location.hash)) route(); }
  } catch { /* ignore */ }
}
async function autoSyncFolders(force) {
  if (autoSyncing || !sb || !isAdmin() || !driveKey()) return;
  const last = +(sstore.get('folderSyncAt') || 0);
  if (!force && Date.now() - last < 5 * 60 * 1000) return;   // at most every 5 minutes
  autoSyncing = true; sstore.set('folderSyncAt', String(Date.now()));
  try {
    // 1) books the server added have no cover yet: make it from the first page (or design one)
    await fixPendingCovers();
    // 2) the server (supabase_update_v7.sql) normally keeps the folders in sync; do it here only if it has not run lately
    try {
      const { data: ss } = await sb.from('site_settings').select('value').eq('key', 'syncStatus');
      const at = ss && ss[0] && ss[0].value && Date.parse(ss[0].value.at);
      if (at && Date.now() - at < 3 * 3600 * 1000) { autoSyncing = false; return; }
    } catch { /* continue with the browser sync */ }
    let saved = {}; try { const { data } = await sb.from('site_settings').select('value').eq('key', 'folders'); saved = (data && data[0] && data[0].value) || {}; } catch { /* ignore */ }
    const [{ data: al }, { data: bk }] = await Promise.all([sb.from('albums').select('drive_folder'), sb.from('books').select('drive_folder')]);
    const ids = new Set(Object.keys(saved)); [...(al || []), ...(bk || [])].forEach(r => { if (r.drive_folder) ids.add(r.drive_folder); });
    const words = String(store.get('nameWords') || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean);
    let added = 0, removed = 0;
    for (const fid of ids) {
      const o = saved[fid] || {};
      try { const r = await importFolderSmart(fid, { author: o.author || '', category: o.category || '', section: o.section || 'islamic', words: o.words && o.words.length ? o.words : words, price: +o.price || 0 }, () => {}); added += r.added; removed += r.removed; } catch { /* folder empty or not reachable: leave as is */ }
    }
    if (added || removed) { BOOKS = null; toast(`Drive folders updated: ${added} new, ${removed} removed ✓`, 5000); if (/^#\/(library|admin)/.test(location.hash)) route(); }
  } finally { autoSyncing = false; }
}


async function adminImportFolder() {
  const st = $('#dfStatus'), go = $('#dfGo'); const say = t => { st.textContent = t; st.classList.remove('err-text'); };
  const fid = folderIdOf($('#dfUrl').value);
  if (!fid) { st.textContent = 'Paste the folder link (it contains /folders/…).'; return; }
  go.disabled = true;
  try {
    const words = $('#dfWords').value.split(/[,\n]/).map(x => x.trim()).filter(Boolean); store.set('nameWords', words.join(', '));
    say('Reading the folder…');
    const r = await importFolderSmart(fid, { author: $('#dfAuthor').value.trim(), category: $('#dfCat').value.trim(), section: $('#dfSec').value, words, price: +$('#dfPrice').value || 0 }, say);
    rememberFolder(fid, { author: $('#dfAuthor').value.trim(), category: $('#dfCat').value.trim(), section: $('#dfSec').value, words, price: +$('#dfPrice').value || 0 });
    st.textContent = `Done: ${r.albumCount} albums + ${r.singles} single books (${r.total} files). New: ${r.added}, removed: ${r.removed}.`;
    toast('Folder imported ✓', 4000); BOOKS = null; renderAdmin();
  } catch (e) { st.textContent = 'Stopped: ' + friendlyErr(e); st.classList.add('err-text'); }
  go.disabled = false;
}

async function adminSiteInfo() {
  await Site.load(); const d = Site.dev, c = Site.contact;
  $('#sdName').value = d.name || ''; $('#sdEmail').value = d.email || ''; $('#sdPhone').value = d.phone || ''; $('#sdFb').value = d.facebook || '';
  $('#scTg').value = c.telegram || ''; $('#scMail').value = c.email || ''; $('#scFb').value = c.facebook || ''; $('#stTerms').value = Site.terms || ''; $('#stDhuhr').value = (Site.times || {}).dhuhr || ''; $('#stJum').value = (Site.times || {}).jumuah || ''; $('#stHij').value = (Site.times || {}).hijriAdj || '';
  $('#siteSave').onclick = async () => {
    Site.dev = { name: $('#sdName').value.trim(), email: $('#sdEmail').value.trim(), phone: $('#sdPhone').value.trim(), facebook: $('#sdFb').value.trim() };
    Site.contact = { telegram: $('#scTg').value.trim(), email: $('#scMail').value.trim(), facebook: $('#scFb').value.trim() };
    Site.terms = $('#stTerms').value.trim(); Site.times = { dhuhr: $('#stDhuhr').value, jumuah: $('#stJum').value, hijriAdj: Math.max(-2, Math.min(2, parseInt($('#stHij').value, 10) || 0)) };
    try { await Site.save(); toast('Site info saved ✓'); } catch (e) { toast('Could not save — run supabase_update_v6.sql first. ' + friendlyErr(e), 6000); }
  };
}
async function adminInbox() {
  const box = $('#inboxList'); if (!box) return;
  try {
    const { data, error } = await sb.from('book_requests').select('*').order('created_at', { ascending: false }).limit(100); if (error) throw error;
    if (!data.length) { box.innerHTML = '<p class="muted small">No requests yet.</p>'; return; }
    box.innerHTML = data.map(r => `<div class="req ${r.done ? 'done' : ''}" data-id="${esc(r.id)}">
      <div><b>${r.kind === 'support' ? 'Support' : 'Book request'}</b> · <small class="muted">${esc(new Date(r.created_at).toLocaleString())}</small></div>
      ${r.kind === 'support' ? '' : `<div class="req-t">${esc(r.title)}${r.author ? ' — ' + esc(r.author) : ''}</div>`}
      ${r.message ? `<div class="req-m">${esc(r.message)}</div>` : ''}
      <small class="muted">${esc([r.user_email, r.contact].filter(Boolean).join(' · ') || 'no contact given')}</small>
      <div class="req-a"><button class="btn btn-sm" data-rq="done">${r.done ? 'Undo' : 'Mark done'}</button><button class="btn btn-sm danger-btn" data-rq="del">Delete</button></div></div>`).join('');
    box.onclick = async e => {
      const b = e.target.closest('[data-rq]'); if (!b) return; const row = b.closest('.req'), id = row.dataset.id;
      try {
        if (b.dataset.rq === 'del') { if (!confirm('Delete this message?')) return; await sb.from('book_requests').delete().eq('id', id); }
        else await sb.from('book_requests').update({ done: !row.classList.contains('done') }).eq('id', id);
        adminInbox();
      } catch (err) { toast(friendlyErr(err)); }
    };
  } catch (e) { box.innerHTML = '<p class="muted small">Not available yet — run supabase_update_v6.sql in Supabase. (' + esc(friendlyErr(e)) + ')</p>'; }
}

async function adminFixDriveBooks() {
  const st = $('#dvStatus'), go = $('#dvFix'); st.classList.remove('err-text');
  go.disabled = true;
  try {
    // 0) names with empty "[ ]" — tidy the title and rebuild the cover (first page, or an automatic design)
    const { data: allBooks } = await sb.from('books').select('*');
    const bad = (allBooks || []).filter(b => /[\[(]\s*[\])]/.test(b.title || ''));
    for (const [i, b] of bad.entries()) {
      st.textContent = `Tidying names ${i + 1} of ${bad.length}…`;
      try {
        const title = b.title.replace(/\s*[\[(]\s*[\])]/g, '').trim() || b.title;
        const did = driveId(b.file_url); let cover = null;
        const src = did && driveKey() ? driveFileUrl(did) : (b.file_type === 'pdf' && b.file_url) || null;
        if (src) { try { cover = await Promise.race([pdfCover({ url: src }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 90000))]); } catch { cover = null; } }
        if (!cover) cover = await generateCover(title, b.author);
        const path = `covers/${uid()}.jpg`, upd = { title, cover_url: await uploadTo(path, cover, 'image/jpeg'), cover_path: path, cover_size: cover.size };
        const { error: te } = await sb.from('books').update(upd).eq('id', b.id); if (te) throw te;
        if (b.cover_path) { try { await bucket().remove([b.cover_path]); } catch { /* ignore */ } }
      } catch { /* keep going */ }
    }
    const { data, error } = await sb.from('books').select('*').eq('file_type', 'drive');
    if (error) throw error;
    if (!data.length) { st.textContent = bad.length ? `Done: ${bad.length} names tidied.` : 'No old Drive books found — nothing to convert.'; go.disabled = false; return; }
    let ok = 0, skipped = 0;
    for (const [i, b] of data.entries()) {
      const id = driveId(b.file_url); st.textContent = `Converting ${i + 1} of ${data.length}: ${b.title}…`;
      const autoCover = async () => { if (b.cover_path) return; try { const c = await generateCover(b.title, b.author); const path = `covers/${uid()}.jpg`; const u = await uploadTo(path, c, 'image/jpeg'); await sb.from('books').update({ cover_url: u, cover_path: path, cover_size: c.size }).eq('id', b.id); } catch { /* ignore */ } };
      if (!id) { skipped++; continue; }
      try {
        const meta = await driveApi('files/' + id, { fields: 'mimeType' });
        if (meta.mimeType !== 'application/pdf') { await autoCover(); skipped++; continue; }
        const url = driveFileUrl(id); let cover = null;
        try { cover = await Promise.race([pdfCover({ url }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 90000))]); } catch { cover = null; }
        const upd = { file_url: url, file_type: 'pdf' };
        if (!cover && !b.cover_path) cover = await generateCover(b.title, b.author);
        if (cover) { const path = `covers/${uid()}.jpg`; upd.cover_url = await uploadTo(path, cover, 'image/jpeg'); upd.cover_path = path; upd.cover_size = cover.size; }
        const { error: ue } = await sb.from('books').update(upd).eq('id', b.id); if (ue) throw ue;
        if (cover && b.cover_path) { try { await bucket().remove([b.cover_path]); } catch { /* ignore */ } }
        ok++;
      } catch { await autoCover(); skipped++; }
    }
    st.textContent = `Done: ${ok} converted, ${skipped} skipped (not a shared PDF)` + (bad.length ? `, ${bad.length} names tidied.` : '.'); BOOKS = null; toast('Drive books converted ✓');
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
      const { error } = await sb.from('books').insert({ title: r[0], author: parent.author || '', category: $('#secCat').value.trim() || parent.category || 'General', section: secKey(parent),
        file_url: parent.file_url, file_path: null, file_type: 'pdf', file_size: 0, cover_url, cover_path: path, cover_size: cover.size,
        album_id, volume: i + 1, price: +parent.price || 0, page_from: +r[1], page_to: +r[2] });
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
      file_type = did ? 'drive' : typeFromName(url, 'link'); if (!title && !did) title = titleFromUrl(url);
      if (did) {   // always readable inside the site; the cover comes from the PDF's first page, or is designed automatically
        say('Reading the Drive file…');
        let meta = null, apiErr = '';
        if (driveKey()) { try { meta = await driveApi('files/' + did, { fields: 'name,mimeType' }); } catch (e) { apiErr = friendlyErr(e); } } else apiErr = 'Drive API key missing (js/drivekey.js)';
        if (!title) title = String((meta && meta.name) || '').replace(/\.pdf$/i, '').replace(/_+/g, ' ').trim() || 'Untitled book (edit the title)';
        if (meta && meta.mimeType === 'application/pdf') {
          file_type = 'pdf'; file_url = driveFileUrl(did);
          if (!$('#fCover').files[0]) { say('Making the cover from the first page…'); try { coverBlob = await Promise.race([pdfCover({ url: file_url }), new Promise((_, rj) => setTimeout(() => rj(new Error('timeout')), 90000))]); } catch { coverBlob = null; } }
        } else {
          file_type = 'drive'; file_url = url;   // shown with Google's viewer inside the site; cover is designed automatically
          if (apiErr) ADMIN.note = 'Drive API could not read the file (' + apiErr + '). It is shown with the Google Drive viewer; check that sharing is “Anyone with the link – Viewer”.';
        }
      }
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
    if (custom) { say('Making the cover smaller…'); coverBlob = await shrinkImage(custom); coverType = coverBlob.type || 'image/jpeg'; }
    if (driveCover && !custom) {
      say('Saving book…');
      const { error: e2 } = await sb.from('books').insert({ title, author, category, section: $('#fSec').value, file_url, file_path: null, file_type: 'drive', file_size: 0, cover_url: driveCover, cover_path: null, cover_size: 0, album_id: $('#fAlbum').value || null, volume: +$('#fVol').value || null, price: +$('#fPrice').value || 0 });
      if (e2) throw e2;
      toast('Book added ✓ — Drive books keep their files in Google Drive'); BOOKS = null; renderAdmin(); return;
    }
    if (!coverBlob) { say('First page not available — designing a cover…'); coverBlob = await generateCover(title, author); coverType = 'image/jpeg'; }
    say('Saving cover…');
    const cover_path = `covers/${uid()}.${coverType.includes('png') ? 'png' : coverType.includes('webp') ? 'webp' : 'jpg'}`;
    const cover_url = await uploadTo(cover_path, coverBlob, coverType); uploaded.push(cover_path);
    say('Saving book…');
    const { error } = await sb.from('books').insert({ title, author, category, section: $('#fSec').value, file_url, file_path, file_type, file_size, cover_url, cover_path, cover_size: coverBlob.size, album_id: $('#fAlbum').value || null, volume: +$('#fVol').value || null, price: +$('#fPrice').value || 0 });
    if (error) throw error;
    toast(ADMIN.note ? 'Book added ✓ — ' + ADMIN.note : 'Book added ✓', ADMIN.note ? 9000 : 2500); ADMIN.note = ''; BOOKS = null; renderAdmin();
  } catch (e) {
    if (uploaded.length) { try { await bucket().remove(uploaded); } catch { /* ignore */ } }
    say('Could not add the book: ' + friendlyErr(e)); st.classList.add('err-text'); go.disabled = false;
  }
}

function openEdit(book) {
  const dlg = $('#editDlg'); $('#eTitle').value = book.title; $('#eAuthor').value = book.author || ''; $('#eCat').value = book.category || 'General'; $('#eSec').value = secKey(book);
  $('#eAlbum').value = book.album_id || ''; $('#eVol').value = book.volume || ''; $('#ePrice').value = +book.price || 0; $('#eCover').value = ''; $('#eRegen').checked = false; $('#eReset').checked = false; $('#eStatus').textContent = '';
  $('#eAbout').value = book.about || ''; $('#eFree').checked = !!book.free_download;
  $('#eAboutAi').onclick = async () => { const bt = $('#eAboutAi'); bt.disabled = true; $('#eStatus').textContent = 'গুগলে খুঁজছে…'; try { const t = await aiAbout($('#eTitle').value.trim() || book.title, $('#eAuthor').value.trim(), $('#eCat').value.trim()); if (t) { $('#eAbout').value = t; $('#eStatus').textContent = 'লেখা হয়েছে — দেখে নিয়ে Save চাপুন'; } else $('#eStatus').textContent = 'বইটি নিশ্চিতভাবে চেনা গেল না — নিজে লিখতে পারেন'; } catch (e) { $('#eStatus').textContent = 'হয়নি: ' + friendlyErr(e); } bt.disabled = false; };
  $('#eCancel').onclick = () => dlg.close();
  $('#editForm').onsubmit = async e => {
    e.preventDefault(); const s = $('#eStatus'), b = $('#eSave'); b.disabled = true; s.textContent = 'Saving…';
    try {
      const patch = { title: $('#eTitle').value.trim() || book.title, author: $('#eAuthor').value.trim(), category: $('#eCat').value.trim() || 'General', section: $('#eSec').value, album_id: $('#eAlbum').value || null, volume: +$('#eVol').value || null, price: +$('#ePrice').value || 0 };
      const f = $('#eCover').files[0]; let blob = null, type = 'image/jpeg';
      if (f) { $('#eStatus').textContent = 'Making the cover smaller…'; blob = await shrinkImage(f); type = blob.type || 'image/jpeg'; } else if ($('#eRegen').checked) blob = await generateCover(patch.title, patch.author);
      if (blob) {
        const p = `covers/${uid()}.${type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg'}`;
        patch.cover_url = await uploadTo(p, blob, type); patch.cover_path = p; patch.cover_size = blob.size;
        if (book.cover_path) { try { await bucket().remove([book.cover_path]); } catch { /* ignore */ } }
      }
      if ($('#eReset').checked) patch.views = 0;
      const ab = $('#eAbout').value.trim(); if (ab !== (book.about || '')) { patch.about = ab || null; patch.about_ai = false; }
      if (patch.price !== (+book.price || 0)) patch.price_manual = true;
      patch.free_download = $('#eFree').checked;
      const { error } = await sb.from('books').update(patch).eq('id', book.id);
      if (error) throw error;
      dlg.close(); toast('Saved ✓'); BOOKS = null; renderAdmin();
    } catch (err) { s.textContent = 'Could not save: ' + friendlyErr(err); }
    b.disabled = false;
  };
  dlg.showModal();
}

async function adminAutoAlbums() {
  const out = $('#aaOut'), btn = $('#aaGo'); btn.disabled = true; out.textContent = 'খোঁজা হচ্ছে…';
  try {
    const books = await loadBooks(true), albums = await loadAlbums(true);
    const items = books.filter(b => !b.album_id && secCfg(secKey(b)).albums !== false).map(b => ({ b, ...NameTools.parse(b.title, store.get('nameWords') ? String(store.get('nameWords')).split(',') : []) }));
    let groups = new Map(); items.forEach(it => { if (!groups.has(it.key)) groups.set(it.key, []); groups.get(it.key).push(it); });
    groups = NameTools.mergeGroups(groups);
    const sets = [...groups.values()].filter(g => g.length >= 2);
    if (!sets.length) { out.textContent = 'অ্যালবামে ঢোকানোর মতো একই বইয়ের একাধিক খণ্ড পাওয়া যায়নি।'; btn.disabled = false; return; }
    const names = sets.slice(0, 15).map(g => `• ${g[0].base} (${g.length}টি খণ্ড)`).join('\n');
    if (!confirm(`${sets.length}টি অ্যালবাম বানানো যাবে:\n\n${names}${sets.length > 15 ? '\n…' : ''}\n\nবানাবেন?`)) { out.textContent = 'বাতিল করা হয়েছে।'; btn.disabled = false; return; }
    let made = 0, moved = 0;
    for (const g of sets) {
      g.sort((x, y) => (x.vol ?? 1e9) - (y.vol ?? 1e9) || x.title.localeCompare(y.title, undefined, { numeric: true }));
      const used = new Set(g.map(x => x.vol).filter(v => v != null)); let nx = 1;
      g.forEach(x => { if (x.vol == null) { while (used.has(nx)) nx++; x._v = nx; used.add(nx); } else x._v = x.vol; });
      let al = albums.find(a => a.title === g[0].base);
      if (!al) { const { data, error } = await sb.from('albums').insert({ title: g[0].base, description: '', sort: 99 }).select().single(); if (error) throw error; al = data; albums.push(al); made++; }
      for (const it of g) { const { error } = await sb.from('books').update({ album_id: al.id, volume: it._v }).eq('id', it.b.id); if (error) throw error; moved++; }
    }
    BOOKS = null; ALBUMS = null; out.textContent = `হয়েছে: ${made}টি নতুন অ্যালবাম, ${moved}টি বই সাজানো হয়েছে ✓`;
  } catch (e) { out.textContent = 'হয়নি: ' + friendlyErr(e); }
  btn.disabled = false;
}

async function adminCountPages(auto) {
  const out = $('#pgOut'), btn = $('#pgGo'); if (!out || !btn || btn.disabled) return; btn.disabled = true;
  try {
    if (!window.pdfjsLib) throw new Error('PDF viewer লোড হয়নি');
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    const books = await loadBooks(true), todo = books.filter(b => !b.pages && (b.file_type === 'pdf' || b.file_type === 'drive')).slice(0, auto === true ? 8 : 100000);
    let done = 0, fail = 0;
    for (const b of todo) {
      out.textContent = `গোনা হচ্ছে… ${done + fail}/${todo.length} — ${b.title}`;
      let n = 0;
      if (b.page_from && b.page_to) n = b.page_to - b.page_from + 1;
      else { try { const doc = await openPdfDoc(b); n = doc.numPages; try { doc.destroy(); } catch { /* ignore */ } } catch { n = 0; } }
      if (n > 0) { const up = { pages: n }; if (!b.price_manual && !(+b.price > 0)) up.price = autoPrice(n); const { error } = await sb.from('books').update(up).eq('id', b.id); if (error) { out.textContent = 'সেভ হয়নি — supabase_update_v12.sql চালিয়েছেন? ' + friendlyErr(error); btn.disabled = false; return; } done++; } else fail++;
    }
    BOOKS = null; out.textContent = `শেষ: ${done}টির পেজ গোনা হয়েছে` + (fail ? `, ${fail}টি খোলা যায়নি (পরে আবার চেষ্টা করুন)` : '') + '।';
  } catch (e) { out.textContent = 'হয়নি: ' + friendlyErr(e); }
  btn.disabled = false;
}

async function adminDeleteMany(ids) {
  if (!ids.length) return;
  if (!can('books_delete')) { toast('বই মোছার অনুমতি আপনার নেই'); return; }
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
  if (!can('books_delete')) { toast('বই মোছার অনুমতি আপনার নেই'); return; }
  if (!confirm(`Delete “${book.title}”?\n\nThe book, its cover and its uploaded file will be removed permanently.`)) return;
  try {
    const paths = [book.file_path, book.cover_path].filter(Boolean);
    if (paths.length) { const { error: e1 } = await bucket().remove(paths); if (e1) throw e1; }
    const { error } = await sb.from('books').delete().eq('id', book.id);
    if (error) throw error;
    toast('Book deleted'); BOOKS = null; renderAdmin();
  } catch (e) { toast('Could not delete: ' + friendlyErr(e), 4000); }
}

/* The admin sections are shown as a list of buttons; only the tapped one opens. */
function adminAccordion() {
  const view = $('#view');
  // which sections each permission opens; anything not listed here is developer-only
  const SEC = { books: ['অ্যালবামে গোছান', 'পেজ সংখ্যা', 'Add a book', 'Manage books', 'Views per book', 'Split one PDF', 'Album from a Google', 'Fix old Google', 'Shrink covers', 'Drive check'], albums: ['Albums'], texts: ['Ramadan', 'Site info', 'Site texts'], orders: ['অর্ডার'], requests: ['Requests'] };
  const allowed = t => isAdmin() || Object.entries(SEC).some(([p, ks]) => can(p) && ks.some(k => t.includes(k)));
  const all = $$('#view > .card').filter(c => c.querySelector('.card-title'));
  all.forEach(c => { if (!allowed(c.querySelector('.card-title').textContent)) { c.hidden = true; c.dataset.locked = '1'; } });   // kept in the page (so scripts still bind) but never shown
  const cards = all.filter(c => !c.dataset.locked);
  const ORDER = ['লাইব্রেরির সেকশন', 'অ্যালবামে গোছান', 'পেজ সংখ্যা', 'অ্যাডমিন ও অনুমতি', 'এআই ব্রেন', 'এআই সহকারী', 'অর্ডার', 'পেমেন্ট মাধ্যম', 'Add a book', 'Manage books', 'Views per book', 'Albums', 'Album from a Google', 'Split one PDF', 'Fix old Google', 'Ramadan', 'Shrink covers', 'Drive check', 'Site info', 'Site texts', 'Requests', 'Recent sign-ups'];
  const rank = c => { const t = c.querySelector('.card-title').textContent; const i = ORDER.findIndex(k => t.includes(k)); return i < 0 ? 99 : i; };
  cards.sort((a, b) => rank(a) - rank(b));
  const menu = document.createElement('div'); menu.className = 'adm-menu';
  const first = cards[0]; first.before(menu);
  cards.forEach((c, i) => {
    c.hidden = true; c.dataset.sec = i;
    const h = c.querySelector('.card-title'), ic = h.querySelector('svg');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'adm-btn'; b.dataset.sec = i;
    b.innerHTML = (ic ? ic.outerHTML : '') + '<span></span>'; b.querySelector('span').textContent = h.textContent.replace(/\(\d+\)/, '').split('(')[0].trim();
    menu.appendChild(b);
  });
  const open = i => {
    menu.querySelectorAll('.adm-btn').forEach(b => b.classList.toggle('on', b.dataset.sec === String(i)));
    cards.forEach(c => { c.hidden = c.dataset.sec !== String(i); });
    const c = cards[i]; if (c && !c.hidden) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  menu.onclick = e => { const b = e.target.closest('.adm-btn'); if (!b) return; open(b.classList.contains('on') ? -1 : b.dataset.sec); };
  cards.forEach(c => menu.parentNode.appendChild(c));
}

function adminTexts() {
  const list = $('#txList'); if (!list || typeof I18N === 'undefined') return;
  const all = I18N.list(), ov = I18N.overrides(), draft = { ...ov };
  const draw = () => {
    const q = $('#txQ').value.trim().toLowerCase();
    const rows = all.filter(([k, v]) => !q || k.toLowerCase().includes(q) || v.toLowerCase().includes(q)).slice(0, 40);
    list.innerHTML = rows.length ? rows.map(([k, v]) => `<label class="field tx-row"><span class="tx-k" data-noi18n>${esc(k)}</span>
      <input data-k="${esc(k)}" value="${esc(draft[k] !== undefined ? draft[k] : v)}" data-noi18n>${draft[k] !== undefined ? '<small class="muted" data-noi18n>বদলানো হয়েছে</small>' : ''}</label>`).join('') : '<p class="muted small">Nothing found.</p>';
  };
  $('#txQ').oninput = draw;
  list.oninput = e => {
    const i = e.target.closest('input[data-k]'); if (!i) return; const k = i.dataset.k, orig = Object.fromEntries(all)[k];
    if (i.value.trim() === '' || i.value === orig) delete draft[k]; else draft[k] = i.value;
  };
  $('#txSave').onclick = async () => {
    const st = $('#txStatus'); st.classList.remove('err-text'); st.textContent = 'Saving…';
    try {
      const { error } = await sb.from('site_settings').upsert({ key: 'texts', value: draft }); if (error) throw error;
      I18N.setOverrides(draft); sessionStorage.removeItem('ovReload'); st.textContent = 'Saved ✓ — reloading…'; setTimeout(() => location.reload(), 700);
    } catch (e) { st.textContent = 'Could not save — run supabase_update_v6.sql first. ' + friendlyErr(e); st.classList.add('err-text'); }
  };
  draw();
}

function adminDriveCheck() {
  const go = $('#dcGo'); if (!go) return;
  sb.from('site_settings').select('value').eq('key', 'syncStatus').then(({ data }) => {
    const v = data && data[0] && data[0].value, el = $('#dcSrv'); if (!el) return;
    el.textContent = v ? `সার্ভার সিঙ্ক: শেষবার ${new Date(v.at).toLocaleString('bn-BD')} — ${v.added}টি নতুন, ${v.removed}টি মুছেছে` + (v.errors && v.errors.length ? ' · সমস্যা: ' + v.errors.join('; ') : ' ✓') : 'সার্ভার সিঙ্ক: এখনো চালু হয়নি (SERVER_SETUP.md দেখুন)';
  }, () => {});
  const HINT = { API_KEY_HTTP_REFERRER_BLOCKED: 'This key is restricted to another site address. Add your site (https://NAME.github.io/*) to its allowed referrers.', accessNotConfigured: 'Google Drive API is not enabled in this key\'s project.', SERVICE_DISABLED: 'Google Drive API is not enabled in this key\'s project.', notFound: 'File not found or not shared. Set sharing to “Anyone with the link – Viewer”.', rateLimitExceeded: 'Daily limit of this key is used up.', dailyLimitExceeded: 'Daily limit of this key is used up.', userRateLimitExceeded: 'Too many requests too fast.', forbidden: 'Not allowed — check sharing (Anyone with the link) and the key restrictions.', keyInvalid: 'This key is not valid.', API_KEY_INVALID: 'This key is not valid.' };
  go.onclick = async () => {
    const out = $('#dcOut'), id = driveId($('#dcUrl').value.trim());
    if (!id) { out.textContent = 'This does not look like a Google Drive file link.'; return; }
    const keys = [['Admin key', typeof DRIVE_API_KEY !== 'undefined' ? DRIVE_API_KEY : ''], ...DRIVE_READER_KEYS.map((k, i) => ['Reader key ' + (i + 1), k])].filter(x => x[1]);
    out.textContent = 'Checking…'; go.disabled = true; let lines = [];
    for (const [name, k] of keys) {
      let line = name + ' (…' + k.slice(-4) + '): ';
      try {
        const r = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?fields=name,mimeType,size&supportsAllDrives=true&key=${k}`);
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { const e = (j.error && j.error.errors && j.error.errors[0]) || {}; const why = e.reason || (j.error && j.error.status) || r.status; line += '✗ ' + ((j.error && j.error.message) || r.status) + '\n      → ' + (HINT[why] || HINT[e.reason] || String(why)); }
        else {
          const rr = await fetch(driveReadUrl(id, k), { headers: { Range: 'bytes=0-1023' } }).catch(e => ({ ok: false, status: 'blocked (' + e.message + ')' }));
          line += '✓ ' + j.name + ' · ' + j.mimeType + (j.size ? ' · ' + (j.size / 1048576).toFixed(1) + ' MB' : '') + (rr.ok ? ' · can be read in the site ✓' : '\n      ✗ file body cannot be read: ' + rr.status + (j.mimeType !== 'application/pdf' ? ' (not a PDF)' : ''));
        }
      } catch (e) { line += '✗ ' + e.message + '\n      → The browser could not reach Google (internet, or the key blocks this address).'; }
      lines.push(line); out.textContent = lines.join('\n');
    }
    go.disabled = false;
  };
}

async function adminShrinkCovers() {
  const go = $('#shGo'); if (!go) return;
  go.onclick = async () => {
    const st = $('#shStatus'); go.disabled = true; st.classList.remove('err-text');
    try {
      const { data, error } = await sb.from('books').select('id,cover_url,cover_path,cover_size').not('cover_path', 'is', null).gt('cover_size', 120000);
      if (error) throw error;
      let done = 0, saved = 0;
      for (const [i, b] of (data || []).entries()) {
        st.textContent = `Cover ${i + 1} of ${data.length}…`;
        try {
          const blob = await (await fetch(b.cover_url)).blob(), small = await shrinkImage(blob);
          if (small === blob || small.size >= b.cover_size * 0.8) continue;
          const path = `covers/${uid()}.jpg`, url = await uploadTo(path, small, 'image/jpeg');
          const { error: ue } = await sb.from('books').update({ cover_url: url, cover_path: path, cover_size: small.size }).eq('id', b.id); if (ue) throw ue;
          try { await bucket().remove([b.cover_path]); } catch { /* ignore */ }
          done++; saved += b.cover_size - small.size;
        } catch { /* skip this one */ }
      }
      st.textContent = `Done: ${done} covers shrunk, ${(saved / 1048576).toFixed(1)} MB saved.`; BOOKS = null;
    } catch (e) { st.textContent = 'Stopped: ' + friendlyErr(e); st.classList.add('err-text'); }
    go.disabled = false;
  };
}


/* ---------- Library sections: <select> helper + the developer's section editor ---------- */
function secSelect(id, value) {
  const S = SECTIONS || DEFAULT_SECTIONS, cur = S.some(x => x.key === value) ? value : S[0].key;
  return `<select id="${id}">${S.map(x => `<option value="${esc(x.key)}" ${x.key === cur ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`;
}
async function adminSections() {
  const host = $('#secAdmin'); if (!host) return;
  let list = (SECTIONS || DEFAULT_SECTIONS).map(x => ({ ...x }));
  const books = BOOKS || [];
  const draw = () => {
    host.innerHTML = `<p class="muted small">লাইব্রেরির উপরের ট্যাবগুলো এখান থেকে বদলান। “অ্যালবাম থাকবে” বন্ধ থাকলে ওই সেকশনে বই সরাসরি তালিকায় দেখাবে (চাকরি, সাধারণের মতো)।</p>
      ${list.map((x, i) => `<div class="sec-row glass" data-i="${i}">
        <input class="sec-name" value="${esc(x.name)}" maxlength="40" aria-label="সেকশনের নাম" data-noi18n>
        <label class="check"><input type="checkbox" class="sec-alb" ${x.albums !== false ? 'checked' : ''}> <span>অ্যালবাম থাকবে</span></label>
        <button type="button" class="icon-btn danger sec-del" aria-label="মুছুন" ${list.length < 2 ? 'hidden' : ''}>${icon('trash', 18)}</button>
        <small class="muted" style="grid-column:1/-1">${books.filter(b => secKey(b) === x.key).length}টি বই</small></div>`).join('')}
      <div class="two"><button type="button" class="btn btn-sm btn-green" id="secAdd">${icon('plus', 16)} নতুন সেকশন</button><button type="button" class="btn btn-sm btn-gold" id="secSave">সেভ করুন</button></div>
      <p class="small muted" id="secMsg"></p>`;
    host.querySelectorAll('.sec-row').forEach(r => {
      const i = +r.dataset.i;
      r.querySelector('.sec-name').oninput = e => { list[i].name = e.target.value; };
      r.querySelector('.sec-alb').onchange = e => { list[i].albums = e.target.checked; };
      r.querySelector('.sec-del').onclick = () => { if (confirm('এই সেকশন মুছবেন? এর বইগুলো মুছবে না, প্রথম সেকশনে দেখাবে।')) { list.splice(i, 1); draw(); } };
    });
    $('#secAdd').onclick = () => { list.push({ key: 's' + Date.now().toString(36), name: 'নতুন সেকশন', albums: false }); draw(); };
    $('#secSave').onclick = async () => {
      const clean = list.map(x => ({ key: x.key, name: String(x.name || '').trim(), albums: x.albums !== false })).filter(x => x.name);
      if (!clean.length) { $('#secMsg').textContent = 'অন্তত একটি সেকশন লাগবে।'; return; }
      const { error } = await sb.from('site_settings').upsert({ key: 'sections', value: clean });
      if (error) { $('#secMsg').textContent = 'হয়নি: ' + friendlyErr(error); return; }
      SECTIONS = clean; list = clean.map(x => ({ ...x })); $('#secMsg').textContent = 'সেভ হয়েছে ✓ (অন্য ফর্মে নতুন নাম দেখতে পাতা রিফ্রেশ করুন)'; toast('সেকশন সেভ হয়েছে ✓');
    };
  };
  draw();
}

/* ---------- Album editor (pencil icon): rename, move every book to another album, take books out, bring books in, fix volume numbers ---------- */
async function adminAlbumEdit(albumId) {
  let books = await loadBooks(true), albums = await loadAlbums(true);
  let a = albums.find(x => String(x.id) === String(albumId)); if (!a) return;
  let dlg = $('#albDlg'); if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'albDlg'; document.body.appendChild(dlg); }
  let q = '', changed = false;
  const inside = () => books.filter(b => String(b.album_id) === String(a.id)).sort(sortInAlbum);
  const reload = async () => { BOOKS = null; ALBUMS = null; books = await loadBooks(true); albums = await loadAlbums(true); a = albums.find(x => String(x.id) === String(albumId)) || a; changed = true; };
  const ticked = sel => [...dlg.querySelectorAll(sel + ':checked')].map(c => c.value);
  const upd = async (ids, patch) => { for (const id of ids) { const { error } = await sb.from('books').update(patch(id)).eq('id', id); if (error) throw error; } };
  // keep each book's volume number if it is free in the destination, otherwise give the next free one
  const place = async (ids, destId) => {
    const used = new Set(books.filter(b => String(b.album_id) === String(destId) && !ids.includes(String(b.id))).map(b => +b.volume).filter(Boolean));
    const mv = ids.map(i => books.find(b => String(b.id) === String(i))).filter(Boolean).sort((x, y) => (x.volume ?? 1e9) - (y.volume ?? 1e9) || String(x.title).localeCompare(String(y.title), undefined, { numeric: true }));
    let nx = Math.max(0, ...used) + 1;
    for (const b of mv) { let v = +b.volume; if (!v || used.has(v)) { while (used.has(nx)) nx++; v = nx; } used.add(v); const { error } = await sb.from('books').update({ album_id: destId, volume: v, album_locked: true }).eq('id', b.id); if (error) throw error; }
  };
  const afterEmpty = async () => {
    if (!inside().length && confirm('এই অ্যালবাম এখন খালি। অ্যালবামটা মুছে ফেলবেন?')) { await sb.from('albums').delete().eq('id', a.id); changed = true; dlg.close(); }
  };
  const run = async fn => { try { await fn(); await reload(); draw(); await afterEmpty(); } catch (e) { toast('হয়নি: ' + friendlyErr(e), 5000); } };

  const draw = () => {
    if (!dlg.open) return;
    const ins = inside(), others = albums.filter(x => String(x.id) !== String(a.id));
    const out = books.filter(b => String(b.album_id) !== String(a.id) && (!q || (b.title + ' ' + (b.author || '')).toLowerCase().includes(q))).slice(0, 60);
    dlg.innerHTML = `<div class="dlg alb-dlg">
      <h3>অ্যালবাম সম্পাদনা</h3>
      <div class="two"><label class="field"><span>অ্যালবামের নাম</span><input id="aeName" value="${esc(a.title)}" data-noi18n></label><button class="btn btn-sm btn-gold" id="aeRen" type="button">নাম সেভ</button></div>

      <h4 class="pf-h">ভেতরের বই <small class="muted">(${ins.length}টি)</small></h4>
      ${ins.length ? `<div class="ae-bar"><label class="check"><input type="checkbox" id="aeAll"> <span>সব বেছে নিন</span></label>
        <select id="aeDest"><option value="">কোন অ্যালবামে সরাবেন…</option>${others.map(x => `<option value="${esc(x.id)}">${esc(x.title)}</option>`).join('')}<option value="__new">＋ নতুন অ্যালবাম বানিয়ে সরান</option></select>
        <button class="btn btn-sm btn-green" id="aeMove" type="button">সরান</button>
        <button class="btn btn-sm" id="aeOut" type="button">বের করুন (বাইরে থাকবে)</button>
        <button class="btn btn-sm" id="aeNum" type="button">খণ্ড ১, ২, ৩… করে সাজান</button></div>
      <div class="ae-list">${ins.map(b => `<div class="ae-row"><label class="check"><input type="checkbox" class="ae-in" value="${esc(b.id)}"> <span data-noi18n>${esc(b.title)}</span></label><input class="ae-vol" type="number" min="1" data-id="${esc(b.id)}" value="${b.volume || ''}" placeholder="খণ্ড" aria-label="খণ্ড নম্বর"></div>`).join('')}</div>` : '<p class="muted small">এই অ্যালবামে এখন কোনো বই নেই। নিচ থেকে বই ঢোকান।</p>'}

      <h4 class="pf-h">বাইরের বই ঢোকান</h4>
      <input id="aeQ" type="search" placeholder="বইয়ের নাম খুঁজুন…" value="${esc(q)}" data-noi18n>
      <div class="ae-list">${out.length ? out.map(b => { const al = b.album_id ? albums.find(x => String(x.id) === String(b.album_id)) : null; return `<div class="ae-row"><label class="check"><input type="checkbox" class="ae-out" value="${esc(b.id)}"> <span data-noi18n>${esc(b.title)}</span></label>${al ? `<small class="muted" data-noi18n>${esc(al.title)}</small>` : ''}</div>`; }).join('') : '<p class="muted small">কোনো বই পাওয়া যায়নি।</p>'}</div>
      <button class="btn btn-sm btn-gold" id="aeAdd" type="button">বেছে নেওয়া বইগুলো এই অ্যালবামে ঢোকান</button>
      <div class="dlg-actions"><button class="btn btn-green" id="aeClose" type="button">হয়েছে</button></div></div>`;

    $('#aeClose').onclick = () => dlg.close();
    $('#aeRen').onclick = async () => { const t = $('#aeName').value.trim(); if (!t) return; const { error } = await sb.from('albums').update({ title: t }).eq('id', a.id); if (error) { toast(friendlyErr(error), 4000); return; } await reload(); toast('নাম সেভ হয়েছে ✓'); };
    $('#aeQ').oninput = e => { q = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; draw(); const n = $('#aeQ'); n.focus(); n.setSelectionRange(pos, pos); };
    $('#aeAdd').onclick = () => { const ids = ticked('.ae-out'); if (!ids.length) { toast('আগে বই বেছে নিন'); return; } run(() => place(ids, a.id)); };
    if (ins.length) {
      $('#aeAll').onchange = e => dlg.querySelectorAll('.ae-in').forEach(c => { c.checked = e.target.checked; });
      $('#aeMove').onclick = async () => {
        const ids = ticked('.ae-in'); if (!ids.length) { toast('আগে বই বেছে নিন'); return; }
        let dest = $('#aeDest').value; if (!dest) { toast('কোন অ্যালবামে সরাবেন বেছে নিন'); return; }
        run(async () => {
          if (dest === '__new') {
            const t = prompt('নতুন অ্যালবামের নাম:'); if (!t || !t.trim()) throw new Error('নাম দেওয়া হয়নি');
            const { data, error } = await sb.from('albums').insert({ title: t.trim(), description: '', sort: albums.length, section: a.section || 'islamic' }).select().single(); if (error) throw error;
            dest = (Array.isArray(data) ? data[0] : data).id;
          }
          await place(ids, dest);
        });
      };
      $('#aeOut').onclick = () => { const ids = ticked('.ae-in'); if (!ids.length) { toast('আগে বই বেছে নিন'); return; } if (confirm(ids.length + 'টি বই অ্যালবাম থেকে বের করবেন? (বই মুছবে না, বাইরে থাকবে)')) run(() => upd(ids, () => ({ album_id: null, volume: null, album_locked: true }))); };
      $('#aeNum').onclick = () => { if (confirm('ভেতরের বইগুলোর খণ্ড নম্বর বর্তমান ক্রম অনুযায়ী ১, ২, ৩… করে দেবেন?')) run(async () => { let n = 0; for (const b of ins) { n++; if (+b.volume !== n) { const { error } = await sb.from('books').update({ volume: n, album_locked: true }).eq('id', b.id); if (error) throw error; } } }); };
      dlg.querySelectorAll('.ae-vol').forEach(inp => { inp.onchange = async () => { const v = +inp.value || null; const { error } = await sb.from('books').update({ volume: v, album_locked: true }).eq('id', inp.dataset.id); if (error) { toast(friendlyErr(error), 4000); return; } const bk = books.find(b => String(b.id) === inp.dataset.id); if (bk) bk.volume = v; changed = true; toast('খণ্ড নম্বর সেভ ✓', 1500); }; });
    }
  };
  dlg.onclose = () => { if (changed) { BOOKS = null; ALBUMS = null; renderAdmin(); } };
  dlg.showModal(); draw();
}


/* ---------- automatic download price from the page count ---------- */
function autoPrice(pages) {
  const p = +pages || 0; if (p <= 0) return 0;
  if (p < 100) return 99; if (p < 200) return 149; if (p < 300) return 199; if (p < 400) return 299; if (p < 500) return 399;
  return 499 + 100 * (Math.floor(p / 100) - 5);
}
async function adminAutoPrices(quiet) {
  const out = $('#abOut'); if (!sb) return;
  try {
    const books = await loadBooks(true), todo = books.filter(b => +b.pages > 0 && !(+b.price > 0) && !b.price_manual);
    if (!todo.length) { if (!quiet && out) out.textContent = 'দাম বসানোর মতো বই নেই (পেজ গোনা বাকি থাকলে আগে "পেজ গুনুন" চাপুন)।'; return; }
    const by = {}; todo.forEach(b => (by[autoPrice(b.pages)] ||= []).push(b.id));
    for (const [pr, ids] of Object.entries(by)) { const { error } = await sb.from('books').update({ price: +pr }).in('id', ids); if (error) throw error; }
    BOOKS = null; if (out) out.textContent = todo.length + 'টি বইয়ে দাম বসেছে ✓'; if (!quiet) toast(todo.length + 'টি বইয়ে অটো-দাম বসেছে ✓');
  } catch (e) { if (out) out.textContent = 'দাম বসেনি — supabase_update_v17.sql চালিয়েছেন? ' + friendlyErr(e); }
}

/* ---------- AI "about this book" (Google-searched on the server, always in Bengali) ---------- */
async function aiAbout(title, author, category) {
  const { data } = await sb.auth.getSession(), tok = data && data.session && data.session.access_token;
  if (!tok) throw new Error('লগইন করুন');
  const r = await fetch(CONFIG.SUPABASE_URL + '/functions/v1/ai-chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: CONFIG.SUPABASE_ANON_KEY }, body: JSON.stringify({ mode: 'describe', title, author, category }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error === 'ADMIN_ONLY' ? 'শুধু ডেভেলপার পারবেন' : (j.detail || j.error || 'সার্ভার ত্রুটি ' + r.status) + ' — ai-chat ফাংশন নতুন কোডে ডিপ্লয় করেছেন?');
  return j.about || '';
}
async function adminFillAbout() {
  const out = $('#abOut'), btn = $('#abGo'); btn.disabled = true;
  try {
    const books = await loadBooks(true), albs = await loadAlbums(true);
    const groups = new Map();
    books.filter(b => !b.about).forEach(b => { const k = b.album_id || b.id; (groups.get(k) || groups.set(k, []).get(k)).push(b); });
    const list = [...groups.values()]; let done = 0, skip = 0;
    for (const g of list) {
      const first = g.slice().sort((a, b) => (a.volume || 0) - (b.volume || 0))[0];
      const al = first.album_id && albs.find(a => a.id === first.album_id);
      out.textContent = `লেখা হচ্ছে… ${done + skip}/${list.length} — ${al ? al.title : first.title}`;
      let t = ''; try { t = await aiAbout(al ? al.title : first.title, first.author || '', first.category || ''); } catch (e) { out.textContent = 'থেমে গেছে: ' + friendlyErr(e); btn.disabled = false; return; }
      if (t) { const { data: sv, error } = await sb.from('books').update({ about: t, about_ai: true }).in('id', g.map(x => x.id)).select('id'); if (!error && !(sv && sv.length)) { out.textContent = 'সেভ ব্লক হয়েছে (০টি সারি বদলেছে) — আপনি ডেভেলপার অ্যাকাউন্টে লগইন আছেন তো? supabase_update_v17.sql চালিয়েছেন?'; btn.disabled = false; return; } if (error) { out.textContent = 'সেভ হয়নি — supabase_update_v17.sql চালিয়েছেন? ' + friendlyErr(error); btn.disabled = false; return; } done++; }
      else skip++;
    }
    BOOKS = null; out.textContent = `শেষ: ${done}টি বইয়ের বিবরণ বসেছে` + (skip ? `, ${skip}টি নিশ্চিতভাবে চেনা যায়নি (এডিটে গিয়ে নিজে লিখতে পারেন)` : '') + '।';
  } catch (e) { out.textContent = 'হয়নি: ' + friendlyErr(e); }
  btn.disabled = false;
}
