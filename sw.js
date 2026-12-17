/* Service worker FARIS Sragen
   - Halaman (HTML): network-first, cadangan dari cache saat offline
   - File statis & CDN (font, ikon, library): stale-while-revalidate
   - Firestore, Auth, dan API jadwal salat TIDAK pernah di-cache (data harus selalu terbaru) */
const VERSION = "faris-v6";
const SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "asset/pwa-icon-192.png",
  "asset/pwa-icon-512.png",
  "asset/pwa-icon-maskable-192.png",
  "asset/pwa-icon-maskable-512.png",
];
const CDN_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com", "unpkg.com", "www.gstatic.com"];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(VERSION)
      // allSettled: satu file hilang tidak menggagalkan instalasi
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !CDN_HOSTS.includes(url.hostname)) return; // Firestore/API: langsung ke jaringan

  // Navigasi halaman: network-first
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then(res => {
          // simpan tiap halaman dengan alamatnya sendiri (bukan selalu sebagai index.html)
          if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
          return res;
        })
        .catch(() => caches.match(req).then(r => r || caches.match("index.html")).then(r => r || caches.match("./")))
    );
    return;
  }

  // Aset lain: stale-while-revalidate
  e.respondWith(
    caches.open(VERSION).then(cache =>
      cache.match(req).then(hit => {
        const net = fetch(req)
          .then(res => { if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone()); return res; })
          .catch(() => hit);
        return hit || net;
      })
    )
  );
});
