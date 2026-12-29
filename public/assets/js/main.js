/* Llansannan Community Council — main.js */

/* ── Language ────────────────────────────────────────────────────────────── */
/* English and Welsh are separate pages (Welsh lives under /cy/), so the     */
/* language switch is an ordinary link and nothing is stored in the browser. */

/* ── Mobile nav ──────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', function() {
  const hamburger = document.getElementById('hamburger');
  const mobNav = document.getElementById('mob-nav');

  if (hamburger && mobNav) {
    hamburger.addEventListener('click', function() {
      const isOpen = mobNav.classList.toggle('open');
      hamburger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      mobNav.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    });

    // Close mobile nav on outside click
    document.addEventListener('click', function(e) {
      if (!hamburger.contains(e.target) && !mobNav.contains(e.target)) {
        mobNav.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        mobNav.setAttribute('aria-hidden', 'true');
      }
    });

    // Close on Escape
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && mobNav.classList.contains('open')) {
        mobNav.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        mobNav.setAttribute('aria-hidden', 'true');
        hamburger.focus();
      }
    });
  }

  // Mark active nav link
  // The menu links and the page address are in the same language, so they can be compared directly.
  const currentPath = window.location.pathname;
  const isHomeHref = h => h === '/' || h === '/cy/';
  document.querySelectorAll('.nav-links a.nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href && !isHomeHref(href) && currentPath.startsWith(href)) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    } else if (isHomeHref(href) && currentPath === href) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    }
  });
});

/* ── PDF links open in a new window ──────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('a[href$=".pdf"], a[href*=".pdf?"]').forEach(function(a) {
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener noreferrer');
    var s = document.createElement('span');
    s.className = 'new-window-note';
    s.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
    s.textContent = ' (opens in a new window / yn agor mewn ffenestr newydd)';
    a.appendChild(s);
  });
});

/* ── Live "next meeting" (UK time) ───────────────────────────────────────── */
/* Pages are built ahead of time, so the next meeting is re-worked-out here  */
/* from the real clock. A meeting counts as over 3 hours after it starts.    */
function llUkStamp() {
  var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  var g = function (t) { return p.filter(function (x) { return x.type === t; })[0].value; };
  return g('year') + '-' + g('month') + '-' + g('day') + 'T' + g('hour') + ':' + g('minute');
}

document.addEventListener('DOMContentLoaded', function () {
  var stamp;
  try { stamp = llUkStamp(); } catch (e) { return; }

  // Homepage banner
  var nm = document.querySelector('.next-meeting[data-schedule]');
  if (nm) {
    try {
      var list = JSON.parse(nm.getAttribute('data-schedule'));
      var next = list.filter(function (m) { return m.end >= stamp; })[0];
      var wrap = document.getElementById('next-meeting-wrap');
      if (!next) { if (wrap) wrap.hidden = true; }
      else {
        var set = function (k, v) { var el = nm.querySelector('[data-nm="' + k + '"]'); if (el) el.textContent = v; };
        set('date_cy', next.date_cy); set('date_en', next.date_en);
        set('meta_cy', next.time + ' — ' + next.location_cy);
        set('meta_en', next.time + ' — ' + next.location_en);
      }
    } catch (e) {}
  }

  // Meetings table
  // The table lists the latest meeting first, so the row order cannot be
  // used to find the next one: it is the unfinished meeting with the
  // EARLIEST end time.
  var rows = document.querySelectorAll('tr[data-end]');
  var nextEnd = null;
  rows.forEach(function (tr) {
    var end = tr.getAttribute('data-end');
    if (end >= stamp && (nextEnd === null || end < nextEnd)) nextEnd = end;
  });
  rows.forEach(function (tr) {
    var isNext = nextEnd !== null && tr.getAttribute('data-end') === nextEnd;
    tr.classList.toggle('next-row', isNext);
    var badge = tr.querySelector('.nm-badge');
    if (badge) badge.hidden = !isNext;
  });
});

// Cymraeg prompt: on the English pages, offer the Welsh version to visitors whose
// browser is set to Welsh. Shown only when someone arrives from outside the site
// (so it never nags while browsing), never redirects, and stores nothing.
document.addEventListener('DOMContentLoaded', function () {
  if (document.documentElement.getAttribute('data-lang') !== 'en') return;
  var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
  var wantsWelsh = langs.some(function (l) { return /^cy\b/i.test(l); });
  if (!wantsWelsh) return;
  var ref = document.referrer;
  var arrivedFromOutside = !ref || ref.indexOf(location.origin) !== 0;
  if (!arrivedFromOutside) return;
  var alt = document.querySelector('link[rel="alternate"][hreflang="cy"]');
  if (!alt) return;
  var bar = document.createElement('div');
  bar.className = 'cy-prompt';
  bar.setAttribute('lang', 'cy');
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Cymraeg');
  var text = document.createElement('span');
  text.textContent = 'Mae’r dudalen hon ar gael yn Gymraeg.';
  var go = document.createElement('a');
  go.href = alt.getAttribute('href');
  go.textContent = 'Darllen yn Gymraeg';
  var close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('aria-label', 'Cau');
  close.textContent = '×';
  close.addEventListener('click', function () { bar.remove(); });
  bar.appendChild(text); bar.appendChild(go); bar.appendChild(close);
  document.body.insertBefore(bar, document.body.firstChild);
});
