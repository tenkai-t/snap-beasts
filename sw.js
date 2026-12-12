const prefix = "snap-beasts-v",
  cacheName = prefix + "1.5.0",
  files = [
    "./index.html",
    "./manifest.webmanifest",
    "./apple-touch-icon.png",
    "./icon-192.png",
    "./icon-32.png",
    "./icon-512.png",
    "./icon-maskable-512.png",
    "./style.css?v=1.5.0",
    "./album.css?v=1.5.0",
    "./art.css?v=1.5.0",
    "./story.css?v=1.5.0",
    "./ui.css?v=1.5.0",
    "./war.css?v=1.5.0",
    "./game.js?v=1.5.0",
    "./battle.js?v=1.5.0",
    "./vault.js?v=1.5.0",
    "./album.js?v=1.5.0",
    "./backup.js?v=1.5.0",
    "./home.js?v=1.5.0",
    "./portraits.js?v=1.5.0",
    "./roster.js?v=1.5.0",
    "./story.js?v=1.5.0",
    "./tactics.js?v=1.5.0",
  ];
const page = new URL("./index.html", self.location.href).href;
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(files.map((f) => new Request(f, { cache: "reload" })));
      const text = await (await cache.match(page)).text();
      if (!text.includes('data-release="1.5.0"')) throw new Error("Waiting for matching release");
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== cacheName) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== "GET" || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      if (req.mode === "navigate") {
        try {
          const r = await fetch(req, { cache: "no-cache" });
          if (r.ok) return r;
        } catch {}
        return (await cache.match(page)) || Response.error();
      }
      return (await cache.match(req)) || fetch(req);
    })(),
  );
});
