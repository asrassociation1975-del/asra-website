/* Monthly refresh of the U.S. Insurance Department Contacts tool.
   Run in Chrome on https://content.naic.org/state-insurance-departments (the NAIC blocks GitHub's servers, so a real browser does the reading).
   Put the refresh secret in place of the __SECRET__ text on the SECRET line before running. It starts a background job; read window.__naic for progress and the result. */
window.__naic = { done: false, n: 0, error: '', result: '' };
(async function () {
  var SB = 'https://scfroanctchcjxxwoctg.supabase.co', KEY = 'sb_publishable_aHwC7E5uyerjgZK54SZ5KA_JWjiz8YY', SECRET = '__SECRET__';
  var LIST = '/state-insurance-departments';
  var BLOCK = /^(DIV|P|H1|H2|H3|H4|H5|H6|LI|UL|OL|BR|TR|TD|TH|SECTION|ARTICLE|HEADER|FOOTER|TABLE|DL|DT|DD)$/, SKIP = /^(SCRIPT|STYLE|SVG|SELECT|NOSCRIPT|FORM|NAV|OPTION)$/;
  var CODES = { 'Alabama': 'AL', 'Alaska': 'AK', 'American Samoa': 'AS', 'Arizona': 'AZ', 'Arkansas': 'AR', 'California': 'CA', 'Colorado': 'CO', 'Connecticut': 'CT', 'Delaware': 'DE', 'District of Columbia': 'DC', 'Florida': 'FL', 'Georgia': 'GA', 'Guam': 'GU', 'Hawaii': 'HI', 'Idaho': 'ID', 'Illinois': 'IL', 'Indiana': 'IN', 'Iowa': 'IA', 'Kansas': 'KS', 'Kentucky': 'KY', 'Louisiana': 'LA', 'Maine': 'ME', 'Maryland': 'MD', 'Massachusetts': 'MA', 'Michigan': 'MI', 'Minnesota': 'MN', 'Mississippi': 'MS', 'Missouri': 'MO', 'Montana': 'MT', 'Nebraska': 'NE', 'Nevada': 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', 'Northern Mariana Islands': 'MP', 'Ohio': 'OH', 'Oklahoma': 'OK', 'Oregon': 'OR', 'Pennsylvania': 'PA', 'Puerto Rico': 'PR', 'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', 'Tennessee': 'TN', 'Texas': 'TX', 'Utah': 'UT', 'Vermont': 'VT', 'Virgin Islands': 'VI', 'Virginia': 'VA', 'Washington': 'WA', 'West Virginia': 'WV', 'Wisconsin': 'WI', 'Wyoming': 'WY' };
  var TERR = ['American Samoa', 'Guam', 'Northern Mariana Islands', 'Puerto Rico', 'Virgin Islands'];
  function lines(node) { var out = [], cur = ''; function flush() { var t = cur.replace(/\s+/g, ' ').trim(); if (t) out.push(t); cur = ''; } (function walk(n) { if (n.nodeType === 3) { cur += n.nodeValue; return; } if (n.nodeType !== 1) return; var t = String(n.tagName).toUpperCase(); if (SKIP.test(t)) return; var b = BLOCK.test(t); if (b) flush(); for (var i = 0; i < n.childNodes.length; i++) walk(n.childNodes[i]); if (b) flush(); })(node); flush(); return out; }
  function linkBy(main, re) { var as = main.querySelectorAll('a'); for (var i = 0; i < as.length; i++) { if (re.test(as[i].textContent.trim())) return as[i].getAttribute('href') || ''; } return ''; }
  function clean(u) { u = String(u || '').trim(); if (!u) return ''; if (/^https?:\/\//i.test(u)) return u; if (u.charAt(0) === '/') return 'https://content.naic.org' + u; return 'http://' + u; }
  function staffOf(doc) {
    var out = [], lis = doc.querySelectorAll('section > ul > li');
    [].slice.call(lis).forEach(function (li) {
      var box = li.firstElementChild; if (!box) return; var ps = [].slice.call(box.children).filter(function (c) { return c.tagName === 'P'; });
      if (ps.length !== 5 || /^Department$/i.test(ps[0].textContent.trim())) return;
      var parts = ps[2].innerHTML.split(/<br\s*\/?>/i).map(function (x) { var d = doc.createElement('div'); d.innerHTML = x; return d.textContent.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
      var rec = { category: ps[1].textContent.replace(/\s+/g, ' ').trim(), name: parts[0] || '', title: parts.slice(1).join(', '), phone: ps[3].textContent.replace(/\s+/g, ' ').trim(), email: ps[4].textContent.replace(/\s+/g, ' ').trim() };
      if (rec.name || rec.phone || rec.email) out.push(rec);
    });
    return out;
  }
  function extract(doc) {
    var main = doc.querySelector('article.node') || doc.body, h3 = main.querySelector('h3'); if (!h3) return null;
    var state = h3.textContent.replace(/\s+/g, ' ').trim(), L = lines(main), si = L.indexOf(state); if (si < 0) return null;
    var oi = L.indexOf('Office Information'), limit = oi < 0 ? L.length : oi, ACTRE = /^(Visit Website|Explore Careers|Directory)(\s+(Visit Website|Explore Careers|Directory))*$/, firstAct = -1, lastAct = -1, i, j, k;
    for (i = si + 1; i < limit; i++) { if (ACTRE.test(L[i])) { if (firstAct < 0) firstAct = i; lastAct = i; } }
    var head = L.slice(si + 1, firstAct < 0 ? Math.min(si + 4, limit) : firstAct), zone = '', zoneRole = '';
    head = head.filter(function (x) { var zm = x.length < 50 && x.match(/^(.*?)\s*\bZone\b[\s,:\-]*(.*)$/i); if (zm) { var zt = zm[1].trim(), zc = zt.lastIndexOf(','); if (zc > -1) { zoneRole = zt.slice(0, zc).trim(); zone = zt.slice(zc + 1).trim(); } else { zone = zt; zoneRole = zm[2].trim(); } return false; } return true; });
    var bio = L.slice(lastAct < 0 ? si + 1 + head.length : lastAct + 1, limit).join('\n\n'), th = -1;
    for (j = oi + 1; j < L.length - 1; j++) { if (L[j] === 'Department' && L[j + 1] === 'Category') { th = j; break; } }
    var O = oi < 0 ? [] : L.slice(oi + 1, th < 0 ? Math.min(oi + 40, L.length) : th), addrs = [], phones = [], blk = [], label = '';
    var ORG = /(department|division|office|commission|bureau|insurance|banking|agency|authority|board|administration|finance|regulation)/i;
    function pushBlock() { if (!blk.length) return; var nm = (!/^\d/.test(blk[0]) && ORG.test(blk[0]) && !/^(P\.?\s?O\.?|post office)/i.test(blk[0])) ? blk[0] : ''; addrs.push({ label: label, name: nm, text: (nm ? blk.slice(1) : blk).join(', ') }); blk = []; label = ''; }
    for (k = 0; k < O.length; k++) {
      var s = O[k], pm = s.match(/^(.*(?:Phone|Fax)[^:]*):$/i);
      if (pm) { phones.push({ label: pm[1].replace(/\s*Number$/i, '').trim(), value: O[k + 1] || '' }); k++; continue; }
      if (blk.length === 0 && s.length < 40 && !/\d/.test(s) && /\b(address|street|main|mailing|physical|overnight|shipping|courier)\b/i.test(s) && !ORG.test(s)) { label = s; continue; }
      if (/^United States$/i.test(s)) { pushBlock(); continue; }
      blk.push(s);
    }
    pushBlock();
    function ph(re) { for (var p = 0; p < phones.length; p++) if (re.test(phones[p].label)) return phones[p].value; return ''; }
    var dept = ''; for (var d = 0; d < addrs.length; d++) { if (addrs[d].name) { dept = addrs[d].name; break; } }
    return { state: state, department: dept, commissioner: head[0] || '', title: head[1] || '', zone: zone, zoneRole: zoneRole, website: linkBy(main, /^Visit Website$/i), careersUrl: linkBy(main, /^Explore Careers$/i), addresses: addrs, phone: ph(/phone/i), fax: ph(/fax/i), bio: bio, staff: staffOf(doc) };
  }
  try {
    var ids = [].slice.call(document.querySelectorAll('#edit-field-contact-state-department-target-id option')).filter(function (o) { return o.value && o.value !== 'All'; }).map(function (o) { return [o.value, o.textContent.trim()]; });
    var complaint = {};
    [].slice.call(document.querySelectorAll('select')).forEach(function (sel) { var sec = sel.closest('section'), h = sec && sec.querySelector('h2'); if (h && /File a Complaint/i.test(h.textContent)) [].slice.call(sel.options).forEach(function (o) { if (o.value && /^https?:/i.test(o.value)) complaint[o.textContent.trim()] = o.value; }); });
    if (ids.length < 54) throw new Error('Open the NAIC Insurance Departments page first. Jurisdictions found: ' + ids.length);
    var out = [];
    async function one(pair) {
      var id = pair[0], name = pair[1], url = LIST + '?field_contact_state_department_target_id=' + id, r = await fetch(url), doc = new DOMParser().parseFromString(await r.text(), 'text/html'), rec = extract(doc);
      if (!rec || rec.state !== name) throw new Error('Could not read ' + name);
      out.push({ code: CODES[name] || '', state: name, kind: name === 'District of Columbia' ? 'District' : TERR.indexOf(name) > -1 ? 'Territory' : 'State', department: rec.department, commissioner: rec.commissioner, title: rec.title, zone: rec.zone, zoneRole: rec.zoneRole, website: clean(rec.website), phone: rec.phone, fax: rec.fax, addresses: rec.addresses, staff: rec.staff, complaintUrl: clean(complaint[name]), careersUrl: clean(rec.careersUrl), bio: rec.bio, sourceUrl: 'https://content.naic.org' + url });
      window.__naic.n++;
    }
    for (var a = 0; a < ids.length; a += 4) await Promise.all(ids.slice(a, a + 4).map(one));
    out.sort(function (x, y) { return x.state < y.state ? -1 : x.state > y.state ? 1 : 0; });
    var resp = await fetch(SB + '/rest/v1/rpc/refresh_insurance_departments', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_secret: SECRET, p_states: out }) });
    window.__naic.result = resp.status + ' ' + (await resp.text()).slice(0, 200);
  } catch (e) { window.__naic.error = String(e && e.message || e); }
  window.__naic.done = true;
})();
