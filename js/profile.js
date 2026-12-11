/* Profile page — for every signed-in user (and the developer) */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; document.dispatchEvent(new Event('mrm-installable')); });
window.addEventListener('appinstalled', () => { deferredInstall = null; toast('App installed ✓'); });

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

async function installApp() {
  if (deferredInstall) { deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch { /* ignore */ } deferredInstall = null; return; }
  const dlg = $('#installDlg'); if (dlg) dlg.showModal();
}

async function renderProfile() {
  const v = $('#view');
  const u = SESSION && SESSION.user;
  if (!u) {
    v.innerHTML = pageHead('Profile', 'Sign in to see your profile') + `<div class="card center"><p class="muted">You are using the site as a guest.</p><button class="btn btn-green" id="pfLogin">${icon('user', 18)} Sign in / Create account</button></div>` + installCard();
    $('#pfLogin').onclick = showLogin; bindInstall(); return;
  }
  const admin = isStaff();
  const since = u.created_at ? new Date(u.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '—';
  const loc = Loc.get();
  const last = store.get('lastRead');
  v.innerHTML = pageHead('My Profile', 'Your account on MRM Islamic Library') + `
    <div class="card pf-card">
      <div class="pf-avatar">${esc((u.email || '?')[0].toUpperCase())}</div>
      <h3 class="pf-email">${esc(u.email || '')}</h3>
      <span class="pf-role ${admin ? 'dev' : ''}">${admin ? icon('shield', 14) + (isAdmin() ? ' Developer / Admin' : ' অ্যাডমিন') : 'Reader'}</span>
      <dl class="pf-list">
        <div><dt>Member since</dt><dd>${esc(since)}</dd></div>
        <div><dt>Email status</dt><dd>${u.email_confirmed_at ? 'Verified ✓' : 'Not verified'}</dd></div>
        <div><dt>Prayer location</dt><dd>${esc(loc.name || 'Default')}</dd></div>
        ${last ? `<div><dt>Last read</dt><dd><a href="#/quran/${last.surah}/${last.ayah}">${esc(last.name)} · Ayah ${last.ayah}</a></dd></div>` : ''}
      </dl>
      ${admin ? `<a class="btn btn-gold" href="#/admin">${icon('shield', 18)} Open Admin Panel</a>` : ''}
    </div>
    <div class="card">
      <h3 class="pf-h">Change password</h3>
      <form id="pfPass" autocomplete="off">
        <label class="lbl">New password<input type="password" id="pfP1" minlength="6" autocomplete="new-password" placeholder="At least 6 characters"></label>
        <label class="lbl">Repeat new password<input type="password" id="pfP2" minlength="6" autocomplete="new-password"></label>
        <p class="auth-msg" id="pfMsg" role="alert"></p>
        <button class="btn btn-green" id="pfGo" type="submit">Update password</button>
      </form>
    </div>
    ${installCard()}
    <div class="card center"><button class="btn btn-ghost" id="pfOut">Sign out</button></div>`;
  $('#pfOut').onclick = doSignOut;
  $('#pfPass').onsubmit = async ev => {
    ev.preventDefault();
    const a = $('#pfP1').value, b = $('#pfP2').value, m = $('#pfMsg'); m.className = 'auth-msg err';
    if (a.length < 6) { m.textContent = 'Use at least 6 characters.'; return; }
    if (a !== b) { m.textContent = 'The two passwords do not match.'; return; }
    $('#pfGo').disabled = true;
    try { const { error } = await sb.auth.updateUser({ password: a }); if (error) throw error; $('#pfP1').value = $('#pfP2').value = ''; m.textContent = ''; toast('Password updated ✓'); }
    catch (e) { m.textContent = (e && e.message) || 'Could not update the password.'; }
    $('#pfGo').disabled = false;
  };
  bindInstall();
}
function installCard() {
  if (isStandalone()) return `<div class="card center"><p class="muted">✓ You are using the installed app.</p></div>`;
  return `<div class="card center"><h3 class="pf-h">Install as an app</h3><p class="muted small">Add MRM Islamic Library to your home screen — opens full-screen like a real app.</p><button class="btn btn-gold" id="pfInstall">${icon('download', 18)} Install app</button></div>`;
}
function bindInstall() { const b = $('#pfInstall'); if (b) b.onclick = installApp; }
