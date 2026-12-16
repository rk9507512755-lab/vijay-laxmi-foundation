/* Vijay Laxmi Foundation: mobile menu, scroll motion, current-section link and WhatsApp contact form. */
(function () {
  'use strict';

  var body = document.body;
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  /* ---------- menu ---------- */
  function setMenu(open) {
    body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  toggle.addEventListener('click', function () { setMenu(!body.classList.contains('nav-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && body.classList.contains('nav-open')) { setMenu(false); toggle.focus(); }
  });

  /* ---------- header turns white once the page moves ---------- */
  var root = document.documentElement;
  var hero = document.querySelector('.hero');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var drifting = calm ? [] : Array.prototype.slice.call(document.querySelectorAll('.frame, .join-photo'));
  var steps = calm ? [] : Array.prototype.slice.call(document.querySelectorAll('.step'));
  var stacked = window.matchMedia('(max-width: 900px)');
  var ticking = false;
  var clamp01 = function (x) { return Math.max(0, Math.min(1, x)); };

  /* One pass per frame: hero progress (--p), photo drift (--drift, -1..1), and for the mission
     steps how covered a card is (--under, phones) or how close it is to the middle (--near, wide). */
  function paint() {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight;
    if (calm) { body.classList.toggle('scrolled', y > 24); return; }
    /* read every size first, then write: mixing the two makes the browser redo layout for each photo */
    var heroH = hero.offsetHeight;
    var frames = drifting.map(function (el) { return el.getBoundingClientRect(); });
    var boxes = steps.map(function (el) { return el.getBoundingClientRect(); });

    body.classList.toggle('scrolled', y > 24);
    if (y < heroH) hero.style.setProperty('--p', Math.max(0, y / heroH).toFixed(4));
    drifting.forEach(function (el, i) {
      var r = frames[i];
      if (r.bottom < -100 || r.top > vh + 100) return;
      var d = ((r.top + r.height / 2) - vh / 2) / ((vh + r.height) / 2);
      el.style.setProperty('--drift', (-Math.max(-1, Math.min(1, d))).toFixed(4));
    });
    steps.forEach(function (el, i) {
      var r = boxes[i], next = boxes[i + 1];
      if (stacked.matches) {
        el.style.setProperty('--under', next ? clamp01(1 - (next.top - r.top) / Math.max(1, r.height)).toFixed(4) : 0);
      } else {
        el.style.setProperty('--near', clamp01((0.78 - Math.abs(r.top + r.height / 2 - vh / 2) / vh) / 0.48).toFixed(4));
      }
    });
  }
  function requestPaint() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
  window.addEventListener('scroll', requestPaint, { passive: true });
  window.addEventListener('resize', requestPaint);
  paint();
  setTimeout(function () { root.classList.add('intro-done'); }, 3000);   // the headline can never stay hidden

  /* the slow "breathing" photos only move while they are on screen */
  if ('IntersectionObserver' in window) {
    var breathing = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('offscreen', !en.isIntersecting); });
    });
    document.querySelectorAll('.hero-photo, .join-photo').forEach(function (el) { breathing.observe(el); });
  }

  /* ---------- things arrive as you reach them ---------- */
  if (!calm && 'IntersectionObserver' in window) {
    /* headings: wrap each word so it can rise on its own */
    document.querySelectorAll('h2').forEach(function (h) {
      var n = 0;
      (h.children.length ? Array.prototype.slice.call(h.children) : [h]).forEach(function (line) {
        var parts = line.textContent.trim().split(/\s+/);
        line.textContent = '';
        parts.forEach(function (word, i) {
          var w = document.createElement('span'), inner = document.createElement('i');
          w.className = 'w';
          w.style.setProperty('--i', n++);
          inner.textContent = word;
          w.appendChild(inner);
          if (i) line.appendChild(document.createTextNode(' '));
          line.appendChild(w);
        });
      });
    });
    root.classList.add('motion');
    var arrive = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting || en.boundingClientRect.top < 0) { en.target.classList.add('in'); arrive.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('h2, [data-reveal], .frame, .focus-list li, .member').forEach(function (el) { arrive.observe(el); });
  }

  /* ---------- mark the section being read ---------- */
  if ('IntersectionObserver' in window) {
    var links = {};
    nav.querySelectorAll('a:not(.btn)').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var link = links[en.target.id];
        if (link) link.classList.toggle('active', en.isIntersecting);
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (s) { observer.observe(s); });
  }

  /* ---------- contact form: opens WhatsApp with the message ready to send ---------- */
  var form = document.getElementById('contact-form');
  var status = form.querySelector('.form-status');
  var nameInput = form.elements.name;

  function say(type, text, linkText, href) {
    status.className = 'form-status ' + type;
    status.textContent = text;
    if (!href) return;
    var a = document.createElement('a');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = linkText;
    status.append(' ', a);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = nameInput.value.trim();
    var valid = name.length > 1;
    nameInput.closest('.field').classList.toggle('invalid', !valid);
    nameInput.setAttribute('aria-invalid', String(!valid));
    if (!valid) { nameInput.focus(); say('err', 'Please enter your full name.'); return; }

    var number = form.dataset.whatsapp.replace(/\D/g, '');
    if (!number) {   // never claim a message was sent when there is nowhere to send it
      say('err', 'WhatsApp is not available right now. Please message us on', 'Instagram', 'https://www.instagram.com/vlfoundation.india/');
      return;
    }

    var lines = ['Namaste, my name is ' + name + '.', 'I would like to: ' + form.elements.interest.value];
    var message = form.elements.message.value.trim();
    if (message) lines.push('', message);
    var url = 'https://wa.me/' + number + '?text=' + encodeURIComponent(lines.join('\n'));
    var win = window.open(url, '_blank');
    if (win) win.opener = null;
    say('ok', 'Your message is ready in WhatsApp. Press send there to reach us.', 'Open WhatsApp again', url);
  });
  nameInput.addEventListener('input', function () {
    if (nameInput.value.trim().length > 1) {
      nameInput.closest('.field').classList.remove('invalid');
      nameInput.removeAttribute('aria-invalid');
    }
  });

  document.getElementById('year').textContent = String(new Date().getFullYear());
})();
