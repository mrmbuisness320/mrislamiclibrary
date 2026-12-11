/* Developer only: make other signed-up users admins and choose exactly what each may do.
   The same rules are enforced in the database (supabase_update_v11.sql), not just by hiding buttons. */
const PERMS = [
  ['books', 'বই যোগ ও সম্পাদনা', 'নতুন বই, দাম, কভার, ড্রাইভ ফোল্ডার ইমপোর্ট'],
  ['books_delete', 'বই মোছা', 'বই বা ফাইল মুছে ফেলা'],
  ['albums', 'অ্যালবাম', 'অ্যালবাম বানানো, সাজানো, দাম'],
  ['texts', 'সাইটের লেখা', 'লেখা বদল, সাইটের তথ্য, রমজান মোড'],
  ['orders', 'অর্ডার ও পেমেন্ট ভেরিফাই', 'ভেরিফাই, আনলক, বাতিল'],
  ['requests', 'পাঠকের অনুরোধ', 'বইয়ের অনুরোধ ও সাপোর্ট বার্তা']
];
async function adminStaff() {
  const host = $('#staffAdmin'); if (!host) return;
  const [st, pr] = await Promise.all([sb.from('staff').select('*').order('created_at'), sb.from('profiles').select('id,email,created_at').order('created_at', { ascending: false }).limit(300)]);
  if (st.error) { host.innerHTML = `<p class="err-text small">লোড হয়নি — supabase_update_v11.sql চালিয়েছেন? ${esc(friendlyErr(st.error))}</p>`; return; }
  const staff = st.data || [], have = new Set(staff.map(s => s.user_id)), people = (pr.data || []).filter(p => !have.has(p.id) && (p.email || '').toLowerCase() !== String(CONFIG.ADMIN_EMAIL).toLowerCase());
  const boxes = (sel) => PERMS.map(([k, l, d]) => `<label class="perm"><input type="checkbox" value="${k}" ${sel.includes(k) ? 'checked' : ''}><span><b>${l}</b><small>${d}</small></span></label>`).join('');
  host.innerHTML = `<p class="muted small">অ্যাডমিনরা শুধু আপনার টিক দেওয়া কাজগুলো করতে পারে। অন্যকে অ্যাডমিন বানানো, পেমেন্টের নম্বর/ডলার রেট বদলানো আর ব্যবহারকারীর তালিকা শুধু আপনার (ডেভেলপারের) হাতে।</p>
    <h4 class="pf-h">বর্তমান অ্যাডমিন (${Pay.bn(staff.length)})</h4>
    ${staff.length ? staff.map(s => `<div class="staff-row glass" data-id="${esc(s.user_id)}"><b data-noi18n>${esc(s.email || s.user_id)}</b><div class="perm-grid">${boxes(s.perms || [])}</div>
      <div class="oa-b"><button type="button" class="btn btn-sm btn-green st-save">সেভ</button><button type="button" class="btn btn-sm danger-btn st-del">অ্যাডমিন থেকে সরান</button></div></div>`).join('') : '<p class="muted small">এখনো কেউ নেই।</p>'}
    <h4 class="pf-h">নতুন অ্যাডমিন বানান</h4>
    <label class="field"><span>ইমেইল দিয়ে খুঁজুন</span><input id="stFind" placeholder="ইমেইল লিখুন…" data-noi18n></label>
    <div id="stList" class="st-list"></div>
    <div id="stNew" class="staff-row glass" hidden><b id="stWho" data-noi18n></b><div class="perm-grid" id="stBoxes">${boxes([])}</div><button type="button" class="btn btn-gold btn-block" id="stMake">অ্যাডমিন বানান</button></div>`;
  const picked = () => [...host.querySelectorAll('#stBoxes input:checked')].map(i => i.value);
  let who = null;
  const list = () => {
    const q = $('#stFind').value.trim().toLowerCase(), r = people.filter(p => !q || (p.email || '').toLowerCase().includes(q)).slice(0, 8);
    $('#stList').innerHTML = r.length ? r.map(p => `<button type="button" class="st-pick" data-id="${esc(p.id)}" data-noi18n>${esc(p.email)}</button>`).join('') : '<p class="muted small">কেউ পাওয়া যায়নি।</p>';
    $('#stList').querySelectorAll('.st-pick').forEach(b => { b.onclick = () => { who = people.find(p => p.id === b.dataset.id); $('#stWho').textContent = who.email; $('#stNew').hidden = false; $('#stNew').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; });
  };
  $('#stFind').oninput = list; list();
  $('#stMake').onclick = async () => {
    if (!who) return; const perms = picked(); if (!perms.length && !confirm('কোনো অনুমতি দেননি — সে কিছুই করতে পারবে না। তবুও বানাবেন?')) return;
    const { error } = await sb.from('staff').insert({ user_id: who.id, email: who.email, perms });
    if (error) { toast('হয়নি: ' + friendlyErr(error), 4000); return; } toast('অ্যাডমিন বানানো হয়েছে ✓'); adminStaff();
  };
  host.querySelectorAll('.staff-row[data-id]').forEach(r => {
    r.querySelector('.st-save').onclick = async () => { const perms = [...r.querySelectorAll('input:checked')].map(i => i.value); const { error } = await sb.from('staff').update({ perms }).eq('user_id', r.dataset.id); toast(error ? 'হয়নি: ' + friendlyErr(error) : 'অনুমতি সেভ হয়েছে ✓'); };
    r.querySelector('.st-del').onclick = async () => { if (!confirm('এই ব্যক্তিকে অ্যাডমিন থেকে সরাবেন?')) return; const { error } = await sb.from('staff').delete().eq('user_id', r.dataset.id); if (error) toast('হয়নি: ' + friendlyErr(error)); else { toast('সরানো হয়েছে'); adminStaff(); } };
  });
}
