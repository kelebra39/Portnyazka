const CACHE_NAME = "portnyazhka-pwa-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./pantone-db.js",
  "./app.js",
  "./manifest.webmanifest",
  "./assets/icon.png",
  "./assets/atelier-banner.jpg",
  "./assets/playfair_display.ttf",
  "./assets/manrope.ttf",
  "./assets/jetbrains_mono.ttf"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
