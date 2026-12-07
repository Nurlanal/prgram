/* Köməkçi funksiyalar: DOM, format, tarix */
(function () {
  const App = window.App = window.App || {};
  /** Səhifə qeydiyyatı */
  App.pages = {};
  App.page = function (id, def) { App.pages[id] = def; };

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else if (k === 'value') el.value = v;
        else if (k === 'checked') el.checked = !!v;
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      }
    }
    append(el, children);
    return el;
  }
  function append(el, children) {
    for (const c of children.flat(Infinity)) {
      if (c === null || c === undefined || c === false) continue;
      el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  function ic(name, size) { const s = document.createElement('span'); s.className = 'icw'; s.style.display = 'inline-flex'; s.innerHTML = Icons.icon(name, size); return s; }
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  /** qəpik → "12.50" */
  function money(q) {
    const n = Math.round(Number(q) || 0);
    const a = Math.abs(n);
    const int = String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return (n < 0 ? '-' : '') + int + '.' + String(a % 100).padStart(2, '0');
  }
  function azn(q) { return money(q) + ' AZN'; }
  /** "12,50" / "12.5" → 1250 qəpik. Yanlış dəyər → NaN */
  function toQ(v) {
    if (typeof v === 'number') return Math.round(v * 100);
    const s = String(v === null || v === undefined ? '' : v).replace(/\s/g, '').replace(',', '.');
    if (s === '') return 0;
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    const n = Number(s);
    return Number.isFinite(n) ? Math.round(n * 100) : NaN;
  }
  function qInput(q) { return q === null || q === undefined ? '' : (Math.round(q) / 100).toFixed(2); }
  function qty(v) { return Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000); }

  const pad = n => String(n).padStart(2, '0');
  function fmtDate(ts) { if (!ts) return '-'; const d = new Date(ts); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; }
  function fmtTime(ts, sec) { if (!ts) return '-'; const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}${sec ? ':' + pad(d.getSeconds()) : ''}`; }
  function fmtDT(ts) { return ts ? fmtDate(ts) + ' ' + fmtTime(ts) : '-'; }
  function fmtDur(ms) {
    ms = Math.max(0, ms || 0);
    const s = Math.floor(ms / 1000);
    return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  }
  function fmtMin(ms) {
    const m = Math.round((ms || 0) / 60000);
    const hh = Math.floor(m / 60);
    return (hh ? hh + ' saat ' : '') + (m % 60) + ' dəq';
  }
  function isoDate(ts) { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function parseISODate(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1).getTime(); }
  function startOfDay(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function addDays(ts, n) { const d = new Date(ts); d.setDate(d.getDate() + n); return d.getTime(); }

  /** Tarix aralıqları: today, yesterday, week, month, lastmonth, year */
  function range(preset) {
    const today = startOfDay(Date.now());
    const d = new Date(today);
    switch (preset) {
      case 'yesterday': return { from: addDays(today, -1), to: today };
      case 'week': { const dow = (d.getDay() + 6) % 7; const from = addDays(today, -dow); return { from, to: addDays(from, 7) }; }
      case 'month': { const from = new Date(d.getFullYear(), d.getMonth(), 1).getTime(); return { from, to: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() }; }
      case 'lastmonth': { const from = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(); return { from, to: new Date(d.getFullYear(), d.getMonth(), 1).getTime() }; }
      case 'year': return { from: new Date(d.getFullYear(), 0, 1).getTime(), to: new Date(d.getFullYear() + 1, 0, 1).getTime() };
      default: return { from: today, to: addDays(today, 1) };
    }
  }

  function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

  Object.assign(App, { h, append, ic, esc, money, azn, toQ, qInput, qty, fmtDate, fmtTime, fmtDT, fmtDur, fmtMin, isoDate, parseISODate, startOfDay, addDays, range, debounce, pad });
})();
