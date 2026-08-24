import { useEffect, useRef } from "react";

/**
 * Rola suavemente até o conteúdo recém-expandido, apenas o necessário
 * (block: "nearest"), respeitando cabeçalho/rodapé fixos e teclado do celular.
 * Não faz nada ao recolher.
 */
export function scrollBlocoAberto(el: HTMLElement | null) {
  if (!el || typeof window === "undefined") return;

  const executar = () => {
    if (!el.isConnected) return;
    const rect = el.getBoundingClientRect();
    // altura real da viewport (considera teclado aberto no iOS)
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const topo = 72; // cabeçalho do modal
    const base = vh - 96; // rodapé fixo + safe-area

    let delta = 0;
    if (rect.bottom > base) {
      // rola o mínimo necessário, sem passar do topo do bloco
      delta = Math.min(rect.bottom - base, Math.max(0, rect.top - topo));
    } else if (rect.top < topo) {
      delta = rect.top - topo;
    }
    if (Math.abs(delta) < 4) return;

    // encontra o container rolável mais próximo
    let no: HTMLElement | null = el.parentElement;
    while (no) {
      const st = getComputedStyle(no);
      const rolavel = /(auto|scroll|overlay)/.test(st.overflowY);
      if (rolavel && no.scrollHeight > no.clientHeight + 4) {
        no.scrollBy({ top: delta, behavior: "smooth" });
        return;
      }
      no = no.parentElement;
    }
    window.scrollBy({ top: delta, behavior: "smooth" });
  };

  // espera o conteúdo terminar de renderizar/animar
  requestAnimationFrame(() => window.setTimeout(executar, 220));
}

/**
 * Ref para o conteúdo expansível: rola quando `aberto` passa a ser
 * verdadeiro (ou muda de item aberto). Nada acontece ao fechar.
 */
export function useExpandScroll<T extends HTMLElement = HTMLDivElement>(
  aberto: boolean | string | null | undefined,
) {
  const ref = useRef<T | null>(null);
  const anterior = useRef(aberto);

  useEffect(() => {
    const antes = anterior.current;
    anterior.current = aberto;
    if (!aberto) return;
    if (antes === aberto) return;
    scrollBlocoAberto(ref.current);
  }, [aberto]);

  return ref;
}
