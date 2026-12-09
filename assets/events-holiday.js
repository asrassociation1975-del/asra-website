/* Upcoming Events page: seasonal holiday theme (Hanukkah and Christmas) and a flashing countdown badge on the event card. */
(function () {
  'use strict';
  function nyDate(d) { var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); return p; }
  function dayNum(s) { var a = s.split('-'); return Date.UTC(+a[0], +a[1] - 1, +a[2]) / 86400000; }
  var today = nyDate(new Date());
  /* Theme runs from December 1 through December 31, 2026. */
  var on = today >= '2026-12-01' && today <= '2026-12-31';
  var main = document.getElementById('main');
  if (on && main) {
    document.body.classList.add('holiday');
    var head = main.querySelector('.page-head');
    if (head && !head.querySelector('.hol-art')) {
      var snow = document.createElement('div'); snow.className = 'hol-snow'; snow.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 34; i++) { var f = document.createElement('i'); f.style.left = (Math.random() * 100) + '%'; var s = 3 + Math.random() * 5; f.style.width = f.style.height = s + 'px'; f.style.animationDuration = (5 + Math.random() * 6) + 's'; f.style.animationDelay = (-Math.random() * 9) + 's'; f.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px'); snow.appendChild(f); }
      head.insertBefore(snow, head.firstChild);
      var menorah = '<svg viewBox="0 0 150 130" role="img" aria-label="Menorah"><g fill="#f2c14e"><rect x="68" y="40" width="14" height="70" rx="3"/><rect x="40" y="108" width="70" height="10" rx="4"/><rect x="62" y="96" width="26" height="14" rx="3"/></g><g fill="none" stroke="#f2c14e" stroke-width="6" stroke-linecap="round"><path d="M75 92 C75 92 56 92 44 78 L44 52"/><path d="M75 92 C75 92 94 92 106 78 L106 52"/><path d="M75 92 C75 92 40 92 24 72 L24 52"/><path d="M75 92 C75 92 110 92 126 72 L126 52"/></g><g fill="#fff"><rect x="21" y="38" width="6" height="14" rx="1"/><rect x="41" y="38" width="6" height="14" rx="1"/><rect x="72" y="26" width="6" height="14" rx="1"/><rect x="103" y="38" width="6" height="14" rx="1"/><rect x="123" y="38" width="6" height="14" rx="1"/></g><g fill="#ffb02e" class="hol-fl"><ellipse class="hol-flame" cx="24" cy="31" rx="4" ry="7"/><ellipse class="hol-flame" cx="44" cy="31" rx="4" ry="7"/><ellipse class="hol-flame" cx="75" cy="19" rx="4" ry="7"/><ellipse class="hol-flame" cx="106" cy="31" rx="4" ry="7"/><ellipse class="hol-flame" cx="126" cy="31" rx="4" ry="7"/></g></svg>';
      var tree = '<svg viewBox="0 0 110 130" role="img" aria-label="Christmas tree"><polygon points="55,8 61,22 77,22 64,32 70,48 55,38 40,48 46,32 33,22 49,22" fill="#f2c14e"/><polygon points="55,26 90,70 20,70" fill="#1f7a3d"/><polygon points="55,48 98,96 12,96" fill="#2a8f4d"/><polygon points="55,70 106,116 4,116" fill="#1f7a3d"/><rect x="48" y="116" width="14" height="12" fill="#7a4a21"/><circle class="hol-orn" cx="50" cy="60" r="4" fill="#c8102e"/><circle class="hol-orn" cx="66" cy="82" r="4" fill="#f2c14e"/><circle class="hol-orn" cx="40" cy="86" r="4" fill="#2a6fdb"/><circle class="hol-orn" cx="58" cy="104" r="4" fill="#c8102e"/><circle class="hol-orn" cx="80" cy="106" r="4" fill="#f2c14e"/><circle class="hol-orn" cx="28" cy="106" r="4" fill="#fff"/></svg>';
      var art = document.createElement('div'); art.className = 'hol-art'; art.setAttribute('aria-hidden', 'true'); art.innerHTML = menorah + tree; head.appendChild(art);
      var wrap = head.querySelector('.wrap'); if (wrap) { var g = document.createElement('p'); g.className = 'hol-greet'; g.textContent = 'Happy Hanukkah and Merry Christmas from the ASRA Board'; wrap.insertBefore(g, wrap.firstChild); }
    }
  }
  /* Flashing countdown badge on the next event card. */
  var card = document.getElementById('evtCard');
  if (card && card.getAttribute('data-end') && !card.hidden) {
    var evDay = nyDate(new Date(card.getAttribute('data-end')));
    var diff = dayNum(evDay) - dayNum(today), label = '';
    if (diff === 0) label = 'Today'; else if (diff === 1) label = 'Tomorrow'; else if (diff === 2) label = 'In 2 days';
    if (label && !card.querySelector('.hol-flash')) {
      var b = document.createElement('div'); b.className = 'hol-flash'; b.textContent = label; b.setAttribute('role', 'status');
      var body = card.querySelector('.evtbody'); if (body) body.insertBefore(b, body.firstChild);
    }
  }
})();
