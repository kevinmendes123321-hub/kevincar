# Complemento da Etapa 1 — validação em tempo real no cadastro

Somente a tela de criar conta e o que ela precisa. Login, recuperação de senha, painel de assinantes, planos, permissões e RLS ficam como estão.

## 1. E-mail já cadastrado

Ao sair do campo de e-mail (ou após ~600 ms parado digitando), o sistema pergunta ao servidor apenas "existe conta com este e-mail?" e recebe sim/não — nenhum dado da conta existente é devolvido.

- Se existir: campo em vermelho e mensagem abaixo dele — "Este e-mail já possui uma conta. Entre na sua conta ou use 'Esqueci minha senha'." O botão Continuar da etapa 1 fica bloqueado enquanto o conflito existir.
- Se estiver livre: segue normalmente.
- A verificação final continua no servidor, no momento do cadastro.

## 2. Documento: CPF, CNPJ ou nenhum

Na etapa "Sobre sua empresa", entra um seletor **Tipo de documento** com três opções: CPF, CNPJ, Não informar agora. O documento continua opcional.

- CPF: mostra o campo CPF com máscara 000.000.000-00.
- CNPJ: mostra o campo CNPJ com máscara 00.000.000/0000-00 (comportamento atual).
- Não informar agora: nenhum campo, cadastro segue sem documento.

## 3. Validação imediata do documento

Assim que o número fica completo:

- CNPJ já usado: "Este CNPJ já está cadastrado."
- CNPJ incompleto/inválido: mensagem atual de CNPJ inválido.
- CPF já usado: "Este CPF já está cadastrado."
- CPF inválido (dígitos verificadores): "CPF inválido."

Mensagens sempre abaixo do campo, sem pop-up. Enquanto houver conflito, não avança de etapa. A unicidade definitiva continua garantida pelo banco.

## 4. Testes ao final

E-mail existente, e-mail livre, CNPJ existente, CNPJ livre, CPF existente, CPF livre, cadastro sem documento, cadastro completo.

---

## Detalhes técnicos

**Banco (migração aditiva)**
- `public.organizations`: nova coluna `cpf text`, coluna gerada `cpf_digitos` (somente números) e índice único parcial em `cpf_digitos` quando não nulo. Nova coluna `documento_tipo text` (`cpf` | `cnpj` | null).
- Nova função `public.email_ja_cadastrado(_email text) returns boolean`, `security definer`, lendo `auth.users` por e-mail normalizado; `revoke execute` de `anon`/`authenticated` — só o service role a chama.

**Backend**
- `src/lib/cpf.ts`: `normalizarCpf`, validação dos dígitos verificadores, constantes `CPF_INVALIDO` / `CPF_DUPLICADO` (espelha `src/lib/cnpj.ts`).
- `src/lib/onboarding.functions.ts`: nova server function pública `verificarDisponibilidade` recebendo `{ campo: 'email' | 'cnpj' | 'cpf', valor: string }` e retornando apenas `{ disponivel: boolean }`. Valida com Zod, normaliza, usa `supabaseAdmin` carregado dentro do handler (RPC para e-mail; `select id` em `organizations` por `cnpj_digitos`/`cpf_digitos` para documentos). Nada além do booleano é retornado.
- `registrarOficina`: passa a aceitar `documento_tipo` e `cpf`; repete no servidor a checagem de e-mail, CNPJ e CPF e trata o erro `23505` do índice único do CPF como "Este CPF já está cadastrado".
- `src/lib/onboarding.server.ts`: schema Zod ganha `documento_tipo` e `cpf` (opcional, 11 dígitos válidos).

**Frontend**
- `src/routes/criar-conta.tsx`: estado de verificação por campo (`idle | checando | livre | ocupado`), debounce de 600 ms + verificação no blur, mensagens sob os campos, `aria-invalid` no input em conflito, botão Continuar desabilitado enquanto houver conflito ou verificação em andamento. Seletor de tipo de documento e máscaras de CPF/CNPJ enquanto digita.
- Painel de assinantes: sem mudança de layout; apenas o CPF passa a ser exibido quando existir, se já houver coluna de documento.
