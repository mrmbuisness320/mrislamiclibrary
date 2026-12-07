/* Google Drive API key (browser key). In Google Cloud Console → Credentials, restrict it to:
   • API: "Google Drive API" only
   • Websites (HTTP referrers): your site address, e.g. https://YOURNAME.github.io/* */
const DRIVE_API_KEY = "AIzaSyBmJDAvAwjo8F-SmZEuADNov0ORMHecrvU";

/* Keys used only for READING books (the visitors). The load is shared between them and a failing key is skipped.
   Make each key in its own Google Cloud project so each has its own daily quota. */
const DRIVE_READER_KEYS = [
  "AIzaSyB5ZUiyvAwVhERKaPbdheXEEgAzf6Uq0JE",
  "AIzaSyCVZuJvCjoW-nwyNEosq2KqJFOfHqDQQkc",
  "AIzaSyDnL213VLZY2zA5pOqCsyKlefFKYu7JIsM"
];
function driveReadKeys() {
  const a = DRIVE_READER_KEYS.filter(Boolean).slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (typeof DRIVE_API_KEY !== 'undefined' && DRIVE_API_KEY) a.push(DRIVE_API_KEY);   // the admin key is the last fallback
  return a;
}
const driveReadUrl = (id, k) => `https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true&key=${k}`;
const driveApiId = u => { const m = String(u || '').match(/googleapis\.com\/drive\/v3\/files\/([\w-]+)/); return m ? m[1] : ''; };
