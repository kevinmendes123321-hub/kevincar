# Atendimento Emergencial Kevin Car

Área pública de chamados de emergência, separada por completo da área administrativa, sem alterar nada do que já existe (Dashboard, Clientes, Veículos, Ordens).

## 1. Separação pública x administrativa

- Hoje **todas** as páginas ficam atrás do login (o `AuthGate` envolve o app inteiro). Isso continua igual.
- A rota `/emergencia` passa a ser a única exceção: renderizada fora do login, com layout próprio (sem menu lateral, sem cabeçalho administrativo).
- Proteção real no banco: o cliente público só consegue **inserir** um chamado e **ver o próprio chamado** por um código secreto gerado no envio. Ele não lista chamados de terceiros e não enxerga clientes, veículos, lançamentos nem configurações.

## 2. Página `/emergencia` (foco no celular)

- Cabeçalho de destaque: “🚨 Atendimento Emergencial Kevin Car — Autoelétrica e Injeção Eletrônica, atendimento emergencial até 03:00.”
- Formulário: nome completo, WhatsApp, veículo, modelo, ano, placa (opcional), endereço/localização, botão “Usar minha localização (GPS)”, descrição do defeito, foto opcional.
- Perguntas rápidas (Sim/Não/Não sei): painel acende, motor gira, pegou e morreu, luz da injeção acesa, suspeita de bateria descarregada.
- Aviso destacado com o texto exato sobre a taxa de deslocamento e defeito mecânico, com caixa obrigatória “Li e concordo com as condições do atendimento.”
- Antes de enviar, mostra: **Taxa de atendimento: R$ XX,XX** e a frase de que o valor do reparo não está incluído.

## 3. Taxa configurável (sem mexer em código)

Nova página administrativa `/configuracoes` com:

- Valor por faixa de horário: até 18:00 / 18:00–22:00 / 22:00–00:00 / 00:00–03:00.
- Distância incluída (padrão 10 km) e valor adicional por km.
- Coordenada da oficina e chave Pix / nome do recebedor.

Cálculo da distância: linha reta entre o GPS do cliente e a coordenada da oficina (sem chave de API). A taxa é sempre recalculada no servidor no momento do envio — o valor mostrado na tela nunca é aceito como verdade.

## 4. Pagamento por Pix com comprovante

- Ao enviar, o chamado nasce como **Aguardando pagamento** e o cliente vê a chave Pix, o valor e um campo para anexar o comprovante.
- O cliente acompanha o próprio chamado por um link com código secreto (status em tempo real).
- Você marca **Pago** no painel; nada no site do cliente pode alterar o status de pagamento.

Status do chamado: Aguardando pagamento, Pago, Novo chamado, Aceito, A caminho, Cheguei, Finalizado, Recusado, Cancelado.

## 5. Painel `/emergencias`

- Botão “🚨 Emergências” no topo do Dashboard com bolinha vermelha contando os chamados pendentes.
- Cada chamado mostra: horário, nome, WhatsApp, veículo/modelo/ano/placa, respostas do diagnóstico rápido, problema relatado, foto, endereço, distância estimada, taxa cobrada, status de pagamento e comprovante.
- Ações: Ligar, Abrir WhatsApp, Abrir rota no Google Maps, e os botões ACEITAR / RECUSAR; depois de aceitar aparecem A CAMINHO, CHEGUEI, FINALIZAR.

## 6. Alerta de novo chamado

- Push do navegador/PWA para o aparelho da oficina, alta prioridade quando o Android permitir.
- Enquanto o chamado estiver em “Novo chamado”, o alerta se repete automaticamente (nova notificação a cada poucos minutos) e, com o painel aberto, toca um alarme sonoro com vibração em loop.
- Abrir a notificação leva direto ao chamado, mas **não** para o alarme: ele só cessa ao clicar em ACEITAR ou RECUSAR.
- O envio do push fica no backend, então um app Android nativo futuro pluga no mesmo mecanismo sem refazer nada.

## 7. Segurança

- Público: apenas criar chamado, enviar comprovante e consultar o próprio chamado pelo código.
- Público bloqueado no banco para: listar chamados, clientes, veículos, ordens, faturamento, configurações e qualquer alteração de preço ou de status.
- Somente o administrador logado lê e gerencia chamados e edita a tabela de preços.

---

## Detalhes técnicos

**Banco (novas tabelas, nada existente é alterado)**

- `emergencia_config`: linha única com faixas de horário, km incluído, valor por km, coordenadas da oficina, chave Pix. `SELECT` para `anon` apenas via função (valores de taxa), `ALL` para `authenticated`.
- `chamados_emergencia`: dados do cliente/veículo, respostas do diagnóstico, `lat`/`lng`, `endereco`, `distancia_km`, `taxa`, `status`, `status_pagamento`, `comprovante_url`, `foto_url`, `token_publico` (uuid), timestamps + trigger `set_updated_at`.
  - RLS: `INSERT` bloqueado para `anon` na tabela (entrada só por server function); `SELECT/UPDATE` completos apenas para `authenticated`.
- `push_subscriptions`: assinaturas Web Push do administrador (`authenticated` only).
- Storage bucket público-restrito `emergencia` para foto e comprovante, upload via server function com URL assinada.
- GRANTs explícitos em todas as tabelas novas.

**Server functions (`createServerFn`, TanStack Start)**

- `criarChamado` (pública): valida com Zod, recalcula taxa e distância (haversine) no servidor, grava o chamado e devolve `token_publico` + dados do Pix.
- `consultarChamado` (pública): retorna somente o chamado do token, com colunas seguras.
- `enviarComprovante` (pública, por token).
- `listarChamados`, `atualizarStatus`, `confirmarPagamento`, `salvarConfig`: `.middleware([requireSupabaseAuth])`.
- `registrarPush` + envio Web Push via VAPID (chaves geradas e guardadas como segredos do backend).

**Frontend**

- `src/routes/emergencia.tsx` e `src/routes/emergencia.$token.tsx` (acompanhamento) — públicas, com `head()` próprio.
- `src/routes/emergencias.tsx` e `src/routes/configuracoes.tsx` — administrativas.
- `__root.tsx`: renderiza as rotas `/emergencia*` fora do `AuthGate` e sem sidebar; o resto do app permanece exatamente como está.
- `public/sw.js`: handlers `push` e `notificationclick` adicionados ao service worker atual (cache existente preservado).
- Realtime do Supabase no painel para acender o alarme assim que um chamado pago entra.

**Fora do escopo por limitação de plataforma**

Um alarme que toca continuamente com o app fechado não é possível em PWA; a solução entregue é push repetido de alta prioridade + som e vibração em loop enquanto o painel estiver aberto.
