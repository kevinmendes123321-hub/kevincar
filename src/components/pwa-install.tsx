import { useEffect, useState } from "react";
import { Download, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function PwaInstallButton() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);

    if ("serviceWorker" in navigator) {
      const desligar = new URLSearchParams(window.location.search).get("sw") === "off";
      if (desligar) {
        void (async () => {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.unregister()));
          if ("caches" in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
          window.location.replace(window.location.pathname);
        })();
      } else {
        navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      }
    }

    // Recarrega uma única vez quando o navegador não consegue baixar um arquivo do app
    // (versão antiga em cache tentando carregar arquivos que não existem mais).
    const recarregar = () => {
      if (sessionStorage.getItem("recarga-chunk")) return;
      sessionStorage.setItem("recarga-chunk", "1");
      window.location.reload();
    };
    const onPreloadError = () => recarregar();
    const onRejection = (e: PromiseRejectionEvent) => {
      const msg = String((e.reason as Error | undefined)?.message ?? e.reason ?? "");
      if (msg.includes("dynamically imported module") || msg.includes("Importing a module script failed")) {
        recarregar();
      }
    };
    window.addEventListener("vite:preloadError", onPreloadError);
    window.addEventListener("unhandledrejection", onRejection);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("vite:preloadError", onPreloadError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);


  if (!prompt) return null;

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={async () => {
        await prompt.prompt();
        await prompt.userChoice;
        setPrompt(null);
      }}
    >
      <Download className="h-4 w-4" /> Instalar app
    </Button>
  );
}

export function SairButton() {
  return (
    <Button variant="ghost" size="sm" onClick={() => supabase.auth.signOut()}>
      <LogOut className="h-4 w-4" /> Sair
    </Button>
  );
}
