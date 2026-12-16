import { createEmptyState, CURRENT_SCHEMA_VERSION } from "../domain/financial-state.js";
import { validateAccounts } from "../domain/accounts.js";
import { isISODate } from "../domain/ledger.js";

const KEY = "financial-power.v1";
const BACKUP_KEY = "financial-power.recovery-backup.v1";
function migrateV1ToV2(old) {
  return {
    ...createEmptyState(),
    ...old,
    schemaVersion: 2,
    incomeSources: old.incomeSources ?? [],
    incomeOccurrences: old.incomeOccurrences ?? [],
    commitments: old.commitments ?? old.plannedPayments ?? [],
    recurrenceRules: old.recurrenceRules ?? [],
    creditCards: old.creditCards ?? [],
    assets: old.assets ?? [],
    budgets: old.budgets ?? [],
    shoppingLists: old.shoppingLists ?? [],
    goals: old.goals ?? [],
    projects: old.projects ?? [],
    protectionPlans: old.protectionPlans ?? [],
    auditLog: old.auditLog ?? [],
    settings: { discipline: "balanced", currency: "BRL", ...(old.settings ?? {}) },
    metadata: { ...createEmptyState().metadata, ...(old.metadata ?? {}), updatedAt: new Date().toISOString() }
  };
}
export function migrateState(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("O conteúdo armazenado não é um objecto financeiro.");
  if (data.schemaVersion === CURRENT_SCHEMA_VERSION) return data;
  if (data.schemaVersion === 1) return migrateV1ToV2(data);
  throw new Error(`Versão de dados não suportada: ${data.schemaVersion ?? "ausente"}. O original foi preservado.`);
}
export function validateState(data) {
  if (!data || data.schemaVersion !== CURRENT_SCHEMA_VERSION || !Array.isArray(data.accounts) || !Array.isArray(data.transactions) || !data.settings) throw new Error("Estrutura financeira incompatível. Os dados originais foram preservados.");
  validateAccounts(data.accounts);
  const accountIds = new Set(data.accounts.map(account => account.id));
  const transactionIds = new Set();
  for (const tx of data.transactions) {
    if (!tx || typeof tx.id !== "string" || transactionIds.has(tx.id)) throw new Error("Movimentação sem identificador único.");
    transactionIds.add(tx.id);
    if (!["income", "expense", "transfer"].includes(tx.type) || !["pending", "confirmed", "cancelled"].includes(tx.status)) throw new Error("Tipo ou estado de movimentação inválido.");
    if (!Number.isSafeInteger(tx.amountCents) || tx.amountCents <= 0 || !isISODate(tx.date) || !accountIds.has(tx.accountId)) throw new Error("Movimentação contém valor, data ou conta inválida.");
    if (tx.type === "transfer" && (!accountIds.has(tx.destinationAccountId) || tx.destinationAccountId === tx.accountId)) throw new Error("Transferência com destino inválido.");
  }
  for (const [collection, label] of [["incomeSources","fontes de renda"],["incomeOccurrences","ocorrências de renda"],["commitments","compromissos"],["recurrenceRules","regras de recorrência"],["creditCards","cartões"],["assets","património"],["budgets","orçamentos"],["shoppingLists","listas de compras"],["goals","metas"],["projects","projectos"],["protectionPlans","planos de protecção"],["auditLog","registo de auditoria"]]) {
    if (!Array.isArray(data[collection])) throw new Error(`Colecção de ${label} inválida.`);
  }
  return data;
}
export function loadState(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(KEY);
    if (raw === null) return { state: createEmptyState(), status: "new", warning: null };
    let parsed;
    try { parsed = JSON.parse(raw); } catch { throw new Error("O JSON guardado está corrompido. Nenhum dado foi apagado; exporte o conteúdo bruto para recuperação."); }
    const migrated = migrateState(parsed);
    validateState(migrated);
    if (migrated !== parsed) {
      storage.setItem(BACKUP_KEY, raw);
      storage.setItem(KEY, JSON.stringify(migrated));
    }
    return { state: migrated, status: migrated.schemaVersion === parsed.schemaVersion ? "loaded" : "migrated", warning: null };
  } catch (error) {
    return { state: null, status: "recovery-required", warning: error.message };
  }
}
export function saveState(state, storage = globalThis.localStorage) {
  validateState(state);
  const serialized = JSON.stringify(state);
  storage.setItem(KEY, serialized);
  return { saved: true, bytes: new Blob([serialized]).size };
}
export function exportBackup(state) {
  validateState(state);
  return new Blob([JSON.stringify({ app: "FINANCIAL Power", exportedAt: new Date().toISOString(), ...state }, null, 2)], { type: "application/json" });
}
export function restoreBackup(raw, storage = globalThis.localStorage) {
  const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
  const migrated = migrateState(parsed);
  validateState(migrated);
  const previous = storage.getItem(KEY);
  if (previous !== null) storage.setItem(BACKUP_KEY, previous);
  storage.setItem(KEY, JSON.stringify(migrated));
  return migrated;
}
export function readRecoveryBackup(storage = globalThis.localStorage) {
  return storage.getItem(BACKUP_KEY);
}
