const VERSION = "reader-163aba5e3a01";
const CACHE = "lingtai-" + VERSION + "-shell2";
const ASSETS = [
  "/",
  ...["sutras", "ksitigarbha_sutra", "lotus_sutra"].map(book => "/data/" + book + ".js?v=" + VERSION),
  "/manifest.webmanifest",
  "/assets/ip-waiting.jpg",
  "/assets/ip-rejoice.jpg",
  "/assets/ip-complete.jpg",
  "/assets/ip-comfort.jpg",
  "/assets/logo-seal.jpg",
  "/assets/muyu-body.jpg",
  "/assets/rare-a.woff",
  "/assets/rare-b.woff",
  "/assets/icon-192.png",
  "/assets/apple-touch-icon.png",
  "/assets/app-icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    // Keep the last working edition if a new book or the home page fails to download.
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(url => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("lingtai-") && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function audioResponse(request, id) {
  // Only complete, explicitly downloaded tracks enter these per-book caches.
  const response = await caches.match(request.url, { cacheName: "recitation-" + id });
  if (!response) return fetch(request);
  const range = request.headers.get("Range");
  if (!range) return response;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!match || !(match[1] || match[2])) return response;
  const blob = await response.blob();
  const start = match[1] ? Number(match[1]) : Math.max(0, blob.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), blob.size - 1) : blob.size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + blob.size } });
  }
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": blob.type || "audio/mpeg",
      "Accept-Ranges": "bytes",
      "Content-Length": String(end - start + 1),
      "Content-Range": "bytes " + start + "-" + end + "/" + blob.size
    }
  });
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const track = /^\/audio\/([a-z_]+)\/[a-f0-9]+\.mp3$/.exec(url.pathname);
  if (track) {
    event.respondWith(audioResponse(request, track[1]));
  } else if (request.mode === "navigate" && ["/", "/index.html"].includes(url.pathname)) {
    // Leave /privacy, /support and source documents on their actual routes.
    event.respondWith((async () => {
      try {
        const response = await fetch("/", { cache: "no-cache" });
        if (response.ok) return response;
      } catch {}
      return (await caches.match("/", { cacheName: CACHE })) || Response.error();
    })());
  } else if (ASSETS.includes(url.pathname + url.search)) {
    event.respondWith(caches.match(request, { cacheName: CACHE }).then(cached => cached || fetch(request)));
  }
});
