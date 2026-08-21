// Worker de limpeza temporário. Remove o cache antigo que podia misturar
// versões do app e depois desregistra a si próprio. A instalação do app
// continua funcionando pelo manifest, sem cache offline.
// Aceita o prefixo antigo (kevincar-) e o novo (gestorpro-) para limpar
// qualquer cache órfão deixado por versões anteriores do app.
function isAppCache(name) {
  return name.startsWith("kevincar-") || name.startsWith("gestorpro-");
}

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      try {
        const cacheNames = await caches.keys();
        await Promise.allSettled(
          cacheNames.filter(isAppCache).map((name) => caches.delete(name)),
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
