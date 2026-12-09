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
    if (view === 'contacts') { downloadContacts(); return; }
    var pick = shown.filter(function (r) { return sel[r.code]; }), list = pick.length ? pick : shown;
    var head = ['State', 'Code', 'Type', 'Department', 'Commissioner', 'Title', 'Zone', 'Zone role', 'Phone', 'Fax', 'Website', 'Street address', 'Mailing address', 'Additional addresses', 'Consumer complaint link', 'Careers link', 'NAIC page', 'Commissioner biography'];
    var out = [head.map(csvCell).join(',')];
    list.forEach(function (r) { out.push([r.state, r.code, r.kind, dept(r), r.commissioner, r.title, r.zone, r.zoneRole, r.phone, r.fax, r.website, mail(r, 0), mail(r, 1), extra(r), r.complaintUrl || "", r.careersUrl, r.sourceUrl, r.bio].map(csvCell).join(',')); });
    var blobOut = new Blob(['﻿' + out.join('\r\n')], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blobOut); a.download = 'ASRA US Insurance Department Contacts ' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function link(url, text, cls) { var u = safeUrl(url); if (!u) return el('span', 'dc-none', 'Not listed'); var a = el('a', cls || '', text); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; }
  function complaintEl(r) { if (safeUrl(r.complaintUrl)) return link(r.complaintUrl, 'File a complaint'); var w = safeUrl(r.website); if (!w) return el('span', 'dc-none', 'No specific complaint page found'); var s = el('span', ''); s.appendChild(link(w, 'General department page')); s.appendChild(el('span', 'dc-sub', 'No specific complaint page found')); return s; }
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
    li('Website', link(r.website, 'Department website')); li('Consumer complaints', complaintEl(r));
    li('Careers', link(r.careersUrl, 'Open positions')); li('NAIC page', link(r.sourceUrl, 'See on the NAIC site'));
    c2.appendChild(ul); g.appendChild(c1); g.appendChild(c2); d.appendChild(g);
    var bt = el('div'); bt.appendChild(el('h4', '', 'About the commissioner'));
    var paras = String(r.bio || '').split(/\n{2,}/).filter(Boolean);
    if (!paras.length) bt.appendChild(el('p', 'dc-none', 'No biography listed'));
    paras.forEach(function (t) { bt.appendChild(el('p', '', t)); });
    d.appendChild(bt); return d;
  }


  /* ---- Role colors: commissioner and leadership, policy form and rate filings, licensing ---- */
  var ROLES = { lead: 'Commissioner and leadership', file: 'Form and rate filings', lic: 'Licensing' };
  function roleOf(c, head) {
    var cat = String(c.category || ''), ti = String(c.title || ''), all = cat + ' ' + ti;
    if ((head && c.name && c.name === head) || (/\b(commissioner|superintendent)\b/i.test(ti) && !/assistant|secretary|counsel|liaison|staff/i.test(ti))) return 'lead';
    if (/\b(forms?|rates?|serff|product (review|filings?)|filings?)\b/i.test(all) && !/annual statement|financial statement|examin|reinsurance/i.test(all)) return 'file';
    if (/licens|producer|\bagents?\b|\bbrokers?\b|adjuster|continuing education|appointment|testing/i.test(all)) return 'lic';
    return '';
  }
  function keyEl() {
    var k = el('div', 'dc-key'); k.appendChild(el('strong', 'dc-keyt', 'Color key'));
    ['lead', 'file', 'lic'].forEach(function (r) { var s = el('span', 'dc-keyi dc-r-' + r); s.appendChild(el('i', 'dc-sw')); s.appendChild(document.createTextNode(ROLES[r])); k.appendChild(s); });
    k.appendChild(el('span', 'dc-keyi dc-r-none', 'Everyone else')); return k;
  }
  function roleBadge(role) { return role ? el('span', 'dc-badge dc-b-' + role, ROLES[role]) : null; }
  function staffSection(r) {
    var sec = el('section', 'dc-staffsec');
    var list = [{ category: '', name: r.commissioner || '', title: r.title || 'Commissioner', phone: r.phone || '', email: '' }].concat(r.staff || []).filter(function (c) { return c.name || c.title || c.category; });
    var seen = {}; list = list.filter(function (c) { var k = (c.name + '|' + c.title).toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
    var order = { lead: 0, file: 1, lic: 2, '': 3 };
    list.forEach(function (c, i) { c._r = roleOf(c, r.commissioner); c._i = i; });
    list.sort(function (a, b) { return (order[a._r] - order[b._r]) || (a._i - b._i); });
    sec.appendChild(el('h3', 'dc-staffh', 'Everyone at the ' + (dept(r) || r.state + ' department') + ' (' + list.length + ')'));
    var tbl = el('table', 'dc-table dc-ctable dc-stafft'), cap = el('caption', '', 'Staff at the ' + (dept(r) || r.state)); cap.className = 'dc-sr'; tbl.appendChild(cap);
    var th = el('thead'), hr = el('tr'); ['Name', 'Title', 'Category as the state words it', 'Phone', 'Email'].forEach(function (t) { var h = el('th', '', t); h.setAttribute('scope', 'col'); hr.appendChild(h); }); th.appendChild(hr); tbl.appendChild(th);
    var tb = el('tbody');
    list.forEach(function (c) {
      var tr = el('tr', c._r ? 'dc-r-' + c._r : ''); function td(l) { var x = el('td'); x.setAttribute('data-label', l); tr.appendChild(x); return x; }
      var n = td('Name'); n.appendChild(c.name ? el('strong', '', c.name) : el('span', 'dc-none', 'Not listed')); var b = roleBadge(c._r); if (b) n.appendChild(b);
      var t = td('Title'); t.appendChild(c.title ? document.createTextNode(c.title) : el('span', 'dc-none', 'Not listed'));
      var g = td('Category'); g.appendChild(c.category ? document.createTextNode(c.category) : el('span', 'dc-none', 'Not listed'));
      td('Phone').appendChild(phoneEl(c.phone || r.phone));
      var e = td('Email'); if (c.email) { var m = el('a', '', c.email); m.href = 'mailto:' + c.email; e.appendChild(m); } else e.appendChild(el('span', 'dc-none', 'Not listed'));
      tb.appendChild(tr);
    });
    tbl.appendChild(tb); sec.appendChild(tbl); return sec;
  }

  /* ---- All contacts view: every staff contact from every department, grouped into standard topics ---- */
  var view = 'depts', crows = [], cshown = [], csel = {}, csortKey = 'state', csortDir = 1, climit = 200;
  var CCOLS = [['state', 'State'], ['topic', 'Topic'], ['category', 'Category as the state words it'], ['name', 'Name'], ['title', 'Title'], ['phone', 'Phone'], ['email', 'Email']];
  var TOPIC_RULES = [
    ['Agent and producer licensing', /\b(agent|agents|producer|producers|broker|brokers|adjuster|adjusters|appraiser|navigator|continuing education|appointments?)\b/i],
    ['Consumer complaints and inquiries', /complaint|consumer|inquir|ombuds|hotline|public assistance|public information/i],
    ['Taxes, fees and assessments', /\btax|taxes\b|\bfees?\b|assessment/i],
    ['Market conduct and compliance', /market (conduct|analysis|regulation)|conduct|antifraud compliance|compliance/i],
    ['Company licensing and admission', /company|companies|insurer|admission|certificate of authority|licens|holding/i],
    ['Captives, surplus lines and risk management', /risk management|risk and resilience|risk fund|captive|surplus|excess|non.?admitted|risk retention|risk purchasing|alternative risk|reciprocal/i],
    ['Fraud and enforcement', /inspector general|fraud|investigat|enforcement|criminal|special investigations/i],
    ['Legal and hearings', /counsel|legal|attorney|hearing|litigation/i],
    ['Technology, data and SERFF', /computer|information services|dp coordinator|serff|technolog|insurtech|innovation|statistic|\bdata\b|cyber|information system|\bit\b|e-?filing/i],
    ['Policy forms and rate filings', /\bform|rate|filing|product review/i],
    ['Life, health and annuities', /life|annuit|health|accident|medical|medicare|long.term care|dental|pharmac|benefit|senior|\bship\b|\bhmo\b|managed care/i],
    ['Property and casualty', /property|casualty|p&c|commercial|personal lines|auto|homeowner|workers|flood|crop|title|liability|marine/i],
    ['Financial analysis and examinations', /reserv|financ|solvency|annual statement|examin|accounting|actuar|reinsur|deposit|statutory|receiver|rehabilitat|liquidat|audit|investment|risk.based|guaranty/i],
    ['Legislative and public affairs', /legislat|public affairs|press|media|communications|government|policy|external affairs/i],
    ['Regulations and rulemaking', /regulatory|regulation|rule|bulletin/i],
    ['NAIC liaison', /naic/i],
    ['Commissioner and leadership', /commissioner|executive/i],
    ['Administration and operations', /administrat|operations|budget|human resources|personnel|comptroller|controller|records|docketing|right.to.know|customer service|agency services|outreach|email by division|office of/i]
  ];
  function topicOf(cat, title) {
    cat = String(cat || '').trim();
    if (!cat) return /commissioner|director|superintendent|deputy|chief|secretary|executive/i.test(title || '') ? 'Commissioner and leadership' : 'General contact';
    for (var i = 0; i < TOPIC_RULES.length; i++) if (TOPIC_RULES[i][1].test(cat)) return TOPIC_RULES[i][0];
    return 'Other';
  }
  function buildContacts() {
    crows = [];
    rows.forEach(function (r) {
      (r.staff || []).forEach(function (c, i) {
        var o = { id: r.code + '-' + i, state: r.state, code: r.code, kind: r.kind, zone: r.zone || '', department: dept(r), sourceUrl: r.sourceUrl, category: c.category || '', name: c.name || '', title: c.title || '', phone: c.phone || '', email: c.email || '' };
        o.topic = topicOf(o.category, o.title); o.role = roleOf(c, r.commissioner);
        o._b = [o.state, o.code, o.department, o.topic, o.category, o.name, o.title, o.phone, o.email].join(' ').toLowerCase();
        crows.push(o);
      });
    });
  }
  function cval(r, k) { var v = String(r[k] || '').toLowerCase(); return k === 'phone' ? v.replace(/\D/g, '') : v; }
  function downloadContacts() {
    var pick = cshown.filter(function (r) { return csel[r.id]; }), list = pick.length ? pick : cshown;
    var out = [['State', 'Code', 'Department', 'Topic', 'Category as the state words it', 'Name', 'Title', 'Phone', 'Email', 'NAIC page'].map(csvCell).join(',')];
    list.forEach(function (r) { out.push([r.state, r.code, r.department, r.topic, r.category, r.name, r.title, r.phone, r.email, r.sourceUrl].map(csvCell).join(',')); });
    var b = new Blob(['﻿' + out.join('\r\n')], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'ASRA US Insurance Department Staff Contacts ' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function cstatus() {
    var picked = cshown.filter(function (r) { return csel[r.id]; }).length;
    $('dcCount').textContent = cshown.length + ' of ' + crows.length + ' contacts shown' + (picked ? ', ' + picked + ' selected' : '');
    $('dcDl').textContent = 'Download CSV (' + (picked || cshown.length) + (picked ? ' selected' : ' shown') + ')'; $('dcDl').disabled = !cshown.length;
    $('dcSel').textContent = picked === cshown.length && picked ? 'Clear selection' : 'Select all shown';
  }
  function renderContacts() {
    var q = $('dcQ').value.trim().toLowerCase().split(/\s+/).filter(Boolean), z = $('dcZone').value, k = $('dcKind').value, t = $('dcTopic').value;
    cshown = crows.filter(function (r) { return q.every(function (w) { return r._b.indexOf(w) > -1; }) && (!z || r.zone === z) && (!k || r.state === k) && (!t || r.topic === t); });
    cshown.sort(function (a, b) { var x = cval(a, csortKey), y = cval(b, csortKey), c = x < y ? -1 : x > y ? 1 : 0; if (c) return c * csortDir; return a.state < b.state ? -1 : a.state > b.state ? 1 : (a.topic < b.topic ? -1 : a.topic > b.topic ? 1 : (a.name < b.name ? -1 : 1)); });
    cstatus(); host.innerHTML = '';
    if (!cshown.length) { host.appendChild(el('p', 'hint', 'No contacts match. Try fewer words or clear a filter.')); return; }
    host.appendChild(keyEl());
    var tbl = el('table', 'dc-table dc-ctable'), cap = el('caption', '', 'Insurance department staff contacts'); cap.className = 'dc-sr'; tbl.appendChild(cap);
    var thead = el('thead'), hr = el('tr'), th0 = el('th'); th0.className = 'dc-chk'; var all = document.createElement('input'); all.type = 'checkbox'; all.setAttribute('aria-label', 'Select all shown'); all.checked = cshown.length > 0 && cshown.every(function (r) { return csel[r.id]; });
    all.onchange = function () { cshown.forEach(function (r) { if (all.checked) csel[r.id] = 1; else delete csel[r.id]; }); renderContacts(); }; th0.appendChild(all); hr.appendChild(th0);
    CCOLS.forEach(function (c) {
      var th = el('th'); th.setAttribute('scope', 'col'); th.setAttribute('aria-sort', csortKey === c[0] ? (csortDir > 0 ? 'ascending' : 'descending') : 'none');
      var b = el('button', 'dc-sort' + (csortKey === c[0] ? ' on' : ''), c[1] + (csortKey === c[0] ? (csortDir > 0 ? ' ▲' : ' ▼') : '')); b.type = 'button';
      b.onclick = function () { if (csortKey === c[0]) csortDir = -csortDir; else { csortKey = c[0]; csortDir = 1; } $('dcSort').value = csortKey; climit = 200; renderContacts(); }; th.appendChild(b); hr.appendChild(th);
    });
    thead.appendChild(hr); tbl.appendChild(thead);
    var tb = el('tbody'), part = cshown.slice(0, climit);
    part.forEach(function (r) {
      var tr = el('tr', r.role ? 'dc-r-' + r.role : ''); function td(label, cls) { var c = el('td', cls || ''); c.setAttribute('data-label', label); tr.appendChild(c); return c; }
      var c0 = td('Select', 'dc-chk'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!csel[r.id]; cb.setAttribute('aria-label', 'Select ' + (r.name || r.category) + ', ' + r.state);
      cb.onchange = function () { if (cb.checked) csel[r.id] = 1; else delete csel[r.id]; cstatus(); }; c0.appendChild(cb);
      var c1 = td('State'); c1.appendChild(el('strong', '', r.state)); c1.appendChild(el('span', 'dc-sub', r.code));
      td('Topic').appendChild(document.createTextNode(r.topic));
      var c3 = td('Category'); c3.appendChild(r.category ? document.createTextNode(r.category) : el('span', 'dc-none', 'Not listed'));
      var c4 = td('Name'); c4.appendChild(r.name ? el('strong', '', r.name) : el('span', 'dc-none', 'Not listed')); var rb = roleBadge(r.role); if (rb) c4.appendChild(rb);
      var c5 = td('Title'); c5.appendChild(r.title ? document.createTextNode(r.title) : el('span', 'dc-none', 'Not listed'));
      td('Phone').appendChild(phoneEl(r.phone));
      var c7 = td('Email'); if (r.email) { var m = el('a', '', r.email); m.href = 'mailto:' + r.email; c7.appendChild(m); } else c7.appendChild(el('span', 'dc-none', 'Not listed'));
      tb.appendChild(tr);
    });
    tbl.appendChild(tb); host.appendChild(tbl);
    if (cshown.length > climit) { var more = el('button', 'btn line dc-showmore', 'Show 200 more (' + (cshown.length - climit) + ' not yet shown)'); more.type = 'button'; more.onclick = function () { climit += 200; renderContacts(); }; host.appendChild(more); }
  }
  function setView(v) {
    view = v; climit = 200;
    $('dcTabD').setAttribute('aria-pressed', v === 'depts' ? 'true' : 'false'); $('dcTabC').setAttribute('aria-pressed', v === 'contacts' ? 'true' : 'false');
    $('dcTabD').classList.toggle('on', v === 'depts'); $('dcTabC').classList.toggle('on', v === 'contacts');
    $('dcTopic').hidden = v !== 'contacts'; $('dcOpenAll').hidden = v !== 'depts';
    $('dcQ').placeholder = v === 'contacts' ? 'Search by name, title, state, category, email or phone...' : 'Search by state, department, commissioner, city or phone...';
    var ss = $('dcSort'); ss.innerHTML = ''; (v === 'contacts' ? CCOLS : COLS).forEach(function (c) { var x = el('option', '', c[1]); x.value = c[0]; ss.appendChild(x); }); ss.value = v === 'contacts' ? csortKey : sortKey;
    render();
  }

  function render() {
    if (view === 'contacts') { renderContacts(); return; }
    var q = $('dcQ').value.trim().toLowerCase().split(/\s+/).filter(Boolean), z = $('dcZone').value, k = $('dcKind').value;
    shown = rows.filter(function (r) { var b = r._b; return q.every(function (w) { return b.indexOf(w) > -1; }) && (!z || r.zone === z) && (!k || r.state === k); });
    shown.sort(function (a, b) { var x = val(a, sortKey), y = val(b, sortKey); if (sortKey === 'phone') { x = x.replace(/\D/g, ''); y = y.replace(/\D/g, ''); } var c = x < y ? -1 : x > y ? 1 : 0; return (c || (a.state < b.state ? -1 : 1)) * (c ? sortDir : 1); });
    var picked = shown.filter(function (r) { return sel[r.code]; }).length;
    $('dcCount').textContent = shown.length + ' of ' + rows.length + ' shown' + (picked ? ', ' + picked + ' selected' : '');
    $('dcDl').textContent = 'Download CSV (' + (picked || shown.length) + (picked ? ' selected' : ' shown') + ')';
    $('dcDl').disabled = !shown.length;
    $('dcSel').textContent = picked === shown.length && picked ? 'Clear selection' : 'Select all shown';
    host.innerHTML = '';
    if (!shown.length) { host.appendChild(el('p', 'hint', 'No departments match. Try fewer words or clear a filter.')); return; }
    if (k) host.appendChild(keyEl());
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
      var c7 = td('Consumer complaints'); c7.appendChild(complaintEl(r));
      var c8 = td('Details'), bt = el('button', 'btn line dc-more', open[r.code] ? 'Hide' : 'Show'); bt.type = 'button'; bt.setAttribute('aria-expanded', open[r.code] ? 'true' : 'false'); bt.setAttribute('aria-controls', id);
      bt.onclick = function () { if (open[r.code]) delete open[r.code]; else open[r.code] = 1; render(); setTimeout(function () { var b = document.querySelector('[aria-controls="' + id + '"]'); if (b) b.focus(); }, 0); }; c8.appendChild(bt);
      tb.appendChild(tr);
      if (open[r.code]) { var dr = el('tr', 'dc-drow'), dc = el('td'); dc.colSpan = 9; dc.id = id; dc.appendChild(detail(r)); dr.appendChild(dc); tb.appendChild(dr); }
    });
    tbl.appendChild(tb); host.appendChild(tbl);
    if (k && shown.length === 1) host.appendChild(staffSection(shown[0]));
  }

  function setup() {
    var zones = {}, kinds = {};
    rows.forEach(function (r) { r._b = blob(r); if (r.zone) zones[r.zone] = 1; if (r.kind) kinds[r.kind] = 1; });
    var zs = $('dcZone'); zs.innerHTML = ''; var o = el('option', '', 'All zones'); o.value = ''; zs.appendChild(o);
    Object.keys(zones).sort().forEach(function (z) { var x = el('option', '', z + ' Zone'); x.value = z; zs.appendChild(x); });
    var ks = $('dcKind'); ks.innerHTML = ''; o = el('option', '', 'All jurisdictions'); o.value = ''; ks.appendChild(o);
    var KL = { 'State': 'States', 'District': 'District of Columbia', 'Territory': 'Territories' }, byKind = {};
    rows.forEach(function (r) { (byKind[r.kind] = byKind[r.kind] || {})[r.state] = 1; });
    Object.keys(byKind).sort(function (a, b) { return (KL[a] || a) < (KL[b] || b) ? -1 : 1; }).forEach(function (kd) {
      var g = el('optgroup'); g.label = KL[kd] || kd;
      Object.keys(byKind[kd]).sort().forEach(function (n) { var x = el('option', '', n); x.value = n; g.appendChild(x); }); ks.appendChild(g); });
    buildContacts();
    var tc = {}; crows.forEach(function (r) { tc[r.topic] = (tc[r.topic] || 0) + 1; });
    var ts = $('dcTopic'); ts.innerHTML = ''; o = el('option', '', 'All topics'); o.value = ''; ts.appendChild(o);
    Object.keys(tc).sort().forEach(function (t) { var x = el('option', '', t + ' (' + tc[t] + ')'); x.value = t; ts.appendChild(x); });
    var ss = $('dcSort'); ss.innerHTML = ''; COLS.forEach(function (c) { var x = el('option', '', c[1]); x.value = c[0]; ss.appendChild(x); }); ss.value = sortKey;
    $('dcTabC').textContent = 'All staff contacts (' + crows.length + ')';
  }

  function start() {
    if (!A || !A.configured || !A.user) { host.innerHTML = ''; host.appendChild(el('p', '', 'Please sign in to use the U.S. Insurance Department Contacts tool.')); $('dcCount').textContent = ''; $('dcTools').hidden = true; return; }
    if (started) return; started = true; $('dcTools').hidden = false;
    host.innerHTML = ''; host.appendChild(el('p', 'hint', 'Loading the contacts...'));
    A.client.from('insurance_departments').select('data,updated,checked').eq('id', 1).maybeSingle().then(function (r) {
      if (r.error || !r.data) { started = false; host.innerHTML = ''; host.appendChild(el('p', 'hint', 'The contacts could not be loaded. ' + ((r.error && r.error.message) || 'Try again in a moment.'))); return; }
      rows = r.data.data || []; if (window.ASRA_COMPLAINT_FIX) window.ASRA_COMPLAINT_FIX(rows); setup();
      $('dcAsof').textContent = 'Source: National Association of Insurance Commissioners (NAIC). Contacts last changed ' + fmt(r.data.updated) + ' and checked for changes ' + fmt(String(r.data.checked).slice(0, 10)) + '. They refresh automatically each month.';
      render();
    });
  }
  $('dcQ').addEventListener('input', function () { climit = 200; render(); }); $('dcZone').addEventListener('change', render); $('dcKind').addEventListener('change', render);
  $('dcSort').addEventListener('change', function () { if (view === 'contacts') { csortKey = this.value; csortDir = 1; climit = 200; } else { sortKey = this.value; sortDir = 1; } render(); });
  $('dcTopic').addEventListener('change', function () { climit = 200; render(); }); $('dcTabD').addEventListener('click', function () { setView('depts'); }); $('dcTabC').addEventListener('click', function () { setView('contacts'); });
  $('dcClear').addEventListener('click', function () { $('dcQ').value = ''; $('dcZone').value = ''; $('dcKind').value = ''; $('dcTopic').value = ''; sel = {}; csel = {}; climit = 200; render(); });
  $('dcDl').addEventListener('click', download); $('dcPrint').addEventListener('click', function () { window.print(); });
  $('dcSel').addEventListener('click', function () { if (view === 'contacts') { var ca = cshown.length && cshown.every(function (r) { return csel[r.id]; }); cshown.forEach(function (r) { if (ca) delete csel[r.id]; else csel[r.id] = 1; }); renderContacts(); return; } var all = shown.length && shown.every(function (r) { return sel[r.code]; }); shown.forEach(function (r) { if (all) delete sel[r.code]; else sel[r.code] = 1; }); render(); });
  $('dcOpenAll').addEventListener('click', function () { var all = shown.length && shown.every(function (r) { return open[r.code]; }); shown.forEach(function (r) { if (all) delete open[r.code]; else open[r.code] = 1; }); $('dcOpenAll').textContent = all ? 'Show all details' : 'Hide all details'; render(); });
  if (A) A.onChange(function () { start(); }); else start();
})();
