# Arquitectura do SPANTIAL

## Objectivo

Reduzir o custo de localizar, compreender, alterar e testar uma funcionalidade. A organização é por responsabilidade de domínio, não por ecrã nem por módulo visual. Os 15 módulos da aplicação continuam a ser a navegação do utilizador; não devem ditar a organização interna do código.

## Mapa da fonte

- `src/app.js`: composição da aplicação, navegação e ciclo de renderização. Deve permanecer como orquestrador, não receber regras financeiras novas.
- `src/app/`: registo dos 15 módulos, distribuição do conteúdo legado e apresentação da interface.
- `src/application/`: casos de uso e comandos que coordenam alterações de estado.
- `src/domain/core/`: dinheiro, livro de movimentações, contas e estado canónico.
- `src/domain/planning/`: fontes/ocorrências de rendimento e compromissos.
- `src/domain/credit/`: cartões, crédito, activos, metas e regras financeiras associadas.
- `src/domain/operations/`: operações recorrentes, workspace operacional, facturas, contadores e inventário.
- `src/domain/analytics/`: snapshots, agregações e métricas derivadas.
- `src/domain/migration/`: importação, normalização e compatibilidade de dados legados.
- `src/infrastructure/`: persistência local, backups, restauração e diagnósticos.
- `tests/`: testes unitários de domínio e integração.
- `e2e/`: fluxos reais de interface em desktop e mobile.
- `docs/`: arquitectura, invariantes, distribuição dos módulos e estado de implementação.

## Regras de dependência

1. `domain` não importa `app`, DOM, armazenamento ou interface.
2. `application` pode coordenar `domain`; não duplica regras de domínio.
3. `app` chama casos de uso e apresenta resultados; não calcula saldos financeiros por conta própria.
4. `infrastructure` implementa persistência e pode normalizar estado através de funções de domínio.
5. Analytics é derivado: não cria nem confirma movimentações.
6. Previsões nunca são movimentações confirmadas. Transferências internas não são despesas. Pagamentos de cartão não duplicam compras.
7. Migrações são aditivas e auditáveis. Não descartar campos legados desconhecidos; preservar a origem.
8. Alterações devem ser pequenas, com testes focados no domínio tocado e regressão completa antes de integrar.

## Compatibilidade

Os ficheiros directamente em `src/domain/*.js` são fachadas temporárias que reexportam os módulos organizados. Mantêm imports antigos e testes existentes a funcionar. Código novo deve importar directamente do pacote canónico (por exemplo, `src/domain/operations/reconciliation.js`). Não adicionar novas regras às fachadas.

## Fluxo de alteração recomendado

1. Localizar o domínio responsável.
2. Alterar a regra no pacote canónico.
3. Acrescentar/actualizar teste unitário do caso.
4. Actualizar o comando de aplicação, se necessário.
5. Ligar a interface ao comando, sem duplicar a regra.
6. Executar `npm test`, `npm run check` e `npm run test:e2e`.
7. Actualizar esta documentação apenas quando a arquitectura ou invariantes mudarem.

## Próxima etapa de modularização

A camada de domínio está agora organizada. A próxima extracção deve dividir os diálogos/formulários e os renderizadores da interface que ainda estão concentrados em `src/app.js` e `src/app/workspace-ui.js`. Fazer isso em etapas testadas, sem uma reescrita global.
