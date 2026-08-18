// Service worker mínimo: habilita a instalação do app e serve o shell offline.
const CACHE = "kevincar-v2";
const SHELL = ["/", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data === "sw-off") {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
        .finally(() => self.registration.unregister()),
    );
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  // Rotas públicas de emergência nunca usam cache.
  if (url.pathname.startsWith("/emergencia")) return;

  const ehNavegacao = req.mode === "navigate";

  event.respondWith(
    fetch(req)
      .then((res) => {
        // HTML nunca é guardado em cache: evita misturar página velha com arquivos novos.
        if (!ehNavegacao && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => undefined);
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => hit || (ehNavegacao ? caches.match("/") : undefined)),
      ),
  );
});

// Notificações de chamados emergenciais.
self.addEventListener("push", (event) => {
  let dados = { title: "🚨 NOVO CHAMADO EMERGENCIAL", body: "Cliente aguardando atendimento. Toque para visualizar.", url: "/emergencias" };
  try {
    if (event.data) dados = { ...dados, ...event.data.json() };
  } catch {
    /* payload simples */
  }
  event.waitUntil(
    self.registration.showNotification(dados.title, {
      body: dados.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      vibrate: [400, 200, 400, 200, 400],
      requireInteraction: true,
      tag: dados.tag || "chamado-emergencia",
      renotify: true,
      data: { url: dados.url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destino = (event.notification.data && event.notification.data.url) || "/emergencias";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientes) => {
      for (const c of clientes) {
        if ("focus" in c) {
          c.navigate(destino);
          return c.focus();
        }
      }
      return self.clients.openWindow(destino);
    }),
  );
});
