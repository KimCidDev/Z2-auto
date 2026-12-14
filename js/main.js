/* Z2 Auto — page behaviour. No data leaves the page: the request form is a preview. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var snd = window.Z2Sound || { play: function () {}, isOn: function () { return false; }, setOn: function () { return false; } };

  // One orchestrated entrance for the hero
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add("is-loaded"); }); });

  /* Demo notice */
  var strip = $("#demo-strip");
  $(".demo-strip__close").addEventListener("click", function () { strip.hidden = true; $(".brand").focus(); });

  /* Header state */
  var header = $(".site-header");

  /* Mobile nav */
  var navBtn = $(".nav-toggle"), navList = $("#nav-list");
  function setNav(open) {
    navBtn.setAttribute("aria-expanded", String(open));
    navList.classList.toggle("is-open", open);
    navBtn.textContent = open ? "Close" : "Menu";
  }
  navBtn.addEventListener("click", function () { setNav(navBtn.getAttribute("aria-expanded") !== "true"); });
  $$("#nav-list a").forEach(function (a) { a.addEventListener("click", function () { setNav(false); }); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && navBtn.getAttribute("aria-expanded") === "true") { setNav(false); navBtn.focus(); }
  });

  /* Current section in nav */
  var navLinks = $$(".site-nav a");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (a.getAttribute("href") === "#" + en.target.id) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["services", "tour", "how", "contact"].forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  /* HUD speedometer — decorative, maps page scroll to 0–240 km/h */
  var ticks = $("#hud-ticks"), needle = $("#hud-needle"), fill = $("#hud-fill"), speedEl = $("#hud-speed"), gearEl = $("#hud-gear");
  var NS = "http://www.w3.org/2000/svg";
  for (var i = 0; i <= 24; i++) {
    var ang = (-225 + i * 11.25) * Math.PI / 180, major = i % 4 === 0;
    var r1 = major ? 70 : 74, r2 = 79, l = document.createElementNS(NS, "line");
    l.setAttribute("x1", 100 + r1 * Math.cos(ang)); l.setAttribute("y1", 100 + r1 * Math.sin(ang));
    l.setAttribute("x2", 100 + r2 * Math.cos(ang)); l.setAttribute("y2", 100 + r2 * Math.sin(ang));
    if (major) l.setAttribute("class", i >= 20 ? "major redline" : "major"); else if (i >= 20) l.setAttribute("class", "redline");
    ticks.appendChild(l);
  }
  var gearSections = ["services", "tour", "how", "request", "contact"].map(function (id) { return document.getElementById(id); });
  var ARC = 395.8;

  /* Tour: horizontal travelling driven by vertical scroll */
  var tour = $("#tour"), track = $("#tour-track"), bar = $("#tour-bar"), frames = $$(".frame"), lastFrame = -1;

  function updateTour() {
    if (!tour) return;
    var r = tour.getBoundingClientRect(), vh = window.innerHeight;
    var total = r.height - vh, p = Math.min(1, Math.max(0, -r.top / (total || 1)));
    if (reduce.matches) { track.style.transform = ""; return; }
    var max = track.scrollWidth - window.innerWidth;
    track.style.transform = "translate3d(" + (-max * p).toFixed(1) + "px,0,0)";
    bar.style.width = (p * 100).toFixed(1) + "%";
    var idx = Math.min(frames.length - 1, Math.round(p * (frames.length - 1)));
    frames.forEach(function (f, k) {
      f.classList.toggle("is-active", k === idx);
      var art = f.firstElementChild, off = (k / (frames.length - 1) - p) * 60;
      art.style.setProperty("--px", off.toFixed(1) + "px");
    });
    if (idx !== lastFrame && lastFrame !== -1 && r.top < 0 && r.bottom > vh) snd.play("whoosh");
    lastFrame = idx;
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, y / max) : 0;
      header.classList.toggle("is-scrolled", y > 20);
      var kmh = Math.round(p * 240);
      speedEl.textContent = ("00" + kmh).slice(-3);
      needle.style.transform = "rotate(" + (-135 + p * 270) + "deg)";
      fill.style.strokeDasharray = (ARC * p).toFixed(1) + " 527.8";
      var gear = "N";
      gearSections.forEach(function (s, k) { if (s && s.getBoundingClientRect().top < window.innerHeight * .5) gear = String(k + 1); });
      gearEl.textContent = gear;
      updateTour();
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* Sound: off until the visitor explicitly turns it on */
  var sBtn = $("#sound-toggle"), sLabel = $(".sound-toggle__label", sBtn);
  sBtn.addEventListener("click", function () {
    var on = snd.setOn(!snd.isOn());
    sBtn.dataset.on = String(on);
    sLabel.textContent = on ? "Sound off" : "Sound on";
    if (on) snd.play("ignite");
  });
  $$(".btn, .text-link").forEach(function (b) {
    b.addEventListener("pointerenter", function () { snd.play("tick"); });
  });

  /* Request form — preview only. Nothing is sent, stored or booked. */
  var form = $("#request-form"), result = $("#form-result");
  var visitOnly = $$(".visit-only", form);
  $$('input[name="need"]', form).forEach(function (r) {
    r.addEventListener("change", function () {
      var visit = $("#need-visit").checked;
      visitOnly.forEach(function (el) { el.hidden = !visit; });
      snd.play("tick");
    });
  });
  var day = $("#f-day");
  if (day) { var t = new Date(); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); day.min = t.toISOString().slice(0, 10); }

  function setError(input, msg) {
    var id = input.id + "-err", old = document.getElementById(id);
    if (old) old.remove();
    var described = (input.getAttribute("aria-describedby") || "").split(" ").filter(function (x) { return x && x !== id; });
    if (msg) {
      var p = document.createElement("p"); p.className = "field__err"; p.id = id; p.textContent = msg;
      input.insertAdjacentElement("afterend", p);
      input.setAttribute("aria-invalid", "true"); described.push(id);
    } else input.removeAttribute("aria-invalid");
    if (described.length) input.setAttribute("aria-describedby", described.join(" ")); else input.removeAttribute("aria-describedby");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var checks = [
      [$("#f-make"), "Add the make of the car, for example Honda."],
      [$("#f-name"), "Add your name so Z2 knows who to reply to."],
      [$("#f-contact"), "Add a phone number or an email address."]
    ];
    var firstBad = null;
    checks.forEach(function (c) {
      var bad = !c[0].value.trim();
      setError(c[0], bad ? c[1] : "");
      if (bad && !firstBad) firstBad = c[0];
    });
    var year = $("#f-year");
    if (year.value && !/^(19|20)\d{2}$/.test(year.value.trim())) { setError(year, "Use a four-digit year, for example 2016."); firstBad = firstBad || year; }
    else setError(year, "");
    if (firstBad) { result.innerHTML = ""; firstBad.focus(); return; }

    var visit = $("#need-visit").checked;
    result.innerHTML = "<strong>Preview only. Nothing was sent.</strong><span>On the live site, this " +
      (visit ? "visit request" : "quote request") + " would go to Z2, who would reply to confirm. No appointment has been booked.</span>";
    result.focus();
    snd.play("confirm");
  });
  $$("input, textarea", form).forEach(function (el) { el.addEventListener("input", function () { if (el.getAttribute("aria-invalid")) setError(el, ""); }); });
})();
