# Corrigir a logo quebrada na página Criar conta

Na página `/criar-conta` o ícone da marca é renderizado pelo componente `Logo` com `variante="simbolo"`, que aponta para um arquivo hospedado no CDN de assets. Esse endereço responde normalmente no preview local, mas na versão publicada ele não é entregue igual (retorna redirecionamento em vez da imagem) — por isso a imagem aparece quebrada dependendo do ambiente.

## O que muda

Trocar a origem do símbolo por um arquivo servido pelo próprio site (a mesma arte já publicada em `public/`, usada no favicon e no ícone do app). Assim a logo carrega igual em Preview, na branch de teste e em Produção, sem depender do CDN.

- Ajustar apenas a referência do símbolo usada pelo componente `Logo`.
- Nenhuma arte nova é criada; o arquivo é o que já existe e já funciona.

## Não muda

Layout, tamanho do cabeçalho, textos, cores, tipografia, rotas, autenticação, Asaas, banco de dados e qualquer outra funcionalidade.

## Verificação

Abrir `/criar-conta` no preview e conferir o símbolo carregado no topo do card, e repetir a conferência no cabeçalho e na sidebar do app.
