# Complemento da Etapa 1 — validação em tempo real no cadastro

Somente a tela de criar conta e o que ela precisa. Login, recuperação de senha, painel de assinantes, planos, permissões e RLS ficam como estão.

## 1. E-mail já cadastrado (sem endpoint de sondagem)

Nada de checagem livre enquanto digita: um endpoint chamado a cada tecla vira uma forma de descobrir quais e-mails existem. A verificação acontece ao clicar em **Continuar** na etapa 1 — ainda bem antes do fim do cadastro — e é protegida por limite de tentativas.

- Se o e-mail já tiver conta: campo em vermelho e mensagem abaixo dele — "Este e-mail já possui uma conta. Entre na sua conta ou use 'Esqueci minha senha'." Não avança para a etapa 2 enquanto o conflito existir.
- Se estiver livre: avança normalmente.
- Formato de e-mail inválido continua sinalizado na hora, no próprio campo (isso não consulta o servidor).
- A verificação definitiva continua no servidor, no momento de criar a conta.


## 2. Documento: CPF, CNPJ ou nenhum

Na etapa "Sobre sua empresa", entra um seletor **Tipo de documento** com três opções: CPF, CNPJ, Não informar agora. O documento continua opcional.

- CPF: mostra o campo CPF com máscara 000.000.000-00.
- CNPJ: mostra o campo CNPJ com máscara 00.000.000/0000-00 (comportamento atual).
- Não informar agora: nenhum campo, cadastro segue sem documento.

## 3. Validação imediata do documento

Quando o número fica completo (e no máximo uma consulta por documento digitado, com debounce):

- CNPJ já usado: "Este CNPJ já está cadastrado."
- CNPJ incompleto/inválido: mensagem atual de CNPJ inválido.
- CPF já usado: "Este CPF já está cadastrado."
- CPF inválido (dígitos verificadores): "CPF inválido."

A resposta do servidor é só "disponível: sim/não" — nunca nome, ID, oficina ou qualquer dado ligado ao documento. As consultas também têm limite de tentativas.

Mensagens sempre abaixo do campo, sem pop-up. Enquanto houver conflito, não avança de etapa. A unicidade definitiva continua garantida pelo banco.

## 3.1 Proteção contra automação

Toda verificação (e-mail, CPF e CNPJ) passa por um limite por IP e por sessão do navegador — algo como 10 tentativas por minuto e 60 por hora. Ao estourar, o servidor responde "tente novamente em instantes" sem revelar se o dado existe, e o formulário mostra esse aviso no campo. Nada disso impede o cadastro normal de uma pessoa real.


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
