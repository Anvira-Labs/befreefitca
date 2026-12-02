/* Befree Inc: menu, theme toggle and contact form. No dependencies. */
(function () {
  var d = document, root = d.documentElement, KEY = 'befree-theme';

  // Mobile menu
  var btn = d.getElementById('menu-btn'), mob = d.getElementById('mobile');
  if (btn && mob) {
    var close = function () { mob.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', function () {
      btn.setAttribute('aria-expanded', mob.classList.toggle('open') ? 'true' : 'false');
    });
    mob.addEventListener('click', function (e) { if (e.target.tagName === 'A') close(); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mob.classList.contains('open')) { close(); btn.focus(); }
    });
  }

  // Theme toggle: an explicit choice is stored; otherwise the system setting applies.
  // The inline head script applies the stored choice before first paint.
  var tb = d.getElementById('theme-btn');
  var sys = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function current() {
    var t = root.getAttribute('data-theme');
    if (t === 'dark' || t === 'light') return t;
    return sys && sys.matches ? 'dark' : 'light';
  }
  function sync() {
    if (tb) tb.setAttribute('aria-pressed', current() === 'dark' ? 'true' : 'false');
  }
  if (tb) {
    tb.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(KEY, next); } catch (e) { /* storage blocked: choice lasts for this page only */ }
      sync();
    });
    if (sys) {
      var onSys = function () { sync(); };
      if (sys.addEventListener) sys.addEventListener('change', onSys); else if (sys.addListener) sys.addListener(onSys);
    }
    sync();
  }

  // Contact form: opens the visitor's mail app with a prefilled message (no third-party form service).
  var f = d.getElementById('contact-form');
  if (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(f);
      var subject = 'Enquiry: ' + (fd.get('topic') || 'Befree Inc');
      var body = 'Name: ' + fd.get('name') + '\nCompany: ' + fd.get('company') + '\nEmail: ' + fd.get('email') + '\n\n' + fd.get('message');
      window.location.href = 'mailto:info@befreefit.ca?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    });
  }
})();
