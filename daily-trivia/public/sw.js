// Offline support. Network first: when online, players always get the newest version of the game;
// the saved copy is only used when there is no connection. Leaderboard calls are never cached.
const CACHE = 'tenfold-v41';
const FILES = ['./', 'index.html', 'style.css', 'boot.js', 'app.js', 'stage.js', 'config.js', 'daily.js', 'twists.js', 'host-lines.js', 'icons.js', 'backs.js', 'lists.js', 'words.js', 'modes.js', 'advent.js', 'questions.js', 'manifest.webmanifest',
  'icon.svg', 'icon-192.png', 'icon-512.png', 'logo-card.svg'];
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

// Streak reminders: show the notification, and open the game when it's tapped.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'TenFold', {
    body: d.body || "Today's show is waiting.", icon: 'icon-192.png', badge: 'icon-192.png',
    tag: 'tenfold-reminder', renotify: true, data: { url: d.url || './' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    const w = ws.find((c) => 'focus' in c);
    return w ? w.focus().then((c) => (c.navigate ? c.navigate(url) : c)) : self.clients.openWindow(url);
  }));
});
