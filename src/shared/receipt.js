'use strict';
/**
 * Qəbz, masa hesabı, mətbəx çeki və kassa hesabatı üçün HTML şablonları.
 * 58 mm, 80 mm termal və A4 printerlər üçün eyni şablon, fərqli eni ilə.
 */
const KIND_NAMES = { ps: 'PlayStation', menu: 'Menyu', accessory: 'Aksesuar', print: 'Çap xidməti', other: 'Digər' };
const METHOD_NAMES = { cash: 'Nağd', card: 'Kart', mixed: 'Qarışıq (nağd + kart)' };

function esc(s) {
  return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function m(q) {
  const n = Math.round(Number(q) || 0);
  const a = Math.abs(n);
  return (n < 0 ? '-' : '') + Math.floor(a / 100) + '.' + String(a % 100).padStart(2, '0');
}
function qty(v) { return Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000); }
function dt(ts) {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function page(width, body, title) {
  const w = width === '58' ? '48mm' : width === '80' ? '72mm' : '180mm';
  const fs = width === '58' ? '11px' : width === '80' ? '12.5px' : '13px';
  const pageCss = width === 'A4' ? '@page { size: A4; margin: 15mm; }' : `@page { size: ${width}mm auto; margin: 0; }`;
  return `<!DOCTYPE html><html lang="az"><head><meta charset="utf-8"><title>${esc(title || 'Qəbz')}</title><style>
${pageCss}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #fff; color: #000; }
body { width: ${w}; margin: 0 auto; padding: ${width === 'A4' ? '0' : '2mm 0 6mm'}; font-family: Arial, "Segoe UI", Tahoma, sans-serif; font-size: ${fs}; line-height: 1.3; }
.c { text-align: center; } .r { text-align: right; } .b { font-weight: bold; }
h1 { font-size: 1.45em; margin: 0 0 2px; text-align: center; }
.sm { font-size: .88em; }
.hr { border-top: 1px dashed #000; margin: 5px 0; }
.hr2 { border-top: 2px solid #000; margin: 5px 0; }
table { width: 100%; border-collapse: collapse; }
td, th { padding: 1px 0; vertical-align: top; }
th { text-align: left; border-bottom: 1px solid #000; font-size: .9em; }
.tot td { font-size: 1.3em; font-weight: bold; padding-top: 3px; }
.big { font-size: 1.35em; font-weight: bold; }
.box { border: 1px solid #000; padding: 4px; margin: 4px 0; }
</style></head><body>${body}</body></html>`;
}

function header(s, title) {
  return `<h1>${esc(s.business_name || 'İşPOS')}</h1>
${s.business_address ? `<div class="c sm">${esc(s.business_address)}</div>` : ''}
${s.business_phone ? `<div class="c sm">Tel: ${esc(s.business_phone)}</div>` : ''}
${s.business_tax_id ? `<div class="c sm">VÖEN: ${esc(s.business_tax_id)}</div>` : ''}
${title ? `<div class="hr"></div><div class="c b">${esc(title)}</div>` : ''}`;
}

function itemsTable(items, width) {
  if (width === '58') {
    return `<table>${items.map(i => `
      <tr><td colspan="2">${esc(i.name)}</td></tr>
      <tr><td class="sm">${qty(i.qty)} × ${m(i.unit_price)}</td><td class="r">${m(i.total)}</td></tr>`).join('')}</table>`;
  }
  return `<table><tr><th>Məhsul</th><th class="r">Say</th><th class="r">Qiymət</th><th class="r">Məbləğ</th></tr>
    ${items.map(i => `<tr><td>${esc(i.name)}</td><td class="r">${qty(i.qty)}</td><td class="r">${m(i.unit_price)}</td><td class="r">${m(i.total)}</td></tr>`).join('')}</table>`;
}

/** Satış qəbzi */
function saleReceipt(sale, s, opts = {}) {
  const width = opts.width || s.receipt_width || '80';
  const body = `${header(s, opts.copy ? 'SATIŞ QƏBZİ (SURƏT)' : 'SATIŞ QƏBZİ')}
<div class="hr"></div>
<table class="sm">
<tr><td>Qəbz №:</td><td class="r b">${esc(sale.receipt_no)}</td></tr>
<tr><td>Tarix:</td><td class="r">${dt(sale.created_at)}</td></tr>
${sale.table_name ? `<tr><td>Masa:</td><td class="r">${esc(sale.table_name)}</td></tr>` : ''}
${sale.customer ? `<tr><td>Müştəri:</td><td class="r">${esc(sale.customer)}</td></tr>` : ''}
${sale.user_name ? `<tr><td>Kassir:</td><td class="r">${esc(sale.user_name)}</td></tr>` : ''}
</table>
<div class="hr"></div>
${itemsTable(sale.items, width)}
<div class="hr"></div>
<table>
${sale.discount ? `<tr><td>Ara cəm:</td><td class="r">${m(sale.subtotal)}</td></tr><tr><td>Endirim:</td><td class="r">-${m(sale.discount)}</td></tr>` : ''}
<tr class="tot"><td>CƏMİ:</td><td class="r">${m(sale.total)} AZN</td></tr>
</table>
<div class="hr"></div>
<table class="sm">
<tr><td>Ödəniş növü:</td><td class="r b">${METHOD_NAMES[sale.payment_method] || esc(sale.payment_method)}</td></tr>
${sale.payment_method !== 'cash' && sale.card_amount ? `<tr><td>Kartla:</td><td class="r">${m(sale.card_amount)}</td></tr>` : ''}
${sale.payment_method === 'mixed' && sale.cash_amount ? `<tr><td>Nağd:</td><td class="r">${m(sale.cash_amount)}</td></tr>` : ''}
${sale.payment_method !== 'card' ? `<tr><td>Alınan nağd:</td><td class="r">${m(sale.received - (sale.payment_method === 'mixed' ? sale.card_amount : 0))}</td></tr>
<tr><td>Qaytarılan:</td><td class="r">${m(sale.change_amount)}</td></tr>` : ''}
</table>
${sale.status === 'void' ? `<div class="box c b">LƏĞV EDİLİB<br><span class="sm">${esc(sale.void_reason || '')}</span></div>` : ''}
<div class="hr"></div>
<div class="c sm">${esc(s.receipt_footer || '')}</div>
<div class="c sm">İşPOS</div>`;
  return page(width, body, 'Qəbz ' + sale.receipt_no);
}

/** Ödənişdən əvvəl masa hesabı */
function tableBill(bill, s, opts = {}) {
  const width = opts.width || s.receipt_width || '80';
  const total = bill.subtotal;
  const body = `${header(s, 'MASA HESABI')}
<div class="hr"></div>
<table class="sm">
<tr><td>Masa:</td><td class="r b">${esc(bill.table_name)}</td></tr>
<tr><td>Tarix:</td><td class="r">${dt(opts.time || Date.now())}</td></tr>
</table>
<div class="hr"></div>
${itemsTable(bill.lines, width)}
<div class="hr"></div>
<table><tr class="tot"><td>ÖDƏNİLƏCƏK:</td><td class="r">${m(total)} AZN</td></tr></table>
<div class="hr"></div>
<div class="c sm">Bu sənəd ödəniş qəbzi deyil</div>`;
  return page(width, body, 'Masa hesabı');
}

/** Mətbəx çeki */
function kitchenTicket(t, s, opts = {}) {
  const width = opts.width || s.kitchen_width || '80';
  const body = `<div class="c big">MƏTBƏX SİFARİŞİ</div>
<div class="hr2"></div>
<table>
<tr><td>Sifariş:</td><td class="r b">${esc(t.order_no)}</td></tr>
${t.table_name ? `<tr><td>Masa:</td><td class="r big">${esc(t.table_name)}</td></tr>` : ''}
${t.customer ? `<tr><td>Müştəri:</td><td class="r">${esc(t.customer)}</td></tr>` : ''}
<tr><td>Vaxt:</td><td class="r">${dt(t.time || Date.now())}</td></tr>
${t.user_name ? `<tr><td>Qəbul edən:</td><td class="r">${esc(t.user_name)}</td></tr>` : ''}
</table>
<div class="hr2"></div>
<table>${t.lines.map(l => `<tr><td class="big">${qty(l.qty)} ×</td><td class="big">${esc(l.name)}</td></tr>`).join('')}</table>
${t.note ? `<div class="hr"></div><div>Qeyd: ${esc(t.note)}</div>` : ''}
<div class="hr2"></div>`;
  return page(width, body, 'Mətbəx');
}

/** Kassa (növbə) hesabatı */
function shiftReport(sum, s, opts = {}) {
  const width = opts.width || s.receipt_width || '80';
  const sh = sum.shift;
  const row = (a, b, cls = '') => `<tr class="${cls}"><td>${a}</td><td class="r">${b}</td></tr>`;
  const body = `${header(s, sh.status === 'closed' ? 'KASSA BAĞLANIŞ HESABATI (Z)' : 'KASSA ARALIQ HESABATI (X)')}
<div class="hr"></div>
<table class="sm">
${row('Növbə №:', sh.id)}
${row('Açılıb:', dt(sh.opened_at))}
${row('Açan:', esc(sh.opened_by_name || '-'))}
${sh.closed_at ? row('Bağlanıb:', dt(sh.closed_at)) + row('Bağlayan:', esc(sh.closed_by_name || '-')) : row('Çap vaxtı:', dt(opts.time || Date.now()))}
</table>
<div class="hr"></div>
<table>
${row('Satış sayı:', sum.sales_count)}
${row('Ümumi satış:', m(sum.sales_total))}
${sum.discount_total ? row('Endirimlər:', m(sum.discount_total)) : ''}
${(sum.by_kind || []).map(k => row('&nbsp;&nbsp;' + (KIND_NAMES[k.kind] || k.kind) + ':', m(k.total))).join('')}
</table>
<div class="hr"></div>
<table>
${row('Açılış qalığı:', m(sum.opening))}
${row('Nağd satış:', m(sum.cash_sales))}
${row('Kartla satış:', m(sum.card_sales))}
${row('Kassaya əlavə:', m(sum.deposits))}
${row('Kassadan çıxarış:', m(sum.withdrawals))}
${row('Xərclər (nağd):', m(sum.expenses_cash))}
${sum.expenses_other ? row('Xərclər (kart/bank):', m(sum.expenses_other)) : ''}
${sum.refunds_cash || sum.refunds_card ? row('Geri qaytarma:', m(sum.refunds_cash + sum.refunds_card)) : ''}
</table>
<div class="hr2"></div>
<table>
${row('Kassada olmalı:', m(sum.expected_cash) + ' AZN', 'tot')}
${sh.status === 'closed' ? row('Sayılmış:', m(sh.counted_amount)) + row('Fərq:', m(sh.difference), 'b') : ''}
</table>
<div class="hr"></div>
<div class="c sm">İmza: ____________________</div>`;
  return page(width, body, 'Kassa hesabatı');
}

module.exports = { saleReceipt, tableBill, kitchenTicket, shiftReport, esc, m, dt, page, KIND_NAMES, METHOD_NAMES };
