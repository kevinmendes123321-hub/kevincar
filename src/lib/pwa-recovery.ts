import { MARCA, PREFIXOS_ANTIGOS } from "@/lib/marca";

/** limpa o cache atual e também o prefixo antigo, evitando cache órfão */
const APP_CACHE_PREFIXES = [MARCA.cachePrefix, PREFIXOS_ANTIGOS.cache];

export async function clearLegacyAppWorker() {
  // O Vite PWA plugin gerencia o ciclo de vida agora.
  // Mantemos a função para compatibilidade mas sem forçar unregister do novo worker.
  
  // Apenas limpamos caches antigos se necessário
  if ("caches" in window) {
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames
        .filter((cacheName) => APP_CACHE_PREFIXES.some((prefix) => cacheName.startsWith(prefix)))
        .map((cacheName) => caches.delete(cacheName)),
    );
  }
}

export async function recoverAndReload() {
  await clearLegacyAppWorker();
  
  // Se houver um service worker, tentamos desregistrar apenas em caso crítico de recuperação
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const registration of registrations) {
      await registration.unregister();
    }
  }

  const url = new URL(window.location.href);
  url.searchParams.delete("sw");
  url.searchParams.set("recovered", Date.now().toString());
  window.location.replace(url.toString());
}
