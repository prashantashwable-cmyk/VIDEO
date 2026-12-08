/* All India Elevator Company — site behaviour (no libraries) */
(function () {
  "use strict";
  var CFG = window.AIEC || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- mobile menu */
  var toggle = $(".nav-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    $$(".main-nav a").forEach(function (a) {
      a.addEventListener("click", function () { document.body.classList.remove("nav-open"); });
    });
  }

  /* ---------- reveal on scroll + counters */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count")) || 0;
    if (reduce) { el.textContent = target; return; }
    var t0 = null, dur = 1200;
    function tick(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        $$("[data-count]", e.target).forEach(countUp);
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
    $$("[data-count]").forEach(function (el) { el.textContent = el.getAttribute("data-count"); });
  }

  /* ---------- WhatsApp helpers */
  function waLink(text) {
    return "https://wa.me/" + (CFG.contact ? CFG.contact.whatsapp : "") + "?text=" + encodeURIComponent(text);
  }
  function fieldLabel(input) {
    if (input.getAttribute("data-label")) return input.getAttribute("data-label");
    var f = input.closest(".field");
    var l = f && $("label", f);
    return l ? l.textContent.replace("*", "").trim() : input.name;
  }
  function radioText(input) {
    var l = input.id && document.querySelector('label[for="' + input.id + '"] b');
    return l ? l.textContent.trim() : input.value;
  }
  function collect(form) {
    var lines = [];
    var seen = {};
    $$("input, select, textarea", form).forEach(function (el) {
      if (!el.name || el.type === "hidden" || el.type === "file") return;
      if (el.type === "radio") {
        if (!el.checked || seen[el.name]) return;
        seen[el.name] = 1;
        lines.push(el.getAttribute("data-label") + ": " + radioText(el));
        return;
      }
      if (el.value.trim()) lines.push(fieldLabel(el) + ": " + el.value.trim());
    });
    return lines;
  }
  function validate(scope) {
    var ok = true;
    $$("[required]", scope).forEach(function (el) {
      var field = el.closest(".field");
      var bad = !el.value.trim();
      if (!bad && el.type === "tel") bad = el.value.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").length !== 10;
      if (!bad && el.type === "email") bad = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value.trim());
      if (field) field.classList.toggle("invalid", bad);
      if (bad && ok) { el.focus(); ok = false; }
    });
    return ok;
  }

  /* ---------- simple forms (survey, contact, career) */
  $$("form[data-wa]").forEach(function (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!validate(form)) return;
      var title = form.getAttribute("data-wa");
      var msg = "Hello " + (CFG.company ? CFG.company.name : "") + ",\n" + title + "\n\n" + collect(form).join("\n");
      window.open(waLink(msg), "_blank", "noopener");
      var ok = form.parentNode.querySelector(".form-ok");
      if (ok) { form.hidden = true; ok.classList.add("show"); }
    });
    $$("input, select, textarea", form).forEach(function (el) {
      el.addEventListener("input", function () { var f = el.closest(".field"); if (f) f.classList.remove("invalid"); });
    });
  });

  /* ---------- price calculator / stepper */
  function fmt(n) {
    var c = CFG.calculator || {};
    return (c.currency || "₹") + (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, "") + " " + (c.unit || "lakh");
  }
  function estimate(v) {
    var c = CFG.calculator;
    if (!c || !v.drive) return null;
    var stops = parseInt(v.floors || "2", 10);
    var extra = Math.max(0, stops - 2);
    var add = function (tbl, key) { return (tbl && tbl[key]) || [0, 0]; };
    var b = add(c.base, v.drive), f = add(c.per_extra_floor, v.drive);
    var fin = add(c.finish_add, v.finish), pr = add(c.property_add, v.property);
    return [b[0] + f[0] * extra + fin[0] + pr[0], b[1] + f[1] * extra + fin[1] + pr[1]];
  }

  $$("form[data-stepper]").forEach(function (form) {
    var steps = $$(".step", form);
    var i = 0;
    var back = $("[data-back]", form), next = $("[data-next]", form), send = $("[data-send]", form);
    var badge = $(".calc-step-badge", form), bar = $(".progress span", form);
    var values = function () {
      var v = {};
      $$("input[type=radio]:checked", form).forEach(function (r) { v[r.name] = r.value; });
      return v;
    };
    function show(n) {
      i = Math.max(0, Math.min(steps.length - 1, n));
      steps.forEach(function (s, k) { s.classList.toggle("active", k === i); });
      if (badge) badge.textContent = "Step " + (i + 1) + " of " + steps.length;
      if (bar) bar.style.width = ((i + 1) / steps.length * 100) + "%";
      back.hidden = i === 0;
      var last = i === steps.length - 1;
      next.hidden = last;
      if (send) send.hidden = !last;
      var nextLabel = steps[i].getAttribute("data-next-label");
      if (nextLabel) next.querySelector("span").textContent = nextLabel;
      if (steps[i].hasAttribute("data-result")) renderResult(steps[i]);
    }
    function renderResult(step) {
      var v = values();
      var est = estimate(v);
      var c = CFG.calculator || {};
      var price = $(".price", step), chips = $(".summary", step), note = $("small", step);
      if (price) {
        var surveyOnly = (c.survey_only || []).indexOf(v.property) !== -1;
        if (est && c.show_price !== false && !surveyOnly) {
          price.textContent = fmt(est[0]) + " – " + fmt(est[1]);
          price.parentNode.querySelector(".price-label").hidden = false;
        } else {
          price.textContent = surveyOnly ? "Quoted after a site survey" : "Your requirement is ready";
          price.parentNode.querySelector(".price-label").hidden = true;
        }
      }
      if (note && c.disclaimer) note.textContent = c.disclaimer;
      if (chips) {
        chips.innerHTML = "";
        $$("input[type=radio]:checked", form).forEach(function (r) {
          var s = document.createElement("span");
          s.textContent = radioText(r);
          chips.appendChild(s);
        });
      }
    }
    next.addEventListener("click", function () {
      var cur = steps[i];
      var radios = $$("input[type=radio]", cur);
      if (radios.length && !radios.some(function (r) { return r.checked; })) {
        radios[0].focus();
        return;
      }
      if (!validate(cur)) return;
      show(i + 1);
      form.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
    back.addEventListener("click", function () { show(i - 1); });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!validate(form)) return;
      var v = values(), est = estimate(v), c = CFG.calculator || {};
      var lines = collect(form);
      if (est && c.show_price !== false && (c.survey_only || []).indexOf(v.property) === -1) lines.push("Website estimate: " + fmt(est[0]) + " – " + fmt(est[1]));
      var msg = "Hello " + (CFG.company ? CFG.company.name : "") + ",\n" + (form.getAttribute("data-title") || "Lift enquiry") + "\n\n" + lines.join("\n");
      window.open(waLink(msg), "_blank", "noopener");
    });
    show(0);
  });

  /* ---------- gallery filter + lightbox */
  var filters = $(".filters");
  if (filters) {
    filters.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      $$("button", filters).forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      var cat = b.getAttribute("data-filter");
      $$(".g-item").forEach(function (it) { it.classList.toggle("hide", cat !== "all" && it.getAttribute("data-cat") !== cat); });
    });
  }
  var lb = $(".lightbox");
  if (lb) {
    var lbImg = $("img", lb), lbCap = $("figcaption", lb), lbClose = $("button", lb), lastFocus = null;
    $$(".g-item").forEach(function (it) {
      it.addEventListener("click", function () {
        lastFocus = it;
        var img = $("img", it);
        lbImg.src = img.src; lbImg.alt = img.alt;
        lbCap.innerHTML = $(".cap", it).innerHTML;
        lb.classList.add("open");
        lbClose.focus();
      });
    });
    var close = function () { lb.classList.remove("open"); if (lastFocus) lastFocus.focus(); };
    lbClose.addEventListener("click", close);
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && lb.classList.contains("open")) close(); });
  }

  /* ---------- keep our buttons clear of a host badge (e.g. Netlify free plan, bottom-right 64px) */
  function checkBadge() {
    if (document.getElementById("nl-badge-frame")) { document.body.classList.add("has-badge"); return true; }
    return false;
  }
  if (!checkBadge() && "MutationObserver" in window) {
    var mo = new MutationObserver(function () { if (checkBadge()) mo.disconnect(); });
    mo.observe(document.body, { childList: true });
    setTimeout(function () { mo.disconnect(); }, 15000);
  }

  /* ---------- prefill role from career "Apply" buttons */
  $$("[data-role]").forEach(function (a) {
    a.addEventListener("click", function () {
      var sel = $("#role");
      if (sel) sel.value = a.getAttribute("data-role");
    });
  });
})();
