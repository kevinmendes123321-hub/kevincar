import { createFileRoute } from "@tanstack/react-router";

/**
 * Webhook do Asaas (Sandbox).
 *
 * Pública apenas porque o Asaas precisa alcançá-la: nada é processado antes
 * da validação do cabeçalho asaas-access-token. O token nunca é registrado.
 */
export const Route = createFileRoute("/api/public/asaas-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const esperado = process.env["ASAAS_WEBHOOK_TOKEN"] ?? "";
        const recebido = request.headers.get("asaas-access-token") ?? "";

        if (!esperado) return new Response("indisponivel", { status: 503 });

        // Comparação de tempo constante.
        let diferenca = esperado.length === recebido.length ? 0 : 1;
        for (let i = 0; i < Math.max(esperado.length, recebido.length); i++) {
          diferenca |= esperado.charCodeAt(i % (esperado.length || 1))
            ^ recebido.charCodeAt(i % (recebido.length || 1));
        }
        if (diferenca !== 0) return new Response("nao autorizado", { status: 401 });

        let corpo: unknown;
        try {
          corpo = await request.json();
        } catch {
          return new Response("corpo invalido", { status: 400 });
        }

        const { processarWebhookAsaas } = await import("@/lib/asaas-webhook.server");
        const resultado = await processarWebhookAsaas(corpo);
        return new Response(resultado.corpo, { status: resultado.status });
      },
    },
  },
});
