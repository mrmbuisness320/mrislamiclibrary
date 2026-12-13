/* AI Brain (developer only): a 3D brain the developer can SEE and TRAIN.
   - Every thing the developer teaches the AI (question→answer, rules, facts) is saved in the table ai_brain
     (supabase_update_v14.sql) and the AI reads it on every answer (Edge Function ai-chat).
   - When something is saved, a light pulse flies into the brain region where it is stored, live. */
const Brain = (() => {
  const KINDS = {
    qa:      { name: 'প্রশ্ন-উত্তর',     color: 0xe6c65a, css: '#e6c65a', at: [0, 0.28, 0.82],   hint: 'নির্দিষ্ট প্রশ্নে যে উত্তর দেবে' },
    rule:    { name: 'নিয়ম ও আচরণ',    color: 0x35c48a, css: '#35c48a', at: [0, 0.72, 0.05],   hint: 'কীভাবে কথা বলবে, কী করবে না' },
    note:    { name: 'সাধারণ তথ্য',      color: 0x58b0ff, css: '#58b0ff', at: [0, 0.3, -0.82],   hint: 'ওয়েবসাইট, আপনি বা প্রতিষ্ঠান সম্পর্কে তথ্য' },
    support: { name: 'সাপোর্ট জ্ঞান',    color: 0xff8a5c, css: '#ff8a5c', at: [0.8, -0.12, 0.12], hint: 'সমস্যার সমাধান (শুধু সাপোর্ট চ্যাটে)' },
    books:   { name: 'বই সম্পর্কিত',     color: 0xb08cff, css: '#b08cff', at: [-0.8, -0.12, 0.12], hint: 'বই ও লেখক নিয়ে বিশেষ তথ্য' }
  };
  const ORDER = Object.keys(KINDS);
  const RX = 0.86, RY = 0.74, RZ = 1.16;
  const insts = new Set();
  let ENTRIES = [], loaded = false, loadErr = '';

  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const bnum = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

  /* ---------- data ---------- */
  async function load(force) {
    if (loaded && !force) return ENTRIES;
    const { data, error } = await sb.from('ai_brain').select('*').order('created_at', { ascending: true }).limit(500);
    if (error) { loadErr = friendlyErr(error); loaded = false; throw error; }
    ENTRIES = data || []; loaded = true; loadErr = ''; insts.forEach(i => i.setEntries(ENTRIES)); return ENTRIES;
  }

  /* ---------- the 3D scene ---------- */
  function mount(el, opt = {}) {
    const ok = !!(window.THREE) && (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch { return false; } })();
    el.classList.add('brain-wrap'); el.style.height = (opt.height || 260) + 'px';
    const status = document.createElement('div'); status.className = 'brain-status'; status.textContent = 'ব্রেন প্রস্তুত';
    if (!ok) { el.innerHTML = '<p class="muted small" style="padding:14px">এই ফোনে ৩ডি দেখানো যাচ্ছে না, তবে শেখানো ঠিকভাবেই কাজ করবে।</p>'; el.appendChild(status); const dummy = { setEntries() {}, begin(k) { status.textContent = 'সেভ হচ্ছে → ' + KINDS[k].name; }, commit(r) { status.textContent = 'সেভ হয়েছে ✓ — ' + KINDS[r.kind].name; }, fail(m) { status.textContent = m; }, pulse() {}, destroy() { insts.delete(dummy); } }; insts.add(dummy); return dummy; }

    const W = () => el.clientWidth || 320, H = () => el.clientHeight || 260;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W(), H());
    el.prepend(renderer.domElement); renderer.domElement.className = 'brain-cv';
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, W() / H(), 0.1, 50); cam.position.set(0, 0.5, 3.05); cam.lookAt(0, 0.05, 0);
    const root = new THREE.Group(); scene.add(root); root.rotation.y = -0.6;

    // brain cloud: points on a wrinkled, two-lobed ellipsoid
    const N = 1100, P = [], pos = new Float32Array(N * 3), col = new Float32Array(N * 3), regionOf = new Uint8Array(N), wt = new Float32Array(N);
    const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * v); };
    for (let i = 0; i < N; i++) {
      let x = gauss(), y = gauss(), z = gauss(); const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      const sh = rnd() < 0.78 ? 0.97 + rnd() * 0.05 : 0.5 + rnd() * 0.45;                // mostly the surface, some inside
      const wr = 1 + 0.07 * Math.sin(x * 9 + z * 3) * Math.sin(y * 8 + 1.3) * Math.sin(z * 7);   // folds
      let px = x * RX * sh * wr, py = y * RY * sh * wr, pz = z * RZ * sh * wr;
      if (py < -0.28) py = -0.28 + (py + 0.28) * 0.35;                                     // flatter underside
      const s = px >= 0 ? 1 : -1; px += s * 0.05; if (Math.abs(px) < 0.07) px = s * 0.07;   // fissure between hemispheres
      P.push([px, py, pz]); pos.set([px, py, pz], i * 3);
      let best = 0, bd = 9; ORDER.forEach((k, ri) => { const a = KINDS[k].at, d = Math.hypot(px - a[0], py - a[1], pz - a[2]); if (d < bd) { bd = d; best = ri; } });
      regionOf[i] = best; wt[i] = Math.max(0, 1 - bd / 0.95);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false })); root.add(pts);
    // faint wiring between close points
    const seg = []; const sub = P.slice(0, 520);
    for (let i = 0; i < sub.length && seg.length < 2600; i++) for (let j = i + 1; j < sub.length; j++) { const d = Math.hypot(sub[i][0] - sub[j][0], sub[i][1] - sub[j][1], sub[i][2] - sub[j][2]); if (d < 0.27) { seg.push(...sub[i], ...sub[j]); if (seg.length >= 2600) break; } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(seg), 3));
    root.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xe6c65a, transparent: true, opacity: 0.10 })));

    const glow = {}; ORDER.forEach(k => { glow[k] = 0; });          // region brightness 0..1
    const base = ORDER.map(k => new THREE.Color(KINDS[k].color)), dim = new THREE.Color(0x8a7a3a), white = new THREE.Color(0xffffff);
    const paint = () => {
      for (let i = 0; i < N; i++) {
        const k = ORDER[regionOf[i]], g = glow[k], t = wt[i], c = base[regionOf[i]];
        const r = dim.r + (c.r - dim.r) * (0.6 + 0.4 * t) + (white.r - c.r) * g * 0.35, gg = dim.g + (c.g - dim.g) * (0.6 + 0.4 * t) + (white.g - c.g) * g * 0.35, b = dim.b + (c.b - dim.b) * (0.6 + 0.4 * t) + (white.b - c.b) * g * 0.35;
        const m = 0.8 + 0.4 * Math.min(1, g + t * 0.3); col[i * 3] = r * m; col[i * 3 + 1] = gg * m; col[i * 3 + 2] = b * m;
      }
      geo.attributes.color.needsUpdate = true;
    };
    paint();

    // one glowing node per saved entry, inside its region
    const nodeG = new THREE.Group(); root.add(nodeG); const nodes = new Map();
    const nodePos = e => {
      const a = KINDS[e.kind] ? KINDS[e.kind].at : KINDS.note.at, h1 = hash(e.id + 'a'), h2 = hash(e.id + 'b'), h3 = hash(e.id + 'c');
      let x = a[0] + (h1 - 0.5) * 0.55, y = a[1] + (h2 - 0.5) * 0.5, z = a[2] + (h3 - 0.5) * 0.6; const m = Math.hypot(x / RX, y / RY, z / RZ); if (m > 0.94) { x *= 0.94 / m; y *= 0.94 / m; z *= 0.94 / m; } return new THREE.Vector3(x, y, z);
    };
    const addNode = (e, pop) => {
      if (nodes.has(e.id)) return nodes.get(e.id);
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: KINDS[e.kind] ? KINDS[e.kind].color : 0xffffff, transparent: true, opacity: e.active === false ? 0.25 : 1 }));
      m.position.copy(nodePos(e)); m.userData = { born: pop ? performance.now() : -1 }; if (pop) m.scale.setScalar(0.001); nodeG.add(m); nodes.set(e.id, m); return m;
    };
    const setEntries = list => { nodes.forEach(m => { nodeG.remove(m); }); nodes.clear(); (list || []).forEach(e => addNode(e, false)); };

    // pulses flying in from the front of the head to a point inside the region
    const pulses = [], trailMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 });
    const fly = (kind, to, then) => {
      const c = KINDS[kind].color, from = new THREE.Vector3(0, 0.25, 2.5), mid = new THREE.Vector3(to.x * 0.4, to.y + 0.55, (from.z + to.z) / 2 + 0.3);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), trailMat(c)); root.add(head);
      const tr = []; for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.SphereGeometry(0.05 - i * 0.004, 8, 8), trailMat(c)); t.material.opacity = 0.5 - i * 0.05; root.add(t); tr.push(t); }
      pulses.push({ head, tr, from, mid, to, t0: performance.now(), dur: 1250, kind, then, trail: [] });
    };
    const bez = (a, b, c, t) => { const u = 1 - t; return new THREE.Vector3(u * u * a.x + 2 * u * t * b.x + t * t * c.x, u * u * a.y + 2 * u * t * b.y + t * t * c.y, u * u * a.z + 2 * u * t * b.z + t * t * c.z); };

    let drag = null, auto = true, resumeAt = 0, spin = 0.0025;
    const cv = renderer.domElement;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ry: root.rotation.y, rx: root.rotation.x }; auto = false; try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
    cv.addEventListener('pointermove', e => { if (!drag) return; root.rotation.y = drag.ry + (e.clientX - drag.x) * 0.012; root.rotation.x = Math.max(-0.7, Math.min(0.7, drag.rx + (e.clientY - drag.y) * 0.006)); });
    const up = () => { drag = null; resumeAt = performance.now() + 2500; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

    let raf = 0, dead = false, lastW = 0;
    const tick = now => {
      if (dead) return; if (!el.isConnected) { api.destroy(); return; }
      raf = requestAnimationFrame(tick);
      if (el.clientWidth !== lastW) { lastW = el.clientWidth; renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); }
      if (!auto && !drag && now > resumeAt) auto = true; if (auto) root.rotation.y += spin;
      let changed = false; ORDER.forEach(k => { if (glow[k] > 0.002) { glow[k] *= 0.975; changed = true; } else if (glow[k]) { glow[k] = 0; changed = true; } }); if (changed) paint();
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i], t = Math.min(1, (now - p.t0) / p.dur), e = t * t * (3 - 2 * t), v = bez(p.from, p.mid, p.to, e);
        p.head.position.copy(v); p.trail.unshift(v.clone()); if (p.trail.length > 30) p.trail.pop(); p.tr.forEach((m, k) => { const q = p.trail[Math.min(p.trail.length - 1, (k + 1) * 3)]; if (q) m.position.copy(q); });
        glow[p.kind] = Math.max(glow[p.kind], t * 0.9); changed = true;
        if (t >= 1) { root.remove(p.head); p.tr.forEach(m => root.remove(m)); pulses.splice(i, 1); glow[p.kind] = 1; if (p.then) p.then(); }
      }
      nodes.forEach(m => { const b = m.userData.born; if (b > 0) { const k = (now - b) / 600; if (k >= 1) { m.scale.setScalar(1); m.userData.born = -1; } else m.scale.setScalar(k < 0.6 ? (k / 0.6) * 1.9 : 1.9 - 0.9 * ((k - 0.6) / 0.4)); } else if (m.userData.hi) { const k = (now - m.userData.hi) / 900; if (k >= 1) { m.scale.setScalar(1); m.userData.hi = 0; } else m.scale.setScalar(1 + 2 * Math.sin(k * 3.14)); } });
      renderer.render(scene, cam);
    };
    raf = requestAnimationFrame(tick);

    let pending = null;
    const api = {
      setEntries,
      begin(kind) { status.textContent = 'সেভ হচ্ছে → ব্রেনের “' + KINDS[kind].name + '” অংশে…'; status.className = 'brain-status busy'; const a = KINDS[kind].at; pending = { kind, to: new THREE.Vector3(a[0], a[1], a[2]), landed: false, row: null }; fly(kind, pending.to, () => { if (pending) { pending.landed = true; if (pending.row) api._finish(); } }); },
      commit(row) { if (!pending) { addNode(row, true); return; } pending.row = row; if (pending.landed) api._finish(); },
      _finish() { const p = pending; pending = null; addNode(p.row, true); status.className = 'brain-status ok'; status.textContent = 'সেভ হয়েছে ✓ — ব্রেনের “' + KINDS[p.row.kind].name + '” অংশে'; },
      fail(msg) { pending = null; status.className = 'brain-status err'; status.textContent = msg || 'সেভ হয়নি'; },
      pulse(id) { const m = nodes.get(id); if (m) { m.userData.hi = performance.now(); const e = ENTRIES.find(x => x.id === id); if (e) glow[e.kind] = 1; auto = false; resumeAt = performance.now() + 2500; } },
      destroy() { dead = true; cancelAnimationFrame(raf); insts.delete(api); try { renderer.dispose(); } catch { /* ignore */ } }
    };
    el.appendChild(status); insts.add(api); setEntries(ENTRIES); return api;
  }

  /* ---------- saving (used by the admin card AND the admin chat "teach" action) ---------- */
  async function save({ kind, question, answer }) {
    kind = KINDS[kind] ? kind : 'note'; question = String(question || '').trim().slice(0, 300); answer = String(answer || '').trim().slice(0, 1500);
    if (!answer) throw new Error('উত্তর/লেখা খালি');
    if (kind === 'qa' && !question) throw new Error('প্রশ্ন খালি');
    insts.forEach(i => i.begin(kind));
    try {
      const { data, error } = await sb.from('ai_brain').insert({ kind, question, answer, active: true }).select().single(); if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data; ENTRIES.push(row); insts.forEach(i => i.commit(row)); return row;
    } catch (e) { insts.forEach(i => i.fail('সেভ হয়নি: ' + friendlyErr(e))); throw e; }
  }

  /* ---------- the admin card ---------- */
  async function admin() {
    const host = $('#brainAdmin'); if (!host) return;
    host.innerHTML = `<p class="muted small">এখানে এআইকে নিজের মতো শেখান। যা শেখাবেন এআই পাঠকদের সেটাই বলবে। সেভ করলে নিচের মস্তিষ্কে আলোর ঝলক গিয়ে সংশ্লিষ্ট অংশে জমা হবে।</p>
      <div id="brainCv"></div>
      <div class="brain-legend" id="brainLeg"></div>
      <form id="brainForm" class="brain-form">
        <label class="field"><span>কী শেখাবেন?</span><select id="bnKind">${ORDER.map(k => `<option value="${k}">${KINDS[k].name} — ${KINDS[k].hint}</option>`).join('')}</select></label>
        <label class="field" id="bnQw"><span>প্রশ্ন (মানুষ যেভাবে জিজ্ঞাসা করবে)</span><input id="bnQ" maxlength="300" placeholder="যেমন: আপনাদের ওয়েবসাইট কে বানিয়েছে?" data-noi18n></label>
        <label class="field"><span id="bnAl">উত্তর</span><textarea id="bnA" rows="4" maxlength="1500" placeholder="এআই ঠিক এই কথাটাই বলবে…" data-noi18n></textarea></label>
        <button class="cyber-btn wide" type="submit" id="bnGo"><span class="cb-t">ব্রেনে সেভ করুন</span><i class="cb-spark"></i></button>
      </form>
      <h4 class="pf-h">পরীক্ষা করুন</h4>
      <div class="two"><input id="bnTq" placeholder="একটা প্রশ্ন লিখে দেখুন এআই কী বলে" data-noi18n><button type="button" class="btn btn-sm btn-gold" id="bnTgo">জিজ্ঞাসা</button></div>
      <div id="bnTout" class="brain-test" hidden></div>
      <h4 class="pf-h">শেখানো তথ্য <small class="muted" id="bnCount"></small></h4>
      <input id="bnFind" placeholder="খুঁজুন…" data-noi18n><div id="bnList" class="brain-list"></div>`;
    const inst = mount($('#brainCv'), { height: 270 });
    let filter = '', q = '';
    const syncKind = () => { const k = $('#bnKind').value, isQ = k === 'qa' || k === 'support'; $('#bnQw').hidden = !isQ; $('#bnAl').textContent = isQ ? 'উত্তর' : k === 'rule' ? 'নিয়ম (এআই-কে যা মেনে চলতে হবে)' : 'তথ্য / কথা'; if (k === 'qa') $('#bnQ').required = true; else $('#bnQ').required = false; };
    $('#bnKind').onchange = syncKind; syncKind();
    const legend = () => { $('#brainLeg').innerHTML = ORDER.map(k => `<button type="button" class="chip ${filter === k ? 'on' : ''}" data-k="${k}" style="--c:${KINDS[k].css}"><i style="background:${KINDS[k].css}"></i>${KINDS[k].name} <b>${bnum(ENTRIES.filter(e => e.kind === k).length)}</b></button>`).join(''); $('#brainLeg').querySelectorAll('.chip').forEach(b => { b.onclick = () => { filter = filter === b.dataset.k ? '' : b.dataset.k; legend(); list(); }; }); };
    const list = () => {
      const rows = ENTRIES.filter(e => (!filter || e.kind === filter) && (!q || (e.question + ' ' + e.answer).toLowerCase().includes(q))).slice().reverse();
      $('#bnCount').textContent = '(' + bnum(ENTRIES.length) + ')';
      $('#bnList').innerHTML = rows.length ? rows.map(e => `<div class="brain-row glass ${e.active === false ? 'off' : ''}" data-id="${esc(e.id)}"><div class="br-h"><span class="br-k" style="--c:${(KINDS[e.kind] || KINDS.note).css}">${(KINDS[e.kind] || KINDS.note).name}</span><div class="br-b"><button type="button" data-a="see">দেখুন</button><button type="button" data-a="edit">বদলান</button><button type="button" data-a="tog">${e.active === false ? 'চালু করুন' : 'বন্ধ'}</button><button type="button" data-a="del">মুছুন</button></div></div>${e.question ? `<p class="br-q" data-noi18n>${esc(e.question)}</p>` : ''}<p class="br-a" data-noi18n>${esc(e.answer)}</p></div>`).join('') : '<p class="muted small">এখনো কিছু শেখানো হয়নি।</p>';
      $('#bnList').querySelectorAll('.brain-row').forEach(r => {
        const id = r.dataset.id, e = ENTRIES.find(x => x.id === id);
        r.querySelector('[data-a=see]').onclick = () => { inst.pulse(id); $('#brainCv').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
        r.querySelector('[data-a=edit]').onclick = async () => {
          let nq = e.question; if (e.kind === 'qa' || e.kind === 'support') { nq = prompt('প্রশ্ন:', e.question || ''); if (nq === null) return; }
          const na = prompt('উত্তর / লেখা:', e.answer); if (na === null || !na.trim()) return;
          const { error } = await sb.from('ai_brain').update({ question: nq, answer: na.trim() }).eq('id', id); if (error) { toast('হয়নি: ' + friendlyErr(error), 4000); return; } e.question = nq; e.answer = na.trim(); inst.pulse(id); list(); toast('বদলানো হয়েছে ✓');
        };
        r.querySelector('[data-a=tog]').onclick = async () => { const v = e.active === false; const { error } = await sb.from('ai_brain').update({ active: v }).eq('id', id); if (error) { toast('হয়নি: ' + friendlyErr(error), 4000); return; } e.active = v; inst.setEntries(ENTRIES); list(); };
        r.querySelector('[data-a=del]').onclick = async () => { if (!confirm('এটা ব্রেন থেকে মুছবেন?')) return; const { error } = await sb.from('ai_brain').delete().eq('id', id); if (error) { toast('হয়নি: ' + friendlyErr(error), 4000); return; } ENTRIES = ENTRIES.filter(x => x.id !== id); inst.setEntries(ENTRIES); legend(); list(); };
      });
    };
    $('#bnFind').oninput = e => { q = e.target.value.trim().toLowerCase(); list(); };
    $('#brainForm').onsubmit = async e => {
      e.preventDefault(); const go = $('#bnGo'); go.disabled = true;
      try { await save({ kind: $('#bnKind').value, question: $('#bnQ').value, answer: $('#bnA').value }); $('#bnQ').value = ''; $('#bnA').value = ''; legend(); list(); }
      catch (x) { toast('হয়নি: ' + friendlyErr(x), 4000); }
      go.disabled = false;
    };
    $('#bnTgo').onclick = async () => {
      const t = $('#bnTq').value.trim(); if (!t) return; const out = $('#bnTout'); out.hidden = false; out.textContent = 'এআই ভাবছে…'; $('#bnTgo').disabled = true;
      try {
        const { data } = await sb.auth.getSession(); const tok = data && data.session && data.session.access_token; if (!tok) throw new Error('লগইন নেই');
        const r = await fetch(CONFIG.SUPABASE_URL + '/functions/v1/ai-chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: CONFIG.SUPABASE_ANON_KEY }, body: JSON.stringify({ mode: 'user', messages: [{ role: 'user', content: t }], catalog: [] }) });
        const j = await r.json().catch(() => ({})); out.textContent = r.ok ? j.reply : 'হয়নি: ' + (j.error || r.status) + ' ' + (j.detail || '');
      } catch (x) { out.textContent = 'হয়নি: ' + ((x && x.message) || x); }
      $('#bnTgo').disabled = false;
    };
    try { await load(true); legend(); list(); inst.setEntries(ENTRIES); }
    catch { $('#bnList').innerHTML = `<p class="err-text small">লোড হয়নি — supabase_update_v14.sql চালিয়েছেন? ${esc(loadErr)}</p>`; legend(); }
  }

  /* small live brain shown above the admin chat */
  async function mini(el) { const inst = mount(el, { height: 150 }); try { await load(false); inst.setEntries(ENTRIES); } catch { /* table missing: still shows the brain */ } return inst; }

  return { KINDS, admin, mini, save, load };
})();
