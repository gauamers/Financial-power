export const ACCOUNTS = Object.freeze(["checking", "savings"]);
export const TYPES = Object.freeze(["income", "expense", "transfer"]);
export const isDate = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
  const [y,m,d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y,m-1,d));
  return date.getUTCFullYear()===y && date.getUTCMonth()===m-1 && date.getUTCDate()===d;
};
export const parseMoney = value => {
  const raw = String(value ?? "").trim().replace(/\s/g,"").replace(/\./g,"").replace(",",".");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) throw new Error("Informe um valor monetário válido.");
  const cents = Math.round(Number(raw)*100);
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error("O valor deve ser maior que zero e estar dentro do limite seguro.");
  return cents;
};
export const formatMoney = cents => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(cents/100);
export function validateTransaction(tx) {
  if (!tx || !TYPES.includes(tx.type)) throw new Error("Tipo de movimentação inválido.");
  if (!Number.isSafeInteger(tx.amountCents) || tx.amountCents <= 0) throw new Error("Valor inválido.");
  if (!isDate(tx.date)) throw new Error("Data inválida.");
  if (!String(tx.description || "").trim()) throw new Error("A descrição é obrigatória.");
  if (tx.type === "transfer") {
    if (!ACCOUNTS.includes(tx.fromAccount) || !ACCOUNTS.includes(tx.toAccount) || tx.fromAccount === tx.toAccount) throw new Error("Transferência precisa ligar duas contas diferentes.");
  } else if (tx.type === "expense" && !(ACCOUNTS.includes(tx.account) || /^credit:.+/.test(String(tx.account||"")))) {
    throw new Error("Conta de despesa inválida.");
  } else if (tx.type === "income" && !ACCOUNTS.includes(tx.account)) throw new Error("Conta de entrada inválida.");
  return tx;
}
export function calculate(state, asOf = new Date().toISOString().slice(0,10)) {
  const result = {checking:Number(state.opening?.checking||0),savings:Number(state.opening?.savings||0),income:0,expense:0,transfersIn:0,transfersOut:0,cardConsumption:0};
  for (const tx of state.transactions || []) {
    validateTransaction(tx);
    if (tx.date > asOf) continue;
    if (tx.type === "income") { result[tx.account] += tx.amountCents; result.income += tx.amountCents; }
    if (tx.type === "expense") {
      result.expense += tx.amountCents;
      if (String(tx.account).startsWith("credit:")) result.cardConsumption += tx.amountCents;
      else result[tx.account] -= tx.amountCents;
    }
    if (tx.type === "transfer") { result[tx.fromAccount] -= tx.amountCents; result[tx.toAccount] += tx.amountCents; result.transfersOut += tx.amountCents; result.transfersIn += tx.amountCents; }
  }
  result.total = result.checking + result.savings;
  result.net = result.income - result.expense;
  return result;
}
export function monthSummary(state, month) {
  const rows = (state.transactions||[]).filter(tx => tx.date.startsWith(month));
  const summary = rows.reduce((sum,tx) => {
    if(tx.type==="income")sum.income+=tx.amountCents;
    if(tx.type==="expense")sum.expense+=tx.amountCents;
    if(tx.type==="transfer")sum.transfers+=tx.amountCents;
    return sum;
  },{income:0,expense:0,transfers:0,net:0,rows});
  summary.net = summary.income - summary.expense;
  return summary;
}
