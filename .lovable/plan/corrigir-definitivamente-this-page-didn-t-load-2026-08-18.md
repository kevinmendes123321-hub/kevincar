# Corrigir definitivamente “This page didn’t load”

## Diagnóstico confirmado

- A versão publicada responde normalmente e abre sem erros em um navegador limpo, tanto em `/` quanto em `/emergencia`.
- O aparelho afetado ainda pode ficar preso porque o service worker atual guarda `/` e arquivos JavaScript/CSS em `kevincar-v2`.
- A recuperação atual está dentro de `PwaInstallButton`, que só monta depois que a aplicação carrega. Quando o error boundary “This page didn’t load” aparece, esse componente não monta; portanto a limpeza por `?sw=off` e os listeners de recarga não conseguem agir.
- Há também um segundo risco na área de Emergências: `emergencia.functions.ts` mistura funções de servidor com helpers e constantes em tempo de execução. Esse formato pode quebrar somente ao carregar uma rota/função dividida, mesmo com a página pública funcionando.

## Correção

1. **Parar de armazenar a aplicação no service worker**
   - Transformar `public/sw.js` em um worker sem cache de páginas, JavaScript ou CSS.
   - Na ativação, apagar os caches antigos `kevincar-*` e assumir o controle imediatamente.
   - Manter apenas os eventos necessários para notificações de emergência e cliques nelas.
   - Não interceptar navegações nem requisições normais; com internet, tudo sempre virá da versão publicada atual.

2. **Registrar o worker somente onde deve funcionar**
   - Extrair o registro para um módulo global, montado independentemente do botão “Instalar app”.
   - Não registrar em desenvolvimento, preview ou iframe do editor.
   - Manter `?sw=off` como saída de emergência, mas fazê-lo funcionar antes da interface principal.
   - O app continua instalável pelo manifesto; apenas o modo offline antigo será removido, pois ele não foi solicitado e é o responsável por misturar versões.

3. **Fazer a própria tela de erro se recuperar**
   - No botão “Try again”, limpar os caches `kevincar-*`, desregistrar o worker antigo e recarregar uma única vez buscando a versão atual.
   - Aplicar a mesma recuperação à página HTML de erro do servidor, para funcionar mesmo quando o React não iniciar.
   - Trocar os textos dessa tela para português e deixar uma alternativa clara de voltar ao início.

4. **Eliminar o risco de divisão das funções de Emergência**
   - Deixar `emergencia.functions.ts` como wrapper fino: somente imports, tipos e declarações exportadas de `createServerFn`.
   - Mover schemas, cálculos e helpers de execução para um módulo importado de servidor.
   - Preservar o comportamento atual de criação, pagamento, alarme e exclusão dos chamados.

## Validação

- Abrir `/`, `/emergencia` e `/emergencias` sem erros de console ou rede.
- Simular um aparelho com `kevincar-v2` e worker antigo; confirmar que a nova ativação remove o cache e carrega a versão atual.
- Forçar a tela de erro e confirmar que “Tentar novamente” limpa o estado antigo e sai do loop.
- Testar em viewport de celular e garantir que o app segue instalável e as notificações continuam registradas.