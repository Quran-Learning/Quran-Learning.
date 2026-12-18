/* Quran Learning - service worker.
   Tugas: simpan fail app (HTML, ikon, manifest) dalam cache supaya app dibuka tanpa internet.
   API al-Quran dan audio TIDAK disentuh di sini (halaman uruskan sendiri). */
const VER = 'ql-8.1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg', './apple-touch-icon.png', './fonts/surah-names.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VER)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('ql-') && k !== VER).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;

  /* Halaman utama: cuba rangkaian dahulu (supaya kemas kini cepat sampai), jika gagal guna cache.
     cache:'no-cache' = sentiasa semak dengan pelayan (GitHub Pages cache HTTP ~10 minit), jadi versi baru tidak tertangguh. */
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r, { cache: 'no-cache' }).then(res => {
        if (res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put('./index.html', cp)); }
        return res;
      }).catch(() => caches.match('./index.html').then(m => m || caches.match('./')))
    );
    return;
  }

  /* Fail lain (ikon, fon, manifest): cache dahulu, kemudian rangkaian */
  e.respondWith(
    caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put(r, cp)); }
      return res;
    }))
  );
});
