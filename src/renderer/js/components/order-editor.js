/* Sifariş redaktoru – masaya və ya ayrıca sifarişə məhsul əlavə etmək */
(function () {
  const App = window.App;
  const { h, money, api, toast } = App;

  /** Mətbəxə göndər (çap + qeyd) */
  App.sendToKitchen = async function (orderId, all) {
    try {
      const r = await api('print:kitchen', { order_id: orderId, all: !!all });
      if (r.printed) toast('Sifariş mətbəxə göndərildi: ' + r.lines.map(l => l.name + ' × ' + App.qty(l.qty)).join(', '), 'ok');
      else toast('Sifariş qeyd edildi, lakin çap alınmadı: ' + r.error, 'warn', 7000);
      return r.order;
    } catch (e) { toast(e.message, 'err'); return null; }
  };

  /**
   * target: { order_id } və ya { table_id, table_name }
   * onChange – sifariş dəyişdikdə çağırılır
   */
  App.openOrder = async function (target, onChange) {
    let order;
    try {
      order = target.order_id ? await api('orders:get', { id: target.order_id }) : await api('orders:create', { table_id: target.table_id });
    } catch (e) { toast(e.message, 'err'); return; }
    let busy = false;
    const itemsEl = h('div', { class: 'cart' });
    const totalEl = h('b');
    const info = h('div', { class: 'muted', style: { fontSize: '12.5px' } });
    const picker = App.productPicker({ kinds: ['menu', 'accessory'], onPick: p => add(p) });

    async function apply(fn) {
      if (busy) return;
      busy = true;
      try { order = await fn(); render(); onChange && onChange(order); } catch (e) { toast(e.message, 'err'); } finally { busy = false; }
    }
    function add(p) { apply(() => api('orders:addItem', { order_id: order.id, product_id: p.id, qty: 1 })).then(() => picker.refresh()); }
    function setQty(it, q) { apply(() => api('orders:setQty', { item_id: it.id, qty: q })).then(() => picker.refresh()); }

    function render() {
      itemsEl.innerHTML = '';
      if (!order.items.length) itemsEl.appendChild(h('div', { class: 'empty' }, 'Sifariş boşdur. Soldan məhsul seçin və ya barkodu skan edin.'));
      order.items.forEach(it => itemsEl.appendChild(h('div', { class: 'cart-item' },
        h('div', null, h('div', { class: 'n' }, it.name), h('div', { class: 'p' }, money(it.unit_price) + ' AZN'), it.sent_qty > 0 ? h('div', { class: 'sent' }, 'Mətbəxə göndərilib: ' + App.qty(it.sent_qty)) : null),
        h('div', null, h('div', { class: 't' }, money(Math.round(it.qty * it.unit_price))),
          h('div', { class: 'q' },
            h('button', { title: 'Azalt', onclick: () => setQty(it, Math.max(0, it.qty - 1)) }, '−'),
            h('span', null, App.qty(it.qty)),
            h('button', { title: 'Artır', onclick: () => setQty(it, it.qty + 1) }, '+'),
            h('button', { title: 'Sil', onclick: () => setQty(it, 0), html: Icons.icon('trash', 15) }))))));
      totalEl.textContent = money(order.total) + ' AZN';
      info.textContent = `${order.order_no} · ${order.table_name ? 'Masa ' + order.table_name : 'Ayrı sifariş'} · ${order.status === 'held' ? 'Gözləmədə' : 'Açıq'}`;
      m.setButtons(buttons());
    }

    function buttons() {
      const standalone = !order.session_id;
      return [
        App.can('orders') && order.items.length ? { text: 'Sifarişi ləğv et', cls: 'danger', icon: 'x', close: false, onClick: async () => {
          if (!(await App.confirm('Sifariş ləğv edilsin? Məhsullar anbara qaytarılacaq.', { danger: true }))) return;
          const r = await App.run('orders:cancel', { order_id: order.id, reason: 'Ləğv edildi' }, 'Sifariş ləğv edildi');
          if (r) { onChange && onChange(r); m.close(); }
        } } : null,
        order.unsent > 0 ? { text: 'Mətbəxə göndər', cls: 'warning', icon: 'bell', close: false, onClick: async () => {
          const o = await App.sendToKitchen(order.id);
          if (o) { order = o; render(); }
        } } : null,
        standalone && order.items.length ? { text: 'Gözləməyə al', cls: 'purple', icon: 'pause', onClick: async () => {
          const r = await App.run('orders:setStatus', { order_id: order.id, status: 'held' }, 'Sifariş gözləmədə saxlanıldı');
          onChange && onChange(r);
        } } : null,
        standalone && order.items.length && App.can('sales') ? { text: 'Ödəniş', cls: 'success lg', icon: 'coins', close: false, onClick: async () => {
          if (App.settings.kitchen_auto_print && order.unsent > 0 && order.items.some(i => i.kind === 'menu' && i.qty > i.sent_qty)) await App.sendToKitchen(order.id);
          const sale = await App.payment({ title: 'Sifariş ' + order.order_no, subtotal: order.total, lines: order.items.map(i => ({ name: i.name, qty: i.qty, total: Math.round(i.qty * i.unit_price) })), checkout: { source: 'order', order_id: order.id }, customer: order.customer });
          if (sale) { onChange && onChange(null); m.close(); }
        } } : null,
        { text: 'Hazırdır', cls: 'primary', icon: 'check', onClick: async () => {
          if (order.unsent > 0 && App.settings.kitchen_auto_print && order.items.some(i => i.kind === 'menu' && i.qty > i.sent_qty)) await App.sendToKitchen(order.id);
        } }
      ];
    }

    const right = h('div', { class: 'pos-right' },
      h('div', { class: 'cart-head' }, h('h3', null, target.table_name ? 'Masa ' + target.table_name : 'Sifariş'), info),
      itemsEl,
      h('div', { class: 'cart-foot' }, h('div', { class: 'cart-total' }, h('span', null, 'Sifariş cəmi'), totalEl)));
    const body = h('div', { class: 'pos' }, picker.el, right);
    body.style.height = '100%';
    const m = App.modal({
      title: target.table_name ? `Sifariş – ${target.table_name}` : 'Sifariş', size: 'xwide', body,
      onClose: () => onChange && onChange(order)
    });
    m.onBarcode = code => picker.findBarcode(code);
    render();
    setTimeout(() => picker.focus(), 60);
  };
})();
