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