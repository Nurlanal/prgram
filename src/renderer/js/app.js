/* Tətbiqin başlanğıcı: giriş, əsas pəncərə, naviqasiya */
(function () {
  const App = window.App;
  const { h, ic, api, run, toast } = App;

  App.user = null;
  App.settings = {};
  App.currentPage = null;

  App.can = function (perm) {
    const u = App.user;
    if (!u) return false;
    if (u.role === 'admin') return true;
    if (Array.isArray(perm)) return perm.some(p => u.permissions.includes(p));
    return u.permissions.includes(perm);
  };

  function applyTheme(t) { document.documentElement.setAttribute('data-theme', t === 'light' ? 'light' : 'dark'); }

  App.reloadSettings = async function () {
    App.settings = await api('settings:get');
    applyTheme(App.settings.theme);
    const biz = document.querySelector('#sidebar .biz');
    if (biz) biz.textContent = App.settings.business_name;
    return App.settings;
  };

  App.onAuthLost = function () {
    if (!App.user) return;
    App.user = null;
    toast('Sessiya bitdi. Yenidən daxil olun', 'warn');
    showLogin();
  };

  /* ---------------- Giriş / Quraşdırma ---------------- */
  function heroTiles() {
    const t = [['bg-blue', 'gamepad'], ['bg-orange', 'cup'], ['bg-green', 'printer'], ['bg-violet', 'bag'], ['bg-teal', 'wallet'], ['bg-red', 'chart'], ['bg-magenta', 'receipt'], ['bg-dblue', 'box']];
    return h('div', { class: 'tiles-mini' }, t.map(([c, i]) => h('div', { class: c, html: Icons.icon(i, 30) })));
  }

  async function showLogin() {
    document.getElementById('app').innerHTML = '';
    document.querySelectorAll('.modal-bg').forEach(m => m.remove());
    const status = await api('app:status');
    applyTheme(status.theme);
    const root = document.getElementById('login');
    root.innerHTML = '';
    root.classList.remove('hidden');
    const err = h('div', { class: 'err hidden' });
    const showErr = m => { err.textContent = m; err.classList.remove('hidden'); };
    const hero = h('div', { class: 'hero' }, h('h1', { html: 'İş<b>POS</b>' }),
      h('p', null, 'PlayStation klub, kafe, çap xidməti və aksesuar satışı üçün peşəkar idarəetmə proqramı'), heroTiles());
    let form;
    if (!status.setup_done) {
      const biz = h('input', { type: 'text', placeholder: 'Məs: GameZone PlayStation Club' });
      const fn = h('input', { type: 'text', placeholder: 'Ad Soyad' });
      const un = h('input', { type: 'text', value: 'admin' });
      const p1 = h('input', { type: 'password' });
      const p2 = h('input', { type: 'password' });
      form = h('form', null, h('h2', null, 'İlk quraşdırma'),
        h('div', { class: 'muted', style: { color: 'rgba(255,255,255,.7)', fontSize: '13px' } }, 'Administrator hesabı yaradın. Bu hesabla bütün parametrləri idarə edəcəksiniz.'),
        h('label', { class: 'f' }, h('span', null, 'Müəssisənin adı'), biz),
        h('label', { class: 'f' }, h('span', null, 'Administratorun adı, soyadı'), fn),
        h('label', { class: 'f' }, h('span', null, 'İstifadəçi adı'), un),
        h('div', { class: 'grid2' }, h('label', { class: 'f' }, h('span', null, 'Şifrə'), p1), h('label', { class: 'f' }, h('span', null, 'Şifrə (təkrar)'), p2)),
        err, h('button', { class: 'btn primary lg', type: 'submit' }, 'Quraşdır və daxil ol'));
      form.onsubmit = async e => {
        e.preventDefault();
        if (p1.value !== p2.value) return showErr('Şifrələr eyni deyil');
        try {
          App.user = await api('auth:setup', { business_name: biz.value, full_name: fn.value, username: un.value, password: p1.value });
          startShell();
        } catch (x) { showErr(x.message); }
      };
      setTimeout(() => biz.focus(), 50);
    } else {
      const users = await api('auth:users');
      const un = h('input', { type: 'text', value: localStorage.getItem('lastUser') || '' });
      const pw = h('input', { type: 'password' });
      const userBtns = h('div', { class: 'users' }, users.map(u => h('button', {
        type: 'button', class: u.username === un.value ? 'on' : '',
        onclick: (ev) => { un.value = u.username; userBtns.querySelectorAll('button').forEach(b => b.classList.remove('on')); ev.target.classList.add('on'); pw.focus(); }
      }, u.full_name)));
      form = h('form', null, h('h2', null, 'Sistemə giriş'), userBtns,
        h('label', { class: 'f' }, h('span', null, 'İstifadəçi adı'), un),
        h('label', { class: 'f' }, h('span', null, 'Şifrə'), pw),
        err, h('button', { class: 'btn primary lg', type: 'submit' }, 'Daxil ol'));
      form.onsubmit = async e => {
        e.preventDefault();
        try {
          App.user = await api('auth:login', { username: un.value, password: pw.value });
          localStorage.setItem('lastUser', App.user.username);
          startShell();
        } catch (x) { showErr(x.message); pw.select(); }
      };
      setTimeout(() => (un.value ? pw : un).focus(), 50);
    }
    root.appendChild(h('div', { class: 'box' }, hero, form));
  }

  /* ---------------- Əsas pəncərə ---------------- */
  const NAV = [
    ['dashboard', 'İdarə paneli', 'dashboard', null],
    ['tables', 'PlayStation masaları', 'gamepad', ['tables.operate', 'tables.manage']],
    ['menu', 'Kafe / Menyu', 'cup', ['orders', 'sales']],
    ['accessories', 'Aksesuar mağazası', 'headset', ['sales']],
    ['orders', 'Sifarişlər', 'list', ['orders', 'sales']],
    ['print', 'Çap xidməti', 'printer', ['print']],
    ['stock', 'Anbar', 'box', ['stock.view', 'stock.manage']],
    ['cash', 'Kassa', 'wallet', ['cash', 'expenses']],
    ['sales', 'Satışlar və qəbzlər', 'receipt', ['sales', 'reports']],
    ['reports', 'Hesabatlar', 'chart', ['reports']],
    ['users', 'İstifadəçilər', 'users', ['users']],
    ['audit', 'Əməliyyat tarixçəsi', 'history', ['audit']],
    ['settings', 'Parametrlər', 'gear', ['settings', 'backup']]
  ];

  async function startShell() {
    document.getElementById('login').classList.add('hidden');
    await App.reloadSettings();
    App.imageBase = await api('images:base');
    const nav = h('nav', { id: 'nav' });
    for (const [id, label, icon, perm] of NAV) {
      if (perm && !App.can(perm)) continue;
      nav.appendChild(h('a', { dataset: { page: id }, onclick: () => App.go(id) }, h('span', { class: 'ic', html: Icons.icon(icon, 19) }), label, h('span', { class: 'badge hidden' })));
    }
    const roleName = { admin: 'Administrator', cashier: 'Kassir', waiter: 'İşçi' }[App.user.role] || App.user.role;
    const sidebar = h('aside', { id: 'sidebar' },
      h('div', { class: 'brand', html: 'İş<b>POS</b>' }),
      h('div', { class: 'biz' }, App.settings.business_name),
      nav,
      h('div', { class: 'user' },
        h('div', { class: 'name' }, App.user.full_name, h('div', { class: 'role' }, roleName)),
        h('button', { title: 'Şifrəni dəyiş', onclick: changePassword, html: Icons.icon('lock', 15) }),
        h('button', { title: 'Çıxış (istifadəçini dəyiş)', onclick: logout, html: Icons.icon('logout', 15) })));
    const shiftEl = h('div', { class: 'shift', onclick: () => App.can(['cash', 'expenses']) && App.go('cash') });
    const clock = h('div', { class: 'clock' });
    const date = h('div', { class: 'date' });
    const top = h('header', { id: 'topbar' },
      h('h1', { id: 'page-title' }), shiftEl,
      h('button', { class: 'iconbtn', title: 'Tam ekran (F11)', onclick: () => api('app:fullscreen'), html: Icons.icon('expand', 17) }),
      h('button', { class: 'iconbtn', title: 'Dark / Light rejim', onclick: toggleTheme, id: 'theme-btn' }),
      h('div', null, clock, date));
    const main = h('main', { id: 'main' }, top, h('section', { id: 'content' }));
    const app = document.getElementById('app');
    app.innerHTML = '';
    app.append(sidebar, main);
    updateThemeBtn();
    const days = ['Bazar', 'Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə'];
    const tick = () => { const n = Date.now(); clock.textContent = App.fmtTime(n, true); date.textContent = days[new Date(n).getDay()] + ', ' + App.fmtDate(n); };
    tick();
    clearInterval(App._clock);
    App._clock = setInterval(tick, 1000);
    App.refreshStatus = async () => {
      try {
        const st = await api('cash:status');
        shiftEl.className = 'shift ' + (st.shift ? 'open' : 'closed');
        shiftEl.textContent = st.shift ? 'Kassa açıqdır' + (st.summary ? ' · ' + App.money(st.summary.expected_cash) + ' AZN' : '') : 'Kassa bağlıdır';
        if (!App.can(['cash', 'expenses']) && st.shift) shiftEl.textContent = 'Kassa açıqdır';
        if (App.can(['orders', 'sales'])) {
          const open = await api('orders:list', { status: ['open', 'held'] });
          const n = open.filter(o => !o.session_id && o.item_count > 0).length;
          const b = document.querySelector('#nav a[data-page="orders"] .badge');
          if (b) { b.textContent = n; b.classList.toggle('hidden', !n); }
        }
      } catch (_) { /* ignore */ }
    };
    App.refreshStatus();
    clearInterval(App._status);
    App._status = setInterval(App.refreshStatus, 15000);
    App.go('dashboard');
  }

  App.go = async function (id, params) {
    const def = App.pages[id];
    if (!def) return;
    const navDef = NAV.find(n => n[0] === id);
    if (navDef && navDef[3] && !App.can(navDef[3])) { toast('Bu bölməyə giriş icazəniz yoxdur', 'err'); return; }
    if (App.currentPage && App.currentPage.dispose) { try { App.currentPage.dispose(); } catch (_) { /* */ } }
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.dataset.page === id));
    document.getElementById('page-title').textContent = def.title;
    const old = document.getElementById('content');
    const content = h('section', { id: 'content', class: def.noscroll ? 'noscroll' : '' });
    old.replaceWith(content);
    App.currentId = id;
    App.currentPage = {};
    try {
      const r = await def.render(content, params || {});
      if (App.currentId === id) App.currentPage = r || {};
    } catch (e) {
      content.appendChild(h('div', { class: 'empty bad' }, 'Xəta: ' + e.message));
      console.error(e);
    }
  };

  async function toggleTheme() {
    const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(t);
    updateThemeBtn();
    await run('settings:theme', { theme: t });
    App.settings.theme = t;
  }
  function updateThemeBtn() {
    const b = document.getElementById('theme-btn');
    if (b) b.innerHTML = Icons.icon(document.documentElement.getAttribute('data-theme') === 'dark' ? 'sun' : 'moon', 17);
  }

  async function logout() {
    if (!(await App.confirm('İstifadəçidən çıxmaq istəyirsiniz?', { ok: 'Çıxış' }))) return;
    await run('auth:logout');
    App.user = null;
    if (App.currentPage && App.currentPage.dispose) App.currentPage.dispose();
    clearInterval(App._status);
    showLogin();
  }

  function changePassword() {
    App.formModal({
      title: 'Şifrəni dəyiş', size: 'narrow',
      fields: [
        { name: 'old_password', label: 'Köhnə şifrə', type: 'password', required: true, span: true },
        { name: 'new_password', label: 'Yeni şifrə', type: 'password', required: true, span: true },
        { name: 'new2', label: 'Yeni şifrə (təkrar)', type: 'password', required: true, span: true }
      ],
      onSubmit: async v => {
        if (v.new_password !== v.new2) throw new Error('Yeni şifrələr eyni deyil');
        await api('auth:changePassword', v);
        toast('Şifrə dəyişdirildi', 'ok');
      }
    });
  }

  /** Kassa bağlı olduqda açmağı təklif edir */
  App.offerOpenShift = function () {
    if (App._offering) return;
    App._offering = true;
    App.formModal({
      title: 'Kassanı açın', size: 'narrow', submit: 'Kassanı aç',
      fields: [{ name: 'opening_amount', label: 'Kassadakı nağd məbləğ (AZN)', type: 'money', value: 0, span: true }],
      onSubmit: async v => { await api('cash:open', v); toast('Kassa açıldı', 'ok'); App.refreshStatus(); }
    }).then(() => { App._offering = false; });
  };

  window.addEventListener('error', e => console.error(e.error || e.message));
  document.addEventListener('DOMContentLoaded', () => {
    showLogin().catch(e => { document.body.innerHTML = '<div style="padding:40px;color:#fff">Xəta: ' + App.esc(e.message) + '</div>'; });
  });
  // Ctrl+F – axtarış sahəsinə fokus
  document.addEventListener('keydown', e => {
    if (e.ctrlKey && (e.key === 'f' || e.key === 'F')) {
      const s = document.querySelector('#content input[type=search]');
      if (s) { e.preventDefault(); s.focus(); s.select(); }
    }
  });
})();
