/* Puls Impression: die App selbst startet auch ohne Internet. Bücher, Schlüssel und Druckliste verwaltet drucker.html (Ordner „puls-ordner“). */
const APP = "puls-app-1", TEILE = ["drucker.html", "logo.png", "js/pdf-lib.min.js", "check.bin"];
self.addEventListener("install", e => e.waitUntil(caches.open(APP).then(c => Promise.all(TEILE.map(u => c.add(new Request(u, { cache:"no-cache" }))))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("puls-app-") && n !== APP).map(n => caches.delete(n)))).then(() => self.clients.claim())));
async function netzZuerst(req, name){
  const c = await caches.open(APP), alt = await c.match(name), stopp = new AbortController(), uhr = alt && setTimeout(() => stopp.abort(), 6000);
  try { const r = await fetch(name, { cache:"no-cache", signal: stopp.signal }); if (r.ok) await c.put(name, r.clone()); return r.ok || !alt ? r : alt; }
  catch(x) { if (alt) return alt; throw x; } finally { clearTimeout(uhr); }
}
async function ordnerZuerst(req, name){
  const c = await caches.open(APP), alt = await c.match(name);
  const neu = fetch(name, { cache:"no-cache" }).then(async r => { if (r.ok) await c.put(name, r.clone()); return r; });
  if (alt) { neu.catch(() => {}); return alt; }
  return neu;
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), basis = new URL("./", self.location).href;
  if (e.request.method !== "GET" || !u.href.startsWith(basis)) return;
  const name = basis + u.pathname.slice(new URL(basis).pathname.length);
  if (/\/(drucker\.html|check\.bin)$/.test(u.pathname)) e.respondWith(netzZuerst(e.request, name));
  else if (/\/(logo\.png|cover\.jpg|pdf-lib\.min\.js)$/.test(u.pathname)) e.respondWith(ordnerZuerst(e.request, name));
});
