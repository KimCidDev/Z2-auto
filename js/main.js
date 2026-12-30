/* Z2 Auto — page behaviour. The forms are concept only: nothing is sent, stored or booked. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var cfg = window.Z2_CONFIG || {};
  var snd = window.Z2Sound || { play: function () {}, isOn: function () { return false; }, set: function () { return false; } };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* config: name, city and links come from one place; unconfirmed values stay neutral */
  $$('[data-site]').forEach(function (el) {
    var k = el.getAttribute('data-site'), v = cfg[k];
    if (v) { el.textContent = v; el.classList.remove('tbc'); }
  });
  $$('[data-link]').forEach(function (a) { var v = cfg[a.getAttribute('data-link')], h = a.getAttribute('href'); if (v && (!h || h === '#')) a.href = v; });   // keep links that already carry their own message
  if (cfg.name) document.title = document.title.replace('Z2 Auto', cfg.name);

  /* header */
  var top = $('.top'), dock = $('.dock'), hero = $('.hero');
  var heroH = hero ? hero.offsetHeight : 0, ticking = false, solid = null, docked = null;
  addEventListener('resize', function () { heroH = hero ? hero.offsetHeight : 0; }, { passive: true });
  function onScroll() {      // read once, write only when something changes, at most once per frame
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = scrollY, s = y > 40, d = y > heroH * .6;
      if (s !== solid) { solid = s; top.classList.toggle('is-solid', s); }
      if (dock && d !== docked) { docked = d; dock.classList.toggle('is-on', d); }
    });
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var menu = $('.top__menu'), list = $('#nav-list');
  function setMenu(open) { menu.setAttribute('aria-expanded', String(open)); list.classList.toggle('is-open', open); menu.textContent = open ? 'Close' : 'Menu'; }
  menu.addEventListener('click', function () { setMenu(menu.getAttribute('aria-expanded') !== 'true'); });
  $$('#nav-list a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); } });

  var links = $$('.top__nav a');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.getAttribute('href') === '#' + en.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['work', 'services', 'process', 'used-cars', 'about', 'faq', 'contact'].forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  /* service details (disclosure) */
  $$('.card__more').forEach(function (b) {
    var panel = b.nextElementSibling, id = 'd-' + Math.random().toString(36).slice(2, 8);
    panel.id = id; b.setAttribute('aria-controls', id);
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open)); panel.hidden = !open; b.textContent = open ? 'Hide details' : 'Details';
      snd.play('tick');
    });
  });
  /* "Ask about this service" pre-fills the quote form */
  $$('[data-ask]').forEach(function (a) {
    a.addEventListener('click', function () {
      var sel = $('#q-service'), want = a.getAttribute('data-ask');
      $$('option', sel).forEach(function (o) { if (o.textContent === want) sel.value = o.value; });
      setTimeout(function () { $('#q-name').focus({ preventScroll: true }); }, reduce ? 0 : 700);
    });
  });

  /* forms */
  function setErr(input, msg) {
    var id = input.id + '-err', old = document.getElementById(id); if (old) old.remove();
    if (msg) {
      var p = document.createElement('p'); p.className = 'err'; p.id = id; p.textContent = msg;
      (input.closest('.field') || input.parentNode).appendChild(p);
      input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', ((input.getAttribute('aria-describedby') || '') + ' ' + id).trim());
    } else {
      input.removeAttribute('aria-invalid');
      var d = (input.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== id; }).join(' ');
      d ? input.setAttribute('aria-describedby', d) : input.removeAttribute('aria-describedby');
    }
  }
  /* quote form: writes the message and opens WhatsApp; the visitor sends it there. Nothing is sent from the page. */
  var qf = $('#quote-form'), qmsg = $('#quote-msg');
  if (qf) {
    qf.addEventListener('submit', function (e) {
      e.preventDefault();
      var checks = [['#q-name', 'Add your name so Bakhtyar knows who is writing.'], ['#q-make', 'Add the make of the car, for example Honda.']];
      var first = null;
      checks.forEach(function (c) { var el = $(c[0]), bad = !el.value.trim(); setErr(el, bad ? c[1] : ''); if (bad && !first) first = el; });
      var yr = $('#q-year');
      if (yr.value && !/^(19|20)\d{2}$/.test(yr.value.trim())) { setErr(yr, 'Use a four-digit year, for example 2016.'); first = first || yr; } else setErr(yr, '');
      if (first) { qmsg.textContent = ''; first.focus(); return; }
      var v = function (sel) { return $(sel).value.trim(); };
      var svc = $('#q-service').value;
      var lines = ['Hi Bakhtyar, I found Z2 Auto online.', '', 'Name: ' + v('#q-name'), 'Car: ' + [v('#q-year'), v('#q-make'), v('#q-model')].filter(Boolean).join(' '), 'Service: ' + (svc === 'Not sure yet' ? 'not sure yet' : svc)];
      if (v('#q-msg')) lines.push('What is going on: ' + v('#q-msg'));
      var num = String(cfg.phone || '').replace(/\D/g, '') || '18257475877';
      var url = 'https://wa.me/' + num + '?text=' + encodeURIComponent(lines.join('\n'));
      qmsg.textContent = 'WhatsApp is opening with your message. Add a photo there if you have one, then tap send.';
      snd.play('chime');
      var w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (_) {} } else { location.href = url; }
    });
    $$('input, textarea', qf).forEach(function (el) { el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) setErr(el, ''); }); });
  }

  /* sound: never starts on its own */
  var sBtn = $('#sound'), sLbl = $('.sound__label', sBtn);
  sBtn.addEventListener('click', function () {
    var v = snd.set(!snd.isOn()); sBtn.dataset.on = String(v); sLbl.textContent = v ? 'Sound off' : 'Sound on';
    sBtn.setAttribute('aria-label', v ? 'Sound is on. Turn sound off' : 'Turn sound on');
    if (v) snd.play('key');
  });
  sBtn.setAttribute('aria-label', 'Turn sound on');
  $$('.btn').forEach(function (b) { b.addEventListener('pointerenter', function () { snd.play('tick'); }); });

  if ('IntersectionObserver' in window && !reduce) {
    var dio = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('is-live', e.isIntersecting); }); });
    $$('.divider').forEach(function (d) { dio.observe(d); });
  }
  /* motion: section reveals, process lights, a light sweep on the tricolor rules */
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var steps = $$('.track li');
  if (!gsap || !ST || reduce) { steps.forEach(function (s) { s.classList.add('is-lit'); }); return; }
  gsap.registerPlugin(ST);
  /* light reveals: text only, batched, transform and opacity only; pictures and forms are never hidden */
  var rev = $$('.sec__head, .track li, .about__copy, .final .wrap > *');
  rev.forEach(function (el) { el.classList.add('reveal'); });
  ST.batch(rev, { start: 'top 90%', once: true, onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: .6, ease: 'power2.out', stagger: .06, force3D: true, clearProps: 'transform' }); } });
  $$('.work__more').forEach(function (d) { d.addEventListener('toggle', function () { ST.refresh(); }); });
  steps.forEach(function (s, i) { ST.create({ trigger: s, start: 'top 75%', once: true, onEnter: function () { setTimeout(function () { s.classList.add('is-lit'); }, i * 160); } }); });
  $$('.sec__head .rule, .about__copy .rule').forEach(function (r) {
    gsap.fromTo(r, { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: r, start: 'top 90%', once: true } });
  });
  /* hero copy enters first, then the picture does the rest */
  var copy = $$('.hero__copy > *');
  var go = function () { gsap.from(copy, { opacity: 0, x: -30, duration: 1, ease: 'power3.out', stagger: .08 }); };
  var html = document.documentElement;
  if (html.classList.contains('is-loading')) {
    var mo = new MutationObserver(function () { if (!html.classList.contains('is-loading')) { mo.disconnect(); go(); } });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
  } else go();
})();
