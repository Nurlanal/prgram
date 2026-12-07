/* İdarə paneli – Metro plitələri */
(function () {
  const App = window.App;
  const { h, money, api } = App;

  App.page('dashboard', {
    title: 'İdarə paneli',
    async render(el) {
      let timer;
      async function load() {
        let d;
        try { d = await api('dashboard'); } catch (e) { el.innerHTML = ''; el.appendChild(h('div', { class: 'empty bad' }, e.message)); return; }
        el.innerHTML = '';
        const t = d.today;
        const canRep = App.can('reports');
        const tile = (cls, attrs, ...kids) => h('div', Object.assign({ class: 'tile ' + cls }, attrs), ...kids);
        const icon = (n, s) => h('div', { class: 'ti', html: Icons.icon(n, s || 44) });
        const maxH = Math.max(1, ...d.hourly.map(x => x.total));
        const hours = Array.from({ length: 24 }, (_, i) => (d.hourly.find(x => x.h === i) || { total: 0 }).total);
        const tiles = h('div', { class: 'tiles' },
          tile('w2 h2 bg-blue', { onclick: () => canRep && App.go('reports') },
            h('div', { class: 'tt' }, 'Bugünkü ümumi satış'),
            h('div', { class: 'tv', style: { fontSize: '44px' } }, money(t.total_sales) + ' AZN'),
            h('div', { class: 'ts' }, `${t.sales_count} satış · nağd ${money(t.cash)} · kart ${money(t.card)}`),
            canRep ? h('div', { class: 'ts', style: { marginTop: '6px' } }, 'Xalis gəlir: ', h('b', null, money(t.net_profit) + ' AZN'), ` (xərclər ${money(t.expenses)})`) : null,
            h('div', { class: 'bars', title: 'Saatlar üzrə satış' }, hours.map(v => h('i', { style: { height: Math.round(v / maxH * 100) + '%' } }))),
            h('div', { class: 'tl' }, 'Bu gün · saatlar üzrə')),
          tile('bg-green', { onclick: () => App.go('tables') }, h('div', { class: 'tv' }, String(d.tables.active + d.tables.paused + d.tables.awaiting) + ' / ' + d.tables.total),
            h('div', { class: 'ts' }, `${d.tables.active} oynayır · ${d.tables.paused} fasilədə`, h('br'), `${d.tables.awaiting} hesab gözləyir`), h('div', { class: 'tl' }, 'Aktiv masalar'), h('div', { class: 'tr', html: Icons.icon('gamepad', 22) })),
          tile('bg-dgreen', { onclick: () => App.go('tables') }, icon('gamepad', 40), h('div', { class: 'tl' }, 'Boş masalar'), h('div', { class: 'tr', style: { fontSize: '26px', bottom: '4px' } }, String(d.tables.free))),
          tile(d.shift_open ? 'bg-teal' : 'bg-red', { onclick: () => App.can(['cash', 'expenses']) && App.go('cash') },
            h('div', { class: 'tv' }, d.cash_balance === null ? '—' : money(d.cash_balance)),
            h('div', { class: 'ts' }, d.shift_open ? 'Kassa açıqdır · ' + App.fmtTime(d.shift.opened_at) : 'Kassa bağlıdır'),
            h('div', { class: 'tl' }, 'Kassa qalığı (AZN)'), h('div', { class: 'tr', html: Icons.icon('wallet', 22) })),
          canRep ? tile('bg-violet', { onclick: () => App.go('reports') }, h('div', { class: 'tv' }, money(t.net_profit)),
            h('div', { class: 'ts' }, 'Satış − maya dəyəri − xərclər'), h('div', { class: 'tl' }, 'Bugünkü xalis gəlir'), h('div', { class: 'tr', html: Icons.icon('chart', 22) })) : null,
          tile('w2 bg-orange', { onclick: () => App.go('menu') }, h('div', { class: 'tt' }, 'Kafe / Menyu'),
            h('div', { class: 'tv' }, money(t.by_kind.menu) + ' AZN'),
            h('div', { class: 'ts' }, `Bu gün ${d.today_orders} sifariş · ${d.open_orders} açıq sifariş`), h('div', { class: 'tr', html: Icons.icon('cup', 30) })),
          tile('bg-dblue', { onclick: () => App.go('tables') }, h('div', { class: 'tv' }, money(t.by_kind.ps)), h('div', { class: 'tl' }, 'PlayStation gəliri'), h('div', { class: 'tr', html: Icons.icon('gamepad', 22) })),
          tile('bg-magenta', { onclick: () => App.go('print') }, h('div', { class: 'tv' }, money(t.by_kind.print)),
            h('div', { class: 'ts' }, d.unpaid_print.cnt ? `${d.unpaid_print.cnt} ödənilməmiş (${money(d.unpaid_print.total)})` : ''),
            h('div', { class: 'tl' }, 'Çap xidməti gəliri'), h('div', { class: 'tr', html: Icons.icon('printer', 22) })),
          tile('bg-purple', { onclick: () => App.go('accessories') }, h('div', { class: 'tv' }, money(t.by_kind.accessory)), h('div', { class: 'tl' }, 'Aksesuar satışı'), h('div', { class: 'tr', html: Icons.icon('headset', 22) })),
          tile('w2 h2 ' + (d.low_stock_count ? 'bg-red' : 'bg-gray'), { onclick: () => App.can(['stock.view', 'stock.manage']) && App.go('stock', { tab: 'low' }) },
            h('div', { class: 'tt' }, 'Anbar xəbərdarlıqları' + (d.low_stock_count ? ` (${d.low_stock_count})` : '')),
            d.low_stock.length ? h('div', { class: 'list' }, d.low_stock.map(p => h('div', { class: 'row' }, h('span', { class: 'grow' }, p.name), h('b', null, App.qty(p.stock) + ' ' + p.unit), h('span', { style: { opacity: .75 } }, ' / min ' + App.qty(p.min_stock)))))
              : h('div', { class: 'ts mt' }, 'Bütün məhsullar kifayət qədərdir'),
            h('div', { class: 'tr', html: Icons.icon('alert', 26) })),
          tile('w2 h2 bg-lblue', { onclick: () => App.can(['sales', 'reports']) && App.go('sales') },
            h('div', { class: 'tt' }, 'Son əməliyyatlar'),
            h('div', { class: 'list' }, d.recent_sales.length ? d.recent_sales.map(s => h('div', { class: 'row', style: s.status === 'void' ? { textDecoration: 'line-through', opacity: .7 } : null },
              h('span', { style: { opacity: .8 } }, App.fmtTime(s.created_at)),
              h('span', { class: 'grow' }, s.receipt_no + ' · ' + (s.table_name || { quick: 'Sürətli satış', order: 'Sifariş', print: 'Çap', table: 'Masa' }[s.source] || '')),
              h('b', null, money(s.total)))) : h('div', null, 'Hələ satış yoxdur')),
            h('div', { class: 'tr', html: Icons.icon('receipt', 26) })),
          App.can('stock.view') || App.can('stock.manage') ? tile('bg-yellow', { onclick: () => App.go('stock') }, icon('box'), h('div', { class: 'tl' }, 'Anbar')) : null,
          App.can('print') ? tile('bg-red', { onclick: () => App.go('print') }, icon('printer'), h('div', { class: 'tl' }, 'Yeni çap')) : null,
          App.can('sales') ? tile('bg-green', { onclick: () => App.go('accessories') }, icon('barcode'), h('div', { class: 'tl' }, 'Sürətli satış')) : null,
          App.can('settings') ? tile('bg-gray', { onclick: () => App.go('settings') }, icon('gear'), h('div', { class: 'tl' }, 'Parametrlər')) : null
        );
        el.appendChild(tiles);
        if (App.can('audit') && d.recent_audit.length) {
          el.appendChild(h('div', { class: 'panel mt' }, h('h3', null, 'Son istifadəçi əməliyyatları'),
            App.table([
              { label: 'Vaxt', render: r => App.fmtDT(r.created_at), width: '140px' },
              { label: 'İstifadəçi', key: 'username', width: '120px' },
              { label: 'Əməliyyat', key: 'action', width: '200px' },
              { label: 'Təfərrüat', key: 'details' }
            ], d.recent_audit)));
        }
      }
      await load();
      timer = setInterval(load, 30000);
      return { dispose: () => clearInterval(timer) };
    }
  });
})();
