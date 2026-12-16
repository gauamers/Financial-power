import { createEmptyState } from "../core/financial-state.js";
import { normalizeFinancialWorkspace } from "../operations/financial-workspace.js";
import { createIncomeSource } from "../planning/income.js";

const firstArray = (...values) => values.find(Array.isArray) ?? [];
const objectOrEmpty = value => value && typeof value === "object" && !Array.isArray(value) ? value : {};
const centsFrom = (record, centKeys, amountKeys, fallback = 0) => {
  for (const key of centKeys) if (Number.isSafeInteger(record?.[key])) return record[key];
  for (const key of amountKeys) {
    const value = Number(record?.[key]);
    if (Number.isFinite(value)) return Math.round(value * 100);
  }
  return fallback;
};
const stableId = (value, fallback) => String(value?.id ?? value?.uid ?? fallback);
const validISODate = value => {
  const date = String(value ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(date + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : null;
};

function mapLegacyAccounts(source, state, advanced) {
  const raw = firstArray(source.accounts, source.contas);
  if (raw.length) {
    state.accounts = raw.map((account, index) => ({
      id: String(account.id ?? account.uid ?? "legacy-account-" + index),
      name: String(account.name ?? account.nome ?? "Conta " + (index + 1)),
      type: ["cash", "bank", "savings", "reserve", "credit", "investment", "other"].includes(account.type) ? account.type : "other",
      openingBalanceCents: centsFrom(account, ["openingBalanceCents", "balanceCents"], ["balance", "saldo"]),
      currency: account.currency ?? "BRL",
      archivedAt: account.archivedAt ?? null,
      createdAt: account.createdAt ?? new Date().toISOString()
    }));
  } else {
    const opening = objectOrEmpty(source.settings?.opening);
    state.accounts = [
      { id: "checking", name: "Conta principal", type: "bank", openingBalanceCents: centsFrom(opening, ["checking"], []), currency: "BRL", archivedAt: null },
      { id: "savings", name: "Cofrinho", type: "savings", openingBalanceCents: centsFrom(opening, ["savings"], []), currency: "BRL", archivedAt: null }
    ];
  }
  const used = new Set(state.accounts.map(account => account.id));
  for (const [index, card] of firstArray(advanced.v17?.creditCards, advanced.v16?.creditCards, advanced.creditCards, source.creditCards, source.cards).entries()) {
    const oldAccountId = "credit:" + String(card.id ?? "legacy-card-" + index);
    if (!used.has(oldAccountId)) {
      state.accounts.push({
        id: oldAccountId, name: String(card.name ?? card.nome ?? "Cartão " + (index + 1)),
        type: "credit", openingBalanceCents: 0, currency: "BRL", archivedAt: null
      });
      used.add(oldAccountId);
    }
  }
  const accountAliases = new Map([
    ["checking", state.accounts.find(a => a.id === "checking")?.id ?? state.accounts[0].id],
    ["main", state.accounts.find(a => a.id === "checking")?.id ?? state.accounts[0].id],
    ["principal", state.accounts.find(a => a.id === "checking")?.id ?? state.accounts[0].id],
    ["savings", state.accounts.find(a => a.id === "savings")?.id ?? state.accounts[0].id],
    ["reserve", state.accounts.find(a => a.id === "savings")?.id ?? state.accounts[0].id]
  ]);
  return value => {
    const key = String(value ?? state.accounts[0].id);
    if (accountAliases.has(key)) return accountAliases.get(key);
    if (key.startsWith("credit:")) return used.has(key) ? key : null;
    return used.has(key) ? key : null;
  };
}

function mapLegacyUtilityBills(rows) {
  return rows.map((item,index)=>{
    const dueDate=validISODate(item.dueDate??item.dueAt??item.date);
    const amountCents=centsFrom(item,["actualAmountCents","amountCents","valueCents"],["actualAmount","amount","total","value"]);
    const payments=firstArray(item.payments,item.paymentHistory).map((payment,paymentIndex)=>({
      ...payment,id:stableId(payment,"legacy-bill-payment-"+index+"-"+paymentIndex),
      transactionId:payment.transactionId??payment.transaction_id??null,
      amountCents:centsFrom(payment,["amountCents","valueCents"],["amount","value"]),
      date:validISODate(payment.date??payment.paidAt)??payment.date??payment.paidAt??null
    }));
    const paidCents=payments.filter(payment=>payment.status!=="reversed").reduce((total,payment)=>total+payment.amountCents,0);
    return {
      ...item,id:stableId(item,"legacy-utility-bill-"+index),
      provider:String(item.provider??item.vendor??item.company??item.name??"Fornecedor não identificado"),
      utility:["water","electricity","gas","internet","phone","rent","other"].includes(item.utility)?item.utility:"other",
      referenceMonth:String(item.referenceMonth??item.month??dueDate?.slice(0,7)??""),
      amountCents,actualAmountCents:amountCents,dueDate,
      payments,paidCents,
      remainingCents:Number.isSafeInteger(item.remainingCents)?Math.max(0,item.remainingCents):Math.max(0,amountCents-paidCents),
      status:item.status==="paid"||paidCents>=amountCents&&amountCents>0?"paid":item.status==="rolled-over"?"rolled-over":item.status==="overdue"?"overdue":paidCents>0?"partial":"open",
      legacySource:item
    };
  });
}

function mapLegacyInventoryBatches(rows) {
  return rows.map((item,index)=>{
    const quantity=Number(item.quantityReceived??item.receivedQuantity??item.quantity??item.stock??0);
    const remaining=Number(item.quantityRemaining??item.remainingQuantity??item.remaining??item.quantity??item.stock??0);
    return {
      ...item,id:stableId(item,"legacy-inventory-batch-"+index),
      productId:String(item.productId??item.product_id??item.sku??"legacy-product-"+index),
      productName:String(item.productName??item.product??item.name??"Produto legado"),
      batchCode:String(item.batchCode??item.lotCode??item.lot??"LEGACY-"+(index+1)),
      quantityReceived:Number.isFinite(quantity)&&quantity>=0?quantity:0,
      quantityRemaining:Number.isFinite(remaining)&&remaining>=0?remaining:0,
      unit:String(item.unit??"un"),
      receivedDate:validISODate(item.receivedDate??item.receivedAt??item.purchaseDate),
      expiryDate:validISODate(item.expiryDate??item.expirationDate??item.validUntil??item.bestBefore),
      unitCostCents:centsFrom(item,["unitCostCents","unitPriceCents"],["unitCost","unitPrice","cost"]),
      legacySource:item
    };
  });
}

function mapLegacyMeterReadings(rows) {
  return rows.map((item,index)=>{
    const readingValue=Number(item.readingValue??item.currentReading??item.current??item.value);
    const previousRaw=item.previousReadingValue??item.previousReading??item.previous;
    const previousReadingValue=previousRaw===null||previousRaw===undefined||previousRaw===""?null:Number(previousRaw);
    const readingDate=validISODate(item.readingDate??item.readAt??item.date);
    const consumption=Number.isFinite(Number(item.consumption))?Number(item.consumption):
      previousReadingValue!==null&&Number.isFinite(readingValue)?readingValue-previousReadingValue:null;
    return {
      ...item,id:stableId(item,"legacy-meter-reading-"+index),
      utility:["water","electricity","gas"].includes(item.utility)?item.utility:"water",
      meterId:String(item.meterId??item.meter??"legacy-main"),
      readingValue:Number.isFinite(readingValue)&&readingValue>=0?readingValue:null,
      previousReadingValue:Number.isFinite(previousReadingValue)?previousReadingValue:null,
      readingDate:readingDate??item.readingDate??item.readAt??item.date??null,
      consumption:consumption!==null&&consumption>=0?consumption:null,
      unit:String(item.unit??(item.utility==="electricity"?"kWh":"m³")),
      legacySource:item
    };
  });
}

function mapLegacyTransactions(source, accountIdFor) {
  const rows = firstArray(source.transactions, source.movimentacoes, source.transacoes, source.ledger);
  const transactions = [];
  const skipped = [];
  const seen = new Set();
  for (const [index, row] of rows.entries()) {
    const kind = String(row.type ?? row.tipo ?? "").toLowerCase();
    const type = ({
      entrada: "income", receita: "income", income: "income",
      saida: "expense", despesa: "expense", expense: "expense",
      transferencia: "transfer", transfer: "transfer"
    })[kind];
    const rawAccount = row.accountId ?? row.account_id ?? row.contaId ?? row.account ?? row.fromAccount;
    const accountId = accountIdFor(rawAccount);
    const destinationAccountId = type === "transfer"
      ? accountIdFor(row.destinationAccountId ?? row.contaDestinoId ?? row.toAccount) : null;
    const amountCents = centsFrom(row, ["amountCents", "valueCents"], ["amount", "valor"]);
    const date = validISODate(row.date ?? row.data);
    const id = String(row.id ?? "legacy-tx-" + index);
    const valid = type && accountId && date && Number.isSafeInteger(amountCents) && amountCents > 0 &&
      (type !== "transfer" || (destinationAccountId && destinationAccountId !== accountId)) && !seen.has(id);
    if (!valid) {
      skipped.push({ index, id, reason: !type ? "tipo não reconhecido" : !accountId ? "conta não reconhecida" : !date ? "data inválida" : "valor, transferência ou identificador inválido" });
      continue;
    }
    seen.add(id);
    transactions.push({
      ...row, id, type,
      status: ["pending", "pendente"].includes(row.status) ? "pending" :
        ["cancelled", "cancelada"].includes(row.status) ? "cancelled" : "confirmed",
      amountCents, date, accountId, destinationAccountId,
      cardId: row.cardId ?? (String(rawAccount ?? "").startsWith("credit:") ? String(rawAccount).slice(7) : null),
      cardPayment: row.cardPayment === true, goalId: row.goalId ?? null,
      recurrenceRuleId: row.recurrenceRuleId ?? null, shoppingItemId: row.shoppingItemId ?? null,
      projectId: row.projectId ?? null, assetId: row.assetId ?? null, utilityBillId: row.utilityBillId ?? null,
      description: String(row.description ?? row.descricao ?? "Importado do legado"),
      categoryId: row.categoryId ?? row.categoriaId ?? null,
      createdAt: row.createdAt ?? new Date().toISOString(),
      legacySource: {
        account: rawAccount ?? null, fromAccount: row.fromAccount ?? null, toAccount: row.toAccount ?? null,
        source: row.source ?? null, note: row.note ?? null, subcategory: row.subcategory ?? null,
        installmentCount: row.installmentCount ?? null
      }
    });
  }
  return { transactions, skipped, total: rows.length };
}

function mapBudgets(source) {
  if (Array.isArray(source.budgets)) return source.budgets;
  const matrix = objectOrEmpty(source.budgets);
  const result = [];
  for (const [month, categories] of Object.entries(matrix)) {
    for (const [categoryId, amount] of Object.entries(objectOrEmpty(categories))) {
      const limitCents = Number.isSafeInteger(amount) ? amount : Math.round(Number(amount) * 100);
      if (Number.isSafeInteger(limitCents) && limitCents > 0) {
        result.push({
          id: "legacy-budget-" + month + "-" + categoryId, name: "Orçamento · " + categoryId,
          categoryId, limitCents, month, active: true, legacyKey: month + "/" + categoryId
        });
      }
    }
  }
  return result;
}

export function previewLegacyImport(legacy) {
  if (!legacy || typeof legacy !== "object" || Array.isArray(legacy)) throw new TypeError("Arquivo legado inválido.");
  const state = createEmptyState();
  const source = legacy.state && typeof legacy.state === "object" ? legacy.state :
    legacy.data && typeof legacy.data === "object" ? legacy.data : legacy;
  const advanced = objectOrEmpty(source.advancedFinance);
  const version = source.schemaVersion ?? source.version ?? legacy.schemaVersion ?? legacy.version ?? "unknown";
  const accountIdFor = mapLegacyAccounts(source, state, advanced);
  const txResult = mapLegacyTransactions(source, accountIdFor);

  state.transactions = txResult.transactions;
  state.incomeSources = firstArray(source.incomeSources, source.incomeProfiles);
  const legacySalary = objectOrEmpty(source.settings?.salary);
  if (!state.incomeSources.length && centsFrom(legacySalary, ["amountCents"], ["amount", "value"]) > 0) {
    state.incomeSources = [createIncomeSource({
      id: "legacy-salary-source",
      name: String(legacySalary.label ?? "Salário"),
      kind: "employment",
      frequency: "monthly",
      expectedAmountCents: centsFrom(legacySalary, ["amountCents"], ["amount", "value"]),
      expectedDay: Math.min(31, Math.max(1, Number(legacySalary.payDay ?? 5))),
      active: true,
      notes: "Fonte convertida do perfil salarial V16.3."
    })];
  }
  state.auditLog = firstArray(legacy.auditHistory, source.auditHistory);
  state.incomeOccurrences = firstArray(source.pendingIncome, source.incomeOccurrences).map((item, index) => ({
    ...item, id: stableId(item, "legacy-receipt-" + index), sourceId: item.sourceId ?? null,
    notes: String(item.notes ?? item.note ?? item.source ?? "Entrada avulsa"),
    expectedDate: validISODate(item.expectedDate ?? item.date) ?? item.expectedDate ?? item.date ?? null,
    amountCents: centsFrom(item, ["amountCents"], ["amount", "value"]),
    status: item.status === "reviewed" || item.status === "received" ? "received" : "pending"
  }));
  state.commitments = firstArray(source.plannedPayments, source.commitments).map((item, index) => ({
    ...item, id: stableId(item, "legacy-commitment-" + index),
    name: String(item.name ?? item.title ?? item.description ?? "Compromisso"),
    amountCents: centsFrom(item, ["amountCents"], ["amount", "value"]),
    dueDate: validISODate(item.dueDate ?? item.date) ?? item.dueDate ?? item.date,
    status: item.status === "paid" || item.paid === true ? "paid" : item.status === "cancelled" ? "cancelled" : "open"
  }));
  state.recurrenceRules = firstArray(source.recurrenceRules, source.recurring);
  state.creditCards = firstArray(advanced.v17?.creditCards, advanced.v16?.creditCards, advanced.creditCards, advanced.v11?.creditCards, source.creditCards, source.cards).map((card, index) => {
    const id = String(card.id ?? "legacy-card-" + index);
    return {
      id, name: String(card.name ?? card.nome ?? "Cartão " + (index + 1)), accountId: "credit:" + id,
      limitCents: centsFrom(card, ["limitCents"], ["limit", "limite"], 1),
      closingDay: Math.min(31, Math.max(1, Number(card.closingDay ?? card.diaFechamento ?? 1))),
      dueDay: Math.min(31, Math.max(1, Number(card.dueDay ?? card.diaVencimento ?? 10))),
      active: card.active !== false, issuer: card.issuer ?? null,
      purpose: card.purpose ?? "mixed", primary: card.primary === true,
      revolvingMonthlyPercent: Number(card.revolvingMonthlyPercent ?? card.rotatingMonthlyPercent ?? card.interestMonthlyPercent ?? 0),
      lateFeeCents: centsFrom(card, ["lateFeeCents","latePenaltyCents"], ["lateFee","latePenalty"]),
      legacySource: card
    };
  });
  state.assets = firstArray(advanced.v17?.assets, advanced.v16?.assets, advanced.assets, advanced.v12?.assets, source.assets, source.patrimony).map((item, index) => ({
    ...item, id: stableId(item, "legacy-asset-" + index), name: String(item.name ?? item.title ?? "Activo"),
    acquiredAt: validISODate(item.acquiredAt ?? item.date) ?? "1970-01-01",
    acquisitionValueCents: centsFrom(item, ["acquisitionValueCents"], ["acquisitionValue", "value"], 1),
    currentValueCents: centsFrom(item, ["currentValueCents"], ["currentValue", "value"], 1)
  }));
  state.budgets = mapBudgets(source);
  state.shoppingLists = firstArray(source.shoppingLists, source.shoppingQueue);
  state.goals = firstArray(source.goals).map((goal, index) => {
    const reserveAccountId = "legacy-goal-reserve-" + index;
    state.accounts.push({
      id: reserveAccountId, name: "Reserva · " + (goal.name ?? goal.title ?? index + 1),
      type: "reserve", openingBalanceCents: 0, currency: "BRL", archivedAt: null
    });
    return {
      ...goal, id: stableId(goal, "legacy-goal-" + index),
      name: String(goal.name ?? goal.title ?? "Meta " + (index + 1)),
      targetCents: centsFrom(goal, ["targetCents"], ["target", "value"], 1),
      reserveAccountId, deadline: validISODate(goal.deadline) ?? null,
      active: goal.active !== false, priority: Math.min(10, Math.max(1, Number(goal.priority) || Math.min(10, index + 1)))
    };
  });
  state.projects = firstArray(source.projects, advanced.projects).map((item, index) => ({
    ...item, id: stableId(item, "legacy-project-" + index),
    name: String(item.name ?? item.title ?? "Projecto " + (index + 1)),
    budgetCents: centsFrom(item, ["budgetCents"], ["budget", "amount"], 1),
    startDate: validISODate(item.startDate ?? item.date) ?? "1970-01-01",
    targetDate: validISODate(item.targetDate) ?? null
  }));
  state.protectionPlans = firstArray(advanced.protectionPlans, advanced.v12?.protectionPlans, source.protectionPlans, source.protection).map((item, index) => {
    let reserveAccountId = accountIdFor(item.reserveAccountId);
    if (!reserveAccountId) {
      reserveAccountId = "legacy-protection-reserve-" + index;
      state.accounts.push({
        id: reserveAccountId, name: "Reserva de protecção " + (index + 1),
        type: "reserve", openingBalanceCents: 0, currency: "BRL", archivedAt: null
      });
    }
    return {
      ...item, id: stableId(item, "legacy-protection-" + index),
      name: String(item.name ?? item.title ?? "Protecção " + (index + 1)),
      targetCents: centsFrom(item, ["targetCents"], ["target", "value"], 1),
      reserveAccountId, monthlyEssentialCents: centsFrom(item, ["monthlyEssentialCents"], ["monthlyEssential"], 0) || null,
      active: item.active !== false
    };
  });
  const legacySafety = objectOrEmpty(source.settings?.incomeSafety);
  if (legacySafety.reserveCents > 0 || legacySafety.essentialCents > 0) {
    const reserveAccountId = accountIdFor("savings") ?? state.accounts[0].id;
    state.protectionPlans.push({
      id: "legacy-income-safety",
      name: "Protecção de renda importada",
      kind: "income-shock",
      targetCents: Math.max(1, centsFrom(legacySafety, ["essentialCents"], ["essential"], 1) * 3),
      reserveAccountId,
      monthlyEssentialCents: centsFrom(legacySafety, ["essentialCents"], ["essential"], 0) || null,
      active: true,
      legacySource: legacySafety
    });

  }

  const workspace = normalizeFinancialWorkspace({
    categories: firstArray(source.categories),
    pendingReceipts: firstArray(source.pendingIncome),
    subscriptions: firstArray(source.subscriptions), routines: firstArray(source.routines),
    scheduleSkips: objectOrEmpty(source.scheduleSkips), annualObligations: firstArray(source.annualObligations),
    marketProducts: firstArray(source.marketProducts), marketCart: firstArray(source.marketCart),
    marketHistory: firstArray(source.marketHistory),
    purchasePlans: firstArray(advanced.purchasePlans), purchaseWishlist: firstArray(advanced.purchaseWishlist),
    subscriptionAudit: objectOrEmpty(advanced.subscriptionAudit), educationCases: firstArray(advanced.educationCases),
    scenarios: firstArray(advanced.scenarios), sharedExpenses: firstArray(advanced.sharedExpenses),
    expenseMeta: objectOrEmpty(advanced.expenseMeta), envelopes: firstArray(advanced.envelopes),
    projects: firstArray(advanced.projects), familyObligations: firstArray(advanced.familyObligations),
    reviewLogs: firstArray(advanced.reviewLogs), recoverySteps: firstArray(advanced.recoverySteps),
    jobOffers: firstArray(advanced.jobOffers), incomeDelays: firstArray(advanced.incomeDelays),
    serviceRecords: firstArray(advanced.serviceRecords), goalLayers: objectOrEmpty(advanced.goalLayers),
    reserveTargets: objectOrEmpty(advanced.reserveTargets), incomeProfiles: objectOrEmpty(advanced.incomeProfiles),
    budgetScenarioAssumptions: objectOrEmpty(advanced.budgetScenarioAssumptions),
    preferences: objectOrEmpty(advanced.preferences), alertRules: objectOrEmpty(advanced.alertRules),
    customReminders: firstArray(advanced.customReminders), creditCards: state.creditCards,
    utilityBills: mapLegacyUtilityBills(firstArray(advanced.v17?.utilityBills, advanced.v16?.utilityBills, advanced.utilityBills, advanced.v11?.utilityBills, source.utilityBills)),
    meterReadings: mapLegacyMeterReadings(firstArray(advanced.v17?.meterReadings, advanced.v16?.meterReadings, advanced.v12?.meterReadings, advanced.meterReadings, source.meterReadings)),
    liabilities: firstArray(advanced.v12?.liabilities, advanced.liabilities),
    monthClosures: firstArray(advanced.v12?.monthClosures, advanced.monthClosures),
    priceHistory: firstArray(advanced.v14?.priceHistory, advanced.priceHistory),
    priceCorrections: firstArray(advanced.v14?.priceCorrections, advanced.priceCorrections),
    productStock: firstArray(advanced.v14?.productStock, advanced.productStock),
    inventoryBatches: mapLegacyInventoryBatches(firstArray(advanced.v17?.inventoryBatches, advanced.v16?.inventoryBatches, advanced.inventoryBatches, source.inventoryBatches)),
    shoppingQueue: firstArray(advanced.v14?.shoppingQueue, advanced.shoppingQueue),
    impulseQueue: firstArray(advanced.v14?.impulseQueue, advanced.impulseQueue),
    budgetModes: { ...objectOrEmpty(advanced.modes), ...objectOrEmpty(advanced.budgetModes), ...objectOrEmpty(advanced.v15?.budgetModes) },
    retentionArchive: objectOrEmpty(advanced.v15?.retentionArchive ?? advanced.retentionArchive),
    settings: objectOrEmpty(advanced.v12?.settings),
    legacySettings: objectOrEmpty(source.settings),
    legacyBudgetMatrix: objectOrEmpty(source.budgets),
    sourceMetadata: {
      importedFrom: "Porquinho V16.3", sourceSchemaVersion: version,
      importedAt: new Date().toISOString(), preservedRaw: true,
      unmappedKeys: [...Object.keys(advanced).filter(key => ![
        "purchasePlans","purchaseWishlist","subscriptionAudit","educationCases","scenarios",
        "sharedExpenses","expenseMeta","envelopes","projects","familyObligations","reviewLogs",
        "recoverySteps","jobOffers","incomeDelays","serviceRecords","goalLayers","reserveTargets",
        "incomeProfiles","budgetScenarioAssumptions","preferences","alertRules","customReminders",
        "creditCards","utilityBills","meterReadings","assets","liabilities","monthClosures",
        "v11","v12","v14","v15","v16","v17","modes","inventoryBatches"
      ].includes(key)), ...Object.keys(source).filter(key => ![
        "schemaVersion","version","createdAt","updatedAt","settings","incomeSources","categories",
        "transactions","pendingIncome","incomeOccurrences","budgets","plannedPayments","commitments",
        "goals","subscriptions","routines","scheduleSkips","marketProducts","marketCart","marketHistory",
        "annualObligations","advancedFinance","auditHistory","backupHistory","localUndoHistory",
        "metadata","app","applicationVersion","backupFormatVersion","exportedAt","data","state",
        "contas","movimentacoes","transacoes","ledger","incomeProfiles","recurring","creditCards","cards",
        "accounts","purchaseWishlist","protectionPlans","protection"
      ].includes(key)).map(key => "source." + key)]
    },
    legacySource: legacy
  });
  state.financialWorkspace = workspace;
  state.metadata = {
    ...state.metadata, importedAt: new Date().toISOString(), legacySchema: version,
    legacyImportCounts: {
      transactions: state.transactions.length, skippedTransactions: txResult.skipped.length,
      originalTransactions: txResult.total, categories: workspace.categories.length,
      subscriptions: workspace.subscriptions.length, routines: workspace.routines.length,
      annualObligations: workspace.annualObligations.length, purchasePlans: workspace.purchasePlans.length,
      sharedExpenses: workspace.sharedExpenses.length, jobOffers: workspace.jobOffers.length,
      incomeDelays: workspace.incomeDelays.length, services: workspace.serviceRecords.length,
      utilityBills: workspace.utilityBills.length, meterReadings: workspace.meterReadings.length,
      liabilities: workspace.liabilities.length, priceHistory: workspace.priceHistory.length,
      stockItems: workspace.productStock.length
    }
  };
  const issues = [];
  if (txResult.skipped.length) {
    issues.push({
      severity: "warning", code: "transactions-not-normalized",
      message: txResult.skipped.length + " movimentações não foram normalizadas. O payload integral de origem foi preservado.",
      items: txResult.skipped
    });
  }
  if (workspace.sourceMetadata.unmappedKeys.length) {
    issues.push({
      severity: "info", code: "advanced-keys-preserved",
      message: "Algumas chaves avançadas aguardam mapeamento individual; todas permanecem na cópia integral de origem.",
      items: workspace.sourceMetadata.unmappedKeys
    });
  }
  return {
    state,
    summary: {
      accounts: state.accounts.length, transactions: state.transactions.length,
      commitments: state.commitments.length, goals: state.goals.length,
      projects: state.projects.length, creditCards: state.creditCards.length,
      workspaceCollections: Object.fromEntries(
        Object.keys(workspace).filter(key => Array.isArray(workspace[key])).map(key => [key, workspace[key].length])
      )
    },
    issues
  };
}

export function validateLegacyImport(preview) {
  if (!preview?.state || preview.state.schemaVersion !== 4 ||
      !Array.isArray(preview.state.accounts) || !Array.isArray(preview.state.transactions)) {
    throw new Error("Prévia de importação legada inválida.");
  }
  return preview.state;
}
