/* Rari Events owner dashboard.
   Everything shown here comes from the database, and the database only
   answers to the signed-in owner (see supabase/schema.sql).
   All customer text is inserted with textContent, never as HTML. */
(function () {
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* Tiny DOM builder: h("div", {class:"x", onclick:fn}, child, "text") */
  function h(tag, props) {
    const el = document.createElement(tag);
    Object.keys(props || {}).forEach((k) => {
      const v = props[k];
      if (v === false || v == null) return;
      if (k === "class") el.className = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    });
    Array.prototype.slice.call(arguments, 2).flat(Infinity).forEach((c) => {
      if (c == null || c === false) return;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    });
    return el;
  }

  const STATUS = { new: "New", in_talks: "In talks", approved: "Approved", declined: "Declined" };
  const FILTERS = [["all", "All"], ["new", "New"], ["in_talks", "In talks"], ["approved", "Approved"], ["declined", "Declined"]];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const pad = (n) => String(n).padStart(2, "0");
  const iso = (y, m, d) => y + "-" + pad(m + 1) + "-" + pad(d);
  const now = new Date();
  const todayISO = iso(now.getFullYear(), now.getMonth(), now.getDate());
  const fmtDate = (s) => s ? new Date(s + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "Not chosen";
  const fmtStamp = (s) => new Date(s).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const digits = (s) => String(s || "").replace(/\D/g, "");

  let sb = null;
  let bookings = [], blocks = [];
  let capacity = 2; // events allowed on the same day (settings table)
  let filter = "all", view = "bookings";
  let cal = { y: now.getFullYear(), m: now.getMonth() };
  let selDay = null;
  const openIds = new Set();
  let pending = null; // { id, type: "approve" | "unapprove" }
  let pollTimer = null;

  /* ---------- screens, toast ---------- */
  const VIEWS = ["loading", "notConfigured", "loginView", "resetView", "dash"];
  function show(id) {
    VIEWS.forEach((v) => { $("#" + v).hidden = v !== id; });
    $("#topRight").hidden = id !== "dash";
  }
  let toastTimer = null;
  function toast(msg, isError) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.toggle("is-error", !!isError);
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, isError ? 7000 : 3500);
  }
  const say = (id, msg) => { const e = $("#" + id); e.textContent = msg || ""; e.hidden = !msg; };

  /* ---------- data ---------- */
  async function loadAll(quiet) {
    const [b, d, s] = await Promise.all([
      sb.from("bookings").select("*").order("created_at", { ascending: false }),
      sb.from("booked_dates").select("*").order("day", { ascending: true }),
      sb.from("settings").select("max_events_per_day")
    ]);
    if (s.data && s.data[0]) capacity = s.data[0].max_events_per_day;
    if (b.error || d.error) {
      if (!quiet) toast("Could not load data. Check your connection and press Refresh.", true);
      return;
    }
    bookings = b.data || [];
    blocks = d.data || [];
    renderAll();
  }
  // All reserved places grouped by day, and a summary for one day.
  const dayRows = () => { const m = {}; blocks.forEach((r) => { (m[r.day] = m[r.day] || []).push(r); }); return m; };
  function dayInfo(day, exceptBookingId) {
    const rows = (dayRows()[day] || []).filter((r) => r.booking_id !== exceptBookingId || !exceptBookingId);
    const closed = rows.some((r) => r.full_day);
    const used = rows.filter((r) => !r.full_day).length;
    return { rows, closed, used, full: closed || used >= capacity };
  }
  const byId = (id) => bookings.find((x) => x.id === id);

  async function updateBooking(id, patch, okMsg) {
    const { data, error } = await sb.from("bookings").update(patch).eq("id", id).select().single();
    if (error) { toast(error.message || "Could not save that change.", true); return false; }
    const i = bookings.findIndex((x) => x.id === id);
    if (i >= 0) bookings[i] = data;
    const d = await sb.from("booked_dates").select("*").order("day", { ascending: true });
    if (!d.error) blocks = d.data || [];
    pending = null;
    renderAll();
    toast(okMsg || "Saved.");
    return true;
  }

  /* ---------- bookings list ---------- */
  function renderFilters() {
    const box = $("#filters");
    box.textContent = "";
    FILTERS.forEach(([key, label]) => {
      const n = key === "all" ? bookings.length : bookings.filter((b) => b.status === key).length;
      const on = filter === key;
      box.append(h("button", { class: "chip" + (on ? " is-on" : ""), type: "button", "aria-pressed": String(on), onclick: () => { filter = key; renderFilters(); renderList(); } }, label, h("small", null, n)));
    });
    const fresh = bookings.filter((b) => b.status === "new").length;
    const badge = $("#badgeNew");
    badge.textContent = fresh;
    badge.hidden = fresh === 0;
  }

  function field(label, node) {
    return h("label", { class: "field" }, h("span", null, label), node);
  }

  function bookingCard(b) {
    const info = b.event_date ? dayInfo(b.event_date, b.id) : null;
    const clash = b.status !== "approved" && b.status !== "declined" && info && info.full;
    const open = openIds.has(b.id);
    const wa = digits(b.phone).replace(/^0/, "254");

    const dateInput = h("input", { type: "date", value: b.event_date || "", id: "d-" + b.id });
    const notes = h("textarea", { rows: "3", id: "n-" + b.id, maxlength: "2000" });
    notes.value = b.owner_notes || "";

    const actions = h("div", { class: "bk__actions" });
    const act = (label, cls, fn) => h("button", { class: "btn btn--small " + cls, type: "button", onclick: fn }, label);
    if (b.status === "new") actions.append(act("Start talks", "btn--ghost", () => updateBooking(b.id, { status: "in_talks" }, "Moved to In talks.")));
    if (b.status === "new" || b.status === "in_talks") {
      actions.append(act("Approve deal", "btn--ok", () => { pending = { id: b.id, type: "approve" }; openIds.add(b.id); renderList(); }));
      actions.append(act("Decline", "btn--danger", () => updateBooking(b.id, { status: "declined" }, "Declined.")));
    }
    if (b.status === "approved") actions.append(act("Cancel approval", "btn--danger", () => { pending = { id: b.id, type: "unapprove" }; renderList(); }));
    if (b.status === "declined") actions.append(act("Reopen", "btn--ghost", () => updateBooking(b.id, { status: "new" }, "Reopened.")));

    if (pending && pending.id === b.id) {
      const isApprove = pending.type === "approve";
      actions.append(h("div", { class: "bk__confirm", role: "alert" },
        h("span", null, isApprove
          ? (b.event_date ? "Approve this deal for " + fmtDate(b.event_date) + "? " + (info.used + 1 >= capacity ? "That will make the date full, so customers will see it as taken." : "That reserves place " + (info.used + 1) + " of " + capacity + " for that day.") : "Add an event date below and save it before approving.")
          : "Cancel the approval? This frees one place on " + fmtDate(b.event_date) + "."),
        h("div", { class: "adm-row" },
          (isApprove && !b.event_date) ? null :
            act(isApprove ? "Yes, approve and block the date" : "Yes, free the date", isApprove ? "btn--ok" : "btn--danger", () =>
              isApprove ? updateBooking(b.id, { status: "approved" }, "Approved. " + fmtDate(b.event_date) + " is reserved.")
                        : updateBooking(b.id, { status: "in_talks" }, "Approval cancelled. The place is free again.")),
          act("Not now", "btn--ghost", () => { pending = null; renderList(); }))));
    }

    const details = h("details", { class: "bk", "data-id": b.id, open: open, ontoggle: (e) => { e.target.open ? openIds.add(b.id) : openIds.delete(b.id); } },
      h("summary", null,
        h("span", { class: "bk__name" }, b.name),
        h("span", null, h("span", { class: "pill pill--" + b.status }, STATUS[b.status]), clash ? h("span", { class: "pill pill--warn" }, "Date taken") : null),
        h("span", { class: "bk__meta" },
          h("span", null, h("b", null, b.event_type)),
          h("span", null, "Date: ", h("b", null, fmtDate(b.event_date))),
          b.guests ? h("span", null, b.guests + " guests") : null,
          b.budget ? h("span", null, b.budget) : null,
          h("span", null, "Received " + fmtStamp(b.created_at)))),
      h("div", { class: "bk__body" },
        h("dl", { class: "bk__grid" },
          h("div", null, h("dt", null, "Phone"), h("dd", null, b.phone)),
          b.email ? h("div", null, h("dt", null, "Email"), h("dd", null, b.email)) : null,
          h("div", null, h("dt", null, "Alternative date"), h("dd", null, fmtDate(b.alt_date))),
          b.services ? h("div", null, h("dt", null, "Services"), h("dd", null, b.services)) : null),
        h("div", { class: "bk__contact" },
          h("a", { href: "tel:" + b.phone.replace(/[^\d+]/g, "") }, "Call"),
          h("a", { href: "https://wa.me/" + wa, target: "_blank", rel: "noopener" }, "WhatsApp"),
          b.email ? h("a", { href: "mailto:" + b.email }, "Email") : null),
        clash ? h("p", { class: "adm-error" }, fmtDate(b.event_date) + " is already full. Change this booking's date before approving, or raise the events-per-day number in the Calendar tab.") : null,
        h("div", { class: "bk__edit" },
          h("div", { class: "adm-row" }, field("Event date", dateInput),
            h("button", { class: "btn btn--ghost btn--small", type: "button", onclick: () => updateBooking(b.id, { event_date: dateInput.value || null }, "Date saved.") }, "Save date")),
          h("div", null, field("Your private notes", notes),
            h("button", { class: "btn btn--ghost btn--small", type: "button", style: "margin-top:8px", onclick: () => updateBooking(b.id, { owner_notes: notes.value.trim() || null }, "Notes saved.") }, "Save notes"))),
        b.message ? h("details", null, h("summary", { style: "cursor:pointer;font-weight:600;color:var(--maroon);min-height:32px" }, "Full message from the form"), h("pre", { class: "bk__msg" }, b.message)) : null,
        actions));
    return details;
  }

  function renderList() {
    const list = $("#list");
    const rows = bookings.filter((b) => filter === "all" || b.status === filter);
    list.textContent = "";
    rows.forEach((b) => list.append(bookingCard(b)));
    $("#emptyList").hidden = rows.length > 0;
  }

  /* ---------- calendar ---------- */
  function renderCalendar() {
    const grid = $("#cal");
    grid.textContent = "";
    $("#calTitle").textContent = MONTHS[cal.m] + " " + cal.y;
    $("#capInput").value = capacity;
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach((d) => grid.append(h("div", { class: "adm-cal__dow" }, d)));
    const first = new Date(cal.y, cal.m, 1);
    const lead = (first.getDay() + 6) % 7;
    const days = new Date(cal.y, cal.m + 1, 0).getDate();
    for (let i = 0; i < lead; i++) grid.append(h("div", { class: "cal-day cal-day--out", "aria-hidden": "true" }));
    for (let d = 1; d <= days; d++) {
      const key = iso(cal.y, cal.m, d);
      const info = dayInfo(key);
      const names = info.rows.filter((r) => !r.full_day).map((r) => { const bk = r.booking_id && byId(r.booking_id); return bk ? bk.name : "Booked"; });
      let cls = "cal-day", label = "", aria = fmtDate(key) + ", free";
      if (info.closed) { cls += " cal-day--block"; const r = info.rows.find((x) => x.full_day); label = (r && r.reason) || "Closed"; aria = fmtDate(key) + ", closed"; }
      else if (info.full) { cls += " cal-day--booked"; label = names.join(", "); aria = fmtDate(key) + ", full: " + names.join(", "); }
      else if (info.used > 0) { cls += " cal-day--part"; label = info.used + " of " + capacity + ": " + names.join(", "); aria = fmtDate(key) + ", " + info.used + " of " + capacity + " booked"; }
      else if (key < todayISO) cls += " cal-day--past";
      if (key === todayISO) cls += " cal-day--today";
      if (key === selDay) cls += " is-sel";
      grid.append(h("button", { class: cls, type: "button", "aria-label": aria, onclick: () => { selDay = key; renderCalendar(); renderDayBox(); } },
        h("b", null, d), label ? h("small", null, label) : null));
    }
  }

  function renderDayBox() {
    const box = $("#dayBox");
    box.textContent = "";
    if (!selDay) { box.hidden = true; return; }
    const info = dayInfo(selDay);
    box.hidden = false;
    box.append(h("h3", null, fmtDate(selDay)));
    if (info.closed) box.append(h("p", null, "Closed for the whole day."));
    else box.append(h("p", null, info.used + " of " + capacity + " places used" + (info.full ? ". This date is full, so customers see it as taken." : ". Customers can still choose this date.")));

    info.rows.forEach((r) => {
      const bk = r.booking_id ? byId(r.booking_id) : null;
      if (bk) {
        box.append(h("div", { class: "adm-row" }, h("span", null, h("b", null, bk.name), " (" + bk.event_type + ")"),
          h("button", { class: "btn btn--ghost btn--small", type: "button", onclick: () => { openIds.add(bk.id); filter = "all"; setView("bookings"); renderFilters(); renderList(); const el = $('[data-id="' + bk.id + '"]'); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); } }, "Open booking")));
      } else {
        box.append(h("div", { class: "adm-row" }, h("span", null, "Closed by you" + (r.reason ? ": " + r.reason : "")),
          h("button", { class: "btn btn--danger btn--small", type: "button", onclick: async () => {
            const { error } = await sb.from("booked_dates").delete().eq("id", r.id);
            if (error) return toast(error.message, true);
            blocks = blocks.filter((x) => x.id !== r.id); renderCalendar(); renderDayBox(); toast("Day reopened.");
          } }, "Reopen this day")));
      }
    });

    if (selDay < todayISO) { box.append(h("p", { class: "adm-muted" }, "This date has passed.")); return; }
    if (!info.closed) {
      const reason = h("input", { type: "text", maxlength: "80", placeholder: "e.g. Family event" });
      box.append(h("div", { class: "bk__edit" }, field("Close the whole day yourself (optional reason)", reason),
        h("div", null, h("button", { class: "btn btn--small", type: "button", onclick: async () => {
          const { data, error } = await sb.from("booked_dates").insert({ day: selDay, full_day: true, reason: reason.value.trim() || null }).select().single();
          if (error) return toast(error.message, true);
          blocks.push(data); renderCalendar(); renderDayBox(); toast("Day closed.");
        } }, "Close this day"))));
    }
  }

  async function saveCapacity() {
    const n = parseInt($("#capInput").value, 10);
    if (!(n >= 1 && n <= 10)) return toast("Enter a number from 1 to 10.", true);
    const { error } = await sb.from("settings").update({ max_events_per_day: n }).eq("id", true);
    if (error) return toast(error.message, true);
    capacity = n; renderAll(); toast("Saved. Up to " + n + " event" + (n > 1 ? "s" : "") + " per day.");
  }

  function renderAll() { renderFilters(); renderList(); renderCalendar(); renderDayBox(); }

  function setView(v) {
    view = v;
    $("#tabBookings").setAttribute("aria-selected", String(v === "bookings"));
    $("#tabCalendar").setAttribute("aria-selected", String(v === "calendar"));
    $("#bookingsView").hidden = v !== "bookings";
    $("#calendarView").hidden = v !== "calendar";
  }

  /* ---------- sign in ---------- */
  async function enter(session) {
    const { data, error } = await sb.from("admins").select("email");
    if (error || !data || !data.length) {
      await sb.auth.signOut();
      show("loginView");
      say("loginError", "This account is not the owner account.");
      return;
    }
    $("#whoami").textContent = session.user.email;
    show("dash");
    setView("bookings");
    await loadAll();
    clearInterval(pollTimer);
    pollTimer = setInterval(() => { if (!document.hidden && !pending) loadAll(true); }, 45000);
  }

  async function boot() {
    if (!window.RariDB || !window.RariDB.enabled) return show("notConfigured");
    try { sb = await window.RariDB.client(); }
    catch (_) { $("#loading").textContent = "Could not reach the booking service. Check your internet and reload."; return; }

    sb.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") show("resetView");
      if (event === "SIGNED_OUT") { clearInterval(pollTimer); show("loginView"); }
    });

    if (/type=recovery/.test(location.hash)) return show("resetView");
    const { data } = await sb.auth.getSession();
    if (data.session) await enter(data.session); else show("loginView");
  }

  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("#loginEmail").value.trim(), pass = $("#loginPass").value;
    if (!email || !pass) return say("loginError", "Enter your email and password.");
    const btn = $("#loginBtn");
    btn.disabled = true; btn.textContent = "Signing in...";
    const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
    btn.disabled = false; btn.textContent = "Sign in";
    if (error) return say("loginError", "Wrong email or password.");
    say("loginError", "");
    $("#loginPass").value = "";
    await enter(data.session);
  });

  $("#forgotBtn").addEventListener("click", async () => {
    const email = $("#loginEmail").value.trim();
    if (!email) return say("loginError", "Type your email above first, then press Forgot password.");
    await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    say("loginError", "");
    toast("If that is the owner email, a reset link is on its way.");
  });

  $("#resetForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw = $("#newPass").value;
    if (pw.length < 8) return say("resetError", "Use at least 8 characters.");
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) return say("resetError", error.message);
    say("resetError", "");
    history.replaceState(null, "", location.pathname);
    toast("Password saved.");
    const { data } = await sb.auth.getSession();
    if (data.session) await enter(data.session); else show("loginView");
  });

  $("#capSave").addEventListener("click", saveCapacity);
  $("#signOut").addEventListener("click", () => sb.auth.signOut());
  $("#refreshBtn").addEventListener("click", async () => { await loadAll(); toast("Up to date."); });
  $("#tabBookings").addEventListener("click", () => setView("bookings"));
  $("#tabCalendar").addEventListener("click", () => { setView("calendar"); renderCalendar(); });
  $("#calPrev").addEventListener("click", () => { cal.m--; if (cal.m < 0) { cal.m = 11; cal.y--; } renderCalendar(); });
  $("#calNext").addEventListener("click", () => { cal.m++; if (cal.m > 11) { cal.m = 0; cal.y++; } renderCalendar(); });
  $("#calToday").addEventListener("click", () => { cal = { y: now.getFullYear(), m: now.getMonth() }; selDay = todayISO; renderCalendar(); renderDayBox(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && sb && !$("#dash").hidden && !pending) loadAll(true); });

  boot();
})();
