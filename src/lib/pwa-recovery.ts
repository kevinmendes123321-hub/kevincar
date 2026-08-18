const APP_CACHE_PREFIX = "kevincar-";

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
        .filter((cacheName) => cacheName.startsWith(APP_CACHE_PREFIX))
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