/* Rari Events — site behaviour.
   Settings (phone, email, social links, backend) live in js/config.js */
const SOCIAL_ICONS = {
  instagram: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg>'
};
const SOCIAL_LABELS = { instagram: "Instagram", tiktok: "TikTok", facebook: "Facebook" };

(function () {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* Contact details */
  $("#contactPhone").textContent = CONFIG.phoneDisplay;
  $("#contactEmail").textContent = CONFIG.email;
  $("#year").textContent = new Date().getFullYear();
  // Strip anything but digits so "+254 741 917048" also works
  const waBase = "https://wa.me/" + CONFIG.whatsapp.replace(/\D/g, "");
  $("#waFloat").href = waBase + "?text=" + encodeURIComponent("Hello Rari Events, I would like to plan an event.");

  /* Social buttons */
  $$("[data-social]").forEach((box) => {
    Object.keys(SOCIAL_ICONS).forEach((k) => {
      const url = (CONFIG.social && CONFIG.social[k]) || "";
      if (!url) return;
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.setAttribute("aria-label", "Rari Events on " + SOCIAL_LABELS[k]);
      a.innerHTML = SOCIAL_ICONS[k];
      box.appendChild(a);
    });
  });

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

  /* Date availability (only when the booking backend is configured) */
  const dateHelp = $("#dateHelp");
  const dateInput = form.elements.date;
  let dateState = { date: "", status: "idle" }; // idle | checking | ok | taken | unknown
  let pendingCheck = null;
  const fmtDay = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const hasDb = () => !!(window.RariDB && window.RariDB.enabled);

  const renderDateHelp = (kind, parts, suggestions) => {
    dateHelp.className = "date-help date-help--" + kind;
    dateHelp.textContent = "";
    parts.forEach((p) => {
      if (typeof p === "string") dateHelp.appendChild(document.createTextNode(p));
      else dateHelp.appendChild(p);
    });
    if (suggestions && suggestions.length) {
      const row = document.createElement("div");
      row.className = "date-help__row";
      suggestions.forEach((iso) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = fmtDay(iso);
        b.addEventListener("click", () => { dateInput.value = iso; checkDate(); });
        row.appendChild(b);
      });
      dateHelp.appendChild(row);
    }
    dateHelp.hidden = false;
  };
  const strong = (t) => { const s = document.createElement("strong"); s.textContent = t; return s; };

  async function checkDate() {
    if (!hasDb()) return;
    const d = val("date");
    dateInput.removeAttribute("aria-invalid");
    dateHelp.hidden = true;
    if (!d || d < todayISO) { dateState = { date: d, status: "idle" }; return; }
    dateState = { date: d, status: "checking" };
    const run = (async () => {
      try {
        const free = await window.RariDB.isFree(d);
        if (val("date") !== d) return; // the visitor picked another date meanwhile
        if (free) {
          dateState.status = "ok";
          renderDateHelp("ok", [strong("Good news! "), fmtDay(d) + " is available."]);
        } else {
          dateState.status = "taken";
          dateInput.setAttribute("aria-invalid", "true");
          let alt = [];
          try { alt = await window.RariDB.nextFree(d, 3); } catch (_) {}
          if (val("date") !== d) return;
          const wa = document.createElement("a");
          wa.href = waBase + "?text=" + encodeURIComponent("Hello Rari Events, I wanted " + fmtDay(d) + " for my event. Could we talk about other options?");
          wa.target = "_blank"; wa.rel = "noopener"; wa.textContent = "message us on WhatsApp";
          renderDateHelp("taken", [
            strong("Thank you for choosing us! "),
            "Unfortunately we are already booked on " + fmtDay(d) + ". ",
            alt.length ? "These nearby dates are still free, tap one to switch:" : "Please pick another date, or ",
            ...(alt.length ? [] : [wa, "."])
          ], alt);
          if (alt.length) { const p = document.createElement("p"); p.style.margin = "12px 0 0"; p.append("Prefer a different day? You can also ", wa, "."); dateHelp.appendChild(p); }
        }
      } catch (_) {
        dateState.status = "unknown"; // service unreachable: do not block the visitor
        dateHelp.hidden = true;
      }
    })();
    pendingCheck = run;
    await run;
    if (pendingCheck === run) pendingCheck = null;
  }
  dateInput.addEventListener("change", checkDate);
  dateInput.addEventListener("input", () => { if (dateState.status === "taken") { dateHelp.hidden = true; dateInput.removeAttribute("aria-invalid"); } });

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
      if (hasDb() && d && dateState.date === d && dateState.status === "taken") { dateInput.setAttribute("aria-invalid", "true"); bad(dateInput); }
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

  next.addEventListener("click", async () => { if (pendingCheck) await pendingCheck; if (validateStep(cur)) { showStep(cur + 1); form.scrollIntoView({ behavior: "smooth", block: "start" }); } });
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
    if (pendingCheck) await pendingCheck;
    if (hasDb() && dateState.status === "taken" && dateState.date === val("date")) { showStep(0); validateStep(0); return; }
    sending = true;
    const msg = buildMessage();
    submit.disabled = true;
    submit.textContent = "Sending...";
    let sent = false;
    if (hasDb()) {
      try {
        const res = await window.RariDB.submit({
          name: val("name"), phone: normPhone(val("phone")), email: val("email"),
          event_type: val("event"), event_date: val("date"), alt_date: val("altdate"),
          guests: val("guests"), budget: val("budget"), services: many("services"),
          message: msg, _gotcha: val("_gotcha")
        });
        if (res && res.ok) {
          sent = true;
        } else {
          const why = res && res.reason;
          if (why === "date_taken" || why === "past_date") {
            // Someone else took the date a moment ago: go back and show alternatives.
            sending = false; submit.disabled = false; submit.textContent = "Send my inquiry";
            showStep(0); await checkDate(); validateStep(0);
            return;
          }
          sending = false; submit.disabled = false; submit.textContent = "Send my inquiry";
          err.textContent = why === "too_many"
            ? "We have received several requests from this number already. Please WhatsApp us directly and we will help."
            : "Something in the form looks incomplete. Please check your details and try again.";
          err.hidden = false;
          return;
        }
      } catch (_) { sent = false; } // service unreachable: fall back to the WhatsApp hand-off
    }
    if (CONFIG.formEndpoint) {
      try {
        const data = new FormData(form);
        data.set("phone", normPhone(val("phone")));
        data.append("message", msg);
        const r = await fetch(CONFIG.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
        sent = sent || r.ok;
      } catch (_) { /* keep earlier result */ }
    }
    $$(".step, #formProgress, .form__note", form).forEach((el) => (el.hidden = true));
    $$(".form__nav", form).forEach((el) => { if (!el.closest("#formDone")) el.hidden = true; });
    err.hidden = true;
    $("#formDone").hidden = false;
    $("#doneTitle").textContent = sent ? "Thank you, we have your inquiry." : "Almost done. Send it to us.";
    $("#doneText").textContent = sent
      ? "We will contact you on WhatsApp or by phone with the next steps. For a faster reply you can also send the same details on WhatsApp."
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
