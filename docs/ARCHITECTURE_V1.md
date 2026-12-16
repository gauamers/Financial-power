# Arquitectura-alvo — Porquinho Financeiro V1

## Princípios

- Exactamente 15 módulos de produto; módulos não são bases de dados independentes.
- Um estado canónico, um livro universal e um motor analítico partilhado.
- Domínio financeiro independente da interface e do armazenamento.
- Operações críticas transaccionais, idempotentes e auditáveis.
- Projecções e listas nunca alteram o livro realizado.
- Persistência local-first, com versões explícitas e recuperação segura.
- A interface não contém regras contabilísticas.

## Estrutura de projecto

```
src/
  app/
    bootstrap.js
    module-registry.js
    navigation.js
    state-controller.js
  domain/
    money/
    dates/
    ledger/
    accounts/
    income/
    commitments/
    recurrence/
    budgets/
    credit/
    vault/
    goals/
    shopping/
    protection/
    analytics/
    integrity/
  application/
    commands/
    queries/
    services/
  infrastructure/
    storage/
    migrations/
    backup/
    export/
    audit/
  analytics/
    forecast/
    scenarios/
    anomaly-detection/
    recommendations/
  ui/
    components/
    modules/
      overview/
      intelligence/
      cashflow/
      occasional-income/
      income-work/
      financial-protection/
      budget/
      commitments/
      routines/
      calendar/
      shopping/
      vault/
      goals-projects/
      credit-assets/
      administration/
    charts/
    styles/
tests/
  unit/
  integration/
  migration/
  scenarios/
docs/
```

## Contratos arquitectónicos

### Domínio
Contém entidades, tipos, invariantes e funções puras. Não importa DOM, localStorage, componentes ou módulos de interface.

### Aplicação
Orquestra comandos e consultas. Um comando valida permissões e pré-condições, executa a alteração de forma atómica, grava auditoria e persiste uma única vez.

### Infraestrutura
Implementa adaptadores de armazenamento, versionamento, migrações, backup, recuperação e exportação. Não decide regras de negócio.

### Analytics
Consome uma fotografia imutável do estado canónico. Não grava movimentos nem corrige registos. Toda projecção devolve premissas, horizonte, amostra, confiança descritiva e limitações.

### UI
Cada módulo é uma composição de componentes e casos de uso. Componentes partilhados não duplicam cálculos. O registo de módulos define exactamente os 15 destinos principais; configurações e subáreas pertencem ao módulo 15 ou ao módulo proprietário.

## Modelo canónico

- `Account`: conta real monitorizada, moeda, tipo, saldo de abertura e estado.
- `Transaction`: receita, despesa ou transferência; valor inteiro em centavos; data efectiva; classificação; conta(s); origem; estado; referências idempotentes.
- `IncomeSource` e `IncomeOccurrence`: fonte, frequência, calendário previsto e confirmação efectiva.
- `Commitment`: obrigação com vencimento, estado, recorrência opcional e histórico de adiamentos/pagamentos.
- `CreditCard`, `CardPurchase`, `CardInvoice`, `CardPayment`: entidades separadas com ligações explícitas ao livro.
- `VaultAllocation`: atribuição protegida coberta por saldo real e associada a transferências do livro.
- `BudgetLimit`: limite analítico, nunca um saldo ou transferência.
- `Goal`, `Project`, `Envelope`, `SharedExpense`: organização e acompanhamento, sem contabilidade paralela.
- `ShoppingList`, `Product`, `PriceObservation`, `StockRecord`: planeamento sem despesa até confirmação do checkout.
- `AuditEvent`, `ForecastSnapshot`, `BackupManifest`: trilho, análise e recuperação.

## Fluxos financeiros invioláveis

1. Recebimento só altera saldo depois de confirmado e lançado no livro.
2. Transferência é um evento atómico com origem e destino distintos; não entra em receitas/despesas.
3. Aporte/resgate de cofre é uma transferência idempotente; actualização da alocação e do livro ocorre na mesma operação.
4. Compra de cartão reconhece consumo e aumenta dívida; pagamento liquida dívida/factura sem reconhecer novamente o consumo.
5. Previsões de renda, compromissos e recorrências são eventos derivados, não transacções.
6. Orçamento, meta, envelope e lista de compras não criam dinheiro nem alteram saldo.
7. Saldo é saldo de abertura mais movimentos válidos até à data de referência.
8. Exclusão/cancelamento mantém trilho auditável e impede reaplicação acidental.

## Persistência e migração

- Chave de armazenamento com namespace próprio e envelope versionado.
- Leitura separada da validação: estado corrompido gera modo de recuperação, não estado vazio silencioso.
- Migração pura: versão N para N+1, sem efeitos laterais.
- Antes da migração: backup bruto da origem.
- Depois da migração: validar IDs, relações, contagens, totais por conta e totais por competência.
- Só confirmar nova versão após todas as verificações.
- Backup JSON inclui manifesto, versão do esquema, versão da aplicação, data de exportação e checksums por secção.
- CSV é exportação de leitura, nunca formato primário de restauração.
- Retenção de 36 meses conserva agregados por competência e uma reconciliação explícita dos saldos; nunca elimina um período não liquidado.

## Qualidade e testes

Cada domínio deve ter testes unitários de invariantes e testes de cenário que atravessem comandos, armazenamento e fotografia analítica. A UI só é aceite quando todas as acções visíveis executam casos de uso reais e os testes de navegação cobrem os 15 módulos em desktop e telemóvel.
