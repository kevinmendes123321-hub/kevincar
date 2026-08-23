# Auditoria completa do Gestor Pro — plano de execução

Nenhuma correção será feita. Nada de migration, código, RLS, Asaas ou Vercel. A saída é um único relatório de diagnóstico no formato que você pediu (A a G).

Preciso da sua aprovação porque a auditoria roda consultas de leitura no banco e navegação automatizada no app (login em sessão de teste, abertura de telas), além de leitura completa do código.

## O que será verificado e como

| Bloco | Método de verificação |
|---|---|
| 1. Backend correto | Leitura de `.env`, `vite.config.ts`, clients gerados, todas as server functions e busca global por URLs/refs/keys de projetos antigos |
| 2. Banco | Consultas ao catálogo (`information_schema`, `pg_constraint`, `pg_indexes`, triggers) + consultas de dados órfãos, duplicidades e nulos em cada tabela operacional |
| 3. Isolamento entre empresas | Sessão real de uma organização tentando ler/escrever dados de outra (clientes, OS, financeiro, agenda, estoque, Storage) via API, e revisão de `can_access_org`, `org_ativa`, `current_org_id` e funções security definer |
| 4. RLS | Dump de todas as policies por tabela e comando, marcando `true`, ausência de `org_id`, acesso `anon` indevido e tabelas sem RLS. Cada achado classificado CRÍTICO/ALTO/MÉDIO/BAIXO |
| 5. Autenticação | Fluxos de criar conta, login, logout, recuperar senha, sessão/refresh; consulta de usuários sem `organization_members`, membros inativos e vínculos quebrados |
| 6. Super Admin | Rota `/assinantes` e cada server function de assinatura chamadas com sessão de usuário comum, para provar que a proteção está no servidor e não só no menu |
| 7. Storage | Policies do bucket, formato dos paths, uso de signed URLs e tentativa de acessar arquivo de outra empresa trocando o caminho |
| 8. Checkout Asaas | Leitura do fluxo cartão e Pix ponta a ponta, validações, tratamento de erro/recusa, idempotência e confirmação de que nenhuma chave secreta chega ao bundle do navegador |
| 9. Webhook | Análise do endpoint público: validação de token, idempotência por evento, eventos de pagamento/atraso/estorno/cancelamento e teste conceitual de chamada falsa tentando ativar assinatura |
| 10. Variáveis de ambiente | Separação público/privado, verificação de que nenhum segredo aparece no bundle gerado |
| 11. Rotas públicas | Cada rota sem login: tokens, expiração, IDOR, enumeração, rate limit, dados expostos na resposta |
| 12. Server functions | Varredura de todos os `.functions.ts`: middleware de auth, checagem de permissão, validação de input, uso de service role e possibilidade de chamada direta |
| 13. Frontend | Navegação automatizada em desktop (1280px) e mobile (392px), claro e escuro, coletando erros de console, overflow, modais, estados vazios e de erro |
| 14. Funcionalidades | Percorrer os fluxos principais e classificar cada um: funciona / parcial / quebrado / risco |
| 15. Migração | Conferência de UUIDs, membros, papéis, assinaturas, histórico, referências e tabelas inesperadamente vazias |
| 16. Vercel/produção | Build de produção, env vars, SSR, rotas de API, e erros que só aparecem fora do preview |
| 17. Segurança geral | IDOR, escalonamento de privilégio, controle de acesso, segredos, XSS, injeção, CSRF, upload, mass assignment, rate limit, logs com dado sensível |

## Entrega

Relatório único com:

- A. Resumo geral (respostas SIM/NÃO/COM RESSALVAS)
- B. Críticos / C. Altos / D. Médios / E. Baixos e visuais
- F. O que foi revisado e está correto
- G. Plano de correção em 6 etapas, com risco, arquivos/tabelas, se exige migration e se afeta dados atuais

## Pontos que dependem de você

- Para os testes de isolamento eu preciso de duas organizações. Uso as que já existem em modo somente-leitura sempre que possível; onde o teste exigir escrita, ela é feita apenas em uma organização de teste e revertida.
- Testes de cartão/Pix não geram cobrança real: valido o fluxo até a resposta do provedor e a chamada de webhook simulada em ambiente de teste.
