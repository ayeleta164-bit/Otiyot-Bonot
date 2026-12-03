// Offline support. With a connection the game always loads the newest files from the site;
// a copy of everything is kept so the game still opens without a connection.
// Bump VERSION whenever files change.
const VERSION = 'v12';
const CACHE = `otiyot-bonot-${VERSION}`;
const SHELL = [
  './', 'index.html', 'css/app.css', 'js/app.js', 'js/content.js', 'js/audio.js', 'audio/clips.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

// cache: 'reload' skips the browser's HTTP cache, so a new version never stores old files
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('otiyot-bonot-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const keep = (req, res) => {
  if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const sameSite = new URL(req.url).origin === self.location.origin;
  if (sameSite) {
    // the game's own files: newest from the network, the saved copy when offline
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => keep(req, res))
      .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./'))));
  } else {
    // fonts: saved copy first, they never change
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => keep(req, res))));
  }
});
