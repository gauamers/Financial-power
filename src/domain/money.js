export function toCents(value) {
  if (typeof value === "number" && Number.isFinite(value)) return Math.round(value * 100);
  if (typeof value !== "string" || !value.trim()) throw new TypeError("Valor monetário inválido.");
  const raw = value.trim().replace(/R\$\s?/i, "").replace(/\s/g, "");
  const normalized = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw;
  const amount = Number(normalized);
  if (!Number.isFinite(amount)) throw new TypeError("Valor monetário inválido.");
  return Math.round(amount * 100);
}
export function fromCents(cents) {
  if (!Number.isSafeInteger(cents)) throw new TypeError("Centavos precisam ser um inteiro seguro.");
  return cents / 100;
}
export function formatMoney(cents, currency = "BRL") {
  if (!Number.isSafeInteger(cents)) throw new TypeError("Saldo monetário inválido.");
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100);
}
export function assertCents(cents) {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new RangeError("O valor deve ser um inteiro não negativo em centavos.");
  return cents;
}