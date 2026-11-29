// Offline support. Network first: when online, players always get the newest version of the game;
// the saved copy is only used when there is no connection. Leaderboard calls are never cached.
const CACHE = 'tenfold-v27';
const FILES = ['./', 'index.html', 'style.css', 'boot.js', 'app.js', 'stage.js', 'config.js', 'daily.js', 'twists.js', 'host-lines.js', 'icons.js', 'backs.js', 'lists.js', 'words.js', 'modes.js', 'advent.js', 'questions.js', 'manifest.webmanifest',
  'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match('./'))));
});
