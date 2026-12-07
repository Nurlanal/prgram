/* Hesabatlar: günlük/həftəlik/aylıq, gəlir növləri, xalis mənfəət, top məhsullar, masa statistikası, Excel/PDF */
(function () {
  const App = window.App;
  const { h, money, api, toast, esc } = App;
  const KIND = [['ps', 'PlayStation', 'blue'], ['menu', 'Menyu', 'orange'], ['accessory', 'Aksesuar', 'violet'], ['print', 'Çap xidməti', 'magenta'], ['other', 'Digər', 'gray']];

  function rangeLabel(r) {
    const to = App.addDays(r.to, -1);
    return r.from === App.startOfDay(to) ? App.fmtDate(r.from) : App.fmtDate(r.from) + ' – ' + App.fmtDate(to);
  }

  function reportHtml(d, r) {
    const f = d.summary;
    const s = App.settings;
    const tbl = (head, rows) => `<table><tr>${head.map(x => `<th>${esc(x)}</th>`).join('')}</tr>${rows.map(row => `<tr>${row.map((c, i) => `<td${i > 0 && /^-?[\d .]+$/.test(String(c)) ? ' class="n"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body { font-family: Arial, sans-serif; font-size: 11.5px; color: #111; margin: 0; }
      h1 { font-size: 20px; margin: 0; } h2 { font-size: 14px; margin: 16px 0 6px; border-bottom: 2px solid #2d89ef; padding-bottom: 3px; }
      table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #bbb; padding: 4px 6px; text-align: left; } th { background: #eef2f8; }
      td.n { text-align: right; } .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
      .box { border: 1px solid #bbb; padding: 6px 8px; } .box b { display: block; font-size: 15px; margin-top: 2px; }
      .muted { color: #666; }
    </style></head><body>
      <h1>${esc(s.business_name)} – Hesabat</h1><div class="muted">Dövr: ${esc(rangeLabel(r))} · Hazırlanıb: ${esc(App.fmtDT(Date.now()))} · ${esc(App.user.full_name)}</div>
      <h2>Əsas göstəricilər (AZN)</h2>
      <div class="grid">
        <div class="box">Ümumi satış<b>${money(f.total_sales)}</b></div><div class="box">Satış sayı<b>${f.sales_count}</b></div>
        <div class="box">Nağd / Kart<b>${money(f.cash)} / ${money(f.card)}</b></div><div class="box">Endirimlər<b>${money(f.discount)}</b></div>
        <div class="box">Maya dəyəri<b>${money(f.cost_of_goods)}</b></div><div class="box">Xərclər<b>${money(f.expenses)}</b></div>
        <div class="box">Məhsul alışları<b>${money(f.purchases)}</b></div><div class="box">XALİS MƏNFƏƏT<b>${money(f.net_profit)}</b></div>
      </div>
      <h2>Gəlir mənbələri</h2>${tbl(['Mənbə', 'Gəlir (AZN)'], KIND.map(k => [k[1], money(f.by_kind[k[0]])]))}
      <h2>Günlər üzrə</h2>${tbl(['Tarix', 'Satış', 'Cəmi', 'PlayStation', 'Menyu', 'Aksesuar', 'Çap', 'Xərclər', 'Xalis'], d.days.map(x => [x.day, x.sales_count, money(x.total), money(x.ps), money(x.menu), money(x.accessory), money(x.print), money(x.expenses), money(x.net)]))}
      <h2>Ən çox satılan məhsullar</h2>${tbl(['Məhsul', 'Növ', 'Say', 'Gəlir', 'Qazanc'], d.top_products.map(x => [x.name, App.KIND_NAMES[x.kind], App.qty(x.qty), money(x.revenue), money(x.profit)]))}
      <h2>Masa istifadə statistikası</h2>${tbl(['Masa', 'Konsol', 'Sessiya', 'Müddət', 'Gəlir'], d.table_stats.map(x => [x.name, x.console_type, x.sessions, App.fmtMin(x.total_ms), money(x.revenue)]))}
      <h2>Xərclər</h2>${tbl(['Kateqoriya', 'Ödəniş', 'Say', 'Məbləğ'], d.expenses.map(x => [x.category || '-', x.method === 'cash' ? 'Nağd' : x.method === 'card' ? 'Kart' : 'Bank', x.cnt, money(x.total)]))}
      <h2>Məhsul alışları</h2>${tbl(['Tarix', 'Məhsul', 'Say', 'Vahid qiyməti', 'Məbləğ', 'Təchizatçı'], d.purchases.map(x => [App.fmtDT(x.created_at), x.product_name, App.qty(x.qty), money(x.unit_cost), money(x.total_cost), x.supplier_name || '']))}
      <h2>İşçilər üzrə satış</h2>${tbl(['İşçi', 'Satış sayı', 'Cəmi'], d.by_user.map(x => [x.user_name, x.cnt, money(x.total)]))}
    </body></html>`;
  }

  function excelSheets(d, r) {
    const f = d.summary; const q = v => Math.round(v) / 100;
    return [
      { name: 'Xülasə', rows: [['Göstərici', 'Dəyər (AZN)'], ['Dövr', rangeLabel(r)], ['Satış sayı', f.sales_count], ['Ümumi satış', q(f.total_sales)], ['Nağd', q(f.cash)], ['Kart', q(f.card)], ['Endirimlər', q(f.discount)],
        ...KIND.map(k => [k[1] + ' gəliri', q(f.by_kind[k[0]])]), ['Satılan malların maya dəyəri', q(f.cost_of_goods)], ['Xərclər', q(f.expenses)], ['Məhsul alışları', q(f.purchases)], ['Ümumi mənfəət', q(f.gross_profit)], ['Xalis mənfəət', q(f.net_profit)], ['Ləğv edilmiş satışlar', f.void_count + ' (' + q(f.void_total) + ')']] },
      { name: 'Günlər', rows: [['Tarix', 'Satış sayı', 'Cəmi', 'PlayStation', 'Menyu', 'Aksesuar', 'Çap', 'Digər', 'Xərclər', 'Xalis'], ...d.days.map(x => [x.day, x.sales_count, q(x.total), q(x.ps), q(x.menu), q(x.accessory), q(x.print), q(x.other), q(x.expenses), q(x.net)])] },
      { name: 'Top məhsullar', rows: [['Məhsul', 'Növ', 'Say', 'Gəlir', 'Qazanc'], ...d.top_products.map(x => [x.name, App.KIND_NAMES[x.kind], x.qty, q(x.revenue), q(x.profit)])] },
      { name: 'Masalar', rows: [['Masa', 'Konsol', 'Sessiya sayı', 'Müddət (saat)', 'Gəlir'], ...d.table_stats.map(x => [x.name, x.console_type, x.sessions, Math.round(x.total_ms / 36000) / 100, q(x.revenue)])] },
      { name: 'Xərclər', rows: [['Tarix', 'Kateqoriya', 'Ödəniş', 'Qeyd', 'İşçi', 'Məbləğ'], ...d.expense_list.map(x => [App.fmtDT(x.created_at), x.category || '', x.method, x.note || '', x.user_name || '', q(-x.amount)])] },
      { name: 'Alışlar', rows: [['Tarix', 'Məhsul', 'Say', 'Vahid qiyməti', 'Məbləğ', 'Təchizatçı', 'Qeyd'], ...d.purchases.map(x => [App.fmtDT(x.created_at), x.product_name, x.qty, q(x.unit_cost), q(x.total_cost), x.supplier_name || '', x.note || ''])] },
      { name: 'İşçilər', rows: [['İşçi', 'Satış sayı', 'Cəmi'], ...d.by_user.map(x => [x.user_name, x.cnt, q(x.total)])] }
    ];
  }

  App.page('reports', {
    title: 'Hesabatlar',
    async render(el) {
      let rng = App.range('today');
      let data = null;
      const holder = h('div');
      const fname = () => 'hesabat-' + App.isoDate(rng.from) + (rng.to - rng.from > 86400000 * 1.5 ? '_' + App.isoDate(App.addDays(rng.to, -1)) : '');
      el.append(h('div', { class: 'toolbar' },
        App.rangePicker(rng, r => { rng = r; load(); }), h('div', { class: 'grow' }),
        h('button', { class: 'btn', onclick: () => data && api('export:excel', { filename: fname(), sheets: excelSheets(data, rng) }).then(p => p && toast('Excel saxlanıldı: ' + p, 'ok')).catch(e => toast(e.message, 'err')) }, App.ic('download'), 'Excel'),
        h('button', { class: 'btn', onclick: () => data && api('export:pdf', { filename: fname(), html: reportHtml(data, rng) }).then(p => p && toast('PDF saxlanıldı: ' + p, 'ok')).catch(e => toast(e.message, 'err')) }, App.ic('file'), 'PDF'),
        h('button', { class: 'btn primary', onclick: () => data && App.run('print:html', { html: reportHtml(data, rng), width: 'A4' }, 'Çapa göndərildi') }, App.ic('printer'), 'Çap et')), holder);

      async function load() {
        holder.innerHTML = '<div class="loading">Yüklənir...</div>';
        try { data = await api('reports:get', { from: rng.from, to: rng.to }); } catch (e) { holder.innerHTML = ''; toast(e.message, 'err'); return; }
        const d = data; const f = d.summary;
        holder.innerHTML = '';
        holder.append(h('div', { class: 'stats' },
          App.stat('Ümumi satış', money(f.total_sales) + ' AZN', 'blue', `${f.sales_count} satış · ${rangeLabel(rng)}`),
          App.stat('Nağd / Kart', money(f.cash) + ' / ' + money(f.card), 'teal'),
          App.stat('Satılan malların maya dəyəri', money(f.cost_of_goods), 'gray'),
          App.stat('Xərclər', money(f.expenses), 'red', 'Məhsul alışları: ' + money(f.purchases)),
          App.stat('Ümumi mənfəət', money(f.gross_profit), 'dgreen', 'Endirimlər: ' + money(f.discount)),
          App.stat('XALİS MƏNFƏƏT', money(f.net_profit) + ' AZN', f.net_profit >= 0 ? 'green' : 'red', f.void_count ? `${f.void_count} ləğv (${money(f.void_total)})` : null)));
        const maxK = Math.max(1, ...KIND.map(k => f.by_kind[k[0]]));
        const maxD = Math.max(1, ...d.days.map(x => x.total));
        holder.append(h('div', { class: 'grid2' },
          h('div', { class: 'panel' }, h('h3', null, 'Gəlir mənbələri'),
            h('div', { class: 'hbar' }, KIND.map(k => h('div', { class: 'r' }, h('span', null, k[1]), h('div', { class: 'bar' }, h('i', { class: 'bg-' + k[2], style: { width: Math.round(f.by_kind[k[0]] / maxK * 100) + '%' } })), h('b', { class: 'right' }, money(f.by_kind[k[0]]) + ' AZN'))))),
          h('div', { class: 'panel' }, h('h3', null, 'Günlər üzrə satış'),
            d.days.length > 1 ? h('div', { class: 'vbars' }, d.days.map(x => h('div', { class: 'c', title: `${x.day}: ${money(x.total)} AZN` }, h('i', { style: { height: Math.round(x.total / maxD * 100) + '%' } }), h('span', null, x.day.slice(8)))))
              : h('div', { class: 'kv' }, h('div', null, 'Gün'), h('div', null, d.days[0] ? d.days[0].day : '-'), h('div', null, 'Satış'), h('div', null, money(f.total_sales) + ' AZN'), h('div', null, 'Xalis'), h('div', null, money(f.net_profit) + ' AZN')))));
        holder.append(h('div', { class: 'grid2 mt' },
          h('div', { class: 'panel' }, h('h3', null, 'Ən çox satılan məhsullar'), App.table([
            { label: 'Məhsul', key: 'name' }, { label: 'Növ', render: r => App.KIND_NAMES[r.kind] },
            { label: 'Say', num: true, render: r => App.qty(r.qty) }, { label: 'Gəlir', num: true, render: r => money(r.revenue) }, { label: 'Qazanc', num: true, render: r => money(r.profit) }
          ], d.top_products, { maxHeight: '360px' })),
          h('div', { class: 'panel' }, h('h3', null, 'Masa istifadə statistikası'), App.table([
            { label: 'Masa', key: 'name' }, { label: 'Konsol', key: 'console_type' }, { label: 'Sessiya', num: true, key: 'sessions' },
            { label: 'Müddət', num: true, render: r => App.fmtMin(r.total_ms) }, { label: 'Gəlir', num: true, render: r => money(r.revenue) }
          ], d.table_stats, { maxHeight: '260px' }),
          d.console_stats.length ? h('div', { class: 'row wrap mt' }, d.console_stats.map(c => h('span', { class: 'pill blue' }, `${c.console_type}: ${c.sessions} sessiya · ${App.fmtMin(c.total_ms)} · ${money(c.revenue)} AZN`))) : null,
          d.busy_hours.length ? h('div', { class: 'mt' }, h('div', { class: 'muted' }, 'Ən sıx saatlar (sessiya başlanğıcı)'),
            h('div', { class: 'vbars', style: { height: '90px' } }, Array.from({ length: 24 }, (_, i) => { const x = d.busy_hours.find(b => b.h === i); const mx = Math.max(...d.busy_hours.map(b => b.sessions)); return h('div', { class: 'c', title: `${i}:00 – ${x ? x.sessions : 0} sessiya` }, h('i', { style: { height: (x ? Math.round(x.sessions / mx * 100) : 0) + '%' } }), h('span', null, i % 3 === 0 ? String(i) : '')); }))) : null)));
        holder.append(h('div', { class: 'grid2 mt' },
          h('div', { class: 'panel' }, h('h3', null, 'Xərclər'), App.table([
            { label: 'Kateqoriya', render: r => r.category || '-' }, { label: 'Ödəniş', render: r => ({ cash: 'Nağd', card: 'Kart', bank: 'Bank' }[r.method]) },
            { label: 'Say', num: true, key: 'cnt' }, { label: 'Məbləğ', num: true, render: r => money(r.total) }
          ], d.expenses, { foot: [{ v: 'Cəmi', span: 3 }, { v: money(f.expenses), num: true }] })),
          h('div', { class: 'panel' }, h('h3', null, 'İşçilər üzrə satış'), App.table([
            { label: 'İşçi', key: 'user_name' }, { label: 'Satış sayı', num: true, key: 'cnt' }, { label: 'Cəmi', num: true, render: r => money(r.total) }
          ], d.by_user))));
        holder.append(h('div', { class: 'panel mt' }, h('h3', null, 'Günlər üzrə ətraflı'), App.table([
          { label: 'Tarix', key: 'day' }, { label: 'Satış', num: true, key: 'sales_count' }, { label: 'Cəmi', num: true, render: r => money(r.total) },
          { label: 'PlayStation', num: true, render: r => money(r.ps) }, { label: 'Menyu', num: true, render: r => money(r.menu) }, { label: 'Aksesuar', num: true, render: r => money(r.accessory) },
          { label: 'Çap', num: true, render: r => money(r.print) }, { label: 'Xərclər', num: true, render: r => money(r.expenses) }, { label: 'Xalis', num: true, render: r => h('b', { class: r.net >= 0 ? 'ok' : 'bad' }, money(r.net)) }
        ], d.days, { maxHeight: '400px' })));
      }
      await load();
      return {};
    }
  });
})();
