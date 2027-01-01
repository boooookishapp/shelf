// App files: always checked with the server, so an update never mixes old and new files; cached copy when offline. Fonts and the cover reader: cache first.
const CACHE = "bookish-v18";
const SHELL = ["./", "index.html", "styles.css", "app.js", "data.js", "art.js", "store.js", "calendar.js", "sync.js", "cloud.js", "config.js", "covers.js", "install.js", "care.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "donate-qr.jpg"];
const LIBS = ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const save = async (res) => {
    if (res.ok || res.type === "opaque") (await caches.open(CACHE)).put(e.request, res.clone());
    return res;
  };
  if (url.origin === location.origin) e.respondWith(fetch(e.request.url, { cache: "no-cache" }).then(save).catch(() => caches.match(e.request, { ignoreSearch: true })));
  else if (LIBS.includes(url.hostname)) e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(save)));
});
