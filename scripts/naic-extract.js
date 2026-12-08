/* Reads one NAIC state insurance department page. Works on any DOM Document (browser DOMParser or jsdom). */
(function (root) {
  var BLOCK = /^(DIV|P|H1|H2|H3|H4|H5|H6|LI|UL|OL|BR|TR|TD|TH|SECTION|ARTICLE|HEADER|FOOTER|TABLE|DL|DT|DD)$/;
  var SKIP = /^(SCRIPT|STYLE|SVG|SELECT|NOSCRIPT|FORM|NAV|OPTION)$/;

  function lines(node) {
    var out = [], cur = '';
    function flush() { var t = cur.replace(/\s+/g, ' ').trim(); if (t) out.push(t); cur = ''; }
    (function walk(n) {
      if (n.nodeType === 3) { cur += n.nodeValue; return; }
      if (n.nodeType !== 1) return;
      var t = String(n.tagName).toUpperCase();
      if (SKIP.test(t)) return;
      var b = BLOCK.test(t);
      if (b) flush();
      for (var i = 0; i < n.childNodes.length; i++) walk(n.childNodes[i]);
      if (b) flush();
    })(node);
    flush();
    return out;
  }

  function linkBy(main, re) {
    var as = main.querySelectorAll('a');
    for (var i = 0; i < as.length; i++) {
      if (re.test(as[i].textContent.trim())) return as[i].getAttribute('href') || '';
    }
    return '';
  }

  function extract(doc) {
    var main = doc.querySelector('article.node') || doc.body;
    var h3 = main.querySelector('h3');
    if (!h3) return null;
    var state = h3.textContent.replace(/\s+/g, ' ').trim();
    var L = lines(main);
    var si = L.indexOf(state);
    if (si < 0) return null;
    var oi = L.indexOf('Office Information');
    var limit = oi < 0 ? L.length : oi;
    var ACT = ['Visit Website', 'Explore Careers', 'Directory'];
    var firstAct = -1, lastAct = -1;
    for (var i = si + 1; i < limit; i++) {
      if (ACT.indexOf(L[i]) > -1) { if (firstAct < 0) firstAct = i; lastAct = i; }
    }
    var head = L.slice(si + 1, firstAct < 0 ? Math.min(si + 4, limit) : firstAct);
    var zone = '';
    head = head.filter(function (x) { if (/\bZone\b/i.test(x) && x.length < 40) { zone = x; return false; } return true; });
    var bio = L.slice((lastAct < 0 ? si + 1 + head.length : lastAct + 1), limit).join('\n\n');
    var th = -1;
    for (var j = oi + 1; j < L.length - 1; j++) { if (L[j] === 'Department' && L[j + 1] === 'Category') { th = j; break; } }
    var O = oi < 0 ? [] : L.slice(oi + 1, th < 0 ? Math.min(oi + 40, L.length) : th);
    var addrs = [], phones = [], blk = [], label = '';
    for (var k = 0; k < O.length; k++) {
      var s = O[k];
      var pm = s.match(/^(.*(?:Phone|Fax)[^:]*):$/i);
      if (pm) { phones.push({ label: pm[1].replace(/\s*Number$/i, '').trim(), value: O[k + 1] || '' }); k++; continue; }
      if (/^(Street|Main|Mailing|Physical|Overnight|Other)$/i.test(s) && blk.length === 0) { label = s; continue; }
      if (/^United States$/i.test(s)) { addrs.push({ label: label, name: blk[0] || '', lines: blk.slice(1) }); blk = []; label = ''; continue; }
      blk.push(s);
    }
    if (blk.length) addrs.push({ label: label, name: blk[0] || '', lines: blk.slice(1) });
    function ph(re) { for (var p = 0; p < phones.length; p++) if (re.test(phones[p].label)) return phones[p].value; return ''; }
    var street = addrs.filter(function (a) { return /street|physical/i.test(a.label); })[0] || addrs[0] || { name: '', lines: [] };
    var mail = addrs.filter(function (a) { return /main|mailing/i.test(a.label); })[0] || (addrs[1] || { name: '', lines: [] });
    return {
      state: state,
      department: street.name || '',
      commissioner: head[0] || '',
      title: head[1] || '',
      zone: zone.replace(/\s*Zone$/i, ''),
      website: linkBy(main, /^Visit Website$/i),
      careersUrl: linkBy(main, /^Explore Careers$/i),
      streetAddress: street.lines.join(', '),
      mailingName: mail === street ? '' : mail.name,
      mailingAddress: mail === street ? '' : mail.lines.join(', '),
      phone: ph(/phone/i),
      fax: ph(/fax/i),
      bio: bio
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { extract: extract, lines: lines };
  else root.NAICExtract = { extract: extract, lines: lines };
})(typeof window !== 'undefined' ? window : this);
