# Correção definitiva de legibilidade nos modais escuros

## Problema confirmado

- O tema escuro é aplicado apenas no `<body>`, não no elemento raiz `<html>`.
- `DialogContent`, `DialogTitle` e `Label` não declaram suas cores semânticas e dependem de herança.
- O overlay e o conteúdo do modal usam o mesmo `z-index` (`z-50`), deixando a ordem visual vulnerável em modais portados ou sobrepostos.
- Os campos digitados já usam `text-foreground`; nas capturas, o problema restante está principalmente nos títulos, rótulos e demais informações do modal.

## Alterações

1. **Tema na raiz**
   - Ajustar `src/lib/tema.ts` para aplicar/remover `dark` no `<html>` antes e depois da hidratação.
   - Manter compatibilidade removendo qualquer classe antiga do `<body>`.
   - Simplificar o `color-scheme` global para acompanhar diretamente a raiz escura.

2. **Contraste explícito nos componentes base**
   - `src/components/ui/dialog.tsx`: definir `bg-background text-foreground` no conteúdo e `text-foreground` no título.
   - `src/components/ui/label.tsx`: definir `text-foreground` globalmente nos rótulos.
   - Preservar `text-muted-foreground` para descrições e placeholders.

3. **Empilhamento correto do modal**
   - Manter o overlay em `z-50` e colocar o conteúdo acima dele, evitando que a camada escura cubra ou reduza o contraste do formulário.

## Validação

- Testar no celular e desktop os dois fluxos mostrados: novo cliente e novo veículo/item.
- Conferir título, descrição, rótulos, texto digitado, placeholder, textarea, selects e botões.
- Verificar também modal simples e modal aberto sobre outro fluxo, garantindo que o conteúdo fique acima do overlay.
- Confirmar as cores computadas e capturas no tema escuro, sem alterar lógica, dados ou layout dos formulários.
