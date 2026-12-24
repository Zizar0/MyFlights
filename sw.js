// Généré par tools/build_sw.py
const CACHE = 'mes-vols-73ec4e8ad7d8', FILES = ["./", "airlines.json", "airports.json", "app.css", "app.js", "art.js", "card.js", "core.js", "fonts/b612-mono-400.woff2", "fonts/inter-400.woff2", "fonts/inter-500.woff2", "fonts/inter-600.woff2", "fonts/inter-700.woff2", "fonts/inter-tight-600.woff2", "fonts/inter-tight-700.woff2", "fonts/inter-tight-800.woff2", "globe.js", "icao.json", "icons/180.png", "icons/192.png", "icons/512.png", "icons/mask.png", "index.html", "land.json", "lib/d3.min.js", "lib/topojson.min.js", "logos.json", "manifest.webmanifest", "pays.json", "solo.css", "solo.js", "world.json"];
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mes-vols-') && x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r || fetch(e.request)));
});
