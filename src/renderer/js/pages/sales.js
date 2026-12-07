/* Satışlar və qəbzlər: axtarış, təkrar çap, ləğv */
(function () {
  const App = window.App;
  const { h, money, api, toast } = App;
  const SRC = { table: 'Masa', quick: 'Sürətli satış', order: 'Sifariş', print: 'Çap xidməti' };

  App.page('sales', {
    title: 'Satışlar və qəbzlər',
    async render(el) {
      let rng = App.range('today'); let search = ''; let source = ''; let status = '';
      const holder = h('div');
      let rows = [];
      const s = h('input', { type: 'search', placeholder: 'Qəbz №, müştəri, masa, məhsul...' });
      s.oninput = App.debounce(() => { search = s.value.trim(); load(); }, 300);
      const srcSel = h('select', { onchange: e => { source = e.target.value; load(); } }, h('option', { value: '' }, 'Bütün mənbələr'), Object.entries(SRC).map(([k, v]) => h('option', { value: k }, v)));
      const stSel = h('select', { onchange: e => { status = e.target.value; load(); } }, h('option', { value: '' }, 'Bütün statuslar'), h('option', { value: 'completed' }, 'Tamamlanmış'), h('option', { value: 'void' }, 'Ləğv edilmiş'));
      const exportX = () => api('export:excel', { filename: 'satislar-' + App.isoDate(rng.from), sheets: [{ name: 'Satışlar', rows: [['Qəbz №', 'Tarix', 'Mənbə', 'Masa', 'Müştəri', 'Kassir', 'Ara cəm', 'Endirim', 'Cəmi', 'Ödəniş', 'Nağd', 'Kart', 'Status'],
        ...rows.map(r => [r.receipt_no, App.fmtDT(r.created_at), SRC[r.source] || r.source, r.table_name || '', r.customer || '', r.user_name || '', r.subtotal / 100, r.discount / 100, r.total / 100, App.METHOD_NAMES[r.payment_method], r.cash_amount / 100, r.card_amount / 100, r.status === 'void' ? 'Ləğv' : 'Tamamlanıb'])] }] })
        .then(p => p && toast('Saxlanıldı: ' + p, 'ok')).catch(e => toast(e.message, 'err'));
      el.append(h('div', { class: 'toolbar' }, App.rangePicker(rng, r => { rng = r; load(); }), s, srcSel, stSel, h('div', { class: 'grow' }), h('button', { class: 'btn', onclick: exportX }, App.ic('download'), 'Excel')), holder);

      async function load() {
        rows = await api('sales:list', { from: rng.from, to: rng.to, search: search || undefined, source: source || undefined, status: status || undefined, limit: 5000 });
        const ok = rows.filter(r => r.status === 'completed');
        const sum = ok.reduce((a, r) => ({ t: a.t + r.total, c: a.c + r.cash_amount, k: a.k + r.card_amount, d: a.d + r.discount }), { t: 0, c: 0, k: 0, d: 0 });
        holder.innerHTML = '';
        holder.append(h('div', { class: 'stats' },
          App.stat('Satış sayı', String(ok.length), 'blue'), App.stat('Cəmi', money(sum.t) + ' AZN', 'green'),
          App.stat('Nağd', money(sum.c), 'teal'), App.stat('Kart', money(sum.k), 'dblue'), App.stat('Endirim', money(sum.d), 'orange'),
          App.stat('Ləğv edilmiş', String(rows.length - ok.length), 'red')),
        App.table([
          { label: 'Qəbz №', render: r => h('b', null, r.receipt_no) },
          { label: 'Tarix', render: r => App.fmtDT(r.created_at) },
          { label: 'Mənbə', render: r => (SRC[r.source] || r.source) + (r.table_name ? ' · ' + r.table_name : '') },
          { label: 'Müştəri', render: r => r.customer || '' },
          { label: 'Kassir', render: r => r.user_name || '' },
          { label: 'Ödəniş', render: r => App.METHOD_NAMES[r.payment_method] },
          { label: 'Endirim', num: true, render: r => r.discount ? money(r.discount) : '' },
          { label: 'Cəmi', num: true, render: r => h('b', null, money(r.total)) },
          { label: '', render: r => r.status === 'void' ? h('span', { class: 'pill red' }, 'Ləğv') : h('button', { class: 'btn sm', title: 'Təkrar çap', onclick: () => App.printSale(r.id, true), html: Icons.icon('printer', 14) }) }
        ], rows, { onRow: r => App.showSale(r.id, load), rowClass: r => r.status === 'void' ? 'void' : '', maxHeight: 'calc(100vh - 290px)' }));
      }
      await load();
      return {};
    }
  });
})();
