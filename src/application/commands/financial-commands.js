import { createTransaction } from "../../domain/core/ledger.js";
import { createIncomeOccurrence } from "../../domain/planning/income.js";
import { createCommitment } from "../../domain/planning/commitments.js";

function uniqueById(items, item) {
  if (items.some(existing => existing.id === item.id)) throw new Error("Este identificador já existe; operação duplicada bloqueada.");
  return [...items, item];
}
export function recordTransaction(state, input) {
  const transaction = createTransaction(input);
  if (!state.accounts.some(account => account.id === transaction.accountId)) throw new Error("Conta de origem inexistente.");
  if (transaction.type === "transfer" && !state.accounts.some(account => account.id === transaction.destinationAccountId)) throw new Error("Conta de destino inexistente.");
  return { ...state, transactions: uniqueById(state.transactions, transaction), metadata: { ...state.metadata, updatedAt: new Date().toISOString() }, result: transaction };
}
export function recordIncomeOccurrence(state, input) {
  if (!state.incomeSources.some(source => source.id === input.sourceId)) throw new Error("Fonte de renda inexistente.");
  const occurrence = createIncomeOccurrence(input);
  return { ...state, incomeOccurrences: uniqueById(state.incomeOccurrences, occurrence), metadata: { ...state.metadata, updatedAt: new Date().toISOString() }, result: occurrence };
}
export function confirmIncomeOccurrence(state, occurrenceId, { accountId, date, description } = {}) {
  const occurrence = state.incomeOccurrences.find(item => item.id === occurrenceId);
  if (!occurrence) throw new Error("Ocorrência de renda não encontrada.");
  if (occurrence.status === "received" || occurrence.transactionId) throw new Error("Esta ocorrência já foi confirmada; não será criada outra entrada.");
  if (!state.accounts.some(account => account.id === accountId)) throw new Error("Conta de recebimento inexistente.");
  const transaction = createTransaction({ type: "income", status: "confirmed", amountCents: occurrence.amountCents, date, accountId, description: description ?? "Recebimento de renda", id: `income-${occurrence.id}` });
  if (state.transactions.some(item => item.id === transaction.id)) throw new Error("Recebimento já existe no livro.");
  return {
    ...state,
    transactions: [...state.transactions, transaction],
    incomeOccurrences: state.incomeOccurrences.map(item => item.id === occurrenceId ? { ...item, status: "received", transactionId: transaction.id, receivedAt: new Date().toISOString() } : item),
    metadata: { ...state.metadata, updatedAt: new Date().toISOString() },
    result: transaction
  };
}
export function recordCommitment(state, input) {
  const commitment = createCommitment(input);
  return { ...state, commitments: uniqueById(state.commitments, commitment), metadata: { ...state.metadata, updatedAt: new Date().toISOString() }, result: commitment };
}
export function payCommitment(state, commitmentId, { accountId, date } = {}) {
  const commitment = state.commitments.find(item => item.id === commitmentId);
  if (!commitment) throw new Error("Compromisso não encontrado.");
  if (commitment.status === "paid" || commitment.transactionId) throw new Error("Este compromisso já foi pago; pagamento duplicado bloqueado.");
  if (!state.accounts.some(account => account.id === accountId)) throw new Error("Conta de pagamento inexistente.");
  const transaction = createTransaction({ id: `commitment-${commitment.id}`, type: "expense", status: "confirmed", amountCents: commitment.amountCents, date, accountId, description: commitment.name, categoryId: commitment.categoryId });
  if (state.transactions.some(item => item.id === transaction.id)) throw new Error("Pagamento já existe no livro.");
  return {
    ...state,
    transactions: [...state.transactions, transaction],
    commitments: state.commitments.map(item => item.id === commitmentId ? { ...item, status: "paid", transactionId: transaction.id, paidAt: new Date().toISOString() } : item),
    metadata: { ...state.metadata, updatedAt: new Date().toISOString() },
    result: transaction
  };
}
