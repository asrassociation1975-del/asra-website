/* U.S. Insurance Department Contacts: signed in members search, sort, select and download every state, district and territory insurance department. */
(function () {
  var A = window.ASRAAuth, $ = function (i) { return document.getElementById(i); };
  var host = $('dcRes'); if (!host) return;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var rows = [], shown = [], sel = {}, open = {}, sortKey = 'state', sortDir = 1, started = false;
  var COLS = [['state', 'State'], ['department', 'Department'], ['commissioner', 'Commissioner'], ['zone', 'Zone'], ['phone', 'Phone']];
  function safeUrl(u) { u = String(u || '').trim(); return /^https?:\/\//i.test(u) ? u : ''; }
  function fmt(d) { if (!d) return ''; var x = new Date(d + 'T12:00:00Z'); return isNaN(x) ? d : x.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }); }
  function dept(r) { return r.department || ''; }
  function addrText(r) { return (r.addresses || []).map(function (a) { return [a.label, a.name, a.text].filter(Boolean).join(' ') }).join(' '); }
  function blob(r) { return [r.state, r.code, r.kind, dept(r), r.commissioner, r.title, r.zone, r.zoneRole, r.phone, r.fax, addrText(r)].join(' ').toLowerCase(); }
  function val(r, k) { return String(k === 'department' ? dept(r) : r[k] || '').toLowerCase(); }
  function mail(r, i) { var a = (r.addresses || [])[i]; return a ? a.text : ''; }
  function extra(r) { return (r.addresses || []).slice(2).map(function (a) { return (a.label ? a.label + ': ' : '') + a.text; }).join(' | '); }

  function csvCell(v) { v = String(v == null ? '' : v).replace(/\r?\n/g, ' '); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function download() {
    var pick = shown.filter(function (r) { return sel[r.code]; }), list = pick.length ? pick : shown;
    var head = ['State', 'Code', 'Type', 'Department', 'Commissioner', 'Title', 'Zone', 'Zone role', 'Phone', 'Fax', 'Website', 'Street address', 'Mailing address', 'Additional addresses', 'Consumer complaint link', 'Careers link', 'NAIC page', 'Commissioner biography'];
    var out = [head.map(csvCell).join(',')];
    list.forEach(function (r) { out.push([r.state, r.code, r.kind, dept(r), r.commissioner, r.title, r.zone, r.zoneRole, r.phone, r.fax, r.website, mail(r, 0), mail(r, 1), extra(r), r.complaintUrl, r.careersUrl, r.sourceUrl, r.bio].map(csvCell).join(',')); });
    var blobOut = new Blob(['﻿' + out.join('\r\n')], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blobOut); a.download = 'ASRA US Insurance Department Contacts ' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function link(url, text, cls) { var u = safeUrl(url); if (!u) return el('span', 'dc-none', 'Not listed'); var a = el('a', cls || '', text); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; }
  function phoneEl(p) { if (!p) return el('span', 'dc-none', 'Not listed'); var a = el('a', '', p); a.href = 'tel:' + p.replace(/[^\d+]/g, ''); return a; }

  function detail(r) {
    var d = el('div', 'dc-detail');
    var g = el('div', 'dc-dgrid');
    var c1 = el('div'); c1.appendChild(el('h4', '', 'Addresses'));
    if (!(r.addresses || []).length) c1.appendChild(el('p', 'dc-none', 'Not listed'));
    (r.addresses || []).forEach(function (a) { var p = el('p', 'dc-addr'); if (a.label) p.appendChild(el('strong', '', a.label)); if (a.name) p.appendChild(el('span', '', a.name)); p.appendChild(el('span', '', a.text)); c1.appendChild(p); });
    var c2 = el('div'); c2.appendChild(el('h4', '', 'More ways to reach them'));
    var ul = el('ul', 'dc-ul');
    function li(label, node) { var l = el('li'); l.appendChild(el('strong', '', label + ' ')); l.appendChild(node); ul.appendChild(l); }
    li('Phone', phoneEl(r.phone)); li('Fax', r.fax ? el('span', '', r.fax) : el('span', 'dc-none', 'Not listed'));
    li('Website', link(r.website, 'Department website')); li('Consumer complaints', link(r.complaintUrl, 'File a complaint'));
    li('Careers', link(r.careersUrl, 'Open positions')); li('NAIC page', link(r.sourceUrl, 'See on the NAIC site'));
    c2.appendChild(ul); g.appendChild(c1); g.appendChild(c2); d.appendChild(g);
    var bt = el('div'); bt.appendChild(el('h4', '', 'About the commissioner'));
    var paras = String(r.bio || '').split(/\n{2,}/).filter(Boolean);
    if (!paras.length) bt.appendChild(el('p', 'dc-none', 'No biography listed'));
    paras.forEach(function (t) { bt.appendChild(el('p', '', t)); });
    d.appendChild(bt); return d;
  }

  function render() {
    var q = $('dcQ').value.trim().toLowerCase().split(/\s+/).filter(Boolean), z = $('dcZone').value, k = $('dcKind').value;
    shown = rows.filter(function (r) { var b = r._b; return q.every(function (w) { return b.indexOf(w) > -1; }) && (!z || r.zone === z) && (!k || r.kind === k); });
    shown.sort(function (a, b) { var x = val(a, sortKey), y = val(b, sortKey); if (sortKey === 'phone') { x = x.replace(/\D/g, ''); y = y.replace(/\D/g, ''); } var c = x < y ? -1 : x > y ? 1 : 0; return (c || (a.state < b.state ? -1 : 1)) * (c ? sortDir : 1); });
    var picked = shown.filter(function (r) { return sel[r.code]; }).length;
    $('dcCount').textContent = shown.length + ' of ' + rows.length + ' shown' + (picked ? ', ' + picked + ' selected' : '');
    $('dcDl').textContent = 'Download CSV (' + (picked || shown.length) + (picked ? ' selected' : ' shown') + ')';
    $('dcDl').disabled = !shown.length;
    $('dcSel').textContent = picked === shown.length && picked ? 'Clear selection' : 'Select all shown';
    host.innerHTML = '';
    if (!shown.length) { host.appendChild(el('p', 'hint', 'No departments match. Try fewer words or clear a filter.')); return; }
    var tbl = el('table', 'dc-table'), cap = el('caption', '', 'U.S. insurance departments'); cap.className = 'dc-sr'; tbl.appendChild(cap);
    var thead = el('thead'), hr = el('tr'), th0 = el('th'); th0.className = 'dc-chk'; var all = document.createElement('input'); all.type = 'checkbox'; all.setAttribute('aria-label', 'Select all shown'); all.checked = picked === shown.length && picked > 0;
    all.onchange = function () { shown.forEach(function (r) { if (all.checked) sel[r.code] = 1; else delete sel[r.code]; }); render(); }; th0.appendChild(all); hr.appendChild(th0);
    COLS.forEach(function (c) {
      var th = el('th'); th.setAttribute('scope', 'col'); th.setAttribute('aria-sort', sortKey === c[0] ? (sortDir > 0 ? 'ascending' : 'descending') : 'none');
      var b = el('button', 'dc-sort' + (sortKey === c[0] ? ' on' : ''), c[1] + (sortKey === c[0] ? (sortDir > 0 ? ' ▲' : ' ▼') : '')); b.type = 'button';
      b.onclick = function () { if (sortKey === c[0]) sortDir = -sortDir; else { sortKey = c[0]; sortDir = 1; } $('dcSort').value = sortKey; render(); }; th.appendChild(b); hr.appendChild(th);
    });
    ['Website', 'Consumer complaints', 'Details'].forEach(function (t) { var th = el('th', '', t); th.setAttribute('scope', 'col'); hr.appendChild(th); });
    thead.appendChild(hr); tbl.appendChild(thead);
    var tb = el('tbody');
    shown.forEach(function (r) {
      var tr = el('tr' + '', open[r.code] ? 'dc-open' : ''), id = 'dcd-' + r.code;
      function td(label, cls) { var c = el('td', cls || ''); c.setAttribute('data-label', label); tr.appendChild(c); return c; }
      var c0 = td('Select', 'dc-chk'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!sel[r.code]; cb.setAttribute('aria-label', 'Select ' + r.state);
      cb.onchange = function () { if (cb.checked) sel[r.code] = 1; else delete sel[r.code]; render(); }; c0.appendChild(cb);
      var c1 = td('State'); c1.appendChild(el('strong', '', r.state)); c1.appendChild(el('span', 'dc-sub', r.code + (r.kind !== 'State' ? ' · ' + r.kind : '')));
      var c2 = td('Department'); c2.appendChild(dept(r) ? document.createTextNode(dept(r)) : el('span', 'dc-none', 'Name not listed by the NAIC'));
      var c3 = td('Commissioner'); c3.appendChild(el('strong', '', r.commissioner || 'Not listed')); if (r.title) c3.appendChild(el('span', 'dc-sub', r.title));
      var c4 = td('Zone'); c4.appendChild(r.zone ? document.createTextNode(r.zone) : el('span', 'dc-none', 'Not listed')); if (r.zoneRole) c4.appendChild(el('span', 'dc-sub', 'Zone ' + r.zoneRole.toLowerCase()));
      var c5 = td('Phone'); c5.appendChild(phoneEl(r.phone));
      var c6 = td('Website'); c6.appendChild(link(r.website, 'Website'));
      var c7 = td('Consumer complaints'); c7.appendChild(link(r.complaintUrl, 'File a complaint'));
      var c8 = td('Details'), bt = el('button', 'btn line dc-more', open[r.code] ? 'Hide' : 'Show'); bt.type = 'button'; bt.setAttribute('aria-expanded', open[r.code] ? 'true' : 'false'); bt.setAttribute('aria-controls', id);
      bt.onclick = function () { if (open[r.code]) delete open[r.code]; else open[r.code] = 1; render(); setTimeout(function () { var b = document.querySelector('[aria-controls="' + id + '"]'); if (b) b.focus(); }, 0); }; c8.appendChild(bt);
      tb.appendChild(tr);
      if (open[r.code]) { var dr = el('tr', 'dc-drow'), dc = el('td'); dc.colSpan = 9; dc.id = id; dc.appendChild(detail(r)); dr.appendChild(dc); tb.appendChild(dr); }
    });
    tbl.appendChild(tb); host.appendChild(tbl);
  }

  function setup() {
    var zones = {}, kinds = {};
    rows.forEach(function (r) { r._b = blob(r); if (r.zone) zones[r.zone] = 1; if (r.kind) kinds[r.kind] = 1; });
    var zs = $('dcZone'); zs.innerHTML = ''; var o = el('option', '', 'All zones'); o.value = ''; zs.appendChild(o);
    Object.keys(zones).sort().forEach(function (z) { var x = el('option', '', z + ' Zone'); x.value = z; zs.appendChild(x); });
    var ks = $('dcKind'); ks.innerHTML = ''; o = el('option', '', 'All jurisdictions'); o.value = ''; ks.appendChild(o);
    var KL = { 'State': 'States', 'District': 'District of Columbia', 'Territory': 'Territories' };
    Object.keys(kinds).sort(function (a, b) { return (KL[a] || a) < (KL[b] || b) ? -1 : 1; }).forEach(function (k) { var x = el('option', '', KL[k] || k); x.value = k; ks.appendChild(x); });
    var ss = $('dcSort'); ss.innerHTML = ''; COLS.forEach(function (c) { var x = el('option', '', c[1]); x.value = c[0]; ss.appendChild(x); }); ss.value = sortKey;
  }

  function start() {
    if (!A || !A.configured || !A.user) { host.innerHTML = ''; host.appendChild(el('p', '', 'Please sign in to use the U.S. Insurance Department Contacts tool.')); $('dcCount').textContent = ''; $('dcTools').hidden = true; return; }
    if (started) return; started = true; $('dcTools').hidden = false;
    host.innerHTML = ''; host.appendChild(el('p', 'hint', 'Loading the contacts...'));
    A.client.from('insurance_departments').select('data,updated,checked').eq('id', 1).maybeSingle().then(function (r) {
      if (r.error || !r.data) { started = false; host.innerHTML = ''; host.appendChild(el('p', 'hint', 'The contacts could not be loaded. ' + ((r.error && r.error.message) || 'Try again in a moment.'))); return; }
      rows = r.data.data || []; setup();
      $('dcAsof').textContent = 'Source: National Association of Insurance Commissioners (NAIC). Contacts last changed ' + fmt(r.data.updated) + ' and checked for changes ' + fmt(String(r.data.checked).slice(0, 10)) + '. They refresh automatically each month.';
      render();
    });
  }
  $('dcQ').addEventListener('input', render); $('dcZone').addEventListener('change', render); $('dcKind').addEventListener('change', render);
  $('dcSort').addEventListener('change', function () { sortKey = this.value; sortDir = 1; render(); });
  $('dcClear').addEventListener('click', function () { $('dcQ').value = ''; $('dcZone').value = ''; $('dcKind').value = ''; sel = {}; render(); });
  $('dcDl').addEventListener('click', download); $('dcPrint').addEventListener('click', function () { window.print(); });
  $('dcSel').addEventListener('click', function () { var all = shown.length && shown.every(function (r) { return sel[r.code]; }); shown.forEach(function (r) { if (all) delete sel[r.code]; else sel[r.code] = 1; }); render(); });
  $('dcOpenAll').addEventListener('click', function () { var all = shown.length && shown.every(function (r) { return open[r.code]; }); shown.forEach(function (r) { if (all) delete open[r.code]; else open[r.code] = 1; }); $('dcOpenAll').textContent = all ? 'Show all details' : 'Hide all details'; render(); });
  if (A) A.onChange(function () { start(); }); else start();
})();
