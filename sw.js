// Ledger offline support: keeps the app's own files on the phone so it opens without internet.
// Your data is cached separately by Firebase (IndexedDB) and syncs when you're back online.
// Same number as APP_VER in index.html: the app reads it from here to know that a new version is out.
const CACHE = 'ledger-shell-v1.9.101';
const SHELL = ['./', './index.html', './manifest.json', './logo.svg', './apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];
// third-party files the app needs (Firebase SDK, fonts, spreadsheet import)
const CDN = /^https:\/\/(www\.gstatic\.com\/firebasejs|fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)\//;

const FIXED = /\/(firebasejs\/[\d.]+|npm\/[\w.-]+@[\d.]+)\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('ledger-shell-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;                       // never touch writes / AI calls
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !CDN.test(req.url)) return;          // Firestore, Gemini, FX APIs go straight to the network

  if (sameOrigin && url.pathname.endsWith('/sw.js')) return; // version check: always the real file

  // The page itself: network first (so updates arrive); the cached copy when offline or when the network takes over 1.2 seconds.
  if (req.mode === 'navigate' || (sameOrigin && /\/(index\.html)?$/.test(url.pathname))) {
    // no-cache: GitHub Pages lets browsers reuse a page for 10 minutes, which would hide a new version
    const net = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); } return res; });
    const saved = () => caches.match('./index.html').then(r => r || caches.match('./'));
    const late = new Promise(ok => setTimeout(ok, 1200)).then(saved).then(r => r || net);
    e.respondWith(Promise.race([net, late]).catch(saved));
    e.waitUntil(net.catch(() => {}));
    return;
  }

  // Everything else (icons, fonts, Firebase SDK): serve cached, refresh in the background.
  e.respondWith(
    caches.match(req).then(cached => {
      if (cached && FIXED.test(req.url)) return cached; // these addresses carry a version, so the file never changes
      const net = fetch(req).then(res => {
        if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
