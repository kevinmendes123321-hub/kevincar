import { registerSW } from "virtual:pwa-register";

// Somente registra o service worker em produção e fora do Lovable Preview
const isProduction = import.meta.env.PROD;
const isSandbox = typeof window !== "undefined" && window.location.hostname.includes("lovable.app");

if (isProduction && !isSandbox) {
  // Remove caches antigos que ainda guardam telas e dados de versões passadas.
  if ("caches" in window) {
    void caches.keys().then((nomes) =>
      Promise.all(
        nomes
          .filter((nome) => nome === "supabase-api" || nome.includes("html"))
          .map((nome) => caches.delete(nome)),
      ),
    );
  }

  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      // Aplica a versão nova assim que ela chega, sem manter a antiga por baixo.
      registration?.addEventListener("updatefound", () => {
        const novo = registration.installing;
        novo?.addEventListener("statechange", () => {
          if (novo.state === "activated") window.location.reload();
        });
      });
    },
    onOfflineReady() {
      console.log("App pronto para uso offline");
    },
  });
}

