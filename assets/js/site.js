(function () {
  var d = document, root = d.documentElement;
  root.classList.add('js');
  var mq = function (q) { return window.matchMedia ? window.matchMedia(q).matches : false; };
  var reduce = mq('(prefers-reduced-motion: reduce)');
  var fine = mq('(hover: hover) and (pointer: fine)');
  var hasIO = 'IntersectionObserver' in window;
  function all(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }

  var btn = d.getElementById('menu-btn');
  var mob = d.getElementById('mobile');
  if (btn && mob) {
    btn.addEventListener('click', function () {
      var open = mob.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
    });
    mob.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { mob.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mob.classList.contains('open')) { mob.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    });
  }

  // Scroll progress bar + glass nav state
  var nav = d.querySelector('.nav');
  var bar = d.createElement('div');
  bar.className = 'scroll-progress'; bar.setAttribute('aria-hidden', 'true');
  d.body.appendChild(bar);
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.pageYOffset || 0, h = root.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    if (nav) nav.classList.toggle('is-scrolled', y > 24);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Active-section indicator in the desktop nav
  var navList = d.querySelector('.nav nav');
  if (navList) {
    var links = all('a', navList), ind = d.createElement('span'), active = null;
    ind.className = 'nav-ind'; ind.setAttribute('aria-hidden', 'true');
    navList.appendChild(ind);
    var place = function () {
      if (!active || !active.offsetWidth) { ind.style.opacity = 0; return; }
      ind.style.opacity = 1;
      ind.style.transform = 'translateX(' + active.offsetLeft + 'px) scaleX(' + active.offsetWidth / 100 + ')';
    };
    var setActive = function (a) {
      if (active) active.classList.remove('is-active');
      active = a; if (a) a.classList.add('is-active');
      place();
    };
    links.forEach(function (a) { if (a.getAttribute('aria-current') === 'page') active = a; });
    var hashLinks = links.filter(function (a) { return (a.getAttribute('href') || '').charAt(0) === '#'; });
    if (hashLinks.length && hasIO) {
      var spy = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var a = hashLinks.filter(function (l) { return l.getAttribute('href') === '#' + e.target.id; })[0] || null;
          setActive(a);
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      all('main section[id]').forEach(function (s) { spy.observe(s); });
    }
    place();
    window.addEventListener('resize', place);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(place);
  }

  // Word-by-word blur-in for page headings
  function split(h) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = d.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(p)); return; }
            var s = d.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = p;
            frag.appendChild(s);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(h);
    h.classList.add('is-split');
  }
  if (!reduce) all('.hero h1, .page-hero h1').forEach(split);

  // Scroll reveals with sibling stagger; the reveal classes are dropped once done
  var reveals = all('.reveal');
  if (reduce || !hasIO) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var counts = [];
    reveals.forEach(function (el) {
      var p = el.parentNode, rec = counts.filter(function (r) { return r.p === p; })[0];
      if (!rec) { rec = { p: p, n: 0 }; counts.push(rec); }
      el.style.setProperty('--d', Math.min(rec.n++, 5) * 90 + 'ms');
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target; io.unobserve(el); el.classList.add('in');
        setTimeout(function () { el.classList.remove('reveal', 'in'); el.style.removeProperty('--d'); }, parseInt(el.style.getPropertyValue('--d'), 10) + 1500);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  }

  if (!reduce && hasIO) {
    var once = function (els, fn, th) {
      var o = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { o.unobserve(e.target); fn(e.target); } });
      }, { threshold: th || 0.6 });
      els.forEach(function (el) { o.observe(el); });
    };
    // Text scramble on monospace labels (fixed-width font, so no layout shift)
    var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    once(all('.eyebrow').filter(function (el) { return !el.children.length; }), function (el) {
      var txt = el.textContent, t0 = null, dur = 650;
      (function step(t) {
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / dur), lock = Math.floor(k * txt.length), out = '';
        for (var j = 0; j < txt.length; j++) {
          var ch = txt.charAt(j);
          out += (j < lock || !/[A-Za-z0-9]/.test(ch)) ? ch : glyphs.charAt((Math.random() * glyphs.length) | 0);
        }
        el.textContent = k < 1 ? out : txt;
        if (k < 1) requestAnimationFrame(step);
      })(performance.now());
    });
    // Count-up for numeric proof figures (final text is restored exactly)
    once(all('.proof b').filter(function (b) { return /^\d+\D/.test(b.textContent); }), function (b) {
      var txt = b.textContent, m = txt.match(/^(\d+)(.*)$/), n = +m[1], t0 = null;
      (function step(t) {
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3);
        b.textContent = k < 1 ? Math.round(n * e) + m[2] : txt;
        if (k < 1) requestAnimationFrame(step);
      })(performance.now());
    });
    // Infinite marquee (original chips stay in the accessibility tree, the clone is hidden)
    all('[data-marquee]').forEach(function (c) {
      var track = d.createElement('div'), set = d.createElement('div');
      track.className = 'marquee-track'; set.className = 'marquee-set';
      while (c.firstChild) set.appendChild(c.firstChild);
      var clone = set.cloneNode(true); clone.setAttribute('aria-hidden', 'true');
      track.appendChild(set); track.appendChild(clone);
      track.style.setProperty('--dur', Math.max(20, set.children.length * 3) + 's');
      c.appendChild(track); c.classList.add('is-marquee');
    });
  }

  // Pointer effects: spotlight cards, magnetic buttons, subtle tilt
  if (fine && !reduce) {
    all('.card, .metric, .cofounders li, .flow li, .proof > div').forEach(function (el) { el.classList.add('spot'); });
    d.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest('.spot');
      if (!c) return;
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
    all('.cta-row .btn, form .btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
    all('.phone, .avatar').forEach(function (el) {
      el.classList.add('tilt');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateX(' + (-y * 7) + 'deg) rotateY(' + (x * 7) + 'deg)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  // Contact form, delivered by Web3Forms. Without JS it still posts as a normal HTML form.
  // Success is only shown once the service confirms delivery; on failure the text stays in the form.
  var f = d.getElementById('contact-form');
  if (f) {
    var status = f.querySelector('.form-status'), submit = f.querySelector('button[type="submit"]');
    var show = function (text, sent) {
      status.hidden = false;
      status.classList.toggle('is-success', !!sent);
      status.textContent = text;
    };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var label = submit.textContent, company = f.elements.company.value.trim();
      var failed = 'Your message could not be sent. Please email info@befreefit.ca instead. Your text is still in the form so you can copy it.';
      f.elements.subject.value = 'befreefit.ca enquiry: ' + f.elements.topic.value + (company ? ' (' + company + ')' : '');
      submit.disabled = true;
      submit.textContent = 'Sending...';
      status.hidden = true;
      fetch(f.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(f) })
        .then(function (res) { return res.json().then(function (data) { return res.ok && data.success === true; }); })
        .then(function (sent) {
          if (sent) { f.reset(); show('Thanks, your message has been sent. We will reply by email.', true); } else { show(failed); }
        })
        .catch(function () { show(failed); })
        .then(function () { submit.disabled = false; submit.textContent = label; });
    });
  }
})();
