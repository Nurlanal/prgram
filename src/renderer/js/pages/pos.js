/* Sürətli satış: Kafe/Menyu və Aksesuar mağazası (barkod skaneri dəstəyi ilə) */
(function () {
  const App = window.App;
  const { h, money, api, toast } = App;

  function posPage(kinds, title) {
    return {
      title, noscroll: true,
      async render(el) {
        let cart = [];
        const itemsEl = h('div', { class: 'cart' });
        const totalEl = h('b');
        const countEl = h('span', { class: 'muted' });
        const picker = App.productPicker({ kinds, onPick: p => add(p) });

        function add(p, q = 1) {
          const ex = cart.find(c => c.product_id === p.id);
          const cur = ex ? ex.qty : 0;
          if (p.track_stock && cur + q > p.stock && !App.settings.allow_negative_stock) {
            toast(`"${p.name}" anbarda kifayət qədər yoxdur (qalıq: ${App.qty(p.stock)})`, 'err');
            return;
          }
          if (ex) ex.qty += q; else cart.push({ product_id: p.id, name: p.name, unit_price: p.sale_price, qty: q, stock: p.stock, track: p.track_stock, kind: p.kind });
          render();
        }
        function render() {
          itemsEl.innerHTML = '';
          if (!cart.length) itemsEl.appendChild(h('div', { class: 'empty' }, h('div', { html: Icons.icon('barcode', 48) }), 'Səbət boşdur', h('br'), h('small', null, 'Məhsula toxunun və ya barkodu skan edin')));
          cart.forEach((c, i) => itemsEl.appendChild(h('div', { class: 'cart-item' },
            h('div', null, h('div', { class: 'n' }, c.name), h('div', { class: 'p' }, money(c.unit_price) + ' AZN' + (c.product_id ? '' : ' · sərbəst'))),
            h('div', null, h('div', { class: 't' }, money(Math.round(c.qty * c.unit_price))),
              h('div', { class: 'q' },
                h('button', { onclick: () => { c.qty -= 1; if (c.qty <= 0) cart.splice(i, 1); render(); } }, '−'),
                h('span', null, App.qty(c.qty)),
                h('button', { onclick: () => { if (c.track && c.qty + 1 > c.stock && !App.settings.allow_negative_stock) return toast('Anbarda kifayət qədər yoxdur', 'err'); c.qty += 1; render(); } }, '+'),
                h('button', { title: 'Sil', onclick: () => { cart.splice(i, 1); render(); }, html: Icons.icon('trash', 15) }))))));
          const total = cart.reduce((a, c) => a + Math.round(c.qty * c.unit_price), 0);
          totalEl.textContent = money(total) + ' AZN';
          countEl.textContent = cart.reduce((a, c) => a + c.qty, 0) + ' məhsul';
          footBtns.querySelectorAll('button[data-need]').forEach(b => { b.disabled = !cart.length || (b.dataset.need === 'products' && cart.some(c => !c.product_id)); });
        }

        async function pay() {
          if (!cart.length) return;
          const total = cart.reduce((a, c) => a + Math.round(c.qty * c.unit_price), 0);
          const sale = await App.payment({
            title: title + ' – ödəniş', subtotal: total,
            lines: cart.map(c => ({ name: c.name, qty: c.qty, total: Math.round(c.qty * c.unit_price) })),
            checkout: { source: 'quick', items: cart.map(c => c.product_id ? { product_id: c.product_id, qty: c.qty } : { name: c.name, unit_price: c.unit_price, qty: c.qty }) }
          });
          if (sale) {
            const menuLines = cart.filter(c => c.kind === 'menu');
            cart = []; render(); picker.refresh();
            if (menuLines.length && App.settings.kitchen_auto_print && kinds.includes('menu')) {
              // Sürətli satışda mətbəx çeki satış qəbzindən ayrı çap olunur
              App.api('print:html', { html: kitchenHtml(sale, menuLines), width: App.settings.kitchen_width, printer: App.settings.kitchen_printer || App.settings.receipt_printer }).catch(e => toast('Mətbəx çeki çap olunmadı: ' + e.message, 'warn'));
            }
          }
        }
        function kitchenHtml(sale, lines) {
          const w = App.settings.kitchen_width || '80';
          const width = w === '58' ? '48mm' : w === '80' ? '72mm' : '180mm';
          return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{size:${w === 'A4' ? 'A4' : w + 'mm auto'};margin:0}body{width:${width};margin:0 auto;font-family:Arial;font-size:14px;padding:2mm 0 6mm}h2{text-align:center;margin:0 0 4px}.hr{border-top:2px solid #000;margin:5px 0}td{font-size:17px;font-weight:bold;padding:2px 0}</style></head><body>
            <h2>MƏTBƏX SİFARİŞİ</h2><div style="text-align:center">Qəbz ${App.esc(sale.receipt_no)} · ${App.fmtDT(sale.created_at)}</div><div class="hr"></div>
            <table>${lines.map(l => `<tr><td>${App.qty(l.qty)} ×</td><td>${App.esc(l.name)}</td></tr>`).join('')}</table><div class="hr"></div></body></html>`;
        }

        async function hold() {
          const v = await App.formModal({ title: 'Sifarişi gözləməyə al', size: 'narrow', submit: 'Gözləməyə al', fields: [{ name: 'customer', label: 'Müştəri / masa adı', span: true }, { name: 'note', label: 'Qeyd', span: true }] });
          if (!v) return;
          const o = await App.run('orders:fromCart', { items: cart.map(c => ({ product_id: c.product_id, qty: c.qty })), customer: v.customer, note: v.note, status: 'held' }, 'Sifariş gözləmədə saxlanıldı');
          if (o) { cart = []; render(); picker.refresh(); App.refreshStatus(); }
        }

        async function toKitchenOrder() {
          const v = await App.formModal({ title: 'Ayrı sifariş aç və mətbəxə göndər', size: 'narrow', submit: 'Göndər', fields: [{ name: 'customer', label: 'Müştəri / yer', span: true }, { name: 'note', label: 'Qeyd (məs: şəkərsiz)', span: true }] });
          if (!v) return;
          const o = await App.run('orders:fromCart', { items: cart.map(c => ({ product_id: c.product_id, qty: c.qty })), customer: v.customer, note: v.note, status: 'open' });
          if (!o) return;
          cart = []; render(); picker.refresh(); App.refreshStatus();
          await App.sendToKitchen(o.id);
        }

        async function toTable() {
          const tl = await api('tables:list');
          const act = tl.tables.filter(t => t.session);
          if (!act.length) { toast('Aktiv masa yoxdur', 'err'); return; }
          const v = await App.formModal({
            title: 'Aktiv masanın hesabına əlavə et', size: 'narrow', submit: 'Əlavə et',
            fields: [{ name: 'table_id', label: 'Masa', type: 'select', span: true, options: act.map(t => ({ value: t.id, label: `${t.name} (${t.console_type})` })) }]
          });
          if (!v) return;
          const o = await App.run('orders:fromCart', { items: cart.map(c => ({ product_id: c.product_id, qty: c.qty })), table_id: Number(v.table_id) }, 'Masanın hesabına əlavə edildi');
          if (o) {
            const menuNew = o.unsent > 0 && o.items.some(i => i.kind === 'menu' && i.qty > i.sent_qty);
            cart = []; render(); picker.refresh();
            if (menuNew && App.settings.kitchen_auto_print) await App.sendToKitchen(o.id);
          }
        }

        async function custom() {
          const v = await App.formModal({ title: 'Sərbəst məhsul / xidmət', size: 'narrow', submit: 'Səbətə əlavə et', fields: [
            { name: 'name', label: 'Ad', required: true, span: true }, { name: 'price', label: 'Qiymət (AZN)', type: 'money', required: true }, { name: 'qty', label: 'Say', type: 'number', value: 1 }] });
          if (!v) return;
          if (!(v.price > 0)) return toast('Qiyməti daxil edin', 'err');
          cart.push({ product_id: null, name: v.name, unit_price: v.price, qty: Number(v.qty) || 1, kind: 'other' });
          render();
        }

        const footBtns = h('div', { class: 'col' },
          h('div', { class: 'btn-group' },
            App.can('orders') ? h('button', { class: 'btn purple grow', dataset: { need: 'products' }, onclick: hold }, App.ic('pause'), 'Gözləməyə al') : null,
            App.can('orders') ? h('button', { class: 'btn warning grow', dataset: { need: 'products' }, onclick: toTable }, App.ic('gamepad'), 'Masaya əlavə et') : null),
          h('div', { class: 'btn-group' },
            App.can('orders') && kinds.includes('menu') ? h('button', { class: 'btn teal grow', dataset: { need: 'products' }, onclick: toKitchenOrder }, App.ic('bell'), 'Sifariş aç + mətbəx') : null,
            h('button', { class: 'btn grow', onclick: custom }, App.ic('plus'), 'Sərbəst'),
            h('button', { class: 'btn danger', dataset: { need: 'any' }, onclick: async () => { if (await App.confirm('Səbət təmizlənsin?')) { cart = []; render(); } } }, App.ic('trash'))),
          App.can('sales') ? h('button', { class: 'btn success xl block', dataset: { need: 'any' }, onclick: pay }, App.ic('coins', 24), 'ÖDƏNİŞ') : null);
        const right = h('div', { class: 'pos-right' },
          h('div', { class: 'cart-head' }, h('h3', null, 'Səbət'), countEl),
          itemsEl,
          h('div', { class: 'cart-foot' }, h('div', { class: 'cart-total' }, h('span', null, 'Cəmi'), totalEl), footBtns));
        el.appendChild(h('div', { class: 'pos' }, picker.el, right));
        render();
        setTimeout(() => picker.focus(), 50);
        const onKey = e => { if (e.key === 'F9' && !App.topModal()) { e.preventDefault(); pay(); } };
        document.addEventListener('keydown', onKey);
        return {
          onBarcode: code => picker.findBarcode(code),
          dispose: () => document.removeEventListener('keydown', onKey)
        };
      }
    };
  }

  App.page('menu', posPage(['menu'], 'Kafe / Menyu'));
  App.page('accessories', posPage(['accessory'], 'Aksesuar mağazası'));
})();
