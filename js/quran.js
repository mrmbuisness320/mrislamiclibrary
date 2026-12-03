/* Al-Quran — Arabic, transliteration, Bengali translation.
   Data comes from the free alquran.cloud API and is cached by the service worker
   so every surah you open also works offline afterwards. */
const QURAN_API = 'https://api.alquran.cloud/v1';
const QSET_DEFAULT = { tr: true, bn: true, size: 30 };
const qset = () => ({ ...QSET_DEFAULT, ...(store.get('qset') || {}) });

async function getSurahList() {
  const c = store.get('surahs');
  if (c && c.length === 114) return c;
  const r = await fetch(QURAN_API + '/surah');
  if (!r.ok) throw new Error('Could not load the surah list (' + r.status + ').');
  const j = await r.json();
  store.set('surahs', j.data);
  return j.data;
}
async function getSurah(n) {
  const r = await fetch(`${QURAN_API}/surah/${n}/editions/quran-uthmani,bn.bengali,en.transliteration`);
  if (!r.ok) throw new Error('Could not load this surah (' + r.status + '). Check your internet connection.');
  const j = await r.json();
  return j.data;
}
/* Optional Bengali transliteration: put a JSON file data/translit-bn/<surah>.json
   containing an array of strings (one per ayah). If it exists it is used automatically. */
async function getBnTranslit(n) {
  try {
    const r = await fetch(`data/translit-bn/${n}.json`);
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return null;
    const a = await r.json();
    return Array.isArray(a) ? a : null;
  } catch { return null; }
}

async function renderQuran(arg, ayahArg) {
  if (arg) return renderSurah(+arg, ayahArg ? +ayahArg : null);
  const v = $('#view');
  const last = store.get('lastRead');
  v.innerHTML = pageHead('Al-Quran', '114 surahs · Arabic · Transliteration · Bengali') +
    (last ? `<a class="card resume" href="#/quran/${last.surah}/${last.ayah}">
      <span class="resume-ic">${icon('bookmark', 22)}</span>
      <div><span class="eyebrow">Continue reading</span><strong>${esc(last.name)} · Ayah ${last.ayah}</strong></div>${icon('right')}</a>` : '') +
    `<div class="search-box">${icon('search', 18)}<input id="sq" type="search" placeholder="Search surah by name or number…" autocomplete="off"></div>
     <div id="sList">${loadingBlock('Loading surahs…')}</div>
     <div class="card offline-card">
       <h3 class="card-title">Read offline</h3>
       <p class="muted small">Download all 114 surahs once and the whole Quran works without internet.</p>
       <div class="progress hidden" id="dlBar"><i style="width:0"></i></div>
       <button class="btn btn-green btn-sm" id="dlAll">${icon('download', 16)} Download full Quran</button>
       <span class="muted small" id="dlTxt"></span>
     </div>`;
  let list;
  try { list = await getSurahList(); } catch (e) { $('#sList').innerHTML = errorBlock('Could not load', e.message); return; }
  const draw = q => {
    q = q.trim().toLowerCase();
    const f = list.filter(s => !q || String(s.number) === q || s.englishName.toLowerCase().includes(q) ||
      s.englishNameTranslation.toLowerCase().includes(q) || s.name.includes(q));
    $('#sList').innerHTML = f.length ? `<div class="surah-grid">${f.map(s => `
      <a class="surah" href="#/quran/${s.number}">
        <span class="s-num"><b>${s.number}</b></span>
        <span class="s-mid"><strong>${esc(s.englishName)}</strong>
          <small>${esc(s.englishNameTranslation)} · ${s.numberOfAyahs} ayahs · ${esc(s.revelationType)}</small></span>
        <span class="s-ar">${esc(s.name.replace('سُورَةُ ', ''))}</span>
      </a>`).join('')}</div>` : '<p class="muted center pad">No surah found.</p>';
  };
  draw(''); $('#sq').oninput = e => draw(e.target.value);

  if (store.get('quranOffline')) $('#dlTxt').textContent = '✓ Downloaded';
  let stop = false; onLeave(() => { stop = true; });
  $('#dlAll').onclick = async () => {
    const btn = $('#dlAll'); btn.disabled = true;
    const bar = $('#dlBar'); bar.classList.remove('hidden');
    let fail = 0;
    for (let i = 1; i <= 114 && !stop; i++) {
      try { await getSurah(i); } catch { fail++; }
      bar.firstElementChild.style.width = (i / 114 * 100) + '%';
      $('#dlTxt').textContent = `Downloading ${i} / 114`;
    }
    if (stop) return;
    if (!fail) { store.set('quranOffline', true); $('#dlTxt').textContent = '✓ Done — the Quran works offline now'; }
    else $('#dlTxt').textContent = `Finished with ${fail} errors. Tap again to retry.`;
    btn.disabled = false;
  };
}

async function renderSurah(n, focusAyah) {
  const v = $('#view');
  if (!(n >= 1 && n <= 114)) { v.innerHTML = errorBlock('Not found', 'Surah number must be 1 to 114.'); return; }
  v.innerHTML = loadingBlock('Opening Surah ' + n + '…');
  let data, bn;
  try { [data, bn] = await Promise.all([getSurah(n), getBnTranslit(n)]); }
  catch (e) { v.innerHTML = errorBlock('Could not open surah', e.message) + `<p class="center"><a class="btn btn-green" href="#/quran">Back to surahs</a></p>`; return; }
  const [ar, tr, en] = [data[0], data[1], data[2]];   // quran-uthmani, bn.bengali, en.transliteration
  const strip = n !== 1 && n !== 9;
  const S = qset();
  const trLabel = bn ? 'Bengali transliteration' : 'Transliteration (English letters)';

  const ayahs = ar.ayahs.map((a, i) => {
    let text = a.text, translit = bn ? (bn[i] || '') : '';   // English-letter transliteration is not shown (Bengali only)
    if (strip && i === 0) {
      text = text.split(' ').slice(4).join(' ');
      if (!bn && /^bismi/i.test(translit)) translit = translit.split(' ').slice(4).join(' ');
    }
    return { no: a.numberInSurah, ar: text, tl: translit, bn: tr && tr.ayahs[i] ? tr.ayahs[i].text : '' };
  });

  v.innerHTML = `
    <div class="surah-head">
      <a class="icon-btn" href="#/quran" aria-label="All surahs">${icon('left')}</a>
      <div class="sh-mid"><span class="sh-ar">${esc(ar.name)}</span>
        <strong>${esc(ar.englishName)}</strong><small>${esc(ar.englishNameTranslation)} · ${ar.numberOfAyahs} ayahs · ${esc(ar.revelationType)}</small></div>
      <span class="sh-no">${n}</span>
    </div>
    <div class="q-tools">
      ${bn ? `<label class="toggle"><input type="checkbox" id="tTr" ${S.tr ? 'checked' : ''}><i></i><span>Bengali pronunciation</span></label>` : ''}
      <label class="toggle"><input type="checkbox" id="tBn" ${S.bn ? 'checked' : ''}><i></i><span>Bengali meaning</span></label>
      <button class="btn btn-ghost btn-sm say" id="sayAll" type="button">${icon('volume', 16)} Listen to all</button>
      <div class="size-ctl"><button class="icon-btn" id="szM" aria-label="Smaller text">${icon('minus', 16)}</button><span>Aa</span><button class="icon-btn" id="szP" aria-label="Larger text">${icon('plus', 16)}</button></div>
    </div>
    ${strip ? `<div class="bismillah-big">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>` : ''}
    <div id="ayahs" class="ayahs ${S.tr ? '' : 'no-tr'} ${S.bn ? '' : 'no-bn'}" style="--qsize:${S.size}px">
      ${ayahs.map(a => `
        <article class="ayah" id="ay${a.no}" data-no="${a.no}">
          <div class="ay-top"><span class="ay-no">${a.no}</span>
            <span class="ay-act"><button class="icon-btn say" data-say="${a.no}" aria-label="Listen to the Bengali meaning">${icon('volume', 18)}</button>
            <button class="icon-btn mark" data-no="${a.no}" aria-label="Bookmark this ayah">${icon('bookmark', 18)}</button></span></div>
          <p class="ay-ar" dir="rtl" lang="ar">${esc(a.ar)}</p>
          ${a.tl ? `<p class="ay-tr"><small>${trLabel}</small>${esc(a.tl)}</p>` : ''}
          ${a.bn ? `<p class="ay-bn"><small>Bengali translation</small>${esc(a.bn)}</p>` : ''}
        </article>`).join('')}
    </div>
    <div class="surah-nav">
      ${n > 1 ? `<a class="btn btn-ghost" href="#/quran/${n - 1}">${icon('left', 16)} Previous</a>` : '<span></span>'}
      ${n < 114 ? `<a class="btn btn-green" href="#/quran/${n + 1}">Next ${icon('right', 16)}</a>` : '<span></span>'}
    </div>`;

  const box = $('#ayahs');
  const save = () => store.set('qset', S);
  if ($('#tTr')) $('#tTr').onchange = e => { S.tr = e.target.checked; box.classList.toggle('no-tr', !S.tr); save(); };
  $('#tBn').onchange = e => { S.bn = e.target.checked; box.classList.toggle('no-bn', !S.bn); save(); };
  const setSize = d => { S.size = Math.min(56, Math.max(20, S.size + d)); box.style.setProperty('--qsize', S.size + 'px'); save(); };
  $('#szM').onclick = () => setSize(-3); $('#szP').onclick = () => setSize(3);
  $('#sayAll').onclick = e => Speech.say(ayahs.map(a => a.bn).filter(Boolean).join('। '), 'bn-BD', e.currentTarget);
  box.addEventListener('click', e => {
    const sb2 = e.target.closest('[data-say]');
    if (sb2) { const a = ayahs.find(x => x.no === +sb2.dataset.say); if (a && a.bn) Speech.say(a.bn, 'bn-BD', sb2); return; }
    const b = e.target.closest('.mark'); if (!b) return;
    store.set('lastRead', { surah: n, ayah: +b.dataset.no, name: ar.englishName });
    $$('.ayah.marked', box).forEach(x => x.classList.remove('marked'));
    $('#ay' + b.dataset.no).classList.add('marked'); toast('Saved — you can continue from Home or the Quran page');
  });
  const last = store.get('lastRead');
  if (last && last.surah === n) $('#ay' + last.ayah)?.classList.add('marked');
  if (focusAyah) setTimeout(() => $('#ay' + focusAyah)?.scrollIntoView({ block: 'center' }), 60);
  else window.scrollTo(0, 0);
}
