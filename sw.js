// Service worker: потрібен браузеру, щоб сайт можна було встановити як застосунок.
// Файли сайту беремо з мережі, а копію в кеші тримаємо лише на випадок, якщо інтернет зник.
// Запити до Google (відповіді, результати) не кешуються ніколи.
const CACHE = 'dq-v144';
const SHELL = ['./', './index.html', './home.html', './design-quiz/', './admin.html', './fun-facts.html', './about-me.html', './config.js', './api.js', './theme.js', './i18n.js', './analytics.js', './i18n-en.js', './tokens.css', './install.js', './nav.js', './facts-bg.js', './favicon.svg', './fonts.css'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
