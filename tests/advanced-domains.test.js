import test from "node:test";
import assert from "node:assert/strict";
import { createEmptyState } from "../src/domain/financial-state.js";
import { addCreditCard, payCreditCard, addGoal, contributeToGoal, addRecurrence, generateRecurringTransaction, addAsset, addShoppingList, purchaseShoppingItem, addProtectionPlan, addProject, addBudget, purchaseOnCreditCard, recordProjectExpense, budgetUsage, projectUsage, acquireAsset } from "../src/application/advanced-commands.js";
import { cardAvailableLimit, goalProgress, assessProtection, cardStatement, updateAssetValuation } from "../src/domain/advanced-finance.js";
import { validateState, diagnoseState, parseImport, restoreBackup } from "../src/infrastructure/storage.js";
import { previewLegacyImport } from "../src/domain/legacy-import.js";

test("credit purchase liability and card bill payment share ledger without double-counting expense",()=>{
 let s=createEmptyState(); const card=addCreditCard(s,{name:"Principal",limitCents:200000,closingDay:20,dueDay:5});
 s=card; const purchase={id:"purchase1",type:"expense",status:"confirmed",amountCents:30000,date:"2026-12-01",accountId:card.creditCards[0].accountId,description:"Compra no cartão",cardId:card.creditCards[0].id};
 s={...s,transactions:[purchase]};
 assert.equal(cardAvailableLimit(card.creditCards[0],s.transactions),170000);
 s=payCreditCard(s,card.creditCards[0].id,{fromAccountId:"cash",amountCents:30000,date:"2026-12-10"});
 assert.equal(s.transactions.filter(t=>t.type==="expense").length,1);
 assert.equal(s.transactions.filter(t=>t.cardPayment).length,1);
 assert.equal(validateState(s),s);
});
test("goal contributions are internal transfers and progress is derived from ledger",()=>{
 let s=createEmptyState(); s.accounts.push({id:"reserve",name:"Reserva",type:"reserve",openingBalanceCents:0,currency:"BRL",archivedAt:null});
 s=addGoal(s,{id:"g1",name:"Laptop",targetCents:100000,reserveAccountId:"reserve"});
 s=contributeToGoal(s,"g1",{fromAccountId:"cash",amountCents:25000,date:"2026-12-01"});
 assert.equal(s.transactions[0].type,"transfer");
 assert.equal(goalProgress(s.goals[0],s.transactions).contributedCents,25000);
});
test("recurrence generation is idempotent and pending until confirmed",()=>{
 let s=createEmptyState(); s=addRecurrence(s,{id:"r1",name:"Internet",amountCents:9900,accountId:"cash",startDate:"2026-12-01",frequency:"monthly"});
 s=generateRecurringTransaction(s,"r1","2026-12-10");
 assert.equal(s.transactions[0].status,"pending");
 assert.throws(()=>generateRecurringTransaction(s,"r1","2026-12-10"),/já foi gerada/);
});
test("shopping purchase creates one expense and closes the item",()=>{
 let s=createEmptyState(); s=addShoppingList(s,{id:"list",name:"Mercado",items:[{id:"rice",name:"Arroz",quantity:2,estimatedUnitCents:5000}]});
 s=purchaseShoppingItem(s,"list","rice",{accountId:"cash",date:"2026-12-10"});
 assert.equal(s.transactions[0].amountCents,10000);
 assert.equal(s.shoppingLists[0].items[0].purchased,true);
 assert.throws(()=>purchaseShoppingItem(s,"list","rice",{accountId:"cash",date:"2026-12-10"}),/já comprado/);
});
test("assets, projects, budgets and protection plans validate and produce protection gaps",()=>{
 let s=createEmptyState(); s=addAsset(s,{name:"Notebook",acquiredAt:"2026-01-01",acquisitionValueCents:200000});
 s=addProject(s,{name:"Estudos",budgetCents:50000,startDate:"2026-12-01"});
 s=addBudget(s,{name:"Alimentação",categoryId:"food",limitCents:30000,month:"2026-12"});
 s.accounts.push({id:"reserve",name:"Reserva",type:"reserve",openingBalanceCents:10000,currency:"BRL",archivedAt:null});
 s=addProtectionPlan(s,{name:"Emergência",targetCents:60000,reserveAccountId:"reserve",monthlyEssentialCents:30000});
 assert.equal(assessProtection(s.protectionPlans[0],10000).gapCents,50000);
 assert.equal(validateState(s),s);
});
test("legacy preview imports known ledger fields and diagnoses unconvertible movements",()=>{
 const preview=previewLegacyImport({accounts:[{id:"cash",name:"Carteira",type:"cash",openingBalanceCents:0}],transactions:[{id:"a",type:"income",amountCents:1000,date:"2026-12-01",accountId:"cash"},{id:"bad",type:"unknown",amount:5,date:"x"}]});
 assert.equal(preview.summary.transactions,1);
 assert.equal(preview.issues.length,1);
 assert.equal(parseImport(preview.state).transactions.length,1);
});
test("diagnostics find possible duplicates and restore validates before writing",()=>{
 let s=createEmptyState(); const tx={id:"a",type:"income",status:"confirmed",amountCents:1000,date:"2026-12-01",accountId:"cash",description:"x"};
 s.transactions=[tx,{...tx,id:"b"}];
 assert.equal(diagnoseState(s).issues.some(x=>x.code==="possible-duplicate"),true);
 assert.throws(()=>parseImport({schemaVersion:3,accounts:[],transactions:[],settings:{},incomeSources:[],incomeOccurrences:[],commitments:[],recurrenceRules:[],creditCards:[],assets:[],budgets:[],shoppingLists:[],goals:[],projects:[],protectionPlans:[],auditLog:[]}),/Conta/);
});

test("credit card purchases are recorded as expenses and respect the available limit",()=>{
 let s=addCreditCard(createEmptyState(),{id:"c1",name:"Cartão",limitCents:50000,closingDay:20,dueDay:5});
 s=purchaseOnCreditCard(s,"c1",{amountCents:30000,date:"2026-12-01",description:"Compra"});
 assert.equal(s.transactions[0].type,"expense");
 assert.equal(s.transactions[0].accountId,s.creditCards[0].accountId);
 assert.throws(()=>purchaseOnCreditCard(s,"c1",{amountCents:25000,date:"2026-12-02"}),/limite disponível/);
});
test("project expenses are linked to the ledger and cannot exceed the project budget",()=>{
 let s=addProject(createEmptyState(),{id:"p1",name:"Curso",budgetCents:40000,startDate:"2026-12-01"});
 s=recordProjectExpense(s,"p1",{amountCents:15000,date:"2026-12-02",accountId:"cash"});
 assert.equal(projectUsage(s.projects[0],s.transactions).spentCents,15000);
 assert.throws(()=>recordProjectExpense(s,"p1",{amountCents:30000,date:"2026-12-03",accountId:"cash"}),/ultrapassa o orçamento/);
});
test("budget consumption is derived from confirmed expenses, not manually decremented",()=>{
 const budget={categoryId:"food",month:"2026-12",limitCents:20000};
 const transactions=[{type:"expense",status:"confirmed",categoryId:"food",date:"2026-12-02",amountCents:12000},{type:"expense",status:"pending",categoryId:"food",date:"2026-12-03",amountCents:9000}];
 assert.equal(budgetUsage(budget,transactions).spentCents,12000);
 assert.equal(budgetUsage(budget,transactions).remainingCents,8000);
});
test("asset acquisition creates a linked ledger expense and records the asset",()=>{
 let s=acquireAsset(createEmptyState(),{id:"pc",name:"Computador",kind:"equipment",acquiredAt:"2026-12-01",acquisitionValueCents:200000,currentValueCents:180000,accountId:"cash"});
 assert.equal(s.assets.length,1);
 assert.equal(s.transactions.length,1);
 assert.equal(s.transactions[0].assetId,"pc");
 assert.equal(s.transactions[0].type,"expense");
});

test("card statement separates monthly purchases, payments, debt and available limit",()=>{
 const card={id:"c",limitCents:100000};
 const transactions=[{cardId:"c",type:"expense",status:"confirmed",amountCents:30000,date:"2026-12-02"},{cardId:"c",type:"transfer",cardPayment:true,status:"confirmed",amountCents:10000,date:"2026-12-10"}];
 const statement=cardStatement(card,transactions,"2026-12");
 assert.equal(statement.purchasesCents,30000);
 assert.equal(statement.paymentsCents,10000);
 assert.equal(statement.outstandingCents,20000);
 assert.equal(statement.availableLimitCents,80000);
});
test("asset revaluation appends an immutable historical valuation entry",()=>{
 const original={id:"a",name:"Notebook",currentValueCents:10000};
 const updated=updateAssetValuation(original,8000,"2026-12-01");
 assert.equal(original.currentValueCents,10000);
 assert.equal(updated.currentValueCents,8000);
 assert.equal(updated.valuationHistory.length,1);
});
