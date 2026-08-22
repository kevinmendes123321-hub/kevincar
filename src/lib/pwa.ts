import { registerSW } from "virtual:pwa-register";

// Somente registra o service worker em produção e fora do Lovable Preview
const isProduction = import.meta.env.PROD;
const isSandbox = typeof window !== "undefined" && window.location.hostname.includes("lovable.app");

if (isProduction && !isSandbox) {
  registerSW({
    onNeedRefresh() {
      // Opcional: mostrar um aviso de que há uma nova versão
      console.log("Nova versão disponível");
      if (confirm("Nova versão disponível. Recarregar agora?")) {
        window.location.reload();
      }
    },
    onOfflineReady() {
      console.log("App pronto para uso offline");
    },
  });
}
