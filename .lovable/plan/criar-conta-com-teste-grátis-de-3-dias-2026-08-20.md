# Criar conta com teste grátis de 3 dias

Hoje só existe a tela de login (`Acesso restrito à oficina`) e só você cria oficinas manualmente em `/assinantes`. A proposta é abrir o cadastro público, seguindo o layout enviado.

## 1. Tela de login

- Mantém logo, e-mail e senha.
- Ganha: mostrar/ocultar senha, "Lembrar de mim", link **Esqueceu sua senha?** e, abaixo do botão Entrar, "Ainda não tem uma conta?" com o botão contornado **Criar minha conta**.
- Botão de instalar o app continua onde está.

## 2. Criar conta (3 passos, mesmo visual do mockup)

1. **Criar conta**: nome completo, e-mail, senha, confirmar senha.
2. **Sobre sua empresa**: nome da empresa, CNPJ (opcional), telefone.
3. **Segmento da empresa**: seleção do segmento + "Outro segmento" (texto livre), com o aviso "O segmento não limita as funcionalidades".

Segmentos: Mecânica de carros, Autoelétrica, Oficina de motos, Bicicletaria, Caminhões / Diesel, Funilaria e pintura, Centro automotivo, Ar-condicionado automotivo, Outro.

Ao concluir, a conta entra **direto no sistema**, com uma oficina nova e vazia só dela.

## 3. Teste grátis de 3 dias

- A assinatura nasce com status **teste**, plano básico, terminando em 3 dias.
- Enquanto o teste está ativo, aparece uma faixa no topo: "Teste grátis — X dias restantes".
- Quando os 3 dias acabam sem ativação, o acesso ao sistema é bloqueado com a tela "Seu teste terminou — fale com o suporte", mantendo apenas o botão de sair. Os dados ficam guardados.
- Tudo aparece no seu painel `/assinantes`, onde você ativa, renova ou suspende como já faz hoje.

## 4. Esqueceu sua senha

- Tela "Recuperar senha" (envia link por e-mail), tela de confirmação "Verifique seu e-mail" e tela "Nova senha" (nova senha + confirmar) quando o cliente volta pelo link.

## 5. Isolamento e segurança

- Cada conta nova cria sua própria oficina e vira `owner` dela; nenhuma vê dados de outra.
- Ao criar a conta, nada é copiado da Kevin Car — a oficina começa vazia, com a opção de importar os serviços sugeridos do segmento escolhido (já existe em `/servicos`).
- Sua conta continua como administrador geral, enxergando todas.

---

## Detalhes técnicos

- **Auth**: habilitar cadastro por e-mail/senha (`configure_auth`), com confirmação de e-mail desligada para o acesso ser imediato; e-mail de recuperação de senha ligado.
- **Server function** `registrarOficina` (pública, `src/lib/onboarding.functions.ts`): valida com Zod, cria o usuário via Auth Admin (carregado dentro do handler), cria `organizations` (nome, responsável, telefone, `tipo_negocio`, `tipo_negocio_outro`), `organization_members` (role `owner`) e `subscriptions` (`status='teste'`, `plano='basico'`, `teste_fim = current_date + 3`) e registra em `subscription_history`. Rollback do usuário se qualquer passo falhar.
  - Campo CNPJ: adicionar coluna `cnpj text` em `public.organizations` (migração aditiva).
- **Bloqueio de teste vencido**: `getContextoAcesso` passa a retornar `teste_fim` e um booleano `bloqueado` (status `teste` com `teste_fim < hoje`, ou status `vencida`/`suspensa`/`cancelada`); `AuthGate` usa `useAcesso` para renderizar a tela de bloqueio no lugar do app (super admin nunca bloqueia).
- **Rotas novas** (públicas, fora do `AuthGate`, com `head()` próprio): `src/routes/criar-conta.tsx`, `src/routes/recuperar-senha.tsx`, `src/routes/nova-senha.tsx`. `__root.tsx` passa a liberar esses caminhos como já faz com `/emergencia*`.
- **`src/components/auth-gate.tsx`**: links para as novas rotas, toggle de senha, "lembrar de mim" (persistência de sessão) e faixa de teste no topo do app.
- Sem alteração em clientes, veículos, ordens, catálogo ou emergências.
