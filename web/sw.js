// Keeps the app's files on the device, so it opens without a connection. scripts/build.mjs fills in the two constants.
const VERSION = '__VERSION__';
const FILES = '__FILES__';

self.addEventListener('install', (event) => {
  // Fetched past the browser's own cache, so that a new version is never a mix of old and new files.
  const files = FILES.map((file) => new Request(file, { cache: 'reload' }));
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(files)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n.startsWith('pesolibre-') && n !== VERSION).map((n) => caches.delete(n))),
    ),
  );
});

// The user chose to update now, and not the next time the app starts.
self.addEventListener('message', (event) => {
  if (event.data === 'install') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches
      .open(VERSION)
      .then((cache) => cache.match(event.request, { ignoreSearch: true }))
      .then((saved) => saved ?? fetch(event.request)),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((open) => (open[0] ? open[0].focus() : self.clients.openWindow('./'))),
  );
});
