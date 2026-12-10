/* Rari Events: talks to the booking backend (Supabase).
   If js/config.js has no Supabase details, RariDB.enabled is false and the
   site simply works without date checking (WhatsApp-only mode). */
(function () {
  "use strict";
  const c = (window.CONFIG && window.CONFIG.supabase) || {};
  const enabled = !!(c.url && c.anonKey);
  const SDK = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
  let clientPromise = null;

  function loadSdk() {
    return new Promise((resolve, reject) => {
      if (window.supabase && window.supabase.createClient) return resolve();
      const s = document.createElement("script");
      s.src = SDK;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Could not load the booking service"));
      document.head.appendChild(s);
    });
  }

  function client() {
    if (!enabled) return Promise.resolve(null);
    if (!clientPromise) {
      clientPromise = loadSdk().then(() =>
        window.supabase.createClient(c.url, c.anonKey, { auth: { persistSession: true, autoRefreshToken: true } })
      );
      clientPromise.catch(() => { clientPromise = null; });
    }
    return clientPromise;
  }

  async function rpc(name, args) {
    const cl = await client();
    const { data, error } = await cl.rpc(name, args);
    if (error) throw error;
    return data;
  }

  window.RariDB = {
    enabled,
    client,
    // true if the date is free, false if taken or already past
    isFree: (d) => rpc("is_date_available", { d }),
    // array of 'YYYY-MM-DD' strings
    nextFree: (from, n) => rpc("next_free_dates", { from_date: from, how_many: n || 3 }),
    // { ok: true } or { ok: false, reason: 'date_taken' | 'past_date' | 'invalid' | 'too_many' }
    submit: (payload) => rpc("submit_inquiry", { payload })
  };
})();
