/* API çağırışı, modal pəncərələr, bildirişlər, cədvəllər, barkod skaneri */
(function () {
  const App = window.App;
  const { h, ic, money } = App;

  /* ------------ API ------------ */
  async function api(name, args) {
    const r = await window.ispos.invoke(name, args);
    if (!r.ok) {
      const e = new Error(r.error);
      e.code = r.code;
      if (r.code === 'AUTH' && name !== 'auth:login' && App.onAuthLost) App.onAuthLost();
      throw e;
    }
    return r.data;
  }
  /** Xəta olduqda bildiriş göstərir və null qaytarır */
  async function run(name, args, okMsg) {
    try {
      const d = await api(name, args);
      if (okMsg) toast(okMsg, 'ok');
      return d;
    } catch (e) {
      toast(e.message, 'err');
      if (e.code === 'NO_SHIFT' && App.can('cash')) App.offerOpenShift();
      return null;
    }
  }

  /* ------------ Toast ------------ */
  function toast(msg, type = 'info', ms) {
    let box = document.getElementById('toasts');
    if (!box) { box = h('div', { id: 'toasts' }); document.body.appendChild(box); }
    const t = h('div', { class: 'toast ' + type }, msg);
    t.onclick = () => t.remove();
    box.appendChild(t);
    setTimeout(() => t.remove(), ms || (type === 'err' ? 6000 : 3000));
  }

  /* ------------ Modal ------------ */
  const stack = [];
  function modal({ title, body, buttons, size, onClose, closable = true, initialFocus }) {
    const bodyEl = h('div', { class: 'modal-b' });
    if (body) App.append(bodyEl, [body]);
    const foot = h('div', { class: 'modal-f' });
    const box = h('div', { class: 'modal ' + (size || '') },
      h('div', { class: 'modal-h' }, h('h2', null, title || ''), closable ? h('button', { class: 'x', title: 'Bağla (Esc)', onclick: () => close() }, '×') : null),
      bodyEl, foot);
    const bg = h('div', { class: 'modal-bg' }, box);
    let closed = false;
    const m = { el: box, body: bodyEl, foot, bg, close, setButtons };
    function close(val) {
      if (closed) return;
      closed = true;
      bg.remove();
      const i = stack.indexOf(m);
      if (i >= 0) stack.splice(i, 1);
      if (onClose) onClose(val);
    }
    function setButtons(btns) {
      foot.innerHTML = '';
      (btns || []).forEach(b => {
        if (!b) return;
        const el = h('button', { class: 'btn ' + (b.cls || ''), type: 'button' }, b.icon ? ic(b.icon) : null, b.text);
        el.onclick = async () => {
          if (b.onClick) {
            el.disabled = true;
            try {
              const r = await b.onClick(m, el);
              if (r !== false && b.close !== false) close(r);
            } finally { el.disabled = false; }
          } else close();
        };
        if (b.id) el.id = b.id;
        foot.appendChild(el);
        b.el = el;
      });
      foot.classList.toggle('hidden', !foot.children.length);
    }
    setButtons(buttons);
    m.closable = closable;
    bg.addEventListener('mousedown', e => { if (e.target === bg && closable && !body?.dataset?.noOutside) { /* çöldən klik bağlamır – təsadüfi bağlanmanın qarşısını alır */ } });
    document.body.appendChild(bg);
    stack.push(m);
    setTimeout(() => {
      const f = initialFocus ? box.querySelector(initialFocus) : box.querySelector('input:not([type=checkbox]):not([readonly]), select, textarea');
      if (f) { f.focus(); if (f.select) try { f.select(); } catch (_) { /* */ } }
    }, 30);
    return m;
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && stack.length) {
      const m = stack[stack.length - 1];
      if (m.closable) { e.preventDefault(); m.close(); }
    }
  });
  function topModal() { return stack[stack.length - 1] || null; }

  function confirmBox(message, { title = 'Təsdiq', ok = 'Bəli', cancel = 'Xeyr', danger = false, detail } = {}) {
    return new Promise(resolve => {
      modal({
        title, size: 'narrow',
        body: h('div', null, h('div', { style: { fontSize: '16px' } }, message), detail ? h('div', { class: 'muted mt' }, detail) : null),
        buttons: [{ text: cancel, onClick: () => false, close: true }, { text: ok, cls: danger ? 'danger' : 'primary', onClick: () => true }],
        onClose: v => resolve(v === true)
      });
    });
  }

  /** Sadə forma modalı. fields: [{name,label,type,value,options,required,placeholder,span}] */
  function formModal({ title, fields, submit = 'Yadda saxla', size, onSubmit, extra }) {
    return new Promise(resolve => {
      const els = {};
      const grid = h('div', { class: 'grid2' });
      for (const f of fields) {
        let input;
        if (f.type === 'select') {
          input = h('select', null, (f.options || []).map(o => h('option', { value: o.value, selected: String(o.value) === String(f.value ?? '') }, o.label)));
        } else if (f.type === 'textarea') {
          input = h('textarea', { placeholder: f.placeholder || '' }, f.value || '');
        } else if (f.type === 'checkbox') {
          input = h('input', { type: 'checkbox', checked: !!f.value });
          els[f.name] = input;
          grid.appendChild(h('label', { class: 'check ' + (f.span ? 'spanall' : '') }, input, f.label));
          continue;
        } else {
          input = h('input', { type: f.type === 'money' ? 'text' : (f.type || 'text'), value: f.type === 'money' ? App.qInput(f.value) : (f.value ?? ''), placeholder: f.placeholder || (f.type === 'money' ? '0.00' : ''), inputmode: f.type === 'money' || f.type === 'number' ? 'decimal' : null, min: f.min, step: f.step });
        }
        els[f.name] = input;
        grid.appendChild(h('label', { class: 'f ' + (f.span ? 'spanall' : '') }, h('span', null, f.label + (f.required ? ' *' : '')), input, f.hint ? h('small', { class: 'muted' }, f.hint) : null));
      }
      const body = h('div', null, grid, extra || null);
      const read = () => {
        const out = {};
        for (const f of fields) {
          const el = els[f.name];
          if (f.type === 'checkbox') out[f.name] = el.checked;
          else if (f.type === 'money') {
            const q = App.toQ(el.value);
            if (Number.isNaN(q)) throw new Error(f.label + ': düzgün məbləğ daxil edin');
            out[f.name] = q;
          } else if (f.type === 'number') out[f.name] = el.value === '' ? '' : Number(String(el.value).replace(',', '.'));
          else out[f.name] = el.value;
          if (f.required && (out[f.name] === '' || out[f.name] === null)) throw new Error(f.label + ' doldurulmalıdır');
        }
        return out;
      };
      const m = modal({
        title, body, size,
        buttons: [{ text: 'İmtina' }, {
          text: submit, cls: 'primary', icon: 'check', onClick: async () => {
            let v;
            try { v = read(); } catch (e) { toast(e.message, 'err'); return false; }
            if (onSubmit) {
              try { const r = await onSubmit(v); return r === undefined ? v : r; } catch (e) { toast(e.message, 'err'); return false; }
            }
            return v;
          }
        }],
        onClose: v => resolve(v === undefined ? null : v)
      });
      body.addEventListener('keydown', e => {
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); m.foot.querySelector('.btn.primary').click(); }
      });
    });
  }

  /* ------------ Cədvəl ------------ */
  /** columns: [{key,label,num,render(row),width,cls}] */
  function table(columns, rows, { onRow, empty = 'Məlumat yoxdur', foot, rowClass, maxHeight } = {}) {
    const tbl = h('table', { class: 'tbl' },
      h('thead', null, h('tr', null, columns.map(c => h('th', { class: c.num ? 'num' : '', style: c.width ? { width: c.width } : null }, c.label)))),
      h('tbody', null, rows.length ? rows.map(r => {
        const tr = h('tr', { class: (onRow ? 'click ' : '') + (rowClass ? rowClass(r) || '' : '') },
          columns.map(c => {
            const v = c.render ? c.render(r) : r[c.key];
            return h('td', { class: (c.num ? 'num ' : '') + (c.cls || '') }, v instanceof Node ? v : (v === null || v === undefined ? '' : String(v)));
          }));
        if (onRow) tr.onclick = (e) => { if (!e.target.closest('button')) onRow(r); };
        return tr;
      }) : h('tr', null, h('td', { colspan: columns.length, class: 'empty' }, empty))),
      foot ? h('tfoot', null, h('tr', null, foot.map(f => h('td', { class: f && f.num ? 'num' : '', colspan: f && f.span ? f.span : null }, f ? (f.v !== undefined ? f.v : f) : '')))) : null);
    return h('div', { class: 'tbl-wrap', style: maxHeight ? { maxHeight } : null }, tbl);
  }

  function stat(label, value, color, sub) {
    return h('div', { class: 'stat bg-' + (color || 'blue') }, h('div', { class: 'l' }, label), h('div', { class: 'v' }, value), sub ? h('div', { class: 's' }, sub) : null);
  }

  function seg(options, value, onChange) {
    const el = h('div', { class: 'seg' });
    const render = (v) => {
      el.innerHTML = '';
      options.forEach(o => el.appendChild(h('button', { type: 'button', class: o.value === v ? 'on' : '', onclick: () => { render(o.value); onChange(o.value); } }, o.label)));
    };
    render(value);
    return el;
  }

  function tabs(list, value, onChange) {
    const el = h('div', { class: 'tabs' });
    const render = v => {
      el.innerHTML = '';
      list.filter(Boolean).forEach(t => el.appendChild(h('button', { class: t.value === v ? 'on' : '', onclick: () => { render(t.value); onChange(t.value); } }, t.label)));
    };
    render(value);
    return el;
  }

  /** Tarix aralığı seçimi */
  function rangePicker(initial, onChange) {
    let cur = { ...initial };
    const fromEl = h('input', { type: 'date', value: App.isoDate(cur.from) });
    const toEl = h('input', { type: 'date', value: App.isoDate(App.addDays(cur.to, -1)) });
    const emit = () => onChange({ ...cur });
    const set = (r) => { cur = r; fromEl.value = App.isoDate(r.from); toEl.value = App.isoDate(App.addDays(r.to, -1)); emit(); };
    fromEl.onchange = toEl.onchange = () => {
      if (!fromEl.value || !toEl.value) return;
      const from = App.parseISODate(fromEl.value);
      const to = App.addDays(App.parseISODate(toEl.value), 1);
      if (to <= from) { toast('Tarix aralığı yanlışdır', 'err'); return; }
      cur = { from, to }; emit();
    };
    const presets = [['today', 'Bu gün'], ['yesterday', 'Dünən'], ['week', 'Bu həftə'], ['month', 'Bu ay'], ['lastmonth', 'Keçən ay']];
    return h('div', { class: 'row wrap' },
      presets.map(([k, l]) => h('button', { class: 'btn sm', onclick: () => set(App.range(k)) }, l)),
      fromEl, h('span', { class: 'muted' }, '—'), toEl);
  }

  function moneyInput(q, attrs) {
    return h('input', Object.assign({ type: 'text', inputmode: 'decimal', value: q === undefined ? '' : App.qInput(q), placeholder: '0.00' }, attrs || {}));
  }

  /* ------------ Barkod skaneri ------------
     Skanerlər klaviatura kimi işləyir: simvollar çox sürətlə gəlir və Enter ilə bitir.
     Fokus input-da deyilsə, kod aktiv səhifənin onBarcode funksiyasına ötürülür. */
  let buf = ''; let last = 0;
  document.addEventListener('keydown', e => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { buf = ''; return; }
    const t = Date.now();
    if (t - last > 80) buf = '';
    last = t;
    if (e.key === 'Enter') {
      if (buf.length >= 3) {
        e.preventDefault();
        const code = buf; buf = '';
        const handler = (topModal() && topModal().onBarcode) || (App.currentPage && App.currentPage.onBarcode);
        if (handler) handler(code);
        else toast('Barkod: ' + code + ' – bu səhifədə istifadə olunmur', 'info');
      }
      buf = '';
      return;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.altKey) buf += e.key;
  });

  function imgUrl(name) { return name ? App.imageBase + encodeURIComponent(name) : ''; }

  Object.assign(App, { api, run, toast, modal, confirm: confirmBox, formModal, table, stat, seg, tabs, rangePicker, moneyInput, topModal, imgUrl, money });
})();
