/* Menu (three lines) + Terms / Developer / Support / Contact / Request-a-PDF pages,
   site info stored in Supabase (site_settings, key "site") and edited in Admin. */
Object.assign(ICONS, {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  code: '<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  facebook: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/>',
  bookadd: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M6.5 17A2.5 2.5 0 0 0 4 19.5V21h16M12 7v6M9 10h6"/>'
});

const DEFAULT_TERMS = `১. ভূমিকা
আমাদের ওয়েবসাইট (MRM Islamic Library) ব্যবহার করার জন্য আপনাকে স্বাগতম। এই ওয়েবসাইটটি ভিজিট বা ব্যবহার করার মাধ্যমে আপনি নিচের শর্তাবলীতে পূর্ণ সম্মতি প্রকাশ করছেন। যদি আপনি এই শর্তাবলীর কোনো অংশের সাথে একমত না হন, তবে দয়া করে সাইটটি ব্যবহার করা থেকে বিরত থাকুন।

২. ওয়েবসাইটের ব্যবহারবিধি
 * এই ওয়েবসাইটটি শুধুমাত্র ব্যক্তিগত ও অ-বাণিজ্যিক শিক্ষামূলক উদ্দেশ্যে ব্যবহারের জন্য তৈরি করা হয়েছে।
 * আমাদের ওয়েবসাইট থেকে ডাউনলোডকৃত কোনো পিডিএফ বা কন্টেন্ট কেবলমাত্র ব্যক্তিগত পড়ালেখার কাজে ব্যবহার করা যাবে।
 * কর্তৃপক্ষের লিখিত অনুমতি ছাড়া ওয়েবসাইটের কোনো কন্টেন্ট বাণিজ্যিক উদ্দেশ্যে পুনঃপ্রকাশ, কপি বা পুনর্বিতরণ করা সম্পূর্ণ নিষিদ্ধ।

৩. কপিরাইট ও স্বত্বাধিকার
 * এখানে সংরক্ষিত সমস্ত কন্টেন্ট (পিডিএফ বই, নিবন্ধ এবং অন্যান্য উপকরণ) ইন্টারনেটের বিভিন্ন উন্মুক্ত উৎস (যেমন: ফেসবুক গ্রুপ, টেলিগ্রাম ও অন্যান্য ওয়েবসাইট) থেকে সংগৃহীত।
 * আমরা নিজস্বভাবে কোনো বই স্ক্যান করি না; কেবল ইন্টারনেটে ছড়িয়ে থাকা রিসোর্সগুলো ইউজারদের সুবিধার্থে একত্রে উপস্থাপন করি।
 * ডাউনলোডকৃত কন্টেন্ট ব্যবহারের ক্ষেত্রে কোনো প্রকার কপিরাইট আইন লঙ্ঘিত হলে তার দায়ভার সম্পূর্ণভাবে ব্যবহারকারীর ওপর বর্তাবে।
 * আমরা লেখক ও প্রকাশকদের মেধা স্বত্বকে সম্মান করি। কোনো কপিরাইটযুক্ত কন্টেন্ট সম্পর্কে অভিযোগ থাকলে বা সেটি ওয়েবসাইট থেকে সরিয়ে নিতে চাইলে সরাসরি আমাদের সাথে যোগাযোগ করুন; আমরা দ্রুততম সময়ে সেটি অপসারণ করব।

৪. ব্যবহারকারীর দায়বদ্ধতা
 * ওয়েবসাইট ব্যবহারের মাধ্যমে আপনি অঙ্গীকার করছেন যে, আপনি কোনো অবৈধ বা অনৈতিক কার্যকলাপে লিপ্ত হবেন না।
 * সার্ভারের ক্ষতিসাধন বা সাইটের কার্যকারিতা ব্যাহত করে এমন কোনো কার্যক্রম থেকে বিরত থাকা ব্যবহারকারীর আবশ্যিক দায়িত্ব।

৫. গোপনীয়তা নীতি
 * আমরা আমাদের ব্যবহারকারীদের তথ্যের গোপনীয়তা রক্ষায় দৃঢ়প্রতিজ্ঞ।

৬. তৃতীয় পক্ষের লিঙ্ক
 * আমাদের ওয়েবসাইটে অন্য কোনো ওয়েবসাইটের লিঙ্ক থাকতে পারে। সেই সকল তৃতীয় পক্ষের সাইটের কন্টেন্ট, গোপনীয়তা নীতি বা কার্যক্রমের ওপর আমাদের কোনো নিয়ন্ত্রণ নেই এবং এর জন্য কর্তৃপক্ষ দায়ী থাকবে না।

৭. দায়বদ্ধতার সীমাবদ্ধতা
 * এই ওয়েবসাইটটি 'যেমন আছে' (As-is) ভিত্তিতে প্রদান করা হয়েছে। ওয়েবসাইট ব্যবহারের ফলে প্রত্যক্ষ বা পরোক্ষভাবে কোনো প্রকার ক্ষতির সম্মুখীন হলে কর্তৃপক্ষ তার জন্য দায়ী হবে না।
 * ব্যবহারকারীরা সম্পূর্ণ নিজস্ব ঝুঁকিতে আমাদের সেবা গ্রহণ করবেন।

৮. শর্তাবলীর পরিবর্তন
 * কর্তৃপক্ষ যেকোনো সময় কোনো পূর্ব ঘোষণা ছাড়াই এই শর্তাবলী পরিবর্তন বা পরিমার্জন করার অধিকার সংরক্ষণ করে। পরিবর্তনের সাথে সাথেই তা ওয়েবসাইটে কার্যকর বলে গণ্য হবে।

৯. যোগাযোগ
 * আমাদের শর্তাবলী নিয়ে আপনার কোনো প্রশ্ন বা পরামর্শ থাকলে সরাসরি ইমেইল করুন: connecttomrm320@gmail.com অথবা আমাদের যোগাযোগ পাতা দেখুন।`;

const Site = (() => {
  const S = { dev: { name: 'Developed by MRM App Development', email: '', facebook: '', phone: '' }, contact: { telegram: '', email: '', facebook: '' }, terms: '', times: { dhuhr: '', jumuah: '' } };
  const merge = v => { if (!v) return; ['dev', 'contact'].forEach(k => { if (v[k]) S[k] = { ...S[k], ...v[k] }; }); if (typeof v.terms === 'string') S.terms = v.terms; if (v.times) S.times = { ...S.times, ...v.times }; };
  merge(store.get('siteInfo'));
  S.load = async () => {
    try {
      if (!sb) return S;
      const { data, error } = await sb.from('site_settings').select('value').eq('key', 'site').maybeSingle();
      if (!error && data && data.value) { merge(data.value); store.set('siteInfo', { dev: S.dev, contact: S.contact, terms: S.terms, times: S.times }); }
    } catch { /* table not created yet */ }
    return S;
  };
  S.save = async () => {
    const value = { dev: S.dev, contact: S.contact, terms: S.terms, times: S.times };
    const { error } = await sb.from('site_settings').upsert({ key: 'site', value });
    if (error) throw error; store.set('siteInfo', value);
  };
  const link = (t, kind) => {
    t = String(t || '').trim(); if (!t) return '';
    if (kind === 'mail') return 'mailto:' + t;
    if (kind === 'tel') return 'tel:' + t.replace(/[^\d+]/g, '');
    if (/^https?:\/\//i.test(t)) return t;
    if (kind === 'tg') return 'https://t.me/' + t.replace(/^@/, '').replace(/^t\.me\//i, '');
    if (kind === 'fb') return 'https://' + t.replace(/^\/\//, '');
    return t;
  };
  S.link = link;
  return S;
})();

/* ---------- glass menu ---------- */
const MENU = [
  ['ai', 'search', 'এআই সহকারী', 'বই, প্রশ্ন ও স্বপ্নের ইঙ্গিত'],
  ['orders', 'file', 'আমার অর্ডার', 'ডাউনলোডের পেমেন্ট ও অবস্থা'],
  ['offline', 'download', 'Offline books', 'Books saved on this phone'],
  ['terms', 'file', 'Terms & Conditions', 'Rules for using the site and its books'],
  ['developer', 'code', 'Developer', 'Who built this library'],
  ['support', 'help', 'Support', 'Report a problem or ask for help'],
  ['contact', 'mail', 'Contact', 'Telegram and e-mail'],
  ['request', 'bookadd', 'Request a PDF', 'Ask for a book we do not have']
];
function openMenu() {
  if ($('#menuLayer')) return closeMenu();
  const d = document.createElement('div'); d.id = 'menuLayer'; d.className = 'menu-layer';
  d.innerHTML = `<div class="menu-panel" role="dialog" aria-label="Menu">
    <div class="menu-top"><strong>Menu</strong><button class="icon-btn" data-menu-close aria-label="Close">${icon('x', 22)}</button></div>
    ${SESSION && SESSION.user ? `<a class="menu-item" href="#/profile"><span class="mi-ic"><b>${esc((SESSION.user.email || '?')[0].toUpperCase())}</b></span><span class="mi-tx"><b>My Profile</b><small>${esc(SESSION.user.email || '')}</small></span></a>` : ''}
    ${MENU.map(([r, ic, t, s]) => `<a class="menu-item" href="#/${r}"><span class="mi-ic">${icon(ic, 22)}</span><span class="mi-tx"><b>${t}</b><small>${s}</small></span></a>`).join('')}
    <p class="menu-foot" data-noi18n>MRM Islamic Library</p></div>`;
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-menu-close]') || e.target.closest('.menu-item')) closeMenu(); });
  document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('on'));
}
function closeMenu() { const d = $('#menuLayer'); if (!d) return; d.classList.remove('on'); setTimeout(() => d.remove(), 220); }
document.addEventListener('click', e => { if (e.target.closest('[data-menu]')) openMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

/* ---------- pages ---------- */
const linkBtn = (href, ic, label, cls = 'btn-green') => href ? `<a class="btn ${cls} btn-block" href="${esc(href)}" target="_blank" rel="noopener">${icon(ic, 18)} ${esc(label)}</a>` : '';
const backHead = t => pageHead(t);

async function renderTerms() {
  await Site.load();
  const text = (Site.terms || DEFAULT_TERMS).trim();
  $('#view').innerHTML = backHead('Terms & Conditions') + `<div class="card prose"><div class="terms-text">${esc(text).replace(/\n/g, '<br>')}</div></div>`;
}
async function renderDeveloper() {
  await Site.load(); const d = Site.dev;
  const btns = linkBtn(Site.link(d.email, 'mail'), 'mail', d.email, 'btn-green') + linkBtn(Site.link(d.facebook, 'fb'), 'facebook', 'Facebook page', 'btn-green') + linkBtn(Site.link(d.phone, 'tel'), 'phone', d.phone, 'btn-green');
  $('#view').innerHTML = backHead('Developer') + `<div class="card center dev-card">
    <div class="dev-logo">${icon('code', 40)}</div><h2>${esc(d.name || 'Developed by MRM App Development')}</h2>
    <p class="muted">App, website and video-editing work by MRM.</p>
    <div class="stack">${btns || '<p class="muted small">Contact details will be added soon.</p>'}</div></div>`;
}
async function renderContact() {
  await Site.load(); const c = Site.contact;
  const btns = linkBtn(Site.link(c.telegram, 'tg'), 'send', 'Telegram', 'btn-gold') + linkBtn(Site.link(c.email, 'mail'), 'mail', c.email, 'btn-green') + linkBtn(Site.link(c.facebook, 'fb'), 'facebook', 'Facebook', 'btn-green');
  $('#view').innerHTML = backHead('Contact') + `<div class="card center"><h3>Get in touch</h3><p class="muted">Questions, suggestions or a copyright request? Reach us here.</p>
    <div class="stack">${btns || '<p class="muted small">Contact details will be added soon.</p>'}</div></div>`;
}

const RATE = 'lastReq';
function requestForm(kind) {
  const sup = kind === 'support';
  return `<div class="card"><form id="rqForm" class="stack" autocomplete="off">
    ${sup ? '' : `<label class="field"><span>Book name *</span><input id="rqTitle" maxlength="150" required placeholder="e.g. Riyadus Salihin"></label>
    <label class="field"><span>Author (optional)</span><input id="rqAuthor" maxlength="100"></label>`}
    <label class="field"><span>${sup ? 'Your message *' : 'Note (optional)'}</span><textarea id="rqMsg" rows="${sup ? 5 : 3}" maxlength="1000" ${sup ? 'required' : ''} placeholder="${sup ? 'Describe the problem or your question…' : 'Edition, language, volume…'}"></textarea></label>
    <label class="field"><span>Your e-mail or phone (optional, so we can reply)</span><input id="rqContact" maxlength="120"></label>
    <button class="btn btn-gold btn-block" id="rqGo" type="submit">${icon('send', 18)} ${sup ? 'Send message' : 'Send request'}</button>
    <p class="small muted" id="rqSt"></p></form></div>`;
}
function bindRequest(kind) {
  const f = $('#rqForm'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault(); const st = $('#rqSt'), go = $('#rqGo'); st.classList.remove('err-text');
    if (!sb) { st.textContent = 'The site is not connected to the database yet.'; return; }
    const last = +store.get(RATE) || 0; if (Date.now() - last < 20000) { st.textContent = 'Please wait a few seconds before sending again.'; return; }
    const row = { kind, title: kind === 'support' ? 'Support message' : $('#rqTitle').value.trim(), author: kind === 'support' ? '' : $('#rqAuthor').value.trim(), message: $('#rqMsg').value.trim(), contact: $('#rqContact').value.trim(), user_email: SESSION && SESSION.user ? SESSION.user.email : '' };
    if (!row.title || (kind === 'support' && !row.message)) { st.textContent = 'Please fill the required field.'; return; }
    go.disabled = true;
    try {
      const { error } = await sb.from('book_requests').insert(row); if (error) throw error;
      store.set(RATE, Date.now()); f.reset(); st.textContent = kind === 'support' ? 'Thank you! Your message was sent to the developer.' : 'Thank you! Your request was sent. We will try to add the book.';
      toast('Sent ✓');
    } catch (err) { st.textContent = 'Could not send: ' + friendlyErr(err) + ' (the developer needs to run supabase_update_v6.sql)'; st.classList.add('err-text'); }
    go.disabled = false;
  };
}
async function renderSupport() {
  await Site.load(); const c = Site.contact;
  const btns = linkBtn(Site.link(c.telegram, 'tg'), 'send', 'Chat on Telegram', 'btn-gold') + linkBtn(Site.link(c.email, 'mail'), 'mail', c.email, 'btn-green');
  $('#view').innerHTML = backHead('Support') + `<div class="card center"><h3>Need help?</h3><p class="muted">Tell us about a problem, a wrong book or anything else. You can also write directly:</p><div class="stack"><a class="btn btn-green" id="aiSupBtn" href="#/ai" data-noi18n>এআই সাপোর্টের সাথে কথা বলুন</a>${btns || ''}</div></div>` + requestForm('support');
  const sb2 = $('#aiSupBtn'); if (sb2) sb2.onclick = () => { if (typeof AI !== 'undefined') AI.openSupport(); };
  bindRequest('support');
}
async function renderRequest() {
  $('#view').innerHTML = backHead('Request a PDF') + `<div class="card"><p class="muted">Cannot find a book in the library? Write its name and we will try to add it.</p></div>` + requestForm('request');
  bindRequest('request');
}
const PAGE_ROUTES = { ai: () => renderAI(), orders: () => renderOrders(), offline: () => renderOffline(), terms: renderTerms, developer: renderDeveloper, contact: renderContact, support: renderSupport, request: renderRequest };

/* ---------- smart names for Drive folder import ---------- */
const NameTools = (() => {
  const WORDS = ['boimate', 'bdebooks', 'banglapdf', 'pdfdrive', 'pdf drive', 'free download', 'download', 'www', 'telegram', 'whatsapp', 'facebook', 'join us', 'islamic book bd', 'mrm islamic library', 'mrmislamiclibrary', 'scanned by', 'uploaded by', 'ebook', 'e-book'];
  const BN = '০১২৩৪৫৬৭৮৯', ORD = { 'প্রথম': 1, 'দ্বিতীয়': 2, 'তৃতীয়': 3, 'চতুর্থ': 4, 'পঞ্চম': 5, 'ষষ্ঠ': 6, 'সপ্তম': 7, 'অষ্টম': 8, 'নবম': 9, 'দশম': 10 };
  const esc2 = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rx = w => new RegExp(/^[\x00-\x7f]+$/.test(w) ? '\\b' + esc2(w) + '\\b' : esc2(w), 'gi');
  function clean(name, extra = []) {
    let s = String(name || '').replace(/\.(pdf|epub|txt)$/i, '').replace(/[০-৯]/g, d => BN.indexOf(d));
    const words = [...WORDS, ...extra.map(x => x.trim().toLowerCase()).filter(Boolean)];
    s = s.replace(/[\[({]\s*[\])}]/g, ' ').replace(/https?:\/\/\S+/gi, ' ').replace(/\b[\w-]+\.(com|net|org|info|xyz|me|io|bd|co|in|app)\b/gi, ' ');
    s = s.replace(/[\[({][^\])}]*[\])}]/g, m => words.some(w => m.toLowerCase().includes(w)) || /copy|\(\s*\d+\s*\)/i.test(m) ? ' ' : m);
    if (!/\s/.test(s)) s = s.replace(/[._]+/g, ' ');
    s = s.replace(/_+/g, ' ');
    for (const w of words) s = s.replace(rx(w), ' ');
    s = s.replace(/\b(copy|duplicate)( of)?\b/gi, ' ').replace(/\(\s*\d+\s*\)/g, ' ');
    s = s.replace(/[\[({]\s*[\])}]/g, ' ').replace(/[|•·]+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s\-–—,:.]+|[\s\-–—,:.]+$/g, '').trim();
    return s;
  }
  function parse(name, extra) {
    let s = clean(name, extra);
    for (const [w, n] of Object.entries(ORD)) s = s.replace(new RegExp(w + '\\s*(খণ্ড|খন্ড|ভাগ|পর্ব)', 'g'), n + ' $1');
    const full = s;
    const m = s.match(/[\s\-–—,:|]*(?:(?:খণ্ড|খন্ড|ভলিউম|পর্ব|ভাগ|part|pt|vol(?:ume)?|v|no|book)\.?\s*[-:#]?\s*(\d{1,3})|(\d{1,3})\s*(?:ম|য়|র্থ|ষ্ঠ|র|th|st|nd|rd)?\s*[-]?\s*(?:খণ্ড|খন্ড|ভলিউম|পর্ব|ভাগ|part|vol(?:ume)?)|[-–—#]\s*(\d{1,3}))\s*$/i) || s.match(/\s(\d{1,3})$/);
    let vol = null, base = s;
    if (m) { vol = +(m[1] || m[2] || m[3]); base = s.slice(0, m.index).replace(/[\s\-–—,:|]+$/g, '').trim(); }
    if (vol === null) {   // volume written first: "1ম খণ্ড বুখারী শরীফ"
      const l = s.match(/^(\d{1,3})\s*(?:ম|য়|র্থ|ষ্ঠ|র)?\s*(?:খণ্ড|খন্ড|ভলিউম|পর্ব|ভাগ)\s*[-–—:]?\s*(.+)$/);
      if (l) { vol = +l[1]; base = l[2].trim(); }
    }
    // "(1st volume)" / "1st volume 1" leftovers right before the number: take the volume phrase out too
    if (vol !== null) {
      const again = base.match(/[\s\-–—,:|]*[\[(]?\s*(?:(?:খণ্ড|খন্ড|ভলিউম|পর্ব|ভাগ|part|vol(?:ume)?)\.?\s*[-:#]?\s*(\d{1,3})|(\d{1,3})\s*(?:ম|য়|র্থ|ষ্ঠ|র|th|st|nd|rd)?\s*(?:খণ্ড|খন্ড|ভলিউম|পর্ব|ভাগ|part|vol(?:ume)?))\s*[\])]?\s*$/i);
      if (again) { vol = +(again[1] || again[2]); base = base.slice(0, again.index).replace(/[\s\-–—,:|]+$/g, '').trim(); }
      base = base.replace(/\s+\d{1,3}\s*(?:ম|য়|র্থ|ষ্ঠ|র|th|st|nd|rd)$/i, '').trim();
    }
    if (vol === null) {   // the number can sit anywhere: "(1st volume)", "1. Name", "Name 1 - Author"
      const re = /(?:(?:খণ্ড|খন্ড|ভলিউম|পর্ব|ভাগ|part|vol(?:ume)?)\.?\s*[-:#]?\s*(\d{1,2})|(\d{1,2})\s*(?:ম|য়|র্থ|ষ্ঠ|র|th|st|nd|rd)?\s*[-]?\s*(?:খণ্ড|খন্ড|ভলিউম|পর্ব|ভাগ|part|vol(?:ume)?))(?![\d])/gi;
      const all = [...s.matchAll(re)];
      let hit = all.length ? all[0] : null, v = hit ? +(hit[1] || hit[2]) : null, from = hit ? hit.index : -1, len = hit ? hit[0].length : 0;
      if (!hit) {
        const lead = s.match(/^(\d{1,2})\s*[.)\-–—]\s*(.+)$/);
        if (lead) { vol = +lead[1]; base = lead[2].trim(); }
        else { const nums = [...s.matchAll(/(?:^|[\s\-–—,:|(\[])(\d{1,2})(?=$|[\s\-–—,:|)\]])/g)]; if (nums.length === 1) { v = +nums[0][1]; from = nums[0].index; len = nums[0][0].length; } }
      }
      if (v !== null && from >= 0) {
        const left = s.slice(0, from).replace(/[\[(\s\-–—,:|]+$/g, ''), right = s.slice(from + len).replace(/^[\])\s\-–—,:|]+/g, '');
        const b = (left + (left && right ? ' - ' : '') + right).replace(/[\[({]\s*[\])}]/g, ' ').replace(/\s+/g, ' ').trim();
        if (b) { vol = v; base = b; }
      }
    }
    if (!base) { base = full; vol = null; }
    return { title: full, base, vol, key: base.toLowerCase().replace(/[\s\-–—_.,:|()]+/g, '') };
  }
  /* second chance for names the volume parser could not match exactly: keys that start the same way belong together */
  function mergeGroups(groups) {
    const keys = [...groups.keys()].sort(), parent = new Map(keys.map(k => [k, k]));
    const find = k => { while (parent.get(k) !== k) k = parent.get(k); return k; };
    const common = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
      const a = keys[i], b = keys[j], c = common(a, b), m = Math.min(a.length, b.length);
      if (c < 8 || c < m * 0.7) { if (c < 4) break; continue; }
      parent.set(find(b), find(a));
    }
    const out = new Map();
    for (const k of keys) { const r = find(k); if (!out.has(r)) out.set(r, []); out.get(r).push(...groups.get(k)); }
    for (const g of out.values()) { if (g.length > 1) { const base = g.map(x => x.base).sort((x, y) => x.length - y.length)[0]; g.forEach(x => { x.base = base; }); } }
    return out;
  }
  return { clean, parse, mergeGroups };
})();
