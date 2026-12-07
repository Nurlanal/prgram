/* Kassa: açılış/bağlanış, mədaxil/məxaric, xərclər, növbə hesabatları */
(function () {
  const App = window.App;
  const { h, money, api, toast } = App;
  const T = { opening: ['Açılış', 'blue'], sale: ['Satış', 'green'], deposit: ['Pul əlavəsi', 'teal'], withdraw: ['Pul çıxarışı', 'orange'], expense: ['Xərc', 'red'], purchase: ['Mal alışı', 'purple'], refund: ['Qaytarma', 'red'] };
  const M = { cash: 'Nağd', card: 'Kart', bank: 'Bank' };

  function summaryView(s) {
    return h('div', { class: 'stats' },
      App.stat('Açılış qalığı', money(s.opening), 'blue'),
      App.stat('Nağd satış', money(s.cash_sales), 'green'),
      App.stat('Kartla satış', money(s.card_sales), 'dgreen', 'kassaya daxil deyil'),
      App.stat('Əlavə / Çıxarış', '+' + money(s.deposits) + ' / -' + money(s.withdrawals), 'teal'),
      App.stat('Xərclər (nağd)', money(s.expenses_cash), 'red', s.expenses_other ? 'kart/bank: ' + money(s.expenses_other) : null),
      App.stat('Kassada olmalı', money(s.expected_cash) + ' AZN', 'violet', `${s.sales_count} satış · cəmi ${money(s.sales_total)}`));
  }

  async function showShift(id) {
    const s = await App.run('cash:shiftSummary', { id });
    if (!s) return;
    const sh = s.shift;
    App.modal({
      title: `Növbə №${sh.id} – ${sh.status === 'open' ? 'açıq' : 'bağlı'}`, size: 'wide',
      body: h('div', null,
        h('div', { class: 'kv mb' },
          h('div', null, 'Açılıb'), h('div', null, App.fmtDT(sh.opened_at) + ' · ' + (sh.opened_by_name || '')),
          sh.closed_at ? [h('div', null, 'Bağlanıb'), h('div', null, App.fmtDT(sh.closed_at) + ' · ' + (sh.closed_by_name || ''))] : null,
          sh.status === 'closed' ? [h('div', null, 'Gözlənilən / sayılan'), h('div', null, money(sh.expected_amount) + ' / ' + money(sh.counted_amount)),
            h('div', null, 'Fərq'), h('div', null, h('b', { class: sh.difference === 0 ? 'ok' : 'bad' }, money(sh.difference)))] : null),
        summaryView(s),
        h('div', { class: 'hbar' }, (s.by_kind || []).map(k => h('div', { class: 'r' }, h('span', null, App.KIND_NAMES[k.kind] || k.kind), h('div', { class: 'bar' }, h('i', { class: 'bg-blue', style: { width: Math.round(k.total / Math.max(1, s.sales_total) * 100) + '%' } })), h('b', { class: 'right' }, money(k.total)))))),
      buttons: [{ text: 'Hesabatı çap et', icon: 'printer', close: false, onClick: () => App.run('print:shift', { id }, 'Çapa göndərildi') }, { text: 'Bağla', cls: 'primary' }]
    });
  }
  App.showShift = showShift;

  App.page('cash', {
    title: 'Kassa',
    async render(el) {
      let tab = 'current';
      const body = h('div');
      el.append(App.tabs([{ value: 'current', label: 'Cari növbə' }, { value: 'expenses', label: 'Xərclər' }, { value: 'shifts', label: 'Növbələr (Z hesabatları)' }], tab, v => { tab = v; load(); }), body);
      const canCash = App.can('cash'); const canExp = App.can('expenses');

      async function load() {
        body.innerHTML = '';
        if (tab === 'current') return current();
        if (tab === 'expenses') return expenses();
        if (tab === 'shifts') return shifts();
      }

      async function current() {
        const st = await api('cash:status');
        App.refreshStatus && App.refreshStatus();
        if (!st.shift) {
          body.append(h('div', { class: 'panel center', style: { padding: '40px' } },
            h('div', { class: 'big-ic bad', html: Icons.icon('lock', 64) }),
            h('h2', { style: { fontWeight: 300 } }, 'Kassa bağlıdır'),
            h('p', { class: 'muted' }, 'Satış etmək üçün kassanı açın və kassadakı başlanğıc nağd məbləği daxil edin.'),
            canCash ? h('button', { class: 'btn success xl', onclick: open }, App.ic('wallet', 24), 'Kassanı aç') : h('p', null, 'Kassanı açmaq üçün səlahiyyətiniz yoxdur')));
          return;
        }
        const s = st.summary;
        body.append(
          h('div', { class: 'toolbar' },
            h('div', { class: 'muted' }, `Növbə №${st.shift.id} · açılıb: ${App.fmtDT(st.shift.opened_at)} · ${s.shift.opened_by_name || ''}`), h('div', { class: 'grow' }),
            canCash ? h('button', { class: 'btn teal', onclick: () => move('deposit') }, App.ic('plus'), 'Kassaya pul əlavə et') : null,
            canCash ? h('button', { class: 'btn warning', onclick: () => move('withdraw') }, App.ic('minus'), 'Kassadan pul çıxar') : null,
            canExp ? h('button', { class: 'btn danger', onclick: expense }, App.ic('receipt'), 'Xərc qeyd et') : null,
            h('button', { class: 'btn', onclick: () => App.run('print:shift', { id: st.shift.id }, 'X-hesabat çapa göndərildi') }, App.ic('printer'), 'X-hesabat'),
            canCash ? h('button', { class: 'btn primary', onclick: () => close(s) }, App.ic('lock'), 'Kassanı bağla') : null),
          summaryView(s));
        const mv = await api('cash:movements', { shift_id: st.shift.id });
        body.append(h('div', { class: 'panel' }, h('h3', null, 'Növbənin kassa hərəkətləri'), App.table([
          { label: 'Vaxt', render: r => App.fmtTime(r.created_at, true) },
          { label: 'Növ', render: r => h('span', { class: 'pill ' + T[r.type][1] }, T[r.type][0]) },
          { label: 'Ödəniş', render: r => M[r.method] || r.method },
          { label: 'Kateqoriya', render: r => r.category || '' },
          { label: 'Qeyd', render: r => r.note || '' },
          { label: 'İşçi', render: r => r.user_name || '' },
          { label: 'Məbləğ', num: true, render: r => h('b', { class: r.amount >= 0 ? 'ok' : 'bad' }, (r.amount > 0 ? '+' : '') + money(r.amount)) }
        ], mv, { maxHeight: 'calc(100vh - 380px)', onRow: r => r.ref_type === 'sale' && App.can(['sales', 'reports']) ? App.showSale(r.ref_id, load) : null })));
      }

      async function open() {
        const v = await App.formModal({ title: 'Kassa açılışı', size: 'narrow', submit: 'Kassanı aç', fields: [{ name: 'opening_amount', label: 'Kassadakı nağd pul (AZN)', type: 'money', value: 0, span: true }, { name: 'note', label: 'Qeyd', span: true }] });
        if (!v) return;
        if (await App.run('cash:open', v, 'Kassa açıldı')) load();
      }
      async function move(type) {
        const v = await App.formModal({ title: type === 'deposit' ? 'Kassaya pul əlavə et' : 'Kassadan pul çıxar', size: 'narrow', submit: 'Təsdiqlə', fields: [{ name: 'amount', label: 'Məbləğ (AZN)', type: 'money', required: true, span: true }, { name: 'note', label: type === 'deposit' ? 'Qeyd' : 'Səbəb', required: type !== 'deposit', span: true }] });
        if (!v) return;
        if (await App.run(type === 'deposit' ? 'cash:deposit' : 'cash:withdraw', v, 'Qeyd edildi')) load();
      }
      async function expense() {
        const cats = await api('cash:expenseCategories');
        const v = await App.formModal({ title: 'Xərc qeydiyyatı', submit: 'Qeyd et', fields: [
          { name: 'category', label: 'Xərc kateqoriyası', type: 'select', options: cats.map(c => ({ value: c, label: c })) },
          { name: 'amount', label: 'Məbləğ (AZN)', type: 'money', required: true },
          { name: 'method', label: 'Ödəniş üsulu', type: 'select', options: [{ value: 'cash', label: 'Kassadan nağd' }, { value: 'card', label: 'Kart' }, { value: 'bank', label: 'Bank köçürməsi' }] },
          { name: 'custom', label: 'Yeni kateqoriya (məcburi deyil)' },
          { name: 'note', label: 'Qeyd', span: true }] });
        if (!v) return;
        if (v.custom) v.category = v.custom;
        if (await App.run('cash:expense', v, 'Xərc qeyd edildi')) load();
      }
      async function close(s) {
        const counted = App.moneyInput(s.expected_cash, { class: 'big' });
        const diff = h('div', { class: 'change' });
        const note = h('input', { type: 'text' });
        const upd = () => { const c = App.toQ(counted.value); if (Number.isNaN(c)) { diff.textContent = '—'; return; } const d = c - s.expected_cash; diff.textContent = d === 0 ? 'Fərq yoxdur' : (d > 0 ? 'Artıq: ' : 'Kəsir: ') + money(Math.abs(d)) + ' AZN'; diff.className = 'change ' + (d === 0 ? 'ok' : 'bad'); };
        counted.oninput = upd; upd();
        App.modal({
          title: 'Kassanın bağlanması (Z-hesabat)',
          body: h('div', { class: 'col' }, h('div', { class: 'kv' }, h('div', null, 'Kassada olmalı'), h('div', null, h('b', null, money(s.expected_cash) + ' AZN')), h('div', null, 'Bu növbədə satış'), h('div', null, money(s.sales_total) + ' AZN (' + s.sales_count + ')')),
            h('label', { class: 'f' }, h('span', null, 'Sayılmış nağd pul (AZN)'), counted), diff, h('label', { class: 'f' }, h('span', null, 'Qeyd'), note)),
          buttons: [{ text: 'İmtina' }, { text: 'Kassanı bağla və hesabatı çap et', cls: 'primary', icon: 'lock', onClick: async () => {
            const c = App.toQ(counted.value);
            if (Number.isNaN(c)) { toast('Məbləği düzgün daxil edin', 'err'); return false; }
            const r = await App.run('cash:close', { counted_amount: c, note: note.value }, 'Kassa bağlandı');
            if (!r) return false;
            App.run('print:shift', { id: r.shift.id });
            load();
            return true;
          } }]
        });
      }

      async function expenses() {
        let rng = App.range('month');
        const holder = h('div');
        const refresh = async () => {
          const rows = await api('cash:movements', { from: rng.from, to: rng.to, type: ['expense', 'purchase'] });
          const total = rows.reduce((a, r) => a - r.amount, 0);
          holder.innerHTML = '';
          holder.append(App.table([
            { label: 'Tarix', render: r => App.fmtDT(r.created_at) }, { label: 'Növ', render: r => h('span', { class: 'pill ' + T[r.type][1] }, T[r.type][0]) },
            { label: 'Kateqoriya', render: r => r.category || '' }, { label: 'Ödəniş', render: r => M[r.method] }, { label: 'Qeyd', render: r => r.note || '' }, { label: 'İşçi', render: r => r.user_name || '' },
            { label: 'Məbləğ', num: true, render: r => money(-r.amount) }
          ], rows, { maxHeight: 'calc(100vh - 260px)', foot: [{ v: 'Cəmi', span: 6 }, { v: money(total) + ' AZN', num: true }] }));
        };
        body.append(h('div', { class: 'toolbar' }, App.rangePicker(rng, r => { rng = r; refresh(); }), h('div', { class: 'grow' }), canExp ? h('button', { class: 'btn danger', onclick: async () => { await expense(); tab = 'expenses'; } }, App.ic('plus'), 'Xərc qeyd et') : null), holder);
        await refresh();
      }

      async function shifts() {
        const rows = await api('cash:shifts', {});
        body.append(App.table([
          { label: '№', key: 'id' }, { label: 'Açılıb', render: r => App.fmtDT(r.opened_at) }, { label: 'Açan', key: 'opened_by_name' },
          { label: 'Bağlanıb', render: r => r.closed_at ? App.fmtDT(r.closed_at) : h('span', { class: 'pill green' }, 'Açıq') }, { label: 'Bağlayan', render: r => r.closed_by_name || '' },
          { label: 'Satış', num: true, render: r => money(r.sales_total) }, { label: 'Açılış', num: true, render: r => money(r.opening_amount) },
          { label: 'Gözlənilən', num: true, render: r => r.expected_amount === null ? '' : money(r.expected_amount) },
          { label: 'Sayılan', num: true, render: r => r.counted_amount === null ? '' : money(r.counted_amount) },
          { label: 'Fərq', num: true, render: r => r.difference === null ? '' : h('b', { class: r.difference === 0 ? 'ok' : 'bad' }, money(r.difference)) }
        ], rows, { onRow: r => showShift(r.id), maxHeight: 'calc(100vh - 200px)' }));
      }

      await load();
      return {};
    }
  });
})();
