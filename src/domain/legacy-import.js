import { createEmptyState } from "./financial-state.js";

const first = (...values) => values.find(Array.isArray) ?? [];
export function previewLegacyImport(legacy) {
  if (!legacy || typeof legacy !== "object" || Array.isArray(legacy)) throw new TypeError("Arquivo legado inválido.");
  const state = createEmptyState();
  const source = legacy.state && typeof legacy.state === "object" ? legacy.state : legacy;
  const accounts = first(source.accounts, source.contas);
  if (accounts.length) state.accounts = accounts.map((a,i)=>({ id:String(a.id ?? a.uid ?? "legacy-account-"+i), name:String(a.name ?? a.nome ?? "Conta "+(i+1)), type:["cash","bank","savings","reserve","credit","investment","other"].includes(a.type)?a.type:"other", openingBalanceCents:Number.isSafeInteger(a.openingBalanceCents)?a.openingBalanceCents:Math.round(Number(a.balance ?? a.saldo ?? 0)*100), currency:"BRL", archivedAt:a.archivedAt ?? null }));
  const rawTx = first(source.transactions, source.movimentacoes, source.transacoes, source.ledger);
  const accountIds = new Set(state.accounts.map(a=>a.id));
  const transactions=[];
  const seenTransactionIds=new Set();
  for (const [i,t] of rawTx.entries()) {
    const type=({entrada:"income",receita:"income",income:"income",saida:"expense",despesa:"expense",expense:"expense",transferencia:"transfer",transfer:"transfer"})[String(t.type??t.tipo??"").toLowerCase()];
    const accountId=String(t.accountId??t.account_id??t.contaId??state.accounts[0].id);
    const amountCents=Number.isSafeInteger(t.amountCents)?t.amountCents:Math.round(Number(t.amount??t.valor??0)*100);
    const rawDate=String(t.date??t.data??"");
    const date=/^\d{4}-\d{2}-\d{2}$/.test(rawDate)?rawDate:rawDate.slice(0,10);
    const destinationAccountId=type==="transfer"?String(t.destinationAccountId??t.contaDestinoId??""):null;
    const txId=String(t.id??"legacy-tx-"+i);
    const parsedDate=new Date(date+"T00:00:00.000Z");
    const validDate=/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(parsedDate.getTime())&&parsedDate.toISOString().slice(0,10)===date;
    if(!type||!accountIds.has(accountId)||(type==="transfer"&&(!accountIds.has(destinationAccountId)||destinationAccountId===accountId))||!Number.isSafeInteger(amountCents)||amountCents<=0||!validDate||seenTransactionIds.has(txId)) continue;
    seenTransactionIds.add(txId);
    transactions.push({id:txId,type,status:t.status==="pending"||t.status==="pendente"?"pending":"confirmed",amountCents,date,accountId,destinationAccountId,cardId:t.cardId??null,cardPayment:t.cardPayment===true,goalId:t.goalId??null,recurrenceRuleId:t.recurrenceRuleId??null,shoppingItemId:t.shoppingItemId??null,projectId:t.projectId??null,assetId:t.assetId??null,description:String(t.description??t.descricao??"Importado do legado"),categoryId:t.categoryId??t.categoriaId??null,createdAt:t.createdAt??new Date().toISOString()});
  }
  state.transactions=transactions;
  state.incomeSources=first(source.incomeSources,source.incomeProfiles);
  state.incomeOccurrences=first(source.incomeOccurrences,source.pendingIncome);
  state.commitments=first(source.commitments,source.plannedPayments);
  state.recurrenceRules=first(source.recurrenceRules,source.recurring);
  state.creditCards=first(source.creditCards,source.cards).map((c,i)=>{
    const accountId="legacy-card-account-"+i;
    state.accounts.push({id:accountId,name:String(c.name??c.nome??"Cartão "+(i+1))+" · Crédito",type:"credit",openingBalanceCents:0,currency:"BRL",archivedAt:null});
    return {id:String(c.id??"legacy-card-"+i),name:String(c.name??c.nome??"Cartão "+(i+1)),accountId,limitCents:Number.isSafeInteger(c.limitCents)?c.limitCents:Math.max(1,Math.round(Number(c.limit??c.limite??0)*100)),closingDay:Math.min(31,Math.max(1,Number(c.closingDay??c.diaFechamento??1))),dueDay:Math.min(31,Math.max(1,Number(c.dueDay??c.diaVencimento??10))),active:c.active!==false};
  });
  state.assets=first(source.assets,source.patrimony);
  state.budgets=first(source.budgets,source.envelopes);
  state.shoppingLists=first(source.shoppingLists,source.shoppingQueue);
  state.goals=first(source.goals,source.goalLayers,source.reserveTargets).map((g,i)=>{
    const reserveAccountId="legacy-goal-reserve-"+i;
    state.accounts.push({id:reserveAccountId,name:String(g.name??g.title??"Reserva "+(i+1)),type:"reserve",openingBalanceCents:0,currency:"BRL",archivedAt:null});
    return {id:String(g.id??"legacy-goal-"+i),name:String(g.name??g.title??"Meta "+(i+1)),targetCents:Math.max(1,Number.isSafeInteger(g.targetCents)?g.targetCents:Math.round(Number(g.target??g.value??1)*100)),reserveAccountId,deadline:g.deadline??null,active:g.active!==false};
  });
  state.projects=first(source.projects);
  state.protectionPlans=first(source.protectionPlans,source.protection).map((p,i)=>{
    let reserveAccountId=state.accounts.some(a=>a.id===p.reserveAccountId)?p.reserveAccountId:null;
    if(!reserveAccountId){reserveAccountId="legacy-protection-reserve-"+i;state.accounts.push({id:reserveAccountId,name:"Reserva de protecção "+(i+1),type:"reserve",openingBalanceCents:0,currency:"BRL",archivedAt:null});}
    return {id:String(p.id??"legacy-protection-"+i),name:String(p.name??p.title??"Protecção "+(i+1)),kind:p.kind??"income-shock",targetCents:Math.max(1,Number.isSafeInteger(p.targetCents)?p.targetCents:Math.round(Number(p.target??1)*100)),reserveAccountId,monthlyEssentialCents:Number.isSafeInteger(p.monthlyEssentialCents)?p.monthlyEssentialCents:null,active:p.active!==false};
  });
  state.metadata={...state.metadata, importedAt:new Date().toISOString(), legacySchema:source.schemaVersion ?? source.version ?? "unknown"};
  const issues=[];
  if (rawTx.length !== transactions.length) issues.push({severity:"warning",message:(rawTx.length-transactions.length)+" movimentações não puderam ser convertidas e foram excluídas da prévia."});
  return { state, summary:{accounts:state.accounts.length,transactions:transactions.length,commitments:state.commitments.length,goals:state.goals.length,projects:state.projects.length,creditCards:state.creditCards.length}, issues };
}
export function validateLegacyImport(preview) {
  if (!preview?.state || preview.state.schemaVersion !== 3 || !Array.isArray(preview.state.accounts) || !Array.isArray(preview.state.transactions)) throw new Error("Prévia de importação legada inválida.");
  return preview.state;
}
