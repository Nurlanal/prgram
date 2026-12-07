/* Qəbz önizləmə və çap köməkçiləri */
(function () {
  const App = window.App;
  const { h, money, api, toast } = App;
  const KIND = { ps: 'PlayStation', menu: 'Menyu', accessory: 'Aksesuar', print: 'Çap', other: 'Digər' };
  const METHOD = { cash: 'Nağd', card: 'Kart', mixed: 'Qarışıq' };
  App.KIND_NAMES = KIND;
  App.METHOD_NAMES = METHOD;

  App.printSale = async function (id, copy) {
    try { await api('print:sale', { id, copy: !!copy }); toast('Qəbz çapa göndərildi', 'ok'); return true; } catch (e) { toast(e.message, 'err'); return false; }
  };

  /** Satışdan sonra: avtomatik çap + qalıq məbləğ pəncərəsi */
  App.afterSale = async function (sale) {
    let printed = false;
    if (App.settings.receipt_auto_print) printed = await App.printSale(sale.id);
    App.refreshStatus && App.refreshStatus();
    return new Promise(resolve => {
      const body = h('div', { class: 'col', style: { alignItems: 'center' } },
        h('div', { class: 'big-ic ok', html: Icons.icon('check', 64) }),
        h('div', { style: { fontSize: '18px' } }, 'Ödəniş qəbul edildi'),
        h('div', { class: 'muted' }, 'Qəbz № ' + sale.receipt_no),
        h('div', { class: 'pay-total' }, money(sale.total) + ' AZN'),
        sale.change_amount ? h('div', { class: 'change', style: { width: '100%' } }, 'Qaytarılacaq qalıq: ', h('b', null, money(sale.change_amount) + ' AZN')) : null,
        h('div', { class: 'muted' }, METHOD[sale.payment_method] + (printed ? ' · qəbz çap edildi' : '')));
      App.modal({
        title: 'Satış tamamlandı', size: 'narrow', body,
        buttons: [
          { text: printed ? 'Təkrar çap' : 'Qəbzi çap et', icon: 'printer', close: false, onClick: () => App.printSale(sale.id, printed) },
          { text: 'Bağla (Enter)', cls: 'primary', id: 'sale-ok' }
        ],
        initialFocus: '#sale-ok',
        onClose: () => resolve(sale)
      });
    });
  };

  /** Satışın detallarını göstərir */
  App.showSale = async function (id, onChange) {
    const s = await App.run('sales:get', { id });
    if (!s) return;
    const body = h('div', null,
      h('div', { class: 'kv mb' },
        h('div', null, 'Qəbz №'), h('div', null, h('b', null, s.receipt_no)),
        h('div', null, 'Tarix'), h('div', null, App.fmtDT(s.created_at)),
        h('div', null, 'Kassir'), h('div', null, s.user_name || '-'),
        s.table_name ? [h('div', null, 'Masa'), h('div', null, s.table_name)] : null,
        s.customer ? [h('div', null, 'Müştəri'), h('div', null, s.customer)] : null,
        h('div', null, 'Ödəniş'), h('div', null, METHOD[s.payment_method] + (s.payment_method === 'mixed' ? ` (nağd ${money(s.cash_amount)} + kart ${money(s.card_amount)})` : '')),
        h('div', null, 'Status'), h('div', null, s.status === 'void' ? h('span', { class: 'pill red' }, 'Ləğv edilib') : h('span', { class: 'pill green' }, 'Tamamlanıb'))),
      App.table([
        { label: 'Növ', render: r => KIND[r.kind] || r.kind },
        { label: 'Ad', key: 'name' },
        { label: 'Say', num: true, render: r => App.qty(r.qty) },
        { label: 'Qiymət', num: true, render: r => money(r.unit_price) },
        { label: 'Məbləğ', num: true, render: r => money(r.total) }
      ], s.items, {
        foot: [{ v: 'Cəmi', span: 3 }, s.discount ? { v: 'Endirim: -' + money(s.discount), num: true } : '', { v: money(s.total) + ' AZN', num: true }]
      }),
      s.status === 'void' ? h('div', { class: 'mt bad' }, 'Ləğv səbəbi: ' + (s.void_reason || '-') + ' · ' + App.fmtDT(s.voided_at)) : null);
    const m = App.modal({
      title: 'Qəbz ' + s.receipt_no, size: 'wide', body,
      buttons: [
        App.can('sales.void') && s.status === 'completed' ? {
          text: 'Satışı ləğv et', cls: 'danger', icon: 'x', close: false, onClick: async () => {
            const v = await App.formModal({ title: 'Satışın ləğvi', size: 'narrow', submit: 'Ləğv et', fields: [{ name: 'reason', label: 'Ləğv səbəbi', required: true, span: true }] });
            if (!v) return;
            if (!(await App.confirm(`${s.receipt_no} nömrəli ${money(s.total)} AZN satış ləğv edilsin?`, { danger: true, detail: 'Məhsullar anbara qaytarılacaq, məbləğ kassadan çıxılacaq.' }))) return;
            const r = await App.run('sales:void', { sale_id: s.id, reason: v.reason }, 'Satış ləğv edildi');
            if (r) { m.close(); onChange && onChange(); }
          }
        } : null,
        { text: 'Qəbzi təkrar çap et', icon: 'printer', close: false, onClick: () => App.printSale(s.id, true) },
        { text: 'Bağla', cls: 'primary' }
      ]
    });
  };
})();
