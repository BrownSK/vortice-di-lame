// Rete prima, copia locale se manca la connessione: chi gioca riceve sempre l'ultima versione.
const C = 'vortice-di-lame-2', F = ['./', 'index.html', 'elements.js', 'art.js', 'game.js', 'ui.js', 'three.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('vortice-di-lame-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return; const own = u.origin === location.origin; if (!own && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return;
  e.respondWith((async () => { const c = await caches.open(C); try { const a = await fetch(own ? new Request(r.url, { cache: 'no-cache' }) : r); if (a.ok || a.type === 'opaque') c.put(r, a.clone()); return a; } catch (x) { const m = await c.match(r, { ignoreSearch: true }); if (m) return m; if (r.mode === 'navigate') return c.match('./'); throw x; } })());
});
