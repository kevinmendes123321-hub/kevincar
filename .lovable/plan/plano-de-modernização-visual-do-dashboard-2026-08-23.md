---
name: Modernização Visual do Dashboard
description: Implementação de uma identidade visual premium, profissional e predominantemente verde para o dashboard.
type: design
---

# Plano de Modernização Visual do Dashboard

Este plano detalha as alterações visuais para transformar o Dashboard do Gestor Pro em uma interface premium e sofisticada, focada em tons de verde, seguindo o guia visual fornecido.

## Alterações Globais de Estilo (CSS)

- Ajustar as variáveis do tema escuro no `src/styles.css` para tons de verde profundo:
  - `--background`: `#020B07`
  - `--card`: `#06130D`
- Definir tokens de verde esmeralda (#16A34A) como cores primárias.

## Modernização do Dashboard (src/routes/index.tsx)

### 1. Estrutura e Cabeçalho
- Refatorar a seção de título e filtros para usar controles com fundo verde escuro e bordas sutis.
- Ajustar o botão **+ Novo** para ser o destaque visual (preenchido em verde esmeralda).

### 2. Cards de KPIs
- Atualizar a estilização dos cards:
  - Fundo: Verde escuro premium.
  - Bordas: Verde esmeralda com opacidade muito baixa.
  - Efeito de iluminação: Adicionar um leve "glow" verde nos cards principais.
  - Ícones: Colocar dentro de blocos arredondados com fundo verde escuro.
  - Tipografia: Títulos menores e valores em branco puro com peso extra-bold.

### 3. Gráficos e Visualizações
- Atualizar o `AreaChart` de faturamento para usar exclusivamente tons de verde.
- Ajustar a `Sparkline` para o novo padrão verde.

### 4. Seção de Resumo e Listas
- Criar a seção "RESUMO DO PERÍODO" com mini-cards compactos.

## Detalhes Técnicos

- Utilizar `oklch` para garantir consistência cromática no modo escuro.
- Nenhuma alteração em lógica de banco de dados ou APIs.
