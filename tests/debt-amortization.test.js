import test from "node:test";
import assert from "node:assert/strict";
import { simulateDebtAmortization } from "../src/domain/advanced-operations.js";

const debts = () => [
  { id:"high-rate", name:"Juros altos", balanceCents:100000, annualInterestPercent:36, minimumPaymentCents:10000 },
  { id:"small-balance", name:"Saldo pequeno", balanceCents:50000, annualInterestPercent:12, minimumPaymentCents:10000 }
];

test("avalanche directs the extra payment to the highest annual interest rate", () => {
  const result = simulateDebtAmortization(debts(), { extraMonthlyCents:5000, strategy:"avalanche" });
  assert.equal(result.timeline[0].remainingCents, 128500);
  assert.equal(result.debts.find(item=>item.id==="high-rate").firstMonthBalanceCents, 88000);
  assert.equal(result.debts.find(item=>item.id==="small-balance").firstMonthBalanceCents, 40500);
});

test("snowball directs the extra payment to the smallest outstanding balance", () => {
  const result = simulateDebtAmortization(debts(), { extraMonthlyCents:5000, strategy:"snowball" });
  assert.equal(result.debts.find(item=>item.id==="small-balance").firstMonthBalanceCents, 35500);
  assert.equal(result.debts.find(item=>item.id==="high-rate").firstMonthBalanceCents, 93000);
});

test("debt simulation never mutates source records and reports payoff", () => {
  const source = [{ id:"debt", name:"Sem juros", balanceCents:25000, annualInterestPercent:0, minimumPaymentCents:10000 }];
  const before = JSON.stringify(source);
  const result = simulateDebtAmortization(source, { strategy:"avalanche" });
  assert.equal(JSON.stringify(source), before);
  assert.equal(result.paidOff, true);
  assert.equal(result.months, 3);
  assert.equal(result.totalInterestCents, 0);
});

test("legacy monthly rates are accepted when annual rates are absent", () => {
  const result = simulateDebtAmortization([
    { id:"legacy", name:"Legada", balanceCents:10000, interestPercent:1, minimumPaymentCents:2000 }
  ], { extraMonthlyCents:0 });
  assert.equal(result.debts[0].annualRate, 12);
});

test("invalid strategy and negative extra payment are rejected", () => {
  assert.throws(() => simulateDebtAmortization(debts(), { strategy:"random" }), /Estratégia/);
  assert.throws(() => simulateDebtAmortization(debts(), { extraMonthlyCents:-1 }), /não negativo/);
});

test("blank annual rate falls back to the preserved legacy monthly rate", () => {
  const result = simulateDebtAmortization([
    { id:"legacy-null", name:"Legada", balanceCents:10000, annualInterestPercent:null, interestPercent:1, minimumPaymentCents:2000 }
  ], { extraMonthlyCents:0 });
  assert.equal(result.debts[0].annualRate, 12);
});
