import { isISODate } from "../core/ledger.js";
import { assertCents } from "../core/money.js";

const FREQUENCIES = new Set(["once", "weekly", "biweekly", "monthly", "bimonthly", "quarterly", "semiannual", "annual", "irregular"]);
const STATUSES = new Set(["forecast", "pending", "received", "cancelled"]);
export function createIncomeSource(input) {
  if (!input || typeof input.name !== "string" || !input.name.trim()) throw new TypeError("Nome da fonte de renda obrigatório.");
  const frequency = input.frequency ?? "irregular";
  if (!FREQUENCIES.has(frequency)) throw new TypeError("Frequência de renda inválida.");
  if (input.expectedAmountCents != null) assertCents(input.expectedAmountCents);
  if (input.expectedDay != null && (!Number.isInteger(input.expectedDay) || input.expectedDay < 1 || input.expectedDay > 31)) throw new RangeError("Dia previsto deve estar entre 1 e 31.");
  return Object.freeze({
    id: input.id ?? crypto.randomUUID(),
    name: input.name.trim().slice(0, 100),
    kind: input.kind ?? "employment",
    frequency,
    expectedAmountCents: input.expectedAmountCents ?? null,
    expectedDay: input.expectedDay ?? null,
    accountId: input.accountId ?? null,
    active: input.active !== false,
    notes: String(input.notes ?? "").slice(0, 500),
    createdAt: input.createdAt ?? new Date().toISOString()
  });
}
export function createIncomeOccurrence(input) {
  if (!input || typeof input.sourceId !== "string" || !input.sourceId) throw new TypeError("Fonte da renda obrigatória.");
  if (!isISODate(input.expectedDate)) throw new TypeError("Data prevista inválida.");
  const amountCents = assertCents(input.amountCents);
  if (amountCents === 0) throw new RangeError("A renda prevista deve ser maior que zero.");
  const status = input.status ?? "forecast";
  if (!STATUSES.has(status)) throw new TypeError("Estado da ocorrência de renda inválido.");
  return Object.freeze({
    id: input.id ?? crypto.randomUUID(),
    sourceId: input.sourceId,
    expectedDate: input.expectedDate,
    amountCents,
    status,
    transactionId: input.transactionId ?? null,
    receivedAt: input.receivedAt ?? null,
    notes: String(input.notes ?? "").slice(0, 500),
    createdAt: input.createdAt ?? new Date().toISOString()
  });
}
export function pendingIncomeTotal(occurrences) {
  return occurrences.filter(item => ["forecast", "pending"].includes(item.status))
    .reduce((total, item) => total + item.amountCents, 0);
}
