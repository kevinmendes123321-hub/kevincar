import { createFileRoute } from "@tanstack/react-router";

import { FooterPublico } from "@/components/marketing/pagina-vendas";
import { Logo } from "@/components/logo";
import { MARCA, linkSuporte } from "@/lib/marca";
import { linkCanonico, metaPagina } from "@/lib/seo";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: metaPagina(
      "Política de Privacidade",
      `Como o ${MARCA.nome} coleta, usa, armazena e protege os dados da sua empresa e dos seus clientes.`,
      "/privacidade",
    ),
    links: linkCanonico("/privacidade"),
  }),
  component: Privacidade,
});

function Privacidade() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4">
          <a href="/inicio" className="flex items-center" aria-label={`${MARCA.nome} — início`}>
            <Logo variante="completa" className="h-7 w-auto" />
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-bold tracking-tight">Política de Privacidade</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Como tratamos os dados no {MARCA.nome}.
        </p>

        <div className="mt-8 space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="text-lg font-semibold text-foreground">1. Dados que coletamos</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Dados de conta: nome, e-mail e senha (armazenada de forma criptografada).</li>
              <li>Dados da empresa: nome, segmento e configurações do sistema.</li>
              <li>
                Dados operacionais que você cadastra: clientes, itens atendidos, ordens de serviço,
                produtos, despesas, equipe e anexos.
              </li>
              <li>Dados técnicos mínimos de acesso, necessários para segurança e funcionamento.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">2. Como usamos</h2>
            <p className="mt-2">
              Os dados são usados exclusivamente para operar o sistema para a sua empresa: autenticar
              o acesso, exibir suas informações, gerar relatórios, emitir documentos e prestar
              suporte quando solicitado. Não vendemos dados e não usamos as informações dos seus
              clientes para publicidade.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">3. Separação por empresa</h2>
            <p className="mt-2">
              Cada empresa acessa apenas os próprios dados. A separação é aplicada no banco de dados
              por regras de acesso por linha, além das verificações feitas no servidor.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">4. Links públicos</h2>
            <p className="mt-2">
              Alguns recursos geram links de acompanhamento para o cliente final. Esses links exibem
              apenas as informações da ordem de serviço marcadas como visíveis, podem ser revogados
              a qualquer momento e os arquivos são servidos por endereços temporários.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">5. Armazenamento e segurança</h2>
            <p className="mt-2">
              Os dados ficam em servidores de infraestrutura em nuvem, com tráfego criptografado,
              senhas protegidas e arquivos em armazenamento privado. Nenhum sistema é totalmente
              imune a incidentes, mas adotamos medidas técnicas para reduzir riscos.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">6. Seus direitos</h2>
            <p className="mt-2">
              Você pode acessar, corrigir, exportar ou solicitar a exclusão dos dados da sua empresa
              a qualquer momento. Como controlador das informações dos seus clientes, cabe a você
              atender às solicitações que eles fizerem; podemos apoiar tecnicamente nesse processo.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">7. Retenção</h2>
            <p className="mt-2">
              Mantemos os dados enquanto a conta existir. Após o cancelamento, as informações podem
              ser guardadas por um período curto para permitir a reativação e, em seguida, removidas
              mediante solicitação.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">8. Contato</h2>
            <p className="mt-2">
              Pedidos relacionados a privacidade podem ser enviados pelo{" "}
              <a
                href={linkSuporte("Olá! Tenho uma solicitação sobre privacidade de dados.")}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-primary hover:underline"
              >
                suporte no WhatsApp
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <FooterPublico />
    </div>
  );
}
