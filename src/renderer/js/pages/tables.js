/* PlayStation masaları – canlı taymer, başlat/dayandır/fasilə, masa dəyişmə, hesab */
(function () {
  const App = window.App;
  const { h, money, api, toast } = App;
  const ST = { free: 'Boş', active: 'Aktiv', paused: 'Fasilədə', awaiting: 'Hesab gözləyir' };

  /** Brauzer tərəfində sessiya vaxtı və məbləği (server hesabı ilə eyni düstur) */
  function live(s, now, roundMin) {
    let seg;
    if (s.status === 'stopped') seg = Math.max(0, s.total_ms - s.accrued_ms);
    else {
      seg = now - s.segment_start - s.paused_ms;
      if (s.pause_started) seg -= (now - s.pause_started);
      seg = Math.max(0, seg);
    }
    const total = s.accrued_ms + seg;
    let billed = total > 0 ? Math.ceil(total / 60000 / roundMin - 1e-9) * roundMin : 0;
    if (total > 0 && s.min_minutes > 0 && billed < s.min_minutes) billed = s.min_minutes;
    const extra = Math.max(0, billed * 60000 - total);
    const amount = Math.round((s.accrued_amount + seg * s.rate / 3600 + extra * s.rate / 3600) / 1000);
    return { elapsed: total, amount };
  }
  App.liveSession = live;

  App.page('tables', {
    title: 'PlayStation masaları',
    async render(el) {
      let data = null; let offset = 0; let filter = 'all';
      const grid = h('div', { class: 'ps-grid' });
      const counts = h('div', { class: 'ps-legend' });
      const toolbar = h('div', { class: 'toolbar' },
        App.seg([{ value: 'all', label: 'Hamısı' }, { value: 'PS3', label: 'PS3' }, { value: 'PS4', label: 'PS4' }, { value: 'PS5', label: 'PS5' }, { value: 'busy', label: 'Məşğul' }, { value: 'free', label: 'Boş' }], 'all', v => { filter = v; render(); }),
        counts, h('div', { class: 'grow' }),
        App.can('tables.manage') ? h('button', { class: 'btn primary', onclick: () => editTable() }, App.ic('plus'), 'Masa əlavə et') : null);
      el.append(toolbar, grid);

      async function load() {
        try {
          data = await api('tables:list');
          offset = data.server_time - Date.now();
          render();
        } catch (e) { toast(e.message, 'err'); }
      }

      function act(name, id, msg) {
        return async (e) => {
          e && e.stopPropagation();
          const r = await App.run(name, { id }, msg);
          if (r) load();
        };
      }

      function render() {
        if (!data) return;
        grid.innerHTML = '';
        const c = { free: 0, active: 0, paused: 0, awaiting: 0 };
        data.tables.forEach(t => { c[t.status] = (c[t.status] || 0) + 1; });
        counts.innerHTML = '';
        [['free', 'var(--t-dgreen)'], ['active', 'var(--t-blue)'], ['paused', 'var(--t-yellow)'], ['awaiting', 'var(--t-red)']].forEach(([k, col]) =>
          counts.appendChild(h('span', null, h('i', { style: { background: col } }), `${ST[k]}: ${c[k] || 0}`)));
        const list = data.tables.filter(t => filter === 'all' || t.console_type === filter || (filter === 'busy' && t.status !== 'free') || (filter === 'free' && t.status === 'free'));
        if (!list.length) grid.appendChild(h('div', { class: 'empty', style: { gridColumn: '1/-1' } }, data.tables.length ? 'Bu filtrə uyğun masa yoxdur' : 'Hələ masa yoxdur. "Masa əlavə et" düyməsi ilə PS3/PS4/PS5 masaları yaradın.'));
        const op = App.can('tables.operate');
        list.forEach(t => {
          const s = t.session;
          const card = h('div', { class: 'ps ' + t.status, dataset: { id: t.id }, onclick: () => details(t) });
          card.append(h('div', { class: 'head' }, h('span', { class: 'name' }, t.name), h('span', { class: 'type' }, t.console_type), h('span', { class: 'st' }, ST[t.status])));
          if (!s) {
            card.append(h('div', { class: 'free-ic', html: Icons.icon('gamepad', 58) }),
              h('div', { class: 'meta' }, `${money(t.hourly_rate)} AZN/saat` + (t.min_minutes ? ` · min ${t.min_minutes} dəq` : '')),
              h('div', { class: 'acts' }, op ? h('button', { class: 'main', onclick: act('tables:start', t.id, t.name + ' başladı') }, h('span', { html: Icons.icon('play', 14) }), ' Başlat') : null));
          } else {
            card.append(
              h('div', { class: 'timer', dataset: { timer: t.id } }, '00:00:00'),
              h('div', { class: 'money' }, h('span', null, 'Vaxt: ', h('b', { dataset: { amount: t.id } }, '0.00')), h('span', null, 'Sifariş: ', h('b', null, money(s.orders_total)))),
              h('div', { class: 'meta' }, `Başlayıb: ${App.fmtTime(s.started_at)} · ${money(s.rate)} AZN/saat` + (s.min_minutes ? ` · min ${s.min_minutes} dəq` : '')),
              h('div', { class: 'meta' }, 'Cəmi: ', h('b', { dataset: { total: t.id } }, '')));
            const acts = h('div', { class: 'acts' });
            if (op) {
              if (s.status === 'running') acts.append(h('button', { onclick: act('tables:pause', t.id, 'Fasilə') }, 'Fasilə'));
              if (s.status === 'paused') acts.append(h('button', { onclick: act('tables:resume', t.id, 'Davam edir') }, 'Davam et'));
              if (s.status !== 'stopped') acts.append(h('button', { onclick: act('tables:stop', t.id, t.name + ' dayandırıldı') }, 'Dayandır'));
              if (s.status === 'stopped') acts.append(h('button', { onclick: act('tables:resume', t.id, 'Davam edir') }, 'Davam et'));
            }
            if (App.can('orders')) acts.append(h('button', { onclick: e => { e.stopPropagation(); App.openOrder({ table_id: t.id, table_name: t.name }, () => load()); } }, '+ Sifariş'));
            if (App.can('sales')) acts.append(h('button', { class: 'main', onclick: e => { e.stopPropagation(); closeBill(t); } }, 'Hesabı bağla'));
            card.append(acts);
          }
          grid.appendChild(card);
        });
        tick();
      }

      function tick() {
        if (!data) return;
        const now = Date.now() + offset;
        const alarm = Number(App.settings.table_alarm_minutes) || 0;
        for (const t of data.tables) {
          if (!t.session) continue;
          const l = live(t.session, now, data.round_minutes);
          const te = grid.querySelector(`[data-timer="${t.id}"]`);
          if (te) te.textContent = App.fmtDur(l.elapsed);
          const ae = grid.querySelector(`[data-amount="${t.id}"]`);
          if (ae) ae.textContent = money(l.amount);
          const tt = grid.querySelector(`[data-total="${t.id}"]`);
          if (tt) tt.textContent = money(l.amount + t.session.orders_total) + ' AZN';
          const card = grid.querySelector(`.ps[data-id="${t.id}"]`);
          if (card) card.classList.toggle('alarm', alarm > 0 && t.session.status === 'running' && l.elapsed >= alarm * 60000);
        }
      }

      async function closeBill(t) {
        let bill;
        try { bill = await api('tables:bill', { id: t.id }); } catch (e) { toast(e.message, 'err'); return; }
        load();
        const sale = await App.payment({
          title: `Hesab – ${t.name}`, subtotal: bill.subtotal,
          lines: bill.lines.map(l => ({ name: l.name, qty: l.qty, total: l.total })),
          checkout: { source: 'table', table_id: t.id }
        });
        load();
        return sale;
      }

      async function moveTable(t) {
        const free = data.tables.filter(x => x.status === 'free');
        if (!free.length) { toast('Boş masa yoxdur', 'err'); return; }
        const v = await App.formModal({
          title: `${t.name} – masanı dəyiş`, size: 'narrow', submit: 'Köçür',
          fields: [{ name: 'to_id', label: 'Yeni masa', type: 'select', span: true, options: free.map(f => ({ value: f.id, label: `${f.name} (${f.console_type}, ${money(f.hourly_rate)} AZN/saat)` })) }],
          extra: h('div', { class: 'muted mt' }, 'İndiyə qədərki vaxt köhnə masanın qiyməti ilə hesablanır, bundan sonrakı vaxt yeni masanın qiyməti ilə. Sifarişlər də köçürülür.')
        });
        if (!v) return;
        const r = await App.run('tables:move', { from_id: t.id, to_id: Number(v.to_id) }, 'Masa dəyişdirildi');
        if (r) load();
      }

      async function details(t) {
        const s = t.session;
        const body = h('div', null);
        const kv = h('div', { class: 'kv' },
          h('div', null, 'Konsol'), h('div', null, t.console_type),
          h('div', null, 'Saatlıq qiymət'), h('div', null, money(t.hourly_rate) + ' AZN'),
          h('div', null, 'Minimum müddət'), h('div', null, t.min_minutes ? t.min_minutes + ' dəq' : 'yoxdur'),
          h('div', null, 'Status'), h('div', null, ST[t.status]));
        body.append(kv);
        if (s) {
          const l = live(s, Date.now() + offset, data.round_minutes);
          body.append(h('div', { class: 'kv mt' },
            h('div', null, 'Başlama vaxtı'), h('div', null, App.fmtDT(s.started_at)),
            h('div', null, 'Keçən vaxt'), h('div', null, App.fmtDur(l.elapsed)),
            h('div', null, 'Vaxt üzrə məbləğ'), h('div', null, money(l.amount) + ' AZN'),
            h('div', null, 'Sifarişlər'), h('div', null, money(s.orders_total) + ' AZN'),
            h('div', null, h('b', null, 'Cəmi')), h('div', null, h('b', null, money(l.amount + s.orders_total) + ' AZN'))));
          const orders = await api('orders:list', { session_id: s.id, status: ['open', 'held'] });
          if (orders.length) {
            const o = await api('orders:get', { id: orders[0].id });
            body.append(h('h4', null, 'Sifariş məhsulları'), App.table([
              { label: 'Məhsul', key: 'name' }, { label: 'Say', num: true, render: r => App.qty(r.qty) },
              { label: 'Məbləğ', num: true, render: r => money(Math.round(r.qty * r.unit_price)) }], o.items));
          }
        }
        const op = App.can('tables.operate');
        App.modal({
          title: t.name, size: 'wide', body,
          buttons: [
            App.can('tables.manage') && !s ? { text: 'Sil', cls: 'danger', icon: 'trash', onClick: async () => {
              if (!(await App.confirm(t.name + ' masası silinsin?', { danger: true }))) return false;
              const r = await App.run('tables:remove', { id: t.id }, 'Masa silindi'); load(); return !!r;
            } } : null,
            App.can('tables.manage') ? { text: 'Redaktə / Qiymət', icon: 'edit', onClick: () => { editTable(t); } } : null,
            s && App.can('sales.void') ? { text: 'Sessiyanı ləğv et', cls: 'danger', onClick: async () => {
              const v = await App.formModal({ title: 'Sessiyanın ləğvi', size: 'narrow', submit: 'Ləğv et', fields: [{ name: 'reason', label: 'Səbəb', required: true, span: true }] });
              if (!v) return false;
              const r = await App.run('tables:cancel', { table_id: t.id, reason: v.reason }, 'Sessiya ləğv edildi'); load(); return !!r;
            } } : null,
            s && op ? { text: 'Masanı dəyiş', icon: 'swap', onClick: () => { moveTable(t); } } : null,
            s && (App.can('sales') || op) ? { text: 'Hesabı çap et', icon: 'printer', close: false, onClick: async () => { await App.run('print:tableBill', { id: t.id }, 'Hesab çapa göndərildi'); load(); } } : null,
            s && App.can('orders') ? { text: 'Sifariş əlavə et', cls: 'warning', icon: 'plus', onClick: () => { App.openOrder({ table_id: t.id, table_name: t.name }, () => load()); } } : null,
            !s && op ? { text: 'Başlat', cls: 'success', icon: 'play', onClick: () => act('tables:start', t.id, t.name + ' başladı')() } : null,
            s && App.can('sales') ? { text: 'Hesabı bağla', cls: 'success', icon: 'coins', onClick: () => { closeBill(t); } } : null
          ]
        });
      }

      async function editTable(t) {
        t = t || { console_type: 'PS5', hourly_rate: 500, min_minutes: Number(App.settings.default_min_minutes) || 0 };
        const v = await App.formModal({
          title: t.id ? 'Masa: ' + t.name : 'Yeni masa',
          fields: [
            { name: 'name', label: 'Masa adı', value: t.name || '', required: true, placeholder: 'PS5-01' },
            { name: 'console_type', label: 'Konsol növü', type: 'select', value: t.console_type, options: ['PS3', 'PS4', 'PS5', 'Digər'].map(x => ({ value: x, label: x })) },
            { name: 'hourly_rate', label: 'Saatlıq qiymət (AZN)', type: 'money', value: t.hourly_rate, required: true },
            { name: 'min_minutes', label: 'Minimum ödəniş müddəti (dəqiqə)', type: 'number', value: t.min_minutes || 0, hint: '0 = minimum yoxdur' },
            { name: 'sort', label: 'Sıra nömrəsi', type: 'number', value: t.sort || 0 },
            { name: 'note', label: 'Qeyd', value: t.note || '' }
          ],
          onSubmit: async v => { await api('tables:save', Object.assign({ id: t.id }, v)); toast('Masa yadda saxlanıldı', 'ok'); }
        });
        if (v) load();
      }

      await load();
      const ti = setInterval(tick, 1000);
      const li = setInterval(load, 20000);
      return { dispose: () => { clearInterval(ti); clearInterval(li); } };
    }
  });
})();
