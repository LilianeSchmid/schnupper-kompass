// Zuerst das Netz, damit Änderungen gleich ankommen; ohne Empfang kommt alles aus dem Speicher.
const SPEICHER = 'kompass-4'
const DATEIEN = ['./', 'index.html', 'app.css', 'app.js', 'lib/framework7.css', 'lib/framework7.js', 'lib/icons.woff2', 'daten/berufe.js', 'daten/fahrplan.js', 'daten/fakten.json', 'daten/betriebe.json', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png']
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SPEICHER).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting())) })
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('kompass-') && n !== SPEICHER).map((n) => caches.delete(n)))).then(() => self.clients.claim())) })
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith((async () => {
    const c = await caches.open(SPEICHER)
    const netz = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r })
    // Bei schlechtem Empfang höchstens 2,5 Sekunden warten
    const warten = new Promise((_, nein) => setTimeout(() => nein(new Error('langsam')), 2500))
    try { return await Promise.race([netz, warten]) }
    catch { return (await c.match(e.request, { ignoreSearch: true })) ?? netz }
  })())
})
