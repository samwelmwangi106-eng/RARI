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
  let cur = 0;

  const showStep = (n) => {
    cur = n;
    steps.forEach((s, i) => s.classList.toggle("is-on", i === n));
    prog.forEach((p, i) => p.classList.toggle("is-on", i <= n));
    prev.hidden = n === 0;
    next.hidden = n === steps.length - 1;
    submit.hidden = n !== steps.length - 1;
    err.hidden = true;
  };

  const validate = () => {
    if (cur !== 0) return true;
    let ok = true;
    ["name", "phone"].forEach((n) => {
      const el = form.elements[n];
      const bad = !el.value.trim();
      el.classList.toggle("bad", bad);
      if (bad) ok = false;
    });
    if (!ok) {
      err.textContent = "Please add your name and phone number so we can reach you.";
      err.hidden = false;
      form.elements.name.value.trim() ? form.elements.phone.focus() : form.elements.name.focus();
    }
    return ok;
  };

  next.addEventListener("click", () => { if (validate()) { showStep(cur + 1); form.scrollIntoView({ behavior: "smooth", block: "start" }); } });
  prev.addEventListener("click", () => { showStep(cur - 1); form.scrollIntoView({ behavior: "smooth", block: "start" }); });
  showStep(0);

  const val = (n) => { const e = form.elements[n]; return e && e.value ? e.value.trim() : ""; };
  const many = (n) => $$('input[name="' + n + '"]:checked', form).map((x) => x.value).join(", ");

  const buildMessage = () => {
    const rows = [
      ["Name", val("name")], ["Phone / WhatsApp", val("phone")], ["Email", val("email")], ["Heard about us via", val("source")],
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
    if (val("_gotcha")) return; // spam trap
    const msg = buildMessage();
    submit.disabled = true;
    submit.textContent = "Sending...";
    let sent = false;
    if (CONFIG.formEndpoint) {
      try {
        const data = new FormData(form);
        data.append("message", msg);
        const r = await fetch(CONFIG.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
        sent = r.ok;
      } catch (_) { sent = false; }
    }
    $$(".step, #formProgress", form).forEach((el) => (el.hidden = true));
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
