export const WORKSPACE_ARRAYS = Object.freeze([
  "categories", "pendingReceipts", "subscriptions", "routines", "annualObligations",
  "marketProducts", "marketCart", "marketHistory", "purchasePlans", "purchaseWishlist",
  "educationCases", "scenarios", "sharedExpenses", "envelopes", "familyObligations",
  "reviewLogs", "recoverySteps", "jobOffers", "incomeDelays", "serviceRecords",
  "customReminders", "utilityBills", "meterReadings", "liabilities", "monthClosures",
  "priceHistory", "priceCorrections", "productStock", "inventoryBatches", "shoppingQueue", "impulseQueue", "reservePlans", "budgetProfiles", "alertProfiles", "analysisReviews", "protectionScenarios", "financialClosures"
,
  "personalProfiles",
  "balanceCheckIns",
  "monthlyPlans",
  "dailyReviews",
  "forecastAssumptions",
  "riskAssessments",
  "spendingPatterns",
  "intelligenceAlerts",
  "reimbursements",
  "cashAdjustments",
  "transactionReceipts",
  "sharedSettlements",
  "cashReconciliations",
  "oneOffIncome",
  "saleRecords",
  "refundRecords",
  "giftRecords",
  "incomeAllocationPlans",
  "employmentProfiles",
  "jobApplications",
  "workSchedules",
  "payslipRecords",
  "emergencyFundReviews",
  "essentialExpensePlans",
  "emergencyBudgets",
  "emergencyChecklists",
  "categoryBudgets",
  "budgetReviews",
  "adaptiveLimits",
  "weeklyAllowance",
  "housingContracts",
  "homeMaintenance",
  "publicFees",
  "subscriptionReviews",
  "contractRenewals",
  "weeklyHabits",
  "routineExceptions",
  "schoolDeadlines",
  "paymentAlerts",
  "appointmentCalendar",
  "documentExpiries",
  "workCalendarEntries",
  "warrantyReturns",
  "reserveContributions",
  "emergencyReservePlans",
  "reserveAllocations",
  "withdrawalPlans",
  "reserveReviews",
  "goalRoadmaps",
  "goalMilestones",
  "projectPlans",
  "courseTracker",
  "certificateRecords",
  "assetRegister",
  "assetValuations",
  "debtPayments",
  "financingComparisons",
  "documentIndex",
  "backupRegister",
  "dataIntegrityReviews",
  "financialRules",
  "lifeAdminChecklist",
  "upcomingExpenseRegister",
  "decisionComparisons",
  "riskSignalChecklists",
  "cashPositionChecks",
  "unresolvedMovements",
  "sideGigCatalogue",
  "incomeEvidenceChecklist",
  "interviewPreparation",
  "employmentConditions",
  "contingencyPlans",
  "assistanceProgramResearch",
  "savingRules",
  "weeklyBudgetPlans",
  "householdProviders",
  "billNegotiations",
  "annualRenewalTracker",
  "cancellationTracker",
  "schoolCalendarItems",
  "officialDeadlineTracker",
  "productComparisons",
  "purchaseDecisionChecklist",
  "reserveLayers",
  "withdrawalCriteria",
  "goalActionPlans",
  "learningRoadmaps",
  "creditOfferComparisons",
  "assetMaintenancePlans",
  "archiveIndex",
  "privacyReviewChecklist",
  "annualExpenseMap",
  "personalSpendingLimits",
  "balanceAuditSchedule",
  "monthlyDecisionLog",
  "categorySeasonalityReviews",
  "expenseAnomalyCases",
  "recurringLeakAudits",
  "personalPriceInflation",
  "incomeConcentrationReviews",
  "commitmentRatioReviews",
  "savingCapacityStudies",
  "financialExperiments",
  "cashWithdrawalRegister",
  "cashDepositRegister",
  "statementImportRegister",
  "cashClosingSheets",
  "transferEvidenceLog",
  "bankFeeRegister",
  "chargebackCases",
  "splitPaymentAudits",
  "transactionDisputes",
  "gigPricingSheets",
  "gigExpenseRegister",
  "salaryProjectionSheets",
  "shiftPremiumRegister",
  "employmentBenefitsRegister",
  "employmentDocumentIndex",
  "skillsPortfolio",
  "insurancePolicyRegister",
  "insuranceCoverageReviews",
  "householdContinuityPlans",
  "contingencyCostEstimates",
  "emergencyLiquidityPlans",
  "roomExpenseBudgets",
  "variableExpenseCaps",
  "weeklyEnvelopeAllocations",
  "plannedPurchaseBudgets",
  "weeklySpendingReviews",
  "sinkingFundPlans",
  "budgetVarianceExplanations",
  "electricityBillHistory",
  "waterBillHistory",
  "rentPaymentCalendar",
  "personalTaxObligations",
  "householdContractNegotiations",
  "mandatoryMaintenanceCalendar",
  "householdMaintenanceRoutines",
  "subscriptionPriceChanges",
  "autoRenewalWatch",
  "annualCostRoutines",
  "examAndAssessmentCalendar",
  "courseRegistrationDeadlines",
  "documentRenewalCalendar",
  "annualEventCostCalendar",
  "publicServiceDeadlines",
  "workPaymentCalendar",
  "storeShoppingBaskets",
  "unitPriceComparisons",
  "stockReplenishmentRules",
  "warrantyDeadlineRegister",
  "impulsePurchasePause",
  "householdConsumablesInventory",
  "reserveAllocationPolicy",
  "reserveLiquidityTiers",
  "reserveWithdrawalJournal",
  "projectDeliverableSchedules",
  "learningInvestmentBudgets",
  "skillProgressReviews",
  "goalContributionSchedules",
  "projectPurchaseRegister",
  "creditUtilisationReviews",
  "cardStatementCalendar",
  "debtAmortisationReviews",
  "loanOfferComparisons",
  "assetValuationHistory",
  "assetOwnershipCosts",
  "dataRetentionClassification"
]);

export function createEmptyFinancialWorkspace() {
  return {
    ...Object.fromEntries(WORKSPACE_ARRAYS.map(key => [key, []])),
    categories: [], pendingReceipts: [], subscriptions: [], routines: [], scheduleSkips: {},
    annualObligations: [], marketProducts: [], marketCart: [], marketHistory: [],
    purchasePlans: [], purchaseWishlist: [], subscriptionAudit: {}, educationCases: [],
    scenarios: [], sharedExpenses: [], expenseMeta: {}, envelopes: [], projects: [],
    familyObligations: [], reviewLogs: [], recoverySteps: [], jobOffers: [],
    incomeDelays: [], serviceRecords: [], goalLayers: {},
    reserveTargets: { emergency: 3, protection: 1, planned: 0 }, incomeProfiles: {},
    budgetScenarioAssumptions: {
      conservative: { incomePercent: -10, variablePercent: 10 },
      moderate: { incomePercent: 0, variablePercent: 0 },
      optimistic: { incomePercent: 10, variablePercent: -5 }
    },
    preferences: { riskTolerance: "balanced", essentialCategoryIds: [], priorityCategoryIds: [], categoryImportance: {} },
    alertRules: {
      smallExpenseCents: 2500, anomalyPercent: 50, maxCommitmentPercent: 40,
      minCoverageMonths: 1, subscriptionPercent: 10, categoryIncomeShare: 25
    },
    customReminders: [], creditCards: [], utilityBills: [], meterReadings: [],
    liabilities: [], monthClosures: [], priceHistory: [], priceCorrections: [],
    productStock: [], inventoryBatches: [], shoppingQueue: [], impulseQueue: [], reservePlans: [], budgetProfiles: [], alertProfiles: [], analysisReviews: [], protectionScenarios: [], financialClosures: [], budgetModes: {},
    retentionArchive: { months: {}, recordsRemoved: 0, transactionsRemoved: 0, priceObservationsRemoved: 0 },
    settings: {
      utilityReminderDays: 5, utilityAnomalyPercent: 25, categoryAnomalyPercent: 50,
      emergencyMonths: 3, forecastMonths: 6, retentionEnabled: true, retentionMonths: 36
    },
    sourceMetadata: {
      importedFrom: null, sourceSchemaVersion: null, importedAt: null,
      preservedRaw: false, unmappedKeys: []
    },
    legacyBudgetMatrix: {},
    legacySettings: {},
    legacySource: null
  };
}

export function normalizeFinancialWorkspace(value) {
  const base = createEmptyFinancialWorkspace();
  if (!value || typeof value !== "object" || Array.isArray(value)) return base;
  const result = { ...base, ...value };
  for (const key of WORKSPACE_ARRAYS) {
    result[key] = Array.isArray(value[key]) ? value[key] : [];
  }
  for (const key of [
    "scheduleSkips", "subscriptionAudit", "expenseMeta", "goalLayers", "reserveTargets", "budgetModes",
    "incomeProfiles", "budgetScenarioAssumptions", "preferences", "alertRules", "budgetModes",
    "retentionArchive", "settings", "sourceMetadata", "legacyBudgetMatrix", "legacySettings"
  ]) {
    result[key] = value[key] && typeof value[key] === "object" && !Array.isArray(value[key])
      ? { ...base[key], ...value[key] } : { ...base[key] };
  }
  result.retentionArchive.months =
    value.retentionArchive?.months && typeof value.retentionArchive.months === "object"
      ? { ...value.retentionArchive.months } : {};
  result.budgetScenarioAssumptions = { ...base.budgetScenarioAssumptions, ...(value.budgetScenarioAssumptions ?? {}) };
  for (const scenario of ["conservative", "moderate", "optimistic"]) {
    result.budgetScenarioAssumptions[scenario] = {
      ...base.budgetScenarioAssumptions[scenario], ...(value.budgetScenarioAssumptions?.[scenario] ?? {})
    };
  }
  result.preferences = {
    ...base.preferences, ...(value.preferences ?? {}),
    essentialCategoryIds: Array.isArray(value.preferences?.essentialCategoryIds) ? value.preferences.essentialCategoryIds : [],
    priorityCategoryIds: Array.isArray(value.preferences?.priorityCategoryIds) ? value.preferences.priorityCategoryIds : [],
    categoryImportance: { ...base.preferences.categoryImportance, ...(value.preferences?.categoryImportance ?? {}) }
  };
  result.sourceMetadata = {
    ...base.sourceMetadata, ...(value.sourceMetadata ?? {}),
    unmappedKeys: Array.isArray(value.sourceMetadata?.unmappedKeys) ? value.sourceMetadata.unmappedKeys : []
  };
  result.legacySource = value.legacySource ?? null;
  return result;
}

export function validateFinancialWorkspace(workspace) {
  if (!workspace || typeof workspace !== "object" || Array.isArray(workspace)) {
    throw new Error("Área de conteúdos históricos inválida.");
  }
  for (const key of WORKSPACE_ARRAYS) {
    if (!Array.isArray(workspace[key])) throw new Error("Colecção de conteúdos inválida: " + key);
  }
  for (const key of [
    "scheduleSkips", "subscriptionAudit", "expenseMeta", "goalLayers", "reserveTargets",
    "incomeProfiles", "budgetScenarioAssumptions", "preferences", "alertRules",
    "retentionArchive", "settings", "sourceMetadata", "legacyBudgetMatrix"
  ]) {
    if (!workspace[key] || typeof workspace[key] !== "object" || Array.isArray(workspace[key])) {
      throw new Error("Configuração de conteúdos inválida: " + key);
    }
  }
  if (workspace.legacySource !== null &&
      (!workspace.legacySource || typeof workspace.legacySource !== "object" || Array.isArray(workspace.legacySource))) {
    throw new Error("A cópia de origem legada precisa ser um objecto ou nula.");
  }
  return true;
}
