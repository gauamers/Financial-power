import { isISODate } from "./ledger.js";
import { assertCents } from "./money.js";

const STATUSES = new Set(["open", "scheduled", "paid", "deferred", "cancelled"]);
const FREQUENCIES = new Set(["once", "weekly", "monthly", "quarterly", "annual", "irregular"]);
export function createCommitment(input) {
  if (!input || typeof input.name !== "string" || !input.name.trim()) throw new TypeError("Descrição do compromisso obrigatória.");
  if (!isISODate(input.dueDate)) throw new TypeError("Vencimento inválido.");
  const amountCents = assertCents(input.amountCents);
  if (amountCents === 0) throw new RangeError("O compromisso deve ter valor maior que zero.");
  const status = input.status ?? "open";
  if (!STATUSES.has(status)) throw new TypeError("Estado do compromisso inválido.");
  const frequency = input.frequency ?? "once";
  if (!FREQUENCIES.has(frequency)) throw new TypeError("Recorrência do compromisso inválida.");
  return Object.freeze({
    id: input.id ?? crypto.randomUUID(),
    name: input.name.trim().slice(0, 140),
    categoryId: input.categoryId ?? null,
    amountCents,
    dueDate: input.dueDate,
    status,
    frequency,
    accountId: input.accountId ?? null,
    transactionId: input.transactionId ?? null,
    parentId: input.parentId ?? null,
    deferredFrom: input.deferredFrom ?? null,
    paidAt: input.paidAt ?? null,
    active: input.active !== false,
    notes: String(input.notes ?? "").slice(0, 500),
    createdAt: input.createdAt ?? new Date().toISOString()
  });
}
export function deferCommitment(commitment, newDueDate) {
  if (!commitment || !["open", "scheduled", "deferred"].includes(commitment.status)) throw new Error("Somente compromissos em aberto podem ser adiados.");
  if (!isISODate(newDueDate) || newDueDate <= commitment.dueDate) throw new TypeError("O novo vencimento deve ser uma data posterior.");
  return createCommitment({ ...commitment, id: crypto.randomUUID(), dueDate: newDueDate, status: "deferred", parentId: commitment.parentId ?? commitment.id, deferredFrom: commitment.dueDate, transactionId: null, paidAt: null });
}
export function listOpenCommitments(commitments, asOf = "0001-01-01") {
  if (!isISODate(asOf)) throw new TypeError("Data de referência inválida.");
  return commitments.filter(item => item.active !== false && ["open", "scheduled", "deferred"].includes(item.status) && item.dueDate >= asOf)
    .slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}
