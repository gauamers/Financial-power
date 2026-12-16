import test from "node:test";
import assert from "node:assert/strict";
import { createEmptyState } from "../src/domain/financial-state.js";
import { addCreditCard, setCreditCardActive } from "../src/application/advanced-commands.js";

test("registering a primary card demotes the previous primary card", () => {
  let state = createEmptyState();
  state = addCreditCard(state, { name: "Principal", limitCents: 100000, closingDay: 10, dueDay: 20, isPrimary: true });
  const firstId = state.creditCards[0].id;
  state = addCreditCard(state, { name: "Novo principal", limitCents: 50000, closingDay: 5, dueDay: 15, isPrimary: true });
  assert.equal(state.creditCards.filter(card => card.isPrimary).length, 1);
  assert.equal(state.creditCards.find(card => card.id === firstId).isPrimary, false);
  assert.equal(state.creditCards.find(card => card.name === "Novo principal").isPrimary, true);
});

test("credit cards can be archived and reactivated without deleting their history", () => {
  let state = addCreditCard(createEmptyState(), { name: "Cartão", limitCents: 100000, closingDay: 10, dueDay: 20 });
  const cardId = state.creditCards[0].id;
  state = setCreditCardActive(state, cardId, false);
  assert.equal(state.creditCards[0].active, false);
  assert.equal(state.auditLog.at(-1).action, "card-archived");
  state = setCreditCardActive(state, cardId, true);
  assert.equal(state.creditCards[0].active, true);
  assert.equal(state.auditLog.at(-1).action, "card-reactivated");
});

test("archiving an unknown card is rejected", () => {
  assert.throws(() => setCreditCardActive(createEmptyState(), "missing", false), /Cartão não encontrado/);
});
