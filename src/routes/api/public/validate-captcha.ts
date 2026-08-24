import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

const schema = z.object({
  token: z.string().min(1, "Token do captcha é obrigatório"),
});

export const Route = createFileRoute('/api/public/validate-captcha')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { token } = schema.parse(body);

          const secretKey = process.env['TURNSTILE_SECRET_KEY'];
          if (!secretKey) {
            console.error("TURNSTILE_SECRET_KEY não configurada no servidor");
            return new Response(JSON.stringify({ ok: false, message: "Erro de configuração no servidor" }), { 
              status: 500,
              headers: { 'Content-Type': 'application/json' }
            });
          }

          const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `secret=${encodeURIComponent(secretKey)}&response=${encodeURIComponent(token)}`,
          });

          const outcome = await response.json();

          if (outcome.success) {
            return new Response(JSON.stringify({ ok: true }), {
              headers: { 'Content-Type': 'application/json' }
            });
          } else {
            console.warn("Falha na validação do Turnstile:", outcome['error-codes']);
            return new Response(JSON.stringify({ ok: false, message: "Verificação de segurança falhou. Tente novamente." }), {
              status: 400,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        } catch (error) {
          console.error("Erro ao validar captcha:", error);
          return new Response(JSON.stringify({ ok: false, message: "Erro interno ao validar verificação" }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
    }
  }
});
