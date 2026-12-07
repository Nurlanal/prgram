/* Anbar: məhsullar, mədaxil/məxaric, inventarizasiya, hərəkətlər, təchizatçılar, kateqoriyalar, qazanc */
(function () {
  const App = window.App;
  const { h, money, api, toast } = App;
  const KINDS = { menu: 'Menyu', accessory: 'Aksesuar', other: 'Digər' };
  const MT = { in: ['Mədaxil', 'green'], out: ['Məxaric', 'red'], sale: ['Satış', 'blue'], return: ['Qaytarma', 'teal'], adjust: ['Düzəliş', 'orange'] };

  async function productForm(p, onSaved) {
    p = p || { kind: 'menu', track_stock: 1, unit: 'ədəd', cost_price: 0, sale_price: 0, min_stock: 0 };
    const [cats, sups] = await Promise.all([api('categories:list', {}), api('suppliers:list').catch(() => [])]);
    let image = p.image || null;
    const name = h('input', { type: 'text', value: p.name || '' });
    const kind = h('select', null, Object.entries(KINDS).map(([k, v]) => h('option', { value: k, selected: k === p.kind }, v)));
    const cat = h('select');
    const fillCats = () => { cat.innerHTML = ''; cat.appendChild(h('option', { value: '' }, '— Kateqoriyasız —')); cats.filter(c => c.kind === kind.value || kind.value === 'other').forEach(c => cat.appendChild(h('option', { value: c.id, selected: c.id === p.category_id }, c.name))); };
    kind.onchange = fillCats; fillCats();
    const barcode = h('input', { type: 'text', value: p.barcode || '', placeholder: 'Skan edin və ya yazın' });
    const cost = App.moneyInput(p.cost_price);
    const sale = App.moneyInput(p.sale_price);
    const profit = h('div', { class: 'muted' });
    const minStock = h('input', { type: 'number', min: 0, step: 'any', value: p.min_stock || 0 });
    const unit = h('select', null, ['ədəd', 'kq', 'litr', 'qutu', 'paket', 'porsiya', 'stəkan'].map(u => h('option', { selected: u === p.unit }, u)));
    const track = h('input', { type: 'checkbox', checked: p.track_stock !== 0 });
    const sup = h('select', null, h('option', { value: '' }, '—'), sups.map(s => h('option', { value: s.id, selected: s.id === p.supplier_id }, s.name)));
    const initial = h('input', { type: 'number', min: 0, step: 'any', value: 0 });
    const imgBox = h('div', { class: 'thumb', style: { width: '110px', height: '110px' } });
    const setImg = () => { imgBox.style.backgroundImage = image ? `url("${App.imgUrl(image)}")` : ''; imgBox.innerHTML = image ? '' : Icons.icon('image', 40); imgBox.style.display = 'flex'; imgBox.style.alignItems = 'center'; imgBox.style.justifyContent = 'center'; };
    setImg();
    const calc = () => {
      const c = App.toQ(cost.value); const s = App.toQ(sale.value);
      if (Number.isNaN(c) || Number.isNaN(s)) { profit.textContent = ''; return; }
      profit.textContent = `Mənfəət: ${money(s - c)} AZN` + (c > 0 ? ` (${Math.round((s - c) / c * 100)}% əlavə)` : '');
      profit.className = s - c >= 0 ? 'ok' : 'bad';
    };
    cost.oninput = sale.oninput = calc; calc();
    const L = (t, e, cls) => h('label', { class: 'f ' + (cls || '') }, h('span', null, t), e);
    const body = h('div', { class: 'row', style: { alignItems: 'flex-start', gap: '18px' } },
      h('div', { class: 'col', style: { alignItems: 'center' } }, imgBox,
        h('button', { class: 'btn sm', onclick: async () => { const n = await App.run('images:pick'); if (n) { image = n; setImg(); } } }, 'Şəkil seç'),
        h('button', { class: 'btn sm ghost', onclick: () => { image = null; setImg(); } }, 'Şəkli sil')),
      h('div', { class: 'grid2 grow' },
        L('Məhsulun adı *', name, 'spanall'), L('Növ', kind), L('Kateqoriya', cat),
        L('Barkod', barcode), L('Vahid', unit),
        L('Alış qiyməti / maya dəyəri (AZN)', cost), L('Satış qiyməti (AZN) *', sale),
        h('div', { class: 'spanall' }, profit),
        L('Minimum stok (xəbərdarlıq)', minStock), L('Təchizatçı', sup),
        !p.id ? L('İlkin anbar qalığı', initial) : h('div', { class: 'muted' }, 'Anbar qalığı: ', h('b', null, App.qty(p.stock) + ' ' + p.unit), h('br'), 'Qalığı dəyişmək üçün Mədaxil/Məxaric/İnventarizasiya istifadə edin'),
        h('label', { class: 'check' }, track, 'Anbar uçotu aparılsın (qəhvə, çay kimi hazırlanan məhsullar üçün söndürün)')));
    const m = App.modal({
      title: p.id ? 'Məhsul: ' + p.name : 'Yeni məhsul', size: 'wide', body,
      buttons: [{ text: 'İmtina' }, { text: 'Yadda saxla', cls: 'primary', icon: 'check', onClick: async () => {
        const data = { id: p.id, name: name.value, kind: kind.value, category_id: cat.value ? Number(cat.value) : null, barcode: barcode.value, cost_price: App.toQ(cost.value), sale_price: App.toQ(sale.value), min_stock: Number(minStock.value) || 0, unit: unit.value, track_stock: track.checked, supplier_id: sup.value ? Number(sup.value) : null, image, initial_stock: Number(initial.value) || 0 };
        if (Number.isNaN(data.cost_price) || Number.isNaN(data.sale_price)) { toast('Qiymətləri düzgün daxil edin', 'err'); return false; }
        try { const r = await api('products:save', data); toast('Məhsul yadda saxlanıldı', 'ok'); onSaved && onSaved(r); return true; } catch (e) { toast(e.message, 'err'); return false; }
      } }]
    });
    m.onBarcode = code => { barcode.value = code; };
    barcode.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  }
  App.productForm = productForm;

  async function productSelectField(selected) {
    const list = await api('products:list', {});
    const sel = h('select', null, h('option', { value: '' }, '— Məhsul seçin —'), list.filter(p => p.track_stock).map(p => h('option', { value: p.id, selected: p.id === selected }, `${p.name} (qalıq: ${App.qty(p.stock)} ${p.unit})` + (p.barcode ? ' · ' + p.barcode : ''))));
    return { sel, list };
  }

  async function stockInForm(productId, onDone) {
    const { sel, list } = await productSelectField(productId);
    const sups = await api('suppliers:list').catch(() => []);
    const qty = h('input', { type: 'number', min: 0, step: 'any' });
    const cost = App.moneyInput(undefined);
    const sup = h('select', null, h('option', { value: '' }, '—'), sups.map(s => h('option', { value: s.id }, s.name)));
    const note = h('input', { type: 'text', placeholder: 'Qaimə nömrəsi və s.' });
    const fromCash = h('input', { type: 'checkbox' });
    const totalEl = h('div', { class: 'change' });
    const upd = () => {
      const p = list.find(x => x.id === Number(sel.value));
      if (p && !cost.value) cost.value = App.qInput(p.cost_price);
      if (p && p.supplier_id && !sup.value) sup.value = p.supplier_id;
      const t = Math.round((Number(qty.value) || 0) * (App.toQ(cost.value) || 0));
      totalEl.textContent = 'Ümumi alış məbləği: ' + money(t) + ' AZN';
    };
    sel.onchange = () => { cost.value = ''; upd(); }; qty.oninput = cost.oninput = upd; upd();
    const L = (t, e) => h('label', { class: 'f' }, h('span', null, t), e);
    const m = App.modal({
      title: 'Anbara mal daxil etmək (alış)',
      body: h('div', { class: 'col' }, L('Məhsul (barkodu skan edə bilərsiniz)', sel), h('div', { class: 'grid2' }, L('Say', qty), L('Vahidin alış qiyməti (AZN)', cost)), L('Təchizatçı', sup), L('Qeyd', note), h('label', { class: 'check' }, fromCash, 'Məbləğ kassadan nağd ödənildi'), totalEl),
      buttons: [{ text: 'İmtina' }, { text: 'Mədaxil et', cls: 'success', icon: 'download', onClick: async () => {
        const c = App.toQ(cost.value);
        if (Number.isNaN(c)) { toast('Qiyməti düzgün daxil edin', 'err'); return false; }
        const r = await App.run('stock:in', { product_id: Number(sel.value), qty: Number(qty.value), unit_cost: c, supplier_id: sup.value ? Number(sup.value) : null, note: note.value, pay_from_cash: fromCash.checked }, 'Mal anbara daxil edildi');
        if (r) { onDone && onDone(); return true; } return false;
      } }]
    });
    m.onBarcode = async code => { const p = await api('products:barcode', { code }); if (p) { sel.value = p.id; sel.onchange(); qty.focus(); } else toast('Barkod tapılmadı: ' + code, 'err'); };
  }

  async function stockOutForm(productId, onDone) {
    const { sel } = await productSelectField(productId);
    const v = await App.formModal({
      title: 'Anbardan mal çıxarmaq', submit: 'Məxaric et', extra: h('div', { class: 'col mt' }, h('label', { class: 'f' }, h('span', null, 'Məhsul'), sel)),
      fields: [{ name: 'qty', label: 'Say', type: 'number', required: true }, { name: 'note', label: 'Səbəb (xarab olub, istifadə, itki...)', required: true }]
    });
    if (!v) return;
    const r = await App.run('stock:out', { product_id: Number(sel.value), qty: v.qty, note: v.note }, 'Məxaric edildi');
    if (r) onDone && onDone();
  }

  async function adjustForm(p, onDone) {
    const v = await App.formModal({
      title: 'İnventarizasiya: ' + p.name, size: 'narrow', submit: 'Təsdiqlə',
      fields: [{ name: 'actual', label: `Faktiki say (sistemdə: ${App.qty(p.stock)} ${p.unit})`, type: 'number', value: p.stock, required: true, span: true }, { name: 'note', label: 'Qeyd', span: true }]
    });
    if (!v) return;
    const r = await App.run('stock:adjust', { product_id: p.id, actual: v.actual, note: v.note }, 'Qalıq düzəldildi');
    if (r) onDone && onDone();
  }

  App.page('stock', {
    title: 'Anbar',
    async render(el, params) {
      let tab = params.tab || 'products';
      const manage = App.can('stock.manage');
      const body = h('div');
      el.append(App.tabs([
        { value: 'products', label: 'Məhsullar' }, { value: 'low', label: 'Az qalanlar' }, { value: 'purchases', label: 'Alış tarixçəsi' },
        { value: 'moves', label: 'Anbar hərəkətləri' }, { value: 'profit', label: 'Məhsul üzrə qazanc' }, { value: 'suppliers', label: 'Təchizatçılar' },
        manage || App.can('settings') ? { value: 'cats', label: 'Kateqoriyalar' } : null
      ], tab, v => { tab = v; load(); }), body);

      let search = ''; let kindF = ''; let catF = '';
      async function load() {
        body.innerHTML = '';
        if (tab === 'products' || tab === 'low') return products(tab === 'low');
        if (tab === 'purchases' || tab === 'moves') return moves(tab === 'purchases');
        if (tab === 'profit') return profit();
        if (tab === 'suppliers') return suppliers();
        if (tab === 'cats') return categories();
      }

      async function products(lowOnly) {
        const [sum, cats] = await Promise.all([api('stock:summary'), api('categories:list', {})]);
        body.append(h('div', { class: 'stats' },
          App.stat('Məhsul sayı', String(sum.product_count), 'blue'),
          App.stat('Anbar dəyəri (maya)', money(sum.stock_cost_value) + ' AZN', 'dgreen'),
          App.stat('Satış dəyəri', money(sum.stock_sale_value) + ' AZN', 'teal'),
          App.stat('Potensial mənfəət', money(sum.stock_sale_value - sum.stock_cost_value) + ' AZN', 'violet'),
          App.stat('Az qalan / bitən', `${sum.low_count} / ${sum.out_count}`, sum.low_count ? 'red' : 'gray')));
        const s = h('input', { type: 'search', placeholder: 'Ad və ya barkod...', value: search });
        const k = h('select', null, h('option', { value: '' }, 'Bütün növlər'), Object.entries(KINDS).map(([a, b]) => h('option', { value: a, selected: a === kindF }, b)));
        const c = h('select', null, h('option', { value: '' }, 'Bütün kateqoriyalar'), cats.map(x => h('option', { value: x.id, selected: String(x.id) === catF }, `${x.name} (${KINDS[x.kind]})`)));
        const holder = h('div');
        let rows = [];
        const refresh = async () => {
          rows = await api('products:list', { search: search || undefined, kind: kindF || undefined, category_id: catF ? Number(catF) : undefined, low: lowOnly || undefined });
          holder.innerHTML = '';
          holder.append(App.table([
            { label: '', width: '50px', render: r => { const d = h('span', { class: 'thumb' }); if (r.image) d.style.backgroundImage = `url("${App.imgUrl(r.image)}")`; return d; } },
            { label: 'Məhsul', render: r => h('div', null, h('b', null, r.name), h('div', { class: 'muted', style: { fontSize: '12px' } }, `${KINDS[r.kind]} · ${r.category_name || '—'}${r.barcode ? ' · ' + r.barcode : ''}`)) },
            { label: 'Alış', num: true, render: r => money(r.cost_price) },
            { label: 'Satış', num: true, render: r => money(r.sale_price) },
            { label: 'Mənfəət', num: true, render: r => h('span', { class: r.sale_price >= r.cost_price ? 'ok' : 'bad' }, money(r.sale_price - r.cost_price)) },
            { label: 'Qalıq', num: true, render: r => r.track_stock ? h('b', { class: r.stock <= 0 ? 'bad' : r.stock <= r.min_stock ? 'warn' : '' }, App.qty(r.stock) + ' ' + r.unit) : h('span', { class: 'muted' }, 'uçotsuz') },
            { label: 'Min', num: true, render: r => r.track_stock ? App.qty(r.min_stock) : '' },
            { label: 'Anbar dəyəri', num: true, render: r => r.track_stock ? money(Math.round(Math.max(0, r.stock) * r.cost_price)) : '' },
            manage ? { label: '', render: r => h('div', { class: 'row', style: { justifyContent: 'flex-end' } },
              r.track_stock ? h('button', { class: 'btn sm success', title: 'Mədaxil', onclick: () => stockInForm(r.id, refresh) }, '+') : null,
              r.track_stock ? h('button', { class: 'btn sm', title: 'İnventarizasiya', onclick: () => adjustForm(r, refresh) }, '=') : null,
              h('button', { class: 'btn sm danger', title: 'Sil', onclick: async () => { if (await App.confirm(`"${r.name}" silinsin?`, { danger: true })) { await App.run('products:remove', { id: r.id }, 'Silindi'); refresh(); } }, html: Icons.icon('trash', 14) })) } : null
          ].filter(Boolean), rows, { onRow: manage ? r => productForm(r, refresh) : null, maxHeight: 'calc(100vh - 330px)', empty: lowOnly ? 'Az qalan məhsul yoxdur' : 'Məhsul yoxdur' }));
        };
        s.oninput = App.debounce(() => { search = s.value.trim(); refresh(); }, 250);
        k.onchange = () => { kindF = k.value; refresh(); };
        c.onchange = () => { catF = c.value; refresh(); };
        const exportX = () => api('export:excel', { filename: 'anbar-' + App.isoDate(Date.now()), sheets: [{ name: 'Anbar', rows: [['Məhsul', 'Növ', 'Kateqoriya', 'Barkod', 'Alış qiyməti', 'Satış qiyməti', 'Mənfəət', 'Qalıq', 'Vahid', 'Min. stok', 'Anbar dəyəri'],
          ...rows.map(r => [r.name, KINDS[r.kind], r.category_name || '', r.barcode || '', r.cost_price / 100, r.sale_price / 100, (r.sale_price - r.cost_price) / 100, r.track_stock ? r.stock : '', r.unit, r.min_stock, r.track_stock ? Math.round(Math.max(0, r.stock) * r.cost_price) / 100 : ''])] }] })
          .then(p => p && toast('Saxlanıldı: ' + p, 'ok')).catch(e => toast(e.message, 'err'));
        body.append(h('div', { class: 'toolbar' }, s, k, c, h('div', { class: 'grow' }),
          h('button', { class: 'btn', onclick: exportX }, App.ic('download'), 'Excel'),
          manage ? h('button', { class: 'btn', onclick: () => stockOutForm(null, refresh) }, App.ic('upload'), 'Məxaric') : null,
          manage ? h('button', { class: 'btn success', onclick: () => stockInForm(null, refresh) }, App.ic('download'), 'Mədaxil (alış)') : null,
          manage ? h('button', { class: 'btn primary', onclick: () => productForm(null, refresh) }, App.ic('plus'), 'Yeni məhsul') : null), holder);
        await refresh();
      }

      async function moves(purchases) {
        let rng = App.range('month');
        const holder = h('div');
        let rows = [];
        const refresh = async () => {
          rows = await api('stock:movements', { from: rng.from, to: rng.to, type: purchases ? 'in' : undefined, limit: 5000 });
          holder.innerHTML = '';
          const total = rows.reduce((a, r) => a + (r.type === 'in' ? r.total_cost : 0), 0);
          holder.append(App.table([
            { label: 'Tarix', render: r => App.fmtDT(r.created_at) },
            { label: 'Növ', render: r => h('span', { class: 'pill ' + MT[r.type][1] }, MT[r.type][0]) },
            { label: 'Məhsul', key: 'product_name' },
            { label: 'Say', num: true, render: r => h('b', { class: r.qty > 0 ? 'ok' : 'bad' }, (r.qty > 0 ? '+' : '') + App.qty(r.qty)) },
            { label: 'Vahid qiyməti', num: true, render: r => money(r.unit_cost) },
            { label: 'Məbləğ', num: true, render: r => money(r.total_cost) },
            { label: 'Qalıq', num: true, render: r => r.stock_after === null ? '' : App.qty(r.stock_after) },
            { label: 'Təchizatçı', render: r => r.supplier_name || '' },
            { label: 'Qeyd', render: r => r.note || '' },
            { label: 'İşçi', render: r => r.user_name || '' }
          ], rows, { maxHeight: 'calc(100vh - 250px)', foot: purchases ? [{ v: 'Cəmi alış', span: 5 }, { v: money(total) + ' AZN', num: true }, '', '', '', ''] : null }));
        };
        const exportX = () => api('export:excel', { filename: (purchases ? 'alislar-' : 'anbar-hereketleri-') + App.isoDate(rng.from), sheets: [{ name: purchases ? 'Alışlar' : 'Hərəkətlər', rows: [['Tarix', 'Növ', 'Məhsul', 'Say', 'Vahid qiyməti', 'Məbləğ', 'Qalıq', 'Təchizatçı', 'Qeyd', 'İşçi'], ...rows.map(r => [App.fmtDT(r.created_at), MT[r.type][0], r.product_name, r.qty, r.unit_cost / 100, r.total_cost / 100, r.stock_after, r.supplier_name || '', r.note || '', r.user_name || ''])] }] }).then(p => p && toast('Saxlanıldı', 'ok')).catch(e => toast(e.message, 'err'));
        body.append(h('div', { class: 'toolbar' }, App.rangePicker(rng, r => { rng = r; refresh(); }), h('div', { class: 'grow' }), h('button', { class: 'btn', onclick: exportX }, App.ic('download'), 'Excel'),
          manage ? h('button', { class: 'btn success', onclick: () => stockInForm(null, refresh) }, 'Mədaxil') : null), holder);
        await refresh();
      }

      async function profit() {
        if (!App.can(['reports', 'stock.manage'])) { body.append(h('div', { class: 'empty' }, 'Səlahiyyət yoxdur')); return; }
        let rng = App.range('month');
        const holder = h('div');
        const refresh = async () => {
          const rows = await api('stock:profit', { from: rng.from, to: rng.to });
          holder.innerHTML = '';
          const t = rows.reduce((a, r) => ({ q: a.q + r.qty, rev: a.rev + r.revenue, cost: a.cost + r.cost, p: a.p + r.profit }), { q: 0, rev: 0, cost: 0, p: 0 });
          holder.append(App.table([
            { label: 'Məhsul', key: 'name' }, { label: 'Növ', render: r => KINDS[r.kind] || App.KIND_NAMES[r.kind] || r.kind },
            { label: 'Satılıb', num: true, render: r => App.qty(r.qty) }, { label: 'Gəlir', num: true, render: r => money(r.revenue) },
            { label: 'Maya dəyəri', num: true, render: r => money(r.cost) }, { label: 'Qazanc', num: true, render: r => h('b', { class: r.profit >= 0 ? 'ok' : 'bad' }, money(r.profit)) },
            { label: 'Marja', num: true, render: r => r.revenue ? Math.round(r.profit / r.revenue * 100) + '%' : '' }
          ], rows, { maxHeight: 'calc(100vh - 250px)', foot: [{ v: 'Cəmi', span: 2 }, { v: App.qty(t.q), num: true }, { v: money(t.rev), num: true }, { v: money(t.cost), num: true }, { v: money(t.p), num: true }, ''] }));
        };
        body.append(h('div', { class: 'toolbar' }, App.rangePicker(rng, r => { rng = r; refresh(); })), holder);
        await refresh();
      }

      async function suppliers() {
        const rows = await api('suppliers:list');
        const edit = async s => {
          s = s || {};
          const v = await App.formModal({ title: s.id ? 'Təchizatçı' : 'Yeni təchizatçı', fields: [
            { name: 'name', label: 'Ad / şirkət', value: s.name, required: true }, { name: 'phone', label: 'Telefon', value: s.phone },
            { name: 'address', label: 'Ünvan', value: s.address, span: true }, { name: 'note', label: 'Qeyd', type: 'textarea', value: s.note, span: true }],
          onSubmit: async v => { await api('suppliers:save', Object.assign({ id: s.id }, v)); toast('Yadda saxlanıldı', 'ok'); } });
          if (v) load();
        };
        body.append(h('div', { class: 'toolbar' }, h('div', { class: 'grow' }), manage ? h('button', { class: 'btn primary', onclick: () => edit() }, App.ic('plus'), 'Yeni təchizatçı') : null),
          App.table([
            { label: 'Ad', render: r => h('b', null, r.name) }, { label: 'Telefon', key: 'phone' }, { label: 'Ünvan', key: 'address' },
            { label: 'Ümumi alış', num: true, render: r => money(r.total_purchases) }, { label: 'Son alış', render: r => r.last_purchase ? App.fmtDate(r.last_purchase) : '-' },
            { label: 'Qeyd', key: 'note' },
            manage ? { label: '', render: r => h('button', { class: 'btn sm danger', onclick: async () => { if (await App.confirm(r.name + ' silinsin?', { danger: true })) { await App.run('suppliers:remove', { id: r.id }); load(); } }, html: Icons.icon('trash', 14) }) } : null
          ].filter(Boolean), rows, { onRow: manage ? edit : null, empty: 'Təchizatçı yoxdur' }));
      }

      async function categories() {
        const rows = await api('categories:list', {});
        const edit = async c => {
          c = c || { kind: 'menu' };
          const v = await App.formModal({ title: c.id ? 'Kateqoriya' : 'Yeni kateqoriya', size: 'narrow', fields: [
            { name: 'name', label: 'Ad', value: c.name, required: true, span: true },
            { name: 'kind', label: 'Növ', type: 'select', value: c.kind, span: true, options: [{ value: 'menu', label: 'Menyu' }, { value: 'accessory', label: 'Aksesuar' }] },
            { name: 'sort', label: 'Sıra', type: 'number', value: c.sort || 0, span: true }],
          onSubmit: async v => { await api('categories:save', Object.assign({ id: c.id }, v)); toast('Yadda saxlanıldı', 'ok'); } });
          if (v) load();
        };
        body.append(h('div', { class: 'toolbar' }, h('div', { class: 'grow' }), h('button', { class: 'btn primary', onclick: () => edit() }, App.ic('plus'), 'Yeni kateqoriya')),
          App.table([
            { label: 'Ad', render: r => h('b', null, r.name) }, { label: 'Növ', render: r => KINDS[r.kind] }, { label: 'Sıra', num: true, key: 'sort' },
            { label: 'Məhsul sayı', num: true, key: 'product_count' },
            { label: '', render: r => h('button', { class: 'btn sm danger', onclick: async () => { if (await App.confirm(r.name + ' silinsin?', { danger: true })) { await App.run('categories:remove', { id: r.id }, 'Silindi'); load(); } }, html: Icons.icon('trash', 14) }) }
          ], rows, { onRow: edit }));
      }

      await load();
      return {
        onBarcode: async code => {
          const p = await api('products:barcode', { code });
          if (p) { if (manage) productForm(p, load); else toast(`${p.name}: ${App.qty(p.stock)} ${p.unit}, ${money(p.sale_price)} AZN`, 'info', 6000); }
          else if (manage) { if (await App.confirm('Bu barkodla məhsul yoxdur: ' + code + '. Yeni məhsul yaradılsın?')) productForm({ kind: 'accessory', track_stock: 1, unit: 'ədəd', barcode: code, cost_price: 0, sale_price: 0, min_stock: 0 }, load); }
          else toast('Barkod tapılmadı', 'err');
        }
      };
    }
  });
})();
