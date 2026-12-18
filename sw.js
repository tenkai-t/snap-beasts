const prefix = "snap-beasts-v",
  cacheName = prefix + "1.6.0",
  files = [
    "./index.html",
    "./manifest.webmanifest",
    "./apple-touch-icon.png",
    "./icon-192.png",
    "./icon-32.png",
    "./icon-512.png",
    "./icon-maskable-512.png",
    "./style.css?v=1.6.0",
    "./album.css?v=1.6.0",
    "./art.css?v=1.6.0",
    "./story.css?v=1.6.0",
    "./ui.css?v=1.6.0",
    "./war.css?v=1.6.0",
    "./game.js?v=1.6.0",
    "./battle.js?v=1.6.0",
    "./vault.js?v=1.6.0",
    "./album.js?v=1.6.0",
    "./backup.js?v=1.6.0",
    "./home.js?v=1.6.0",
    "./portraits.js?v=1.6.0",
    "./roster.js?v=1.6.0",
    "./story.js?v=1.6.0",
    "./tactics.js?v=1.6.0",
    "./art/bat.webp?v=1.6.0",
    "./art/beetle.webp?v=1.6.0",
    "./art/bird.webp?v=1.6.0",
    "./art/butterfly.webp?v=1.6.0",
    "./art/cat.webp?v=1.6.0",
    "./art/deer.webp?v=1.6.0",
    "./art/dragon-fire.webp?v=1.6.0",
    "./art/dragon-water.webp?v=1.6.0",
    "./art/drop.webp?v=1.6.0",
    "./art/fox.webp?v=1.6.0",
    "./art/gatekeeper.webp?v=1.6.0",
    "./art/hare.webp?v=1.6.0",
    "./art/mirror.webp?v=1.6.0",
    "./art/seal.webp?v=1.6.0",
    "./art/serpent.webp?v=1.6.0",
    "./art/tortoise.webp?v=1.6.0",
  ];
const page = new URL("./index.html", self.location.href).href;
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(files.map((f) => new Request(f, { cache: "reload" })));
      const text = await (await cache.match(page)).text();
      if (!text.includes('data-release="1.6.0"')) throw new Error("Waiting for matching release");
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      // Keep the previous art available until open tabs have changed controller.
      await self.clients.claim();
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== cacheName) await caches.delete(k);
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
