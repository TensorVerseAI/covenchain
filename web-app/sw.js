/* Covenchain Web App service worker: caches the app shell for home-screen launch. */
const CACHE = "covenchain-web-app-v1";
const SHELL = [
  "/web-app/",
  "/web-app/index.html",
  "/web-app/app.css",
  "/web-app/app.js",
  "/web-app/manifest.webmanifest",
  "/web-app/icon-192.png",
  "/web-app/icon-512.png",
  "/web-app/apple-touch-icon.png",
  "/web-app/moonbotz.png",
  "/web-app/moonbotz-avatar.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("covenchain-web-app-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith("/web-app/")) return;
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put("/web-app/", copy));
          return res;
        })
        .catch(() => caches.match("/web-app/").then((hit) => hit || caches.match("/web-app/index.html")))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return res;
    }))
  );
});
