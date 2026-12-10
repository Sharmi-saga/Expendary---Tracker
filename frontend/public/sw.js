// Minimal service worker: makes Expendary installable. It does not cache data,
// so balances and transactions are always fetched live from the server.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
