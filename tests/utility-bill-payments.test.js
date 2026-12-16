import test from "node:test";
import assert from "node:assert/strict";
import { createEmptyState } from "../src/domain/financial-state.js";
import { addCreditCard, recordUtilityBillPayment } from "../src/application/advanced-commands.js";

function stateWithBill() {
  const state = createEmptyState();
  return {
    ...state,
    financialWorkspace: {
      ...state.financialWorkspace,
      utilityBills: [{
        id:"water-dec", utility:"water", provider:"Fornecedor de água",
        referenceMonth:"2026-12", amountCents:5000, dueDate:"2026-12-20",
        status:"open", payments:[]
      }]
    }
  };
}

test("partial utility payments create linked confirmed expenses and preserve the remaining balance", () => {
  let state = recordUtilityBillPayment(stateWithBill(), "water-dec", {
    amountCents:2000, date:"2026-12-16", accountId:"cash"
  });
  let bill = state.financialWorkspace.utilityBills[0];
  assert.equal(bill.paidCents, 2000);
  assert.equal(bill.remainingCents, 3000);
  assert.equal(bill.status, "partial");
  assert.equal(state.transactions.length, 1);
  assert.equal(state.transactions[0].type, "expense");
  assert.equal(state.transactions[0].status, "confirmed");
  assert.equal(bill.payments[0].transactionId, state.transactions[0].id);

  state = recordUtilityBillPayment(state, "water-dec", {
    amountCents:3000, date:"2026-12-17", accountId:"cash"
  });
  bill = state.financialWorkspace.utilityBills[0];
  assert.equal(bill.paidCents, 5000);
  assert.equal(bill.remainingCents, 0);
  assert.equal(bill.status, "paid");
  assert.equal(state.transactions.length, 2);
});

test("utility bill payment rejects overpayment and duplicate payment identifiers", () => {
  const state = stateWithBill();
  assert.throws(() => recordUtilityBillPayment(state, "water-dec", {
    amountCents:6000, date:"2026-12-16", accountId:"cash"
  }), /ultrapassa/);
  const once = recordUtilityBillPayment(state, "water-dec", {
    amountCents:1000, date:"2026-12-16", accountId:"cash"
  });
  assert.throws(() => recordUtilityBillPayment(once, "water-dec", {
    amountCents:1000, date:"2026-12-16", accountId:"cash"
  }), /já foi registado/);
});

test("utility bill paid by an active credit card becomes one card purchase", () => {
  let state = addCreditCard(stateWithBill(), {
    name:"Cartão doméstico", limitCents:20000, closingDay:10, dueDay:20
  });
  const cardId = state.creditCards[0].id;
  state = recordUtilityBillPayment(state, "water-dec", {
    amountCents:5000, date:"2026-12-16", cardId
  });
  assert.equal(state.transactions.length, 1);
  assert.equal(state.transactions[0].cardId, cardId);
  assert.equal(state.transactions[0].utilityBillId, "water-dec");
  assert.equal(state.transactions[0].type, "expense");
  assert.equal(state.financialWorkspace.utilityBills[0].status, "paid");
});
