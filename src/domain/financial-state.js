export const CURRENT_SCHEMA_VERSION = 2;
export function createEmptyState() {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    accounts: [{ id: "cash", name: "Carteira", type: "cash", openingBalanceCents: 0, currency: "BRL", archivedAt: null }],
    transactions: [],
    incomeSources: [],
    incomeOccurrences: [],
    commitments: [],
    recurrenceRules: [],
    creditCards: [],
    assets: [],
    budgets: [],
    shoppingLists: [],
    goals: [],
    projects: [],
    protectionPlans: [],
    auditLog: [],
    settings: { discipline: "balanced", currency: "BRL" },
    metadata: { createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
  };
}
