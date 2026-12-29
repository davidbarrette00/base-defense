// Keeps the whole game on the phone. `npm run build` rewrites the version line,
// which is what makes installed copies fetch an update.
const VERSION = '86a6582753';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'fonts/anybody.woff2', 'fonts/figtree.woff2', 'art/army.webp',
  'js/main.js', 'js/data.js', 'js/engine.js', 'js/atlas.js', 'js/view.js', 'js/audio.js', 'js/update.js', 'js/version.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
// The prefix is from the first version, so that its old copies get cleaned up too.
const PREFIX = 'sandbox-siege-', CACHE = PREFIX + VERSION;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
