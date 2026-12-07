/* İstifadəçilər və səlahiyyətlər */
(function () {
  const App = window.App;
  const { h, api, toast } = App;

  App.page('users', {
    title: 'İstifadəçilər',
    async render(el) {
      const meta = await api('auth:meta');
      const holder = h('div');
      el.append(h('div', { class: 'toolbar' }, h('div', { class: 'muted grow' }, 'Administrator bütün əməliyyatları edə bilər. Kassir və işçilər yalnız onlara verilmiş səlahiyyətlərlə işləyir.'),
        h('button', { class: 'btn primary', onclick: () => edit() }, App.ic('plus'), 'Yeni istifadəçi')), holder);

      async function load() {
        const users = await api('users:list');
        holder.innerHTML = '';
        holder.append(App.table([
          { label: 'Ad, soyad', render: r => h('b', null, r.full_name) },
          { label: 'İstifadəçi adı', key: 'username' },
          { label: 'Rol', render: r => h('span', { class: 'pill ' + (r.role === 'admin' ? 'red' : r.role === 'cashier' ? 'blue' : 'gray') }, meta.roles[r.role]) },
          { label: 'Səlahiyyətlər', render: r => r.role === 'admin' ? 'Hamısı' : r.permissions.length + ' / ' + Object.keys(meta.permissions).length },
          { label: 'Son giriş', render: r => r.last_login ? App.fmtDT(r.last_login) : '-' },
          { label: 'Status', render: r => r.active ? h('span', { class: 'pill green' }, 'Aktiv') : h('span', { class: 'pill gray' }, 'Deaktiv') }
        ], users, { onRow: edit }));
      }

      function edit(u) {
        u = u || { role: 'cashier', permissions: meta.presets.cashier, active: true };
        const fn = h('input', { type: 'text', value: u.full_name || '' });
        const un = h('input', { type: 'text', value: u.username || '' });
        const pw = h('input', { type: 'password', placeholder: u.id ? 'Dəyişmək üçün yazın' : '' });
        const role = h('select', null, Object.entries(meta.roles).map(([k, v]) => h('option', { value: k, selected: k === u.role }, v)));
        const active = h('input', { type: 'checkbox', checked: u.active });
        const checks = {};
        const permBox = h('div', { class: 'perm-list' }, Object.entries(meta.permissions).map(([k, v]) => {
          checks[k] = h('input', { type: 'checkbox', checked: u.permissions.includes(k) });
          return h('label', { class: 'check' }, checks[k], v);
        }));
        const syncRole = (applyPreset) => {
          const isAdmin = role.value === 'admin';
          Object.entries(checks).forEach(([k, c]) => {
            if (isAdmin) c.checked = true;
            else if (applyPreset) c.checked = (meta.presets[role.value] || []).includes(k);
            c.disabled = isAdmin;
          });
        };
        role.onchange = () => syncRole(true);
        syncRole(false);
        const L = (t, e) => h('label', { class: 'f' }, h('span', null, t), e);
        App.modal({
          title: u.id ? 'İstifadəçi: ' + u.full_name : 'Yeni istifadəçi', size: 'wide',
          body: h('div', { class: 'col' },
            h('div', { class: 'grid2' }, L('Ad, soyad *', fn), L('İstifadəçi adı *', un), L(u.id ? 'Yeni şifrə' : 'Şifrə *', pw), L('Rol', role)),
            h('label', { class: 'check' }, active, 'Aktiv (deaktiv istifadəçi sistemə daxil ola bilməz)'),
            h('h4', { style: { margin: '8px 0 0' } }, 'Səlahiyyətlər'), permBox),
          buttons: [{ text: 'İmtina' }, { text: 'Yadda saxla', cls: 'primary', icon: 'check', onClick: async () => {
            try {
              await api('users:save', { id: u.id, full_name: fn.value, username: un.value, password: pw.value || undefined, role: role.value, active: active.checked, permissions: Object.keys(checks).filter(k => checks[k].checked) });
              toast('İstifadəçi yadda saxlanıldı', 'ok'); load(); return true;
            } catch (e) { toast(e.message, 'err'); return false; }
          } }]
        });
      }
      await load();
      return {};
    }
  });
})();
