/* İstifadəçi əməliyyatlarının tarixçəsi */
(function () {
  const App = window.App;
  const { h, api, toast } = App;

  App.page('audit', {
    title: 'Əməliyyat tarixçəsi',
    async render(el) {
      let rng = App.range('week'); let search = '';
      let rows = [];
      const holder = h('div');
      const s = h('input', { type: 'search', placeholder: 'İstifadəçi, əməliyyat, təfərrüat...' });
      s.oninput = App.debounce(() => { search = s.value.trim(); load(); }, 300);
      el.append(h('div', { class: 'toolbar' }, App.rangePicker(rng, r => { rng = r; load(); }), s, h('div', { class: 'grow' }),
        h('button', { class: 'btn', onclick: () => api('export:excel', { filename: 'emeliyyat-tarixcesi-' + App.isoDate(rng.from), sheets: [{ name: 'Tarixçə', rows: [['Vaxt', 'İstifadəçi', 'Əməliyyat', 'Təfərrüat'], ...rows.map(r => [App.fmtDT(r.created_at), r.username, r.action, r.details])] }] }).then(p => p && toast('Saxlanıldı', 'ok')).catch(e => toast(e.message, 'err')) }, App.ic('download'), 'Excel')), holder);
      async function load() {
        rows = await api('audit:list', { from: rng.from, to: rng.to, search: search || undefined, limit: 5000 });
        holder.innerHTML = '';
        holder.append(App.table([
          { label: 'Vaxt', render: r => App.fmtDT(r.created_at), width: '140px' },
          { label: 'İstifadəçi', key: 'username', width: '130px' },
          { label: 'Əməliyyat', render: r => h('b', { class: /Uğursuz|ləğv|silindi|Ləğv/i.test(r.action) ? 'bad' : '' }, r.action), width: '220px' },
          { label: 'Təfərrüat', key: 'details' }
        ], rows, { maxHeight: 'calc(100vh - 200px)' }));
      }
      await load();
      return {};
    }
  });
})();
