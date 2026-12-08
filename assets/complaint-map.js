/* How to Manage an Insurance Complaint: click a state on the map to reach that state's Department of Insurance complaint page. */
(function () {
  var A = window.ASRAAuth, M = window.ASRA_US_MAP, $ = function (i) { return document.getElementById(i); };
  var host = $('cmMap'); if (!host || !M) return;
  var NS = 'http://www.w3.org/2000/svg';
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function safeUrl(u) { u = String(u || '').trim(); return /^https?:\/\//i.test(u) ? u : ''; }
  var rows = {}, byCode = {}, order = [], current = '', paths = {};

  function tip(txt, ev) {
    var t = $('cmTip'); if (!txt) { t.hidden = true; return; }
    var r = host.getBoundingClientRect(); t.textContent = txt; t.hidden = false;
    t.style.left = Math.min(Math.max(ev.clientX - r.left + 12, 0), r.width - 150) + 'px'; t.style.top = (ev.clientY - r.top + 14) + 'px';
  }

  function show(name) {
    var r = rows[name]; if (!r) return; current = name;
    Object.keys(paths).forEach(function (n) { paths[n].classList.toggle('on', n === name); paths[n].setAttribute('aria-pressed', n === name ? 'true' : 'false'); });
    [].slice.call(document.querySelectorAll('.cm-tbtn')).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-name') === name); b.setAttribute('aria-pressed', b.getAttribute('data-name') === name ? 'true' : 'false'); });
    $('cmSel').value = name;
    var p = $('cmPanel'); p.innerHTML = '';
    p.appendChild(el('h2', '', r.state));
    p.appendChild(el('p', 'cm-dept', r.department || (r.state + ' insurance department')));
    var url = safeUrl(r.complaintUrl);
    if (url) {
      var a = el('a', 'btn cm-go', 'Go to the ' + r.state + ' complaint page'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; p.appendChild(a);
      p.appendChild(el('p', 'cm-note', 'Opens the page your state lists for filing an insurance complaint, in a new tab.'));
    } else {
      var gw = safeUrl(r.website);
      p.appendChild(el('p', 'cm-warn', 'We did not find a page specifically for filing an insurance complaint for ' + r.state + '. ' + (gw ? 'The button below goes to the general insurance department page.' : 'Use the phone number or the NAIC listing below to ask how to file a complaint.')));
      if (gw) { var ga = el('a', 'btn cm-go', 'Go to the ' + r.state + ' insurance department page'); ga.href = gw; ga.target = '_blank'; ga.rel = 'noopener'; p.appendChild(ga); }
    }
    var ul = el('ul', 'cm-list');
    function li(label, node) { var l = el('li'); l.appendChild(el('strong', '', label + ' ')); l.appendChild(node); ul.appendChild(l); }
    if (r.phone) { var t = el('a', '', r.phone); t.href = 'tel:' + r.phone.replace(/[^\d+]/g, ''); li('Phone', t); }
    var w = safeUrl(r.website); if (w) { var wa = el('a', '', 'Department website'); wa.href = w; wa.target = '_blank'; wa.rel = 'noopener'; li('Website', wa); }
    var s = safeUrl(r.sourceUrl); if (s) { var sa = el('a', '', 'NAIC listing for ' + r.state); sa.href = s; sa.target = '_blank'; sa.rel = 'noopener'; li('More', sa); }
    p.appendChild(ul);
    p.setAttribute('tabindex', '-1');
    if (window.matchMedia && window.matchMedia('(max-width: 860px)').matches) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function build() {
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-62 8 1024 604'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Map of the United States. Choose a state.');
    svg.setAttribute('class', 'cm-svg');
    M.states.forEach(function (s) {
      var p = document.createElementNS(NS, 'path'); p.setAttribute('d', s.d); p.setAttribute('class', 'cm-st'); p.setAttribute('tabindex', '0'); p.setAttribute('role', 'button'); p.setAttribute('aria-pressed', 'false');
      var r = rows[s.name]; p.setAttribute('aria-label', s.name + (r && !safeUrl(r.complaintUrl) ? ', no specific complaint page found' : ''));
      if (r && !safeUrl(r.complaintUrl)) p.classList.add('nolink');
      p.addEventListener('click', function () { show(s.name); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(s.name); } });
      p.addEventListener('mousemove', function (e) { tip(s.name, e); }); p.addEventListener('mouseleave', function () { tip(''); });
      svg.appendChild(p); paths[s.name] = p;
    });
    host.insertBefore(svg, host.firstChild);
    var dc = paths['District of Columbia'];
    if (dc) { var bb = dc.getBBox(), c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', bb.x + bb.width / 2 + 22); c.setAttribute('cy', bb.y + bb.height / 2 + 10); c.setAttribute('r', 9); c.setAttribute('class', 'cm-dcdot');
      c.setAttribute('tabindex', '-1'); c.setAttribute('aria-hidden', 'true'); c.addEventListener('click', function () { show('District of Columbia'); });
      c.addEventListener('mousemove', function (e) { tip('District of Columbia', e); }); c.addEventListener('mouseleave', function () { tip(''); }); svg.appendChild(c);
      var ln = document.createElementNS(NS, 'line'); ln.setAttribute('x1', bb.x + bb.width / 2); ln.setAttribute('y1', bb.y + bb.height / 2); ln.setAttribute('x2', bb.x + bb.width / 2 + 16); ln.setAttribute('y2', bb.y + bb.height / 2 + 7); ln.setAttribute('class', 'cm-dcln'); svg.insertBefore(ln, c); }
  }

  function setup(list) {
    if (window.ASRA_COMPLAINT_FIX) window.ASRA_COMPLAINT_FIX(list);
    list.forEach(function (r) { rows[r.state] = r; byCode[r.code] = r.state; order.push(r.state); });
    order.sort();
    var sel = $('cmSel'); sel.innerHTML = ''; var o = el('option', '', 'Choose your state or territory'); o.value = ''; sel.appendChild(o);
    order.forEach(function (n) { var x = el('option', '', n); x.value = n; sel.appendChild(x); });
    sel.addEventListener('change', function () { if (sel.value) show(sel.value); });
    var ld = $('cmLoading'); if (ld) ld.remove();
    build();
    var tb = $('cmTerr'); tb.innerHTML = '';
    order.filter(function (n) { return rows[n].kind === 'Territory' || rows[n].kind === 'District'; }).forEach(function (n) {
      var b = el('button', 'btn line cm-tbtn', n); b.type = 'button'; b.setAttribute('data-name', n); b.setAttribute('aria-pressed', 'false'); b.onclick = function () { show(n); }; tb.appendChild(b);
    });
    var h = decodeURIComponent((location.hash || '').replace('#', '')).trim();
    if (h) { var nm = rows[h] ? h : byCode[h.toUpperCase()]; if (nm) show(nm); }
  }

  function fail(msg) { host.innerHTML = ''; var p = el('p', 'hint', msg + ' You can still go to the '); var a = el('a', '', 'NAIC list of state insurance departments'); a.href = 'https://content.naic.org/state-insurance-departments'; a.target = '_blank'; a.rel = 'noopener'; p.appendChild(a); p.appendChild(document.createTextNode(' and choose your state.')); host.appendChild(p); }

  function start() {
    if (!A || !A.configured) { fail('The map could not load.'); return; }
    A.ready.then(function () {
      if (!A.client) { fail('The map could not load.'); return; }
      A.client.rpc('complaint_links').then(function (r) {
        var d = r && r.data; if (r.error || !d || !d.states) { fail('The map could not load right now.'); return; }
        setup(d.states);
        var as = $('cmAsof'); if (as && d.updated) { var x = new Date(d.updated + 'T12:00:00Z'); as.textContent = 'Complaint links come from the National Association of Insurance Commissioners (NAIC), with corrections we checked by hand. Last checked ' + x.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).replace(/^/, '') + '.'; }
        if (as && d.checked) { var y = new Date(String(d.checked)); if (!isNaN(y)) as.textContent = 'Complaint links come from the National Association of Insurance Commissioners (NAIC), with corrections we checked by hand. Checked for changes ' + y.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) + '.'; }
      });
    });
  }
  start();
})();
