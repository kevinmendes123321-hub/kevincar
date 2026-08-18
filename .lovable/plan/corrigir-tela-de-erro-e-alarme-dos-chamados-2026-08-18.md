# Corrigir tela de erro e alarme dos chamados

## 1. Tela "This page didn't load" que não sai

O link público responde normalmente no servidor (testei agora: `/emergencia` carrega). O problema está no celular: o app instalado/navegador guardou uma versão antiga em cache (service worker) e tenta carregar arquivos que não existem mais na versão nova — por isso a tela de erro fica presa mesmo apertando "Try again".

Correções:

- Trocar a versão do cache do app e apagar o cache antigo quando uma versão nova entrar no ar.
- Nunca servir páginas HTML pelo cache quando houver internet (rede primeiro), evitando misturar versão velha com arquivos novos.
- Não cachear as rotas públicas de emergência.
- Recarregar a página automaticamente uma única vez quando o navegador falhar ao buscar um arquivo do app (caso clássico dessa tela).
- Adicionar `?sw=off` como saída de emergência: abrir o link com isso limpa o cache e desregistra o service worker.

## 2. Alarme só apitou depois de aceitar

Hoje o chamado só vira "Novo chamado" (e só então dispara alarme/notificação/bolinha) **depois** que você confirma o pagamento. Por isso não apitou na chegada.

Mudança: o alarme, a vibração, a notificação e o contador vermelho passam a disparar assim que o chamado entra, independente do pagamento — ou seja, em qualquer chamado ainda sem resposta (aguardando pagamento ou pago). O alarme só para ao ACEITAR, RECUSAR ou desligar o alarme.

Além disso:

- Reduzir o intervalo de atualização do painel de 15s para 5s, para o apito sair quase instantâneo.
- Manter o reforço da notificação a cada 2 minutos enquanto ninguém responder.
- O botão 🚨 Emergências no topo passa a contar também os chamados aguardando pagamento.

## Detalhes técnicos

- `public/sw.js`: `CACHE = "kevincar-v2"`, `NetworkFirst` para navegações com fallback só quando offline, `skipWaiting` + `clients.claim` já presentes, exclusão de `/emergencia*` do cache, e handler `?sw=off` (unregister + limpar caches).
- `src/routes/__root.tsx` (ou o wrapper de registro em `src/components/pwa-install.tsx`): listener global de `vite:preloadError`/`unhandledrejection` com mensagem "Failed to fetch dynamically imported module" → `location.reload()` guardado por flag em `sessionStorage` para não entrar em laço.
- `src/routes/emergencias.tsx`: `pendentes` passa a ser `["aguardando_pagamento","novo"].includes(c.status)`; `refetchInterval: 5000`; destaque visual do card mantido para os pendentes.
- `src/components/emergencias-button.tsx`: mesma regra de contagem, `refetchInterval` 15s.
- Nada muda no banco, nas taxas ou no fluxo de pagamento.
