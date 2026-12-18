/* Novreza Ridwansyah — Portfolio
   Interactions rebuilt from the original Framer site:
   text blur-in, scroll-linked hero cards, card reveal, tool stagger,
   spring cursor, logo ticker, nav, floating contact pill, footer word cycle. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(.4,0,.2,1)';

  /* ---------- opened from disk (file://): folder links -> index.html ---------- */
  if (location.protocol === 'file:' || /\.html$/.test(location.pathname)) {
    $$('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (/^(https?:|mailto:|tel:|#)/.test(h)) return;
      var p = h.split('#');
      if (!p[0]) return;
      if (/\/$/.test(p[0]) || /^\.\.?$/.test(p[0])) p[0] = p[0].replace(/\/?$/, '/') + 'index.html';
      a.setAttribute('href', p.join('#'));
    });
  }

  /* ---------- split [data-words] into word spans ---------- */
  function split(el) {
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    var base = parseFloat(el.getAttribute('data-delay') || 0);
    $$('.w', el).forEach(function (w, i) { w.style.transitionDelay = (base + i * 0.053).toFixed(3) + 's'; });
  }
  $$('[data-words]').forEach(split);

  /* ---------- reveal when in view ---------- */
  function setDelay(el) {
    var d = el.getAttribute('data-delay');
    if (d && !el.hasAttribute('data-words')) el.style.transitionDelay = d + 's';
  }
  var revealSel = '[data-words],.blk,.fade,.tool,.photo .soc a';
  $$(revealSel).forEach(setDelay);
  if (reduce || !('IntersectionObserver' in window)) {
    $$(revealSel).forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.01, rootMargin: '0px 0px -40px 0px' });
    $$(revealSel).forEach(function (el) { io.observe(el); });
  }

  /* ---------- logo tickers (~77px/s, right to left) ---------- */
  $$('.ticker .track').forEach(function (t) {
    var x = 0, half = 0, last = performance.now();
    function measure() { half = t.scrollWidth / 2; }
    measure(); window.addEventListener('resize', measure);
    $$('img', t).forEach(function (i) { if (!i.complete) i.addEventListener('load', measure); });
    function step(now) {
      var dt = Math.min(64, now - last); last = now;
      if (!reduce && half) { x -= 77 * dt / 1000; if (-x >= half) x += half; t.style.transform = 'translate3d(' + x + 'px,0,0)'; }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

  /* ---------- nav ---------- */
  var nav = $('#nav'), speak = $('#speak'), foot = $('footer');
  if (nav) {
    var dots = $('.dots', nav);
    dots.addEventListener('click', function (e) { e.stopPropagation(); nav.classList.add('open'); });
    nav.addEventListener('mouseenter', function () { if (nav.classList.contains('compact')) nav.classList.add('open'); });
    nav.addEventListener('mouseleave', function () { nav.classList.remove('open'); });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target)) nav.classList.remove('open'); });
  }
  function onScroll() {
    var y = window.scrollY;
    if (nav) {
      var c = y > 60;
      if (c !== nav.classList.contains('compact')) { nav.classList.toggle('compact', c); if (!c) nav.classList.remove('open'); }
    }
    if (speak) {
      var footVisible = foot && foot.getBoundingClientRect().top < window.innerHeight - 40;
      speak.classList.toggle('show', y > 100 && !footVisible);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- home: cards start stacked in the hero and fly into the grid while scrolling ---------- */
  var grid = $('.latest .grid');
  if (grid) {
    var cards = $$('.proj', grid);
    // [tx, ty, rotateDeg, scale] at scroll 0, measured from the Framer site
    var DESK = [[530, -850, 10, .7], [80, -850, 15, .7], [480, -1250, -5, .7], [30, -1200, 5, .7]];
    var TAB = [[400, -775, 10, .6], [90, -775, 15, .6], [380, -1050, -5, .6], [50, -1010, 5, .6]];
    var Z = [3, 0, 1, 2];
    cards.forEach(function (c, i) { c.style.zIndex = Z[i]; });
    var cur = 0, target = 0, end = 1, from = null;
    function layout() {
      var w = window.innerWidth;
      from = w >= 1200 ? DESK : (w >= 810 ? TAB : null);
      var r = grid.getBoundingClientRect();
      end = Math.max(1, r.top + window.scrollY - 0.28 * window.innerHeight);
    }
    function apply(p) {
      cards.forEach(function (c, i) {
        if (!from || !from[i]) { c.style.transform = ''; return; }
        var f = from[i], q = 1 - p;
        c.style.transform = 'perspective(1200px) translate3d(' + (f[0] * q).toFixed(2) + 'px,' + (f[1] * q).toFixed(2) + 'px,0) rotate(' + (f[2] * q).toFixed(3) + 'deg) scale(' + (f[3] + (1 - f[3]) * p).toFixed(4) + ')';
      });
    }
    layout(); window.addEventListener('resize', function () { layout(); apply(cur); });
    target = cur = Math.min(1, window.scrollY / end); apply(cur);
    (function tick() {
      target = Math.min(1, Math.max(0, window.scrollY / end));
      cur += (target - cur) * (reduce ? 1 : 0.14);
      if (Math.abs(target - cur) < 0.0005) cur = target;
      apply(cur);
      if (window.__setLanded) window.__setLanded(!from || cur > 0.92);
      requestAnimationFrame(tick);
    })();

    // whole grid appears on load: opacity 0, scale .8, y 200 -> rest (0.5s)
    if (!reduce) {
      grid.animate([{ opacity: 0, transform: 'translateY(200px) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: EASE, fill: 'both' });
    }

    // while the cards sit in the hero only the images show; once they land in the grid
    // the thumbnails unfold and the titles slide in from the left (reverses when scrolling back up)
    var thumbs = cards.map(function (c) { return $('.thumb', c); }), inner = cards.map(function (c) { return $('.thumb .ic', c); });
    var metas = [];
    cards.forEach(function (c) { $$('.meta .l,.meta .v', c).forEach(function (x) { metas.push(x); }); });
    var landed = null;
    function setLanded(on, instant) {
      if (on === landed) return;
      landed = on;
      grid.classList.toggle('air', !on);
      cards.forEach(function (c) { if (on) c.setAttribute('data-cursor', 'View Project'); else c.removeAttribute('data-cursor'); });
      var tr = instant || reduce ? 'none' : null;
      thumbs.forEach(function (t) { t.style.transition = tr || 'transform .5s ' + EASE; t.style.transform = on ? 'none' : 'translateY(-27px) scaleY(.87)'; });
      inner.forEach(function (t) { t.style.transition = tr || 'transform .5s ' + EASE; t.style.transform = on ? 'none' : 'translateY(27px) scaleY(1.15)'; });
      metas.forEach(function (x) { x.style.transition = tr || 'transform .6s ' + EASE + ',opacity .6s ' + EASE; x.style.opacity = on ? 1 : 0; x.style.transform = on ? 'none' : 'translateX(-50%)'; });
    }
    setLanded(!from || cur > 0.92, true);
    window.__setLanded = setLanded;
  }

  /* ---------- footer word cycle ---------- */
  var list = $('.cycle .cyc');
  if (list) {
    var spans = $$('span', list), idx = 0, h = function () { return spans[0].offsetHeight; };
    setInterval(function () {
      spans[idx].classList.remove('on');
      idx++;
      list.style.transition = '';
      list.style.transform = 'translateY(' + (-idx * h()) + 'px)';
      spans[idx].classList.add('on');
      if (idx === spans.length - 1) {       // last item is a copy of the first: jump back silently
        setTimeout(function () {
          list.style.transition = 'none'; spans[idx].classList.remove('on');
          idx = 0; spans[0].style.transition = 'none'; spans[0].classList.add('on');
          list.style.transform = 'translateY(0)';
          void list.offsetHeight; list.style.transition = ''; spans[0].style.transition = '';
        }, 900);
      }
    }, 2500);
  }

  /* ---------- work history "Show all" ---------- */
  var hist = $('#hist'), sa = $('#showall');
  if (hist && sa) sa.addEventListener('click', function () {
    var o = hist.classList.toggle('open');
    $('span', sa).textContent = o ? 'Show less' : 'Show all';
  });

  /* ---------- "Request a quote" panel (Contact buttons) ---------- */
  var quote = $('#quote');
  if (quote) {
    var lastFocus = null;
    var openQ = function () { lastFocus = document.activeElement; quote.classList.add('open'); quote.setAttribute('aria-hidden', 'false'); document.body.classList.add('q-lock'); setTimeout(function () { var f = $('#q-name'); if (f) f.focus({ preventScroll: true }); }, 350); if (nav) nav.classList.remove('open'); };
    var closeQ = function () { quote.classList.remove('open'); quote.setAttribute('aria-hidden', 'true'); document.body.classList.remove('q-lock'); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); };
    $$('[data-quote]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openQ(); }); });
    $$('[data-close]', quote).forEach(function (b) { b.addEventListener('click', closeQ); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && quote.classList.contains('open')) closeQ(); });
    var form = $('#q-form'), note = $('#q-note');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = $('#q-name').value.trim(), m = $('#q-email').value.trim(), msg = $('#q-msg').value.trim();
      if (!n || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { note.hidden = false; note.textContent = 'Please fill in your name and a valid email.'; return; }
      var to = form.getAttribute('data-email') || '';
      var fs = form.getAttribute('data-formspree');
      if (fs) {
        // Sends straight to your inbox through Formspree (set the ID in the CMS)
        var btn = $('.q-send span', form), label = btn.textContent;
        btn.textContent = 'Sending…';
        fetch('https://formspree.io/f/' + fs, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(form) })
          .then(function (r) { if (!r.ok) throw r; form.reset(); note.hidden = false; note.textContent = 'Thanks! Your message has been sent.'; })
          .catch(function () { note.hidden = false; note.textContent = 'Something went wrong. Please email ' + to + '.'; })
          .then(function () { btn.textContent = label; });
        return;
      }
      // No form service set: open the visitor's email app with the message ready
      var subject = 'Project inquiry from ' + n;
      var body = msg + '\n\n— ' + n + ' (' + m + ')';
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      note.hidden = false; note.textContent = 'Your email app should open with the message ready. If it does not, write to ' + to + '.';
    });
  }

  /* ---------- custom cursor ----------
     Default: 16px frosted dot, 20px right/below the pointer, mix-blend exclusion
     [data-cursor="grow"]: 20px dot under the pointer (case-study images)
     [data-cursor="View Project"]: label pill under the pointer (project cards)
     Follows the pointer with a critically damped spring. */
  var fine = window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (fine && !reduce) {
    var c = document.createElement('div');
    c.className = 'cursor';
    c.innerHTML = '<div class="dot"><span></span></div>';
    document.body.appendChild(c);
    var dot = $('.dot', c), lab = $('span', c);
    var mx = -100, my = -100, x = 0, y = 0, vx = 0, vy = 0, mode = '', started = false, lastT = 0;
    var W = 12; // spring angular frequency (rad/s)
    function targetPos() {
      var w = dot.offsetWidth;
      if (mode === '') return [mx + 20 - w / 2, my + 20];
      return [mx - w / 2, my];
    }
    function frame(t) {
      var dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
      var tp = targetPos();
      var ax = W * W * (tp[0] - x) - 2 * W * vx, ay = W * W * (tp[1] - y) - 2 * W * vy;
      vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt;
      c.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
      requestAnimationFrame(frame);
    }
    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      var t = e.target.closest ? e.target.closest('[data-cursor]') : null;
      var v = t ? t.getAttribute('data-cursor') : '';
      if (v !== mode) {
        mode = v;
        c.classList.toggle('grow', v === 'grow');
        c.classList.toggle('label', !!v && v !== 'grow');
        if (v && v !== 'grow') lab.textContent = v;
      }
      if (!started) { started = true; var p = targetPos(); x = p[0]; y = p[1]; c.classList.add('live'); requestAnimationFrame(frame); }
      else c.classList.add('live');
    });
    document.documentElement.addEventListener('mouseleave', function () { c.classList.remove('live'); });
  }
})();

/* video sound toggle */
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.vsnd'); if (!b) return;
  var v = b.parentNode.querySelector('video'); if (!v) return;
  v.muted = !v.muted; if (!v.muted) { try { v.currentTime = 0; } catch (_) {} v.play(); }
  b.classList.toggle('is-on', !v.muted);
  b.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Turn sound off');
  b.querySelector('span').textContent = v.muted ? 'Sound on' : 'Mute';
});
