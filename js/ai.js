/* AI assistant: reader chat (everyone logged in) + admin helper (proposes actions, admin approves with a click). */
const AI = (() => {
  const hist = { user: [], admin: [], support: [] };
  let mode = 'user', busy = false;
  const ERR = {
    LOGIN_REQUIRED: 'এআই ব্যবহারের জন্য আগে লগইন করুন।',
    LIMIT: 'আজকের প্রশ্নের সীমা শেষ। কাল আবার চেষ্টা করুন।',
    AI_KEY_MISSING: 'এআই এখনো চালু করা হয়নি (অ্যাডমিন এপিআই চাবি বসাননি)।',
    AI_BUSY: 'এআই এখন ব্যস্ত (সীমা শেষ)। কিছুক্ষণ পর চেষ্টা করুন।',
    AI_FAILED: 'এআই সার্ভিস এই মুহূর্তে উত্তর দিতে পারছে না। একটু পরে চেষ্টা করুন।',
    SERVER: 'সার্ভারে সমস্যা হয়েছে। একটু পরে চেষ্টা করুন।'
  };
  const fmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

  const BASE = `তুমি "MRM Islamic Library" নামের বাংলা ইসলামিক লাইব্রেরি ওয়েবসাইটের সহকারী। সবসময় সহজ, শুদ্ধ বাংলায় উত্তর দাও (আরবি আয়াত/দোয়া আরবিতে লেখা যাবে).
নিয়ম:
- ধর্মীয় বিষয়ে নির্ভরযোগ্য সূত্র (কুরআন, সহিহ হাদিস, প্রসিদ্ধ আলেমদের কিতাব) অনুযায়ী বলো। নিশ্চিত না হলে স্পষ্ট বলো। কখনো হাদিস/আয়াত বানিয়ে বলবে না।
- ফতোয়া বা জটিল মাসআলায় "যোগ্য আলেমের কাছ থেকে যাচাই করে নিন" বলে দাও।
- বইয়ের ভেতরের পাতার লেখা তোমার সামনে নেই; শুধু নিচের তালিকার নাম, লেখক, ক্যাটাগরি জানো। বিষয়বস্তু বলতে হলে সাধারণ জ্ঞান থেকে বলো এবং সেটা জানিয়ে দাও।
- উত্তর পরিষ্কার ও সংক্ষিপ্ত রাখো।`;
  const USER_X = `
তুমি পাঠকদের সাহায্য করো: লাইব্রেরির বই খুঁজে দেওয়া (তালিকা থেকে নাম ধরে সাজেস্ট করো), বইয়ের লেখক/বিষয়/সারাংশ বলা, ইসলামিক প্রশ্নের সাধারণ উত্তর, সাইট ব্যবহারে সাহায্য (বই পড়া ফ্রি; ডাউনলোড পেইড; কুরআন, নামাজের সময়, কিবলা, "আমার অর্ডার" মেনুতে আছে)।
স্বপ্নের ব্যাখ্যা: কুরআন, হাদিস ও ইবনে সিরীন-এর মতো প্রসিদ্ধ ধারা থেকে শুধু সাধারণ ইঙ্গিত দাও। কখনো নিশ্চিত করে বলবে না; ভয় দেখাবে না। শেষে লিখবে: "এটি শুধু সাধারণ ইঙ্গিত, স্বপ্নের ব্যাখ্যা নিশ্চিত নয়; গুরুত্বপূর্ণ বিষয়ে আলেমের পরামর্শ নিন।"
তালিকায় নেই এমন বইকে "আমাদের লাইব্রেরিতে আছে" বলবে না।`;
  const ADMIN_X = `
তুমি সাইটের অ্যাডমিনের (ডেভেলপারের) সহকারী। তার কাজ হালকা করো: বইয়ের নাম/লেখক/ক্যাটাগরি ঠিক করার পরামর্শ, অ্যালবামে সাজানো, দাম নির্ধারণের পরামর্শ, বিবরণ লেখা, সমস্যা ধরিয়ে দেওয়া (একই বইয়ের খণ্ড আলাদা হয়ে আছে, ক্যাটাগরি অমিল, দাম ০)। নিজে থেকেও পরামর্শ দাও।
তুমি নিজে কিছু বদলাতে পারো না। বদলের দরকার হলে উত্তরের শেষে ঠিক এই ফরম্যাটে একটি কোড ব্লক দাও; অ্যাডমিন বাটনে ক্লিক করে অনুমোদন দিলে তবেই হবে:
\`\`\`actions
[{"type":"set_price","book_ids":["id"],"price":50},
 {"type":"rename","book_id":"id","title":"নতুন নাম"},
 {"type":"set_author","book_ids":["id"],"author":"নাম"},
 {"type":"set_category","book_ids":["id"],"category":"হাদিস"},
 {"type":"move_to_album","book_ids":["id"],"album_title":"অ্যালবামের নাম"},
 {"type":"remove_from_album","book_ids":["id"]},
 {"type":"set_album_price","album_title":"অ্যালবামের নাম","price":300},
 {"type":"teach","kind":"qa","question":"প্রশ্ন","answer":"উত্তর"}]
\`\`\`
teach: অ্যাডমিন "এটা শিখে নাও / মনে রাখো / এই প্রশ্নে এই উত্তর দেবে" বললে teach দাও। kind = qa (question লাগবে) | rule | note | support | books (এগুলোতে question ফাঁকা)।
শুধু এই ধরনগুলো ব্যবহার করো; বই মোছা বা অর্ডার অনুমোদনের অ্যাকশন কখনো দেবে না। book_ids অবশ্যই নিচের তালিকার আসল id হতে হবে। অ্যাকশন ছাড়া শুধু কথা হলে কোড ব্লক দিও না।`;

  const today = () => new Date().toISOString().slice(0, 10);
  function useQuota(isAdm) {
    const limit = isAdm ? 200 : 20; let n = 0;
    try { const o = JSON.parse(localStorage.getItem('aiUse') || '{}'); n = o.d === today() ? o.n : 0; } catch { /* ignore */ }
    if (n >= limit) throw { code: 'LIMIT' };
    try { localStorage.setItem('aiUse', JSON.stringify({ d: today(), n: n + 1 })); } catch { /* ignore */ }
    return limit - n - 1;
  }
  // Key kept on the server (Supabase Edge Function "ai-chat") — the safe way. Used when js/aikey.js has no key.
  async function buildCatalog(adm) {
    let books = [], albums = [];
    try { books = await loadBooks(true); albums = await loadAlbums(true); } catch { /* answer without the list */ }
    const al = new Map(albums.map(a => [a.id, a.title]));
    const pg = b => b.pages ? b.pages + ' পেজ' : (b.page_from ? (b.page_to - b.page_from + 1) + ' পেজ' : 'পেজ অজানা');
    const lines = books.slice(0, 450).map(b => adm
      ? `${b.id}|${b.title}|${b.author || '-'}|${b.category || '-'}|৳${b.price || 0}|${al.get(b.album_id) || '-'}|${b.volume || '-'}|${pg(b)}`
      : `${b.title} — ${b.author || 'অজানা'} (${b.category || 'সাধারণ'})${al.get(b.album_id) ? ' [অ্যালবাম: ' + al.get(b.album_id) + ']' : ''}`);
    return { lines, albumsLine: albums.map(a => `${a.title} (৳${a.price || 0})`).join(', '), total: books.length };
  }
  async function askServer(messages) {
    const cat = mode === 'support' ? { lines: [], albumsLine: '' } : await buildCatalog(mode === 'admin' && typeof isAdmin === 'function' && isAdmin());
    const { data } = await sb.auth.getSession();
    const tok = data && data.session && data.session.access_token;
    if (!tok) throw { code: 'LOGIN_REQUIRED' };
    let r;
    try { r = await fetch(CONFIG.SUPABASE_URL + '/functions/v1/ai-chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: CONFIG.SUPABASE_ANON_KEY }, body: JSON.stringify({ mode, messages, catalog: cat.lines.map(l => l.slice(0, 220)), albumsLine: cat.albumsLine.slice(0, 2000) }) }); }
    catch (e) {
      // find out WHY: with no-cors a reply that exists but lacks CORS headers still "succeeds" (opaque)
      let why = navigator.onLine === false ? 'ফোনের নেট বন্ধ' : '';
      if (!why) { try { await fetch(CONFIG.SUPABASE_URL + '/functions/v1/ai-chat', { mode: 'no-cors', cache: 'no-store' }); why = 'সার্ভারে পৌঁছেছে, কিন্তু ব্রাউজার উত্তর নিতে পারছে না (CORS/ফাংশনের কোড ঠিক নেই — ai-chat ফাংশনে ai-chat.ts বসানো আছে তো?)'; } catch { why = 'সুপাবেস সার্ভারে পৌঁছানো যাচ্ছে না (নেট/VPN/অ্যাড-ব্লকার/ফাংশন ডিপ্লয় হয়নি)'; } }
      throw { code: 'NET', detail: why + ' · ' + ((e && e.message) || '') };
    }
    const j = await r.json().catch(() => ({}));
    if (r.status === 404) throw { code: 'SERVER', detail: 'ফাংশন পাওয়া যায়নি (404) — ai-chat নাম ঠিক আছে?' };
    if (!r.ok) throw { code: j.error || 'SERVER', detail: r.status + ' ' + (j.detail || j.message || '') };
    return j;
  }
  async function ask(messages) {
    if (!SESSION || !SESSION.user) throw { code: 'LOGIN_REQUIRED' };
    if (typeof GEMINI_API_KEY === 'undefined' || !GEMINI_API_KEY) return askServer(messages);
    return askDirect(messages);
  }
  async function askDirect(messages) {
    const adm = mode === 'admin' && typeof isAdmin === 'function' && isAdmin();
    const left = useQuota(adm);
    if (mode === 'support') throw { code: 'SERVER', detail: 'সাপোর্ট চ্যাটের জন্য সুপাবেস ফাংশন লাগবে' };
    const cat = await buildCatalog(adm), lines = cat.lines, albums = [{ title: cat.albumsLine, price: 0 }];
    const system = BASE + (adm ? ADMIN_X : USER_X) + `\n\nলাইব্রেরির বই (${lines.length}টি${adm ? '; ফরম্যাট: id|নাম|লেখক|ক্যাটাগরি|দাম|অ্যালবাম|খণ্ড|পেজ সংখ্যা' : ''}):\n` + lines.join('\n') + (adm ? '\n\nঅ্যালবাম: ' + cat.albumsLine : '');
    const contents = messages.slice(-12).map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content).slice(0, 2500) }] }));
    const models = [...new Set([typeof GEMINI_MODEL !== 'undefined' && GEMINI_MODEL, 'gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.0-flash'].filter(Boolean))];
    const body = JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { maxOutputTokens: adm ? 2500 : 1500, temperature: 0.5 } });
    let r = null, detail = '';
    for (const m of models) {
      // keys starting "AQ." are Vertex AI (express mode) keys; "AIza…" keys are Gemini Developer API keys
      const urls = GEMINI_API_KEY.startsWith('AQ.')
        ? [`https://aiplatform.googleapis.com/v1/publishers/google/models/${m}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`]
        : [`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`];
      try { r = await fetch(urls[0], { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }); }
      catch { throw { code: 'NET' }; }
      if (r.ok) break;
      let t = ''; try { t = JSON.stringify((await r.clone().json()).error || {}); } catch { /* ignore */ }
      detail = r.status + ' ' + m + ' ' + t.slice(0, 220); console.warn('Gemini error', detail);
      if (![404, 429, 500, 503].includes(r.status)) break;   // key/permission problems: other models will not help
    }
    if (r.status === 429) throw { code: 'AI_BUSY', detail };
    if (!r.ok) throw { code: 'AI_FAILED', detail };
    const j = await r.json().catch(() => ({}));
    const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
    const reply = parts.map(p => p.text || '').join('\n').trim();
    if (!reply) throw { code: 'AI_FAILED' };
    return { reply, left };
  }

  /* ----- admin actions: only these, only after a click ----- */
  const ALLOWED = ['teach', 'set_price', 'rename', 'set_author', 'set_category', 'move_to_album', 'remove_from_album', 'set_album_price'];
  function parseActions(text) {
    const m = text.match(/```actions\s*([\s\S]*?)```/); let acts = [];
    if (m) { try { acts = JSON.parse(m[1]); } catch { acts = []; } }
    return { clean: text.replace(/```actions[\s\S]*?```/g, '').trim(), acts: (Array.isArray(acts) ? acts : []).filter(a => a && ALLOWED.includes(a.type)) };
  }
  function parseTicket(text) {
    const m = text.match(/```ticket\s*([\s\S]*?)```/); let t = null;
    if (m) { try { const o = JSON.parse(m[1]); if (o && typeof o.summary === 'string' && o.summary.trim()) t = o.summary.trim().slice(0, 600); } catch { t = null; } }
    return { clean: text.replace(/```ticket[\s\S]*?```/g, '').trim(), ticket: t };
  }
  const ticketNo = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)]; return 'TKT-' + s; };
  let lastTicket = '';   // avoid filing the same problem twice in one chat
  // the system files the ticket by itself and returns its number (the AI never invents one)
  async function fileTicket(summary) {
    if (summary === lastTicket) return null;
    const no = ticketNo();
    const convo = (hist.support || []).filter(m => m.role === 'user').slice(-3).map(m => m.content).join(' | ').slice(0, 300);
    const msg = ('[' + no + '] ' + summary + (convo ? '\nব্যবহারকারী লিখেছে: ' + convo : '')).slice(0, 1000);
    try {
      const { error } = await sb.from('book_requests').insert({ kind: 'support', title: 'AI support ' + no, author: '', message: msg, contact: '', user_email: SESSION && SESSION.user ? SESSION.user.email : '' });
      if (error) throw error;
      lastTicket = summary; return no;
    } catch (e) { console.warn('ticket failed', e); return ''; }
  }
  const titleOf = id => { const b = (BOOKS || []).find(x => String(x.id) === String(id)); return b ? b.title : id; };
  function describe(a) {
    const names = ids => (ids || []).slice(0, 4).map(titleOf).join('، ') + ((ids || []).length > 4 ? ' …+' + ((ids || []).length - 4) : '');
    switch (a.type) {
      case 'teach': return `এআই-কে শেখান (${(typeof Brain !== 'undefined' && Brain.KINDS[a.kind] ? Brain.KINDS[a.kind].name : a.kind)}): ${a.question ? '“' + a.question + '” → ' : ''}“${String(a.answer || '').slice(0, 120)}”`;
      case 'set_price': return `দাম ৳${a.price} — ${names(a.book_ids)}`;
      case 'rename': return `নাম বদল: “${titleOf(a.book_id)}” → “${a.title}”`;
      case 'set_author': return `লেখক “${a.author}” — ${names(a.book_ids)}`;
      case 'set_category': return `ক্যাটাগরি “${a.category}” — ${names(a.book_ids)}`;
      case 'move_to_album': return `অ্যালবাম “${a.album_title}”-এ ঢোকান — ${names(a.book_ids)}`;
      case 'remove_from_album': return `অ্যালবাম থেকে বের করুন — ${names(a.book_ids)}`;
      case 'set_album_price': return `অ্যালবাম “${a.album_title}” এর দাম ৳${a.price}`;
    }
  }
  async function run(a) {
    const ids = (a.book_ids || []).map(String);
    const upd = async patch => { const { error } = await sb.from('books').update(patch).in('id', ids); if (error) throw error; };
    switch (a.type) {
      case 'teach': { if (typeof Brain === 'undefined') throw new Error('ব্রেন মডিউল নেই'); await Brain.save({ kind: a.kind, question: a.question, answer: a.answer }); return; }
      case 'set_price': if (!(+a.price >= 0)) throw new Error('দাম ঠিক নয়'); return upd({ price: +a.price, price_manual: true });
      case 'rename': { const t = String(a.title || '').trim(); if (!t) throw new Error('নাম খালি'); const { error } = await sb.from('books').update({ title: t }).eq('id', a.book_id); if (error) throw error; return; }
      case 'set_author': return upd({ author: String(a.author || '').trim() });
      case 'set_category': return upd({ category: String(a.category || '').trim() || 'General' });
      case 'remove_from_album': return upd({ album_id: null, album_locked: true });
      case 'move_to_album': {
        const { data: als } = await sb.from('albums').select('*'); let al = (als || []).find(x => x.title.trim() === String(a.album_title).trim());
        if (!al) { const { data, error } = await sb.from('albums').insert({ title: String(a.album_title).trim(), description: '', sort: (als || []).length }).select().single(); if (error) throw error; al = data; }
        let mx = Math.max(0, ...(BOOKS || []).filter(b => b.album_id === al.id).map(b => +b.volume || 0));
        for (const id of ids) { const b = (BOOKS || []).find(x => String(x.id) === id); const patch = { album_id: al.id, album_locked: true }; if (b && !b.volume) patch.volume = ++mx; const { error } = await sb.from('books').update(patch).eq('id', id); if (error) throw error; }
        return;
      }
      case 'set_album_price': { if (!(+a.price >= 0)) throw new Error('দাম ঠিক নয়'); const { data: als } = await sb.from('albums').select('id,title'); const al = (als || []).find(x => x.title.trim() === String(a.album_title).trim()); if (!al) throw new Error('অ্যালবাম পাওয়া যায়নি'); const { error } = await sb.from('albums').update({ price: +a.price }).eq('id', al.id); if (error) throw error; return; }
    }
  }

  function bubble(role, html, acts, ticket) {
    const log = $('#aiLog'); if (!log) return;
    const d = document.createElement('div'); d.className = 'ai-msg ' + role; d.innerHTML = `<div class="ai-b">${html}</div>`;
    if (ticket) {
      const box = document.createElement('div'); box.className = 'ai-acts ai-ticket';
      box.innerHTML = ticket.no ? `<small>✓ আপনার সমস্যাটি টিমকে জানানো হয়েছে</small><div class="ai-act"><span>টিকিট নম্বর: <b data-noi18n>${esc(ticket.no)}</b></span></div><small>আমাদের টিম খুব দ্রুত আপনার সাথে যোগাযোগ করবে। নম্বরটা সংরক্ষণ করে রাখুন।</small>` : `<small>সমস্যাটি স্বয়ংক্রিয়ভাবে জানানো যায়নি। অনুগ্রহ করে সাপোর্ট পাতার ফর্ম বা টেলিগ্রামে লিখুন।</small>`;
      d.appendChild(box);
    }
    if (acts && acts.length) {
      const box = document.createElement('div'); box.className = 'ai-acts';
      box.innerHTML = `<small>এআই এই কাজগুলো প্রস্তাব করছে — অনুমোদন দিলে হবে:</small>` + acts.map((a, i) => `<div class="ai-act" data-i="${i}"><span data-noi18n>${esc(describe(a))}</span><button class="btn btn-sm btn-green" type="button">অনুমোদন</button></div>`).join('') + (acts.length > 1 ? '<button class="btn btn-sm btn-gold ai-all" type="button">সবগুলো অনুমোদন</button>' : '');
      const doOne = async row => { const btn = row.querySelector('button'); if (btn.disabled) return; btn.disabled = true; btn.textContent = '…'; try { await run(acts[+row.dataset.i]); btn.textContent = 'হয়েছে ✓'; row.classList.add('ok'); BOOKS = null; if (typeof ALBUMS !== 'undefined') ALBUMS = null; } catch (e) { btn.textContent = 'হয়নি'; btn.disabled = false; toast('হয়নি: ' + friendlyErr(e), 4000); } };
      box.querySelectorAll('.ai-act').forEach(r => { r.querySelector('button').onclick = () => doOne(r); });
      const all = box.querySelector('.ai-all'); if (all) all.onclick = async () => { for (const r of box.querySelectorAll('.ai-act')) await doOne(r); };
      d.appendChild(box);
    }
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }

  async function send(text) {
    if (busy || !text.trim()) return; busy = true;
    const h = hist[mode]; h.push({ role: 'user', content: text.trim() }); bubble('me', fmt(text.trim()));
    const wait = bubble('ai', '<span class="ai-dots"><i></i><i></i><i></i></span>');
    $('#aiSend').disabled = true;
    try {
      if (mode === 'admin' && !BOOKS && typeof loadBooks === 'function') { try { BOOKS = null; await loadBooks(true); } catch { /* ignore */ } }
      const j = await ask(h);
      if (!j || typeof j.reply !== 'string') throw { code: 'AI_FAILED', detail: 'সার্ভারের উত্তর ঠিক নয়: ' + JSON.stringify(j).slice(0, 200) };
      const pa = mode === 'admin' ? parseActions(j.reply) : { clean: j.reply, acts: [] };
      const pt = mode === 'support' ? parseTicket(j.reply) : { clean: pa.clean, ticket: null };
      let tk = null; if (pt.ticket) { const no = await fileTicket(pt.ticket); tk = no === null ? null : { no }; }
      h.push({ role: 'assistant', content: j.reply }); wait.remove(); bubble('ai', fmt(pt.clean), pa.acts, tk);
      const l = $('#aiLeft'); if (l) l.textContent = 'আজ আর ' + String(j.left).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) + 'টি প্রশ্ন বাকি';
    } catch (e) {
      h.pop(); if (wait) wait.remove(); console.error('AI error', e); if (!e.detail && e.message) e.detail = 'JS: ' + e.message;
      const msg = e.code === 'NET' ? 'এআই সার্ভারের সাথে যোগাযোগ হচ্ছে না।' : (ERR[e.code] || ERR.SERVER);
      bubble('ai err', esc(msg) + (e.detail && (e.code === 'NET' || (typeof isAdmin === 'function' && isAdmin())) ? `<br><small data-noi18n style="opacity:.8;word-break:break-all">${esc(e.detail)}</small>` : ''));
    }
    busy = false; const s = $('#aiSend'); if (s) s.disabled = false;
  }

  function render() {
    const v = $('#view'), admin = typeof isAdmin === 'function' && isAdmin();
    if (!admin && mode === 'admin') mode = 'user';
    const h = hist[mode];
    v.innerHTML = `<div class="reader-head"><a class="icon-btn" href="#/home" aria-label="Back">${icon('left')}</a><div class="rh-mid"><strong>${mode === 'admin' ? 'অ্যাডমিন সহকারী' : mode === 'support' ? 'সাপোর্ট সহকারী' : 'এআই সহকারী'}</strong><small id="aiLeft">${mode === 'support' ? 'সমস্যা বা প্রশ্ন লিখুন, আমি সাহায্য করব' : 'বই, ইসলামিক প্রশ্ন ও সাইট নিয়ে জিজ্ঞাসা করুন'}</small></div></div>
      <div class="ord-chips"><button type="button" class="chip ${mode === 'user' ? 'on' : ''}" data-m="user">${admin ? 'পাঠক চ্যাট' : 'সাধারণ চ্যাট'}</button><button type="button" class="chip ${mode === 'support' ? 'on' : ''}" data-m="support">সাপোর্ট</button>${admin ? `<button type="button" class="chip ${mode === 'admin' ? 'on' : ''}" data-m="admin">অ্যাডমিন সহকারী</button>` : ''}</div>
      ${mode === 'admin' ? '<div id="aiBrainMini" class="brain-mini"></div>' : ''}
      <div class="ai-wrap glass"><div id="aiLog" class="ai-log"></div>
        <div class="ai-sugg" id="aiSugg"></div>
        <form id="aiForm" class="ai-form"><textarea id="aiIn" rows="1" maxlength="1500" placeholder="${mode === 'admin' ? 'যেমন: দামহীন বইগুলোর দাম ৫০ করো' : mode === 'support' ? 'আপনার সমস্যাটা লিখুন…' : 'যেমন: হাদিসের ভালো বই কোনগুলো?'}"></textarea><button class="cyber-btn" id="aiSend" type="submit" aria-label="পাঠান">${icon('right', 18)}</button></form>
        <p class="ai-note">${mode === 'admin' ? 'এআই শুধু প্রস্তাব দেয়; আপনার অনুমোদন ছাড়া কিছু বদলায় না।' : mode === 'support' ? 'এআই সব সমস্যার সমাধান নাও দিতে পারে; না মিটলে এআই নিজেই টিকিট নম্বরসহ আপনার সমস্যা টিমকে জানিয়ে দেবে। পাসওয়ার্ড বা কার্ড নম্বর লিখবেন না।' : 'এআই ভুল করতে পারে। ধর্মীয় বিষয়ে আলেমের কাছ থেকে যাচাই করে নিন। স্বপ্নের ব্যাখ্যা শুধু সাধারণ ইঙ্গিত।'}</p></div>`;
    v.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { mode = b.dataset.m; render(); }; });
    if (mode === 'admin' && typeof Brain !== 'undefined') { const mb = $('#aiBrainMini'); if (mb) Brain.mini(mb); }
    const log = $('#aiLog');
    const hello = mode === 'support' ? 'আসসালামু আলাইকুম! আমি MRM Islamic Library-র সাপোর্ট সহকারী। আপনার কী সমস্যা হচ্ছে বা কী জানতে চান, লিখুন। আমি সমাধান বলার চেষ্টা করব, না মিটলে টিকিট নম্বর দিয়ে টিমকে জানিয়ে দেব, তারা দ্রুত যোগাযোগ করবে।' : mode === 'admin' ? 'আসসালামু আলাইকুম! আমি আপনার সহকারী। বইয়ের নাম/ক্যাটাগরি ঠিক করা, অ্যালবামে সাজানো, দাম বসানো — যা বলবেন প্রস্তাব বানিয়ে দেব, আপনি এক ক্লিকে অনুমোদন দেবেন।' : 'আসসালামু আলাইকুম! আমি এই লাইব্রেরির সহকারী। বই খুঁজতে, ইসলামিক প্রশ্নে বা স্বপ্নের সাধারণ ইঙ্গিত জানতে লিখুন।';
    log.innerHTML = ''; bubble('ai', esc(hello));
    h.forEach(m => bubble(m.role === 'user' ? 'me' : 'ai', fmt(m.role === 'user' ? m.content : parseTicket(parseActions(m.content).clean).clean)));
    const sugg = mode === 'support' ? ['ভেরিফিকেশন ইমেইল আসছে না', 'পেমেন্ট করেছি কিন্তু ডাউনলোড খুলছে না', 'একটি বই/পাতায় সমস্যা পেয়েছি'] : mode === 'admin' ? ['যেসব বইয়ের দাম ০ সেগুলো দেখাও', 'একই বইয়ের আলাদা খণ্ডগুলো খুঁজে অ্যালবামের প্রস্তাব দাও', 'ক্যাটাগরি অমিল আছে কি?'] : ['সিরাত নিয়ে ভালো বই কোনগুলো?', 'নামাজের গুরুত্ব সংক্ষেপে বলুন', 'আমি স্বপ্নে পানি দেখেছি, এর ইঙ্গিত কী?'];
    $('#aiSugg').innerHTML = h.length ? '' : sugg.map(s => `<button type="button" class="chip">${s}</button>`).join('');
    $('#aiSugg').querySelectorAll('.chip').forEach(c => { c.onclick = () => { $('#aiSugg').innerHTML = ''; send(c.textContent); }; });
    const ta = $('#aiIn');
    ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; };
    ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#aiForm').requestSubmit(); } };
    $('#aiForm').onsubmit = e => { e.preventDefault(); const t = ta.value; ta.value = ''; ta.style.height = 'auto'; $('#aiSugg').innerHTML = ''; send(t); };
    if (!SESSION || !SESSION.user) { $('#aiNote') ; bubble('ai err', 'এআই ব্যবহারের জন্য আগে লগইন করুন।'); }
  }

  /* floating button on every page except the chat itself */
  function fab() {
    let f = $('#aiFab'); if (!f) { f = document.createElement('a'); f.id = 'aiFab'; f.href = '#/ai'; f.className = 'ai-fab'; f.setAttribute('aria-label', 'এআই সহকারী'); f.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 2l1.9 5.6L19.5 9l-5.6 1.9L12 16.5l-1.9-5.6L4.5 9l5.6-1.4z" fill="currentColor"/><path d="M18 14l.9 2.6 2.6.9-2.6.9L18 21l-.9-2.6-2.6-.9 2.6-.9z" fill="currentColor" opacity=".8"/></svg><b>AI</b>'; document.body.appendChild(f); }
    f.style.display = location.hash.startsWith('#/ai') ? 'none' : '';
  }
  window.addEventListener('hashchange', fab); window.addEventListener('DOMContentLoaded', fab); if (document.readyState !== 'loading') fab();
  return { render, openSupport() { mode = 'support'; } };
})();
function renderAI() { return AI.render(); }
