# Novos ícones do Gestor Pro (app, PWA e favicon)

Troca apenas visual: a nova logo (engrenagem verde com "G" e o texto GESTOR PRO sobre fundo preto) passa a ser o ícone do app instalado e o favicon do site. Nenhuma funcionalidade, texto, layout, banco, Supabase, Asaas ou domínio é tocado.

## Situação atual

Já existe a estrutura correta, sem duplicidade — os arquivos só serão substituídos, nada novo será criado:

- `public/favicon.png`, `public/icon-192.png`, `public/icon-512.png`
- `public/manifest.webmanifest` já aponta 192, 512 e 512 `maskable`
- `src/routes/__root.tsx` já referencia `favicon.png`, `apple-touch-icon` e o manifest
- `src/routes/emergencias.tsx` usa `/icon-192.png` na notificação (continua válido)

## O que muda

1. Substituir `public/icon-512.png` e `public/icon-192.png` pela nova logo (quadrada, fundo preto original preservado).
2. Gerar uma versão `maskable` com margem de segurança interna (~10% de respiro), para o Android não cortar a engrenagem ao aplicar máscara circular/squircle — entra como `icon-512-maskable.png` no manifest, substituindo a entrada `maskable` que hoje reaproveita o ícone comum.
3. Substituir `public/favicon.png` por uma versão reduzida (64x64) usando só o símbolo (engrenagem + G), já que o texto "GESTOR PRO" fica ilegível em 16px.
4. Ajustar `theme_color` do manifest para o preto do novo ícone, mantendo todo o resto do manifest (nome, descrição, start_url, scope, display) igual.
5. Atualizar os pointers de asset da logo (`gestorpro-logo`, `gestorpro-logo-dark`, `gestorpro-symbol`) para a nova arte, de modo que o cabeçalho e a sidebar mostrem a mesma identidade — sem mudar o componente `Logo`.

## Não muda

Cores do tema da interface, tokens do design system, rotas, componentes, dados, permissões e integrações.

## Verificação

Conferir no preview: aba do navegador com o novo favicon, `/manifest.webmanifest` servindo os três ícones sem 404, e o cabeçalho com a logo nova em tema claro e escuro.
