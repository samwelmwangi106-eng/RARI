/* Rari Events settings. Edit this file with the client's real details. */
window.CONFIG = {
  // WhatsApp number in international format, digits only (Kenya: 2547XXXXXXXX)
  whatsapp: "254741917048",
  phoneDisplay: "+254 741 917048",
  email: "mwangiwambui0809@gmail.com",
  // Paste a Formspree / Web3Forms / Getform endpoint here to receive inquiries by email.
  // Example: "https://formspree.io/f/abcdwxyz". Leave empty to use WhatsApp only.
  formEndpoint: "",
  // Social media links. Replace each with the client's full profile URL.
  // Leave a value as "" to hide that button.
  social: {
    instagram: "https://www.instagram.com/_rarievents.ke",   // e.g. https://www.instagram.com/rarievents
    tiktok: "https://www.tiktok.com/@_rarievents.ke",         // e.g. https://www.tiktok.com/@rarievents
    facebook: "https://www.facebook.com/"      // e.g. https://www.facebook.com/rarievents
  },
  // Booking backend (Supabase). Leave both empty to run without it (WhatsApp-only mode).
  // Both values are PUBLIC by design. See docs/BACKEND_SETUP.md. Never paste the service_role key here.
  supabase: {
    url: "",       // e.g. https://abcdxyzcompany.supabase.co
    anonKey: ""    // the "anon public" key
  }
};
