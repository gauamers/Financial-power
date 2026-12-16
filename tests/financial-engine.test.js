'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../js/financial-engine.js');

function fixture(overrides = {}) {
  const state = {
    settings: {
      opening: { checking: 100000, savings: 50000 },
      salary: { amountCents: 0, payDay: 5 }
    },
    categories: [
      { id: 'alimentacao', name: 'Alimentação' },
      { id: 'moradia', name: 'Moradia' }
    ],
    incomeSources: [
      { id: 'salary', name: 'Salário', status: 'active', frequency: 'monthly', amountCents: 100000, payDay: 5 }
    ],
    transactions: [],
    pendingIncome: [],
    plannedPayments: [],
    annualObligations: [],
    goals: [],
    budgets: {},
    advancedFinance: {
      preferences: { essentialCategoryIds: ['alimentacao', 'moradia'] },
      creditCards: []
    }
  };
  return Object.assign(state, overrides);
}
function adapters(extra = {}) {
  return Object.assign({
    today: () => '2026-12-15',
    currentMonth: () => '2026-12',
    selectedMonth: () => '2026-12',
    reserveFloor: () => 10000,
    incomeOccurrences: month => month === '2026-12'
      ? [{ sourceId: 'salary', sourceName: 'Salário', date: '2026-12-20', amountCents: 100000, paid: false }]
      : [{ sourceId: 'salary', sourceName: 'Salário', date: month + '-05', amountCents: 100000, paid: false }],
    projectedOccurrences: month => month === '2026-12'
      ? [{ kind: 'subscription', id: 'net', key: 'subscription:net:2026-12', date: '2026-12-22', title: 'Internet', amountCents: 10000, categoryId: 'moradia', paid: false }]
      : [],
    utilityRows: () => [],
    invoice: () => null,
    cardOutstanding: () => null,
    incomeMonthlyEquivalent: source => source.amountCents
  }, extra);
}

test('transferências internas alteram contas, mas não receitas ou despesas', () => {
  const state = fixture({
    transactions: [
      { id: 'a', type: 'income', date: '2026-12-01', amountCents: 50000, account: 'checking', description: 'Entrada' },
      { id: 'b', type: 'transfer', date: '2026-12-02', amountCents: 10000, fromAccount: 'checking', toAccount: 'savings', description: 'Reserva' },
      { id: 'c', type: 'expense', date: '2026-12-03', amountCents: 5000, account: 'checking', categoryId: 'alimentacao', description: 'Mercado' }
    ]
  });
  const result = Engine.analyze(state, adapters(), { asOf: '2026-12-15', selectedMonth: '2026-12' });
  assert.equal(result.liquidity.checkingCents, 135000);
  assert.equal(result.liquidity.savingsCents, 60000);
  assert.equal(result.spending.actualIncomeCents, 50000);
  assert.equal(result.spending.actualExpenseCents, 5000);
  assert.equal(result.spending.transferCents, 10000);
  assert.equal(result.spending.actualNetCents, 45000);
});

test('metas protegidas não podem criar liquidez que o Cofre não possui', () => {
  const state = fixture({
    settings: { opening: { checking: 0, savings: 10000 }, salary: { amountCents: 0 } },
    goals: [{ id: 'g1', name: 'Meta', active: true, savedCents: 30000, targetCents: 50000 }]
  });
  const result = Engine.analyze(state, adapters({ reserveFloor: () => 0 }), { asOf: '2026-12-15' });
  assert.equal(result.liquidity.backedGoalsCents, 10000);
  assert.equal(result.liquidity.unbackedGoalsCents, 20000);
  assert.equal(result.liquidity.availableCents, 0);
  assert.ok(result.quality.issues.some(x => x.code === 'goals_exceed_savings'));
});

test('histórico extremo é limitado por MAD e não domina a previsão', () => {
  const state = fixture();
  for (let i = 1; i <= 12; i++) {
    const month = Engine.shiftMonth('2026-12', -i);
    state.transactions.push({
      id: 'expense-' + i, type: 'expense', date: month + '-12',
      amountCents: i === 4 ? 9000000 : 20000,
      account: 'checking', categoryId: 'alimentacao', description: 'Consumo variável'
    });
  }
  const result = Engine.analyze(state, adapters(), { asOf: '2026-12-15' });
  const first = result.forecast.months[0];
  assert.ok(first.variable < 100000, 'a previsão não deve reproduzir o mês extremo como nível habitual');
  assert.ok(first.variableHigh >= first.variable);
  assert.ok(first.variableLow <= first.variable);
});

test('compromissos de calendário, utilidades, cartão e anuais convergem numa só previsão', () => {
  const state = fixture({
    annualObligations: [{ id: 'iptu', name: 'IPTU', active: true, dueDate: '2026-12-28', amountCents: 20000 }],
    advancedFinance: {
      preferences: { essentialCategoryIds: ['alimentacao'] },
      creditCards: [{ id: 'card1', name: 'Cartão', active: true }]
    }
  });
  const result = Engine.analyze(state, adapters({
    utilityRows: () => [{ bill: { id: 'water', name: 'Água', arrearsExpectedMonth: '2026-12' }, currentRemainingCents: 5000, currentDueDate: '2026-12-18', arrearsCents: 3000, oldestDueDate: '2026-11-10' }],
    invoice: () => ({ key: 'card-invoice:card1:2026-12', dueDate: '2026-12-25', remaining: 15000 }),
    cardOutstanding: () => 15000
  }), { asOf: '2026-12-15' });
  const row = result.forecast.months[0];
  assert.equal(row.obligations, 53000);
  assert.equal(row.commitmentItems.length, 5);
  assert.equal(row.commitmentsByKind['card-invoice'], 15000);
  assert.equal(row.commitmentsByKind.annual, 20000);
});

test('transacção futura e valores fraccionários são sinalizados e não entram no saldo confirmado', () => {
  const state = fixture({
    transactions: [
      { id: 'future', type: 'income', date: '2026-12-20', amountCents: 100000, account: 'checking' },
      { id: 'fractional', type: 'expense', date: '2026-12-10', amountCents: 150.5, account: 'checking', categoryId: 'alimentacao' }
    ]
  });
  const result = Engine.analyze(state, adapters(), { asOf: '2026-12-15' });
  assert.equal(result.liquidity.checkingCents, 100000);
  assert.ok(result.quality.issues.some(x => x.code === 'transaction_future_date'));
  assert.ok(result.quality.issues.some(x => x.code === 'transaction_invalid_amount'));
});

test('possíveis duplicações são reportadas sem apagar nem ocultar movimentos', () => {
  const tx = { id: 'same', type: 'expense', date: '2026-12-10', amountCents: 2500, account: 'checking', categoryId: 'alimentacao', description: 'Café' };
  const state = fixture({ transactions: [tx, { ...tx, id: 'same-2' }] });
  const result = Engine.analyze(state, adapters(), { asOf: '2026-12-15' });
  assert.equal(result.quality.issues.filter(x => x.code === 'possible_duplicate_transaction').length, 1);
  assert.equal(result.spending.actualExpenseCents, 5000);
});

test('previsão partilhada distingue receitas não confirmadas da faixa central', () => {
  const state = fixture({
    pendingIncome: [{ id: 'pending1', status: 'pending', date: '2026-12-24', amountCents: 50000 }]
  });
  const result = Engine.analyze(state, adapters(), { asOf: '2026-12-15' });
  const row = result.forecast.months[0];
  assert.equal(row.income, 100000);
  assert.equal(row.contingentIncome, 50000);
  assert.equal(row.incomeHigh, 150000);
  assert.equal(row.incomeLow <= row.income, true);
});

test('os contextos de módulos usam a mesma fotografia transversal', () => {
  const state = fixture();
  const result = Engine.analyze(state, adapters(), { asOf: '2026-12-15' });
  assert.equal(result.modules.dashboard.liquidity, result.modules.vault.liquidity);
  assert.equal(result.modules.planning.income, result.modules.income.income);
  assert.ok(result.modules.movements.relatedModules.includes('planning'));
  assert.ok(result.modules.routines.forecast === result.forecast.months);
});

test('simulação altera o cenário sem modificar a fotografia financeira original', () => {
  const state = fixture();
  const result = Engine.analyze(state, adapters(), { asOf: '2026-12-15' });
  const original = result.forecast.months[0].balance;
  const simulated = Engine.simulateScenario(result, { incomePercent: -20, variablePercent: 15 });
  assert.equal(simulated.valid, true);
  assert.ok(simulated.months[0].balance < original);
  assert.equal(result.forecast.months[0].balance, original);
});

test('motor não altera o estado recebido', () => {
  const state = fixture({ transactions: [{ id: 'x', type: 'income', date: '2026-12-10', amountCents: 2000, account: 'checking' }] });
  const before = JSON.stringify(state);
  Engine.analyze(state, adapters(), { asOf: '2026-12-15' });
  assert.equal(JSON.stringify(state), before);
});

test('datas vazias, corrompidas e calendários bissextos não derrubam a análise', () => {
  const empty = Engine.analyze(null, {}, { asOf: '2024-02-29', selectedMonth: '2024-02' });
  assert.equal(empty.forecast.months.length, 12);
  assert.equal(empty.liquidity.availableCents, 0);
  assert.ok(empty.quality.missing.includes('movimentações confirmadas'));
  const state = fixture({
    transactions: [
      { id: 'leap', type: 'income', date: '2024-02-29', amountCents: 2500, account: 'checking' },
      { id: 'invalid-leap', type: 'income', date: '2025-02-29', amountCents: 9000, account: 'checking' }
    ]
  });
  const result = Engine.analyze(state, adapters(), { asOf: '2024-02-29', selectedMonth: '2024-02' });
  assert.equal(result.liquidity.checkingCents, 102500);
  assert.equal(result.spending.actualIncomeCents, 2500);
  assert.ok(result.quality.issues.some(x => x.code === 'transaction_invalid_date'));
});

test('duplicação provável distingue contas, categorias e rotas de transferência', () => {
  const state = fixture({
    transactions: [
      { id: 'a', type: 'expense', date: '2026-12-10', amountCents: 2500, account: 'checking', categoryId: 'alimentacao', description: 'Mercado' },
      { id: 'b', type: 'expense', date: '2026-12-10', amountCents: 2500, account: 'savings', categoryId: 'alimentacao', description: 'Mercado' },
      { id: 'c', type: 'expense', date: '2026-12-10', amountCents: 2500, account: 'checking', categoryId: 'moradia', description: 'Mercado' },
      { id: 'd', type: 'expense', date: '2026-12-10', amountCents: 2500, account: 'checking', categoryId: 'alimentacao', description: 'Mercado' },
      { id: 't1', type: 'transfer', date: '2026-12-11', amountCents: 5000, fromAccount: 'checking', toAccount: 'savings', description: 'Reserva' },
      { id: 't2', type: 'transfer', date: '2026-12-11', amountCents: 5000, fromAccount: 'savings', toAccount: 'checking', description: 'Reserva' }
    ]
  });
  const result = Engine.analyze(state, adapters(), { asOf: '2026-12-15' });
  assert.equal(result.quality.issues.filter(x => x.code === 'possible_duplicate_transaction').length, 1);
  assert.equal(result.spending.actualExpenseCents, 10000);
  assert.equal(result.spending.transferCents, 10000);
});

test('cartão afecta consumo e dívida, mas não subtrai a compra novamente do saldo em caixa', () => {
  const state = fixture({
    transactions: [
      { id: 'card-purchase', type: 'expense', date: '2026-12-10', amountCents: 5000, account: 'credit:card1', categoryId: 'alimentacao', description: 'Compra no cartão' }
    ],
    advancedFinance: {
      preferences: { essentialCategoryIds: ['alimentacao'] },
      creditCards: [{ id: 'card1', name: 'Cartão', active: true }]
    }
  });
  const result = Engine.analyze(state, adapters({
    cardOutstanding: () => 5000,
    invoice: () => ({ key: 'invoice-card1-2026-12', dueDate: '2026-12-25', remaining: 5000 })
  }), { asOf: '2026-12-15' });
  assert.equal(result.liquidity.checkingCents, 100000);
  assert.equal(result.liquidity.cardDebtCents, 5000);
  assert.equal(result.spending.actualExpenseCents, 5000);
  assert.equal(result.forecast.months[0].obligations, 15000); // R$ 100 da rotina + R$ 50 da factura do cartão
  assert.equal(result.forecast.months[0].commitmentsByKind['card-invoice'], 5000);
});

test('adaptadores de data e competência são consultados uma única vez por análise', () => {
  let todayCalls = 0, monthCalls = 0;
  const result = Engine.analyze(fixture(), adapters({
    today: () => (++todayCalls === 1 ? '2026-12-15' : '2027-01-15'),
    selectedMonth: () => (++monthCalls === 1 ? '2026-12' : '2027-01')
  }));
  assert.equal(todayCalls, 1);
  assert.equal(monthCalls, 1);
  assert.equal(result.asOf, '2026-12-15');
  assert.equal(result.selectedMonth, '2026-12');
});

test('simulação informa os limites efectivamente aplicados e não os valores crus', () => {
  const state = fixture();
  const snapshot = Engine.analyze(state, adapters(), { asOf: '2026-12-15' });
  const before = JSON.stringify(snapshot);
  const simulated = Engine.simulateScenario(snapshot, {
    incomePercent: -500, variablePercent: 999, commitmentPercent: Number.NaN
  });
  assert.equal(simulated.valid, true);
  assert.deepEqual(simulated.assumptions, {
    incomePercent: -100, variablePercent: 300, commitmentPercent: 0
  });
  assert.equal(JSON.stringify(snapshot), before);
  assert.equal(simulated.months[0].income, 0);
});

test('motor vivo conserva cache, invalida uma vez e notifica apenas assinantes activos', () => {
  let current = fixture(), calls = 0, notifications = 0;
  const engine = Engine.createLiveEngine({
    getState: () => { calls++; return current; },
    adapters: adapters()
  });
  const first = engine.getSnapshot();
  assert.equal(engine.getSnapshot(), first);
  assert.equal(calls, 1);
  const unsubscribe = engine.subscribe(() => { notifications++; });
  current = fixture({ settings: { opening: { checking: 200000, savings: 0 }, salary: { amountCents: 0 } } });
  engine.invalidate('test-change');
  const refreshed = engine.refresh('test-refresh');
  assert.notEqual(refreshed, first);
  assert.equal(refreshed.liquidity.checkingCents, 200000);
  assert.equal(notifications, 1);
  unsubscribe();
  engine.refresh('after-unsubscribe');
  assert.equal(notifications, 1);
});


test('transferência inválida entre a mesma conta é sinalizada e não altera o saldo líquido', () => {
  const state = fixture({
    transactions: [
      { id: 'bad-transfer', type: 'transfer', date: '2026-12-10', amountCents: 12000, fromAccount: 'checking', toAccount: 'checking', description: 'Transferência inválida' }
    ]
  });
  const result = Engine.analyze(state, adapters(), { asOf: '2026-12-15' });
  assert.equal(result.liquidity.checkingCents, 100000);
  assert.ok(result.quality.issues.some(x => x.code === 'transfer_invalid_accounts'));
});

test('compromissos repetidos com a mesma chave não duplicam o fluxo projectado', () => {
  const result = Engine.analyze(fixture(), adapters({
    projectedOccurrences: () => [
      { kind: 'subscription', key: 'same-subscription', date: '2026-12-22', title: 'Internet', amountCents: 10000 },
      { kind: 'subscription', key: 'same-subscription', date: '2026-12-22', title: 'Internet duplicada', amountCents: 10000 }
    ]
  }), { asOf: '2026-12-15' });
  assert.equal(result.forecast.months[0].commitmentItems.filter(x => x.id === 'same-subscription').length, 1);
  assert.equal(result.forecast.months[0].obligations, 10000);
});

test('compromisso vencido permanece identificável e é trazido para a data de referência', () => {
  const result = Engine.analyze(fixture(), adapters({
    projectedOccurrences: () => [
      { kind: 'planned', key: 'late-bill', date: '2026-12-01', title: 'Conta atrasada', amountCents: 7500 }
    ]
  }), { asOf: '2026-12-15' });
  const event = result.routines.events.find(x => x.id === 'late-bill');
  assert.equal(event.date, '2026-12-15');
  assert.equal(event.originalDate, '2026-12-01');
  assert.equal(event.overdue, true);
  assert.equal(result.routines.overdueCount, 1);
});

test('piso de reserva e metas protegidas nunca criam disponibilidade artificial', () => {
  const state = fixture({
    settings: { opening: { checking: -5000, savings: 30000 }, salary: { amountCents: 0 } },
    goals: [{ id: 'g', name: 'Reserva', active: true, savedCents: 10000, targetCents: 20000 }]
  });
  const result = Engine.analyze(state, adapters({ reserveFloor: () => 50000 }), { asOf: '2026-12-15' });
  assert.equal(result.liquidity.checkingCents, -5000);
  assert.equal(result.liquidity.savingsCents, 30000);
  assert.equal(result.liquidity.backedGoalsCents, 10000);
  assert.equal(result.liquidity.availableCents, 0);
  assert.equal(result.liquidity.trackedNetWorthCents, 25000);
});

test('orçamento sinaliza excesso já realizado mesmo sem histórico suficiente para previsão', () => {
  const state = fixture({
    transactions: [
      { id: 'over-budget', type: 'expense', date: '2026-12-10', amountCents: 10000, account: 'checking', categoryId: 'alimentacao', description: 'Mercado' }
    ],
    budgets: { '2026-12': { alimentacao: 5000 } }
  });
  const result = Engine.analyze(state, adapters(), { asOf: '2026-12-15', selectedMonth: '2026-12' });
  const row = result.spending.budgetRows.find(x => x.id === 'alimentacao');
  assert.equal(row.actual, 10000);
  assert.ok(row.overrun >= 5000);
  assert.equal(row.overrun, Math.max(0, row.projected - row.limit));
});

test('entrada pendente nunca aumenta a liquidez confirmada', () => {
  const state = fixture({
    pendingIncome: [{ id: 'pending-cash', status: 'pending', date: '2026-12-24', amountCents: 90000 }]
  });
  const result = Engine.analyze(state, adapters(), { asOf: '2026-12-15' });
  assert.equal(result.liquidity.checkingCents, 100000);
  assert.equal(result.liquidity.availableCents, 140000);
  assert.equal(result.income.pendingUnconfirmedCents, 90000);
});
