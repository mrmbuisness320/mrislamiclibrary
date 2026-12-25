/* Paid downloads: reading is free, downloading needs a (manually verified) payment.
   Buyer: price → pick method → pay → send details → order goes  পেন্ডিং → ভেরিফাইড → আনলকিং → আনলকড.
   Developer: Admin → অর্ডার (verify / unlock / reject) and পেমেন্ট মাধ্যম (add / change methods and numbers). */

const Pay = (() => {
  const STEPS = [['pending', 'অর্ডার পেন্ডিং'], ['verified', 'পেমেন্ট ভেরিফাইড'], ['unlocking', 'আনলকিং'], ['unlocked', 'আনলকড']];
  const STATUS_BN = { pending: 'অর্ডার পেন্ডিং', verified: 'পেমেন্ট ভেরিফাইড', unlocking: 'আনলকিং…', unlocked: 'আনলকড — ডাউনলোড করতে পারবেন', rejected: 'বাতিল' };
  const BN = '০১২৩৪৫৬৭৮৯';
  const bn = x => String(x).replace(/\d/g, d => BN[d]);
  const money = n => '৳' + bn(+(+n).toFixed(2));
  const BOLT = '<svg class="bolt" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6z" fill="currentColor"/></svg>';
  let METHODS = null, RATE = 120, DISC = '';

  async function loadMethods() {
    if (METHODS) return METHODS;
    const [{ data: m }, { data: s }] = await Promise.all([
      sb.from('payment_methods').select('*').eq('active', true).order('sort').order('created_at'),
      sb.from('site_settings').select('value').eq('key', 'pay')
    ]);
    METHODS = m || []; const sv = (s && s[0] && s[0].value) || {}, r = +sv.usdRate; if (r > 0) RATE = r; DISC = typeof sv.disclaimer === 'string' ? sv.disclaimer.trim() : '';
    return METHODS;
  }
  const orderNo = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)]; return 'MRM-' + s; };
  const usd = price => Math.ceil(price / RATE * 100) / 100;

  function fileUrl(b) {
    const did = (typeof driveApiId === 'function' && driveApiId(b.file_url)) || (typeof driveId === 'function' && driveId(b.file_url));
    return did ? `https://drive.google.com/uc?export=download&id=${did}` : b.file_url;
  }
  function saveFile(b) {
    const a = document.createElement('a'); a.href = fileUrl(b); a.target = '_blank'; a.rel = 'noopener'; a.download = (b.title || 'book') + '.pdf';
    document.body.appendChild(a); a.click(); a.remove();
  }
  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch { /* ignore */ } t.remove(); }
    if (btn) { const o = btn.textContent; btn.textContent = 'কপি হয়েছে ✓'; btn.classList.add('ok'); setTimeout(() => { btn.textContent = o; btn.classList.remove('ok'); }, 1500); }
  }

  /* ---------- the download button on a book ---------- */
  function buttonHtml(book) {
    if (book.free_download) return `<button class="cyber-btn" id="dlBtn" type="button">${BOLT}<span class="cb-t">ফ্রি ডাউনলোড</span><span class="cb-p">৳০</span><i class="cb-spark"></i></button>`;
    if (!(+book.price > 0)) return '';
    return `<button class="cyber-btn" id="dlBtn" type="button">${BOLT}<span class="cb-t">ডাউনলোড</span><span class="cb-p">${money(book.price)}</span><i class="cb-spark"></i></button>`;
  }
  function bindButton(book) {
    const b = $('#dlBtn'); if (b) b.onclick = () => { if (book.free_download) { saveFile(book); toast('ডাউনলোড শুরু হচ্ছে ✓'); } else start(book); };
  }
  function albumButtonHtml(al, n) {
    if (!(+al.price > 0)) return '';
    return `<button class="cyber-btn" id="dlAlbum" type="button">${BOLT}<span class="cb-t">পুরো অ্যালবাম ডাউনলোড</span><span class="cb-p">${money(al.price)}</span><i class="cb-spark"></i></button><small>${bn(n)}টি খণ্ড একসাথে</small>`;
  }
  function bindAlbum(al, books) {
    const b = $('#dlAlbum'); if (b) b.onclick = () => start({ id: al.id, title: al.title, price: al.price, isAlbum: true, books });
  }
  const isUnlocked = async (col, id) => {
    try { const { data } = await sb.from('orders').select('id').eq(col, id).eq('user_id', SESSION.user.id).eq('status', 'unlocked').limit(1); return !!(data && data[0]); } catch { return false; }
  };
  async function saveAlbum(books) {
    toast('অ্যালবামের ' + bn(books.length) + 'টি বই ডাউনলোড হচ্ছে… ব্রাউজার অনুমতি চাইলে “Allow” দিন', 5000);
    for (const b of books) { saveFile(b); await new Promise(r => setTimeout(r, 1200)); }
  }
  async function start(book) {
    if (book.isAlbum) {
      if (!SESSION || !SESSION.user) { toast('ডাউনলোডের জন্য আগে লগইন করুন'); if (typeof showLogin === 'function') showLogin(); return; }
      let ord = null;
      try { const { data } = await sb.from('orders').select('*').eq('album_id', book.id).eq('user_id', SESSION.user.id).neq('status', 'rejected').order('created_at', { ascending: false }).limit(1); ord = data && data[0]; } catch { /* ignore */ }
      if (ord && ord.status === 'unlocked') { saveAlbum(book.books); return; }
      if (ord) { toast('আপনার অর্ডারটি প্রক্রিয়াধীন আছে'); location.hash = '#/orders'; return; }
      return openSheet(book);
    }
    if (book.free_download) { saveFile(book); toast('ডাউনলোড শুরু হচ্ছে ✓'); return; }
    if (SESSION && SESSION.user && book.album_id && await isUnlocked('album_id', book.album_id)) { saveFile(book); toast('ডাউনলোড শুরু হচ্ছে ✓'); return; }
    return startBook(book);
  }
  async function startBook(book) {
    if (!SESSION || !SESSION.user) { toast('ডাউনলোডের জন্য আগে লগইন করুন'); if (typeof showLogin === 'function') showLogin(); return; }
    let ord = null;
    try {
      const { data } = await sb.from('orders').select('*').eq('book_id', book.id).eq('user_id', SESSION.user.id).neq('status', 'rejected').order('created_at', { ascending: false }).limit(1);
      ord = data && data[0];
    } catch { /* table missing */ }
    if (ord && ord.status === 'unlocked') { saveFile(book); toast('ডাউনলোড শুরু হচ্ছে ✓'); return; }
    if (ord) { toast('আপনার অর্ডারটি প্রক্রিয়াধীন আছে'); location.hash = '#/orders'; return; }
    openSheet(book);
  }

  /* ---------- disclaimer shown before the payment sheet ---------- */
  const DEFAULT_DISC = [
    'বিসমিল্লাহির রাহমানির রাহীম।',
    'এই ওয়েবসাইটে সকল বই পড়া সম্পূর্ণ বিনামূল্যে। শুধু বই ডাউনলোড করার জন্য যে অর্থ নেওয়া হয়, সেটি মূলত একটি অনুদান।',
    'এই ওয়েবসাইটের বই থেকে প্রাপ্ত সমস্ত টাকা ও অনুদান গরিব, দুঃখী ও অভাবী মানুষের মাঝে বিতরণ করা হয়। এর একটি টাকাও ওয়েবসাইটের ডেভেলপার বা মালিক নিজের জন্য গ্রহণ করেন না।',
    'পেমেন্ট করার আগে দয়া করে সঠিক নম্বর ও পরিমাণ যাচাই করে নিন এবং ট্রানজেকশন আইডি ঠিকভাবে লিখুন। ভুল তথ্য দিলে অর্ডার বাতিল হতে পারে।',
    'পেমেন্ট পাঠানোর পর অ্যাডমিন যাচাই করলে তবেই ডাউনলোড খুলবে। এতে কিছু সময় লাগতে পারে — অনুগ্রহ করে ধৈর্য ধরুন। অবস্থা “আমার অর্ডার” পাতায় দেখতে পাবেন।',
    'আল্লাহ আপনার দান কবুল করুন। আমিন।'
  ];
  async function disclaimer() {
    try { await loadMethods(); } catch { /* use default */ }
    const paras = DISC ? DISC.split(/\n\s*\n|\n/).map(x => x.trim()).filter(Boolean) : DEFAULT_DISC;
    return new Promise(res => {
      const m = document.createElement('div'); m.className = 'pay-modal'; document.body.appendChild(m); document.body.classList.add('modal-open');
      m.innerHTML = `<div class="pay-card glass-pop" role="dialog" aria-modal="true"><button class="pay-x" type="button" aria-label="বন্ধ">✕</button>
        <h3>${BOLT} ডাউনলোডের আগে অনুগ্রহ করে জেনে নিন</h3>
        <div class="disc-body">${paras.map(t => `<p>${esc(t)}</p>`).join('')}</div>
        <label class="disc-ok"><input type="checkbox" id="discChk"><span>আমি উপরের কথাগুলো পড়েছি ও সম্মত আছি</span></label>
        <button class="cyber-btn wide" id="discGo" type="button" disabled>${BOLT}<span class="cb-t">চালিয়ে যান</span><i class="cb-spark"></i></button></div>`;
      const done = ok => { m.remove(); document.body.classList.remove('modal-open'); res(ok); };
      m.querySelector('.pay-x').onclick = () => done(false); m.onclick = e => { if (e.target === m) done(false); };
      const chk = m.querySelector('#discChk'), go = m.querySelector('#discGo');
      chk.onchange = () => { go.disabled = !chk.checked; }; go.onclick = () => done(true);
    });
  }

  /* ---------- payment sheet ---------- */
  async function openSheet(book) {
    if (!book.test && !(await disclaimer())) return;
    let methods = [];
    try { methods = await loadMethods(); } catch { /* ignore */ }
    if (!methods.length) { toast('পেমেন্ট মাধ্যম এখনো সেট করা হয়নি'); return; }
    const ono = orderNo(); let cur = methods[0];
    const m = document.createElement('div'); m.className = 'pay-modal'; document.body.appendChild(m); document.body.classList.add('modal-open');
    const close = () => { m.remove(); document.body.classList.remove('modal-open'); };
    const draw = () => {
      const isB = cur.kind === 'binance', dollars = usd(+book.price); let f = Array.isArray(cur.fields) ? cur.fields.slice() : [];
      // Binance: the BUYER types the transaction id of the payment they sent — the site never makes one up
      if (isB && !f.some(x => /ট্রানজেকশন|ট্রানজ্যাকশন|transaction|txid|trx/i.test(x.label))) f.push({ key: 'trx', label: 'Binance ট্রানজেকশন আইডি' });
      m.innerHTML = `<div class="pay-card glass-pop" role="dialog" aria-modal="true">
        <button class="pay-x" type="button" aria-label="বন্ধ">✕</button>
        <h3>${BOLT} ডাউনলোড আনলক করুন</h3>
        <p class="pay-book" data-noi18n>${esc(book.title)}</p>
        <div class="pay-amt"><span>মূল্য</span><b>${money(book.price)}</b>${isB ? `<em>≈ $${bn(dollars.toFixed(2))}</em>` : ''}</div>
        <div class="pay-tabs">${methods.map(x => `<button type="button" class="pay-tab ${x.id === cur.id ? 'on' : ''}" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>
        <div class="pay-info">
          ${cur.account ? `<div class="pay-acc"><small>${isB ? 'Binance UID' : 'নম্বর'}</small><strong data-noi18n>${esc(cur.account)}</strong><button type="button" class="pay-copy" data-copy="${esc(cur.account)}">কপি</button></div>` : '<p class="muted small">অ্যাডমিন এখনো নম্বর বসাননি।</p>'}
          ${cur.note ? `<p class="pay-note">${esc(cur.note)}</p>` : ''}
          ${isB ? `<p class="pay-note">ঠিক <b>$${bn(dollars.toFixed(2))}</b> পাঠান (ফি আপনি বহন করবেন)। ডলার পাঠানোর পর Binance থেকে পাওয়া <b>ট্রানজেকশন আইডি</b> ও আপনার <b>UID</b> নিচে লিখে সাবমিট করুন।</p>` : `<p class="pay-note">ঠিক <b>${money(book.price)}</b> পাঠান, তারপর নিচের তথ্য দিয়ে সাবমিট করুন।</p>`}
        </div>
        <form class="pay-form" id="payForm">
          ${f.map(x => `<label class="field"><span>${esc(x.label)}</span><input data-k="${esc(x.label)}" required autocomplete="off"></label>`).join('')}
          <p class="err-text small" id="payErr"></p>
          <button class="cyber-btn wide" type="submit">${BOLT}<span class="cb-t">সাবমিট করুন</span><i class="cb-spark"></i></button>
        </form></div>`;
      m.querySelector('.pay-x').onclick = close;
      m.querySelectorAll('.pay-tab').forEach(t => { t.onclick = () => { cur = methods.find(x => x.id === t.dataset.id); draw(); }; });
      m.querySelectorAll('.pay-copy').forEach(c => { c.onclick = () => copy(c.dataset.copy, c); });
      m.querySelector('#payForm').onsubmit = async e => {
        e.preventDefault(); const err = m.querySelector('#payErr'), btn = e.submitter || m.querySelector('#payForm button[type=submit]');
        const fields = {}; let bad = '';
        m.querySelectorAll('#payForm input[data-k]').forEach(i => { const v = i.value.trim(); if (v.length < 3) bad = i.dataset.k; fields[i.dataset.k] = v; });
        if (bad) { err.textContent = '“' + bad + '” সঠিকভাবে দিন'; return; }
        if (isB) fields['ডলার'] = '$' + dollars.toFixed(2);
        btn.disabled = true; err.textContent = '';
        try {
          if (book.test) { close(); testResult({ id: 'test', order_no: ono, book_title: book.title, amount: +book.price, method_name: cur.name, method_id: cur.id, fields }); return; }
          const { error } = await sb.from('orders').insert({ order_no: ono, user_email: SESSION.user.email, book_id: book.isAlbum ? null : book.id, album_id: book.isAlbum ? book.id : null, book_title: (book.isAlbum ? 'অ্যালবাম: ' : '') + book.title, amount: +book.price, method_id: cur.id, method_name: cur.name, fields, status: 'pending' });
          if (error) throw error;
          close(); toast('অর্ডার জমা হয়েছে ✓', 3000); location.hash = '#/orders';
        } catch (x) { err.textContent = 'জমা হয়নি: ' + friendlyErr(x); btn.disabled = false; }
      };
    };
    m.onclick = e => { if (e.target === m) close(); };
    draw();
  }

  /* ---------- my orders (tracker with animations) ---------- */
  const IC = {
    pending: '<svg viewBox="0 0 24 24"><path d="M6 2h12M6 22h12M7 2c0 6 5 6 5 10s-5 4-5 10M17 2c0 6-5 6-5 10s5 4 5 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    verified: '<svg viewBox="0 0 24 24"><path class="draw" d="M4 12.5 9.5 18 20 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    unlocking: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path class="shackle" d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    unlocked: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 11V8a4 4 0 0 1 7.5-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };
  const seen = {};   // order id → last shown status (to play the unlocking animation once)
  let timer = null;

  function orderCard(o, shown) {
    const idx = Math.max(0, STEPS.findIndex(s => s[0] === shown));
    if (shown === 'rejected') {
      return `<article class="ord glass ord-rej"><header><b data-noi18n>${esc(o.book_title)}</b><small data-noi18n>${esc(o.order_no)} · ${esc(o.method_name)} · ${money(o.amount)}</small></header>
        <div class="ord-x"><span class="ord-xi">✕</span><div><b>অর্ডার বাতিল হয়েছে</b><small data-noi18n>${esc(o.note || 'পেমেন্ট যাচাই করা যায়নি। সঠিক তথ্য দিয়ে আবার চেষ্টা করুন।')}</small></div></div></article>`;
    }
    return `<article class="ord glass st-${shown}" data-id="${esc(o.id)}"><header><b data-noi18n>${esc(o.book_title)}</b><small data-noi18n>${esc(o.order_no)} · ${esc(o.method_name)} · ${money(o.amount)}</small></header>
      <ol class="steps">${STEPS.map(([k, label], i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}"><span class="dot">${i < idx ? IC.verified : IC[k]}</span><em>${label}</em></li>`).join('')}</ol>
      <div class="ord-bar ${shown === 'unlocking' ? 'run' : ''}"><i style="width:${Math.round((idx + (shown === 'unlocked' ? 0 : .5)) / (STEPS.length - 1) * 100)}%"></i></div>
      <p class="ord-msg">${STATUS_BN[shown]}</p>
      ${shown === 'unlocked' ? `<button class="cyber-btn" ${o.album_id ? `data-al="${esc(o.album_id)}"` : `data-dl="${esc(o.book_id || '')}"`} type="button">${BOLT}<span class="cb-t">${o.album_id ? 'পুরো অ্যালবাম ডাউনলোড' : 'ডাউনলোড'}</span><i class="cb-spark"></i></button>` : ''}
    </article>`;
  }
  async function renderOrders() {
    const v = $('#view');
    v.innerHTML = `<div class="reader-head"><a class="icon-btn" href="#/home" aria-label="Back">${icon('left')}</a><div class="rh-mid"><strong>আমার অর্ডার</strong><small>পেমেন্টের অবস্থা এখানে দেখুন</small></div></div><div id="ordList">${loadingBlock('লোড হচ্ছে…')}</div>`;
    if (!SESSION || !SESSION.user) { $('#ordList').innerHTML = '<div class="card notice"><p>অর্ডার দেখতে আগে লগইন করুন।</p></div>'; return; }
    let first = true;
    const load = async () => {
      const list = $('#ordList'); if (!list) return;
      const { data, error } = await sb.from('orders').select('*').eq('user_id', SESSION.user.id).order('created_at', { ascending: false });
      if (error) { list.innerHTML = errorBlock('অর্ডার পাওয়া যায়নি', friendlyErr(error)); return; }
      const rows = data || [];
      list.innerHTML = rows.length ? rows.map(o => {
        const prev = seen[o.id]; seen[o.id] = o.status;
        // a verified order that was just unlocked: show the "unlocking" step for a moment first
        if (!first && o.status === 'unlocked' && prev && prev !== 'unlocked') { setTimeout(() => { const el = list.querySelector(`[data-id="${o.id}"]`); if (el) el.outerHTML = orderCard(o, 'unlocked'); bindDl(list); }, 2600); return orderCard(o, 'unlocking'); }
        return orderCard(o, o.status);
      }).join('') : '<div class="card notice"><p>এখনো কোনো অর্ডার নেই। বইয়ে “ডাউনলোড” চাপলে এখানে দেখা যাবে।</p></div>';
      first = false; bindDl(list);
    };
    const bindDl = list => { list.querySelectorAll('[data-al]').forEach(b => { b.onclick = async () => { const { data } = await sb.from('books').select('*').eq('album_id', b.dataset.al).order('volume'); if (data && data.length) saveAlbum(data); else toast('অ্যালবামে বই নেই'); }; }); bindBooks(list); };
    const bindBooks = list => list.querySelectorAll('[data-dl]').forEach(b => { b.onclick = async () => { const { data } = await sb.from('books').select('*').eq('id', b.dataset.dl).single(); if (data) { saveFile(data); toast('ডাউনলোড শুরু হচ্ছে ✓'); } else toast('বইটি আর পাওয়া যাচ্ছে না'); }; });
    await load();
    clearInterval(timer); timer = setInterval(() => { if (!$('#ordList')) { clearInterval(timer); return; } load(); }, 7000);
    if (typeof onCleanup === 'function') onCleanup(() => clearInterval(timer));
  }

  /* ---------- developer's payment test: nothing is saved, nobody is charged ---------- */
  function testResult(o) {
    const m = document.createElement('div'); m.className = 'pay-modal'; document.body.appendChild(m); document.body.classList.add('modal-open');
    const close = () => { m.remove(); document.body.classList.remove('modal-open'); };
    const draw = st => {
      m.innerHTML = `<div class="pay-card glass-pop" role="dialog"><button class="pay-x" type="button" aria-label="বন্ধ">✕</button>
        <h3>${BOLT} টেস্ট — ক্রেতা যা দেখবে</h3>
        <p class="muted small">এটা শুধু পরীক্ষা: কোনো অর্ডার সেভ হয়নি। ক্রেতা সাবমিট করলে “আমার অর্ডার” পাতায় নিচের মতো দেখবে; আপনি অর্ডার ভেরিফাই/আনলক করলে ধাপ এগোবে। ধাপ বেছে দেখুন:</p>
        <div class="pay-tabs">${['pending', 'verified', 'unlocking', 'unlocked', 'rejected'].map(k => `<button type="button" class="pay-tab ${k === st ? 'on' : ''}" data-s="${k}">${STATUS_BN[k]}</button>`).join('')}</div>
        ${orderCard(o, st)}
        <details class="small"><summary>ক্রেতার দেওয়া তথ্য (আপনি অ্যাডমিন অর্ডারে এটাই দেখবেন)</summary><pre class="small" data-noi18n>${esc(JSON.stringify(o.fields, null, 2))}</pre></details></div>`;
      m.querySelector('.pay-x').onclick = close; m.onclick = e => { if (e.target === m) close(); };
      m.querySelectorAll('.pay-tab').forEach(t => t.onclick = () => draw(t.dataset.s));
      m.querySelectorAll('[data-dl],[data-al]').forEach(b => b.onclick = () => toast('টেস্ট: আসল অর্ডারে এখানে ফাইল ডাউনলোড শুরু হবে'));
    };
    draw('pending');
  }
  function test() { return openSheet({ id: 'test', title: 'টেস্ট বই (নমুনা)', price: 149, test: true }); }

  /* ---------- admin: orders ---------- */
  const NEXT = { pending: [['verified', 'ভেরিফাই করুন', 'btn-green'], ['rejected', 'বাতিল', 'danger-btn']], verified: [['unlocked', 'আনলক করুন', 'btn-gold'], ['rejected', 'বাতিল', 'danger-btn']], unlocked: [['verified', 'আবার লক করুন', '']], rejected: [['pending', 'পেন্ডিংয়ে ফেরান', '']], unlocking: [['unlocked', 'আনলক করুন', 'btn-gold']] };
  async function adminOrders() {
    const host = $('#ordAdmin'); if (!host) return;
    let filter = 'pending';
    const draw = async () => {
      if (!$('#ordAdmin')) return;
      const { data, error } = await sb.from('orders').select('*').order('created_at', { ascending: false }).limit(200);
      if (error) { host.innerHTML = `<p class="err-text small">অর্ডার লোড হয়নি — supabase_update_v8.sql চালিয়েছেন? ${esc(friendlyErr(error))}</p>`; return; }
      const all = data || [], cnt = s => all.filter(o => o.status === s).length;
      const rows = all.filter(o => filter === 'all' || o.status === filter);
      host.innerHTML = `<div class="ord-chips">${[['pending', 'পেন্ডিং'], ['verified', 'ভেরিফাইড'], ['unlocked', 'আনলকড'], ['rejected', 'বাতিল'], ['all', 'সব']].map(([k, l]) => `<button type="button" class="chip ${filter === k ? 'on' : ''}" data-f="${k}">${l}${k !== 'all' ? ' ' + bn(cnt(k)) : ''}</button>`).join('')}</div>
        ${rows.length ? rows.map(o => `<div class="ord-a glass" data-id="${esc(o.id)}"><div class="oa-h"><b data-noi18n>${esc(o.book_title)}</b><span class="oa-s s-${o.status}">${STATUS_BN[o.status].split(' —')[0]}</span></div>
          <small data-noi18n>${esc(o.order_no)} · ${esc(o.user_email || '')} · ${esc(o.method_name)} · ${money(o.amount)} · ${new Date(o.created_at).toLocaleString('bn-BD')}</small>
          <div class="oa-f" data-noi18n>${Object.entries(o.fields || {}).map(([k, v]) => `<div><i>${esc(k)}</i> <b>${esc(v)}</b></div>`).join('')}</div>
          <div class="oa-b">${(NEXT[o.status] || []).map(([s, l, c]) => `<button type="button" class="btn btn-sm ${c}" data-s="${s}">${l}</button>`).join('')}</div></div>`).join('') : '<p class="muted small">এই তালিকায় কিছু নেই।</p>'}`;
      host.querySelectorAll('.chip').forEach(c => { c.onclick = () => { filter = c.dataset.f; draw(); }; });
      host.querySelectorAll('.ord-a [data-s]').forEach(b => { b.onclick = async () => {
        const id = b.closest('.ord-a').dataset.id, s = b.dataset.s; let note = '';
        if (s === 'rejected') { note = prompt('বাতিলের কারণ (ব্যবহারকারী দেখবে):', 'ট্রানজেকশন আইডি মেলেনি') || ''; if (note === '' && !confirm('কারণ ছাড়া বাতিল করবেন?')) return; }
        b.disabled = true;
        const { error: e } = await sb.from('orders').update({ status: s, note, updated_at: new Date().toISOString() }).eq('id', id);
        if (e) { toast('হয়নি: ' + friendlyErr(e)); b.disabled = false; return; }
        toast('হয়েছে ✓'); draw();
      }; });
    };
    await draw();
    const iv = setInterval(() => { if (!$('#ordAdmin')) clearInterval(iv); else draw(); }, 20000);
  }

  /* ---------- admin: payment methods ---------- */
  async function adminMethods() {
    const host = $('#pmAdmin'); if (!host) return;
    const { data, error } = await sb.from('payment_methods').select('*').order('sort').order('created_at');
    const { data: s } = await sb.from('site_settings').select('value').eq('key', 'pay');
    if (error) { host.innerHTML = `<p class="err-text small">পেমেন্ট মাধ্যম লোড হয়নি — supabase_update_v8.sql চালিয়েছেন? ${esc(friendlyErr(error))}</p>`; return; }
    const rate = (s && s[0] && s[0].value && s[0].value.usdRate) || 120, list = data || [];
    const row = m => `<div class="pm-row glass" data-id="${esc(m.id || '')}">
      <div class="two"><label class="field"><span>নাম</span><input class="pm-name" value="${esc(m.name || '')}" data-noi18n></label>
        <label class="field"><span>ধরন</span><select class="pm-kind"><option value="mobile" ${m.kind !== 'binance' ? 'selected' : ''}>মোবাইল ব্যাংকিং (নম্বর)</option><option value="binance" ${m.kind === 'binance' ? 'selected' : ''}>বাইন্যান্স (UID, ডলার)</option></select></label></div>
      <label class="field"><span>নম্বর / UID</span><input class="pm-acc" value="${esc(m.account || '')}" data-noi18n></label>
      <label class="field"><span>ছোট নির্দেশনা</span><input class="pm-note" value="${esc(m.note || '')}" data-noi18n></label>
      <label class="field"><span>ক্রেতার কাছ থেকে কী কী নেবেন <small class="muted">(কমা দিয়ে আলাদা করুন)</small></span><input class="pm-fields" value="${esc((m.fields || []).map(f => f.label).join(', '))}" data-noi18n></label>
      <div class="two"><label class="toggle"><input type="checkbox" class="pm-act" ${m.active !== false ? 'checked' : ''}><i></i><span>চালু</span></label>
        <label class="field"><span>ক্রম</span><input class="pm-sort" type="number" value="${+m.sort || 99}"></label></div>
      <div class="oa-b"><button type="button" class="btn btn-sm btn-green pm-save">সেভ</button>${m.id ? '<button type="button" class="btn btn-sm danger-btn pm-del">মুছুন</button>' : ''}</div></div>`;
    host.innerHTML = `<label class="field"><span>১ ডলার = কত টাকা (বাইন্যান্সের জন্য)</span><div class="two"><input id="pmRate" type="number" min="1" step="0.5" value="${rate}"><button type="button" class="btn btn-sm btn-gold" id="pmRateSave">সেভ</button></div></label>
      <label class="field"><span>ডাউনলোডের আগের ডিসক্লেইমার <small class="muted">(ফাঁকা রাখলে ডিফল্ট লেখা; প্রতি অনুচ্ছেদ আলাদা লাইনে)</small></span><textarea id="pmDisc" rows="6" data-noi18n>${esc(DISC || DEFAULT_DISC.join('\n\n'))}</textarea></label>
      <button type="button" class="btn btn-sm btn-gold" id="pmDiscSave">ডিসক্লেইমার সেভ করুন</button>
      <div id="pmList">${list.map(row).join('')}</div><button type="button" class="btn btn-gold btn-block" id="pmAdd">+ নতুন পেমেন্ট মাধ্যম</button>`;
    $('#pmDiscSave').onclick = () => $('#pmRateSave').click();
    $('#pmRateSave').onclick = async () => { const r = +$('#pmRate').value; if (!(r > 0)) return; const { error: e } = await sb.from('site_settings').upsert({ key: 'pay', value: { usdRate: r, disclaimer: ($('#pmDisc').value || '').trim() } }); toast(e ? 'হয়নি: ' + friendlyErr(e) : 'ডলারের রেট সেভ হয়েছে ✓'); METHODS = null; DISC = ($('#pmDisc').value || '').trim() === DEFAULT_DISC.join('\n\n') ? '' : ($('#pmDisc').value || '').trim(); };
    const bind = r => {
      r.querySelector('.pm-save').onclick = async () => {
        const f = r.querySelector('.pm-fields').value.split(',').map(x => x.trim()).filter(Boolean).map((label, i) => ({ key: 'f' + (i + 1), label }));
        const body = { name: r.querySelector('.pm-name').value.trim(), kind: r.querySelector('.pm-kind').value, account: r.querySelector('.pm-acc').value.trim(), note: r.querySelector('.pm-note').value.trim(), fields: f, active: r.querySelector('.pm-act').checked, sort: +r.querySelector('.pm-sort').value || 99 };
        if (!body.name) { toast('নাম দিন'); return; }
        const q = r.dataset.id ? sb.from('payment_methods').update(body).eq('id', r.dataset.id) : sb.from('payment_methods').insert(body);
        const { error: e } = await q; if (e) { toast('হয়নি: ' + friendlyErr(e)); return; }
        METHODS = null; toast('সেভ হয়েছে ✓'); adminMethods();
      };
      const d = r.querySelector('.pm-del'); if (d) d.onclick = async () => { if (!confirm('এই পেমেন্ট মাধ্যম মুছবেন?')) return; await sb.from('payment_methods').delete().eq('id', r.dataset.id); METHODS = null; adminMethods(); };
    };
    host.querySelectorAll('.pm-row').forEach(bind);
    $('#pmAdd').onclick = () => { const t = document.createElement('div'); t.innerHTML = row({ kind: 'mobile', fields: [{ label: 'যে নম্বর থেকে টাকা পাঠিয়েছেন' }, { label: 'ট্রানজেকশন আইডি' }], sort: list.length + 1 }); const r = t.firstElementChild; $('#pmList').appendChild(r); bind(r); r.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  }

  return { test, albumButtonHtml, bindAlbum, buttonHtml, bindButton, renderOrders, adminOrders, adminMethods, money, bn };
})();
function renderOrders() { return Pay.renderOrders(); }
