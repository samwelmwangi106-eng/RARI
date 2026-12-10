/* Rari Events — site behaviour.
   EDIT THE CONFIG BELOW with the client's real details. */
const CONFIG = {
  // WhatsApp number in international format, digits only (Kenya: 2547XXXXXXXX)
  whatsapp: "254000000000",
  phoneDisplay: "+254 000 000 000",
  email: "hello@example.com",
  // Paste a Formspree / Web3Forms / Getform endpoint here to receive inquiries by email.
  // Example: "https://formspree.io/f/abcdwxyz". Leave empty to use WhatsApp only.
  formEndpoint: ""
};

(function () {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* Contact details */
  $("#contactPhone").textContent = CONFIG.phoneDisplay;
  $("#contactEmail").textContent = CONFIG.email;
  $("#year").textContent = new Date().getFullYear();
  const waBase = "https://wa.me/" + CONFIG.whatsapp;
  $("#waFloat").href = waBase + "?text=" + encodeURIComponent("Hello Rari Events, I would like to plan an event.");

  /* Nav */
  const nav = $("#nav"), toggle = $("#navToggle"), links = $("#navLinks");
  const onScroll = () => nav.classList.toggle("is-stuck", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  $$("a", links).forEach((a) => a.addEventListener("click", () => {
    links.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  }));

  /* Reveal on scroll */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* Gallery filter */
  const chips = $$(".chip"), items = $$("#gallery-grid li");
  chips.forEach((c) => c.addEventListener("click", () => {
    const f = c.dataset.filter;
    chips.forEach((x) => { const on = x === c; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", String(on)); });
    items.forEach((li) => { li.hidden = !(f === "all" || li.dataset.cat === f); });
  }));

  /* Lightbox */
  const lb = $("#lightbox"), lbImg = $("#lbImg");
  let lbIndex = 0, lastFocus = null;
  const visibleShots = () => items.filter((li) => !li.hidden).map((li) => $(".shot", li));
  const show = (i) => {
    const shots = visibleShots();
    lbIndex = (i + shots.length) % shots.length;
    const s = shots[lbIndex];
    lbImg.src = s.dataset.full;
    lbImg.alt = $("img", s).alt;
  };
  const openLb = (btn) => {
    lastFocus = btn;
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    show(visibleShots().indexOf(btn));
    $("#lbClose").focus();
  };
  const closeLb = () => {
    lb.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  };
  $$(".shot").forEach((b) => b.addEventListener("click", () => openLb(b)));
  $("#lbClose").addEventListener("click", closeLb);
  $("#lbPrev").addEventListener("click", () => show(lbIndex - 1));
  $("#lbNext").addEventListener("click", () => show(lbIndex + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowLeft") show(lbIndex - 1);
    if (e.key === "ArrowRight") show(lbIndex + 1);
  });

  /* Multi-step form */
  const form = $("#consultForm");
  const steps = $$(".step", form), prog = $$("#formProgress li");
  const prev = $("#prevBtn"), next = $("#nextBtn"), submit = $("#submitBtn");
  const err = $("#formError");
  let cur = 0, sending = false;

  // Dates in the past make no sense for an upcoming event
  const todayISO = new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  ["date", "altdate"].forEach((n) => form.elements[n].setAttribute("min", todayISO));

  const val = (n) => { const e = form.elements[n]; return e && e.value ? e.value.trim() : ""; };
  const many = (n) => $$('input[name="' + n + '"]:checked', form).map((x) => x.value).join(", ");

  // Accepts 0712345678, 0112345678, 712345678, +254712345678, 254712345678 (spaces/dashes ok)
  const normPhone = (raw) => {
    let d = raw.replace(/[\s\-().]/g, "");
    if (/^\+?254[17]\d{8}$/.test(d)) return "+254" + d.replace(/^\+?254/, "");
    if (/^0[17]\d{8}$/.test(d)) return "+254" + d.slice(1);
    if (/^[17]\d{8}$/.test(d)) return "+254" + d;
    return null;
  };

  /* Inline error helpers */
  const errFor = (host) => {
    let e = host.querySelector(":scope > .field__err");
    if (!e) { e = document.createElement("small"); e.className = "field__err"; e.setAttribute("role", "alert"); host.appendChild(e); }
    return e;
  };
  const clearErr = (host, input) => {
    const e = host.querySelector(":scope > .field__err");
    if (e) e.remove();
    host.classList.remove("bad");
    if (input) input.removeAttribute("aria-invalid");
  };
  const setFieldErr = (name, msg) => {
    const input = form.elements[name], host = input.closest(".field");
    input.setAttribute("aria-invalid", "true");
    errFor(host).textContent = msg;
    return input;
  };
  const setGroupErr = (name, msg) => {
    const first = $('input[name="' + name + '"]', form), host = first.closest(".group");
    host.classList.add("bad");
    errFor(host).textContent = msg;
    return first;
  };
  form.addEventListener("input", (e) => {
    const t = e.target, host = t.closest(".field") || t.closest(".group");
    if (host) clearErr(host, t.matches("input,textarea") && t.closest(".field") ? t : null);
    err.hidden = true;
  });

  /* Validation rules per step. Returns the first invalid element, or null. */
  const rules = [
    function () {
      let first = null;
      const bad = (el) => { if (!first) first = el; };
      const name = val("name");
      if (name.length < 2 || !/[A-Za-z\u00C0-\u024F]/.test(name)) bad(setFieldErr("name", "Please enter your name."));
      const ph = val("phone");
      if (!ph) bad(setFieldErr("phone", "Please enter your phone or WhatsApp number."));
      else if (!normPhone(ph)) bad(setFieldErr("phone", "That number looks wrong. Try 0712 345 678 or +254 712 345 678."));
      const em = val("email");
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) bad(setFieldErr("email", "That email address looks wrong."));
      if (!$('input[name="event"]:checked', form)) bad(setGroupErr("event", "Please choose the type of event."));
      const d = val("date"), ad = val("altdate");
      if (d && d < todayISO) bad(setFieldErr("date", "Please choose a date that has not passed."));
      if (ad && ad < todayISO) bad(setFieldErr("altdate", "Please choose a date that has not passed."));
      const g = val("guests");
      if (g && (!/^\d+$/.test(g) || +g < 1 || +g > 100000)) bad(setFieldErr("guests", "Enter a number of guests, for example 150."));
      return first;
    },
    function () { return null; },
    function () {
      if (!$('input[name="services"]:checked', form)) return setGroupErr("services", "Please choose at least one service so we know how to help.");
      return null;
    }
  ];

  const validateStep = (n) => {
    $$(".field__err", steps[n]).forEach((e) => e.remove());
    $$(".bad", steps[n]).forEach((e) => e.classList.remove("bad"));
    $$("[aria-invalid]", steps[n]).forEach((e) => e.removeAttribute("aria-invalid"));
    const first = rules[n]();
    if (first) {
      err.textContent = "Please fix the highlighted fields to continue.";
      err.hidden = false;
      first.focus({ preventScroll: true });
      first.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      err.hidden = true;
    }
    return !first;
  };

  const showStep = (n) => {
    cur = n;
    steps.forEach((s, i) => s.classList.toggle("is-on", i === n));
    prog.forEach((p, i) => p.classList.toggle("is-on", i <= n));
    prev.hidden = n === 0;
    next.hidden = n === steps.length - 1;
    submit.hidden = n !== steps.length - 1;
    err.hidden = true;
  };

  next.addEventListener("click", () => { if (validateStep(cur)) { showStep(cur + 1); form.scrollIntoView({ behavior: "smooth", block: "start" }); } });
  prev.addEventListener("click", () => { showStep(cur - 1); form.scrollIntoView({ behavior: "smooth", block: "start" }); });
  showStep(0);

  // Enter inside a text field moves forward instead of submitting half a form
  form.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "submit") {
      e.preventDefault();
      (cur === steps.length - 1 ? submit : next).click();
    }
  });

  const buildMessage = () => {
    const ph = normPhone(val("phone"));
    const rows = [
      ["Name", val("name")], ["Phone / WhatsApp", ph || val("phone")], ["Email", val("email")], ["Heard about us via", val("source")],
      ["Event", val("event")], ["Preferred date", val("date")], ["Alternative date", val("altdate")], ["Start time", val("time")],
      ["Guests", val("guests")], ["Planning stage", val("stage")], ["Venue / location", val("venue")], ["Venue status", val("venuestatus")],
      ["Accommodation / transport", val("transport")], ["Vision", val("vision")], ["Theme / colours", val("theme")], ["Avoid", val("avoid")],
      ["Inspiration photos", val("inspo")],
      ["Top priorities", [val("p1"), val("p2"), val("p3")].filter(Boolean).join(" / ")],
      ["Budget", val("budget")], ["Budget includes", many("includes")], ["Budget flexible", val("flex")], ["Payment", val("payment")],
      ["Services", many("services")], ["Suppliers needed", many("suppliers")], ["Suppliers booked", val("booked")],
      ["Supplier details", val("supplier_details")], ["Source suppliers for us", val("source_suppliers")],
      ["Special requests", val("special")], ["Concerns", val("concerns")], ["Other notes", val("notes")]
    ];
    return "Hello Rari Events, I would like a consultation.\n\n" +
      rows.filter((r) => r[1]).map((r) => r[0] + ": " + r[1]).join("\n");
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;
    if (val("_gotcha")) return; // spam trap: bots fill hidden fields
    // Re-check every step so nothing blank can slip through
    for (let i = 0; i < steps.length; i++) {
      showStep(i);
      if (!validateStep(i)) return;
    }
    sending = true;
    const msg = buildMessage();
    submit.disabled = true;
    submit.textContent = "Sending...";
    let sent = false;
    if (CONFIG.formEndpoint) {
      try {
        const data = new FormData(form);
        data.set("phone", normPhone(val("phone")));
        data.append("message", msg);
        const r = await fetch(CONFIG.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
        sent = r.ok;
      } catch (_) { sent = false; }
    }
    $$(".step, #formProgress, .form__note", form).forEach((el) => (el.hidden = true));
    $$(".form__nav", form).forEach((el) => { if (!el.closest("#formDone")) el.hidden = true; });
    err.hidden = true;
    $("#formDone").hidden = false;
    $("#doneTitle").textContent = sent ? "Thank you, we have your inquiry." : "Almost done. Send it to us.";
    $("#doneText").textContent = sent
      ? "We will reply on WhatsApp or by phone with the next steps. You can also send the same details on WhatsApp for a faster reply."
      : "Tap the button below to send your details to us on WhatsApp. We will reply with a quotation and proposal.";
    $("#doneSummary").textContent = msg;
    $("#waBtn").href = waBase + "?text=" + encodeURIComponent(msg);
    $("#copyBtn").onclick = async () => {
      try { await navigator.clipboard.writeText(msg); $("#copyBtn").textContent = "Copied"; }
      catch (_) { $("#copyBtn").textContent = "Select the text above to copy"; }
    };
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  });
})();
