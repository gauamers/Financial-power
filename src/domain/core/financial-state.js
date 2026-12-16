import { createEmptyFinancialWorkspace } from "../operations/financial-workspace.js";

export const CURRENT_SCHEMA_VERSION = 4;
const stamp = () => new Date().toISOString();

export function createEmptyState() {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    accounts: [{ id: "cash", name: "Carteira", type: "cash", openingBalanceCents: 0, currency: "BRL", archivedAt: null }],
    transactions: [], incomeSources: [], incomeOccurrences: [], commitments: [],
    recurrenceRules: [], creditCards: [], assets: [], budgets: [], shoppingLists: [],
    goals: [], projects: [], protectionPlans: [], auditLog: [],
    financialWorkspace: createEmptyFinancialWorkspace(),
    settings: { discipline: "balanced", currency: "BRL" },
    metadata: { createdAt: stamp(), updatedAt: stamp() }
  };
}

export function appendAudit(state, action, entity, entityId, details = {}) {
  return {
    ...state,
    auditLog: [...state.auditLog, { id: crypto.randomUUID(), action, entity, entityId, at: stamp(), details }],
    metadata: { ...state.metadata, updatedAt: stamp() }
  };
}
