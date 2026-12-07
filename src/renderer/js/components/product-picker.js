/* Məhsul seçimi: kateqoriyalar, axtarış, barkod, şəkilli məhsul plitələri */
(function () {
  const App = window.App;
  const { h, money, api } = App;
  const CAT_ICONS = { 'İçkilər': 'bottle', 'Qəhvə': 'cup', 'Çay': 'tea', 'Fast food': 'food', 'Şirniyyat': 'cake', 'Pultlar': 'gamepad', 'Kabellər': 'cable', 'Qulaqlıqlar': 'headset', 'Adapterlər': 'plug', 'Oyun diskləri': 'disc' };
  const COLORS = ['blue', 'orange', 'green', 'violet', 'teal', 'red', 'magenta', 'dblue', 'purple', 'yellow'];

  /**
   * opts: { kinds: ['menu'] | ['accessory'] | ['menu','accessory'], onPick(product), extraTop }
   * Qaytarır: { el, refresh(), findBarcode(code) }
   */
  App.productPicker = function (opts) {
    let products = []; let cats = []; let kind = opts.kinds[0]; let cat = 0; let q = '';
    const search = h('input', { type: 'search', placeholder: 'Axtarış və ya barkod (Enter)...' });
    const kindSeg = opts.kinds.length > 1 ? App.seg(opts.kinds.map(k => ({ value: k, label: k === 'menu' ? 'Menyu' : k === 'accessory' ? 'Aksesuarlar' : 'Digər' })), kind, v => { kind = v; cat = 0; render(); }) : null;
    const catBar = h('div', { class: 'cat-bar' });
    const grid = h('div', { class: 'prod-grid' });
    const el = h('div', { class: 'pos-left' },
      h('div', { class: 'scan' }, h('span', { class: 'row', html: Icons.icon('barcode', 24) }), search, kindSeg),
      catBar, grid);

    function render() {
      catBar.innerHTML = '';
      const kc = cats.filter(c => c.kind === kind);
      catBar.appendChild(h('button', { class: cat === 0 ? 'on' : '', onclick: () => { cat = 0; render(); } }, 'Hamısı'));
      kc.forEach(c => catBar.appendChild(h('button', { class: cat === c.id ? 'on' : '', onclick: () => { cat = c.id; render(); } }, c.name)));
      const ql = q.toLowerCase();
      const list = products.filter(p => (q ? true : p.kind === kind) && (!cat || p.category_id === cat || q) && (!ql || p.name.toLowerCase().includes(ql) || (p.barcode || '') === q));
      grid.innerHTML = '';
      if (!list.length) {
        grid.appendChild(h('div', { class: 'empty', style: { gridColumn: '1/-1' } }, products.length ? 'Məhsul tapılmadı' : 'Hələ məhsul əlavə edilməyib. "Anbar" bölməsindən məhsul əlavə edin.'));
        return;
      }
      list.forEach(p => {
        const ci = cats.findIndex(c => c.id === p.category_id);
        const out = p.track_stock && p.stock <= 0;
        const low = p.track_stock && p.stock > 0 && p.stock <= p.min_stock;
        const img = h('div', { class: 'img bg-' + COLORS[(ci < 0 ? p.id : ci) % COLORS.length] });
        if (p.image) img.style.backgroundImage = `url("${App.imgUrl(p.image)}")`;
        else img.innerHTML = Icons.icon(CAT_ICONS[p.category_name] || (p.kind === 'accessory' ? 'headset' : 'cup'), 36);
        grid.appendChild(h('div', { class: 'prod' + (out ? ' out' : ''), title: p.name, onclick: () => opts.onPick(p) },
          img, low ? h('span', { class: 'pill orange low' }, 'Az qalıb') : null,
          h('div', { class: 'pn' }, p.name),
          h('div', { class: 'pp' }, money(p.sale_price), h('small', null, p.track_stock ? App.qty(p.stock) + ' ' + p.unit : ''))));
      });
    }

    async function refresh() {
      const [ps, cs] = await Promise.all([api('products:list', {}), api('categories:list', {})]);
      products = ps.filter(p => opts.kinds.includes(p.kind) || (opts.kinds.includes('menu') && p.kind === 'other'));
      cats = cs;
      render();
    }

    async function findBarcode(code) {
      const p = await api('products:barcode', { code });
      if (!p) { App.toast('Barkod tapılmadı: ' + code, 'err'); return null; }
      opts.onPick(p);
      return p;
    }

    search.addEventListener('input', () => { q = search.value.trim(); render(); });
    search.addEventListener('keydown', async e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const code = search.value.trim();
        if (!code) return;
        const exact = products.find(p => p.barcode && p.barcode === code);
        if (exact) opts.onPick(exact);
        else if (/^\d{4,}$/.test(code)) await findBarcode(code);
        else {
          const ql = code.toLowerCase();
          const m = products.filter(p => p.name.toLowerCase().includes(ql));
          if (m.length === 1) opts.onPick(m[0]); else return;
        }
        search.value = ''; q = ''; render();
      }
    });
    refresh();
    return { el, refresh, findBarcode, focus: () => search.focus() };
  };
})();
