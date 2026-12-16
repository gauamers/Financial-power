(function installFinancialEngine(root, factory) {
  'use strict';
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  if (root) root.PORQUINHO_FINANCIAL_ENGINE_CORE = core;

  if (!root || !root.document || !root.document.createElement) return;

  const call = (fn, args, fallback) => {
    try { return typeof fn === 'function' ? fn.apply(null, args || []) : fallback; }
    catch (error) { console.warn('[Financial Engine] Adapter indisponível:', error); return fallback; }
  };
  const getAppState = () => {
    try { return typeof state !== 'undefined' && state && typeof state === 'object' ? state : null; }
    catch (_) { return null; }
  };
  const adapters = {
    today: () => call(typeof todayISO === 'function' ? todayISO : null, [], new Date().toISOString().slice(0, 10)),
    currentMonth: () => call(typeof currentMonth === 'function' ? currentMonth : null, [], new Date().toISOString().slice(0, 7)),
    selectedMonth: () => {
      try { return typeof selectedMonth !== 'undefined' ? selectedMonth : null; } catch (_) { return null; }
    },
    reserveFloor: () => call(root.PORQUINHO_V14 && root.PORQUINHO_V14.reserveFloor, [], 0),
    incomeOccurrences: month => call(typeof incomeOccurrencesForMonth === 'function' ? incomeOccurrencesForMonth : null, [month], []),
    projectedOccurrences: month => call(typeof porqProjectedOccurrences === 'function' ? porqProjectedOccurrences : null, [month], []),
    utilityRows: month => call(root.PORQUINHO_V13 && root.PORQUINHO_V13.utilityRows, [month], []),
    invoice: (card, month) => call(typeof pfxV11Invoice === 'function' ? pfxV11Invoice : null, [card, month], null),
    cardOutstanding: card => call(typeof pfxV11Outstanding === 'function' ? pfxV11Outstanding : null, [card], null),
    incomeMonthlyEquivalent: source => call(typeof incomeMonthlyEquivalent === 'function' ? incomeMonthlyEquivalent : null, [source], null),
    incomeOccurrencesAvailable: () => typeof incomeOccurrencesForMonth === 'function',
    projectedOccurrencesAvailable: () => typeof porqProjectedOccurrences === 'function'
  };
  const live = core.createLiveEngine({ getState: getAppState, adapters });
  root.PORQUINHO_FINANCIAL_ENGINE = live;
  root.PORQUINHO_FINANCIAL = live;

  if (typeof root.saveState === 'function' && !root.saveState.__financialEngineWrapped) {
    const original = root.saveState;
    const wrapped = function financialEngineSaveStateWrapper() {
      const result = original.apply(this, arguments);
      live.invalidate('saveState');
      return result;
    };
    wrapped.__financialEngineWrapped = true;
    root.saveState = wrapped;
  }
  if (typeof root.renderAll === 'function' && !root.renderAll.__financialEngineWrapped) {
    const original = root.renderAll;
    const wrapped = function financialEngineRenderWrapper() {
      const result = original.apply(this, arguments);
      live.refresh('renderAll');
      return result;
    };
    wrapped.__financialEngineWrapped = true;
    root.renderAll = wrapped;
  }
  root.addEventListener('storage', event => {
    if (!event.key || event.key === 'porquinho.financeiro.v4' || event.key === 'porquinho.financeiro.v3') {
      live.refresh('storage');
    }
  });
  root.addEventListener('pageshow', () => live.refresh('pageshow'));
})(typeof globalThis !== 'undefined' ? globalThis : this, function financialEngineCore() {
  'use strict';

  const VERSION = '1.0.0';
  const DAY_MS = 86400000;
  const FIXED_SOURCES = new Set([
    'recurring', 'planned', 'annual', 'utility-bill', 'utility-bill-credit-card',
    'credit-card-payment', 'utility-arrears', 'credit-card-invoice', 'purchase-plan',
    'purchase-entry', 'family', 'shared-settlement', 'debt-payment'
  ]);
  const RELATED_MODULES = {
    dashboard: ['movements', 'planning', 'routines', 'income', 'vault', 'settings'],
    movements: ['dashboard', 'planning', 'routines', 'income', 'vault'],
    planning: ['dashboard', 'movements', 'routines', 'income', 'vault'],
    routines: ['dashboard', 'movements', 'planning', 'income', 'vault'],
    income: ['dashboard', 'movements', 'planning', 'routines', 'vault'],
    vault: ['dashboard', 'movements', 'planning', 'routines', 'income'],
    settings: ['dashboard', 'movements', 'planning', 'routines', 'income', 'vault']
  };

  function finite(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? n : (fallback === undefined ? 0 : fallback);
  }
  function safeInteger(value) {
    const n = Number(value);
    return Number.isSafeInteger(n) ? n : null;
  }
  function nonNegativeCents(value) {
    const n = safeInteger(value);
    return n !== null && n >= 0 ? n : null;
  }
  function signedCents(value) {
    const n = safeInteger(value);
    return n === null ? 0 : n;
  }
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }
  function roundCents(value) {
    if (!Number.isFinite(value)) return 0;
    return clamp(Math.round(value), -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
  }
  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const y = Number(value.slice(0, 4)), m = Number(value.slice(5, 7)), d = Number(value.slice(8, 10));
    if (m < 1 || m > 12 || d < 1 || d > 31) return false;
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }
  function validMonth(value) {
    return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
  }
  function monthOf(date) {
    return typeof date === 'string' ? date.slice(0, 7) : '';
  }
  function shiftMonth(month, delta) {
    const parts = String(month).split('-').map(Number);
    if (parts.length !== 2 || !parts[0] || !parts[1]) return '';
    const date = new Date(Date.UTC(parts[0], parts[1] - 1 + delta, 1));
    return date.getUTCFullYear() + '-' + String(date.getUTCMonth() + 1).padStart(2, '0');
  }
  function daysInMonth(month) {
    const p = String(month).split('-').map(Number);
    return p.length === 2 && p[0] && p[1] ? new Date(Date.UTC(p[0], p[1], 0)).getUTCDate() : 30;
  }
  function addDays(date, days) {
    if (!validDate(date)) return '';
    const d = new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))));
    d.setUTCDate(d.getUTCDate() + Math.trunc(days));
    return d.toISOString().slice(0, 10);
  }
  function dayDifference(a, b) {
    if (!validDate(a) || !validDate(b)) return null;
    const x = Date.UTC(Number(a.slice(0, 4)), Number(a.slice(5, 7)) - 1, Number(a.slice(8, 10)));
    const y = Date.UTC(Number(b.slice(0, 4)), Number(b.slice(5, 7)) - 1, Number(b.slice(8, 10)));
    return Math.round((y - x) / DAY_MS);
  }
  function median(values) {
    const sorted = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
    if (!sorted.length) return 0;
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }
  function quantile(values, q) {
    const sorted = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
    if (!sorted.length) return 0;
    const position = clamp(q, 0, 1) * (sorted.length - 1);
    const low = Math.floor(position), high = Math.ceil(position);
    return sorted[low] + (sorted[high] - sorted[low]) * (position - low);
  }
  function normalizedText(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function monthSequence(start, count) {
    const months = [];
    for (let i = 0; i < count; i++) months.push(shiftMonth(start, i));
    return months;
  }
  function emptyMonth(month) {
    return {
      month, covered: false, records: 0, income: 0, expense: 0, transfers: 0,
      cashVariable: 0, economicVariable: 0, cardVariable: 0,
      categoryExpense: Object.create(null), categoryVariable: Object.create(null)
    };
  }
  function isVariableExpense(tx) {
    const source = String(tx.source || '').toLowerCase();
    if (FIXED_SOURCES.has(source)) return false;
    if (tx.utilityBillId || tx.annualObligationId || tx.purchasePlanId || tx.subscriptionId || tx.routineId || tx.familyObligationId) return false;
    return true;
  }
  function issue(list, level, code, area, entityId, detail) {
    list.push({ level, code, area, entityId: entityId == null ? null : String(entityId), detail: String(detail || '') });
  }
  function validateState(state, asOf) {
    const issues = [];
    const txs = Array.isArray(state && state.transactions) ? state.transactions : [];
    const sources = Array.isArray(state && state.incomeSources) ? state.incomeSources : [];
    const categories = Array.isArray(state && state.categories) ? state.categories : [];
    const sourceIds = new Set(sources.map(x => String(x && x.id || '')).filter(Boolean));
    const categoryIds = new Set(categories.map(x => String(x && x.id || '')).filter(Boolean));
    const seenIds = new Set(), fingerprints = new Map();
    let validTransactions = 0, futureTransactions = 0, invalidTransactions = 0;

    txs.forEach((tx, index) => {
      const label = tx && (tx.description || tx.id) || ('movimentação ' + (index + 1));
      if (!tx || typeof tx !== 'object' || Array.isArray(tx)) {
        invalidTransactions++;
        issue(issues, 'bad', 'transaction_not_object', 'movements', null, 'Existe um registo de movimentação que não é um objecto válido.');
        return;
      }
      if (!tx.id) issue(issues, 'warn', 'transaction_missing_id', 'movements', null, 'O registo "' + label + '" não tem identificador estável.');
      else if (seenIds.has(String(tx.id))) issue(issues, 'bad', 'transaction_duplicate_id', 'movements', tx.id, 'O identificador desta movimentação aparece mais de uma vez.');
      else seenIds.add(String(tx.id));
      const amount = nonNegativeCents(tx.amountCents);
      if (amount === null || amount <= 0) {
        invalidTransactions++;
        issue(issues, 'bad', 'transaction_invalid_amount', 'movements', tx.id, 'A movimentação "' + label + '" tem um valor ausente, negativo, fraccionário ou fora da faixa segura de cêntimos.');
      }
      if (!validDate(tx.date)) {
        invalidTransactions++;
        issue(issues, 'bad', 'transaction_invalid_date', 'movements', tx.id, 'A movimentação "' + label + '" não tem uma data ISO válida.');
      } else if (tx.date > asOf) {
        futureTransactions++;
        issue(issues, 'warn', 'transaction_future_date', 'movements', tx.id, 'A movimentação "' + label + '" está datada no futuro e não entra nos saldos confirmados.');
      }
      if (!['income', 'expense', 'transfer'].includes(tx.type)) {
        invalidTransactions++;
        issue(issues, 'bad', 'transaction_invalid_type', 'movements', tx.id, 'A movimentação "' + label + '" tem um tipo desconhecido.');
      }
      if (tx.type === 'expense' && tx.categoryId && !categoryIds.has(String(tx.categoryId))) {
        issue(issues, 'warn', 'transaction_unknown_category', 'movements', tx.id, 'A despesa "' + label + '" referencia uma categoria que não existe.');
      }
      if (tx.type === 'expense' && !tx.categoryId) {
        issue(issues, 'warn', 'transaction_missing_category', 'movements', tx.id, 'A despesa "' + label + '" não está classificada numa categoria.');
      }
      if (tx.type === 'income' && tx.incomeSourceId && !sourceIds.has(String(tx.incomeSourceId))) {
        issue(issues, 'warn', 'transaction_unknown_income_source', 'income', tx.id, 'A entrada "' + label + '" referencia uma fonte de renda que já não existe.');
      }
      if ((tx.type === 'income' || tx.type === 'expense') && !tx.account) {
        issue(issues, 'warn', 'transaction_missing_account', 'movements', tx.id, 'A movimentação "' + label + '" não informa em qual conta ocorreu.');
      }
      if (tx.type === 'transfer' && (!tx.fromAccount || !tx.toAccount || tx.fromAccount === tx.toAccount)) {
        issue(issues, 'bad', 'transfer_invalid_accounts', 'movements', tx.id, 'A transferência "' + label + '" tem origem/destino ausentes ou iguais.');
      }
      if (validDate(tx.date) && amount !== null && amount > 0 && ['income', 'expense', 'transfer'].includes(tx.type)) {
        const accountIdentity = tx.type === 'transfer'
          ? String(tx.fromAccount || '') + '>' + String(tx.toAccount || '')
          : String(tx.account || '');
        const classification = tx.type === 'expense'
          ? String(tx.categoryId || '')
          : tx.type === 'income' ? String(tx.incomeSourceId || '') : '';
        const fingerprint = [tx.type, tx.date, amount, normalizedText(tx.description), accountIdentity, classification].join('|');
        if (fingerprints.has(fingerprint)) {
          issue(issues, 'warn', 'possible_duplicate_transaction', 'movements', tx.id, 'Possível duplicação de "' + label + '". Os dois registos foram mantidos; confirme antes de eliminar qualquer um.');
        } else fingerprints.set(fingerprint, tx.id || index);
      }
      if (amount !== null && amount > 0 && validDate(tx.date) && ['income', 'expense', 'transfer'].includes(tx.type)) validTransactions++;
    });

    sources.forEach(source => {
      if (!source || typeof source !== 'object') return;
      if (!source.id || !source.name) issue(issues, 'warn', 'income_source_missing_identity', 'income', source.id, 'Uma fonte de renda está sem identificador ou nome.');
      if (source.status === 'active' && !['monthly', 'twiceMonthly', 'weekly', 'biweekly', 'annual', 'irregular'].includes(source.frequency)) {
        issue(issues, 'warn', 'income_source_unknown_frequency', 'income', source.id, 'A fonte "' + (source.name || 'sem nome') + '" não tem uma frequência reconhecida.');
      }
      if (source.status === 'active' && source.frequency !== 'irregular' && (nonNegativeCents(source.amountCents) === null || Number(source.amountCents) <= 0)) {
        issue(issues, 'warn', 'income_source_missing_amount', 'income', source.id, 'A fonte activa "' + (source.name || 'sem nome') + '" não tem um valor esperado válido.');
      }
    });

    const goals = Array.isArray(state && state.goals) ? state.goals : [];
    goals.forEach(goal => {
      if (!goal || typeof goal !== 'object') return;
      if (nonNegativeCents(goal.savedCents) === null) issue(issues, 'warn', 'goal_invalid_saved', 'vault', goal.id, 'Uma meta tem um valor poupado inválido.');
      if (goal.targetCents != null && nonNegativeCents(goal.targetCents) === null) issue(issues, 'warn', 'goal_invalid_target', 'vault', goal.id, 'Uma meta tem um objectivo monetário inválido.');
    });

    const obligations = Array.isArray(state && state.plannedPayments) ? state.plannedPayments : [];
    obligations.forEach(item => {
      if (!item || item.active === false) return;
      if (!validDate(item.dueDate)) issue(issues, 'warn', 'planned_payment_invalid_date', 'planning', item.id, 'Um compromisso planeado activo não tem uma data de vencimento válida.');
      if (nonNegativeCents(item.amountCents) === null || Number(item.amountCents) <= 0) issue(issues, 'warn', 'planned_payment_invalid_amount', 'planning', item.id, 'Um compromisso planeado activo não tem um valor válido.');
    });

    const budgets = state && state.budgets && typeof state.budgets === 'object' ? state.budgets : {};
    Object.entries(budgets).forEach(([month, entries]) => {
      if (!validMonth(month) || !entries || typeof entries !== 'object') {
        issue(issues, 'warn', 'budget_invalid_structure', 'planning', month, 'Existe uma competência de orçamento com estrutura inválida.');
        return;
      }
      Object.entries(entries).forEach(([categoryId, value]) => {
        if (nonNegativeCents(value) === null) issue(issues, 'warn', 'budget_invalid_amount', 'planning', categoryId, 'Um limite de categoria contém um valor inválido.');
      });
    });

    const badCount = issues.filter(x => x.level === 'bad').length;
    const warnCount = issues.filter(x => x.level === 'warn').length;
    const score = clamp(100 - badCount * 7 - warnCount * 1.5, 0, 100);
    return {
      score: Math.round(score),
      status: badCount ? 'needs-review' : warnCount ? 'partial' : 'consistent',
      totalTransactions: txs.length,
      validTransactions,
      invalidTransactions,
      futureTransactions,
      warningCount: warnCount,
      errorCount: badCount,
      issues,
      missing: [
        ...(!txs.length ? ['movimentações confirmadas'] : []),
        ...(!sources.some(x => x && x.status === 'active') && !(Number(state && state.settings && state.settings.salary && state.settings.salary.amountCents) > 0) ? ['fontes de renda activas'] : []),
        ...(!Array.isArray(state && state.categories) || !state.categories.length ? ['categorias de despesa'] : []),
        ...(!Array.isArray(state && state.plannedPayments) ? ['estrutura de compromissos'] : [])
      ]
    };
  }

  function robustEstimate(points, targetMonth, horizonIndex, fraction) {
    const samples = (points || []).filter(x => x && x.covered && Number.isFinite(Number(x.value)));
    if (!samples.length) {
      return { central: 0, low: 0, high: 0, dispersion: 0.45, trendPercent: 0, seasonalFactor: 1, samples: 0, confidence: 'insufficient', known: false };
    }
    const values = samples.map(x => Math.max(0, Number(x.value)));
    const med = median(values);
    const mad = median(values.map(x => Math.abs(x - med)));
    const robustScale = 1.4826 * mad;
    const maxValue = Math.max(...values);
    // Degenerate MAD (for example, eleven identical months and one spike) must not disable outlier control.
    const cap = robustScale > 0
      ? Math.max(robustScale * 2.8, med * 0.08)
      : (med > 0 && maxValue > med * 3 ? med * 2 : null);
    const clean = values.map(x => cap === null ? x : clamp(x, Math.max(0, med - cap), med + cap));
    const weights = clean.map((_, i) => Math.pow(0.88, samples.length - 1 - i));
    const weightTotal = weights.reduce((a, b) => a + b, 0) || 1;
    const base = clean.reduce((sum, value, i) => sum + value * weights[i], 0) / weightTotal;

    const recentStart = samples.length - Math.min(8, samples.length);
    const recent = samples.slice(-8).map((sample, i) => ({ x: recentStart + i, y: clean[recentStart + i] }));
    const slopes = [];
    for (let i = 0; i < recent.length; i++) {
      for (let j = i + 1; j < recent.length; j++) {
        const dx = recent[j].x - recent[i].x;
        if (dx) slopes.push((recent[j].y - recent[i].y) / dx);
      }
    }
    const rawSlope = median(slopes);
    const trendPercent = base > 0 ? clamp(rawSlope / base, -0.04, 0.04) : 0;
    const horizon = Math.max(0, Number(horizonIndex) || 0);
    const trendFactor = clamp(1 + trendPercent * Math.min(horizon, 8) * 0.65, 0.75, 1.25);

    const targetMonthNumber = String(targetMonth || '').slice(5, 7);
    const sameSeason = samples.map((sample, i) => ({ sample, value: clean[i] }))
      .filter(x => String(x.sample.month || '').slice(5, 7) === targetMonthNumber)
      .map(x => x.value);
    let seasonalFactor = 1;
    if (sameSeason.length >= 2 && base > 0) {
      const shrink = sameSeason.length / (sameSeason.length + 4);
      seasonalFactor = clamp(1 + ((sameSeason.reduce((a, b) => a + b, 0) / sameSeason.length) / base - 1) * shrink * 0.5, 0.80, 1.25);
    }

    const centralFull = Math.max(0, base * trendFactor * seasonalFactor);
    const pct25 = quantile(clean, 0.25), pct75 = quantile(clean, 0.75);
    const robustSpread = base > 0 ? Math.max(robustScale / base, (pct75 - pct25) / (1.349 * base)) : 0;
    const minimumSpread = samples.length < 3 ? 0.38 : samples.length < 6 ? 0.28 : samples.length < 12 ? 0.20 : 0.12;
    const horizonSpread = Math.min(0.10, Math.sqrt(horizon) * 0.012);
    const dispersion = clamp(Math.max(minimumSpread, robustSpread * 0.65) + horizonSpread, 0.10, 0.55);
    const part = clamp(Number(fraction) || 0, 0, 1);
    const central = roundCents(centralFull * part);
    const low = roundCents(central * (1 - dispersion));
    const high = roundCents(central * (1 + dispersion));
    const confidence = samples.length >= 18 ? 'high' : samples.length >= 12 ? 'moderate' : samples.length >= 6 ? 'limited' : 'low';
    return {
      central, low, high, dispersion, trendPercent: trendPercent * 100,
      seasonalFactor, samples: samples.length, confidence, known: samples.length >= 2
    };
  }

  function frequencyMonthlyValue(source) {
    const amount = nonNegativeCents(source && source.amountCents) || 0;
    const frequency = source && source.frequency;
    if (frequency === 'weekly') return roundCents(amount * 52 / 12);
    if (frequency === 'biweekly') return roundCents(amount * 26 / 12);
    if (frequency === 'twiceMonthly') return amount * 2;
    if (frequency === 'annual') return roundCents(amount / 12);
    if (frequency === 'irregular') return 0;
    return amount;
  }

  function analyze(stateInput, adaptersInput, optionsInput) {
    const state = stateInput && typeof stateInput === 'object' ? stateInput : {};
    const adapters = adaptersInput || {};
    const options = optionsInput || {};
    const adapterToday = validDate(options.asOf) ? '' : (typeof adapters.today === 'function' ? adapters.today() : '');
    const today = validDate(options.asOf) ? options.asOf : (validDate(adapterToday) ? adapterToday : new Date().toISOString().slice(0, 10));
    const current = monthOf(today);
    const adapterSelectedMonth = validMonth(options.selectedMonth) ? '' : (typeof adapters.selectedMonth === 'function' ? adapters.selectedMonth() : '');
    const selected = validMonth(options.selectedMonth) ? options.selectedMonth : (validMonth(adapterSelectedMonth) ? adapterSelectedMonth : current);
    const issues = [];
    const quality = validateState(state, today);
    quality.issues.forEach(x => issues.push(x));

    const transactions = Array.isArray(state.transactions) ? state.transactions : [];
    const categories = Array.isArray(state.categories) ? state.categories : [];
    const categoryMap = new Map(categories.map(x => [String(x && x.id || ''), x]));
    const sources = Array.isArray(state.incomeSources) ? state.incomeSources : [];
    const activeSources = sources.filter(x => x && x.status === 'active');
    const sourceMap = new Map(sources.filter(x => x && x.id).map(x => [String(x.id), x]));
    const validTx = [];

    transactions.forEach(tx => {
      if (!tx || typeof tx !== 'object') return;
      const amount = nonNegativeCents(tx.amountCents);
      if (amount === null || amount <= 0 || !validDate(tx.date) || !['income', 'expense', 'transfer'].includes(tx.type)) return;
      if (tx.date > today) return;
      validTx.push({ tx, amount, month: monthOf(tx.date) });
    });

    const checkingOpening = signedCents(state.settings && state.settings.opening && state.settings.opening.checking);
    const savingsOpening = signedCents(state.settings && state.settings.opening && state.settings.opening.savings);
    let checking = checkingOpening, savings = savingsOpening, cardDebt = 0;
    const actualByMonth = new Map();
    const ensureActual = month => {
      if (!actualByMonth.has(month)) actualByMonth.set(month, { income: 0, expense: 0, transfers: 0, net: 0, byCategory: Object.create(null), count: 0 });
      return actualByMonth.get(month);
    };
    validTx.forEach(({ tx, amount, month }) => {
      const row = ensureActual(month);
      row.count++;
      if (tx.type === 'income') {
        row.income += amount;
        if (tx.account === 'checking') checking += amount;
        if (tx.account === 'savings') savings += amount;
      } else if (tx.type === 'expense') {
        row.expense += amount;
        const category = String(tx.categoryId || 'outros');
        row.byCategory[category] = (row.byCategory[category] || 0) + amount;
        if (tx.account === 'checking') checking -= amount;
        if (tx.account === 'savings') savings -= amount;
      } else if (tx.type === 'transfer') {
        row.transfers += amount;
        if (tx.fromAccount === 'checking') checking -= amount;
        if (tx.fromAccount === 'savings') savings -= amount;
        if (tx.toAccount === 'checking') checking += amount;
        if (tx.toAccount === 'savings') savings += amount;
      }
      row.net = row.income - row.expense;
    });

    const goalRows = (Array.isArray(state.goals) ? state.goals : []).filter(x => x && x.active !== false).map(goal => ({
      id: goal.id || null, name: String(goal.name || goal.title || 'Meta sem nome'),
      savedCents: nonNegativeCents(goal.savedCents) || 0,
      targetCents: nonNegativeCents(goal.targetCents) || 0,
      priority: clamp(finite(goal.priority, 5), 1, 10)
    }));
    const protectedGoalNominal = goalRows.reduce((n, x) => n + x.savedCents, 0);
    const backedGoal = Math.min(protectedGoalNominal, Math.max(0, savings));
    const unbackedGoal = Math.max(0, protectedGoalNominal - backedGoal);
    if (unbackedGoal > 0) {
      const detail = 'As metas protegem ' + protectedGoalNominal + ' cêntimos, mas o saldo positivo do Cofre cobre apenas ' + backedGoal + '.';
      issue(issues, 'bad', 'goals_exceed_savings', 'vault', null, detail);
      issue(quality.issues, 'bad', 'goals_exceed_savings', 'vault', null, detail);
      quality.errorCount++;
      quality.status = 'needs-review';
      quality.score = clamp(quality.score - 7, 0, 100);
    }
    const reserveFloorRaw = typeof adapters.reserveFloor === 'function' ? adapters.reserveFloor() : 0;
    const reserveFloor = Math.max(0, nonNegativeCents(reserveFloorRaw) || 0);
    const liquidBeforeReserve = checking + Math.max(0, savings - backedGoal);
    const available = Math.max(0, liquidBeforeReserve - reserveFloor);

    const cards = Array.isArray(state.advancedFinance && state.advancedFinance.creditCards) ? state.advancedFinance.creditCards : [];
    cards.filter(card => card && card.active !== false).forEach(card => {
      if (typeof adapters.cardOutstanding === 'function') {
        const result = adapters.cardOutstanding(card);
        if (safeInteger(result) !== null && Number(result) >= 0) cardDebt += Number(result);
      }
    });
    const netWorthTracked = checking + savings - cardDebt;

    const historyMonths = monthSequence(shiftMonth(current, -24), 24);
    const historyRows = new Map(historyMonths.map(m => [m, emptyMonth(m)]));
    validTx.forEach(({ tx, amount, month }) => {
      const row = historyRows.get(month);
      if (!row) return;
      row.covered = true;
      row.records++;
      if (tx.type === 'income') row.income += amount;
      if (tx.type !== 'expense') {
        if (tx.type === 'transfer') row.transfers += amount;
        return;
      }
      row.expense += amount;
      const categoryId = String(tx.categoryId || 'outros');
      row.categoryExpense[categoryId] = (row.categoryExpense[categoryId] || 0) + amount;
      if (!isVariableExpense(tx)) return;
      row.economicVariable += amount;
      row.categoryVariable[categoryId] = (row.categoryVariable[categoryId] || 0) + amount;
      if (tx.account === 'checking' || tx.account === 'savings') row.cashVariable += amount;
      else if (String(tx.account || '').startsWith('credit:')) row.cardVariable += amount;
    });
    const history = historyMonths.map(m => historyRows.get(m));
    const coveredHistory = history.filter(x => x.covered);
    const cashSeries = history.map(x => ({ month: x.month, value: x.cashVariable, covered: x.covered }));
    const economicSeries = history.map(x => ({ month: x.month, value: x.economicVariable, covered: x.covered }));
    const categoryHistory = new Map();
    categories.forEach(category => {
      categoryHistory.set(String(category.id), history.map(x => ({
        month: x.month, value: Number(x.categoryVariable[String(category.id)] || 0), covered: x.covered
      })));
    });

    const sourceRows = [];
    const sourceReliability = new Map();
    const lookbackMonths = monthSequence(shiftMonth(current, -12), 12);
    activeSources.forEach(source => {
      const frequency = String(source.frequency || 'monthly');
      let expectedOccurrences = 0, matchedOccurrences = 0;
      const delays = [];
      if (frequency !== 'irregular' && typeof adapters.incomeOccurrences === 'function') {
        lookbackMonths.forEach(month => {
          const rows = adapters.incomeOccurrences(month);
          (Array.isArray(rows) ? rows : []).filter(x => x && x.sourceId === source.id && validDate(x.date) && x.date <= today).forEach(occurrence => {
            expectedOccurrences++;
            if (occurrence.paid) {
              matchedOccurrences++;
              if (occurrence.transaction && validDate(occurrence.transaction.date)) {
                const delay = dayDifference(occurrence.date, occurrence.transaction.date);
                if (delay !== null) delays.push(clamp(delay, -10, 45));
              }
            }
          });
        });
      }
      const reliability = expectedOccurrences ? clamp((matchedOccurrences + 4) / (expectedOccurrences + 5), 0.35, 1) : 0.85;
      const delayDays = delays.length >= 2 ? clamp(median(delays), -5, 20) : 0;
      let monthlyValue = typeof adapters.incomeMonthlyEquivalent === 'function'
        ? nonNegativeCents(adapters.incomeMonthlyEquivalent(source))
        : frequencyMonthlyValue(source);
      if (monthlyValue === null) monthlyValue = frequencyMonthlyValue(source);
      let irregular = null;
      if (frequency === 'irregular') {
        const points = lookbackMonths.map(month => ({
          month, covered: true,
          value: validTx.filter(item => item.tx.type === 'income' && item.tx.incomeSourceId === source.id && item.month === month).reduce((n, item) => n + item.amount, 0)
        }));
        const positiveMonths = points.filter(x => x.value > 0).length;
        irregular = robustEstimate(points, current, 0, 1);
        monthlyValue = positiveMonths >= 2 ? irregular.central : 0;
        if (positiveMonths < 2) issue(issues, 'warn', 'irregular_income_insufficient_history', 'income', source.id, 'A fonte irregular "' + (source.name || 'sem nome') + '" tem menos de dois meses com recebimentos confirmados; não foi fabricada uma média.');
      }
      sourceReliability.set(String(source.id), { reliability, delayDays, expectedOccurrences, matchedOccurrences });
      sourceRows.push({
        id: String(source.id || ''), name: String(source.name || 'Fonte sem nome'), frequency,
        monthlyExpectedCents: Math.max(0, monthlyValue || 0),
        reliability, expectedOccurrences, matchedOccurrences, delayDays,
        irregularConfidence: irregular ? irregular.confidence : null
      });
    });

    const sourceTotal = sourceRows.reduce((n, x) => n + x.monthlyExpectedCents, 0);
    const concentrationRows = sourceRows.map(x => ({ ...x, share: sourceTotal > 0 ? x.monthlyExpectedCents / sourceTotal : 0 })).sort((a, b) => b.monthlyExpectedCents - a.monthlyExpectedCents);
    const hhi = sourceTotal > 0 ? concentrationRows.reduce((n, x) => n + x.share * x.share, 0) : null;
    const effectiveSources = hhi && hhi > 0 ? 1 / hhi : 0;

    const sourceScheduleByMonth = new Map();
    const ensureIncomeMonth = month => {
      if (!sourceScheduleByMonth.has(month)) sourceScheduleByMonth.set(month, { central: 0, low: 0, high: 0, events: [], pending: 0 });
      return sourceScheduleByMonth.get(month);
    };
    if (typeof adapters.incomeOccurrences === 'function') {
      monthSequence(current, 13).forEach(month => {
        const rows = adapters.incomeOccurrences(month);
        (Array.isArray(rows) ? rows : []).forEach(occurrence => {
          if (!occurrence || occurrence.paid || nonNegativeCents(occurrence.amountCents) === null || Number(occurrence.amountCents) <= 0 || !validDate(occurrence.date)) return;
          const source = sourceReliability.get(String(occurrence.sourceId || ''));
          const delay = source ? source.delayDays : 0;
          let expectedDate = addDays(occurrence.date, delay);
          if (expectedDate < today) expectedDate = today;
          const targetMonth = monthOf(expectedDate);
          const item = ensureIncomeMonth(targetMonth);
          const amount = Number(occurrence.amountCents);
          const reliability = source ? source.reliability : 0.85;
          item.central += amount;
          item.low += roundCents(amount * reliability);
          item.high += amount;
          item.events.push({
            date: expectedDate, originalDate: occurrence.date, sourceId: occurrence.sourceId || null,
            title: String(occurrence.sourceName || 'Recebimento previsto'), amountCents: amount,
            reliability, delayDays: delay
          });
        });
      });
    } else if (activeSources.length) {
      sourceRows.filter(x => x.frequency !== 'irregular').forEach(source => {
        monthSequence(current, 12).forEach(month => {
          const row = ensureIncomeMonth(month);
          row.central += source.monthlyExpectedCents;
          row.low += roundCents(source.monthlyExpectedCents * source.reliability);
          row.high += source.monthlyExpectedCents;
        });
      });
    }

    if (!activeSources.length) {
      const salary = state.settings && state.settings.salary || {};
      const salaryAmount = nonNegativeCents(salary.amountCents) || 0;
      if (salaryAmount > 0) {
        monthSequence(current, 12).forEach((month, index) => {
          const day = clamp(Math.floor(finite(salary.payDay, 5)), 1, 31);
          const date = month + '-' + String(Math.min(day, daysInMonth(month))).padStart(2, '0');
          const alreadyPaid = index === 0 && validTx.some(x => x.tx.type === 'income' && x.tx.incomeKind === 'salary' && x.month === current);
          if (alreadyPaid) return;
          const expectedDate = date < today ? today : date;
          const row = ensureIncomeMonth(monthOf(expectedDate));
          row.central += salaryAmount;
          row.low += roundCents(salaryAmount * 0.85);
          row.high += salaryAmount;
          row.events.push({ date: expectedDate, title: 'Salário previsto', amountCents: salaryAmount, reliability: 0.85, sourceId: null });
        });
      }
    }

    sourceRows.filter(x => x.frequency === 'irregular' && x.monthlyExpectedCents > 0).forEach(source => {
      monthSequence(current, 12).forEach(month => {
        const row = ensureIncomeMonth(month);
        const base = source.monthlyExpectedCents;
        const uncertainty = source.irregularConfidence === 'high' ? 0.35 : source.irregularConfidence === 'moderate' ? 0.50 : 0.75;
        row.central += base;
        row.low += roundCents(base * (1 - uncertainty));
        row.high += roundCents(base * (1 + uncertainty));
      });
    });

    const pendingIncome = Array.isArray(state.pendingIncome) ? state.pendingIncome : [];
    pendingIncome.forEach(item => {
      if (!item || item.status !== 'pending' || !validDate(item.date)) return;
      const amount = nonNegativeCents(item.amountCents);
      if (amount === null || amount <= 0 || item.date < today) return;
      const month = monthOf(item.date);
      const row = ensureIncomeMonth(month);
      row.pending += amount;
      row.high += amount;
    });

    function collectCommitments(month) {
      const events = [], seen = new Set();
      function add(kind, id, date, amount, title, source, extra) {
        const value = nonNegativeCents(amount);
        if (!validDate(date) || value === null || value <= 0) return;
        const adjustedDate = date < today ? today : date;
        if (monthOf(adjustedDate) !== month) return;
        const key = String(kind) + '|' + String(id || normalizedText(title)) + '|' + date;
        if (seen.has(key)) return;
        seen.add(key);
        events.push({
          id: id == null ? null : String(id), kind: String(kind || 'commitment'),
          date: adjustedDate, originalDate: date, amountCents: value,
          title: String(title || 'Compromisso financeiro'), source: String(source || ''),
          categoryId: extra && extra.categoryId ? String(extra.categoryId) : null,
          account: extra && extra.account ? String(extra.account) : 'checking',
          overdue: date < today
        });
      }

      if (typeof adapters.projectedOccurrences === 'function') {
        const rows = adapters.projectedOccurrences(month);
        (Array.isArray(rows) ? rows : []).forEach(item => {
          if (!item || item.paid || item.skipped) return;
          add(item.kind || 'scheduled', item.key || item.id, item.date, item.amountCents, item.title, item.kind || 'planeamento', item);
        });
      }
      const annual = Array.isArray(state.annualObligations) ? state.annualObligations : [];
      annual.filter(x => x && x.active !== false && monthOf(x.dueDate) === month).forEach(item => {
        add('annual', item.id, item.dueDate, item.amountCents, item.name || item.title || 'Obrigação anual', 'obrigações anuais', item);
      });
      if (typeof adapters.utilityRows === 'function') {
        const rows = adapters.utilityRows(month);
        (Array.isArray(rows) ? rows : []).forEach(row => {
          const bill = row && row.bill || {};
          if (row && Number(row.currentRemainingCents) > 0) {
            add('utility', bill.id, row.currentDueDate || row.date, row.currentRemainingCents, bill.name || 'Conta doméstica', 'contas domésticas', { categoryId: bill.categoryId, account: bill.account });
          }
          if (month === current && Number(row && row.arrearsCents) > 0) {
            const expectedMonth = String(bill.arrearsExpectedMonth || current);
            if (expectedMonth === current) {
              add('utility-arrears', String(bill.id || bill.name) + ':' + current, row.oldestDueDate || row.currentDueDate || row.date, row.arrearsCents, 'Atrasados · ' + (bill.name || 'conta doméstica'), 'atrasados', { categoryId: bill.categoryId, account: bill.account });
            }
          }
        });
      }
      cards.filter(card => card && card.active !== false).forEach(card => {
        if (typeof adapters.invoice !== 'function') return;
        const invoice = adapters.invoice(card, month);
        if (invoice && Number(invoice.remaining) > 0) {
          add('card-invoice', invoice.key || (card.id + ':' + month), invoice.dueDate, invoice.remaining, 'Fatura · ' + (card.name || 'cartão'), 'cartão de crédito', { account: 'checking' });
        }
      });
      return events.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
    }

    const forecastMonths = monthSequence(current, 12);
    const forecastRows = [];
    const cashAvailableStart = available;
    let centralBalance = cashAvailableStart, lowerBalance = cashAvailableStart, upperBalance = cashAvailableStart;
    const essentialIds = Array.isArray(state.advancedFinance && state.advancedFinance.preferences && state.advancedFinance.preferences.essentialCategoryIds)
      ? state.advancedFinance.preferences.essentialCategoryIds.map(String) : [];
    const essentialsHistory = history.map(row => ({
      month: row.month, covered: row.covered,
      value: Object.entries(row.categoryVariable).reduce((n, pair) => n + (essentialIds.includes(pair[0]) ? Number(pair[1]) : 0), 0)
    }));
    const essentialEstimate = robustEstimate(essentialsHistory, current, 0, 1);
    const essentialMonthly = essentialEstimate.samples >= 2 ? essentialEstimate.central : null;
    const categoryForecast = Object.create(null);
    categories.forEach(category => {
      const id = String(category.id);
      const points = categoryHistory.get(id) || [];
      const estimate = robustEstimate(points, current, 0, 1);
      categoryForecast[id] = {
        id, name: String(category.name || id), monthlyCents: estimate.central,
        lowCents: estimate.low, highCents: estimate.high,
        confidence: estimate.confidence, samples: estimate.samples,
        trendPercent: estimate.trendPercent, seasonalFactor: estimate.seasonalFactor
      };
    });

    forecastMonths.forEach((month, index) => {
      const days = daysInMonth(month);
      const fraction = index === 0 ? clamp((days - Number(today.slice(8, 10)) + 1) / days, 0, 1) : 1;
      const cashVariable = robustEstimate(cashSeries, month, index, fraction);
      const economicVariable = robustEstimate(economicSeries, month, index, fraction);
      const income = ensureIncomeMonth(month);
      const commitments = collectCommitments(month);
      const fixedOutflow = commitments.reduce((n, x) => n + x.amountCents, 0);
      const variable = cashVariable.central;
      const net = income.central - fixedOutflow - variable;
      centralBalance += net;
      lowerBalance += income.low - fixedOutflow - cashVariable.high;
      upperBalance += income.high - fixedOutflow - cashVariable.low;
      const risk = lowerBalance < 0 ? 'critical'
        : essentialMonthly && lowerBalance < essentialMonthly * 0.25 ? 'warning'
        : (cashVariable.confidence === 'insufficient' || (index === 0 && quality.status === 'needs-review')) ? 'unknown'
        : 'safe';
      const commitmentsByKind = Object.create(null);
      commitments.forEach(item => {
        commitmentsByKind[item.kind] = (commitmentsByKind[item.kind] || 0) + item.amountCents;
      });
      forecastRows.push({
        month, label: month, income: income.central, incomeLow: income.low,
        incomeHigh: income.high, contingentIncome: income.pending,
        obligations: fixedOutflow, fixed: fixedOutflow,
        variable, variableLow: cashVariable.low, variableHigh: cashVariable.high,
        consumption: economicVariable.central, consumptionLow: economicVariable.low,
        consumptionHigh: economicVariable.high,
        cardConsumptionEstimate: Math.max(0, economicVariable.central - cashVariable.central),
        net, balance: centralBalance, lowerBalance, upperBalance,
        risk, confidence: cashVariable.confidence,
        historyMonths: cashVariable.samples,
        trendPercent: cashVariable.trendPercent,
        seasonalFactor: cashVariable.seasonalFactor,
        dispersionPercent: cashVariable.dispersion * 100,
        commitmentCount: commitments.length,
        commitmentItems: commitments,
        commitmentsByKind
      });
    });

    const selectedActual = actualByMonth.get(selected) || { income: 0, expense: 0, transfers: 0, net: 0, byCategory: Object.create(null), count: 0 };
    const budgetMap = state.budgets && state.budgets[selected] && typeof state.budgets[selected] === 'object' ? state.budgets[selected] : {};
    const elapsedDays = selected === current ? Number(today.slice(8, 10)) : daysInMonth(selected);
    const daysSelected = daysInMonth(selected);
    const budgetRows = categories.map(category => {
      const id = String(category.id);
      const limit = nonNegativeCents(budgetMap[id]) || 0;
      const actual = selectedActual.byCategory[id] || 0;
      const estimate = categoryForecast[id] || { monthlyCents: 0, lowCents: 0, highCents: 0 };
      const futureCommitments = forecastRows.find(x => x.month === selected)?.commitmentItems || [];
      const scheduledForCategory = futureCommitments.filter(x => x.categoryId === id).reduce((n, x) => n + x.amountCents, 0);
      const remainingFraction = selected === current ? clamp((daysSelected - elapsedDays) / daysSelected, 0, 1) : 0;
      const projected = actual + roundCents(estimate.monthlyCents * remainingFraction) + scheduledForCategory;
      return {
        id, name: String(category.name || id), limit, actual,
        projected, remaining: limit - projected,
        ratio: limit > 0 ? projected / limit : null,
        overrun: limit > 0 ? Math.max(0, projected - limit) : 0
      };
    }).filter(x => x.limit > 0).sort((a, b) => b.overrun - a.overrun);

    const activeBudget = budgetRows.reduce((n, x) => n + x.limit, 0);
    const actualBudgetSpend = budgetRows.reduce((n, x) => n + x.actual, 0);
    const monthlyIncomeExpected = sourceRows.reduce((n, x) => n + x.monthlyExpectedCents, 0) || (activeSources.length ? 0 : nonNegativeCents(state.settings && state.settings.salary && state.settings.salary.amountCents) || 0);
    const currentCommitments = forecastRows[0] ? forecastRows[0].obligations : 0;
    const commitmentRatio = monthlyIncomeExpected > 0 ? currentCommitments / monthlyIncomeExpected : null;
    const minimumLower = forecastRows.reduce((min, row) => Math.min(min, row.lowerBalance), cashAvailableStart);
    const shortfall = forecastRows.find(row => row.lowerBalance < 0) || null;
    const liquidity = {
      checkingCents: checking, savingsCents: savings, cardDebtCents: cardDebt,
      protectedGoalsCents: protectedGoalNominal, backedGoalsCents: backedGoal,
      unbackedGoalsCents: unbackedGoal, reserveFloorCents: reserveFloor,
      grossLiquidCents: checking + savings, liquidBeforeReserveCents: liquidBeforeReserve,
      availableCents: available, trackedNetWorthCents: netWorthTracked,
      essentialMonthlyCents: essentialMonthly,
      coverageMonths: essentialMonthly > 0 ? available / essentialMonthly : null,
      commitmentRatio, minimumConservativeBalanceCents: minimumLower,
      firstProjectedShortfallMonth: shortfall ? shortfall.month : null
    };
    const spending = {
      selectedMonth: selected,
      actualIncomeCents: selectedActual.income,
      actualExpenseCents: selectedActual.expense,
      actualNetCents: selectedActual.net,
      transferCents: selectedActual.transfers,
      variableHistoryMonths: coveredHistory.length,
      averageMonthlyVariableCents: cashSeries.filter(x => x.covered).length
        ? Math.round(cashSeries.filter(x => x.covered).reduce((n, x) => n + x.value, 0) / cashSeries.filter(x => x.covered).length) : null,
      categoryForecast, budgetRows, activeBudgetCents: activeBudget, actualBudgetSpendCents: actualBudgetSpend,
      categoryActualCents: selectedActual.byCategory
    };
    const commitmentsNow = collectCommitments(current);
    const dueSoon = commitmentsNow.filter(x => dayDifference(today, x.date) !== null && dayDifference(today, x.date) <= 30);
    const routines = {
      count: commitmentsNow.length, totalCents: commitmentsNow.reduce((n, x) => n + x.amountCents, 0),
      overdueCount: commitmentsNow.filter(x => x.overdue).length,
      dueSoonCount: dueSoon.length, dueSoonCents: dueSoon.reduce((n, x) => n + x.amountCents, 0),
      events: commitmentsNow
    };
    const income = {
      monthlyExpectedCents: monthlyIncomeExpected,
      activeSourceCount: activeSources.length,
      sources: sourceRows,
      concentration: concentrationRows,
      hhi, effectiveSourceCount: effectiveSources,
      topSourceShare: concentrationRows[0] ? concentrationRows[0].share : null,
      pendingUnconfirmedCents: pendingIncome.filter(x => x && x.status === 'pending' && monthOf(x.date) === current)
        .reduce((n, x) => n + (nonNegativeCents(x.amountCents) || 0), 0)
    };
    const goals = {
      rows: goalRows.map(x => ({
        ...x, progressPercent: x.targetCents > 0 ? Math.min(100, x.savedCents / x.targetCents * 100) : null,
        gapCents: Math.max(0, x.targetCents - x.savedCents)
      })),
      targetCents: goalRows.reduce((n, x) => n + x.targetCents, 0),
      savedCents: goalRows.reduce((n, x) => n + x.savedCents, 0),
      backedCents: backedGoal, unbackedCents: unbackedGoal
    };
    const riskSignals = [];
    if (shortfall) riskSignals.push({ level: 'critical', code: 'future_liquidity_shortfall', title: 'Possível falta de liquidez', detail: 'A trajectória conservadora fica negativa em ' + shortfall.month + '.', module: 'dashboard' });
    if (commitmentRatio !== null && commitmentRatio > 0.4) riskSignals.push({ level: commitmentRatio > 0.6 ? 'critical' : 'warning', code: 'high_commitment_ratio', title: 'Compromissos elevados', detail: 'Compromissos conhecidos equivalem a ' + (commitmentRatio * 100).toFixed(1) + '% da renda mensal prevista.', module: 'planning' });
    if (income.topSourceShare !== null && income.topSourceShare >= 0.65) riskSignals.push({ level: 'warning', code: 'income_concentration', title: 'Renda concentrada', detail: 'A principal fonte representa ' + (income.topSourceShare * 100).toFixed(1) + '% da renda mensal esperada.', module: 'income' });
    if (unbackedGoal > 0) riskSignals.push({ level: 'critical', code: 'unbacked_goals', title: 'Metas sem cobertura integral', detail: 'Parte do valor protegido pelas metas excede o saldo positivo do Cofre.', module: 'vault' });
    budgetRows.filter(x => x.overrun > 0).slice(0, 5).forEach(row => riskSignals.push({
      level: row.projected > row.limit * 1.15 ? 'critical' : 'warning',
      code: 'budget_overrun', title: 'Pressão no orçamento: ' + row.name,
      detail: 'A despesa projectada supera o limite em ' + row.overrun + ' cêntimos.', module: 'planning'
    }));
    if (quality.errorCount > 0) riskSignals.push({ level: 'critical', code: 'data_integrity_errors', title: 'Integridade dos dados requer revisão', detail: quality.errorCount + ' erro(s) bloqueiam a confiança de parte das avaliações.', module: 'settings' });
    if (quality.warningCount > 0) riskSignals.push({ level: 'warning', code: 'data_quality_warnings', title: 'Há dados incompletos ou ambíguos', detail: quality.warningCount + ' alerta(s) podem reduzir a precisão das análises.', module: 'settings' });
    if (coveredHistory.length < 6) riskSignals.push({ level: 'warning', code: 'limited_history', title: 'Histórico limitado', detail: 'Existem apenas ' + coveredHistory.length + ' mês(es) com actividade nos últimos 24 meses.', module: 'movements' });
    if (!activeSources.length && monthlyIncomeExpected <= 0) riskSignals.push({ level: 'warning', code: 'missing_income_base', title: 'Falta uma base de renda', detail: 'Sem fonte activa ou salário configurado, as previsões de entrada ficam incompletas.', module: 'income' });

    const moduleSignals = key => riskSignals.filter(x => x.module === key || key === 'dashboard');
    const modules = {
      dashboard: {
        relatedModules: RELATED_MODULES.dashboard, liquidity, income, spending, routines, forecast: forecastRows,
        quality, signals: moduleSignals('dashboard')
      },
      movements: {
        relatedModules: RELATED_MODULES.movements, actual: selectedActual, history,
        categories: selectedActual.byCategory, spending, cardConsumptionHistoryCents: history.reduce((n, x) => n + x.cardVariable, 0),
        liquidity, income, forecast: forecastRows, quality, signals: moduleSignals('movements')
      },
      planning: {
        relatedModules: RELATED_MODULES.planning, budgets: budgetRows, commitments: routines,
        forecast: forecastRows, income, liquidity, goals, quality, signals: moduleSignals('planning')
      },
      routines: {
        relatedModules: RELATED_MODULES.routines, calendar: routines.events,
        totalCents: routines.totalCents, dueSoonCount: routines.dueSoonCount,
        forecast: forecastRows, income, liquidity, quality, signals: moduleSignals('routines')
      },
      income: {
        relatedModules: RELATED_MODULES.income, income, sources: sourceRows, concentration: concentrationRows,
        expectedMonthlyCents: monthlyIncomeExpected, commitments: routines,
        liquidity, forecast: forecastRows, quality, signals: moduleSignals('income')
      },
      vault: {
        relatedModules: RELATED_MODULES.vault, liquidity, goals,
        essentialMonthlyCents: essentialMonthly, forecast: forecastRows,
        income, commitments: routines, quality, signals: moduleSignals('vault')
      },
      settings: {
        relatedModules: RELATED_MODULES.settings, quality,
        reserveFloorCents: reserveFloor, assumptions: {
          forecastHorizonMonths: 12, variableHistoryMonths: 24,
          robustEstimator: 'média ponderada com recência, limites MAD, tendência Theil–Sen e sazonalidade suavizada',
          transferPolicy: 'transferências internas não são receitas nem despesas operacionais',
          pendingIncomePolicy: 'entradas não confirmadas entram apenas na faixa favorável'
        },
        signals: moduleSignals('settings')
      }
    };

    return {
      engineVersion: VERSION, asOf: today, selectedMonth: selected,
      quality, liquidity, income, spending, routines, goals,
      forecast: {
        months: forecastRows, startingAvailableCents: cashAvailableStart,
        confidence: cashSeries.filter(x => x.covered).length >= 12 ? 'moderate' : cashSeries.filter(x => x.covered).length >= 6 ? 'limited' : 'low',
        historyMonths: coveredHistory.length, shortfallMonth: shortfall ? shortfall.month : null,
        minimumConservativeBalanceCents: minimumLower
      },
      riskSignals, modules,
      accounting: {
        currency: 'BRL', precision: 'integer cents',
        confirmedBalancePolicy: 'only valid transactions dated on or before asOf',
        transfersPolicy: 'internal transfers change account balances but are excluded from operating income and expense',
        cardPolicy: 'card purchases inform consumption; outstanding invoices are cash commitments; card purchases are not subtracted again from cash forecast'
      }
    };
  }

  function simulateScenario(snapshot, assumptions) {
    if (!snapshot || !snapshot.forecast || !Array.isArray(snapshot.forecast.months)) {
      return { valid: false, reason: 'A previsão partilhada ainda não está disponível.', months: [] };
    }
    const input = assumptions || {};
    const appliedAssumptions = {
      incomePercent: clamp(finite(input.incomePercent, 0), -100, 300),
      variablePercent: clamp(finite(input.variablePercent, 0), -100, 300),
      commitmentPercent: clamp(finite(input.commitmentPercent, 0), -100, 300)
    };
    const incomeChange = appliedAssumptions.incomePercent / 100;
    const variableChange = appliedAssumptions.variablePercent / 100;
    const fixedChange = appliedAssumptions.commitmentPercent / 100;
    const start = Number(snapshot.forecast.startingAvailableCents) || 0;
    let balance = start, lower = start, upper = start;
    const months = snapshot.forecast.months.map(row => {
      const income = roundCents(row.income * (1 + incomeChange));
      const variable = roundCents(row.variable * (1 + variableChange));
      const obligations = roundCents(row.obligations * (1 + fixedChange));
      const net = income - variable - obligations;
      balance += net;
      lower += roundCents(row.incomeLow * (1 + incomeChange)) - roundCents(row.variableHigh * (1 + variableChange)) - obligations;
      upper += roundCents(row.incomeHigh * (1 + incomeChange)) - roundCents(row.variableLow * (1 + variableChange)) - obligations;
      return { ...row, income, variable, obligations, net, balance, lowerBalance: lower, upperBalance: upper };
    });
    return {
      valid: true, assumptions: appliedAssumptions,
      months, endingBalanceCents: months.length ? months[months.length - 1].balance : start,
      minimumConservativeBalanceCents: months.reduce((min, x) => Math.min(min, x.lowerBalance), start),
      firstShortfallMonth: months.find(x => x.lowerBalance < 0)?.month || null
    };
  }

  function createLiveEngine(options) {
    const settings = options || {};
    const getState = typeof settings.getState === 'function' ? settings.getState : () => ({});
    const adapters = settings.adapters || {};
    let cached = null, dirty = true, revision = 0, lastReason = 'initial';
    const listeners = new Set();
    function getSnapshot() {
      if (!dirty && cached) return cached;
      cached = analyze(getState() || {}, adapters, {
        asOf: typeof adapters.today === 'function' ? adapters.today() : undefined,
        selectedMonth: typeof adapters.selectedMonth === 'function' ? adapters.selectedMonth() : undefined
      });
      dirty = false;
      return cached;
    }
    function invalidate(reason) {
      dirty = true;
      revision++;
      lastReason = String(reason || 'state-change');
      return revision;
    }
    function refresh(reason) {
      invalidate(reason || 'refresh');
      const snapshot = getSnapshot();
      listeners.forEach(listener => {
        try { listener(snapshot, { revision, reason: lastReason }); }
        catch (error) { console.error('[Financial Engine] Listener failed:', error); }
      });
      return snapshot;
    }
    function moduleContext(name) {
      const snapshot = getSnapshot();
      return snapshot.modules[String(name || '')] || null;
    }
    function subscribe(listener, immediate) {
      if (typeof listener !== 'function') throw new TypeError('O observador do motor financeiro precisa ser uma função.');
      listeners.add(listener);
      if (immediate) {
        try { listener(getSnapshot(), { revision, reason: 'subscribe' }); }
        catch (error) { console.error('[Financial Engine] Initial listener failed:', error); }
      }
      return () => listeners.delete(listener);
    }
    return Object.freeze({
      version: VERSION,
      getSnapshot, moduleContext, subscribe, invalidate, refresh,
      simulateScenario: (assumptions) => simulateScenario(getSnapshot(), assumptions),
      get revision() { return revision; },
      get lastReason() { return lastReason; }
    });
  }

  return Object.freeze({
    VERSION, analyze, validateState, robustEstimate,
    createLiveEngine, simulateScenario,
    shiftMonth, validDate, validMonth
  });
});