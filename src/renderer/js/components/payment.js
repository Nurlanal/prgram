/* Ödəniş pəncərəsi: nağd, kart, qarışıq ödəniş, endirim, qalıq hesabı */
(function () {
  const App = window.App;
  const { h, money, toQ, api, toast } = App;

  /**
   * opts: { title, lines:[{name,qty,unit_price,total}], subtotal, checkout: {source,...}, customer }
   * Uğurlu olduqda satış obyektini qaytarır, imtina olduqda null.
   */
  App.payment = function (opts) {
    return new Promise(resolve => {
      const subtotal = opts.subtotal;
      let method = 'cash';
      let done = null;
      const canDiscount = App.can('sales.discount');
      const discEl = App.moneyInput(0, { disabled: !canDiscount });
      const discPct = h('select', { disabled: !canDiscount, style: { width: '90px' } }, ['', 5, 10, 15, 20, 25, 50].map(p => h('option', { value: p }, p ? p + '%' : '%')));
      const receivedEl = App.moneyInput(undefined, { class: 'big' });
      const cardEl = App.moneyInput(undefined, { class: 'big' });
      const customerEl = h('input', { type: 'text', value: opts.customer || '', placeholder: 'Müştərinin adı (məcburi deyil)' });
      const totalEl = h('div', { class: 'pay-total' });
      const changeEl = h('div', { class: 'change' });
      const quick = h('div', { class: 'quick-cash' });
      const methods = h('div', { class: 'pay-methods' });
      const cashBox = h('div', { class: 'col' });
      const cardBox = h('label', { class: 'f' }, h('span', null, 'Kartla ödənilən məbləğ'), cardEl);

      const discount = () => { const d = toQ(discEl.value); return Number.isNaN(d) ? 0 : Math.max(0, Math.min(d, subtotal)); };
      const total = () => subtotal - discount();
      const cashPart = () => {
        if (method === 'card') return 0;
        if (method === 'cash') return total();
        const c = toQ(cardEl.value);
        return total() - (Number.isNaN(c) ? 0 : Math.min(c, total()));
      };

      function renderQuick() {
        quick.innerHTML = '';
        const need = cashPart();
        const set = new Set([need]);
        for (const n of [100, 200, 500, 1000, 2000, 5000, 10000, 20000]) {
          const v = Math.ceil(need / n) * n;
          if (v >= need && v > 0) set.add(v);
        }
        Array.from(set).sort((a, b) => a - b).slice(0, 6).forEach((v, i) => quick.appendChild(h('button', {
          type: 'button', onclick: () => { receivedEl.value = App.qInput(v); update(); }
        }, i === 0 ? 'Dəqiq ' + money(v) : money(v))));
      }
      function update() {
        totalEl.textContent = money(total()) + ' AZN';
        methods.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === method));
        cashBox.classList.toggle('hidden', method === 'card');
        cardBox.classList.toggle('hidden', method !== 'mixed');
        const need = cashPart();
        const rec = receivedEl.value === '' ? need : toQ(receivedEl.value);
        if (method === 'card') { changeEl.textContent = 'Kart ilə ödəniş: ' + money(total()) + ' AZN'; changeEl.className = 'change'; }
        else if (Number.isNaN(rec)) { changeEl.textContent = 'Məbləğ düzgün deyil'; changeEl.className = 'change bad'; }
        else if (rec < need) { changeEl.textContent = 'Çatışmır: ' + money(need - rec) + ' AZN'; changeEl.className = 'change bad'; }
        else { changeEl.innerHTML = ''; changeEl.append('Qalıq (qaytarılacaq): ', h('b', null, money(rec - need) + ' AZN')); changeEl.className = 'change ok'; }
        renderQuick();
      }
      [['cash', 'Nağd', 'coins'], ['card', 'Kart', 'card'], ['mixed', 'Qarışıq', 'wallet']].forEach(([k, l, i]) =>
        methods.appendChild(h('button', { type: 'button', dataset: { m: k }, onclick: () => { method = k; if (k === 'mixed' && !cardEl.value) cardEl.value = App.qInput(Math.floor(total() / 2)); update(); if (k !== 'card') setTimeout(() => (k === 'mixed' ? cardEl : receivedEl).focus(), 10); } }, h('span', { html: Icons.icon(i, 22) }), ' ', l)));
      discEl.oninput = () => { discPct.value = ''; update(); };
      discPct.onchange = () => { if (discPct.value) { discEl.value = App.qInput(Math.round(subtotal * Number(discPct.value) / 100)); update(); } };
      receivedEl.oninput = update;
      cardEl.oninput = update;
      cashBox.append(h('label', { class: 'f' }, h('span', null, 'Müştəridən alınan nağd (boş = dəqiq məbləğ)'), receivedEl), quick);

      const lines = opts.lines && opts.lines.length ? h('div', { class: 'lines' }, opts.lines.map(l => h('div', null, h('span', null, l.name + (l.qty !== 1 ? ' × ' + App.qty(l.qty) : '')), h('b', null, money(l.total))))) : null;
      const body = h('div', { class: 'grid2', style: { gridTemplateColumns: '1fr 1fr', gap: '18px' } },
        h('div', { class: 'col' },
          lines,
          h('div', { class: 'row' }, h('div', { class: 'grow muted' }, 'Ara cəm'), h('b', null, money(subtotal) + ' AZN')),
          h('label', { class: 'f' }, h('span', null, 'Endirim (AZN)' + (canDiscount ? '' : ' – səlahiyyət yoxdur')), h('div', { class: 'row' }, discEl, discPct)),
          h('label', { class: 'f' }, h('span', null, 'Müştəri'), customerEl)),
        h('div', { class: 'col' }, totalEl, methods, cardBox, cashBox, changeEl));

      const m = App.modal({
        title: opts.title || 'Ödəniş', size: 'wide', body, initialFocus: '.big',
        buttons: [
          { text: 'İmtina' },
          { text: 'Ödənişi təsdiqlə (Enter)', cls: 'success lg', icon: 'check', onClick: async () => {
            const d = discount();
            const payment = { method };
            if (method !== 'card') {
              const rec = receivedEl.value === '' ? '' : toQ(receivedEl.value);
              if (Number.isNaN(rec)) { toast('Alınan məbləğ düzgün deyil', 'err'); return false; }
              if (rec !== '' && rec < cashPart()) { toast('Alınan məbləğ kifayət deyil', 'err'); return false; }
              payment.received = rec === '' ? undefined : rec;
            }
            if (method === 'mixed') {
              const c = toQ(cardEl.value);
              if (Number.isNaN(c) || c <= 0 || c > total()) { toast('Kart məbləği düzgün deyil', 'err'); return false; }
              payment.card = c;
            }
            try {
              done = await api('sales:checkout', Object.assign({}, opts.checkout, { discount: d, payment, customer: customerEl.value }));
              return true;
            } catch (e) {
              toast(e.message, 'err');
              if (e.code === 'NO_SHIFT' && App.can('cash')) App.offerOpenShift();
              return false;
            }
          } }
        ],
        onClose: async () => {
          if (done) { await App.afterSale(done); resolve(done); } else resolve(null);
        }
      });
      body.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); m.foot.querySelector('.btn.success').click(); }
      });
      update();
    });
  };
})();
