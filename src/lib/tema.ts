import { useCallback, useEffect, useState } from "react";

import { chaveStorage, gravarPreferencia, lerPreferencia } from "@/lib/marca";

export type Tema = "claro" | "escuro" | "sistema";

export const TEMA_STORAGE_KEY = chaveStorage("tema");

const TEMAS: Tema[] = ["claro", "escuro", "sistema"];

/** Escuro é o tema principal do Gestor Pro. */
export const TEMA_PADRAO: Tema = "escuro";

export function lerTema(): Tema {
  const valor = lerPreferencia("tema");
  return TEMAS.includes(valor as Tema) ? (valor as Tema) : TEMA_PADRAO;
}

export function gravarTema(tema: Tema) {
  gravarPreferencia("tema", tema);
}

export function sistemaPrefereEscuro(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Aplica (ou remove) a classe `dark` no elemento raiz. */
export function aplicarTema(tema: Tema) {
  if (typeof document === "undefined") return;
  const escuro = tema === "escuro" || (tema === "sistema" && sistemaPrefereEscuro());
  document.documentElement.classList.toggle("dark", escuro);
  document.body?.classList.remove("dark");
}

/** Script inline aplicado antes da hidratação para evitar piscar. */
export const TEMA_INLINE_SCRIPT = `(function(){try{var k=${JSON.stringify(TEMA_STORAGE_KEY)};var v=localStorage.getItem(k)||localStorage.getItem("kevincar:tema")||${JSON.stringify(TEMA_PADRAO)};var d=v==="escuro"||(v==="sistema"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.body.classList.remove("dark");}catch(e){document.documentElement.classList.add("dark");document.body.classList.remove("dark");}})();`;

export function useTema() {
  const [tema, setTemaState] = useState<Tema>(TEMA_PADRAO);
  const [escuro, setEscuro] = useState(TEMA_PADRAO === "escuro");

  const sincronizar = useCallback((t: Tema) => {
    aplicarTema(t);
    setEscuro(t === "escuro" || (t === "sistema" && sistemaPrefereEscuro()));
  }, []);

  useEffect(() => {
    const inicial = lerTema();
    setTemaState(inicial);
    sincronizar(inicial);
  }, [sincronizar]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (lerTema() === "sistema") sincronizar("sistema");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [sincronizar]);

  const setTema = useCallback(
    (t: Tema) => {
      setTemaState(t);
      gravarTema(t);
      sincronizar(t);
    },
    [sincronizar],
  );

  const alternar = useCallback(() => {
    setTema(escuro ? "claro" : "escuro");
  }, [escuro, setTema]);

  return { tema, escuro, setTema, alternar };
}
