/* ASRA site tour: a "Take a Tour" button beside the Suggestion Box that spotlights each part of the site with a short note. */
(function () {
  'use strict';
  if (window.__asraTour) return; window.__asraTour = true;
  var doc = document, root = doc.documentElement;
  var phone = window.matchMedia('(max-width:900px)');

  /* ---------- styles ---------- */
  var css = [
    'nav.main a.tourbtn,.sidenav .tourbtn{display:inline-flex;align-items:center;gap:6px;background:#fff;color:#0b2f57;font:inherit;font-weight:700;border:2px solid #0b2f57;border-radius:999px;padding:4px 13px;margin:0 6px;cursor:pointer;text-decoration:none;line-height:1.3}',
    'nav.main a.tourbtn:hover,.sidenav .tourbtn:hover{background:#0b2f57;color:#fff}',
    'nav.main a.tourbtn svg{flex:none}',
    '.sidenav .tourbtn{display:none}',
    '@media(max-width:900px){.sidenav .tourbtn{display:flex;justify-content:center;width:100%;box-sizing:border-box;margin:0 0 10px;padding:9px 12px}}',
    'nav.main .navbr{flex-basis:100%;height:0}@media(max-width:860px){nav.main .navbr{display:none}}',
    '@media(max-width:860px){nav.main a.tourbtn{justify-content:center;margin:6px 0}}',
    '#tourLayer{position:fixed;inset:0;z-index:100000;background:transparent}',
    '#tourSpot{position:fixed;z-index:100001;border-radius:8px;box-shadow:0 0 0 9999px rgba(8,22,40,.62),0 0 0 3px #f2c14e;pointer-events:none;transition:top .25s,left .25s,width .25s,height .25s}',
    '#tourSpot.none{box-shadow:0 0 0 9999px rgba(8,22,40,.62);width:0;height:0}',
    '#tourTip{position:fixed;z-index:100002;box-sizing:border-box;width:min(360px,calc(100vw - 24px));background:#fff;color:#1c2733;border-radius:10px;padding:16px 18px 14px;box-shadow:0 10px 40px rgba(0,0,0,.35);font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}',
    '#tourTip h2{margin:0 0 6px;font-size:1.1rem;color:#0b2f57;line-height:1.25}',
    '#tourTip p{margin:0 0 12px}',
    '#tourTip .tcount{font-size:.8rem;color:#52606d;margin:0 0 4px}',
    '#tourTip .tbar{height:4px;background:#e3eaf1;border-radius:3px;overflow:hidden;margin:0 0 12px}',
    '#tourTip .tbar i{display:block;height:100%;background:#0b2f57;transition:width .25s}',
    '#tourTip .trow{display:flex;gap:8px;align-items:center}',
    '#tourTip button{font:inherit;font-weight:600;border-radius:6px;padding:8px 14px;cursor:pointer;border:1px solid #0b2f57;background:#fff;color:#0b2f57}',
    '#tourTip button.tnext{background:#0b2f57;color:#fff}',
    '#tourTip button.tskip{border-color:transparent;color:#52606d;padding-left:4px;padding-right:4px;text-decoration:underline;margin-left:auto}',
    '#tourTip button:disabled{opacity:.4;cursor:default}',
    '#tourTip button:focus-visible{outline:3px solid #f2c14e;outline-offset:2px}',
    '@media(max-width:700px){#tourTip{left:12px !important;right:12px;bottom:12px;top:auto !important;width:auto}}',
    '@media(prefers-reduced-motion:reduce){#tourSpot,#tourTip .tbar i{transition:none}}'
  ].join('\n');
  var st = doc.createElement('style'); st.textContent = css; doc.head.appendChild(st);

  /* ---------- the steps ---------- */
  function navLink(href) { return ['#mainNav a[href="' + href + '"]', '#sideNav a[href="' + href + '"]']; }
  function grp(name) { return function () { var hs = doc.querySelectorAll('#sideNav .sidegrp h2'); for (var i = 0; i < hs.length; i++) { if (hs[i].textContent.replace(/\s+/g, ' ').trim().toLowerCase().indexOf(name) === 0) return hs[i]; } return null; }; }
  var STEPS = [
    { title: 'Welcome to ASRA', text: 'This short tour shows where things are and what each one does. Use Next or the arrow keys. Press Esc to leave at any time.' },
    { title: 'Home', text: 'Back to the front page, with a quick look at what ASRA is and what is coming up.', t: navLink('/') },
    { title: 'ASRA Board Members', text: 'See who serves on the ASRA board and how to reach them.', t: navLink('/board/') },
    { title: 'Member Collaboration Forum', text: 'A members only place to ask questions and trade ideas with peers across the special risk industry. You sign in to use it.', t: navLink('/forum/') },
    { title: 'ASRA Insights Articles', text: 'Topical insights from around the industry.', t: navLink('/insights/') },
    { title: 'Brokers and Carriers Who Specialize in A&H', text: 'Profiles of the carriers, administrators, brokers and assistance providers that belong to ASRA.', t: navLink('/members/') },
    { title: 'Upcoming ASRA Events', text: 'Dates, places and registration for ASRA gatherings, including the holiday party and golf outing.', t: navLink('/events/') },
    { title: 'Upcoming Industry Events', text: 'A calendar of other conferences and meetings across the industry, so you can plan your year.', t: navLink('/resources/upcoming-industry-events/') },
    { title: 'Suggestion Box', text: 'Want a new feature or have an idea for the site or the association? Drop it in the box.', t: ['#mainNav a.sugbox'] },
    { title: 'Contact Us', text: 'Send a question or a note to ASRA. A real person reads it.', t: navLink('/contact/') },
    { title: 'Member sign in', text: 'Members sign in here with an email address and password. Once signed in, you can also update your member profile and photo.', t: ['#signinLink', '#sideNav .sidesignin'] },
    { title: 'Join ASRA', text: 'Not sure if you are a member? Anyone who attended an ASRA event in the past 12 months is automatically a member and can get a free login. Start here to check or to apply.', t: ['#sideNav a[href="/join/"]'], side: true },
    { title: 'Find a page', text: 'Every page on the site is listed here. Type a word in the box to narrow the list, or use the groups below.', t: ['#sideNav #sideFind'], side: true },
    { title: 'For Members', text: 'The tools and reference pages ASRA members use most. The next few steps show each one.', t: [grp('for members')], side: true },
    { title: 'Bylaws', text: 'The rules that govern the association.', t: ['#sideNav a[href="/bylaws/"]'], side: true },
    { title: 'Data Resources Hub', text: 'A finder for the public data sources the industry relies on, with notes on what each one offers.', t: ['#sideNav a[href="/resources/data-resources-hub/"]'], side: true },
    { title: 'Industry Job Postings', text: 'Open jobs across the special risk industry. The list is refreshed every week.', t: ['#sideNav a[href="/jobs/"]'], side: true },
    { title: 'Industry Associations and Resources', text: 'Other industry groups and professional organizations worth knowing.', t: ['#sideNav a[href="/resources/insurance-industry-associations/"]'], side: true },
    { title: 'Global Insurance Regulator Contacts', text: 'Contact details for state insurance departments and other regulators.', t: ['#sideNav a[href="/resources/insurance-regulators/"]'], side: true },
    { title: 'Member Directory', text: 'Look up fellow members and their companies.', t: ['#sideNav a[href="/resources/member-directory/"]'], side: true },
    { title: 'Past Event Presentations', text: 'Slides and materials from earlier ASRA events, for members who could not attend or want a refresher.', t: ['#sideNav a[href="/presentations/"]'], side: true },
    { title: 'Pro Rata Calculator', text: 'Work out a pro rata cancellation refund in seconds. Enter the details and spin the wheel. It is for convenience only, so check results against your approved tools.', t: ['#sideNav a[href="/resources/pro-rata-calculator/"]'], side: true },
    { title: 'SERFF State Filings', text: 'Shortcuts for finding rate and form filings by state.', t: ['#sideNav a[href="/resources/serff-state-filings/"]'], side: true },
    { title: 'A&H Lines of Business', text: 'Plain language topic pages on accident and health lines, each with related articles, regulators and companies.', t: [grp('a&h lines of business')], side: true },
    { title: 'You are all set', text: 'That is the tour. You can take it again any time with the Take a Tour button. Welcome to ASRA.' }
  ];

  /* ---------- helpers ---------- */
  function visible(el) { return !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'); }
  var sideNav = function () { return doc.getElementById('sideNav'); };
  var changed = { drawer: false, collapsed: false, menu: false, shut: [] };
  function reveal(el) {
    var sn = sideNav();
    if (sn && sn.contains(el)) {
      if (phone.matches && !sn.classList.contains('open')) { sn.classList.add('open'); root.classList.add('drawer-open'); changed.drawer = true; }
      if (!phone.matches && root.classList.contains('side-collapsed')) { root.classList.remove('side-collapsed'); changed.collapsed = true; }
      var g = el.closest('.sidegrp');
      if (g && g.classList.contains('shut')) { g.classList.remove('shut'); changed.shut.push(g); }
      var sg = el.closest('.sidesubg');
      if (sg && sg.classList.contains('shut')) { sg.classList.remove('shut'); changed.shut.push(sg); }
    }
    var mn = doc.getElementById('mainNav'), mb = doc.getElementById('menuBtn');
    if (mn && mn.contains(el) && mb && visible(mb) && !mn.classList.contains('open') && !visible(el)) { mn.classList.add('open'); mb.setAttribute('aria-expanded', 'true'); changed.menu = true; }
  }
  function find(t) {
    for (var i = 0; i < t.length; i++) {
      var c = t[i], el = typeof c === 'function' ? c() : doc.querySelector(c);
      if (!el) continue;
      reveal(el);
      if (visible(el)) {
        // an element inside a closed phone drawer still reports a box, so check the drawer is really open
        var sn = sideNav();
        if (sn && sn.contains(el) && phone.matches && !sn.classList.contains('open')) continue;
        return el;
      }
    }
    return null;
  }
  // after a step is shown, close the drawer again when the next target is not inside it (phone)
  function tidyFor(step) {
    var sn = sideNav();
    if (phone.matches && sn && changed.drawer && !step.side) { sn.classList.remove('open'); root.classList.remove('drawer-open'); changed.drawer = false; }
    var mn = doc.getElementById('mainNav'), mb = doc.getElementById('menuBtn');
    if (changed.menu && mn && step.side) { mn.classList.remove('open'); if (mb) mb.setAttribute('aria-expanded', 'false'); changed.menu = false; }
  }
  function restore() {
    var sn = sideNav();
    if (changed.drawer && sn) { sn.classList.remove('open'); root.classList.remove('drawer-open'); }
    if (changed.collapsed) root.classList.add('side-collapsed');
    var mn = doc.getElementById('mainNav'), mb = doc.getElementById('menuBtn');
    if (changed.menu && mn) { mn.classList.remove('open'); if (mb) mb.setAttribute('aria-expanded', 'false'); }
    changed.shut.forEach(function (g) { g.classList.add('shut'); });
    changed = { drawer: false, collapsed: false, menu: false, shut: [] };
  }

  /* ---------- the tour ---------- */
  var layer, spot, tip, idx = 0, list = [], current = null, opener = null;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function build() {
    layer = doc.createElement('div'); layer.id = 'tourLayer';
    spot = doc.createElement('div'); spot.id = 'tourSpot';
    tip = doc.createElement('div'); tip.id = 'tourTip'; tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-modal', 'true'); tip.setAttribute('aria-labelledby', 'tourH');
    doc.body.appendChild(layer); doc.body.appendChild(spot); doc.body.appendChild(tip);
    layer.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });
  }
  function place() {
    if (!tip) return;
    var r = current && visible(current) ? current.getBoundingClientRect() : null;
    if (r) {
      spot.className = ''; var pad = 5;
      spot.style.top = (r.top - pad) + 'px'; spot.style.left = (r.left - pad) + 'px'; spot.style.width = (r.width + pad * 2) + 'px'; spot.style.height = (r.height + pad * 2) + 'px';
    } else { spot.className = 'none'; spot.style.top = '50%'; spot.style.left = '50%'; }
    if (window.innerWidth <= 700) { tip.style.left = ''; tip.style.top = ''; return; }
    var tw = tip.offsetWidth, th = tip.offsetHeight, vw = window.innerWidth, vh = window.innerHeight, x, y;
    if (!r) { x = (vw - tw) / 2; y = (vh - th) / 2; }
    else if (r.left + r.width / 2 < 300 && r.right + tw + 24 < vw && r.height < vh * 0.6) { x = r.right + 16; y = r.top + r.height / 2 - th / 2; }
    else if (r.bottom + th + 20 < vh) { x = r.left + r.width / 2 - tw / 2; y = r.bottom + 14; }
    else if (r.top - th - 20 > 0) { x = r.left + r.width / 2 - tw / 2; y = r.top - th - 14; }
    else { x = vw - tw - 16; y = vh - th - 16; }
    tip.style.left = Math.max(12, Math.min(vw - tw - 12, x)) + 'px';
    tip.style.top = Math.max(12, Math.min(vh - th - 12, y)) + 'px';
  }
  function nudge() {
    if (!current || window.innerWidth > 700) return;
    var tr = tip.getBoundingClientRect(), r = current.getBoundingClientRect();
    if (r.bottom > tr.top - 12) {
      var d = r.bottom - tr.top + 24, sn = sideNav();
      if (sn && sn.contains(current) && sn.scrollHeight > sn.clientHeight) sn.scrollTop += d; else window.scrollBy(0, d);
    }
  }
  function show(i) {
    idx = i; var step = list[i].step; tidyFor(step);
    current = list[i].el = step.t ? find(step.t) || list[i].el : null;
    if (current) { try { current.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e) { current.scrollIntoView(); } }
    var n = list.length, last = i === n - 1;
    tip.innerHTML = '<p class="tcount">Step ' + (i + 1) + ' of ' + n + '</p><div class="tbar"><i style="width:' + Math.round((i + 1) / n * 100) + '%"></i></div>' +
      '<h2 id="tourH">' + esc(step.title) + '</h2><p>' + esc(step.text) + '</p>' +
      '<div class="trow"><button type="button" class="tback"' + (i === 0 ? ' disabled' : '') + '>Back</button><button type="button" class="tnext">' + (last ? 'Finish' : (i === 0 ? 'Start the tour' : 'Next')) + '</button>' +
      (last ? '' : '<button type="button" class="tskip">Skip tour</button>') + '</div>';
    tip.querySelector('.tback').onclick = function () { if (idx > 0) show(idx - 1); };
    tip.querySelector('.tnext').onclick = function () { if (idx < list.length - 1) show(idx + 1); else end(); };
    var sk = tip.querySelector('.tskip'); if (sk) sk.onclick = end;
    tip.querySelector('.tnext').focus({ preventScroll: true });
    place(); setTimeout(function () { nudge(); place(); }, 60);
    setTimeout(place, 320);
  }
  function onKey(e) {
    if (!tip) return;
    if (e.key === 'Escape') { e.preventDefault(); end(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (idx < list.length - 1) show(idx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (idx > 0) show(idx - 1); }
    else if (e.key === 'Tab') {
      var bs = [].slice.call(tip.querySelectorAll('button:not([disabled])')); if (!bs.length) return;
      var f = bs.indexOf(doc.activeElement);
      if (e.shiftKey && f <= 0) { e.preventDefault(); bs[bs.length - 1].focus(); }
      else if (!e.shiftKey && f === bs.length - 1) { e.preventDefault(); bs[0].focus(); }
      else if (f < 0) { e.preventDefault(); bs[0].focus(); }
    }
  }
  function end() {
    doc.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true);
    [layer, spot, tip].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
    layer = spot = tip = null; current = null; restore();
    if (opener && doc.contains(opener)) { try { opener.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    if (location.hash === '#tour') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ } }
  }
  function start(from) {
    if (tip) return;
    opener = from || doc.activeElement;
    var mn = doc.getElementById('mainNav'), mb = doc.getElementById('menuBtn');
    if (mn && mb && visible(mb) && mn.classList.contains('open') && !sideNav()) { /* menu already open: keep it */ }
    build(); list = [];
    STEPS.forEach(function (s) {
      if (!s.t) { list.push({ step: s, el: null }); return; }
      var el = find(s.t); if (el) list.push({ step: s, el: el });
    });
    // opening menus above may have changed layout; close what the first real step does not need
    restore();
    doc.addEventListener('keydown', onKey, true); window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    show(0);
  }

  /* ---------- the buttons ---------- */
  var ICON = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="currentColor"/></svg>';
  function addButtons() {
    var nav = doc.getElementById('mainNav');
    if (nav && !doc.getElementById('tourBtn')) {
      var a = doc.createElement('a'); a.id = 'tourBtn'; a.className = 'tourbtn'; a.href = '#tour'; a.setAttribute('role', 'button');
      a.title = 'A quick guided tour of the site'; a.innerHTML = ICON + 'Take a Tour';
      var feat = nav.querySelector('a.forumfeat'), sug = nav.querySelector('a.sugbox'), contact = nav.querySelector('a[href="/contact/"]');
      if (contact && contact.nextSibling) nav.insertBefore(a, contact.nextSibling); else if (feat) nav.insertBefore(a, feat); else if (sug) nav.insertBefore(a, sug); else nav.appendChild(a);
    }
    if (nav && !doc.getElementById('joinBtn')) {
      var j = doc.createElement('a'); j.id = 'joinBtn'; j.className = 'joinbtn'; j.href = '/join/'; j.target = '_blank'; j.rel = 'noopener'; j.textContent = 'Join ASRA';
      var tb = doc.getElementById('tourBtn'), ct = nav.querySelector('a[href="/contact/"]');
      var ft = nav.querySelector('a.forumfeat'), sg = nav.querySelector('a.sugbox'); if (ft) nav.insertBefore(j, ft); else if (sg) nav.insertBefore(j, sg); else if (ct) nav.insertBefore(j, ct.nextSibling); else nav.appendChild(j);
    }
    var sn = sideNav();
    if (sn && !doc.getElementById('tourBtnSide')) {
      var b = doc.createElement('button'); b.type = 'button'; b.id = 'tourBtnSide'; b.className = 'tourbtn'; b.innerHTML = ICON + 'Take a Tour';
      var head = sn.querySelector('.sidehead'); if (head && head.nextSibling) sn.insertBefore(b, head.nextSibling); else sn.insertBefore(b, sn.firstChild);
    }
  }
  doc.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#tourBtn,#tourBtnSide') : null; if (!t) return;
    e.preventDefault();
    if (t.id === 'tourBtnSide') { var s = sideNav(); if (s) { s.classList.remove('open'); root.classList.remove('drawer-open'); } }
    start(t);
  }, true);
  function init() { addButtons(); if (location.hash === '#tour') setTimeout(function () { start(null); }, 500); }
  window.ASRATour = { start: start, end: end };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
