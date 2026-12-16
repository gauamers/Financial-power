const KEY = "financial-power.v1";
const EMPTY = Object.freeze({ schemaVersion: 1, accounts: [{ id: "cash", name: "Carteira", type: "cash", openingBalanceCents: 0 }], transactions: [], settings: { discipline: "balanced" } });
function validate(data) {
  if (!data || data.schemaVersion !== 1 || !Array.isArray(data.accounts) || !Array.isArray(data.transactions) || !data.settings) throw new Error("Estrutura de dados incompatível. Os dados originais foram preservados.");
  const ids = new Set();
  for (const account of data.accounts) {
    if (!account.id || ids.has(account.id) || typeof account.name !== "string" || !Number.isSafeInteger(account.openingBalanceCents) || account.openingBalanceCents < 0) throw new Error("Uma conta contém dados inválidos.");
    ids.add(account.id);
  }
  for (const tx of data.transactions) {
    if (!tx.id || !Number.isSafeInteger(tx.amountCents) || tx.amountCents <= 0 || !ids.has(tx.accountId)) throw new Error("Uma movimentação contém dados inválidos.");
    if (tx.type === "transfer" && !ids.has(tx.destinationAccountId)) throw new Error("Transferência com conta de destino inexistente.");
  }
  return data;
}
export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? validate(JSON.parse(raw)) : structuredClone(EMPTY);
  } catch (error) {
    return { state: structuredClone(EMPTY), warning: error.message };
  }
}
export function saveState(state) {
  validate(state);
  const serialized = JSON.stringify(state);
  localStorage.setItem(KEY, serialized);
}
export function exportBackup(state) {
  return new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), app: "FINANCIAL Power", ...state }, null, 2)], { type: "application/json" });
}