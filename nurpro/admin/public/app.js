// Nurpro admin panel. Plain ES modules + Firebase Web SDK, no build step.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, connectAuthEmulator,
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import {
  getFirestore, connectFirestoreEmulator, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  addDoc, query, where, orderBy, limit, onSnapshot, serverTimestamp, Timestamp, getCountFromServer, documentId,
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import {
  getStorage, connectStorageEmulator, ref as sref, uploadBytesResumable, getDownloadURL, deleteObject,
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js';
import { firebaseConfig } from './config.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (ts) => (ts?.toDate ? ts.toDate().toLocaleString('az-AZ', { dateStyle: 'short', timeStyle: 'short' }) : '–');
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.add('hidden'), 2600);
}

// Built-in templates of the app (ids must match TemplateCatalog in the app).
const TEMPLATES = [
  { id: 'sky', name: 'Səmanı dəyiş (Sky Replace)', emoji: '🌅' },
  { id: 'giant', name: 'Nəhəng effekti (Giant)', emoji: '🦖' },
  { id: 'cutout_collage', name: 'Kəsilmiş foto kollaj', emoji: '✂️' },
  { id: 'trick3d', name: '3D trick', emoji: '🧊' },
  { id: 'outfit', name: 'Geyim keçidi (Outfit)', emoji: '👗' },
];

// ------------------------------------------------------------------ boot

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  $('setup').classList.remove('hidden');
  throw new Error('Firebase config missing');
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = firebaseConfig.storageBucket ? getStorage(app) : null;

// Local testing against the Firebase emulators: open the panel with ?emulator
if (new URLSearchParams(location.search).has('emulator')) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  if (storage) connectStorageEmulator(storage, '127.0.0.1', 9199);
}

let unsubs = [];
const cleanup = () => { unsubs.forEach((u) => u()); unsubs = []; };

onAuthStateChanged(auth, async (user) => {
  cleanup();
  if (!user) {
    $('app').classList.add('hidden');
    $('login').classList.remove('hidden');
    return;
  }
  const admin = await getDoc(doc(db, 'admins', user.uid)).catch(() => null);
  if (!admin?.exists()) {
    $('loginError').textContent = `Bu hesab admin deyil. Firebase Console → Firestore → "admins" kolleksiyasına ${user.uid} ID-li sənəd əlavə edin.`;
    await signOut(auth);
    return;
  }
  $('login').classList.add('hidden');
  $('app').classList.remove('hidden');
  $('meEmail').textContent = user.email ?? user.uid;
  startDashboard();
  startContent();
  startTemplates();
  startAnnouncements();
  startSettings();
  loadUsers('recent');
});

$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('loginError').textContent = '';
  try {
    await signInWithEmailAndPassword(auth, $('email').value.trim(), $('password').value);
  } catch (err) {
    $('loginError').textContent = 'Daxil olmaq alınmadı: ' + (err.code ?? err.message);
  }
});
$('logout').addEventListener('click', () => signOut(auth));

document.querySelectorAll('.sidebar nav button').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.sidebar nav button').forEach((x) => x.classList.toggle('active', x === b));
  document.querySelectorAll('.page').forEach((p) => p.classList.toggle('hidden', p.id !== `page-${b.dataset.page}`));
}));

// ------------------------------------------------------------- dashboard

let statsDays = [];

async function startDashboard() {
  try {
    const [users, pro] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(query(collection(db, 'users'), where('proGranted', '==', true))),
    ]);
    $('tUsers').textContent = users.data().count.toLocaleString();
    $('tPro').textContent = pro.data().count.toLocaleString();
  } catch (e) { console.warn(e); }

  const from = new Date();
  from.setDate(from.getDate() - 29);
  const keys = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(from);
    d.setDate(from.getDate() + i);
    keys.push(dayKey(d));
  }
  unsubs.push(onSnapshot(
    query(collection(db, 'stats'), where(documentId(), '>=', keys[0]), where(documentId(), '<=', keys[29])),
    (snap) => {
      const byDay = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
      statsDays = keys.map((k) => ({ day: k, ...{ activeUsers: 0, newUsers: 0, exports: 0, proPurchases: 0 }, ...byDay[k] }));
      const today = statsDays[statsDays.length - 1];
      $('tActive').textContent = (today.activeUsers ?? 0).toLocaleString();
      $('tExports').textContent = (today.exports ?? 0).toLocaleString();
      renderChart();
      renderStatsTable();
    },
    (e) => console.warn(e),
  ));
}

$('metric').addEventListener('change', renderChart);
$('toggleTable').addEventListener('click', () => {
  const t = $('statsTable');
  t.classList.toggle('hidden');
  $('chart').classList.toggle('hidden', !t.classList.contains('hidden'));
  $('toggleTable').textContent = t.classList.contains('hidden') ? 'Cədvəl' : 'Qrafik';
});

/** Single-series bar chart (one hue, no legend), hover tooltip per bar. */
function renderChart() {
  const metric = $('metric').value;
  const label = $('metric').selectedOptions[0].textContent;
  $('chartTitle').textContent = `${label} — son 30 gün`;
  const el = $('chart');
  const W = el.clientWidth || 800, H = el.clientHeight || 260;
  const m = { l: 36, r: 8, t: 10, b: 24 };
  const pw = W - m.l - m.r, ph = H - m.t - m.b;
  const vals = statsDays.map((d) => Number(d[metric] ?? 0));
  const max = Math.max(1, ...vals);
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const y = (v) => m.t + ph - (v / top) * ph;
  const bw = pw / vals.length;
  const gap = 2;
  let svg = `<svg viewBox="0 0 ${W} ${H}" aria-label="${esc(label)}">`;
  svg += '<g class="grid">';
  for (let v = 0; v <= top; v += step) svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/>`;
  svg += '</g><g class="axis">';
  for (let v = 0; v <= top; v += step) svg += `<text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  statsDays.forEach((d, i) => {
    if (i % 5 === 0 || i === statsDays.length - 1) svg += `<text x="${m.l + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${d.day.slice(5)}</text>`;
  });
  svg += '</g>';
  vals.forEach((v, i) => {
    const x = m.l + i * bw + gap / 2;
    const h = Math.max(0, y(0) - y(v));
    const w = Math.max(1, bw - gap);
    const r = Math.min(4, w / 2, h);
    // Rounded top only, anchored on the baseline.
    const path = h <= 0 ? '' : `M${x},${y(0)} V${y(v) + r} Q${x},${y(v)} ${x + r},${y(v)} H${x + w - r} Q${x + w},${y(v)} ${x + w},${y(v) + r} V${y(0)} Z`;
    svg += `<rect class="hit" data-i="${i}" x="${m.l + i * bw}" y="${m.t}" width="${bw}" height="${ph}"/>`;
    if (path) svg += `<path class="bar" data-i="${i}" d="${path}"/>`;
  });
  svg += '</svg>';
  el.innerHTML = svg;

  const tip = $('chartTip');
  el.querySelectorAll('.hit').forEach((h) => {
    h.addEventListener('mousemove', (e) => {
      const i = Number(h.dataset.i);
      el.querySelectorAll('.bar').forEach((b) => b.classList.toggle('hover', Number(b.dataset.i) === i));
      tip.innerHTML = `${esc(statsDays[i].day)} · ${esc(label)}: <b>${vals[i].toLocaleString()}</b>`;
      tip.classList.remove('hidden');
      const box = el.parentElement.getBoundingClientRect();
      tip.style.left = `${Math.min(e.clientX - box.left + 12, box.width - tip.offsetWidth - 8)}px`;
      tip.style.top = `${e.clientY - box.top - 36}px`;
    });
    h.addEventListener('mouseleave', () => {
      tip.classList.add('hidden');
      el.querySelectorAll('.bar').forEach((b) => b.classList.remove('hover'));
    });
  });
}

function niceStep(max) {
  const raw = max / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  return Math.max(1, (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p);
}

function renderStatsTable() {
  $('statsTable').querySelector('tbody').innerHTML = [...statsDays].reverse().map((d) =>
    `<tr><td>${esc(d.day)}</td><td class="num">${d.activeUsers ?? 0}</td><td class="num">${d.newUsers ?? 0}</td><td class="num">${d.exports ?? 0}</td><td class="num">${d.proPurchases ?? 0}</td></tr>`).join('');
}
window.addEventListener('resize', () => statsDays.length && renderChart());

// --------------------------------------------------------------- content

let contentDocs = [];

function startContent() {
  unsubs.push(onSnapshot(collection(db, 'content'), (snap) => {
    contentDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
    renderContent();
  }, (e) => console.warn(e)));
}

$('cFilter').addEventListener('change', renderContent);
$('cType').addEventListener('change', () => {
  const audio = $('cType').value !== 'sticker';
  document.querySelectorAll('.audio-only').forEach((el) => el.classList.toggle('hidden', !audio));
  $('cFile').accept = audio ? 'audio/*' : 'image/png,image/gif,image/webp';
});
$('cType').dispatchEvent(new Event('change'));

const TYPE_NAMES = { music: 'Musiqi', sfx: 'Səs effekti', sticker: 'Stiker' };

function renderContent() {
  const f = $('cFilter').value;
  const rows = contentDocs.filter((c) => !f || c.type === f);
  $('contentRows').innerHTML = rows.length ? rows.map((c) => `
    <tr>
      <td>${c.type === 'sticker' ? `<img class="thumb" src="${esc(c.url)}" alt="">` : `<audio src="${esc(c.url)}" preload="none" controls style="height:28px;width:140px"></audio>`}</td>
      <td>${esc(c.title)}${c.duration ? `<div class="muted small">${Number(c.duration).toFixed(1)} s${c.bpm ? ` · ${c.bpm} BPM` : ''}</div>` : ''}</td>
      <td>${TYPE_NAMES[c.type] ?? esc(c.type)}</td>
      <td>${esc(c.category)}</td>
      <td><input type="number" value="${c.order ?? 100}" data-act="order" data-id="${c.id}"></td>
      <td><input type="checkbox" ${c.pro ? 'checked' : ''} data-act="pro" data-id="${c.id}"></td>
      <td><input type="checkbox" ${c.active ? 'checked' : ''} data-act="active" data-id="${c.id}"></td>
      <td><button class="btn small danger" data-act="del" data-id="${c.id}">Sil</button></td>
    </tr>`).join('') : '<tr><td colspan="8" class="muted">Hələ məzmun yoxdur.</td></tr>';
}

$('contentRows').addEventListener('change', async (e) => {
  const { act, id } = e.target.dataset;
  if (!id) return;
  const patch = act === 'order' ? { order: Number(e.target.value) || 0 } : { [act]: e.target.checked };
  await updateDoc(doc(db, 'content', id), patch).then(() => toast('Yadda saxlanıldı')).catch((err) => toast('Xəta: ' + err.code));
});
$('contentRows').addEventListener('click', async (e) => {
  if (e.target.dataset.act !== 'del') return;
  const c = contentDocs.find((x) => x.id === e.target.dataset.id);
  if (!c || !confirm(`"${c.title}" silinsin? Bu, artıq istifadə edən layihələrə təsir etmir.`)) return;
  try {
    if (c.storagePath && storage) await deleteObject(sref(storage, c.storagePath)).catch(() => {});
    await deleteDoc(doc(db, 'content', c.id));
    toast('Silindi');
  } catch (err) { toast('Xəta: ' + err.code); }
});

/** Reads an audio file's duration in the browser. */
function audioDuration(src) {
  return new Promise((resolve) => {
    const a = new Audio();
    a.preload = 'metadata';
    a.onloadedmetadata = () => resolve(Number.isFinite(a.duration) ? a.duration : 0);
    a.onerror = () => resolve(0);
    a.src = src;
  });
}

$('contentForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const type = $('cType').value;
  const file = $('cFile').files[0];
  let url = $('cUrl').value.trim();
  const status = $('cStatus');
  if (!file && !url) return toast('Fayl seçin və ya URL yazın');
  const btn = e.submitter;
  btn.disabled = true;
  try {
    let storagePath = null;
    let duration = 0;
    if (file) {
      if (!storage) throw new Error('Storage qoşulmayıb (config.js storageBucket)');
      if (type !== 'sticker') duration = await audioDuration(URL.createObjectURL(file));
      storagePath = `content/${type}/${Date.now()}_${file.name.replace(/[^\w.\-]+/g, '_')}`;
      const task = uploadBytesResumable(sref(storage, storagePath), file, { contentType: file.type });
      await new Promise((res, rej) => task.on('state_changed',
        (s) => { status.textContent = `Yüklənir… ${Math.round((s.bytesTransferred / s.totalBytes) * 100)}%`; }, rej, res));
      url = await getDownloadURL(task.snapshot.ref);
    } else if (type !== 'sticker') {
      duration = await audioDuration(url);
    }
    await addDoc(collection(db, 'content'), {
      type,
      title: $('cTitle').value.trim(),
      category: $('cCategory').value.trim(),
      url,
      storagePath,
      duration: Math.round(duration * 10) / 10 || (type === 'music' ? 30 : 1),
      bpm: type === 'sticker' ? 0 : Number($('cBpm').value) || 0,
      license: type === 'sticker' ? '' : $('cLicense').value.trim(),
      pro: $('cPro').checked,
      active: true,
      order: 100,
      createdAt: serverTimestamp(),
    });
    e.target.reset();
    $('cType').value = type;
    $('cType').dispatchEvent(new Event('change'));
    status.textContent = '';
    toast('Əlavə olundu — tətbiqdə dərhal görünəcək');
  } catch (err) {
    status.textContent = '';
    toast('Xəta: ' + (err.code ?? err.message));
  } finally {
    btn.disabled = false;
  }
});

// ------------------------------------------------------------- templates

function startTemplates() {
  unsubs.push(onSnapshot(collection(db, 'templates'), (snap) => {
    const o = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
    $('templateRows').innerHTML = TEMPLATES.map((t, i) => {
      const v = o[t.id] ?? {};
      return `<tr>
        <td>${t.emoji} ${esc(t.name)} <span class="muted small">(${t.id})</span></td>
        <td><input type="checkbox" ${v.visible !== false ? 'checked' : ''} data-id="${t.id}" data-act="visible"></td>
        <td><input type="checkbox" ${v.trending ? 'checked' : ''} data-id="${t.id}" data-act="trending"></td>
        <td><input type="number" value="${v.order ?? (i + 1) * 10}" data-id="${t.id}" data-act="order"></td>
      </tr>`;
    }).join('');
  }, (e) => console.warn(e)));
}

$('templateRows').addEventListener('change', async (e) => {
  const { act, id } = e.target.dataset;
  if (!id) return;
  const patch = act === 'order' ? { order: Number(e.target.value) || 0 } : { [act]: e.target.checked };
  await setDoc(doc(db, 'templates', id), patch, { merge: true }).then(() => toast('Yadda saxlanıldı')).catch((err) => toast('Xəta: ' + err.code));
});

// ----------------------------------------------------------------- users

async function loadUsers(mode) {
  let q;
  if (mode === 'recent') q = query(collection(db, 'users'), orderBy('lastSeen', 'desc'), limit(50));
  else if (mode === 'pro') q = query(collection(db, 'users'), where('proGranted', '==', true), limit(200));
  try {
    let docs;
    if (mode === 'search') {
      const id = $('uSearch').value.trim();
      if (!id) return;
      const d = await getDoc(doc(db, 'users', id));
      docs = d.exists() ? [d] : [];
      if (!docs.length) toast('Tapılmadı');
    } else {
      docs = (await getDocs(q)).docs;
    }
    renderUsers(docs.map((d) => ({ id: d.id, ...d.data() })));
  } catch (err) { toast('Xəta: ' + err.code); }
}

function renderUsers(list) {
  $('userRows').innerHTML = list.length ? list.map((u) => `
    <tr>
      <td class="uid">${esc(u.id)}</td>
      <td>${esc(u.platform ?? '–')}</td>
      <td>${esc(u.locale ?? '–')}</td>
      <td>${fmtDate(u.createdAt)}</td>
      <td>${fmtDate(u.lastSeen)}</td>
      <td class="num">${u.exports ?? 0}</td>
      <td>${u.storePro ? '✅ ' + esc(u.storeProduct ?? '') : '–'}</td>
      <td><label class="check"><input type="checkbox" ${u.proGranted ? 'checked' : ''} data-uid="${esc(u.id)}"> Pro</label>
        ${u.proNote ? `<div class="muted small">${esc(u.proNote)}</div>` : ''}</td>
    </tr>`).join('') : '<tr><td colspan="8" class="muted">İstifadəçi yoxdur.</td></tr>';
}

$('userRows').addEventListener('change', async (e) => {
  const uid = e.target.dataset.uid;
  if (!uid) return;
  const grant = e.target.checked;
  const note = grant ? prompt('Qeyd (istəyə görə): niyə Pro verilir?', '') ?? '' : '';
  try {
    await updateDoc(doc(db, 'users', uid), { proGranted: grant, proNote: note, proGrantedAt: grant ? serverTimestamp() : null });
    toast(grant ? 'Pro verildi' : 'Pro götürüldü');
  } catch (err) { e.target.checked = !grant; toast('Xəta: ' + err.code); }
});
$('uSearchBtn').addEventListener('click', () => loadUsers('search'));
$('uSearch').addEventListener('keydown', (e) => e.key === 'Enter' && loadUsers('search'));
$('uRecent').addEventListener('click', () => loadUsers('recent'));
$('uProList').addEventListener('click', () => loadUsers('pro'));

// --------------------------------------------------------- announcements

function startAnnouncements() {
  unsubs.push(onSnapshot(query(collection(db, 'announcements'), orderBy('createdAt', 'desc')), (snap) => {
    $('annRows').innerHTML = snap.docs.length ? snap.docs.map((d) => {
      const a = d.data();
      return `<tr>
        <td><b>${esc(a.title?.az || a.title?.en || '')}</b><div class="muted small">${esc(a.body?.az || a.body?.en || '')}</div></td>
        <td class="small">${a.startAt ? fmtDate(a.startAt) : 'indi'} → ${a.endAt ? fmtDate(a.endAt) : 'müddətsiz'}</td>
        <td><input type="checkbox" ${a.active ? 'checked' : ''} data-id="${d.id}"></td>
        <td><button class="btn small danger" data-del="${d.id}">Sil</button></td>
      </tr>`;
    }).join('') : '<tr><td colspan="4" class="muted">Elan yoxdur.</td></tr>';
  }, (e) => console.warn(e)));
}

$('annForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const ts = (v) => (v ? Timestamp.fromDate(new Date(v)) : null);
  try {
    await addDoc(collection(db, 'announcements'), {
      title: { az: $('aTitleAz').value.trim(), en: $('aTitleEn').value.trim(), ru: $('aTitleRu').value.trim() },
      body: { az: $('aBodyAz').value.trim(), en: $('aBodyEn').value.trim(), ru: $('aBodyRu').value.trim() },
      link: $('aLink').value.trim() || null,
      startAt: ts($('aStart').value),
      endAt: ts($('aEnd').value),
      active: true,
      createdAt: serverTimestamp(),
    });
    e.target.reset();
    toast('Elan dərc olundu');
  } catch (err) { toast('Xəta: ' + err.code); }
});
$('annRows').addEventListener('change', (e) => {
  if (!e.target.dataset.id) return;
  updateDoc(doc(db, 'announcements', e.target.dataset.id), { active: e.target.checked })
    .then(() => toast('Yadda saxlanıldı')).catch((err) => toast('Xəta: ' + err.code));
});
$('annRows').addEventListener('click', (e) => {
  const id = e.target.dataset.del;
  if (!id || !confirm('Elan silinsin?')) return;
  deleteDoc(doc(db, 'announcements', id)).then(() => toast('Silindi')).catch((err) => toast('Xəta: ' + err.code));
});

// -------------------------------------------------------------- settings

function startSettings() {
  unsubs.push(onSnapshot(doc(db, 'config', 'app'), (s) => {
    const v = s.data() ?? {};
    $('sAds').checked = v.adsEnabled !== false;
    $('sWatermark').checked = v.watermarkEnabled !== false;
  }, (e) => console.warn(e)));
}
for (const [id, key] of [['sAds', 'adsEnabled'], ['sWatermark', 'watermarkEnabled']]) {
  $(id).addEventListener('change', (e) => {
    setDoc(doc(db, 'config', 'app'), { [key]: e.target.checked }, { merge: true })
      .then(() => toast('Yadda saxlanıldı')).catch((err) => { e.target.checked = !e.target.checked; toast('Xəta: ' + err.code); });
  });
}
