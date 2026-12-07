/* Çap xidməti: PDF və şəkillərin Windows printerlərində çapı, qiymət hesabı, tarixçə */
(function () {
  const App = window.App;
  const { h, money, api, toast } = App;
  const COLORS = ['dblue', 'blue', 'teal', 'magenta', 'orange', 'green', 'violet', 'gray', 'red', 'purple'];
  const PAPER = { A4: 'A4', A3: 'A3', A5: 'A5', Letter: 'Letter', '10x15': { width: 101600, height: 152400 }, '13x18': { width: 127000, height: 177800 }, '15x21': { width: 152400, height: 210000 } };
  const PAY = { unpaid: ['Ödənilməyib', 'orange'], paid: ['Ödənilib', 'green'], cancelled: ['Ləğv', 'gray'], refunded: ['Qaytarılıb', 'red'] };

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = '../../node_modules/pdfjs-dist/legacy/build/pdf.worker.min.js';
  }

  async function loadPdf(bytes) {
    if (!window.pdfjsLib) throw new Error('PDF modulu yüklənmədi');
    return window.pdfjsLib.getDocument({ data: bytes, isEvalSupported: false }).promise;
  }

  /** PDF səhifələrini şəkilə çevirib çap üçün HTML hazırlayır */
  async function pdfToHtml(pdf, { from, to, color, onProgress }) {
    const pages = [];
    const n = pdf.numPages;
    const a = Math.max(1, from || 1); const b = Math.min(n, to || n);
    const scale = (b - a) > 40 ? 1.4 : 2;
    let landscape = false;
    for (let i = a; i <= b; i++) {
      const page = await pdf.getPage(i);
      const vp = page.getViewport({ scale });
      if (i === a) landscape = vp.width > vp.height;
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      pages.push(canvas.toDataURL('image/jpeg', 0.9));
      canvas.width = canvas.height = 0;
      page.cleanup();
      if (onProgress) onProgress(i - a + 1, b - a + 1);
    }
    return { html: imagesHtml(pages, color), landscape, count: pages.length };
  }

  function imagesHtml(srcs, color) {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      @page { margin: 0; } html, body { margin: 0; padding: 0; background: #fff; }
      .pg { width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; page-break-after: always; overflow: hidden; }
      .pg:last-child { page-break-after: auto; }
      img { max-width: 100%; max-height: 100%; object-fit: contain; ${color ? '' : 'filter: grayscale(1);'} }
    </style></head><body>${srcs.map(s => `<div class="pg"><img src="${s}"></div>`).join('')}</body></html>`;
  }

  function bytesToDataUrl(bytes, ext) {
    const mime = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', bmp: 'image/bmp', gif: 'image/gif', webp: 'image/webp' }[ext] || 'image/png';
    return URL.createObjectURL(new Blob([bytes], { type: mime }));
  }

  App.page('print', {
    title: 'Çap xidməti',
    async render(el) {
      const [services, printers] = await Promise.all([api('print:services'), api('printers:list').catch(() => [])]);
      let svc = services[0] || null;
      let file = null; let pdf = null; let imgDims = null;
      const svcGrid = h('div', { class: 'svc-grid' });
      const customer = h('input', { type: 'text', placeholder: 'Məcburi deyil' });
      const fileName = h('input', { type: 'text', placeholder: 'Fayl seçin və ya adını yazın' });
      const pages = h('input', { type: 'number', min: 1, value: 1 });
      const copies = h('input', { type: 'number', min: 1, value: 1 });
      const rFrom = h('input', { type: 'number', min: 1, placeholder: 'Səh. başlanğıc' });
      const rTo = h('input', { type: 'number', min: 1, placeholder: 'son' });
      const paper = h('select', null, Object.keys(PAPER).map(p => h('option', { value: p }, p)));
      let color = false;
      const colorSeg = h('div');
      const printerSel = h('select', null, h('option', { value: '' }, 'Sistem default printeri'),
        printers.map(p => h('option', { value: p.name, selected: p.name === App.settings.print_service_printer }, p.displayName + (p.isDefault ? ' (default)' : ''))));
      const total = h('div', { class: 'pay-total', style: { fontSize: '36px' } });
      const fileInfo = h('div', { class: 'muted' });
      const progress = h('div', { class: 'muted' });

      function renderSvc() {
        svcGrid.innerHTML = '';
        services.forEach((s, i) => svcGrid.appendChild(h('div', { class: 'svc bg-' + COLORS[i % COLORS.length] + (svc && svc.id === s.id ? ' on' : ''), onclick: () => { svc = s; color = !!s.color; paper.value = s.paper_size; renderSvc(); update(); } },
          h('div', { class: 'n' }, s.name), h('div', { class: 'p' }, money(s.price) + ' AZN', h('small', { style: { fontSize: '12px' } }, ' / ' + s.unit)))));
      }
      function renderColor() {
        colorSeg.innerHTML = '';
        colorSeg.appendChild(App.seg([{ value: false, label: 'Ağ-qara' }, { value: true, label: 'Rəngli' }], color, v => { color = v; }));
      }
      function calc() {
        const p = Math.max(1, parseInt(pages.value, 10) || 1);
        const c = Math.max(1, parseInt(copies.value, 10) || 1);
        return { p, c, total: svc ? svc.price * p * c : 0 };
      }
      function update() {
        const c = calc();
        total.textContent = money(c.total) + ' AZN';
        renderColor();
      }
      [pages, copies].forEach(i => i.addEventListener('input', update));
      rFrom.oninput = rTo.oninput = () => {
        if (!pdf) return;
        const a = Math.max(1, parseInt(rFrom.value, 10) || 1); const b = Math.min(pdf.numPages, parseInt(rTo.value, 10) || pdf.numPages);
        pages.value = Math.max(1, b - a + 1); update();
      };

      async function pickFile() {
        const f = await App.run('files:pick', { kind: 'print', title: 'Çap ediləcək faylı seçin' });
        if (!f) return;
        file = f; pdf = null; imgDims = null;
        fileName.value = f.name;
        fileInfo.textContent = 'Yüklənir...';
        try {
          const bytes = await api('files:read', { path: f.path });
          if (f.ext === 'pdf') {
            pdf = await loadPdf(bytes);
            pages.value = pdf.numPages; rFrom.value = 1; rTo.value = pdf.numPages;
            fileInfo.textContent = `PDF · ${pdf.numPages} səhifə · ${(f.size / 1024 / 1024).toFixed(2)} MB`;
          } else if (['jpg', 'jpeg', 'png', 'bmp', 'gif', 'webp'].includes(f.ext)) {
            file.url = bytesToDataUrl(bytes, f.ext);
            const im = new Image();
            await new Promise((res, rej) => { im.onload = res; im.onerror = () => rej(new Error('Şəkil oxunmadı')); im.src = file.url; });
            imgDims = { w: im.naturalWidth, h: im.naturalHeight };
            pages.value = 1;
            fileInfo.textContent = `Şəkil · ${imgDims.w}×${imgDims.h} piksel`;
          } else {
            fileInfo.textContent = 'Bu fayl növü birbaşa çap edilə bilmir (yalnız PDF və şəkillər). Sifariş qeyd oluna bilər.';
            file.unsupported = true;
          }
        } catch (e) { fileInfo.textContent = 'Xəta: ' + e.message; file = null; }
        update();
      }

      async function doPrint() {
        if (!file || file.unsupported) throw new Error('Çap üçün PDF və ya şəkil faylı seçin');
        const c = calc();
        const printer = printerSel.value;
        const ps = PAPER[paper.value];
        let html; let landscape = false;
        progress.textContent = 'Çapa hazırlanır...';
        if (pdf) {
          const r = await pdfToHtml(pdf, { from: parseInt(rFrom.value, 10) || 1, to: parseInt(rTo.value, 10) || pdf.numPages, color, onProgress: (i, n) => { progress.textContent = `Səhifə hazırlanır: ${i}/${n}`; } });
          html = r.html; landscape = r.landscape;
        } else {
          const cv = document.createElement('canvas');
          const im = new Image();
          await new Promise(res => { im.onload = res; im.src = file.url; });
          cv.width = im.naturalWidth; cv.height = im.naturalHeight;
          cv.getContext('2d').drawImage(im, 0, 0);
          html = imagesHtml([cv.toDataURL('image/jpeg', 0.95)], color);
          landscape = imgDims && imgDims.w > imgDims.h && typeof ps === 'string';
        }
        progress.textContent = 'Printerə göndərilir...';
        await api('print:html', { html, printer, width: 'A4', pageSize: ps, copies: c.c, color, landscape, margins: 'none' });
        progress.textContent = '';
        return printer;
      }

      async function submit(mode) {
        if (!svc) return toast('Xidmət seçin', 'err');
        const c = calc();
        const needsPrint = mode !== 'record' && file && !file.unsupported && ['print', 'photo', 'copy'].includes(svc.type);
        try {
          let printed = false;
          if (needsPrint) { await doPrint(); printed = true; }
          const job = await api('print:createJob', { service_id: svc.id, customer: customer.value, file_name: fileName.value, pages: c.p, copies: c.c, color, paper_size: paper.value, printer: printerSel.value });
          if (printed) await api('print:markPrinted', { id: job.id, printer: printerSel.value || null });
          if (mode === 'pay' && App.can('sales')) {
            await App.payment({ title: 'Çap xidməti – ödəniş', subtotal: job.total, lines: [{ name: `${svc.name} (${c.p} × ${c.c})`, qty: 1, total: job.total }], checkout: { source: 'print', print_job_ids: [job.id] }, customer: customer.value });
          } else toast('Çap sifarişi qeyd edildi' + (printed ? ' və çap olundu' : ''), 'ok');
          file = null; pdf = null; fileName.value = ''; fileInfo.textContent = ''; customer.value = ''; pages.value = 1; copies.value = 1; rFrom.value = ''; rTo.value = '';
          update(); loadHistory();
        } catch (e) { progress.textContent = ''; toast(e.message, 'err'); }
      }

      renderSvc(); update();
      if (svc) { color = !!svc.color; paper.value = svc.paper_size; renderColor(); }

      const left = h('div', { class: 'col' },
        h('div', { class: 'panel' }, h('h3', null, 'Xidmət növü'), services.length ? svcGrid : h('div', { class: 'empty' }, 'Xidmət yoxdur. Parametrlər → Çap xidmətləri')),
        h('div', { class: 'panel col' },
          h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: pickFile }, App.ic('file'), 'Fayl seç (PDF / şəkil)'), fileInfo),
          h('div', { class: 'grid2' },
            h('label', { class: 'f' }, h('span', null, 'Müştərinin adı'), customer),
            h('label', { class: 'f' }, h('span', null, 'Fayl adı'), fileName),
            h('label', { class: 'f' }, h('span', null, 'Səhifə sayı'), pages),
            h('label', { class: 'f' }, h('span', null, 'Nüsxə sayı'), copies),
            h('label', { class: 'f' }, h('span', null, 'Səhifə aralığı (PDF)'), h('div', { class: 'row' }, rFrom, rTo)),
            h('label', { class: 'f' }, h('span', null, 'Kağız ölçüsü'), paper),
            h('label', { class: 'f' }, h('span', null, 'Rəng'), colorSeg),
            h('label', { class: 'f' }, h('span', null, 'Printer'), printerSel)),
          total, progress,
          h('div', { class: 'btn-group' },
            h('button', { class: 'btn success lg grow', onclick: () => submit('pay') }, App.ic('printer'), 'Çap et və ödə'),
            h('button', { class: 'btn lg', onclick: () => submit('later') }, 'Çap et, sonra ödə'),
            h('button', { class: 'btn lg', onclick: () => submit('record'), title: 'Çap etmədən (skan, xidmət) qeyd et' }, 'Yalnız qeyd'))));

      let rng = App.range('today');
      let statusF = '';
      const hist = h('div');
      const right = h('div', { class: 'panel' }, h('h3', null, 'Çap tarixçəsi'),
        h('div', { class: 'toolbar' }, App.rangePicker(rng, r => { rng = r; loadHistory(); }),
          h('select', { onchange: e => { statusF = e.target.value; loadHistory(); } }, h('option', { value: '' }, 'Hamısı'), Object.entries(PAY).map(([k, v]) => h('option', { value: k }, v[0])))),
        hist);
      async function loadHistory() {
        const list = await api('print:jobs', { from: rng.from, to: rng.to, status: statusF || undefined });
        const sum = list.filter(j => j.payment_status === 'paid').reduce((a, j) => a + j.total, 0);
        hist.innerHTML = '';
        hist.append(App.table([
          { label: 'Vaxt', render: r => App.fmtDT(r.created_at) },
          { label: 'Müştəri', render: r => r.customer || '-' },
          { label: 'Xidmət / fayl', render: r => h('div', null, r.service_name, h('div', { class: 'muted', style: { fontSize: '12px' } }, (r.file_name || '') + ` · ${r.paper_size} · ${r.color ? 'rəngli' : 'ağ-qara'}`)) },
          { label: 'Səh×Nüs', num: true, render: r => `${r.pages}×${r.copies}` },
          { label: 'Məbləğ', num: true, render: r => money(r.total) },
          { label: 'Status', render: r => h('span', { class: 'pill ' + PAY[r.payment_status][1] }, PAY[r.payment_status][0]) },
          { label: '', render: r => r.payment_status === 'unpaid' ? h('div', { class: 'row' },
            App.can('sales') ? h('button', { class: 'btn sm success', onclick: async () => { await App.payment({ title: 'Çap xidməti – ödəniş', subtotal: r.total, lines: [{ name: r.service_name, qty: 1, total: r.total }], checkout: { source: 'print', print_job_ids: [r.id] }, customer: r.customer }); loadHistory(); } }, 'Ödə') : null,
            h('button', { class: 'btn sm', onclick: async () => { if (await App.confirm('Çap sifarişi ləğv edilsin?')) { await App.run('print:cancelJob', { id: r.id }, 'Ləğv edildi'); loadHistory(); } } }, 'Ləğv')) : (r.receipt_no ? h('span', { class: 'muted' }, r.receipt_no) : '') }
        ], list, { maxHeight: 'calc(100vh - 260px)', foot: [{ v: 'Ödənilmiş cəmi', span: 4 }, { v: money(sum), num: true }, '', ''] }));
      }
      loadHistory();
      el.append(h('div', { class: 'split' }, left, right));
      return {};
    }
  });
})();
