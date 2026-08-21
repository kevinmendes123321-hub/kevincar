import { MARCA, PREFIXOS_ANTIGOS } from "@/lib/marca";

/** limpa o cache atual e também o prefixo antigo, evitando cache órfão */
const APP_CACHE_PREFIXES = [MARCA.cachePrefix, PREFIXOS_ANTIGOS.cache];

function registrationUsesAppWorker(registration: ServiceWorkerRegistration) {
  return [registration.installing, registration.waiting, registration.active].some((worker) =>
    worker?.scriptURL.endsWith("/sw.js"),
  );
}

export async function clearLegacyAppWorker() {
  if ("serviceWorker" in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations.filter(registrationUsesAppWorker).map((registration) => registration.unregister()),
    );
  }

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
  const url = new URL(window.location.href);
  url.searchParams.delete("sw");
  url.searchParams.set("recovered", Date.now().toString());
  window.location.replace(url.toString());
}