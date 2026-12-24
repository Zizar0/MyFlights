"""Régénère sw.js : à lancer après chaque changement, sinon les téléphones gardent l'ancienne version."""
import hashlib, json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
files = sorted(str(p.relative_to(root)) for p in root.rglob('*') if p.is_file() and p.suffix in {'.html', '.css', '.js', '.json', '.webmanifest', '.png', '.woff2'} and p.name != 'sw.js' and '.git' not in p.parts)
h = hashlib.sha256()
for f in files: h.update(f.encode() + (root / f).read_bytes())
(root / 'sw.js').write_text(f"""// Généré par tools/build_sw.py
const CACHE = 'mes-vols-{h.hexdigest()[:12]}', FILES = {json.dumps(['./'] + files)};
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {{cache: 'reload'}})))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mes-vols-') && x !== CACHE).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {{
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, {{ignoreSearch: true}})).then(r => r || fetch(e.request)));
}});
""")
