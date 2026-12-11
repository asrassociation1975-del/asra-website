/* Upcoming Events page: an event card (.evt with data-end) removes itself once its end time has passed.
   When no upcoming events remain, the "planning the next great event" message shows instead. */
(function () {
  'use strict';
  function run() {
    var now = Date.now(), left = 0;
    document.querySelectorAll('.evt[data-end]').forEach(function (c) {
      var t = Date.parse(c.getAttribute('data-end'));
      if (!isNaN(t) && t < now) c.remove(); else left++;
    });
    var empty = document.getElementById('evtEmpty');
    if (empty) empty.hidden = left > 0;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
