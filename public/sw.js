// Permet d'ouvrir l'application sans connexion : ses fichiers sont gardés sur l'appareil.
// Les échanges avec Supabase ne passent pas par ici (ils sont gérés par l'application).
const CACHE = "gm-v1";

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const res = await fetch("./index.html", { cache: "reload" });
    const html = await res.clone().text();
    await cache.put("./index.html", res);
    const files = [...html.matchAll(/(?:src|href)="(\.?\/?assets\/[^"]+)"/g)].map((m) => new URL(m[1], self.location.href).href);
    ["./manifest.webmanifest", "./icon-192.png", "./icon-512.png"].forEach((f) => files.push(new URL(f, self.location.href).href));
    await Promise.all(files.map((u) => cache.add(u).catch(() => {})));
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    // Page : on prend la plus récente si le réseau répond vite, sinon la copie gardée sur l'appareil
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const net = fetch(req).then((res) => { cache.put("./index.html", res.clone()); return res; });
      const cached = await cache.match("./index.html");
      if (!cached) return net;
      const slow = new Promise((resolve) => setTimeout(() => resolve(cached), 3500));
      return Promise.race([net, slow]).catch(() => cached);
    })());
    return;
  }

  // Fichiers de l'application : copie locale d'abord (leurs noms changent à chaque nouvelle version)
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
