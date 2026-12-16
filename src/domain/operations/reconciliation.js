import { createTransaction, isISODate } from "../core/ledger.js";
import { appendAudit } from "../core/financial-state.js";
import { cardCycleForDate } from "../credit/advanced-finance.js";

const uid=()=>crypto.randomUUID();
const monthOf=date=>date.slice(0,7);
const shiftMonth=(date,offset)=>{
  const [year,month,day]=date.split("-").map(Number);
  const target=new Date(Date.UTC(year,month-1+offset,1));
  const last=new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0)).getUTCDate();
  return target.getUTCFullYear()+"-"+String(target.getUTCMonth()+1).padStart(2,"0")+"-"+String(Math.min(day,last)).padStart(2,"0");
};
const sum=(rows,key="amountCents")=>rows.reduce((total,row)=>total+Number(row[key]??0),0);
const validCents=value=>Number.isSafeInteger(value)&&value>=0;

function cardStatements(card,transactions) {
  const grouped=new Map();
  for(const tx of transactions.filter(item=>item.cardId===card.id&&item.type==="expense"&&item.status==="confirmed")){
    const cycle=tx.statementCycleId
      ? cardCycleForDate(card,tx.statementCycleId.split("|").at(-1))
      : cardCycleForDate(card,tx.date);
    const key=card.id+"|"+cycle.closingDate;
    if(!grouped.has(key))grouped.set(key,{id:key,cardId:card.id,...cycle,purchasesCents:0,chargesCents:0,paidCents:0,remainingCents:0,transactions:[]});
    const row=grouped.get(key);
    row.transactions.push(tx);
    if(tx.cardFinanceCharge)row.chargesCents+=tx.amountCents;
    else row.purchasesCents+=tx.amountCents;
  }
  const statements=[...grouped.values()].sort((a,b)=>a.closingDate.localeCompare(b.closingDate));
  const payments=transactions.filter(tx=>tx.cardId===card.id&&tx.cardPayment===true&&tx.status==="confirmed").sort((a,b)=>a.date.localeCompare(b.date));
  for(const payment of payments){
    let remaining=payment.amountCents;
    const explicit=payment.statementCycleId?statements.filter(row=>row.id===payment.statementCycleId):statements;
    const targets=payment.statementCycleId?explicit:explicit.filter(row=>row.closingDate<=payment.date);
    for(const statement of targets){
      const outstanding=statement.purchasesCents+statement.chargesCents-statement.paidCents;
      if(outstanding<=0)continue;
      const applied=Math.min(outstanding,remaining);
      statement.paidCents+=applied;remaining-=applied;
      if(remaining<=0)break;
    }
    if(remaining>0&&!payment.statementCycleId){
      for(const statement of statements){
        const outstanding=statement.purchasesCents+statement.chargesCents-statement.paidCents;
        if(outstanding<=0)continue;
        const applied=Math.min(outstanding,remaining);
        statement.paidCents+=applied;remaining-=applied;
        if(remaining<=0)break;
      }
    }
  }
  for(const row of statements)row.remainingCents=Math.max(0,row.purchasesCents+row.chargesCents-row.paidCents);
  return statements;
}

export function getCardCycleStatements(card,transactions) {
  return cardStatements(card,transactions).map(({transactions:_ignored,...row})=>row);
}

export function applyCardFinanceCharges(state,cardId,throughDate) {
  if(!isISODate(throughDate))throw new TypeError("Data de cálculo inválida.");
  const card=state.creditCards.find(item=>item.id===cardId);
  if(!card)throw new Error("Cartão não encontrado.");
  const monthlyRate=Number(card.revolvingMonthlyPercent??0);
  const lateFee=Number(card.lateFeeCents??0);
  if(!Number.isFinite(monthlyRate)||monthlyRate<0||monthlyRate>100||!validCents(lateFee))throw new RangeError("Taxa rotativa ou multa inválida.");
  let transactions=[...state.transactions];
  let created=0;
  const statements=cardStatements(card,transactions);
  for(const statement of statements){
    if(statement.dueDate>=throughDate)continue;
    const firstLate=shiftMonth(statement.dueDate,0);
    const feeDate=new Date(statement.dueDate+"T00:00:00.000Z");
    feeDate.setUTCDate(feeDate.getUTCDate()+1);
    const feeISO=feeDate.toISOString().slice(0,10);
    const balanceAt=(cutoff,inclusive=true)=>{
      const eligible=transactions.filter(tx=>inclusive?tx.date<=cutoff:tx.date<cutoff);
      return cardStatements(card,eligible).find(row=>row.id===statement.id)?.remainingCents??0;
    };
    if(lateFee>0&&throughDate>=feeISO&&balanceAt(statement.dueDate,true)>0){
      const id="card-late-fee-"+card.id+"-"+statement.closingDate;
      if(!transactions.some(tx=>tx.id===id)){
        transactions.push(createTransaction({id,type:"expense",status:"confirmed",amountCents:lateFee,date:feeISO,accountId:card.accountId,description:"Encargo por atraso · "+card.name,categoryId:"interest-fees",cardId,cardFinanceCharge:true,statementCycleId:statement.id}));
        created++;
      }
    }
    if(monthlyRate<=0)continue;
    let period=new Date(statement.dueDate+"T00:00:00.000Z");
    period.setUTCDate(1);
    period.setUTCMonth(period.getUTCMonth()+1);
    while(period.toISOString().slice(0,10)<=throughDate){
      const periodISO=period.toISOString().slice(0,10);
      const periodKey=period.toISOString().slice(0,7);
      const id="card-revolving-interest-"+card.id+"-"+statement.closingDate+"-"+periodKey;
      if(!transactions.some(tx=>tx.id===id)){
        const balance=balanceAt(periodISO,false);
        if(balance<=0)break;
        const interest=Math.round(balance*monthlyRate/100);
        if(interest>0){
          transactions.push(createTransaction({id,type:"expense",status:"confirmed",amountCents:interest,date:periodISO,accountId:card.accountId,description:"Juros rotativos "+periodKey+" · "+card.name,categoryId:"interest-fees",cardId,cardFinanceCharge:true,statementCycleId:statement.id}));
          created++;
        }
      }
      period.setUTCMonth(period.getUTCMonth()+1);
    }
  }
  if(!created)return {...state,result:{created:0}};
  const next=appendAudit({...state,transactions},"card-finance-charges-applied","creditCards",cardId,{created,throughDate});
  return {...next,result:{created}};
}

export function rolloverOverdueUtilityBills(state,asOfDate) {
  if(!isISODate(asOfDate))throw new TypeError("Data de referência inválida.");
  const original=state.financialWorkspace?.utilityBills??[];
  const bills=[...original];
  const additions=[];
  const updates=new Map();
  const queue=[...original];
  const processed=new Set();
  for(let index=0;index<queue.length&&index<5000;index++){
    const bill=queue[index];
    if(!bill?.id||processed.has(bill.id))continue;
    processed.add(bill.id);
    if(!isISODate(bill.dueDate)||bill.dueDate>=asOfDate||bill.status==="paid")continue;
    const existingChild=bills.find(item=>item.carriedFromBillId===bill.id||item.rolledOverFrom===bill.id);
    if(existingChild){updates.set(bill.id,{...bill,status:"rolled-over",rolledOverTo:existingChild.id,rolledOverCents:existingChild.amountCents??0});queue.push(existingChild);continue;}
    const payments=Array.isArray(bill.payments)?bill.payments:[];
    const total=Number(bill.actualAmountCents??bill.amountCents??0);
    const paid=sum(payments);
    const remaining=Number.isSafeInteger(bill.remainingCents)?bill.remainingCents:total-paid;
    if(!Number.isSafeInteger(total)||remaining<=0)continue;
    const nextDue=shiftMonth(bill.dueDate,1);
    const id="bill-rollover-"+bill.id+"-"+monthOf(nextDue);
    if(bills.some(item=>item.id===id)||additions.some(item=>item.id===id))continue;
    const child={...bill,id,cycleMonth:monthOf(nextDue),referenceMonth:monthOf(nextDue),dueDate:nextDue,amountCents:remaining,actualAmountCents:remaining,paidCents:0,remainingCents:remaining,payments:[],status:"open",carriedForward:true,carriedFromBillId:bill.id,rolledOverFrom:bill.id,rolledOverTo:null,createdAt:new Date().toISOString()};
    additions.push(child);bills.push(child);queue.push(child);
    updates.set(bill.id,{...bill,status:"rolled-over",rolledOverTo:id,rolledOverCents:remaining,remainingCents:remaining});
  }
  if(!additions.length&&!updates.size)return {...state,result:{created:0}};
  const nextBills=[...original,...additions].map(bill=>updates.get(bill.id)??bill);
  const next=appendAudit({...state,financialWorkspace:{...state.financialWorkspace,utilityBills:nextBills}},"utility-bills-rolled-over","utilityBills",null,{created:additions.length,asOfDate,ids:additions.map(item=>item.id)});
  return {...next,result:{created:additions.length}};
}

export function recordMeterReading(state,{utility,meterId="main",readingValue,readingDate,unit="kWh",unitPriceCents=null,fixedChargesCents=0,billId=null}) {
  if(!["water","electricity","gas"].includes(utility))throw new TypeError("Tipo de medição inválido.");
  if(!String(meterId).trim())throw new TypeError("Identificador do contador obrigatório.");
  if(!Number.isFinite(readingValue)||readingValue<0)throw new RangeError("Leitura inválida.");
  if(!isISODate(readingDate))throw new TypeError("Data da leitura inválida.");
  if(!validCents(fixedChargesCents))throw new RangeError("Encargos fixos inválidos.");
  if(unitPriceCents!==null&&(!Number.isSafeInteger(unitPriceCents)||unitPriceCents<0))throw new RangeError("Preço unitário inválido.");
  const rows=(state.financialWorkspace?.meterReadings??[]).filter(row=>row.utility===utility&&String(row.meterId??"main")===String(meterId)&&isISODate(row.readingDate)&&row.readingValue!==null&&row.readingValue!==undefined&&row.readingValue!==""&&Number.isFinite(Number(row.readingValue))).sort((a,b)=>a.readingDate.localeCompare(b.readingDate));
  if(rows.some(row=>row.readingDate===readingDate))throw new Error("Já existe uma leitura para este contador nesta data.");
  const previous=rows.filter(row=>row.readingDate<readingDate).at(-1)??null;
  if(previous&&readingValue<Number(previous.readingValue))throw new RangeError("A leitura actual não pode ser inferior à anterior sem registar uma troca ou reinício do contador.");
  const consumption=previous?readingValue-Number(previous.readingValue):null;
  const variableCents=consumption!==null&&unitPriceCents!==null?Math.round(consumption*unitPriceCents):null;
  const reading={id:uid(),utility,meterId:String(meterId),readingValue,previousReadingValue:previous?.readingValue??null,previousReadingDate:previous?.readingDate??null,readingDate,consumption,unit,unitPriceCents,variableCents,fixedChargesCents,estimatedTotalCents:variableCents===null?null:variableCents+fixedChargesCents,billId,createdAt:new Date().toISOString()};
  const next=appendAudit({...state,financialWorkspace:{...state.financialWorkspace,meterReadings:[...(state.financialWorkspace.meterReadings??[]),reading]}},"meter-reading-recorded","meterReadings",reading.id,{utility,meterId,consumption});
  return {...next,result:reading};
}

export function reconcileUtilityBillToMeter(state,billId,readingId,{billedConsumption=null,billedAmountCents=null,toleranceCents=100}={}) {
  const bill=(state.financialWorkspace?.utilityBills??[]).find(item=>item.id===billId);
  const reading=(state.financialWorkspace?.meterReadings??[]).find(item=>item.id===readingId);
  if(!bill||!reading)throw new Error("Conta ou leitura não encontrada.");
  if(!validCents(toleranceCents))throw new RangeError("Tolerância inválida.");
  const expectedConsumption=reading.consumption;
  const consumptionDifference=billedConsumption===null||expectedConsumption===null?null:Number(billedConsumption)-expectedConsumption;
  const expectedAmount=reading.estimatedTotalCents;
  const amountDifference=billedAmountCents===null||expectedAmount===null?null:Number(billedAmountCents)-expectedAmount;
  const status=consumptionDifference===null&&amountDifference===null?"insufficient-data":
    (consumptionDifference!==null&&Math.abs(consumptionDifference)>0.000001)||(amountDifference!==null&&Math.abs(amountDifference)>toleranceCents)?"mismatch":"matched";
  const reconciliation={id:uid(),billId,readingId,expectedConsumption,billedConsumption,consumptionDifference,expectedAmountCents:expectedAmount,billedAmountCents,amountDifferenceCents:amountDifference,toleranceCents,status,checkedAt:new Date().toISOString()};
  const bills=(state.financialWorkspace.utilityBills??[]).map(item=>item.id===billId?{...item,meterReconciliations:[...(item.meterReconciliations??[]),reconciliation],meterReconciliationStatus:status}:item);
  const next=appendAudit({...state,financialWorkspace:{...state.financialWorkspace,utilityBills:bills}},"utility-meter-reconciled","utilityBills",billId,{readingId,status,consumptionDifference,amountDifference});
  return {...next,result:reconciliation};
}

export function inventoryExpiryReport(batches,asOfDate,warningDays=30) {
  if(!isISODate(asOfDate)||!Number.isInteger(warningDays)||warningDays<0||warningDays>365)throw new RangeError("Parâmetros de validade inválidos.");
  const horizon=new Date(asOfDate+"T00:00:00.000Z");horizon.setUTCDate(horizon.getUTCDate()+warningDays);
  const end=horizon.toISOString().slice(0,10);
  return batches.filter(batch=>Number(batch.quantityRemaining)>0&&isISODate(batch.expiryDate)).map(batch=>({...batch,expiryState:batch.expiryDate<asOfDate?"expired":batch.expiryDate<=end?"expiring-soon":"valid"})).sort((a,b)=>a.expiryDate.localeCompare(b.expiryDate));
}

export function receiveInventoryBatch(state,{productId,productName,batchCode,quantity,unit="un",receivedDate,expiryDate,unitCostCents,store="",accountId,minimumQuantity=0}) {
  if(!String(productId??"").trim()||!String(productName??"").trim()||!String(batchCode??"").trim())throw new TypeError("Produto e lote são obrigatórios.");
  if(!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(minimumQuantity)||minimumQuantity<0)throw new RangeError("Quantidade ou stock mínimo inválido.");
  if(!isISODate(receivedDate)||!isISODate(expiryDate)||expiryDate<receivedDate)throw new TypeError("Datas do lote inválidas.");
  if(!Number.isSafeInteger(unitCostCents)||unitCostCents<0)throw new RangeError("Custo unitário inválido.");
  if(!state.accounts.some(account=>account.id===accountId&&account.type!=="credit"))throw new Error("Conta de pagamento inexistente.");
  const batches=state.financialWorkspace?.inventoryBatches??[];
  if(batches.some(batch=>batch.productId===productId&&batch.batchCode===batchCode))throw new Error("Este lote já está cadastrado para o produto.");
  const totalCents=Math.round(quantity*unitCostCents);
  if(!Number.isSafeInteger(totalCents)||totalCents<=0)throw new RangeError("Custo total inválido.");
  const batch={id:uid(),productId,productName,batchCode:String(batchCode).trim(),quantityReceived:quantity,quantityRemaining:quantity,unit,receivedDate,expiryDate,unitCostCents,store:String(store??""),minimumQuantity,createdAt:new Date().toISOString()};
  const transaction=createTransaction({id:"inventory-purchase-"+batch.id,type:"expense",status:"confirmed",amountCents:totalCents,date:receivedDate,accountId,description:"Entrada de stock · "+productName+" · Lote "+batch.batchCode,categoryId:"shopping",stockProductId:productId,batchId:batch.id});
  const movement={id:uid(),productId,productName,quantityDelta:quantity,movement:"purchase",batchId:batch.id,batchCode:batch.batchCode,minimumQuantity,unit,date:receivedDate,unitPriceCents:unitCostCents,store,transactionId:transaction.id,createdAt:new Date().toISOString()};
  const next=appendAudit({...state,transactions:[...state.transactions,transaction],financialWorkspace:{...state.financialWorkspace,inventoryBatches:[...batches,batch],productStock:[...state.financialWorkspace.productStock,movement]}},"inventory-batch-received","inventoryBatches",batch.id,{productId,batchCode:batch.batchCode,quantity,expiryDate,transactionId:transaction.id});
  return {...next,result:{batch,transaction,movement}};
}

export function consumeInventoryFEFO(state,{productId,quantity,date}) {
  if(!Number.isFinite(quantity)||quantity<=0||!isISODate(date))throw new RangeError("Quantidade ou data de consumo inválida.");
  const batches=state.financialWorkspace?.inventoryBatches??[];
  const available=batches.filter(batch=>batch.productId===productId&&batch.quantityRemaining>0&&batch.expiryDate>=date).sort((a,b)=>a.expiryDate.localeCompare(b.expiryDate)||a.receivedDate.localeCompare(b.receivedDate));
  const total=available.reduce((n,batch)=>n+batch.quantityRemaining,0);
  if(total+1e-9<quantity)throw new Error("Stock válido insuficiente para consumir esta quantidade.");
  let remaining=quantity;
  const allocations=[];
  const remainingByBatch=new Map(batches.map(batch=>[batch.id,Number(batch.quantityRemaining)]));
  for(const batch of available){
    if(remaining<=0)break;
    const take=Math.min(Number(batch.quantityRemaining),remaining);
    if(take<=0)continue;
    remainingByBatch.set(batch.id,Number(batch.quantityRemaining)-take);
    remaining-=take;
    allocations.push({batchId:batch.id,batchCode:batch.batchCode,quantity:take,expiryDate:batch.expiryDate});
  }
  const updated=batches.map(batch=>remainingByBatch.has(batch.id)
    ? {...batch,quantityRemaining:remainingByBatch.get(batch.id)} : batch);
  const sample=batches.find(batch=>batch.productId===productId);
  const movement={id:uid(),productId,productName:sample?.productName??"Produto",quantityDelta:-quantity,movement:"consumption",date,unit:sample?.unit??"un",batchAllocations:allocations,createdAt:new Date().toISOString()};
  const next=appendAudit({...state,financialWorkspace:{...state.financialWorkspace,inventoryBatches:updated,productStock:[...state.financialWorkspace.productStock,movement]}},"inventory-fefo-consumption","inventoryBatches",productId,{quantity,allocations});
  return {...next,result:{movement,allocations}};
}

function adjustCurrentCarriedBill(bills,sourceBill,delta,asOfDate) {
  if(!sourceBill?.rolledOverTo||!delta)return bills;
  let current=sourceBill;
  const seen=new Set();
  while(current.rolledOverTo&&!seen.has(current.id)){
    seen.add(current.id);
    const next=bills.find(item=>item.id===current.rolledOverTo);
    if(!next)break;
    current=next;
  }
  if(current.id===sourceBill.id)return bills;
  const total=Number(current.actualAmountCents??current.amountCents??0);
  const paid=(current.payments??[]).filter(payment=>payment.status!=="reversed").reduce((sum,payment)=>sum+Number(payment.amountCents||0),0);
  const adjustedTotal=total+delta;
  if(!Number.isSafeInteger(adjustedTotal)||adjustedTotal<paid||adjustedTotal<0)throw new RangeError("A alteração do pagamento histórico criaria um saldo incompatível com os pagamentos do ciclo actual.");
  const remaining=adjustedTotal-paid;
  const status=remaining===0?"paid":current.dueDate&&current.dueDate<asOfDate?"overdue":paid>0?"partial":"open";
  return bills.map(item=>item.id===current.id?{...item,amountCents:adjustedTotal,actualAmountCents:adjustedTotal,remainingCents:remaining,status}:item);
}

export function reverseTransactionWithAudit(state,transactionId,reason) {
  const tx=state.transactions.find(item=>item.id===transactionId);
  if(!tx)throw new Error("Movimentação não encontrada.");
  if(tx.reversedAt||state.transactions.some(item=>item.reversesTransactionId===transactionId))throw new Error("Esta movimentação já foi revertida.");
  if(tx.status!=="confirmed")throw new Error("Só movimentações confirmadas podem ser revertidas.");
  const note=String(reason??"").trim();
  if(note.length<3)throw new TypeError("Informe o motivo da reversão.");
  if(tx.batchId){
    const consumed=(state.financialWorkspace?.productStock??[]).some(row=>(row.batchAllocations??[]).some(allocation=>allocation.batchId===tx.batchId));
    if(consumed)throw new Error("Este lote já teve consumo registado. Faça um acerto de inventário em vez de reverter a compra original.");
  }
  const now=new Date().toISOString();
  const transactions=state.transactions.map(item=>item.id===transactionId?{...item,status:"cancelled",reversedAt:now,reversalReason:note}:item);
  let financialWorkspace=state.financialWorkspace;
  if(tx.utilityBillId){
    const sourceBill=(financialWorkspace?.utilityBills??[]).find(bill=>bill.id===tx.utilityBillId);
    let foundPayment=false;
    let bills=(financialWorkspace?.utilityBills??[]).map(bill=>{
      if(bill.id!==tx.utilityBillId)return bill;
      const payments=(bill.payments??[]).map(payment=>{
        if(payment.transactionId!==transactionId)return payment;
        foundPayment=true;
        return {...payment,status:"reversed",reversedAt:now,reversalReason:note};
      });
      const paidCents=payments.filter(payment=>payment.status!=="reversed").reduce((total,payment)=>total+Number(payment.amountCents||0),0);
      const total=Number(bill.actualAmountCents??bill.amountCents??0);
      const remainingCents=Math.max(0,total-paidCents);
      const status=remainingCents===0?"paid":bill.rolledOverTo?"rolled-over":bill.dueDate&&bill.dueDate<now.slice(0,10)?"overdue":paidCents>0?"partial":"open";
      return {...bill,payments,paidCents,remainingCents,status};
    });
    if(!sourceBill||!foundPayment)throw new Error("O pagamento associado à factura não foi encontrado. Reconcilie a factura antes de reverter.");
    bills=adjustCurrentCarriedBill(bills,sourceBill,tx.amountCents,now.slice(0,10));
    financialWorkspace={...financialWorkspace,utilityBills:bills};
  }
  if(tx.batchId){
    financialWorkspace={
      ...financialWorkspace,
      inventoryBatches:(financialWorkspace.inventoryBatches??[]).map(batch=>batch.id===tx.batchId?{...batch,status:"reversed",quantityRemaining:0,reversedAt:now,reversalReason:note}:batch),
      productStock:(financialWorkspace.productStock??[]).map(row=>row.batchId===tx.batchId?{...row,status:"reversed",reversedAt:now}:row)
    };
  }
  const next=appendAudit({...state,transactions,financialWorkspace},"transaction-reversed","transactions",transactionId,{reason:note,original:{...tx}});
  return next;
}

export function editTransactionWithAudit(state,transactionId,input,reason) {
  const tx=state.transactions.find(item=>item.id===transactionId);
  if(!tx)throw new Error("Movimentação não encontrada.");
  if(tx.status!=="confirmed")throw new Error("Só movimentações confirmadas podem ser editadas.");
  if(state.transactions.some(item=>item.replacesTransactionId===transactionId||item.reversesTransactionId===transactionId))throw new Error("Esta movimentação já foi substituída ou revertida.");
  if(tx.batchId)throw new Error("Entradas de lote não podem ser editadas isoladamente. Reverta o lote e registe a entrada correcta.");
  const note=String(reason??"").trim();
  if(note.length<3)throw new TypeError("Informe o motivo da edição.");
  const replacement=createTransaction({...tx,...input,id:uid(),status:"confirmed"});
  if(!state.accounts.some(account=>account.id===replacement.accountId))throw new Error("Conta de origem inexistente.");
  if(replacement.type==="transfer"&&!state.accounts.some(account=>account.id===replacement.destinationAccountId))throw new Error("Conta de destino inexistente.");
  let financialWorkspace=state.financialWorkspace;
  if(tx.utilityBillId){
    let found=false;
    let bills=(financialWorkspace?.utilityBills??[]).map(bill=>{
      if(bill.id!==tx.utilityBillId)return bill;
      const payments=(bill.payments??[]);
      const originalPayment=payments.find(payment=>payment.transactionId===transactionId);
      if(!originalPayment)throw new Error("O pagamento associado à factura não foi encontrado. Reconcilie a factura antes de editar.");
      found=true;
      const paidWithoutOriginal=payments.filter(payment=>payment.transactionId!==transactionId&&payment.status!=="reversed").reduce((total,payment)=>total+Number(payment.amountCents||0),0);
      const total=Number(bill.actualAmountCents??bill.amountCents??0);
      if(replacement.amountCents>total-paidWithoutOriginal)throw new RangeError("O novo valor ultrapassa o saldo disponível da factura.");
      const updatedPayments=payments.map(payment=>payment.transactionId===transactionId?{...payment,transactionId:replacement.id,id:replacement.id,amountCents:replacement.amountCents,date:replacement.date}:payment);
      const paidCents=paidWithoutOriginal+replacement.amountCents;
      const remainingCents=Math.max(0,total-paidCents);
      const status=remainingCents===0?"paid":bill.rolledOverTo?"rolled-over":bill.dueDate&&bill.dueDate<replacement.date?"overdue":paidCents>0?"partial":"open";
      return {...bill,payments:updatedPayments,paidCents,remainingCents,status};
    });
    if(!found)throw new Error("A factura associada não existe. Reconcilie os dados antes de editar.");
    const sourceBill=(financialWorkspace?.utilityBills??[]).find(bill=>bill.id===tx.utilityBillId);
    const originalPayment=sourceBill?.payments?.find(payment=>payment.transactionId===transactionId);
    if(sourceBill&&originalPayment) bills=adjustCurrentCarriedBill(bills,sourceBill,originalPayment.amountCents-replacement.amountCents,replacement.date);
    financialWorkspace={...financialWorkspace,utilityBills:bills};
  }
  const old={...tx,status:"cancelled",replacedAt:new Date().toISOString(),replacementReason:note};
  const next=appendAudit({...state,financialWorkspace,transactions:[...state.transactions.map(item=>item.id===transactionId?old:item),{...replacement,replacesTransactionId:transactionId,editReason:note}]},"transaction-edited","transactions",transactionId,{reason:note,original:{...tx},replacement:{...replacement}});
  return next;
}

export function analyseSeasonalSpending(transactions,{throughMonth=null,months=36}={}) {
  if(!Number.isInteger(months)||months<12||months>120)throw new RangeError("A janela sazonal deve ter entre 12 e 120 meses.");
  const reference=throughMonth??new Date().toISOString().slice(0,7);
  if(!/^\d{4}-\d{2}$/.test(reference))throw new TypeError("Mês de referência inválido.");
  const [year,month]=reference.split("-").map(Number);
  if(month<1||month>12)throw new TypeError("Mês de referência inválido.");
  const history=[];
  for(let offset=months-1;offset>=0;offset--){
    const date=new Date(Date.UTC(year,month-1-offset,1));
    const key=date.getUTCFullYear()+"-"+String(date.getUTCMonth()+1).padStart(2,"0");
    const rows=transactions.filter(tx=>tx.status==="confirmed"&&tx.type==="expense"&&!tx.cardPayment&&isISODate(tx.date)&&monthOf(tx.date)===key);
    history.push({month:key,year:date.getUTCFullYear(),monthNumber:date.getUTCMonth()+1,expenseCents:sum(rows),count:rows.length});
  }
  const groups=Array.from({length:12},(_,index)=>{
    const rows=history.filter(row=>row.monthNumber===index+1);
    const values=rows.map(row=>row.expenseCents);
    const mean=values.length?values.reduce((a,b)=>a+b,0)/values.length:0;
    const variance=values.length>1?values.reduce((total,value)=>total+(value-mean)**2,0)/(values.length-1):null;
    const standardDeviation=variance===null?null:Math.sqrt(variance);
    const standardError=standardDeviation===null?null:standardDeviation/Math.sqrt(values.length);
    const margin=standardError===null?null:1.96*standardError;
    return {monthNumber:index+1,samples:values.length,meanCents:Math.round(mean),standardDeviationCents:standardDeviation===null?null:Math.round(standardDeviation),lower95Cents:margin===null?null:Math.max(0,Math.round(mean-margin)),upper95Cents:margin===null?null:Math.round(mean+margin),sufficientSamples:values.length>=3};
  });
  const overall=history.map(row=>row.expenseCents);
  const overallMean=overall.reduce((a,b)=>a+b,0)/Math.max(1,overall.length);
  const overallSD=overall.length>1?Math.sqrt(overall.reduce((n,value)=>n+(value-overallMean)**2,0)/(overall.length-1)):null;
  return {history,seasonality:groups,observations:history.filter(row=>row.count>0).length,windowMonths:months,method:"Média por mês do calendário; intervalo aproximado de 95% baseado no erro-padrão, apenas descritivo e dependente da cobertura dos dados.",overallMeanCents:Math.round(overallMean),overallStandardDeviationCents:overallSD===null?null:Math.round(overallSD),confidence:history.filter(row=>row.count>0).length>=24?"moderate":history.filter(row=>row.count>0).length>=12?"low":"insufficient"};
}
