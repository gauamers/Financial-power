import test from "node:test";
import assert from "node:assert/strict";
import {calculate,parseMoney,validateTransaction} from "../src/domain/ledger.js";
test("converts Brazilian currency to integer cents",()=>assert.equal(parseMoney("1.234,56"),123456));
test("rejects invalid dates and fractional cents",()=>{assert.throws(()=>validateTransaction({type:"expense",amountCents:100,date:"2026-02-30",description:"x",account:"checking"}));assert.throws(()=>parseMoney("1,999"))});
test("internal transfers change account distribution, not income or expense",()=>{const s={opening:{checking:10000,savings:0},transactions:[{type:"transfer",amountCents:2500,date:"2026-01-01",description:"Aporte",fromAccount:"checking",toAccount:"savings"}]};const r=calculate(s,"2026-01-31");assert.equal(r.checking,7500);assert.equal(r.savings,2500);assert.equal(r.income,0);assert.equal(r.expense,0);assert.equal(r.total,10000)});
test("future transactions do not affect confirmed balances",()=>{const s={opening:{checking:10000,savings:0},transactions:[{type:"income",amountCents:5000,date:"2027-01-01",description:"Previsto",account:"checking"}]};assert.equal(calculate(s,"2026-12-15").checking,10000)});
