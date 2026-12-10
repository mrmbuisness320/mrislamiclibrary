/* AI assistant: reader chat (everyone logged in) + admin helper (proposes actions, admin approves with a click). */
const AI = (() => {
  const hist = { user: [], admin: [] };
  let mode = 'user', busy = false;
  const ERR = {
    LOGIN_REQUIRED: 'এআই ব্যবহারের জন্য আগে লগইন করুন।',
    LIMIT: 'আজকের প্রশ্নের সীমা শেষ। কাল আবার চেষ্টা করুন।',
    AI_KEY_MISSING: 'এআই এখনো চালু করা হয়নি (অ্যাডমিন এপিআই চাবি বসাননি)।',
    AI_FAILED: 'এআই সার্ভিস এই মুহূর্তে উত্তর দিতে পারছে না। একটু পরে চেষ্টা করুন।',
    SERVER: 'সার্ভারে সমস্যা হয়েছে। একটু পরে চেষ্টা করুন।'
  };
  const fmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

  async function ask(messages) {
    const { data } = await sb.auth.getSession();
    const tok = data && data.session && data.session.access_token;
    if (!tok) throw { code: 'LOGIN_REQUIRED' };
    let r;
    try { r = await fetch(CONFIG.SUPABASE_URL + '/functions/v1/ai-chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: CONFIG.SUPABASE_ANON_KEY }, body: JSON.stringify({ mode, messages }) }); }
    catch { throw { code: 'NET' }; }
    if (r.status === 404) throw { code: 'NOT_DEPLOYED' };
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw { code: j.error || 'SERVER' };
    return j;
  }

  /* ----- admin actions: only these, only after a click ----- */
  const ALLOWED = ['set_price', 'rename', 'set_author', 'set_category', 'move_to_album', 'remove_from_album', 'set_album_price'];
  function parseActions(text) {
    const m = text.match(/```actions\s*([\s\S]*?)```/); let acts = [];
    if (m) { try { acts = JSON.parse(m[1]); } catch { acts = []; } }
    return { clean: text.replace(/```actions[\s\S]*?```/g, '').trim(), acts: (Array.isArray(acts) ? acts : []).filter(a => a && ALLOWED.includes(a.type)) };
  }
  const titleOf = id => { const b = (BOOKS || []).find(x => String(x.id) === String(id)); return b ? b.title : id; };
  function describe(a) {
    const names = ids => (ids || []).slice(0, 4).map(titleOf).join('، ') + ((ids || []).length > 4 ? ' …+' + ((ids || []).length - 4) : '');
    switch (a.type) {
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
      case 'set_price': if (!(+a.price >= 0)) throw new Error('দাম ঠিক নয়'); return upd({ price: +a.price });
      case 'rename': { const t = String(a.title || '').trim(); if (!t) throw new Error('নাম খালি'); const { error } = await sb.from('books').update({ title: t }).eq('id', a.book_id); if (error) throw error; return; }
      case 'set_author': return upd({ author: String(a.author || '').trim() });
      case 'set_category': return upd({ category: String(a.category || '').trim() || 'General' });
      case 'remove_from_album': return upd({ album_id: null });
      case 'move_to_album': {
        const { data: als } = await sb.from('albums').select('*'); let al = (als || []).find(x => x.title.trim() === String(a.album_title).trim());
        if (!al) { const { data, error } = await sb.from('albums').insert({ title: String(a.album_title).trim(), description: '', sort: (als || []).length }).select().single(); if (error) throw error; al = data; }
        let mx = Math.max(0, ...(BOOKS || []).filter(b => b.album_id === al.id).map(b => +b.volume || 0));
        for (const id of ids) { const b = (BOOKS || []).find(x => String(x.id) === id); const patch = { album_id: al.id }; if (b && !b.volume) patch.volume = ++mx; const { error } = await sb.from('books').update(patch).eq('id', id); if (error) throw error; }
        return;
      }
      case 'set_album_price': { if (!(+a.price >= 0)) throw new Error('দাম ঠিক নয়'); const { data: als } = await sb.from('albums').select('id,title'); const al = (als || []).find(x => x.title.trim() === String(a.album_title).trim()); if (!al) throw new Error('অ্যালবাম পাওয়া যায়নি'); const { error } = await sb.from('albums').update({ price: +a.price }).eq('id', al.id); if (error) throw error; return; }
    }
  }

  function bubble(role, html, acts) {
    const log = $('#aiLog'); if (!log) return;
    const d = document.createElement('div'); d.className = 'ai-msg ' + role; d.innerHTML = `<div class="ai-b">${html}</div>`;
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
      const { clean, acts } = mode === 'admin' ? parseActions(j.reply) : { clean: j.reply, acts: [] };
      h.push({ role: 'assistant', content: j.reply }); wait.remove(); bubble('ai', fmt(clean), acts);
      const l = $('#aiLeft'); if (l) l.textContent = 'আজ আর ' + Pay.bn(j.left) + 'টি প্রশ্ন বাকি';
    } catch (e) {
      h.pop(); wait.remove();
      const msg = e.code === 'NOT_DEPLOYED' ? 'এআই ফাংশন এখনো সুপাবেসে বসানো হয়নি।' : e.code === 'NET' ? 'ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না।' : (ERR[e.code] || ERR.SERVER);
      bubble('ai err', esc(msg));
    }
    busy = false; const s = $('#aiSend'); if (s) s.disabled = false;
  }

  function render() {
    const v = $('#view'), admin = typeof isAdmin === 'function' && isAdmin();
    if (!admin) mode = 'user';
    const h = hist[mode];
    v.innerHTML = `<div class="reader-head"><a class="icon-btn" href="#/home" aria-label="Back">${icon('left')}</a><div class="rh-mid"><strong>${mode === 'admin' ? 'অ্যাডমিন সহকারী' : 'এআই সহকারী'}</strong><small id="aiLeft">বই, ইসলামিক প্রশ্ন ও সাইট নিয়ে জিজ্ঞাসা করুন</small></div></div>
      ${admin ? `<div class="ord-chips"><button type="button" class="chip ${mode === 'user' ? 'on' : ''}" data-m="user">পাঠক চ্যাট</button><button type="button" class="chip ${mode === 'admin' ? 'on' : ''}" data-m="admin">অ্যাডমিন সহকারী</button></div>` : ''}
      <div class="ai-wrap glass"><div id="aiLog" class="ai-log"></div>
        <div class="ai-sugg" id="aiSugg"></div>
        <form id="aiForm" class="ai-form"><textarea id="aiIn" rows="1" maxlength="1500" placeholder="${mode === 'admin' ? 'যেমন: দামহীন বইগুলোর দাম ৫০ করো' : 'যেমন: হাদিসের ভালো বই কোনগুলো?'}"></textarea><button class="cyber-btn" id="aiSend" type="submit" aria-label="পাঠান">${icon('right', 18)}</button></form>
        <p class="ai-note">${mode === 'admin' ? 'এআই শুধু প্রস্তাব দেয়; আপনার অনুমোদন ছাড়া কিছু বদলায় না।' : 'এআই ভুল করতে পারে। ধর্মীয় বিষয়ে আলেমের কাছ থেকে যাচাই করে নিন। স্বপ্নের ব্যাখ্যা শুধু সাধারণ ইঙ্গিত।'}</p></div>`;
    v.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { mode = b.dataset.m; render(); }; });
    const log = $('#aiLog');
    const hello = mode === 'admin' ? 'আসসালামু আলাইকুম! আমি আপনার সহকারী। বইয়ের নাম/ক্যাটাগরি ঠিক করা, অ্যালবামে সাজানো, দাম বসানো — যা বলবেন প্রস্তাব বানিয়ে দেব, আপনি এক ক্লিকে অনুমোদন দেবেন।' : 'আসসালামু আলাইকুম! আমি এই লাইব্রেরির সহকারী। বই খুঁজতে, ইসলামিক প্রশ্নে বা স্বপ্নের সাধারণ ইঙ্গিত জানতে লিখুন।';
    log.innerHTML = ''; bubble('ai', esc(hello));
    h.forEach(m => bubble(m.role === 'user' ? 'me' : 'ai', fmt(m.role === 'user' ? m.content : parseActions(m.content).clean)));
    const sugg = mode === 'admin' ? ['যেসব বইয়ের দাম ০ সেগুলো দেখাও', 'একই বইয়ের আলাদা খণ্ডগুলো খুঁজে অ্যালবামের প্রস্তাব দাও', 'ক্যাটাগরি অমিল আছে কি?'] : ['সিরাত নিয়ে ভালো বই কোনগুলো?', 'নামাজের গুরুত্ব সংক্ষেপে বলুন', 'আমি স্বপ্নে পানি দেখেছি, এর ইঙ্গিত কী?'];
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
    let f = $('#aiFab'); if (!f) { f = document.createElement('a'); f.id = 'aiFab'; f.href = '#/ai'; f.className = 'ai-fab'; f.setAttribute('aria-label', 'এআই সহকারী'); f.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M12 2l1.9 5.6L19.5 9l-5.6 1.9L12 16.5l-1.9-5.6L4.5 9l5.6-1.4z" fill="currentColor"/><path d="M18 14l.9 2.6 2.6.9-2.6.9L18 21l-.9-2.6-2.6-.9 2.6-.9z" fill="currentColor" opacity=".8"/></svg>'; document.body.appendChild(f); }
    f.style.display = location.hash.startsWith('#/ai') ? 'none' : '';
  }
  window.addEventListener('hashchange', fab); window.addEventListener('DOMContentLoaded', fab); if (document.readyState !== 'loading') fab();
  return { render };
})();
function renderAI() { return AI.render(); }
