// Worker de limpeza temporário. Remove o cache antigo que podia misturar
// versões do app e depois desregistra a si próprio. A instalação do app
// continua funcionando pelo manifest, sem cache offline.
function isKevinCarCache(name) {
  return name.startsWith("kevincar-");
}

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      try {
        const cacheNames = await caches.keys();
        await Promise.allSettled(
          cacheNames.filter(isKevinCarCache).map((name) => caches.delete(name)),
        );
        await self.clients.claim();
        const windowClients = await self.clients.matchAll({ type: "window" });
        await Promise.allSettled(windowClients.map((client) => client.navigate(client.url)));
      } finally {
        await self.registration.unregister();
      }
    })(),
  ),
);
