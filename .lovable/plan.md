# Corrigir o ícone pequeno da marca no cabeçalho e sidebar

O componente `Logo` com `variante="simbolo"` usa o asset `gestorpro-symbol`. Esse arquivo hoje é um quadrado 740x740 com fundo preto sólido e a engrenagem colada nas bordas — por isso, dentro do quadradinho arredondado do cabeçalho/sidebar, a arte parece comprimida e com um bloco preto em volta.

## O que muda

1. Recortar o símbolo (engrenagem verde + "G") da arte original, removendo o fundo preto e deixando **fundo transparente**.
2. Reenquadrar em tela quadrada, centralizado, com margem interna de ~6-8% de respiro; sem esticar (proporção preservada).
3. Publicar como novo asset e apontar `src/assets/gestorpro-symbol.png.asset.json` para ele. O componente `Logo` e o cabeçalho não são tocados.
4. Regerar `public/favicon.png` (64x64) a partir desse mesmo símbolo transparente.
5. Manter `icon-192.png`, `icon-512.png` e `icon-512-maskable.png` como estão (versões de app, com fundo).

## Não muda

Tamanho e estrutura do cabeçalho, logo completa com texto (usada em telas maiores), cores do tema, rotas, componentes, dados, permissões e integrações (banco, Asaas, domínio).

## Verificação

Conferir no preview: símbolo nítido e centralizado no cabeçalho e na sidebar, sem faixa preta nem distorção, em tema claro e escuro; favicon da aba mostrando só a engrenagem.
