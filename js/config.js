/* ============================================================
   MRM Islamic Library — SETTINGS
   Only this file needs your own values. Fill in the three lines
   marked with PASTE_..., save, and upload the site again.
   ============================================================ */
const CONFIG = {
  // Supabase → Project Settings → API
  SUPABASE_URL: "https://pgqfarfqdsrdvdezvoiz.supabase.co",          // e.g. https://abcdxyz.supabase.co
  SUPABASE_ANON_KEY: "sb_publishable_Yh6hHxgNS2AJPSHUtwoZNA_TpoHvLAM", // the "anon public" key (never the service_role key!)

  // The email of your developer (admin) account created in Supabase → Authentication → Users.
  // Must be the SAME email you put inside supabase_setup.sql
  ADMIN_EMAIL: "mrmmdmun@gmail.com",

  // Storage bucket name (created by supabase_setup.sql)
  STORAGE_BUCKET: "books",

  // Storage limit shown in the admin panel (Supabase free plan = 1 GB, Pro = 100 GB)
  STORAGE_LIMIT_GB: 1,

  // Used for prayer times until the visitor allows location access
  DEFAULT_LOCATION: { name: "Dhaka, Bangladesh", lat: 23.8103, lng: 90.4125 },

  // Prayer time calculation (Karachi method + Hanafi Asr is common in Bangladesh)
  // asrFactor: 2 = Hanafi, 1 = Shafi'i / Maliki / Hanbali
  PRAYER: { fajrAngle: 18, ishaAngle: 18, asrFactor: 2 }
};
