# Modo escuro (tema claro/escuro)

Corrigindo o que eu disse antes: hoje **não existe** nenhum botão de modo escuro no app. Os tokens de cor escura já estão prontos no CSS, mas nada aplica a classe `dark`, então a opção não aparece em lugar nenhum.

## O que fazer

1. **Controle de tema global**
   - Novo módulo de tema que lê/grava a preferência via `lerPreferencia`/`gravarPreferencia` (chave `tema`), com três opções: Claro, Escuro, Sistema (padrão: Sistema).
   - Aplica/remove a classe `dark` no `<html>` e acompanha a mudança do sistema quando estiver em "Sistema".
   - Aplicação antes da hidratação (script inline no `__root.tsx`) para evitar piscar branco ao carregar.

2. **Onde o usuário acessa**
   - Novo card "Aparência" no topo de **Configurações**, com os três botões (Claro / Escuro / Sistema).
   - Atalho rápido: botão de sol/lua no cabeçalho, ao lado do "Sair", com `aria-label` e alternância clara/escura em um clique.

3. **Acabamento**
   - Logo já tem variante escura: usar a versão correta conforme o tema.
   - Revisar sidebar, cabeçalho e cards no modo escuro para garantir contraste, sem cores hardcoded (somente tokens).

## Detalhes técnicos

- `src/lib/tema.ts`: tipo `Tema = "claro" | "escuro" | "sistema"`, `aplicarTema()`, `lerTema()`, `gravarTema()`; hook `useTema()`.
- `src/routes/__root.tsx`: script inline de pré-aplicação + botão de alternância no header.
- `src/routes/configuracoes.tsx`: card "Aparência" acima de "Taxa por faixa de horário".
- `src/components/logo.tsx`: escolher variante conforme classe `dark`.
- Sem mudanças de backend, dados ou regras de negócio.
