// Offline support: the app shell is cached on first visit; later visits work without a connection.
// Bump VERSION whenever files change so phones pick up the new version.
const VERSION = 'v1';
const CACHE = `otiyot-bonot-${VERSION}`;
const SHELL = [
  './', 'index.html', 'css/app.css', 'js/app.js', 'js/content.js', 'js/audio.js', 'audio/clips.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('otiyot-bonot-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Cache first, then network; anything fetched (fonts, audio clips) is kept for offline use.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return res;
  })));
});
