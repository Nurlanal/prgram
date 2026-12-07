/* Sifarişlər: açıq / gözləmədə olan ayrıca sifarişlər və masa sifarişləri, tarixçə */
(function () {
  const App = window.App;
  const { h, money, api } = App;
  const ST = { open: ['Açıq', 'orange'], held: ['Gözləmədə', 'purple'], paid: ['Ödənilib', 'green'], cancelled: ['Ləğv edilib', 'gray'] };

  App.page('orders', {
    title: 'Sifarişlər',
    async render(el) {
      let tab = 'active';
      let rng = App.range('today');
      const body = h('div');
      el.append(h('div', { class: 'toolbar' },
        App.tabs([{ value: 'active', label: 'Aktiv sifarişlər' }, { value: 'history', label: 'Tarixçə' }], tab, v => { tab = v; load(); }),
        h('div', { class: 'grow' }),
        App.can('orders') ? h('button', { class: 'btn primary', onclick: async () => { const o = await App.run('orders:create', {}); if (o) App.openOrder({ order_id: o.id }, load); } }, App.ic('plus'), 'Yeni ayrı sifariş') : null), body);

      async function load() {
        body.innerHTML = '';
        if (tab === 'active') {
          const list = (await api('orders:list', { status: ['open', 'held'] })).filter(o => o.item_count > 0);
          const standalone = list.filter(o => !o.session_id);
          const tableOrders = list.filter(o => o.session_id);
          const card = o => h('div', { class: 'ordercard ' + o.status, onclick: () => App.openOrder({ order_id: o.id, table_name: o.table_name }, load) },
            h('div', { class: 'row' }, h('span', { class: 't grow' }, o.table_name ? 'Masa ' + o.table_name : (o.customer || o.order_no)), h('span', { class: 'pill ' + ST[o.status][1] }, ST[o.status][0])),
            h('div', { class: 'muted' }, `${o.order_no} · ${App.fmtTime(o.created_at)} · ${o.user_name || ''}`),
            o.note ? h('div', null, o.note) : null,
            h('div', { class: 'row' }, h('span', { class: 'grow muted' }, App.qty(o.item_count) + ' məhsul'), h('b', { style: { fontSize: '20px' } }, money(o.total) + ' AZN')));
          body.append(h('h3', { style: { fontWeight: 400 } }, 'Ayrı sifarişlər (ödəniş gözləyir)'),
            standalone.length ? h('div', { class: 'cards' }, standalone.map(card)) : h('div', { class: 'empty' }, 'Açıq və ya gözləmədə sifariş yoxdur'),
            h('h3', { style: { fontWeight: 400, marginTop: '24px' } }, 'PlayStation masalarının sifarişləri'),
            tableOrders.length ? h('div', { class: 'cards' }, tableOrders.map(card)) : h('div', { class: 'empty' }, 'Masalarda sifariş yoxdur'));
          // boş qalmış köhnə sifarişləri gizlət
        } else {
          const rp = App.rangePicker(rng, r => { rng = r; loadHist(); });
          const holder = h('div');
          body.append(h('div', { class: 'toolbar' }, rp), holder);
          const loadHist = async () => {
            const list = await api('orders:list', { from: rng.from, to: rng.to, limit: 2000 });
            holder.innerHTML = '';
            holder.append(App.table([
              { label: 'Nömrə', key: 'order_no' },
              { label: 'Vaxt', render: r => App.fmtDT(r.created_at) },
              { label: 'Masa / müştəri', render: r => r.table_name || r.customer || '-' },
              { label: 'İşçi', key: 'user_name' },
              { label: 'Məhsul sayı', num: true, render: r => App.qty(r.item_count) },
              { label: 'Məbləğ', num: true, render: r => money(r.total) },
              { label: 'Status', render: r => h('span', { class: 'pill ' + ST[r.status][1] }, ST[r.status][0]) }
            ], list, { onRow: r => (r.status === 'open' || r.status === 'held') ? App.openOrder({ order_id: r.id, table_name: r.table_name }, load) : viewOrder(r.id) }));
          };
          loadHist();
        }
        App.refreshStatus && App.refreshStatus();
      }
      async function viewOrder(id) {
        const o = await App.run('orders:get', { id });
        if (!o) return;
        App.modal({
          title: 'Sifariş ' + o.order_no, size: 'wide',
          body: h('div', null, h('div', { class: 'muted mb' }, `${App.fmtDT(o.created_at)} · ${o.table_name ? 'Masa ' + o.table_name : 'Ayrı sifariş'} · ${ST[o.status][0]}${o.note ? ' · ' + o.note : ''}`),
            App.table([{ label: 'Məhsul', key: 'name' }, { label: 'Say', num: true, render: r => App.qty(r.qty) }, { label: 'Qiymət', num: true, render: r => money(r.unit_price) }, { label: 'Məbləğ', num: true, render: r => money(Math.round(r.qty * r.unit_price)) }], o.items, { foot: [{ v: 'Cəmi', span: 3 }, { v: money(o.total), num: true }] })),
          buttons: [o.sale_id && App.can(['sales', 'reports']) ? { text: 'Qəbzə bax', onClick: () => { App.showSale(o.sale_id); } } : null, { text: 'Bağla', cls: 'primary' }]
        });
      }
      await load();
      const t = setInterval(() => { if (tab === 'active' && !App.topModal()) load(); }, 20000);
      return { dispose: () => clearInterval(t), onBarcode: code => App.toast('Sifarişə məhsul əlavə etmək üçün sifarişi açın (' + code + ')', 'info') };
    }
  });
})();
