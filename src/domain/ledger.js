import { assertCents } from "./money.js";
const TYPES = new Set(["income", "expense", "transfer"]);
const STATUSES = new Set(["pending", "confirmed", "cancelled"]);
export function createTransaction(input) {
  if (!input || !TYPES.has(input.type)) throw new TypeError("Tipo de movimentação inválido.");
  if (!STATUSES.has(input.status ?? "confirmed")) throw new TypeError("Estado da movimentação inválido.");
  const amount = assertCents(input.amountCents);
  if (amount === 0) throw new RangeError("A movimentação precisa ser maior que zero.");
  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date) || Number.isNaN(Date.parse(input.date))) throw new TypeError("Data inválida.");
  if (!input.accountId) throw new TypeError("Conta de origem obrigatória.");
  if (input.type === "transfer" && (!input.destinationAccountId || input.destinationAccountId === input.accountId)) throw new TypeError("Transferência exige duas contas diferentes.");
  if (input.type !== "transfer" && input.destinationAccountId) throw new TypeError("Destino só é permitido em transferências.");
  return Object.freeze({
    id: input.id ?? crypto.randomUUID(), type: input.type, status: input.status ?? "confirmed",
    amountCents: amount, date: input.date, accountId: input.accountId,
    destinationAccountId: input.destinationAccountId ?? null,
    description: String(input.description ?? "").trim().slice(0, 180),
    createdAt: input.createdAt ?? new Date().toISOString()
  });
}
export function calculateBalances(accounts, transactions, asOf = "9999-12-31") {
  const balances = Object.fromEntries(accounts.map(a => [a.id, assertCents(a.openingBalanceCents ?? 0)]));
  for (const tx of transactions) {
    if (tx.status !== "confirmed" || tx.date > asOf || !TYPES.has(tx.type)) continue;
    if (!(tx.accountId in balances)) continue;
    if (tx.type === "income") balances[tx.accountId] += tx.amountCents;
    if (tx.type === "expense") balances[tx.accountId] -= tx.amountCents;
    if (tx.type === "transfer") {
      if (!(tx.destinationAccountId in balances)) continue;
      balances[tx.accountId] -= tx.amountCents;
      balances[tx.destinationAccountId] += tx.amountCents;
    }
  }
  return balances;
}
export function summarize(transactions, month) {
  return transactions.reduce((sum, tx) => {
    if (tx.status !== "confirmed" || tx.date.slice(0, 7) !== month) return sum;
    if (tx.type === "income") sum.income += tx.amountCents;
    if (tx.type === "expense") sum.expense += tx.amountCents;
    return sum;
  }, { income: 0, expense: 0, net: 0 }).valueOf();
}