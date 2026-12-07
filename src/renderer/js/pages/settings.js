/* Sistem parametrləri: müəssisə, printerlər, qəbz, masa hesablanması, çap qiymətləri, backup */
(function () {
  const App = window.App;
  const { h, money, api, toast } = App;
  const TYPES = { print: 'Çap', photo: 'Foto/şəkil çapı', scan: 'Skan', copy: 'Surət', other: 'Digər' };

  App.page('settings', {
    title: 'Parametrlər',
    async render(el, params) {
      const canS = App.can('settings'); const canB = App.can('backup');
      let tab = params.tab || (canS ? 'business' : 'backup');
      const body = h('div');
      el.append(App.tabs([
        canS ? { value: 'business', label: 'Müəssisə' } : null,
        canS ? { value: 'printers', label: 'Printerlər və qəbz' } : null,
        canS ? { value: 'billing', label: 'Masa və anbar' } : null,
        canS ? { value: 'services', label: 'Çap xidməti qiymətləri' } : null,
        canB ? { value: 'backup', label: 'Ehtiyat nüsxə' } : null,
        { value: 'about', label: 'Haqqında' }
      ], tab, v => { tab = v; load(); }), body);

      async function load() {
        body.innerHTML = '';
        const s = await App.reloadSettings();
        if (tab === 'business') business(s);
        if (tab === 'printers') await printersTab(s);
        if (tab === 'billing') billing(s);
        if (tab === 'services') await services();
        if (tab === 'backup') await backupTab(s);
        if (tab === 'about') await about();
      }

      function saveBtn(read) {
        return h('button', { class: 'btn primary lg mt', onclick: async () => {
          try { await api('settings:save', read()); toast('Parametrlər yadda saxlanıldı', 'ok'); await App.reloadSettings(); } catch (e) { toast(e.message, 'err'); }
        } }, App.ic('save'), 'Yadda saxla');
      }
      const L = (t, e, hint) => h('label', { class: 'f' }, h('span', null, t), e, hint ? h('small', { class: 'muted' }, hint) : null);

      function business(s) {
        const f = { business_name: h('input', { type: 'text', value: s.business_name }), business_address: h('input', { type: 'text', value: s.business_address }),
          business_phone: h('input', { type: 'text', value: s.business_phone }), business_tax_id: h('input', { type: 'text', value: s.business_tax_id }),
          receipt_footer: h('textarea', null, s.receipt_footer) };
        body.append(h('div', { class: 'panel', style: { maxWidth: '760px' } }, h('h3', null, 'Müəssisə məlumatları (qəbzdə görünür)'),
          h('div', { class: 'grid2' }, L('Müəssisənin adı', f.business_name), L('Telefon', f.business_phone), L('Ünvan', f.business_address), L('VÖEN', f.business_tax_id), h('div', { class: 'spanall' }, L('Qəbzin alt yazısı', f.receipt_footer))),
          saveBtn(() => Object.fromEntries(Object.entries(f).map(([k, e]) => [k, e.value])))));
      }

      async function printersTab(s) {
        const printers = await api('printers:list').catch(() => []);
        const sel = (v) => h('select', null, h('option', { value: '' }, 'Sistem default printeri'), printers.map(p => h('option', { value: p.name, selected: p.name === v }, p.displayName + (p.isDefault ? ' (default)' : ''))));
        const width = (v) => h('select', null, [['58', '58 mm termal'], ['80', '80 mm termal'], ['A4', 'A4 printer']].map(([k, l]) => h('option', { value: k, selected: k === v }, l)));
        const f = {
          receipt_printer: sel(s.receipt_printer), receipt_width: width(s.receipt_width), receipt_copies: h('input', { type: 'number', min: 1, max: 5, value: s.receipt_copies }),
          receipt_auto_print: h('input', { type: 'checkbox', checked: s.receipt_auto_print }),
          kitchen_printer: sel(s.kitchen_printer), kitchen_width: width(s.kitchen_width), kitchen_auto_print: h('input', { type: 'checkbox', checked: s.kitchen_auto_print }),
          a4_printer: sel(s.a4_printer), print_service_printer: sel(s.print_service_printer)
        };
        const test = (pe, we) => h('button', { class: 'btn sm', onclick: () => App.run('print:test', { printer: pe.value, width: we ? we.value : 'A4' }, 'Test çapı göndərildi') }, App.ic('printer', 14), 'Test çapı');
        body.append(h('div', { class: 'panel', style: { maxWidth: '900px' } },
          h('h3', null, 'Qəbz printeri (kassa)'),
          h('div', { class: 'grid3' }, L('Printer', f.receipt_printer), L('Kağız eni', f.receipt_width), L('Qəbz nüsxə sayı', f.receipt_copies)),
          h('div', { class: 'row mt' }, h('label', { class: 'check' }, f.receipt_auto_print, 'Hər satışdan sonra qəbzi avtomatik çap et'), h('div', { class: 'grow' }), test(f.receipt_printer, f.receipt_width)),
          h('h3', { class: 'mt' }, 'Mətbəx printeri (sifarişlər)'),
          h('div', { class: 'grid3' }, L('Printer', f.kitchen_printer, 'Boş qalsa, qəbz printeri istifadə olunur'), L('Kağız eni', f.kitchen_width), h('div', { class: 'row' }, test(f.kitchen_printer, f.kitchen_width))),
          h('label', { class: 'check mt' }, f.kitchen_auto_print, 'Menyu sifarişlərini mətbəxə avtomatik göndər'),
          h('h3', { class: 'mt' }, 'A4 printerlər'),
          h('div', { class: 'grid2' }, L('Hesabat və sənəd printeri (A4)', f.a4_printer), L('Çap xidməti üçün default printer', f.print_service_printer)),
          h('div', { class: 'row mt' }, test(f.a4_printer, null)),
          printers.length ? null : h('div', { class: 'warn mt' }, 'Sistemdə printer tapılmadı. Windows-da printer quraşdırın (İdarəetmə paneli → Cihazlar və printerlər).'),
          saveBtn(() => Object.fromEntries(Object.entries(f).map(([k, e]) => [k, e.type === 'checkbox' ? e.checked : e.value])))));
      }

      function billing(s) {
        const f = {
          billing_round_minutes: h('select', null, [1, 5, 10, 15, 30].map(n => h('option', { value: n, selected: n === s.billing_round_minutes }, n === 1 ? 'Hər başlanmış dəqiqə' : `${n} dəqiqəyə yuvarlaqlaşdır`))),
          default_min_minutes: h('input', { type: 'number', min: 0, value: s.default_min_minutes }),
          table_alarm_minutes: h('input', { type: 'number', min: 0, value: s.table_alarm_minutes }),
          allow_negative_stock: h('input', { type: 'checkbox', checked: s.allow_negative_stock })
        };
        body.append(h('div', { class: 'panel', style: { maxWidth: '760px' } }, h('h3', null, 'PlayStation vaxt hesablanması'),
          h('div', { class: 'grid2' },
            L('Vaxtın yuvarlaqlaşdırılması', f.billing_round_minutes, 'Ödəniş = dəqiqə × (saatlıq qiymət / 60). Məs: 2 saat 30 dəq × 5 AZN = 12.50 AZN'),
            L('Yeni masalar üçün minimum müddət (dəq)', f.default_min_minutes, 'Hər masa üçün ayrıca da təyin olunur'),
            L('Masa xəbərdarlığı (dəqiqə)', f.table_alarm_minutes, 'Bu müddət keçəndə masa yanıb-sönəcək. 0 = söndürülüb')),
          h('h3', { class: 'mt' }, 'Anbar'),
          h('label', { class: 'check' }, f.allow_negative_stock, 'Anbarda olmayan məhsulu satmağa icazə ver (mənfi qalıq)'),
          h('p', { class: 'muted' }, 'Masaların saatlıq qiymətləri "PlayStation masaları" bölməsində hər masanın üzərinə klikləyərək dəyişdirilir. Məhsul qiymətləri "Anbar" bölməsindədir.'),
          saveBtn(() => ({ billing_round_minutes: Number(f.billing_round_minutes.value), default_min_minutes: Number(f.default_min_minutes.value) || 0, table_alarm_minutes: Number(f.table_alarm_minutes.value) || 0, allow_negative_stock: f.allow_negative_stock.checked }))));
      }

      async function services() {
        const rows = await api('print:services', { all: true });
        const edit = async sv => {
          sv = sv || { type: 'print', color: 0, paper_size: 'A4', unit: 'səhifə', price: 0 };
          const v = await App.formModal({ title: sv.id ? 'Çap xidməti' : 'Yeni çap xidməti', fields: [
            { name: 'name', label: 'Xidmətin adı', value: sv.name, required: true, span: true },
            { name: 'type', label: 'Növ', type: 'select', value: sv.type, options: Object.entries(TYPES).map(([k, l]) => ({ value: k, label: l })) },
            { name: 'price', label: 'Qiymət (AZN)', type: 'money', value: sv.price, required: true },
            { name: 'unit', label: 'Vahid', type: 'select', value: sv.unit, options: ['səhifə', 'ədəd', 'vərəq', 'fayl'].map(x => ({ value: x, label: x })) },
            { name: 'paper_size', label: 'Kağız ölçüsü', type: 'select', value: sv.paper_size, options: ['A4', 'A3', 'A5', 'Letter', '10x15', '13x18', '15x21'].map(x => ({ value: x, label: x })) },
            { name: 'sort', label: 'Sıra', type: 'number', value: sv.sort || 0 },
            { name: 'color', label: 'Rəngli', type: 'checkbox', value: !!sv.color },
            { name: 'active', label: 'Aktiv', type: 'checkbox', value: sv.active !== 0 }],
          onSubmit: async v => { await api('print:saveService', Object.assign({ id: sv.id }, v)); toast('Yadda saxlanıldı', 'ok'); } });
          if (v) load();
        };
        body.append(h('div', { class: 'toolbar' }, h('div', { class: 'grow muted' }, 'Hər xidmət üçün qiymət: səhifə/ədəd başına. Ümumi = qiymət × səhifə × nüsxə.'), h('button', { class: 'btn primary', onclick: () => edit() }, App.ic('plus'), 'Yeni xidmət')),
          App.table([
            { label: 'Xidmət', render: r => h('b', null, r.name) }, { label: 'Növ', render: r => TYPES[r.type] }, { label: 'Kağız', key: 'paper_size' },
            { label: 'Rəng', render: r => r.color ? 'Rəngli' : 'Ağ-qara' }, { label: 'Qiymət', num: true, render: r => money(r.price) + ' AZN / ' + r.unit },
            { label: 'Status', render: r => r.active ? h('span', { class: 'pill green' }, 'Aktiv') : h('span', { class: 'pill gray' }, 'Deaktiv') }
          ], rows, { onRow: edit }));
      }

      async function backupTab(s) {
        const info = await api('backup:list');
        const auto = h('input', { type: 'checkbox', checked: s.backup_auto });
        const interval = h('input', { type: 'number', min: 1, value: s.backup_interval_hours });
        const keep = h('input', { type: 'number', min: 3, value: s.backup_keep });
        const extra = h('input', { type: 'text', value: s.backup_extra_dir, placeholder: 'Məs: D:\\IsPOS-Backup və ya USB fləş' });
        body.append(h('div', { class: 'grid2' },
          h('div', { class: 'panel' }, h('h3', null, 'Ehtiyat nüsxə və bərpa'),
            h('p', { class: 'muted' }, 'Bütün məlumatlar SQLite bazasında saxlanılır və hər əməliyyatdan sonra diskə yazılır. Ehtiyat nüsxələr məlumat itkisinin qarşısını alır.'),
            h('div', { class: 'btn-group' },
              h('button', { class: 'btn success lg', onclick: async () => { const f = await App.run('backup:create', null, 'Ehtiyat nüsxə yaradıldı'); if (f) load(); } }, App.ic('database'), 'İndi backup et'),
              h('button', { class: 'btn lg', onclick: () => App.run('backup:export').then(p => p && toast('Saxlanıldı: ' + p, 'ok')) }, App.ic('download'), 'Fayl kimi saxla...'),
              h('button', { class: 'btn warning lg', onclick: () => restore() }, App.ic('upload'), 'Fayldan bərpa et...'),
              h('button', { class: 'btn lg', onclick: () => api('backup:openDir') }, 'Qovluğu aç')),
            h('p', { class: 'muted' }, 'Backup qovluğu: ' + info.dir),
            h('p', { class: 'muted' }, 'Son avtomatik backup: ' + (info.last_auto ? App.fmtDT(info.last_auto) : 'hələ olmayıb'))),
          canS ? h('div', { class: 'panel' }, h('h3', null, 'Avtomatik backup'),
            h('label', { class: 'check' }, auto, 'Avtomatik ehtiyat nüsxə (proqram açılanda, işləyərkən və bağlananda)'),
            h('div', { class: 'grid2 mt' }, L('Hər neçə saatdan bir', interval), L('Saxlanılacaq nüsxə sayı', keep)),
            h('div', { class: 'mt' }, L('Əlavə qovluq (başqa disk / fləş)', h('div', { class: 'row' }, extra, h('button', { class: 'btn', onclick: async () => { const d = await App.run('folders:pick'); if (d) extra.value = d; } }, 'Seç...')), 'Hər avtomatik backup bu qovluğa da kopyalanır')),
            h('button', { class: 'btn primary mt', onclick: async () => {
              const r = await App.run('settings:save', { backup_auto: auto.checked, backup_interval_hours: Number(interval.value) || 4, backup_keep: Number(keep.value) || 30, backup_extra_dir: extra.value }, 'Yadda saxlanıldı');
              if (r) api('backup:reschedule');
            } }, App.ic('save'), 'Yadda saxla')) : h('div')),
        h('div', { class: 'panel mt' }, h('h3', null, 'Mövcud ehtiyat nüsxələr'), App.table([
          { label: 'Fayl', key: 'name' }, { label: 'Tarix', render: r => App.fmtDT(r.time) },
          { label: 'Növ', render: r => /-auto\./.test(r.name) ? 'Avtomatik' : /-exit\./.test(r.name) ? 'Çıxış zamanı' : /pre-restore/.test(r.name) ? 'Bərpadan əvvəl' : 'Manual' },
          { label: 'Ölçü', num: true, render: r => (r.size / 1024).toFixed(0) + ' KB' },
          { label: '', render: r => h('button', { class: 'btn sm warning', onclick: () => restore(r) }, 'Bərpa et') }
        ], info.items, { maxHeight: '360px', empty: 'Hələ backup yoxdur' })));
      }

      async function restore(item) {
        const ok = await App.confirm(item ? `Baza "${item.name}" nüsxəsindən bərpa edilsin?` : 'Seçəcəyiniz fayldan baza bərpa edilsin?', {
          danger: true, ok: 'Bərpa et', detail: 'Cari məlumatlar seçilmiş nüsxə ilə əvəz olunacaq. Cari baza əvvəlcə avtomatik "pre-restore" nüsxəsi kimi saxlanılacaq. Bərpadan sonra yenidən daxil olmalısınız.'
        });
        if (!ok) return;
        try {
          const r = await api('backup:restore', item ? { path: item.path } : {});
          if (r) toast('Baza bərpa edildi. Proqram yenidən yüklənir...', 'ok');
        } catch (e) { toast(e.message, 'err'); }
      }

      async function about() {
        const i = await api('app:info');
        body.append(h('div', { class: 'panel', style: { maxWidth: '760px' } },
          h('h2', { style: { fontWeight: 300, marginTop: 0 }, html: 'İş<b>POS</b> ' + App.esc(i.version) }),
          h('p', null, 'PlayStation klub, kafe, çap xidməti, aksesuar satışı, anbar və kassa idarəetməsi.'),
          h('div', { class: 'kv' },
            h('div', null, 'Əməliyyat sistemi'), h('div', null, i.os),
            h('div', null, 'Electron / Chromium'), h('div', null, i.electron + ' / ' + i.chrome),
            h('div', null, 'Məlumat qovluğu'), h('div', null, i.paths.userData),
            h('div', null, 'Baza faylı'), h('div', null, i.paths.db)),
          h('h3', { class: 'mt' }, 'Klaviatura qısayolları'),
          h('div', { class: 'kv' },
            h('div', null, 'F9'), h('div', null, 'Satış səhifəsində ödəniş'),
            h('div', null, 'F11'), h('div', null, 'Tam ekran'),
            h('div', null, 'Ctrl+F'), h('div', null, 'Axtarış'),
            h('div', null, 'Enter / Esc'), h('div', null, 'Təsdiq / pəncərəni bağla'),
            h('div', null, 'Barkod skaneri'), h('div', null, 'İstənilən satış səhifəsində məhsulu birbaşa səbətə əlavə edir'))));
      }

      await load();
      return {};
    }
  });
})();
