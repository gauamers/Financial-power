(function installPorquinhoV13(){
  'use strict';
  if (window.PORQUINHO_V13) return;

  const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
  const cents = v => Math.max(0, Math.round(num(v)));
  const cash = v => Math.max(0, Math.round(num(v)));
  const monthKey = v => String(v || '').slice(0, 7);
  const safe = v => typeof escapeHTML === 'function' ? escapeHTML(String(v ?? '')) : String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const addDays = (iso, days) => {
    const d = new Date(`${iso}T12:00:00`);
    d.setDate(d.getDate() + Number(days || 0));
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };
  const monthDistance = (a,b) => {
    const [ay,am] = String(a).split('-').map(Number), [by,bm] = String(b).split('-').map(Number);
    return (by-ay)*12 + bm-am;
  };
  const formatMoney = v => typeof money === 'function' ? money(cents(v)) : `R$ ${(cents(v)/100).toFixed(2)}`;
  const current = () => typeof currentMonth === 'function' ? currentMonth() : new Date().toISOString().slice(0,7);
  const today = () => typeof todayISO === 'function' ? todayISO() : new Date().toISOString().slice(0,10);
  const dateLabel = v => typeof dateBR === 'function' ? dateBR(v) : v;
  const monthLabel = v => typeof monthBR === 'function' ? monthBR(v) : v;
  const toastMsg = (msg, type='info') => { if (typeof toast === 'function') toast(msg,type); };
  const pfxSafe = () => typeof pfx === 'function' ? pfx() : (state.advancedFinance ||= {});
  const v12Safe = () => {
    const a = pfxSafe();
    if (!a.v12 || typeof a.v12 !== 'object') a.v12 = {};
    a.v12.utilityCarryVersion = 1;
    return a.v12;
  };
  const getBills = () => (typeof pfxV11Data === 'function' ? pfxV11Data().utilityBills : pfxSafe().utilityBills) || [];
  const getCards = () => (typeof pfxV11Data === 'function' ? pfxV11Data().creditCards : pfxSafe().creditCards) || [];
  const transactionRows = () => Array.isArray(state.transactions) ? state.transactions : [];

  function utilityAllocations(tx){
    if (Array.isArray(tx.utilityBillAllocations) && tx.utilityBillAllocations.length) {
      return tx.utilityBillAllocations.map(a=>({month:monthKey(a.month),amountCents:cents(a.amountCents)})).filter(a=>/^\d{4}-\d{2}$/.test(a.month)&&a.amountCents>0);
    }
    const m = monthKey(tx.utilityBillMonth || tx.date);
    return /^\d{4}-\d{2}$/.test(m) ? [{month:m, amountCents:cents(tx.amountCents)}] : [];
  }
  function utilityTransactions(billId){
    return transactionRows().filter(t=>t.type==='expense' && t.utilityBillId===billId);
  }
  function allocationsByMonth(billId, asOfMonth=null){
    const paid = new Map(), closed = new Set(), asOf=asOfMonth?monthKey(asOfMonth):null;
    // Compactação >36 meses conserva apenas pagamentos agregados por competência.
    const compactBill=getBills().find(b=>b.id===billId);
    Object.entries(compactBill?.retainedUtilityPayments||{}).forEach(([cycleMonth,record])=>{
      let retained=0;Object.entries(record.paidByPaymentMonth||{}).forEach(([paymentMonth,value])=>{if(!asOf||paymentMonth<=asOf)retained+=cents(value);});
      if(retained)paid.set(cycleMonth,(paid.get(cycleMonth)||0)+retained);
      if(record.closedAtMonth&&(!asOf||record.closedAtMonth<=asOf))closed.add(cycleMonth);
    });
    utilityTransactions(billId).filter(tx=>!asOf||monthKey(tx.date)<=asOf).forEach(tx=>{
      utilityAllocations(tx).forEach(a=>paid.set(a.month,(paid.get(a.month)||0)+a.amountCents));
      (Array.isArray(tx.utilityBillClosedMonths)?tx.utilityBillClosedMonths:[]).forEach(m=>closed.add(monthKey(m)));
      // Backwards compatibility with V11/V12 records.
      if (tx.utilityBillCycleClosed===true && tx.utilityBillMonth) closed.add(monthKey(tx.utilityBillMonth));
      if (tx.utilityBillCycleClosed===undefined && !Array.isArray(tx.utilityBillAllocations) && tx.utilityBillMonth && monthKey(tx.utilityBillMonth)<current()) closed.add(monthKey(tx.utilityBillMonth));
    });
    return {paid,closed};
  }
  function cycleAmount(bill, month, paidCents=0){
    const saved = bill.cycleAmounts && cents(bill.cycleAmounts[month]);
    // An entered invoice amount is authoritative. Never raise it to match a payment,
    // otherwise the audit could silently conceal an accidental overpayment.
    if (saved>0) return saved;
    const configured = month===current() && typeof pfxV11UtilityAmount==='function'
      ? cents(pfxV11UtilityAmount(bill))
      : cents(bill.amountCents || (typeof pfxV11UtilityAmount==='function' ? pfxV11UtilityAmount(bill) : 0));
    // Older variable bills cannot be reconstructed exactly without their old invoice.
    // Keep the configured estimate, and show the uncertainty in the arrears panel.
    return configured;
  }
  function utilityCycles(bill, targetMonth){
    const end = monthKey(targetMonth || current());
    const txRows=utilityTransactions(bill.id).filter(t=>monthKey(t.date)<=end);
    const txMonths = txRows.map(t=>monthKey(t.utilityBillMonth || t.date)).filter(x=>/^\d{4}-\d{2}$/.test(x));
    const start = monthKey(bill.createdAt || '') || txMonths.sort()[0] || current();
    const every = Math.max(1, Math.min(12, Math.floor(num(bill.billingEveryMonths)||1)));
    const distance = monthDistance(start,end);
    if (distance < 0) return [];
    const {paid,closed} = allocationsByMonth(bill.id,end);
    const out=[];
    const steps=Math.min(240, Math.floor(distance/every)+1);
    for(let i=0;i<steps;i++){
      const m = typeof shiftMonth==='function' ? shiftMonth(start,i*every) : start;
      const paidCents = cents(paid.get(m)||0);
      const estimate = cycleAmount(bill,m,paidCents);
      const legacyClosed = txRows.some(t=>monthKey(t.utilityBillMonth)===m && (t.utilityBillCycleClosed===true || (t.utilityBillCycleClosed===undefined && !Array.isArray(t.utilityBillAllocations) && m<current())));
      const isClosed = closed.has(m) || legacyClosed || (estimate>0 && paidCents>=estimate);
      const remainingCents = isClosed ? 0 : Math.max(0,estimate-paidCents);
      const dueDate = typeof parseMonthDate==='function' ? parseMonthDate(m,Math.max(1,Math.min(31,Number(bill.dueDay)||10))) : `${m}-10`;
      out.push({month:m,dueDate,amountCents:estimate,paidCents,remainingCents,closed:isClosed,overdue:remainingCents>0 && dueDate<today()});
    }
    return out;
  }
  function utilityRows(month=current()){
    const target=monthKey(month), result=[];
    getBills().filter(b=>b.active!==false).forEach(b=>{
      const cycles=utilityCycles(b,target);
      const currentCycle=cycles.find(c=>c.month===target)||null;
      const openCycles=cycles.filter(c=>c.remainingCents>0);
      const arrearsCycles=openCycles.filter(c=>c.month<target);
      if(!currentCycle && !openCycles.length) return;
      const firstOpen=openCycles[0]||null;
      const dueDate=currentCycle?.dueDate || firstOpen?.dueDate || (typeof parseMonthDate==='function'?parseMonthDate(target,Number(b.dueDay)||10):`${target}-10`);
      const arrearsCents=arrearsCycles.reduce((n,c)=>n+c.remainingCents,0);
      const currentRemainingCents=currentCycle?.remainingCents||0;
      const remainingCents=openCycles.reduce((n,c)=>n+c.remainingCents,0);
      const overdueCycles=openCycles.filter(c=>c.overdue);
      const oldest=firstOpen;
      result.push({
        bill:b,targetMonth:target,date:currentCycle?.dueDate||dueDate,currentDueDate:currentCycle?.dueDate||dueDate,
        paid:openCycles.length===0,cyclePaid:!!currentCycle?.closed,
        amountCents:currentCycle?.amountCents||cents(b.amountCents||0),
        paidCents:currentCycle?.paidCents||0,remainingCents,currentRemainingCents,arrearsCents,
        partial:!!currentCycle && currentCycle.paidCents>0 && !currentCycle.closed,
        openCycles,overdueCyclesCount:overdueCycles.length,
        lateMonths:oldest?Math.max(0,monthDistance(oldest.month,current())):0,
        oldestOpenMonth:oldest?.month||null,oldestDueDate:oldest?.dueDate||null,
        oldestUncertain:!!(b.variable && openCycles.some(c=>!b.cycleAmounts?.[c.month] && c.month<current()))
      });
    });
    return result;
  }
  function billPaid(bill,month){
    const c=utilityCycles(bill,month).find(x=>x.month===monthKey(month));
    return !!c?.closed;
  }
  function utilityReconciliation(billId,month,expectedAmount=0,dueDate=''){
    const bill=getBills().find(b=>b.id===billId);if(!bill)return null;
    const target=monthKey(month),cycle=utilityCycles(bill,target).find(c=>c.month===target);if(!cycle)return null;
    const expected=cents(cycle.amountCents||expectedAmount),paid=cents(cycle.paidCents),remaining=Math.max(0,expected-paid);
    const tx=utilityTransactions(billId).filter(t=>utilityAllocations(t).some(a=>a.month===target)).sort((a,b)=>a.date.localeCompare(b.date));
    const status=remaining===0?'Confirmado':paid>0?'Parcial':cycle.dueDate<today()?'Atrasado':'Pendente';
    const last=tx[tx.length-1];
    const detail=`Total pago nesta competência ${formatMoney(paid)} · factura ${formatMoney(expected)} · restante ${formatMoney(remaining)} · ${tx.length} lançamento(s) alocado(s)${last?` · último em ${dateLabel(last.date)}`:''}${bill.variable&&!bill.cycleAmounts?.[target]&&target<current()?' · valor histórico estimado':''}`;
    return {expected,paid,remaining,status,detail,dueDate:cycle.dueDate||dueDate};
  }
  function utilityArrearsReconciliation(billId,month,expectedAmount=0,dueDate=''){
    const bill=getBills().find(b=>b.id===billId);if(!bill)return null;
    const target=monthKey(month),asOfCurrent=target>current(),row=utilityRows(asOfCurrent?current():target).find(r=>r.bill.id===billId);if(!row)return null;
    const tx=asOfCurrent?[]:utilityTransactions(billId).filter(t=>monthKey(t.date)===target).sort((a,b)=>a.date.localeCompare(b.date));
    const paid=tx.reduce((n,t)=>n+utilityAllocations(t).filter(a=>a.month<target).reduce((m,a)=>m+a.amountCents,0),0);
    // utilityRows already subtracts allocations made by the end of its as-of month.
    // Reconstruct opening arrears for the current/past month; future events assume the current opening balance.
    const remaining=cents(row.arrearsCents),expected=asOfCurrent?remaining:remaining+paid,futureDue=asOfCurrent?(utilityRows(target).find(r=>r.bill.id===billId)?.currentDueDate||dueDate):null,due=asOfCurrent?futureDue:target===current()&&row.oldestDueDate&&row.oldestDueDate<today()?row.oldestDueDate:(row.currentDueDate||dueDate);
    const status=remaining===0?'Confirmado':paid>0?'Parcial':due<today()?'Atrasado':'Pendente';
    const detail=`Saldo antigo no início do mês ${formatMoney(expected)} · abatido neste mês ${formatMoney(paid)} · ainda em aberto ${formatMoney(remaining)} · ${row.overdueCyclesCount} competência(s) vencida(s)`;
    return {expected,paid,remaining,status,detail,dueDate:due};
  }
  const oldProjectedForV13=window.porqProjectedOccurrences;
  if(typeof oldProjectedForV13==='function'&&!oldProjectedForV13.__porqV13Arrears){
    const linkedProjection=function(month){
      const rows=oldProjectedForV13.apply(this,arguments)||[];
      return rows.flatMap(item=>{
        if(item?.kind!=='utility')return [item];
        const row=utilityRows(month).find(r=>r.bill.id===item.id);if(!row)return [item];
        const currentAmount=row.currentRemainingCents;
        const currentEvent={...item,amountCents:currentAmount,date:row.currentDueDate||item.date,paid:currentAmount<=0};
        const out=[currentEvent];
        const requestedSettleMonth=String(row.bill.arrearsExpectedMonth||current()),settleMonth=requestedSettleMonth<current()?current():requestedSettleMonth;
        const openingArrears=utilityRows(current()).find(r=>r.bill.id===row.bill.id)?.arrearsCents||0;
        if(monthKey(month)===settleMonth&&openingArrears>0){
          out.push({kind:'utility-arrears',id:row.bill.id,key:`utility-arrears:${row.bill.id}:${settleMonth}`,date:settleMonth===current()&&row.date<today()?today():row.currentDueDate,title:`Saldo atrasado · ${row.bill.name}`,amountCents:openingArrears,categoryId:row.bill.categoryId||'moradia',account:'checking',paid:false,active:true});
        }
        return out;
      });
    };
    linkedProjection.__porqV13Arrears=true;window.porqProjectedOccurrences=linkedProjection;
  }

  // Replace the old single-cycle view with a balance made of all open billing periods.
  window.pfxV11UtilityRows = utilityRows;
  window.pfxV11BillPaid = billPaid;

  function openUtilityPayment(id, requestedMonth){
    const bill=getBills().find(b=>b.id===id); if(!bill) return;
    const target=current(); // Pagamentos reais são conciliados até à competência actual, nunca a um mês futuro escolhido no filtro.
    const row=utilityRows(target).find(x=>x.bill.id===id);
    if(!row){toastMsg('Não há uma competência aberta para esta conta neste período.','info');return;}
    const total=row.remainingCents, arrears=row.arrearsCents, cycles=row.openCycles;
    const cycleLines=cycles.map(c=>`<div class="pfx-v13-cycle-line"><span>${safe(monthLabel(c.month))} · ${dateLabel(c.dueDate)}</span><b>${formatMoney(c.remainingCents)}</b></div>`).join('');
    const meter=bill.meterUnit||'';
    const body=`<form id="pfxV13UtilityPaymentForm">
      <div class="pfx-v13-info"><strong>${safe(bill.name)} · ${safe(monthLabel(target))}</strong><p>Saldo acumulado: <b>${formatMoney(total)}</b>. Competências anteriores: <b>${formatMoney(arrears)}</b>. ${row.overdueCyclesCount} competência(s) vencida(s).</p><p>O pagamento será distribuído automaticamente da competência mais antiga para a mais recente. Um pagamento parcial mantém o restante em aberto.</p></div>
      <div class="pfx-v13-cycle-list">${cycleLines || '<small>Nenhuma competência aberta.</small>'}</div>
      <div class="form-grid" style="margin-top:12px">
        <div class="form-field"><label for="pfxV13UtilityPaidAmount">Valor deste pagamento (R$)</label><input class="field" id="pfxV13UtilityPaidAmount" type="number" min="0.01" step="0.01" value="${(total/100).toFixed(2)}" required></div>
        <div class="form-field"><label for="pfxV13UtilityPaidDate">Data do pagamento</label><input class="field" id="pfxV13UtilityPaidDate" type="date" value="${today()}" max="${today()}" required></div>
        <div class="form-field full"><label for="pfxV13UtilityMethod">Forma de pagamento</label><select class="field" id="pfxV13UtilityMethod"><option value="checking">Conta principal</option><option value="savings">Reserva livre do Cofre</option>${getCards().filter(c=>c.active!==false).map(c=>`<option value="card:${safe(c.id)}">Cartão · ${safe(c.name)}</option>`).join('')}</select></div>
        ${meter?`<div class="form-field full"><label for="pfxV13PaymentReading">Leitura actual do contador (${safe(meter)}) · opcional</label><input class="field" id="pfxV13PaymentReading" type="number" min="0" step="0.001" placeholder="Ex.: 1287.450"></div>`:''}
        <div class="form-field full"><label class="pfx-v13-check-label"><input id="pfxV13CloseAllCycles" type="checkbox" checked> Este valor quita todo o saldo acumulado</label><small class="subhint">Desmarque para registar um abatimento parcial, que será aplicado primeiro à dívida mais antiga.</small></div>
      </div></form>`;
    openModal('Pagar / abater conta doméstica',`${bill.name} · saldo por competências`,body,[{label:'Cancelar',kind:'ghost',action:'close-modal'},{label:'Registar pagamento',kind:'primary',action:'pfx-v13-save-utility',id:`${id}|${target}`}]);
    document.getElementById('pfxV13UtilityPaymentForm')?.addEventListener('submit',e=>{e.preventDefault();saveUtilityPayment(id,target)});
  }
  function allocateUtilityPayment(row, amount, closeAll){
    const open=(row?.openCycles||[]).filter(c=>c.remainingCents>0).slice().sort((a,b)=>a.month.localeCompare(b.month));
    const total=open.reduce((n,c)=>n+c.remainingCents,0);
    if(!open.length||amount<=0||amount>total||(closeAll&&amount<total)) return {valid:false,allocations:[],closedMonths:[],left:amount,total};
    const allocations=[],closedMonths=[];let left=amount;
    for(const cycle of open){
      if(left<=0)break;
      const part=Math.min(left,cycle.remainingCents);
      if(part>0){allocations.push({month:cycle.month,amountCents:part});left-=part;if(part>=cycle.remainingCents)closedMonths.push(cycle.month);}
    }
    if(left>0){
      const currentCycle=open.find(c=>c.month===row.targetMonth);
      if(!closeAll||!currentCycle)return {valid:false,allocations:[],closedMonths:[],left,total};
      allocations.push({month:currentCycle.month,amountCents:left});left=0;closedMonths.push(currentCycle.month);
    }
    return {valid:left===0,allocations,closedMonths,left,total};
  }
  function saveUtilityPayment(id,target){
    const form=document.getElementById('pfxV13UtilityPaymentForm'); if(!form||!form.reportValidity())return;
    const bill=getBills().find(b=>b.id===id), amount=cents(centsFromInput(document.getElementById('pfxV13UtilityPaidAmount')?.value||0));
    const date=document.getElementById('pfxV13UtilityPaidDate')?.value||'', method=document.getElementById('pfxV13UtilityMethod')?.value||'checking';
    const closeAll=!!document.getElementById('pfxV13CloseAllCycles')?.checked;
    if(!bill||amount<=0||!date||date>today()){toastMsg('Revise a conta, o valor e a data do pagamento.','error');return;}
    const row=utilityRows(target).find(x=>x.bill.id===id),open=row?.openCycles||[],total=row?.remainingCents||0;
    if(!open.length||!total){toastMsg('Esta conta não possui saldo em aberto.','error');return;}
    if(amount>total){toastMsg('O pagamento não pode ultrapassar o saldo acumulado. Se a factura variável veio acima da estimativa, ajuste primeiro o valor da competência para o total exacto da factura.','error');return;}
    if(closeAll && amount<total){toastMsg('O valor informado não quita todo o saldo. Desmarque a opção para registar um abatimento parcial.','error');return;}
    const same=utilityTransactions(id).some(t=>t.date===date && cents(t.amountCents)===amount && t.utilityPaymentId);
    if(same){toastMsg('Já existe um pagamento desta conta com a mesma data e o mesmo valor. Confira o histórico antes de repetir.','error');return;}
    const allocation=allocateUtilityPayment(row,amount,closeAll);
    if(!allocation.valid){toastMsg('Não foi possível distribuir o valor pelas competências abertas. Reveja o saldo e a opção de quitação total.','error');return;}
    const allocations=allocation.allocations,closedMonths=allocation.closedMonths;
    if(allocations.some(a=>a.month===target)&&bill.variable&&closeAll){
      bill.cycleAmounts ||= {};
      const currentCycle=row.openCycles.find(c=>c.month===target);
      const alreadyPaid=currentCycle?.paidCents||0;
      const currentAllocation=allocations.filter(a=>a.month===target).reduce((n,a)=>n+a.amountCents,0);
      bill.cycleAmounts[target]=Math.max(cents(bill.cycleAmounts[target]),alreadyPaid+currentAllocation);
    }
    const tx={id:uid(),type:'expense',amountCents:amount,date,description:bill.name,categoryId:bill.categoryId||'moradia',subcategory:bill.kind,source:'utility-bill',utilityBillId:bill.id,utilityBillMonth:target,utilityBillAllocations:allocations,utilityBillClosedMonths:closedMonths,utilityBillCycleClosed:closedMonths.includes(target),utilityPaymentId:uid(),sourceKey:`utility:${bill.id}:${target}:${uid()}`,note:`Conta doméstica · ${bill.provider||'fornecedor não informado'} · ${allocations.map(a=>`${a.month}:${a.amountCents}`).join('|')}`,createdAt:new Date().toISOString()};
    if(method.startsWith('card:')){
      const cardId=method.slice(5),card=getCards().find(c=>c.id===cardId);
      if(!card||card.active===false||amount+cents(pfxV11Outstanding(card))>cents(card.limitCents)){toastMsg('O cartão seleccionado não possui limite disponível suficiente.','error');return;}
      tx.account=`credit:${card.id}`;tx.cardId=card.id;tx.installmentCount=1;tx.source='utility-bill-credit-card';
    } else {
      if(!['checking','savings'].includes(method)||amount>cash(calculateAccountBalance(method))){toastMsg('O saldo da conta seleccionada não cobre este pagamento.','error');return;}
      if(method==='savings'){
        const protectedCents=(state.goals||[]).filter(g=>g.active!==false).reduce((n,g)=>n+cents(g.savedCents),0);
        const free=Math.max(0,cash(calculateAccountBalance('savings'))-protectedCents);
        if(amount>free){toastMsg('Este pagamento invadiria valores protegidos nos objectivos do Cofre.','error');return;}
      }
      tx.account=method;
    }
    const readEl=document.getElementById('pfxV13PaymentReading'), reading=readEl&&readEl.value.trim()!==''?Number(readEl.value):null;
    if(readEl&&reading!==null&&(!Number.isFinite(reading)||reading<0)){toastMsg('A leitura do contador precisa ser um número válido e não negativo.','error');return;}
    if(reading!==null){
      const readings=(v12Safe().meterReadings||[]).filter(r=>r.billId===id).sort((a,b)=>a.date.localeCompare(b.date));
      const prev=readings.filter(r=>r.date<date).slice(-1)[0];
      if(prev&&reading<Number(prev.value)){toastMsg('A leitura não pode ser inferior à anterior. Confirme se houve reinício do contador.','error');return;}
      if(readings.some(r=>r.date===date)){toastMsg('Já existe uma leitura deste contador nesta data.','error');return;}
    }
    state.transactions.push(tx);
    if(reading!==null){
      const readings=v12Safe().meterReadings;const prev=readings.filter(r=>r.billId===id&&r.date<date).sort((a,b)=>a.date.localeCompare(b.date)).slice(-1)[0];
      readings.push({id:uid(),billId:id,date,month:monthKey(date),value:reading,unit:bill.meterUnit||'',previousValue:prev?Number(prev.value):null,consumption:prev&&reading>=Number(prev.value)?Number((reading-Number(prev.value)).toFixed(3)):null,source:'payment-reading',createdAt:new Date().toISOString()});
    }
    const allocatedCurrent=allocations.filter(a=>a.month===target).reduce((n,a)=>n+a.amountCents,0);
    if(bill.variable && closedMonths.includes(target)){bill.lastAmountCents=Math.max(cents(bill.lastAmountCents),allocatedCurrent);bill.lastActualMonth=target;}
    if(typeof saveState==='function')saveState();
    if(typeof closeModal==='function')closeModal();
    if(typeof renderAll==='function')renderAll();
    toastMsg(`Pagamento de ${formatMoney(amount)} registado. ${allocations.length} competência(s) receberam abatimento; a distribuição foi da mais antiga para a mais recente.`,'success');
  }
  window.pfxV11OpenUtilityPayment=openUtilityPayment;
  window.pfxV11SaveUtility=saveUtilityPayment;
  const previousV11Action=window.pfxV11HandleAction;
  if(typeof previousV11Action==='function'){
    window.pfxV11HandleAction=function(action,id,button){
      if(action==='pfx-v13-save-utility'){const [billId,target]=String(id||'').split('|');saveUtilityPayment(billId,target||current());return true;}
      if(action==='pfx-v13-save-custom-task'){saveCustomTask();return true;}
      return previousV11Action.apply(this,arguments);
    };
  }

  function utilityLedgerAudit(){
    const billIds=new Set(getBills().map(b=>b.id)),issues=[];
    utilityTransactionsAll().forEach(tx=>{
      if(!billIds.has(tx.utilityBillId))issues.push({kind:'orphan',text:`Movimentação ${tx.id} aponta para uma conta doméstica removida.`});
      if(Array.isArray(tx.utilityBillAllocations)&&tx.utilityBillAllocations.length){
        const sum=tx.utilityBillAllocations.reduce((n,a)=>n+cents(a.amountCents),0);
        if(sum!==cents(tx.amountCents))issues.push({kind:'sum',text:`Pagamento ${tx.id}: distribuição (${formatMoney(sum)}) diferente do lançamento (${formatMoney(tx.amountCents)}).`});
        const months=tx.utilityBillAllocations.map(a=>monthKey(a.month));
        if(months.some(m=>!/^\d{4}-\d{2}$/.test(m))||new Set(months).size!==months.length)issues.push({kind:'month',text:`Pagamento ${tx.id}: competências inválidas ou repetidas.`});
      }
    });
    getBills().forEach(bill=>{
      const {paid,closed}=allocationsByMonth(bill.id);
      for(const [month,amountPaid] of paid.entries()){
        const cycle=utilityCycles(bill,month).find(c=>c.month===month);
        if(!cycle){issues.push({kind:'orphan-cycle',text:`${bill.name}: existe pagamento alocado a ${monthLabel(month)}, mas a competência não existe no calendário da conta.`});continue;}
        if(amountPaid>cycle.amountCents && !(bill.variable && !bill.cycleAmounts?.[month] && month<current()))issues.push({kind:'overpaid',text:`${bill.name} · ${monthLabel(month)}: ${formatMoney(amountPaid)} alocados para uma factura de ${formatMoney(cycle.amountCents)}.`});
        if(closed.has(month)&&amountPaid<cycle.amountCents)issues.push({kind:'closed-short',text:`${bill.name} · ${monthLabel(month)} foi marcada como quitada, mas ainda faltam ${formatMoney(cycle.amountCents-amountPaid)}.`});
      }
    });
    const ids=utilityTransactionsAll().map(t=>t.utilityPaymentId).filter(Boolean),dup=ids.filter((id,i)=>ids.indexOf(id)!==i);
    if(dup.length)issues.push({kind:'duplicate',text:`${new Set(dup).size} identificador(es) de pagamento repetido(s).`});
    return issues;
  }
  function utilityTransactionsAll(){return transactionRows().filter(t=>t.type==='expense'&&t.utilityBillId);}

  function renderArrearsPanel(){
    const view=document.getElementById('view-planning'); if(!view)return;
    let host=document.getElementById('pfxV13UtilityArrears');
    const anchor=document.getElementById('pfxV12UtilityWorkspace')||document.getElementById('pfxV11FinanceCenter');
    if(!host){host=document.createElement('section');host.id='pfxV13UtilityArrears';host.className='pfx-v13-arrears panel';if(anchor)anchor.insertAdjacentElement('afterend',host);else view.appendChild(host);}
    const rows=utilityRows(current());
    const overdue=rows.filter(r=>r.arrearsCents>0||r.overdueCyclesCount>0);
    const totalArrears=overdue.reduce((n,r)=>n+r.arrearsCents,0);
    const totalOpen=rows.reduce((n,r)=>n+r.remainingCents,0);
    const periods=overdue.reduce((n,r)=>n+r.overdueCyclesCount,0),ageBands=overdue.reduce((a,r)=>{const n=r.overdueCyclesCount||0;a.one+=n===1?1:0;a.twoThree+=n>=2&&n<=3?1:0;a.fourPlus+=n>=4?1:0;return a;},{one:0,twoThree:0,fourPlus:0});
    const body=rows.length?rows.map(r=>{
      const cycles=r.openCycles.map(c=>`<span class="pfx-v13-chip ${c.overdue?'late':''}">${safe(monthLabel(c.month))}: ${formatMoney(c.remainingCents)}${c.overdue?' · vencida':''}</span>`).join('');
      const requestedSettlement=String(r.bill.arrearsExpectedMonth||current()),expectedSettlement=requestedSettlement<current()?current():requestedSettlement;
      const forecastMonths=Array.from({length:13},(_,i)=>shiftMonth(current(),i));if(!forecastMonths.includes(expectedSettlement))forecastMonths.push(expectedSettlement);forecastMonths.sort();
      const arrearsForecastControl=r.arrearsCents>0?`<div class="pfx-v13-arrears-forecast"><label for="pfxV13ArrearsMonth-${safe(r.bill.id)}">Mês previsto para quitar o saldo anterior</label><select class="field" id="pfxV13ArrearsMonth-${safe(r.bill.id)}" data-v13-arrears-forecast data-id="${safe(r.bill.id)}">${forecastMonths.map(m=>`<option value="${m}" ${m===expectedSettlement?'selected':''}>${safe(monthLabel(m))}</option>`).join('')}</select><small>Usado na previsão de caixa. Não agenda nem regista pagamento.</small></div>`:'';
      const lateText=r.overdueCyclesCount?`${r.overdueCyclesCount} competência(s) vencida(s) · mais antiga ${safe(monthLabel(r.oldestOpenMonth))} · ${Math.max(0,Math.floor((new Date(`${today()}T12:00:00`)-new Date(`${r.oldestDueDate}T12:00:00`))/86400000))} dia(s) de atraso`:r.arrearsCents?`${r.lateMonths} mês(es) de acúmulo`:'Sem competências vencidas';
      return `<article class="pfx-v13-arrears-row"><div class="pfx-v13-arrears-head"><div><strong>${safe(r.bill.name)}</strong><small>${safe(r.bill.provider||'Fornecedor não informado')} · ${safe(({electricity:'Energia',water:'Água',gas:'Gás',internet:'Internet',phone:'Telefone',rent:'Aluguel',other:'Outra conta'})[r.bill.kind]||'Conta doméstica')}</small></div><b class="${r.overdueCyclesCount?'negative':'amber'}">${formatMoney(r.remainingCents)} em aberto</b></div><small>${lateText} · ${formatMoney(r.arrearsCents)} transportados de períodos anteriores · ciclo actual: ${formatMoney(r.currentRemainingCents)}${r.oldestUncertain?' · valor histórico estimado a partir do cadastro actual':''}</small><div class="pfx-v13-chip-row">${cycles}</div>${arrearsForecastControl}<div class="pfx-v13-actions"><button class="btn small primary" data-v13-action="pay-arrears" data-id="${safe(r.bill.id)}">Pagar / abater saldo</button><button class="btn small ghost" data-v13-action="adjust-cycle" data-id="${safe(r.bill.id)}">Ajustar valor de competência</button></div></article>`;
    }).join(''):'<div class="empty"><strong>Nenhuma conta doméstica configurada</strong>Cadastre água, energia, gás ou outros serviços no módulo Planejamento.</div>';
    host.innerHTML=`<div class="panel-head"><div><h3 class="panel-title">Atrasos e saldo transportado</h3><p class="panel-subtitle">Valores não quitados permanecem associados à competência original e são somados ao próximo ciclo. Defina em que mês espera quitá-los para que a previsão de caixa não presuma pagamento duplicado.</p></div><span class="tag">Contas domésticas</span></div><div class="pfx-v13-kpis"><div class="pfx-v13-kpi"><small>Saldo total em aberto</small><strong>${formatMoney(totalOpen)}</strong></div><div class="pfx-v13-kpi"><small>Saldo de competências anteriores</small><strong class="${totalArrears?'negative':''}">${formatMoney(totalArrears)}</strong></div><div class="pfx-v13-kpi"><small>Competências vencidas</small><strong>${periods}</strong><span class="pfx-v13-note">1 ciclo: ${ageBands.one} conta(s) · 2–3 ciclos: ${ageBands.twoThree} · 4+ ciclos: ${ageBands.fourPlus}</span></div></div><div class="pfx-v13-arrears-list">${body}</div><p class="pfx-v13-note">Os atrasos são acumulados por competência, com abatimento automático da dívida mais antiga. O saldo vencido entra uma única vez no mês previsto para quitação; se esse mês passar sem pagamento, a previsão transporta o saldo em aberto para o mês actual seguinte. Os meses posteriores acrescentam apenas os novos ciclos, assumindo a quitação no mês projectado. Esta é uma hipótese de previsão, não um pagamento automático. Competências antigas de contas variáveis sem factura histórica guardada usam o último valor-base conhecido e são identificadas como estimativas. Multas e juros por atraso só entram quando forem informados no valor real da factura; o sistema nunca os inventa.</p><div class="pfx-v13-ledger-audit"><strong>Conferência das alocações</strong><span>${utilityLedgerAudit().length?`${utilityLedgerAudit().length} divergência(s) requerem revisão manual.`:'Nenhuma divergência estrutural encontrada nas alocações de pagamentos.'}</span>${utilityLedgerAudit().slice(0,5).map(x=>`<small>${safe(x.text)}</small>`).join('')}</div>`;
  }

  function openCycleAdjustment(id){
    const bill=getBills().find(b=>b.id===id);if(!bill)return;
    const row=utilityRows(current()).find(r=>r.bill.id===id);if(!row||!row.openCycles.length){toastMsg('Não há competência em aberto para ajustar.');return;}
    const cycles=row.openCycles;
    const body=`<form id="pfxV13CycleAdjustmentForm"><div class="modal-note">Ajustar o valor total de uma factura já emitida não cria uma despesa nem altera o saldo da conta. Apenas corrige a base usada para calcular o restante em aberto e as previsões. Use o valor total que consta na factura do fornecedor.</div><div class="form-grid" style="margin-top:12px"><div class="form-field full"><label for="pfxV13AdjustCycleMonth">Competência</label><select class="field" id="pfxV13AdjustCycleMonth">${cycles.map(c=>`<option value="${c.month}">${safe(monthLabel(c.month))} · pago ${formatMoney(c.paidCents)} · em aberto ${formatMoney(c.remainingCents)}</option>`).join('')}</select></div><div class="form-field full"><label for="pfxV13AdjustCycleAmount">Valor total correcto da factura (R$)</label><input class="field" id="pfxV13AdjustCycleAmount" type="number" min="0.01" step="0.01" value="${(cycles[0].amountCents/100).toFixed(2)}" required></div></div><p class="pfx-v13-note">O valor total não pode ser inferior ao que já foi pago nesta competência. Esta correcção não altera lançamentos anteriores.</p><button type="button" class="btn primary" data-v13-action="save-cycle-value" data-id="${safe(id)}">Guardar valor correcto</button></form>`;
    openModal('Ajustar valor da factura',bill.name,body,[{label:'Fechar',kind:'ghost',action:'close-modal'}]);
    const select=document.getElementById('pfxV13AdjustCycleMonth'),amount=document.getElementById('pfxV13AdjustCycleAmount');
    const sync=()=>{const c=cycles.find(x=>x.month===select.value);if(c)amount.value=(c.amountCents/100).toFixed(2);};
    select?.addEventListener('change',sync);
  }
  function saveCycleAdjustment(id){
    const bill=getBills().find(b=>b.id===id),month=document.getElementById('pfxV13AdjustCycleMonth')?.value||'',amount=cents(centsFromInput(document.getElementById('pfxV13AdjustCycleAmount')?.value||0));
    if(!bill||!/^\d{4}-\d{2}$/.test(month)||amount<=0){toastMsg('Informe uma competência e um valor total válidos.','error');return;}
    const cycle=utilityCycles(bill, current()).find(c=>c.month===month);
    if(!cycle||amount<cycle.paidCents){toastMsg(`O valor total não pode ser inferior ao que já foi pago (${formatMoney(cycle?.paidCents||0)}).`,'error');return;}
    bill.cycleAmounts ||= {};bill.cycleAmounts[month]=amount;
    if(bill.variable&&month===current()){bill.lastAmountCents=amount;bill.lastActualMonth=month;}
    saveState();closeModal();renderAll();toastMsg(`Valor total da competência ${monthLabel(month)} actualizado. Nenhuma movimentação financeira foi criada.`,'success');
  }

  function activeIncomeSources(){return (state.incomeSources||[]).filter(s=>s.status==='active');}
  function essentialsEstimate(){
    const ids=pfxSafe().preferences?.essentialCategoryIds||[];
    if(!ids.length||typeof porqRecentCompletedMonths!=='function')return {amount:0,samples:0};
    const months=porqRecentCompletedMonths(3,1)||[];
    const totals=months.map(m=>transactionRows().filter(t=>t.type==='expense'&&String(t.date||'').slice(0,7)===m&&ids.includes(t.categoryId)).reduce((n,t)=>n+cents(t.amountCents),0));
    const used=totals.filter(v=>v>0);
    return {amount:used.length?Math.round(used.reduce((a,b)=>a+b,0)/used.length):0,samples:used.length};
  }
  function cashReserveSnapshot(){
    const checking=cash(calculateAccountBalance('checking'));
    const savings=cash(calculateAccountBalance('savings'));
    const protectedGoals=(state.goals||[]).filter(g=>g.active!==false).reduce((n,g)=>n+cents(g.savedCents),0);
    const freeCash=checking+Math.max(0,savings-protectedGoals);
    const utilityOwed=utilityRows(current()).reduce((n,r)=>n+r.remainingCents,0);
    const cardOwed=getCards().filter(c=>c.active!==false).reduce((n,c)=>n+(typeof pfxV11Invoice==='function'?cents(pfxV11Invoice(c,current()).remaining):0),0);
    const knownBillsTotal=utilityOwed+cardOwed,knownBillsShortfall=Math.max(0,knownBillsTotal-freeCash);return {checking,savings,protectedGoals,freeCash,utilityOwed,cardOwed,knownBillsTotal,knownBillsShortfall,afterKnownBills:Math.max(0,freeCash-knownBillsTotal)};
  }
  function scenario(){
    const active=activeIncomeSources();
    const baseline=typeof incomeTotalExpected==='function'?cents(incomeTotalExpected()):active.reduce((n,s)=>n+(typeof incomeMonthlyEquivalent==='function'?cents(incomeMonthlyEquivalent(s)):cents(s.amountCents)),0);
    const selector=document.getElementById('pfxV13ShockSource');
    const selected=selector?.value||'all';
    const source=active.find(s=>s.id===selected)||null;
    const drop=Number(document.getElementById('incomeShockPercent')?.value||100)/100;
    const lossBase=source?(typeof incomeMonthlyEquivalent==='function'?cents(incomeMonthlyEquivalent(source)):cents(source.amountCents)):baseline;
    const lost=Math.round(lossBase*drop);
    const alternative=cents(centsFromInput(document.getElementById('incomeAlternative')?.value||0));
    const remaining=Math.max(0,baseline-lost)+alternative;
    const manualEssentials=cents(centsFromInput(document.getElementById('incomeEssentialCost')?.value||0));
    const historical=essentialsEstimate();
    const essentials=manualEssentials||historical.amount;
    const rawReserve=cashReserveSnapshot();
    const reserveCap=cents(centsFromInput(document.getElementById('incomeSafetyReserve')?.value||0));
    const reserve=reserveCap>0?Math.min(rawReserve.afterKnownBills,reserveCap):rawReserve.afterKnownBills;
    const duration=Math.max(1,Math.min(24,Number(document.getElementById('pfxV13ShockDuration')?.value||3)));
    const gap=Math.max(0,essentials-remaining);
    const runway=gap>0?reserve/gap:null;
    const ending=reserve-gap*duration;
    const neededAlternative=Math.max(0,essentials-(baseline-lost));
    return {active,baseline,source,selected,drop,lost,alternative,remaining,essentials,essentialsSource:manualEssentials?'Valor informado':historical.samples?`Média histórica de ${historical.samples} mês(es)`:'Sem dados suficientes',historySamples:historical.samples,reserve,reserveCap,rawReserve,gap,runway,ending,duration,neededAlternative,periodDeficit:Math.max(0,-ending)};
  }
  function renderShockSummary(){
    const host=document.getElementById('incomeSafetyOutput'); if(!host)return;
    const s=scenario();
    const enough=s.essentials>0 && s.active.length>0;
    const runwayText=s.gap<=0?'Sem défice mensal neste cenário':s.runway===null?'—':`${s.runway.toFixed(1).replace('.',',')} mês(es)`;
    const confidence=s.essentialsSource.startsWith('Média histórica')&&s.historySamples>=3?'Boa para a amostra disponível':s.essentials>0?'Base definida, mas depende dos parâmetros informados':'Baixa: faltam despesas essenciais';
    host.innerHTML=`<div class="pfx-v13-scenario-grid"><div class="pfx-v13-scenario-card"><small>Renda mensal após o choque</small><strong>${formatMoney(s.remaining)}</strong><span>Antes do choque: ${formatMoney(s.baseline)} · perda simulada: ${formatMoney(s.lost)}</span></div><div class="pfx-v13-scenario-card"><small>Disponibilidade de emergência</small><strong>${formatMoney(s.reserve)}</strong><span>${s.rawReserve.knownBillsShortfall>0?`Compromissos conhecidos excedem o caixa livre em ${formatMoney(s.rawReserve.knownBillsShortfall)}`:'Saldo livre após facturas e contas conhecidas'}</span></div><div class="pfx-v13-scenario-card"><small>Défice mensal essencial</small><strong class="${s.gap?'negative':'positive'}">${formatMoney(s.gap)}</strong><span>Despesas essenciais: ${formatMoney(s.essentials)} · ${safe(s.essentialsSource)}</span></div><div class="pfx-v13-scenario-card"><small>Autonomia estimada</small><strong>${runwayText}</strong><span>Saldo após ${s.duration} mês(es): ${formatMoney(Math.max(0,s.ending))}${s.ending<0?` · falta ${formatMoney(-s.ending)}`:''}</span></div></div><div class="pfx-v13-note">${enough?`Para cobrir as despesas essenciais sem consumir a reserva, a renda alternativa precisaria atingir ${formatMoney(s.neededAlternative)}/mês. Confiança: ${confidence}.`:'Informe despesas essenciais e cadastre ao menos uma fonte de renda activa para obter uma simulação útil.'} A reserva considera a conta principal e a parte livre do Cofre, descontando saldos actuais de contas domésticas e facturas de cartões. Limites de crédito e metas protegidas não são tratados como dinheiro disponível.</div>`;
    return s;
  }
  function renderContingency(){
    const host=document.getElementById('incomeContingencyList'); if(!host)return;
    const active=activeIncomeSources();
    const safety=(state.settings.incomeSafety ||= {});
    const selected=safety.scenarioSource||'all';
    const actions=Array.isArray(safety.actionItems)?safety.actionItems:[];
    const opts=`<option value="all">Todas as fontes de renda</option>`+active.map(s=>`<option value="${safe(s.id)}">${safe(s.name)} · ${formatMoney(typeof incomeMonthlyEquivalent==='function'?incomeMonthlyEquivalent(s):s.amountCents)}/mês</option>`).join('');
    host.innerHTML=`<div class="pfx-v13-contingency">
      <div class="pfx-v13-contingency-intro"><div><span class="pfx-v13-kicker">PLANO DE RESPOSTA A CHOQUE DE RENDA</span><h4>Transforme a simulação em decisões executáveis</h4><p>Escolha a fonte afectada e a duração provável. O sistema cruza a renda, o custo essencial, as facturas e a reserva realmente livre.</p></div><span class="pfx-v13-status-pill">Simulação · sem alterar saldos</span></div>
      <div class="pfx-v13-contingency-controls"><div class="form-field"><label for="pfxV13ShockSource">Fonte afectada</label><select class="field" id="pfxV13ShockSource">${opts}</select></div><div class="form-field"><label for="pfxV13ShockDuration">Duração provável do choque</label><select class="field" id="pfxV13ShockDuration"><option value="1">1 mês</option><option value="2">2 meses</option><option value="3" selected>3 meses</option><option value="6">6 meses</option><option value="9">9 meses</option><option value="12">12 meses</option><option value="18">18 meses</option><option value="24">24 meses</option></select></div></div>
      <div id="pfxV13ShockActionsSummary"></div>
      <div class="pfx-v13-plan-buttons"><button type="button" class="btn primary" data-v13-action="generate-plan">Gerar plano de acção</button><button type="button" class="btn ghost" data-v13-action="add-custom-task">＋ Acção personalizada</button><button type="button" class="btn ghost" data-v13-action="refresh-simulation">Actualizar simulação</button></div>
      <div class="pfx-v13-task-area"><div class="pfx-v13-task-head"><div><strong>Plano operacional</strong><small>Acções persistentes, com responsável, prazo editável e estado de execução.</small></div><span class="tag">${actions.filter(a=>a.status==='done').length}/${actions.length} concluídas · ${actions.filter(a=>a.status!=='done'&&a.dueDate<today()).length} atrasadas</span></div>${actions.length?actions.map(a=>`<article class="pfx-v13-task ${a.status==='done'?'done':''}"><div class="pfx-v13-task-main"><strong>${safe(a.title)}</strong><small>${safe(a.detail)}</small></div><span class="pfx-v13-priority ${safe(a.priority)}">${a.priority==='urgent'?'Prioritário':a.priority==='high'?'Alto':'Normal'}</span><div class="pfx-v13-task-meta"><label>Responsável<select class="field" data-v13-task-owner data-id="${safe(a.id)}"><option value="Eu" ${(a.owner||'Eu')==='Eu'?'selected':''}>Eu</option><option value="Familiar / apoio" ${a.owner==='Familiar / apoio'?'selected':''}>Familiar / apoio</option><option value="Fornecedor / profissional" ${a.owner==='Fornecedor / profissional'?'selected':''}>Fornecedor / profissional</option><option value="A definir" ${a.owner==='A definir'?'selected':''}>A definir</option></select></label><label>Prazo<input class="field" type="date" data-v13-task-due data-id="${safe(a.id)}" value="${safe(a.dueDate||'')}"></label><span class="pfx-v13-task-deadline ${a.status!=='done'&&a.dueDate<today()?'late':''}">${a.status==='done'?'Concluída':a.dueDate<today()?'Prazo vencido':`Até ${safe(dateLabel(a.dueDate))}`}</span></div><div class="pfx-v13-task-buttons">${a.status==='done'?`<button type="button" class="btn small ghost" data-v13-action="reopen-task" data-id="${safe(a.id)}">Reabrir</button>`:`<button type="button" class="btn small primary" data-v13-action="complete-task" data-id="${safe(a.id)}">Concluir</button>`}<button type="button" class="btn small danger" data-v13-action="remove-task" data-id="${safe(a.id)}" aria-label="Remover acção">Remover</button></div></article>`).join(''):'<div class="empty"><strong>Nenhum plano operacional gerado</strong>Faça a simulação e gere um plano para criar acções com prazos, prioridades e acompanhamento.</div>'}</div>
    </div>`;
    if(host.querySelector('#pfxV13ShockSource'))host.querySelector('#pfxV13ShockSource').value=active.some(s=>s.id===selected)?selected:'all';
    if(host.querySelector('#pfxV13ShockDuration'))host.querySelector('#pfxV13ShockDuration').value=String(Math.max(1,Math.min(24,Number(safety.shockDuration)||3)));
    renderShockSummary();
  }
  function openCustomTask(){
    const body=`<form id="pfxV13CustomTaskForm"><div class="form-grid"><div class="form-field full"><label for="pfxV13CustomTaskTitle">Acção</label><input class="field" id="pfxV13CustomTaskTitle" maxlength="120" required placeholder="Ex.: Negociar a data de vencimento da conta de energia"></div><div class="form-field full"><label for="pfxV13CustomTaskDetail">Detalhes / próximo passo</label><textarea class="field" id="pfxV13CustomTaskDetail" rows="3" maxlength="500" placeholder="O que precisa ser feito? Que documento ou informação separar?"></textarea></div><div class="form-field"><label for="pfxV13CustomTaskOwner">Responsável</label><select class="field" id="pfxV13CustomTaskOwner"><option>Eu</option><option>Familiar / apoio</option><option>Fornecedor / profissional</option><option>A definir</option></select></div><div class="form-field"><label for="pfxV13CustomTaskDue">Prazo</label><input class="field" id="pfxV13CustomTaskDue" type="date" min="${today()}" value="${addDays(today(),3)}" required></div><div class="form-field full"><label for="pfxV13CustomTaskPriority">Prioridade</label><select class="field" id="pfxV13CustomTaskPriority"><option value="normal">Normal</option><option value="high">Alta</option><option value="urgent">Prioritária</option></select></div></div></form>`;
    openModal('Adicionar acção ao plano','Tarefa personalizada',body,[{label:'Cancelar',kind:'ghost',action:'close-modal'},{label:'Guardar acção',kind:'primary',action:'pfx-v13-save-custom-task'}]);
  }
  function saveCustomTask(){
    const title=String(document.getElementById('pfxV13CustomTaskTitle')?.value||'').trim();
    const detail=String(document.getElementById('pfxV13CustomTaskDetail')?.value||'').trim();
    const owner=String(document.getElementById('pfxV13CustomTaskOwner')?.value||'Eu');
    const dueDate=String(document.getElementById('pfxV13CustomTaskDue')?.value||'');
    const priority=String(document.getElementById('pfxV13CustomTaskPriority')?.value||'normal');
    if(!title||!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)||dueDate<today()||!['normal','high','urgent'].includes(priority)){toastMsg('Informe uma acção, um prazo válido e uma prioridade.','error');return false;}
    const safety=(state.settings.incomeSafety ||= {});safety.actionItems ||= [];const id=uid();
    safety.actionItems.push({id,key:`manual|${id}`,scenarioKey:'manual',title,detail:detail||'Acção adicionada manualmente.',owner,dueDate,priority,status:'open',createdAt:new Date().toISOString(),sourceName:'Acção personalizada'});
    saveState();closeModal();renderContingency();toastMsg('Acção personalizada adicionada ao plano operacional.','success');return true;
  }

  function generateActionPlan(){
    const s=renderShockSummary(); if(!s)return;
    const safety=(state.settings.incomeSafety ||= {});
    const sourceName=s.source?.name || (s.selected==='all'?'Todas as fontes':'Fonte seleccionada');
    const key=`${s.selected}|${Math.round(s.drop*100)}|${s.duration}|${current()}`;
    const existing=Array.isArray(safety.actionItems)?safety.actionItems:[];
    const existingKeys=new Set(existing.map(a=>a.key));
    const tasks=[
      {key:'confirm-receipt',title:'Confirmar o último recebimento real',detail:'Rever data, valor líquido, conta de destino e comprovativo da fonte afectada.',days:1,priority:'urgent'},
      {key:'map-essentials',title:'Fechar o orçamento essencial dos próximos 30 dias',detail:'Rever alimentação, moradia, água, energia, transporte, saúde e comunicações; distinguir o indispensável do adiável.',days:2,priority:'urgent'},
      {key:'map-debts',title:'Rever facturas, cartões e parcelas com vencimento próximo',detail:`Há ${formatMoney(s.rawReserve.utilityOwed)} em contas domésticas e ${formatMoney(s.rawReserve.cardOwed)} em facturas de cartão considerados no cenário.`,days:2,priority:'high'},
      {key:'review-discretionary',title:'Rever despesas adiáveis sem cancelar nada automaticamente',detail:'Identificar assinaturas, compras planeadas e despesas flexíveis que podem ser pausadas ou adiadas.',days:3,priority:'high'},
      {key:'provider-contact',title:'Contactar fornecedores antes de acumular outra competência',detail:'Quando houver conta atrasada, confirmar canais oficiais, opções de parcelamento e consequências de atraso; registar a resposta recebida.',days:2,priority:s.rawReserve.utilityOwed>0?'urgent':'normal'},
      {key:'income-alternative',title:'Definir uma meta de renda alternativa',detail:`Meta de referência para cobrir o essencial: ${formatMoney(s.neededAlternative)} por mês, antes de consumir a reserva.`,days:7,priority:s.gap>0?'high':'normal'},
      {key:'weekly-ceiling',title:'Definir um limite semanal temporário',detail:`Referência inicial baseada no custo essencial: ${formatMoney(Math.round(s.essentials/4.33))} por semana. Ajuste conforme datas de contas e necessidades reais.`,days:2,priority:'high'},
      {key:'review-date',title:'Marcar uma revisão do cenário',detail:'Actualizar renda, saldo livre, facturas e despesas essenciais depois de 7 dias ou após qualquer recebimento relevante.',days:7,priority:'normal'}
    ];
    let added=0;
    tasks.forEach(t=>{const taskKey=`${key}|${t.key}`;if(existingKeys.has(taskKey))return;existing.push({id:uid(),key:taskKey,scenarioKey:key,title:t.title,detail:t.detail,dueDate:addDays(today(),t.days),owner:'Eu',priority:t.priority,status:'open',createdAt:new Date().toISOString(),sourceName});existingKeys.add(taskKey);added++;});
    safety.actionItems=existing;safety.scenarioSource=s.selected;safety.shockDuration=s.duration;safety.lastSimulation={key,sourceId:s.selected,sourceName,dropPercent:Math.round(s.drop*100),durationMonths:s.duration,monthlyIncomeCents:s.baseline,monthlyLostCents:s.lost,alternativeIncomeCents:s.alternative,essentialMonthlyCents:s.essentials,availableReserveCents:s.reserve,monthlyGapCents:s.gap,createdAt:new Date().toISOString()};
    saveState();renderContingency();toastMsg(added?`${added} acções foram adicionadas ao plano.`:'Este cenário já possui um plano activo. Nenhuma tarefa foi duplicada.','success');
  }

  function renderDashboardArrears(){
    const host=document.getElementById('pfxV11DashboardSummary');if(!host)return;
    let card=document.getElementById('pfxV13DashboardArrears');
    if(!card){card=document.createElement('section');card.id='pfxV13DashboardArrears';card.className='pfx-v13-dashboard-arrears';host.appendChild(card);}
    const rows=utilityRows(current()),late=rows.filter(r=>r.arrearsCents>0||r.overdueCyclesCount>0);
    const amount=rows.reduce((n,r)=>n+r.remainingCents,0),arrears=rows.reduce((n,r)=>n+r.arrearsCents,0),count=late.reduce((n,r)=>n+r.overdueCyclesCount,0),currentCycle=rows.reduce((n,r)=>n+r.currentRemainingCents,0);
    card.innerHTML=`<div class="pfx-v13-dashboard-arrears-inner"><div><strong>Contas domésticas e atrasos</strong><small>${late.length?`${late.length} conta(s) com saldo vencido · ${count} competência(s) em atraso`:'Nenhuma competência doméstica vencida neste momento'}</small></div><div class="pfx-v13-dashboard-amount"><b>${formatMoney(amount)}</b><small>${formatMoney(currentCycle)} do ciclo actual · ${formatMoney(arrears)} de meses anteriores</small></div><button class="btn small" data-view="planning" type="button">Ver contas</button></div>`;
  }
  const previousAlerts=window.porqAlerts;
  if(typeof previousAlerts==='function')window.porqAlerts=function(){
    const names=getBills().map(b=>String(b.name||'').toLowerCase()).filter(Boolean);
    const base=previousAlerts().filter(a=>{const title=String(a.title||'').toLowerCase();return !names.some(n=>title.includes(n)&&/(conta|pagamento|vencimento)/.test(title));});
    const extra=utilityRows(current()).filter(r=>r.remainingCents>0).map(r=>({level:r.overdueCyclesCount?'bad':r.arrearsCents?'warn':'info',title:r.arrearsCents||r.overdueCyclesCount?`Conta acumulada: ${r.bill.name}`:`Conta a vencer: ${r.bill.name}`,detail:`${formatMoney(r.remainingCents)} em aberto · vencimento do ciclo actual ${dateLabel(r.currentDueDate||r.date)} · ${r.overdueCyclesCount} competência(s) vencida(s)${r.oldestDueDate?` · mais antiga desde ${dateLabel(r.oldestDueDate)}`:''} · ${r.arrearsCents?`${formatMoney(r.arrearsCents)} transportados de meses anteriores`:'sem saldo anterior'}.`}));
    return [...base,...extra].slice(0,40);
  };
  function renderArrearsAfterRender(){
    renderArrearsPanel();renderDashboardArrears();
  }
  const oldRenderAll=window.renderAll;
  if(typeof oldRenderAll==='function'){
    window.renderAll=function(){oldRenderAll.apply(this,arguments);try{renderContingency();renderArrearsAfterRender();}catch(e){console.error('Porquinho V13 render:',e);}};
  }
  const oldUpdateSafety=window.updateIncomeSafetyOutput;
  window.updateIncomeSafetyOutput=function(){try{return renderShockSummary();}catch(e){console.error(e);return oldUpdateSafety?.();}};

  document.addEventListener('input',e=>{
    if(['incomeEssentialCost','incomeAlternative','incomeSafetyReserve','incomeShockPercent','pfxV13ShockDuration'].includes(e.target?.id) || e.target?.id==='pfxV13ShockSource'){
      const safety=(state.settings.incomeSafety ||= {});
      if(e.target.id==='pfxV13ShockSource')safety.scenarioSource=e.target.value;
      if(e.target.id==='pfxV13ShockDuration')safety.shockDuration=Number(e.target.value)||3;
      renderShockSummary();
    }
  });
  document.addEventListener('change',e=>{
    if(e.target?.id==='pfxV13ShockSource'){(state.settings.incomeSafety ||= {}).scenarioSource=e.target.value;saveState();renderShockSummary();}
    if(e.target?.id==='pfxV13ShockDuration'){(state.settings.incomeSafety ||= {}).shockDuration=Number(e.target.value)||3;saveState();renderShockSummary();}
    const forecast=e.target?.closest?.('[data-v13-arrears-forecast]');
    if(forecast){const bill=getBills().find(b=>b.id===forecast.dataset.id);if(bill&&/^\d{4}-\d{2}$/.test(forecast.value)){bill.arrearsExpectedMonth=forecast.value;saveState();renderAll();toastMsg(`A previsão de quitação de ${bill.name} foi actualizada para ${monthLabel(forecast.value)}. Não foi registado qualquer pagamento.`,'success');}}
    const taskId=e.target?.dataset?.id;
    if(taskId&&e.target.matches('[data-v13-task-owner],[data-v13-task-due]')){
      const tasks=(state.settings.incomeSafety ||= {}).actionItems||[],task=tasks.find(x=>x.id===taskId);
      if(task){if(e.target.matches('[data-v13-task-owner]'))task.owner=e.target.value;if(e.target.matches('[data-v13-task-due]')){if(!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)){toastMsg('Informe um prazo válido.','error');return;}task.dueDate=e.target.value;}saveState();renderContingency();}
    }
  });
  document.addEventListener('click',e=>{
    const btn=e.target.closest('[data-v13-action]'); if(!btn)return;
    const action=btn.dataset.v13Action, id=btn.dataset.id;
    if(action==='pay-arrears'){openUtilityPayment(btn.dataset.id,current());return;}
    if(action==='add-custom-task'){openCustomTask();return;}
    if(action==='save-utility'){const [billId,target]=String(id||'').split('|');saveUtilityPayment(billId,target||current());return;}
    if(action==='adjust-cycle'){openCycleAdjustment(btn.dataset.id);return;}
    if(action==='save-cycle-value'){saveCycleAdjustment(btn.dataset.id);return;}
    if(action==='generate-plan'){generateActionPlan();return;}
    if(action==='refresh-simulation'){renderShockSummary();toastMsg('Simulação recalculada com os dados actuais.');return;}
    const tasks=(state.settings.incomeSafety ||= {}).actionItems||[];
    const task=tasks.find(x=>x.id===id); if(!task)return;
    if(action==='complete-task'){task.status='done';task.completedAt=new Date().toISOString();}
    else if(action==='reopen-task'){task.status='open';task.completedAt=null;}
    else if(action==='remove-task'){state.settings.incomeSafety.actionItems=tasks.filter(x=>x.id!==id);}
    saveState();renderContingency();
  });
  function patchForecastCashEvents(){
    // The V11 projection wrapper already adds utility bills and card invoices. Keep
    // those rows out of the generic list and add their payable balance exactly once.
    const source=document.documentElement.innerHTML;
    // Runtime forecast is patched by wrapping the public occurrence stream only when available.
  }
  // Replace the cash-events implementation in the V12 closure through a small,
  // source-level marker installed by the build script. Runtime override below
  // de-duplicates if an event list is exposed to the UI.

  // Mobile navigation: six fixed icon targets, no horizontal rail or hidden items.
  function labelPrimaryNav(){
    document.querySelectorAll('.sidebar .nav button[data-view]').forEach(btn=>{
      const icon=btn.querySelector('.nav-icon');
      const label=[...btn.querySelectorAll('span')].filter(x=>!x.classList.contains('nav-icon')&&!x.classList.contains('nav-count')).map(x=>x.textContent.trim()).join(' ').trim() || btn.textContent.trim();
      if(label){btn.setAttribute('aria-label',label);btn.setAttribute('title',label);}
      if(icon)icon.setAttribute('aria-hidden','true');
    });
  }
  labelPrimaryNav();
  window.addEventListener('resize',labelPrimaryNav,{passive:true});

  // Add the V13 financial features and diagnostic surface to the public namespace.
  window.PORQUINHO_V13={
    utilityRows,utilityCycles,utilityAllocations,allocationsByMonth,allocateUtilityPayment,scenario,generateActionPlan,
    renderArrearsPanel,renderContingency,renderShockSummary,cashReserveSnapshot,utilityLedgerAudit,utilityReconciliation,utilityArrearsReconciliation
  };
  try{renderContingency();renderArrearsPanel();renderShockSummary();}catch(e){console.error('Porquinho V13 initialise:',e);}
})();



/* ==================== PORQUINHO V14 · EXPANSÃO INTEGRADA ==================== */
/* =====================================================================
   PORQUINHO V14 · Sistema de decisão, consumo, histórico e rigor global
   Camada aditiva sobre V13.2. Não substitui o livro financeiro existente.
   ===================================================================== */
(function installPorquinhoV14(){
 'use strict';
 if(window.PORQUINHO_V14?.installed)return;
 const $=id=>document.getElementById(id);
 const originalLiquidCash=typeof pfxLiquidCash==='function'?pfxLiquidCash:null;
 const now=()=>typeof todayISO==='function'?todayISO():new Date().toISOString().slice(0,10);
 const monthNow=()=>typeof currentMonth==='function'?currentMonth():now().slice(0,7);
 const num=x=>Number.isFinite(Number(x))?Number(x):0;
 const cents=x=>Math.max(0,Math.round(num(x)));
 const cash=x=>typeof money==='function'?money(cents(x)):new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents(x)/100);
 const txt=x=>typeof escapeHTML==='function'?escapeHTML(String(x??'')):String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const monthOf=x=>String(x||'').slice(0,7);
 const daysIn=m=>{const [y,mo]=m.split('-').map(Number);return new Date(y,mo,0).getDate()};
 const addDays=(date,n)=>{const d=new Date(`${date}T12:00:00`);d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 const addMonths=(m,n)=>typeof shiftMonth==='function'?shiftMonth(m,n):m;
 const monthLabel=m=>typeof porqMonthLabel==='function'?porqMonthLabel(m):m;
 const dateLabel=d=>typeof dateBR==='function'?dateBR(d):d;
 const profileMap={
  flexible:{label:'Flexível',spendFactor:1.10,warning:.95,critical:1.15,installment:.55,bufferMonths:0,earlyWarning:1.25},
  balanced:{label:'Equilibrado',spendFactor:1,warning:.90,critical:1,installment:.40,bufferMonths:0,earlyWarning:1.0},
  strict:{label:'Rigoroso',spendFactor:.90,warning:.80,critical:.95,installment:.30,bufferMonths:.5,earlyWarning:.85},
  austerity:{label:'Austeridade',spendFactor:.75,warning:.70,critical:.85,installment:.15,bufferMonths:1,earlyWarning:.70}
 };
 function safe(){
  const a=typeof pfx==='function'?pfx():(state.advancedFinance||(state.advancedFinance={}));
  if(!a.v14||typeof a.v14!=='object')a.v14={};const d=a.v14;
  ['priceHistory','priceCorrections','productStock','impulseQueue','shoppingQueue','reviewFlags'].forEach(k=>{if(!Array.isArray(d[k]))d[k]=[]});
  d.settings=Object.assign({globalRigor:'balanced',protectedReserveCents:0,monthlyDiscretionaryCapCents:0,savingsCutPercent:10,independenceWithdrawalRate:4,priceHistoryRetentionMonths:24,impulseWaitDays:3,lastDataReview:null},d.settings&&typeof d.settings==='object'?d.settings:{});
  if(!profileMap[d.settings.globalRigor])d.settings.globalRigor='balanced';
  return d;
 }
 function profile(){return profileMap[safe().settings.globalRigor]||profileMap.balanced;}
 function activeTx(){return Array.isArray(state.transactions)?state.transactions:[];}
 function completedMonths(n=3){return typeof porqRecentCompletedMonths==='function'?porqRecentCompletedMonths(n,1):[];}
 function monthlyIncome(){return typeof pfxEffectiveMonthlyIncome==='function'?Math.max(0,num(pfxEffectiveMonthlyIncome())):typeof incomeTotalExpected==='function'?Math.max(0,num(incomeTotalExpected())):0;}
 function essentialMonthly(){return typeof pfxEssentialMonthly==='function'?pfxEssentialMonthly():null;}
 function reserveFloor(){const d=safe().settings,p=profile(),ess=essentialMonthly();return cents(d.protectedReserveCents)+(ess&&ess>0?Math.round(ess*p.bufferMonths):0);}
 function baseLiquid(){return originalLiquidCash?Math.max(0,num(originalLiquidCash())):0;}
 function availableCash(){return Math.max(0,baseLiquid()-reserveFloor());}
 function discretionaryActual(month){
  const essential=(pfx().preferences?.essentialCategoryIds||[]);
  return activeTx().filter(t=>t.type==='expense'&&monthOf(t.date)===month&&(!essential.length||!essential.includes(t.categoryId))).reduce((n,t)=>n+cents(t.amountCents),0);
 }
 function discretionaryAverage(){
  const months=completedMonths(3);if(!months.length)return null;
  const evidence=months.filter(m=>activeTx().some(t=>t.type==='expense'&&monthOf(t.date)===m));if(evidence.length<2)return null;
  return Math.round(evidence.reduce((n,m)=>n+discretionaryActual(m),0)/evidence.length);
 }
 function discretionaryCap(){
  const d=safe().settings,manual=cents(d.monthlyDiscretionaryCapCents);if(manual>0)return manual;
  const budgets=state.budgets?.[monthNow()]||{};const essentials=pfx().preferences?.essentialCategoryIds||[];
  const sum=state.categories.reduce((n,c)=>n+(!essentials.includes(c.id)?cents(budgets[c.id]):0),0);
  if(sum>0)return sum;
  return discretionaryAverage();
 }
 function dailyWeekly(){
  const cap=discretionaryCap();if(cap===null||cap===undefined)return {known:false};
  const m=monthNow(),days=daysIn(m),day=Math.min(days,Math.max(1,Number(now().slice(-2))));
  const spent=discretionaryActual(m),factor=profile().spendFactor,adjusted=Math.round(cap*factor),remaining=Math.max(0,adjusted-spent),remainingDays=Math.max(1,days-day+1);
  return {known:true,cap,adjusted,spent,remaining,remainingDays,daily:Math.floor(remaining/remainingDays),weekly:Math.min(remaining,Math.floor(remaining/remainingDays*7)),percent:adjusted>0?spent/adjusted:0};
 }
 function categoryRiskRows(){
  const m=monthNow(),budgets=state.budgets?.[m]||{},essential=pfx().preferences?.essentialCategoryIds||[],elapsed=Math.max(1,Math.min(daysIn(m),Number(now().slice(-2)))),ratio=daysIn(m)/elapsed;
  return state.categories.map(c=>{
   const limit=cents(budgets[c.id]);if(!limit)return null;
   const spent=activeTx().filter(t=>t.type==='expense'&&monthOf(t.date)===m&&t.categoryId===c.id).reduce((n,t)=>n+cents(t.amountCents),0);
   const pace=spent*ratio,pct=limit?spent/limit:0,projected=limit?pace/limit:0;
   const status=projected>=profile().critical?'critical':projected>=profile().warning?'warning':'safe';
   return {id:c.id,name:c.name,limit,spent,pace,pct,projected,status,essential:essential.includes(c.id)};
  }).filter(Boolean).sort((a,b)=>b.projected-a.projected);
 }
 function smallSpend(){try{return typeof pfxSmallRecurring==='function'?pfxSmallRecurring():[]}catch{return []}}
 function repeatExpenseGroups(){
  const from=addDays(now(),-179),map=new Map();
  activeTx().filter(t=>t.type==='expense'&&t.date>=from&&t.date<=now()).forEach(t=>{
   const key=`${norm(t.description)}|${t.categoryId||''}`;if(!key.split('|')[0])return;
   if(!map.has(key))map.set(key,{name:t.description||'Sem descrição',categoryId:t.categoryId,items:[]});map.get(key).items.push(t);
  });
  return [...map.values()].filter(g=>new Set(g.items.map(t=>monthOf(t.date))).size>=3).map(g=>({name:g.name,categoryId:g.categoryId,months:new Set(g.items.map(t=>monthOf(t.date))).size,total:g.items.reduce((n,t)=>n+cents(t.amountCents),0),average:Math.round(g.items.reduce((n,t)=>n+cents(t.amountCents),0)/g.items.length),latest:g.items.map(t=>t.date).sort().slice(-1)[0]})).sort((a,b)=>b.total-a.total);
 }
 function subscriptionMonthlyEstimate(item){
  const amount=cents(item.amountCents??item.valueCents??item.priceCents),freq=String(item.frequency||'monthly').toLowerCase();
  if(['weekly','weeklyly'].includes(freq))return Math.round(amount*52/12);
  if(['biweekly','fortnightly'].includes(freq))return Math.round(amount*26/12);
  if(['annual','yearly','annually'].includes(freq))return Math.round(amount/12);
  if(['quarterly','trimestral'].includes(freq))return Math.round(amount/3);
  if(['once','single','one-time'].includes(freq))return 0;
  return amount;
 }
 function hiddenSpend(){
  const repeated=repeatExpenseGroups(),subscriptions=(state.subscriptions||[]).filter(x=>x.active!==false),planned=(state.plannedPayments||[]).filter(x=>x.active!==false);
  const knownSubscriptionMonthly=subscriptions.reduce((n,x)=>n+subscriptionMonthlyEstimate(x),0);
  return {repeated,subscriptions,planned,knownSubscriptionMonthly,totalRepeated:repeated.reduce((n,x)=>n+x.total,0)};
 }
 function overrunForecast(){return categoryRiskRows().map(x=>({...x,overrunCents:Math.max(0,Math.round(x.pace-x.limit))})).filter(x=>x.status!=='safe');}
 function cutSimulation(percent=safe().settings.savingsCutPercent){const avg=discretionaryAverage();if(avg===null)return null;const p=Math.max(0,Math.min(80,num(percent)));return {average:avg,percent:p,monthly:Math.round(avg*p/100),annual:Math.round(avg*p/100*12)};}
 function priceKey(name,unit='un'){return `${norm(name)}|${norm(unit||'un')}`;}
 function addPrice({name,unit='un',priceCents,date=now(),source='',origin='manual',note=''}){
  const key=priceKey(name,unit);if(!key.split('|')[0]||cents(priceCents)<=0||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date))return false;
  const rows=safe().priceHistory,month=monthOf(date),same=rows.find(x=>x.key===key&&x.month===month&&norm(x.source)===norm(source)&&x.origin===origin);
  if(same&&same.priceCents===cents(priceCents))return false;
  if(same){same.priceCents=cents(priceCents);same.date=date;same.note=note||same.note;same.updatedAt=new Date().toISOString();return true;}
  rows.push({id:uid(),key,name:String(name).trim().slice(0,90),unit:String(unit||'un').trim().slice(0,20),priceCents:cents(priceCents),date,month,source:String(source||'').trim().slice(0,100),origin,note:String(note||'').trim().slice(0,240),createdAt:new Date().toISOString()});
  rows.sort((a,b)=>a.date.localeCompare(b.date));return true;
 }
 function groupedPrices(){
  const map=new Map();safe().priceHistory.forEach(x=>{if(!map.has(x.key))map.set(x.key,[]);map.get(x.key).push(x)});
  return [...map.entries()].map(([key,rows])=>{
   rows.sort((a,b)=>a.date.localeCompare(b.date)||String(a.createdAt||'').localeCompare(String(b.createdAt||'')));
   const bySupplier=new Map();rows.forEach(x=>{const supplier=norm(x.source)||'sem fornecedor';if(!bySupplier.has(supplier))bySupplier.set(supplier,[]);bySupplier.get(supplier).push(x)});
   const series=[...bySupplier.entries()].map(([supplier,items])=>{const byMonth=new Map();items.forEach(x=>byMonth.set(x.month,x));const monthly=[...byMonth.values()].sort((a,b)=>a.month.localeCompare(b.month));return {supplier,monthly,latest:monthly.at(-1),prev:monthly.at(-2)}}).filter(x=>x.latest).sort((a,b)=>((b.monthly.length>=2?1:0)-(a.monthly.length>=2?1:0))||(b.latest.date.localeCompare(a.latest.date))||(b.monthly.length-a.monthly.length));
   const best=series.find(x=>x.monthly.length>=2)||series[0],latest=best?.latest||rows.at(-1),prev=best?.prev||null,monthly=best?.monthly||[latest].filter(Boolean);
   return {key,rows,monthly,latest,prev,source:latest?.source||'',comparable:!!prev,change:prev&&prev.priceCents>0?(latest.priceCents-prev.priceCents)/prev.priceCents*100:null,suppliers:series.map(x=>x.supplier)};
  }).sort((a,b)=>(b.latest?.date||'').localeCompare(a.latest?.date||''));
 }
 function priceAgeDays(row){return row?.date?Math.max(0,Math.floor((new Date(`${now()}T12:00:00`)-new Date(`${row.date}T12:00:00`))/86400000)):Infinity;}
 function staleSignals(){
  const out=[];groupedPrices().forEach(g=>{const age=priceAgeDays(g.latest);if(age>90)out.push({key:`price:${g.key}`,fingerprint:`${g.latest.date}|${g.latest.priceCents}|${g.latest.source||''}`,type:'Preço antigo',name:g.latest.name,detail:`Última observação há ${age} dias · ${cash(g.latest.priceCents)}.`});});
  (state.annualObligations||[]).filter(x=>x.active!==false&&x.dueDate&&x.dueDate<now()).forEach(x=>out.push({key:`annual:${x.id||norm(x.title||x.name)}`,fingerprint:`${x.dueDate}|${x.amountCents||0}|${x.lastPaidDate||''}`,type:'Obrigação vencida',name:x.title||x.name||'Obrigação anual',detail:`Data prevista ${dateLabel(x.dueDate)}. Confirme se foi paga ou reagendada.`}));
  (pfx().creditCards||[]).filter(x=>x.active!==false&&x.updatedAt&&priceAgeDays({date:String(x.updatedAt).slice(0,10)})>180).forEach(x=>out.push({key:`card:${x.id}`,fingerprint:`${x.updatedAt}|${x.limitCents||0}|${x.dueDay||''}|${x.closingDay||''}`,type:'Cartão por rever',name:x.name,detail:'Dados do limite ou vencimento sem revisão há mais de 180 dias.'}));
  (pfx().utilityBills||[]).filter(x=>x.active!==false&&x.updatedAt&&priceAgeDays({date:String(x.updatedAt).slice(0,10)})>180).forEach(x=>out.push({key:`utility:${x.id}`,fingerprint:`${x.updatedAt}|${x.amountCents||0}|${x.dueDay||''}`,type:'Conta doméstica por rever',name:x.name,detail:'Valor ou cadastro sem revisão há mais de 180 dias.'}));
  const active=safe().reviewFlags.filter(f=>dayDiff(f.reviewedAt,now())<=30);
  return out.filter(x=>!active.some(f=>f.key===x.key&&f.fingerprint===x.fingerprint));
 }
 function dayDiff(a,b){if(!a||!b)return 999;const start=new Date(`${String(a).slice(0,10)}T12:00:00`),end=new Date(`${String(b).slice(0,10)}T12:00:00`);return Math.max(0,Math.floor((end-start)/86400000));}
 function utilityConsumptionAnomalies(){
  const root=pfx(),readings=root.v12?.meterReadings||[],out=[],limit=num(root.v12?.settings?.utilityAnomalyPercent)||25;
  (root.utilityBills||[]).filter(b=>b.active!==false&&b.meterUnit).forEach(b=>{
   const r=readings.filter(x=>x.billId===b.id&&Number.isFinite(Number(x.consumption))&&Number(x.consumption)>=0).sort((a,b)=>a.date.localeCompare(b.date));
   if(r.length<3)return;const latest=r.at(-1),hist=r.slice(-4,-1).map(x=>num(x.consumption)),avg=hist.reduce((a,v)=>a+v,0)/hist.length;
   if(avg>0&&num(latest.consumption)>avg*(1+limit/100))out.push({bill:b,latest,avg,pct:(num(latest.consumption)/avg-1)*100});
  });return out.sort((a,b)=>b.pct-a.pct);
 }
 function arrearsSnapshot(){
  const rows=window.PORQUINHO_V13?.utilityRows?.(monthNow())||[];
  return {rows,count:rows.reduce((n,r)=>n+num(r.overdueCyclesCount),0),amount:rows.reduce((n,r)=>n+cents(r.arrearsCents),0),bills:rows.filter(r=>r.arrearsCents>0).length};
 }
 function cardUtilization(){
  return (pfx().creditCards||[]).filter(c=>c.active!==false&&num(c.limitCents)>0).map(c=>{const used=typeof pfxV11Outstanding==='function'?pfxV11Outstanding(c):0,limit=cents(c.limitCents);return {name:c.name,limit,used,available:Math.max(0,limit-used),ratio:used/limit};}).sort((a,b)=>b.ratio-a.ratio);
 }
 function annualRows(){return (state.annualObligations||[]).filter(x=>x.active!==false&&x.dueDate&&cents(x.amountCents)>0).map(x=>{const delta=Math.round((new Date(`${x.dueDate}T12:00:00`)-new Date(`${now()}T12:00:00`))/86400000),months=Math.ceil(delta/30.4375);return {...x,months,monthlyProvision:months>0?Math.ceil(cents(x.amountCents)/months):null};}).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));}
 function dangerousMonths(){
  const months=Array.from({length:12},(_,i)=>addMonths(monthNow(),i));let cashBalance=baseLiquid()-reserveFloor();const averageVariable=discretionaryAverage()??(typeof porqAverageVariableExpense==='function'?num(porqAverageVariableExpense(3)):0);
  return months.map(m=>{
   const inc=(typeof incomeOccurrencesForMonth==='function'?incomeOccurrencesForMonth(m):[]).filter(x=>!x.paid&&x.date>=now()).reduce((n,x)=>n+cents(x.amountCents),0);
   const outs=(typeof porqProjectedOccurrences==='function'?porqProjectedOccurrences(m):[]).filter(x=>!x.paid&&!x.skipped&&x.amountCents>0).reduce((n,x)=>n+cents(x.amountCents),0);
   const variable=m===monthNow()?Math.max(0,averageVariable-discretionaryActual(m)):averageVariable;
   const net=inc-outs-variable;cashBalance+=net;return {month:m,income:inc,obligations:outs,variable,net,balance:cashBalance,risk:cashBalance<0?'critical':cashBalance<Math.max(1,averageVariable*.25)?'warning':'safe'};
  });
 }
 function incomeSourceMonthlyValue(source){
  if(source.frequency!=='irregular')return {value:typeof incomeMonthlyEquivalent==='function'?Math.max(0,num(incomeMonthlyEquivalent(source))):Math.max(0,num(source.amountCents)),basis:'Frequência cadastrada',confidence:'normal'};
  const months=completedMonths(6);if(!months.length)return {value:0,basis:'Sem histórico mensal suficiente',confidence:'low'};
  const monthly=months.map(m=>activeTx().filter(t=>t.type==='income'&&t.incomeSourceId===source.id&&monthOf(t.date)===m).reduce((n,t)=>n+cents(t.amountCents),0));
  const evidence=monthly.filter(v=>v>0).length;if(evidence<2)return {value:0,basis:'Rendimento irregular sem pelo menos dois meses confirmados',confidence:'low'};
  return {value:Math.round(monthly.reduce((a,b)=>a+b,0)/months.length),basis:`Média de ${months.length} meses completos, incluindo meses sem recebimento`,confidence:evidence>=4?'moderate':'low'};
 }
 function incomeDependency(){
  const active=(state.incomeSources||[]).filter(x=>x.status==='active'),rows=active.map(x=>({...incomeSourceMonthlyValue(x),name:x.name,id:x.id,frequency:x.frequency})),total=rows.reduce((n,x)=>n+x.value,0);
  return rows.map(x=>{const share=total>0?x.value/total:0;return {...x,share,dependence:share>=.6?'Alta':share>=.35?'Moderada':'Diversificada'};}).sort((a,b)=>b.share-a.share);
 }
 function incomeShock(){
  const rows=incomeDependency(),total=rows.reduce((n,x)=>n+x.value,0),id=$('v14ShockSource')?.value||'all',drop=Math.max(0,Math.min(100,num($('v14ShockDrop')?.value??25)))/100,duration=Math.max(1,Math.min(24,num($('v14ShockDuration')?.value??3)));
  const selected=rows.filter(x=>id==='all'||x.id===id),lost=selected.reduce((n,x)=>n+x.value,0)*drop,after=total-lost,observed=(essentialMonthly()&&essentialMonthly()>0?essentialMonthly():0)+(discretionaryAverage()||0),expense=observed>0?observed:(typeof porqOriginalFixedMonthly==='function'?num(porqOriginalFixedMonthly()):0),gap=Math.max(0,expense-after);
  return {total,lost,after,expense,gap,duration,totalGap:gap*duration,confidence:rows.some(x=>x.confidence==='low')?'low':rows.some(x=>x.confidence==='moderate')?'moderate':'high'};
 }
 function independence(){
  const essentials=essentialMonthly(),disp=discretionaryAverage(),base=(essentials&&essentials>0?essentials:0)+(disp!==null?disp:0),withdrawal=Math.max(.5,Math.min(10,num($('v14WithdrawalRate')?.value??safe().settings.independenceWithdrawalRate)))/100;
  return {monthly:base,annual:base*12,rate:withdrawal,target:base*12/withdrawal,current:availableCash(),gap:Math.max(0,base*12/withdrawal-availableCash())};
 }
 function suspiciousPatterns(){
  const dup=typeof pfxDuplicateTransactions==='function'?pfxDuplicateTransactions():[],small=smallSpend(),anomaly=typeof pfxExpenseAnomalies==='function'?pfxExpenseAnomalies(monthNow()):[],cons=utilityConsumptionAnomalies();
  return {dup,small,anomaly,cons};
 }
 function ensureHost(id,viewId,afterId){
  let el=$(id);if(el)return el;const view=$(viewId);if(!view)return null;el=document.createElement('section');el.id=id;el.className='v14-host';
  const anchor=afterId?$(afterId):null;if(anchor&&anchor.parentNode===view)anchor.insertAdjacentElement('afterend',el);else view.appendChild(el);return el;
 }
 function panel(title,subtitle,body,klass='') {return `<section class="v14-panel ${klass}"><header><div><h3>${txt(title)}</h3><p>${txt(subtitle)}</p></div></header>${body}</section>`;}
 function row(name,detail,value='',cls=''){return `<div class="v14-row"><div><strong>${txt(name)}</strong><small>${txt(detail)}</small></div>${value?`<b class="${cls}">${txt(value)}</b>`:''}</div>`;}
 function statusZone(status){return status==='critical'?'<span class="v14-status critical">Crítico</span>':status==='warning'?'<span class="v14-status warning">Atenção</span>':'<span class="v14-status safe">Dentro da margem</span>';}

 const style=document.createElement('style');style.id='porquinho-v14-styles';style.textContent=`
 .v14-host{margin:18px 0 22px;min-width:0}.v14-section-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin:18px 0 12px}.v14-section-head span:not(.v14-profile-chip){font-size:10px;letter-spacing:.14em;color:var(--muted);font-weight:800}.v14-section-head h2{font-size:clamp(19px,2vw,25px);margin:4px 0 5px}.v14-section-head p{color:var(--muted);font-size:13px;margin:0;line-height:1.5}.v14-profile-chip{border:1px solid var(--line);background:var(--panel-soft,rgba(255,255,255,.035));padding:7px 11px;border-radius:999px;font-size:11px;white-space:nowrap}.v14-grid{display:grid;gap:12px;min-width:0}.v14-grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}.v14-panel{background:var(--panel, var(--surface));border:1px solid var(--line);border-radius:16px;padding:16px;min-width:0;box-shadow:0 8px 24px rgba(0,0,0,.08)}.v14-panel>header{margin-bottom:13px}.v14-panel h3{font-size:15px;margin:0 0 4px}.v14-panel header p{font-size:11px;color:var(--muted);margin:0;line-height:1.45}.v14-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:10px 0}.v14-kpis>div{background:var(--panel-soft,rgba(255,255,255,.035));border:1px solid var(--line);border-radius:11px;padding:10px;min-width:0}.v14-kpis small{display:block;color:var(--muted);font-size:10px;margin-bottom:5px}.v14-kpis b{font-size:clamp(14px,1.4vw,19px);overflow-wrap:anywhere}.v14-list{display:grid;gap:4px}.v14-row{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding:10px 0;min-width:0}.v14-row:last-child{border-bottom:0}.v14-row>div{min-width:0;display:grid;gap:3px}.v14-row strong{font-size:12px;overflow-wrap:anywhere}.v14-row small{font-size:10px;color:var(--muted);line-height:1.45}.v14-row>b{font-size:12px;white-space:nowrap}.v14-muted{display:block;color:var(--muted);font-size:10px;line-height:1.5;margin-top:9px}.v14-note{background:var(--panel-soft,rgba(255,255,255,.035));border:1px solid var(--line);border-radius:11px;padding:11px;margin-top:11px;font-size:11px;color:var(--muted);line-height:1.5}.v14-empty{padding:12px;border:1px dashed var(--line);border-radius:11px;color:var(--muted);font-size:11px;line-height:1.5}.v14-meter{height:9px;border-radius:99px;background:var(--line);overflow:hidden;margin:12px 0 8px}.v14-meter i{display:block;height:100%;border-radius:99px;background:var(--accent);max-width:100%}.v14-callout{border:1px solid var(--line);border-radius:12px;padding:13px;display:grid;gap:5px}.v14-callout strong{font-size:13px}.v14-callout span{font-size:11px;color:var(--muted)}.v14-callout.warning{border-color:rgba(232,175,75,.5)}.v14-callout.critical{border-color:rgba(225,91,104,.6)}.v14-status{font-size:9px;padding:3px 7px;border-radius:99px;margin-left:5px;white-space:nowrap}.v14-status.safe{background:rgba(57,180,132,.12);color:var(--green)}.v14-status.warning{background:rgba(232,175,75,.12);color:var(--amber)}.v14-status.critical{background:rgba(225,91,104,.13);color:var(--red)}.v14-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:end}.v14-form label{display:grid;gap:5px;font-size:11px;color:var(--muted);min-width:0}.v14-form .field{width:100%;min-width:0}.v14-span{grid-column:1/-1}.v14-details{margin-top:13px;border-top:1px solid var(--line);padding-top:10px}.v14-details summary{cursor:pointer;font-size:11px;font-weight:750}.v14-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.v14-actions .btn{white-space:nowrap}.v14-row .negative{color:var(--red)}.v14-row .positive{color:var(--green)}.v14-row .amber{color:var(--amber)}.v14-wishlist-mode{margin:6px 0 12px;padding:10px;border:1px solid var(--line);border-radius:11px;background:var(--panel-soft,rgba(255,255,255,.035))}
 @media(max-width:760px){.v14-grid.two{grid-template-columns:1fr}.v14-panel{padding:13px}.v14-section-head{align-items:flex-start}.v14-kpis{gap:7px}.v14-row{align-items:flex-start}.v14-row .v14-actions{max-width:50%}}
 @media(max-width:420px){.v14-form{grid-template-columns:1fr}.v14-form .v14-span{grid-column:auto}.v14-kpis b{font-size:14px}.v14-section-head{display:block}.v14-profile-chip{display:inline-block;margin-top:7px}}
 `;document.head.appendChild(style);
 const navStyle=document.createElement('style');navStyle.id='porquinho-v14-mobile-static-nav';navStyle.textContent=`
 @media(max-width:760px){
  .app{display:block!important;padding-bottom:calc(72px + env(safe-area-inset-bottom))!important;overflow-x:hidden!important}
  .sidebar{position:fixed!important;top:auto!important;bottom:0!important;left:0!important;right:0!important;width:100%!important;height:calc(64px + env(safe-area-inset-bottom))!important;min-height:64px!important;padding:5px 7px calc(5px + env(safe-area-inset-bottom))!important;display:block!important;overflow:hidden!important;z-index:50!important}
  .sidebar .brand,.sidebar .nav-label,.sidebar .sidebar-bottom{display:none!important}
  .sidebar .nav{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;grid-template-rows:1fr!important;grid-auto-flow:row!important;gap:2px!important;width:100%!important;height:100%!important;overflow:hidden!important;overflow-x:hidden!important;overflow-y:hidden!important;flex:none!important}
  .sidebar .nav button{display:flex!important;position:relative!important;flex:initial!important;min-width:0!important;width:100%!important;height:100%!important;min-height:0!important;max-width:none!important;padding:4px 1px!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:0!important;white-space:nowrap!important;overflow:hidden!important}
  .sidebar .nav button span:not(.nav-icon):not(.nav-count){display:none!important}
  .sidebar .nav-icon{display:grid!important;place-items:center!important;width:100%!important;flex:none!important;font-size:clamp(18px,5vw,23px)!important;line-height:1!important}
  .sidebar .nav-count{position:absolute!important;top:2px!important;right:calc(50% - 19px)!important;margin:0!important;min-width:15px!important;height:15px!important;padding:0 3px!important;font-size:8px!important}
  .sidebar .nav button.active:before{left:25%!important;right:25%!important;top:-5px!important;bottom:auto!important;width:auto!important;height:2px!important}
  .main{width:100%!important;max-width:100%!important;min-width:0!important;padding-bottom:28px!important}
 }
 @media(max-height:520px) and (pointer:coarse){
  .app{display:block!important;padding-bottom:calc(66px + env(safe-area-inset-bottom))!important}
  .sidebar{position:fixed!important;top:auto!important;bottom:0!important;left:0!important;right:0!important;width:100%!important;height:calc(56px + env(safe-area-inset-bottom))!important;padding:4px 8px calc(4px + env(safe-area-inset-bottom))!important}
  .sidebar .brand,.sidebar .nav-label,.sidebar .sidebar-bottom{display:none!important}
  .sidebar .nav{display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;grid-template-rows:1fr!important;overflow:hidden!important;gap:3px!important;height:100%!important}
  .sidebar .nav button{min-width:0!important;min-height:0!important;flex-direction:column!important;justify-content:center!important}
  .sidebar .nav button span:not(.nav-icon):not(.nav-count){display:none!important}
 }
 `;document.head.appendChild(navStyle);
 function renderDashboard(){
  const host=ensureHost('pfxV14Dashboard','view-dashboard');if(!host)return;const d=dailyWeekly(),p=profile(),arrears=arrearsSnapshot(),danger=dangerousMonths(),firstRisk=danger.find(x=>x.risk!=='safe'),cashFree=availableCash(),floor=reserveFloor();
  const dailyMarkup=d.known?`<div class="v14-kpis"><div><small>Limite para hoje</small><b>${cash(d.daily)}</b></div><div><small>Limite para os próximos 7 dias</small><b>${cash(d.weekly)}</b></div><div><small>Orçamento flexível ajustado</small><b>${cash(d.adjusted)}</b></div><div><small>Já utilizado no mês</small><b>${cash(d.spent)}</b></div></div><div class="v14-meter"><i style="width:${Math.min(100,Math.max(0,d.percent*100))}%"></i></div><small class="v14-muted">Base: ${cash(d.cap)} ${safe().settings.monthlyDiscretionaryCapCents?'de limite mensal definido':'de referência de histórico/orçamento'} × perfil ${p.label}. Restam ${d.remainingDays} dias no ciclo.</small>`:`<div class="v14-empty">Ainda não há orçamento ou histórico suficiente para sugerir limites diários. Registe despesas ou defina um limite mensal em Ajustes.</div>`;
  const firstRiskText=firstRisk?`${monthLabel(firstRisk.month)} · saldo projectado ${cash(firstRisk.balance)}`:'Nenhum mês crítico identificado no horizonte de 12 meses.';
  host.innerHTML=`<div class="v14-section-head"><div><span>CAMADA DE DECISÃO</span><h2>Ritmo de gastos e segurança</h2><p>O painel combina orçamento, despesas realizadas, compromissos e perfil de rigor. As recomendações não alteram lançamentos.</p></div><span class="v14-profile-chip">${p.label}</span></div><div class="v14-grid two">
   ${panel('Limites diário e semanal','Orçamento adaptativo para o restante do mês',dailyMarkup)}
   ${panel('Zona de segurança','Liquidez depois das reservas protegidas',`<div class="v14-kpis"><div><small>Disponível para decisões</small><b>${cash(cashFree)}</b></div><div><small>Reserva protegida</small><b>${cash(floor)}</b></div><div><small>Saldo líquido original</small><b>${cash(baseLiquid())}</b></div><div><small>Contas atrasadas</small><b>${cash(arrears.amount)}</b></div></div><div class="v14-note">O saldo protegido é uma regra de planeamento, não um bloqueio bancário. O dinheiro continua pertencendo às contas reais.</div>`)}
   ${panel('Próximo mês sob pressão','Projecção consolidada de compromissos e renda',`<div class="v14-callout ${firstRisk?.risk||'safe'}"><strong>${firstRisk?`Rever ${monthLabel(firstRisk.month)}`:'Sem sinal crítico detectado'}</strong><span>${txt(firstRiskText)}</span></div><small class="v14-muted">A projeção usa as ocorrências registadas, renda calendarizada e média variável disponível. Não representa garantia de saldo.</small>`)}
   ${panel('Pequenas despesas recorrentes','Sinais agrupados a partir de movimentações existentes',`<div class="v14-list">${smallSpend().slice(0,4).map(x=>row(x.name,`${x.count} lançamentos · ${x.average?cash(x.average)+' por compra':''}`,cash(x.total))).join('')||'<div class="v14-empty">Ainda não há padrões recorrentes pequenos suficientes.</div>'}</div>`)}
  </div>`;
 }
 function renderPlanning(){
  const host=ensureHost('pfxV14Planning','view-planning','pfxV13UtilityArrears');if(!host)return;
  const prices=groupedPrices(),annual=annualRows(),stocks=safe().productStock,queue=safe().shoppingQueue,impulse=safe().impulseQueue;
  const priceRows=prices.slice(0,12).map(g=>row(`${g.latest.name} · ${cash(g.latest.priceCents)}`,`${g.monthly.length} observações nesta série · ${g.latest.unit} · ${dateLabel(g.latest.date)} · ${g.latest.source||'fornecedor não informado'}${g.prev?` · anterior ${cash(g.prev.priceCents)} (${g.prev.month})`:' · preço-base'}`,g.change===null?'Sem comparação':`${g.change>=0?'+':''}${g.change.toFixed(1).replace('.',',')}%`,g.change>0?'negative':g.change<0?'positive':'')).join('')||'<div class="v14-empty">Ainda não existe histórico de preços. Registe observações aqui ou edite os produtos da sua meta de aquisição.</div>';
  const stockRows=stocks.map(x=>{const months=x.monthlyUse>0?Math.max(0,(x.stock-num(x.safetyStock||0))/x.monthlyUse):null;const due=months===null?'Consumo não informado':months<=0?'Repor agora':`Repor em ${months.toFixed(1).replace('.',',')} mês(es)`;const monthlyCost=x.unitPriceCents?cash(Math.round(x.monthlyUse*x.unitPriceCents))+'/mês':'Preço não informado';return `<div class="v14-row"><div><strong>${txt(x.name)}</strong><small>${txt(x.stock)} ${txt(x.unit)} disponíveis · consumo ${txt(x.monthlyUse)} ${txt(x.unit)}/mês · stock de segurança ${txt(x.safetyStock)} · ${txt(due)} · custo estimado ${txt(monthlyCost)}</small></div><div class="v14-actions"><button class="btn small" data-v14-action="stock-edit" data-id="${txt(x.id)}">Editar</button><button class="btn small danger" data-v14-action="stock-remove" data-id="${txt(x.id)}">Remover</button></div></div>`;}).join('')||'<div class="v14-empty">Cadastre o stock de produtos utilizados regularmente para prever reposições. O sistema não presume quanto você consome.</div>';
  const annualRowsHtml=annual.map(x=>row(x.title||x.name,x.months>0?`Vence ${dateLabel(x.dueDate)} · ${x.months} mês(es) para preparar`:`Venceu em ${dateLabel(x.dueDate)} · confirmar pagamento ou reagendamento`,x.monthlyProvision===null?'Rever vencimento':`${cash(x.monthlyProvision)}/mês`,x.monthlyProvision===null?'negative':'')).join('')||'<div class="v14-empty">Nenhuma obrigação anual activa foi encontrada.</div>';
  const queueHtml=queue.filter(x=>x.status!=='done'&&x.status!=='discarded').sort((a,b)=>({immediate:0,soon:1,wish:2}[a.priority]??3)-({immediate:0,soon:1,wish:2}[b.priority]??3)).map(x=>`<div class="v14-row"><div><strong>${txt(x.name)}</strong><small>${x.quantity} ${txt(x.unit||'un')} · ${x.priceCents>0?`${cash(x.priceCents)} por unidade · total ${cash(x.priceCents*x.quantity)}`:'preço não informado'} · ${x.priority==='immediate'?'Necessidade imediata':x.priority==='soon'?'Reposição próxima':'Desejo'}</small></div><div class="v14-actions"><button class="btn small" data-v14-action="queue-done" data-id="${txt(x.id)}">Arquivar item</button><button class="btn small danger" data-v14-action="queue-delete" data-id="${txt(x.id)}">Remover</button></div></div>`).join('')||'<div class="v14-empty">Sua lista prioritária está vazia.</div>';
  const impulseHtml=impulse.filter(x=>x.status==='waiting').map(x=>{const ready=x.reviewDate<=now();return `<div class="v14-row"><div><strong>${txt(x.name)}</strong><small>${cash(x.priceCents)} · ${ready?'Período de espera concluído':`Reavaliar em ${dateLabel(x.reviewDate)}`}</small></div><div class="v14-actions"><button class="btn small" data-v14-action="impulse-keep" data-id="${txt(x.id)}">Manter interesse</button><button class="btn small danger" data-v14-action="impulse-drop" data-id="${txt(x.id)}">Descartar</button></div></div>`;}).join('')||'<div class="v14-empty">Nenhuma compra em período de espera.</div>';
  const impulseArchive=impulse.filter(x=>x.status!=='waiting').slice(0,6).map(x=>row(x.name,`${x.status==='reconsidered'?'Interesse mantido':'Descartada'} · ${dateLabel(x.closedAt||x.createdAt)}`,cash(x.priceCents))).join('');
  host.innerHTML=`<div class="v14-section-head"><div><span>PLANEAMENTO OPERACIONAL</span><h2>Compras, reposições e compromissos anuais</h2><p>Esta área transforma desejos e despesas previsíveis em decisões com preço, prioridade, stock e calendário.</p></div></div><div class="v14-grid two">
   ${panel('Histórico de preços e inflação pessoal','Comparações apenas entre observações do mesmo produto e unidade',`<div class="v14-list">${priceRows}</div><details class="v14-details"><summary>Registar preço observado ou corrigir erro</summary><form id="v14PriceForm" class="v14-form"><label>Produto<input class="field" id="v14PriceName" required maxlength="90" placeholder="Ex.: shampoo 300 ml"></label><label>Preço unitário (R$)<input class="field" id="v14PriceValue" type="number" min="0.01" step="0.01" required></label><label>Unidade<input class="field" id="v14PriceUnit" maxlength="20" value="un" placeholder="un, g, ml, kg"></label><label>Data<input class="field" id="v14PriceDate" type="date" required value="${now()}"></label><label>Fornecedor / loja<input class="field" id="v14PriceSource" maxlength="100" placeholder="Opcional"></label><label>Operação<select class="field" id="v14PriceMode"><option value="observe">Nova observação de preço real</option><option value="correct">Corrigir erro de registo existente</option></select></label><label class="v14-span" id="v14PriceCorrectionWrap" hidden>Registo a corrigir<select class="field" id="v14PriceCorrection"><option value="">Escolha uma observação</option>${safe().priceHistory.map(x=>`<option value="${txt(x.id)}">${txt(x.name)} · ${cash(x.priceCents)}/${txt(x.unit||'un')} · ${txt(x.source||'sem fornecedor')} · ${dateLabel(x.date)}</option>`).join('')}</select></label><button class="btn primary v14-span" type="submit">Guardar observação</button></form><div class="v14-note">Nova observação cria uma comparação histórica. Correcção altera o registo seleccionado e guarda a rastreabilidade do valor anterior, sem criar uma queda artificial no gráfico.</div></details>`)}
   ${panel('Reposição inteligente','Estime quanto stock ainda existe e quando será necessário recomprar',`<form id="v14StockForm" class="v14-form"><label>Produto<input class="field" id="v14StockName" required maxlength="90" placeholder="Ex.: detergente"></label><label>Unidade<input class="field" id="v14StockUnit" maxlength="20" value="un"></label><label>Stock actual<input class="field" id="v14StockQty" type="number" min="0" step="0.01" required></label><label>Consumo médio mensal<input class="field" id="v14StockUse" type="number" min="0.01" step="0.01" required></label><label>Preço unitário actual (R$)<input class="field" id="v14StockPrice" type="number" min="0" step="0.01"></label><label class="v14-span"><span><input type="checkbox" id="v14StockRecordPrice"> Registar este preço como observação real de mercado</span><small>Deixe desmarcado ao corrigir um erro ou apenas actualizar a quantidade em stock.</small></label><label>Stock de segurança (unidades)<input class="field" id="v14StockSafety" type="number" min="0" step="0.01" value="1"></label><button class="btn primary v14-span" type="submit">Guardar controlo de reposição</button></form><div class="v14-list">${stockRows}</div>`)}
   ${panel('Lista de compras por prioridade','Reutiliza o histórico de preços sempre que houver correspondência',`<form id="v14QueueForm" class="v14-form"><label>Produto / necessidade<input class="field" id="v14QueueName" required maxlength="90"></label><label>Quantidade<input class="field" id="v14QueueQty" type="number" min="1" step="1" value="1"></label><label>Unidade<input class="field" id="v14QueueUnit" maxlength="20" value="un"></label><label>Preço estimado (R$)<input class="field" id="v14QueuePrice" type="number" min="0" step="0.01" value="0"></label><label>Prioridade<select class="field" id="v14QueuePriority"><option value="immediate">Necessidade imediata</option><option value="soon">Reposição próxima</option><option value="wish">Desejo / sem pressa</option></select></label><button class="btn primary v14-span" type="submit">Adicionar à lista prioritária</button></form><div class="v14-note">Arquivar um item apenas o retira da lista activa; não cria uma despesa nem confirma uma compra. Registe a despesa no livro quando a aquisição acontecer.</div><div class="v14-list">${queueHtml}</div>`)}
   ${panel('Período de reflexão para compras','Registe uma vontade de compra antes de transformá-la numa decisão',`<form id="v14ImpulseForm" class="v14-form"><label>O que pretende comprar?<input class="field" id="v14ImpulseName" required maxlength="90"></label><label>Preço (R$)<input class="field" id="v14ImpulsePrice" type="number" min="0.01" step="0.01" required></label><label>Período de espera<select class="field" id="v14ImpulseDays"><option value="1">24 horas</option><option value="3" selected>3 dias</option><option value="7">7 dias</option><option value="14">14 dias</option><option value="30">30 dias</option></select></label><button class="btn primary v14-span" type="submit">Iniciar período de reflexão</button></form><div class="v14-list">${impulseHtml}</div>${impulseArchive?`<details class="v14-details"><summary>Decisões anteriores</summary><div class="v14-list">${impulseArchive}</div></details>`:''}`)}
   ${panel('Provisão para despesas anuais','Transforma obrigações já cadastradas em uma contribuição mensal de referência',`<div class="v14-list">${annualRowsHtml}</div><div class="v14-note">Provisão é uma recomendação de planeamento. Não cria transferências nem reserva dinheiro automaticamente.</div>`)}
  </div>`;
 }
 function installmentCalculation(){
  const amount=centsFromInput($('v14InstallmentAmount')?.value||0),entry=centsFromInput($('v14InstallmentEntry')?.value||0),count=Math.max(1,Math.min(48,Math.floor(num($('v14InstallmentCount')?.value||1)))),rate=Math.max(0,Math.min(20,num($('v14InstallmentRate')?.value||0)))/100,fees=centsFromInput($('v14InstallmentFees')?.value||0),cardId=$('v14InstallmentCard')?.value||'';
  const financed=Math.max(0,amount-entry);let payment=0;if(financed>0){payment=rate===0?financed/count:financed*rate/(1-Math.pow(1+rate,-count));}
  const total=entry+Math.round(payment)*count+fees,extra=Math.max(0,total-amount),card=(pfx().creditCards||[]).find(x=>x.id===cardId),used=card&&typeof pfxV11Outstanding==='function'?pfxV11Outstanding(card):0,cardCharge=financed+fees,afterRaw=card?num(card.limitCents)-used-cardCharge:null,after=card?Math.max(0,afterRaw):null,limitShortfall=card?Math.max(0,-afterRaw):0;
  return {amount,entry,count,rate,fees,financed,payment:Math.round(payment),total,extra,card,used,cardCharge,after,limitShortfall};
 }
 function renderInstallmentResult(){const host=$('v14InstallmentResult');if(!host)return;const x=installmentCalculation();host.innerHTML=`<div><small>Prestação estimada</small><b>${cash(x.payment)}</b></div><div><small>Custo total com taxas</small><b>${cash(x.total)}</b></div><div><small>Custo adicional sobre o preço</small><b>${cash(x.extra)}</b></div>${x.card?`<div><small>Limite disponível após compra</small><b class="${x.limitShortfall>0?'negative':''}">${cash(x.after)}</b>${x.limitShortfall>0?`<small class="v14-muted">A compra excederia o limite em ${cash(x.limitShortfall)}.</small>`:''}</div>`:''}<small class="v14-muted v14-span">${x.rate?`Taxa mensal informada: ${(x.rate*100).toFixed(2).replace('.',',')}% · `:''}${x.count} parcela(s). Simulação sem lançamento financeiro; confirme as condições reais com o emissor.</small>`;}
 function renderIntelligence(){
  const host=ensureHost('pfxV14Intelligence','view-dashboard');if(!host)return;
  const d=dailyWeekly(),risks=categoryRiskRows(),over=overrunForecast(),cut=cutSimulation(),hidden=hiddenSpend(),cons=utilityConsumptionAnomalies(),arrears=arrearsSnapshot(),cards=cardUtilization(),danger=dangerousMonths(),fi=independence(),susp=suspiciousPatterns(),stale=staleSignals(),p=profile();
  const zoneRows=risks.map(x=>`<div class="v14-row"><div><strong>${txt(x.name)} ${statusZone(x.status)}</strong><small>Realizado ${cash(x.spent)} / limite ${cash(x.limit)} · ritmo projectado ${cash(x.pace)} (${(x.projected*100).toFixed(0)}%)</small></div><b>${cash(x.limit-x.spent)}</b></div>`).join('')||'<div class="v14-empty">Defina limites por categoria em Planejamento para criar zonas de risco.</div>';
  const monthsHtml=danger.map(x=>`<div class="v14-row"><div><strong>${txt(monthLabel(x.month))} ${statusZone(x.risk)}</strong><small>Entradas ${cash(x.income)} · obrigações ${cash(x.obligations)} · variável ${cash(x.variable)}</small></div><b class="${x.balance<0?'negative':''}">${cash(x.balance)}</b></div>`).join('');
  const priceRows=groupedPrices().filter(x=>x.change!==null).slice(0,8).map(x=>row(x.latest.name,`${cash(x.prev.priceCents)} → ${cash(x.latest.priceCents)} · ${x.prev.month} para ${x.latest.month}`,`${x.change>=0?'+':''}${x.change.toFixed(1).replace('.',',')}%`,x.change>0?'negative':x.change<0?'positive':'')).join('')||'<div class="v14-empty">Registe preços em Planejamento para medir inflação pessoal.</div>';
  const smallHtml=susp.small.map(x=>row(x.name,`${x.count} compras recorrentes · ${cash(x.average)} em média`,cash(x.total))).join('')||'<div class="v14-empty">Nenhum padrão suficiente de pequenas despesas.</div>';
  const repeatedHtml=hidden.repeated.slice(0,8).map(x=>row(x.name,`${x.months} meses com repetição · ${x.categoryId?catName(x.categoryId):'sem categoria clara'}`,cash(x.total))).join('')||'<div class="v14-empty">Ainda sem cobranças repetidas suficientes no histórico.</div>';
  const cardHtml=cards.map(x=>row(x.name,`Utilizado ${cash(x.used)} · livre ${cash(x.available)} · limite ${cash(x.limit)}`,(x.ratio*100).toFixed(1).replace('.',',')+'%',x.ratio>=.9?'negative':x.ratio>=.7?'amber':'')).join('')||'<div class="v14-empty">Cadastre os cartões e seus limites para analisar utilização.</div>';
  const consumptionHtml=cons.map(x=>row(x.bill.name,`${x.latest.consumption} ${x.latest.unit} contra média ${x.avg.toFixed(2)} · observação ${dateLabel(x.latest.date)}`,'+'+x.pct.toFixed(1).replace('.',',')+'%','negative')).join('')||'<div class="v14-empty">Ainda não há leituras suficientes para comparar o consumo. São necessárias pelo menos três observações.</div>';
  const staleHtml=stale.slice(0,10).map(x=>row(x.name,`${x.type} · ${x.detail}`,'Rever','amber')).join('')||'<div class="v14-empty">Nenhum dado com data de revisão vencida foi identificado. Ausência de data não é tratada como prova de desactualização.</div>';
  host.innerHTML=`<div class="v14-section-head"><div><span>ANÁLISE TRANSVERSAL</span><h2>Inteligência de gastos e decisões</h2><p>Os indicadores reutilizam movimentações, limites, contas domésticas, leituras, cartões, rendimentos e metas já cadastrados.</p></div><span class="v14-profile-chip">Rigor ${p.label}</span></div><div class="v14-grid two">
   ${panel('Zonas de risco por categoria','Ritmo actual comparado com o limite e ajustado ao perfil global',`<div class="v14-list">${zoneRows}</div>`)}
   ${panel('Limites diários e semanais','Orçamento flexível disponível até ao fim do mês',d.known?`<div class="v14-kpis"><div><small>Hoje</small><b>${cash(d.daily)}</b></div><div><small>7 dias</small><b>${cash(d.weekly)}</b></div><div><small>Restante do mês</small><b>${cash(d.remaining)}</b></div><div><small>Ritmo utilizado</small><b>${(d.percent*100).toFixed(1).replace('.',',')}%</b></div></div>`:'<div class="v14-empty">Dados insuficientes para gerar limite diário.</div>')}
   ${panel('Previsão de estouro','Categorias cujo ritmo actual pode ultrapassar o limite',`<div class="v14-list">${over.map(x=>row(x.name,`Projecção do mês ${cash(x.pace)} · limite ${cash(x.limit)}`,`Excesso ${cash(x.overrunCents)}`,'negative')).join('')||'<div class="v14-empty">Nenhum orçamento está em risco pela velocidade actual de despesas.</div>'}</div>`)}
   ${panel('Pequenas despesas acumuladas','Grupos identificados nas movimentações recentes',`<div class="v14-list">${smallHtml}</div><small class="v14-muted">Não são cobranças automaticamente identificadas como inúteis; são padrões para revisão humana.</small>`)}
   ${panel('Despesas invisíveis / recorrentes','Cruza movimentos repetidos com cobranças que já estão cadastradas',`<div class="v14-kpis"><div><small>Assinaturas activas</small><b>${hidden.subscriptions.length}</b></div><div><small>Estimativa mensal cadastrada</small><b>${cash(hidden.knownSubscriptionMonthly)}</b></div><div><small>Compromissos planeados</small><b>${hidden.planned.length}</b></div></div><div class="v14-list">${repeatedHtml}</div><div class="v14-note">Assinaturas e movimentos repetidos são apresentados separadamente para não somar a mesma cobrança duas vezes.</div>`)}
   ${panel('Inflação pessoal observada','Mudança de preço dos produtos que você acompanhou',`<div class="v14-list">${priceRows}</div>`)}
   ${panel('Anomalias de consumo doméstico','Leituras de água, energia e gás que superaram o próprio histórico',`<div class="v14-list">${consumptionHtml}</div>`)}
   ${panel('Atrasos de contas domésticas','Competências vencidas transportadas entre ciclos',`<div class="v14-kpis"><div><small>Contas com atraso</small><b>${arrears.bills}</b></div><div><small>Competências vencidas</small><b>${arrears.count}</b></div><div><small>Saldo em atraso</small><b>${cash(arrears.amount)}</b></div></div><div class="v14-note">Os detalhes e pagamentos permanecem no centro de contas domésticas em Planejamento.</div>`)}
   ${panel('Utilização dos cartões','Limite comprometido e crédito estimado disponível',`<div class="v14-list">${cardHtml}</div>`)}
   ${panel('Simulador de parcelamento','Compare o custo da compra, os juros e o impacto no limite do cartão',`<form id="v14InstallmentForm" class="v14-form"><label>Preço à vista (R$)<input class="field" id="v14InstallmentAmount" type="number" min="0.01" step="0.01" required value="100"></label><label>Entrada (R$)<input class="field" id="v14InstallmentEntry" type="number" min="0" step="0.01" value="0"></label><label>Número de parcelas<input class="field" id="v14InstallmentCount" type="number" min="1" max="48" step="1" value="3"></label><label>Juros mensal informado (%)<input class="field" id="v14InstallmentRate" type="number" min="0" max="20" step="0.01" value="0"></label><label>Taxas adicionais (R$)<input class="field" id="v14InstallmentFees" type="number" min="0" step="0.01" value="0"></label><label>Cartão a utilizar<select class="field" id="v14InstallmentCard"><option value="">Sem simular limite</option>${(pfx().creditCards||[]).filter(c=>c.active!==false).map(c=>`<option value="${txt(c.id)}">${txt(c.name)} · limite ${cash(c.limitCents)}</option>`).join('')}</select></label><button type="submit" class="btn small">Calcular parcelamento</button></form><div id="v14InstallmentResult" class="v14-kpis"></div><div class="v14-note">O cálculo usa amortização fixa aproximada com taxa mensal informada. Se a loja apresentar parcelas sem juros, mantenha 0%. Nenhuma compra ou dívida é criada.</div>`)}
   ${panel('Meses potencialmente perigosos','Cenário de caixa a 12 meses, com compromissos e variável histórica',`<div class="v14-list">${monthsHtml}</div>`)}
   ${panel('Simulador de poupança por redução','Impacto de pequenas reduções na despesa discricionária',`<form id="v14CutForm" class="v14-form"><label>Redução desejada (%)<input class="field" id="v14CutPercent" type="number" min="0" max="80" step="1" value="${safe().settings.savingsCutPercent}"></label><button class="btn primary" type="submit">Calcular economia</button></form><div id="v14CutResult" class="v14-kpis"><div><small>Base variável média</small><b>${cut?cash(cut.average):'Sem dados'}</b></div><div><small>Economia mensal</small><b>${cut?cash(cut.monthly):'Sem dados'}</b></div><div><small>Economia anual teórica</small><b>${cut?cash(cut.annual):'Sem dados'}</b></div></div>`)}
   ${panel('Independência financeira · simulador','Cálculo matemático ilustrativo, não promessa de rendimento nem recomendação de investimento',`<form id="v14IndependenceForm" class="v14-form"><label>Taxa anual de retirada hipotética (%)<input class="field" id="v14WithdrawalRate" type="number" min="0.5" max="10" step="0.1" value="${safe().settings.independenceWithdrawalRate}"></label><button class="btn small" type="submit">Actualizar cálculo</button></form><div class="v14-kpis"><div><small>Despesa mensal de referência</small><b>${fi.monthly?cash(fi.monthly):'Sem histórico'}</b></div><div><small>Capital teórico pela taxa informada</small><b>${fi.monthly?cash(fi.target):'Não calculável'}</b></div><div><small>Diferença face à liquidez actual</small><b>${fi.monthly?cash(fi.gap):'Não calculável'}</b></div></div>`)}
   ${panel('Padrões suspeitos para revisão','Duplicações potenciais e movimentos fora do padrão',`<div class="v14-list">${susp.dup.slice(0,5).map(x=>row(x.transaction.description||'Movimentação semelhante',`${dateLabel(x.transaction.date)} · possível correspondência com ${dateLabel(x.original.date)}`,cash(x.transaction.amountCents),'amber')).join('')||'<div class="v14-empty">Nenhuma duplicação potencial foi sinalizada.</div>'}${susp.anomaly.slice(0,5).map(x=>row(x.name,`Categoria ${x.pct?.toFixed(1)||'—'}% acima da referência proporcional`,cash(x.current),'negative')).join('')}</div><small class="v14-muted">Similaridade é um indício, não prova de erro. Nenhum lançamento é removido automaticamente.</small>`)}
   ${panel('Dados que podem precisar de revisão','Sinais com data verificável, sem inferir obsolescência quando a data é desconhecida',`<div class="v14-list">${staleHtml}</div>`)}
  </div>`;
  renderInstallmentResult();
 }
 function renderIncome(){
  const host=ensureHost('pfxV14Income','view-income');if(!host)return;const dep=incomeDependency(),shock=incomeShock();
  const depHtml=dep.map(x=>row(x.name,`${cash(x.value)}/mês equivalente · ${x.dependence} concentração · ${x.basis} · confiança ${x.confidence==='moderate'?'moderada':x.confidence==='low'?'baixa':'baseada no cadastro'}`,(x.share*100).toFixed(1).replace('.',',')+'%',x.share>=.6?'negative':'' )).join('')||'<div class="v14-empty">Cadastre fontes de renda para calcular a concentração.</div>';
  host.innerHTML=`<div class="v14-section-head"><div><span>RESILIÊNCIA DE RENDA</span><h2>Diversificação e cenários de rendimento</h2><p>Usa as fontes e equivalências mensais já cadastradas; não substitui a confirmação dos recebimentos.</p></div></div><div class="v14-grid two">${panel('Dependência por fonte','Participação de cada fonte na renda mensal esperada',`<div class="v14-list">${depHtml}</div><div class="v14-note">Uma concentração elevada não significa necessariamente problema, mas mostra a exposição caso essa fonte seja interrompida.</div>`)}${panel('Simular alteração de rendimento','Teste uma redução temporária ou perda parcial de uma fonte',`<form id="v14ShockForm" class="v14-form"><label>Fonte afectada<select class="field" id="v14ShockSource"><option value="all">Todas as fontes</option>${(state.incomeSources||[]).filter(x=>x.status==='active').map(x=>`<option value="${txt(x.id)}">${txt(x.name)}</option>`).join('')}</select></label><label>Redução (%)<input class="field" id="v14ShockDrop" type="number" min="0" max="100" step="1" value="25"></label><label>Duração (meses)<input class="field" id="v14ShockDuration" type="number" min="1" max="24" value="3"></label><button type="submit" class="btn primary">Simular impacto</button></form><div id="v14ShockResult" class="v14-kpis"><div><small>Renda actual</small><b>${cash(shock.total)}</b></div><div><small>Renda após redução</small><b>${cash(shock.after)}</b></div><div><small>Défice mensal estimado</small><b>${cash(shock.gap)}</b></div><div><small>Défice no período</small><b>${cash(shock.totalGap)}</b></div></div><small class="v14-muted">Confiança da base: ${shock.confidence==='low'?'baixa':shock.confidence==='moderate'?'moderada':'baseada nos cadastros disponíveis'}. A simulação não altera o modo de renda reduzida nem qualquer fonte cadastrada. Rendimentos irregulares só entram quando há pelo menos dois meses confirmados.</small>`)}</div>`;
 }
 function renderVault(){
  const host=ensureHost('pfxV14Vault','view-vault');if(!host)return;const floor=reserveFloor(),liquid=baseLiquid(),free=availableCash(),ess=essentialMonthly(),months=ess&&ess>0?free/ess:null;
  const targetMonths=Math.max(1,Math.min(24,num(pfx().v12?.settings?.emergencyMonths)||3)),target=ess&&ess>0?ess*targetMonths:null,coverage=target&&ess>0?liquid/ess:null,gap=target===null?null:Math.max(0,target-liquid),progress=target?Math.min(100,liquid/target*100):0;
  const safety=panel('Reserva protegida e autonomia','Camada de segurança sobre o dinheiro já registado no Cofre',`<div class="v14-kpis"><div><small>Reserva protegida pela regra</small><b>${cash(floor)}</b></div><div><small>Liquidez após protecção</small><b>${cash(free)}</b></div><div><small>Liquidez não alocada</small><b>${cash(liquid)}</b></div><div><small>Cobertura após protecção</small><b>${months===null?'Sem base essencial':months.toFixed(1).replace('.',',')+' meses'}</b></div></div><div class="v14-note">A reserva protegida é uma regra de decisão. Não cria um cofrinho, não transfere dinheiro e não substitui as metas já existentes. O saldo bancário real permanece inalterado.</div><button class="btn small" data-v14-action="go-settings">Configurar protecção em Ajustes</button>`);
  const emergency=panel('Meta de reserva de emergência','Compara a liquidez ainda não destinada a outros cofrinhos com a referência de despesas essenciais configurada',target===null?'<div class="v14-empty">Não há histórico suficiente de categorias essenciais para estimar uma meta de emergência. Reveja as categorias essenciais em Ajustes.</div>':`<div class="v14-kpis"><div><small>Meta de referência</small><b>${cash(target)}</b></div><div><small>Liquidez livre considerada</small><b>${cash(liquid)}</b></div><div><small>Cobertura actual</small><b>${coverage.toFixed(1).replace('.',',')} meses</b></div><div><small>Distância até à meta</small><b>${cash(gap)}</b></div></div><small class="v14-muted">Referência: ${targetMonths} mês(es) de despesas essenciais, conforme a configuração existente. A liquidez considerada não inclui valores já alocados a outros cofrinhos e não significa que todo esse dinheiro esteja fisicamente separado.</small>`);
  host.innerHTML=`<div class="v14-grid two">${safety}${emergency}</div>`;
 }
 function renderSettings(){
  const host=ensureHost('pfxV14Settings','view-settings');if(!host)return;const d=safe(),stale=staleSignals(),prices=groupedPrices(),p=profile();const staleHtml=stale.map(x=>`<div class="v14-row"><div><strong>${txt(x.name)}</strong><small>${txt(x.type)} · ${txt(x.detail)}</small></div><button class="btn small" data-v14-action="review-signal" data-key="${txt(x.key)}" data-fingerprint="${txt(x.fingerprint)}">Marcar revisto</button></div>`).join('')||'<div class="v14-empty">Nenhum sinal pendente de revisão. Ausência de data não é tratada como prova de desactualização.</div>';
  host.innerHTML=`<div class="v14-section-head"><div><span>CONTROLO CENTRAL</span><h2>Disciplina financeira e qualidade dos dados</h2><p>Uma única configuração influencia os sinais, os limites recomendados e a margem usada nas análises dos módulos.</p></div></div><div class="v14-grid two">
   ${panel('Perfil global de rigor','Aplica o mesmo critério a Painel, Planejamento, Inteligência, Renda e Cofre',`<form id="v14SettingsForm" class="v14-form"><label class="v14-span">Perfil de disciplina<select class="field" id="v14GlobalRigor"><option value="flexible" ${d.settings.globalRigor==='flexible'?'selected':''}>Flexível · tolerância maior a variações e alertas menos frequentes</option><option value="balanced" ${d.settings.globalRigor==='balanced'?'selected':''}>Equilibrado · liberdade de consumo com prevenção de riscos</option><option value="strict" ${d.settings.globalRigor==='strict'?'selected':''}>Rigoroso · avisos antecipados, limites mais apertados e maior protecção</option><option value="austerity" ${d.settings.globalRigor==='austerity'?'selected':''}>Austeridade · prioriza essenciais, liquidez e redução de despesas adiáveis</option></select></label><label>Limite discricionário mensal opcional (R$)<input class="field" id="v14DiscretionaryCap" type="number" min="0" step="0.01" value="${(d.settings.monthlyDiscretionaryCapCents/100).toFixed(2)}"><small>Zero usa os limites ou a média de histórico que estiver disponível.</small></label><label>Reserva intocável adicional (R$)<input class="field" id="v14ProtectedReserve" type="number" min="0" step="0.01" value="${(d.settings.protectedReserveCents/100).toFixed(2)}"><small>Acrescentada à margem automática do perfil. Não movimenta dinheiro.</small></label><label>Redução simulada de gastos (%)<input class="field" id="v14SavingsCutSetting" type="number" min="0" max="80" step="1" value="${d.settings.savingsCutPercent}"></label><label>Retirada anual hipotética para simulador de independência (%)<input class="field" id="v14FiRateSetting" type="number" min="0.5" max="10" step="0.1" value="${d.settings.independenceWithdrawalRate}"></label><button class="btn primary v14-span" type="submit">Guardar perfil global e parâmetros</button></form><div class="v14-note">Flexível, Equilibrado, Rigoroso e Austeridade alteram as recomendações e margens de análise. Nenhum perfil apaga, bloqueia ou altera movimentações confirmadas.</div>`)}
   ${panel('Histórico de preços: manutenção selectiva','Limpe apenas as observações históricas de produtos, sem apagar metas, listas, compras ou movimentações',`<div class="v14-kpis"><div><small>Produtos acompanhados</small><b>${prices.length}</b></div><div><small>Observações guardadas</small><b>${d.priceHistory.length}</b></div><div><small>Correcções rastreadas</small><b>${d.priceCorrections.length}</b></div></div><button class="btn danger" data-v14-action="clear-price-history">Limpar histórico de preços dos produtos</button><div class="v14-note">A limpeza afecta somente a série de preços observados e o respectivo registo de correcções. Não remove a lista de aquisição, os produtos planeados, o stock nem dados financeiros.</div>`)}
   ${panel('Revisão de dados desactualizados','Sinais detectados com base em datas conhecidas',`<div class="v14-list">${staleHtml}</div><button class="btn small" data-v14-action="mark-data-review">Marcar todos os sinais actuais como revistos</button><small class="v14-muted">Última revisão geral: ${d.settings.lastDataReview?dateLabel(d.settings.lastDataReview):'ainda não registada'}.</small>`)}
  </div>`;
 }
 function renderMovements(){
  const host=ensureHost('pfxV14Movements','view-movements');if(!host)return;const susp=suspiciousPatterns(),small=susp.small.slice(0,6),monthTx=activeTx().filter(t=>monthOf(t.date)===monthNow()),income=monthTx.filter(t=>t.type==='income').reduce((n,t)=>n+cents(t.amountCents),0),expenses=monthTx.filter(t=>t.type==='expense').reduce((n,t)=>n+cents(t.amountCents),0),transfers=monthTx.filter(t=>t.type==='transfer').reduce((n,t)=>n+cents(t.amountCents),0),uncategorised=monthTx.filter(t=>t.type==='expense'&&(!t.categoryId||!(state.categories||[]).some(c=>c.id===t.categoryId))).length,missingDescription=monthTx.filter(t=>!String(t.description||'').trim()).length;
  host.innerHTML=`<div class="v14-grid two">${panel('Resumo do livro no mês','Valores derivados dos lançamentos reais; transferências permanecem separadas do resultado operacional',`<div class="v14-kpis"><div><small>Entradas confirmadas</small><b>${cash(income)}</b></div><div><small>Despesas lançadas</small><b>${cash(expenses)}</b></div><div><small>Transferências internas</small><b>${cash(transfers)}</b></div><div><small>Resultado operacional</small><b class="${income-expenses>=0?'positive':'negative'}">${cash(income-expenses)}</b></div></div><div class="v14-note">Período: ${monthLabel(monthNow())}. Transferências não são somadas às receitas nem às despesas.</div>`)}${panel('Qualidade e padrões do registo','Identifica lacunas e indícios para revisão sem modificar o livro',`<div class="v14-kpis"><div><small>Duplicações potenciais</small><b>${susp.dup.length}</b></div><div><small>Despesas sem categoria válida</small><b>${uncategorised}</b></div><div><small>Descrições em branco</small><b>${missingDescription}</b></div><div><small>Movimentações analisadas no mês</small><b>${monthTx.length}</b></div></div><div class="v14-list">${small.map(x=>row(x.name,`${x.count} registos · categoria ${x.categoryId?catName(x.categoryId):'não classificada'}`,cash(x.total))).join('')||'<div class="v14-empty">Ainda sem padrões de pequena despesa suficientes.</div>'}</div><div class="v14-note">Duplicação potencial é apenas um indício. As lacunas ajudam a melhorar classificações, não significam necessariamente que o registo esteja errado. Nenhum lançamento é eliminado automaticamente.</div>`)}</div>`;
 }
 function appendWishlistModeControl(){
  const form=$('pfxWishlistForm');if(!form||$('v14WishlistEditMode'))return;
  const live=$('pfxWishlistLive');const wrap=document.createElement('div');wrap.className='form-field full v14-wishlist-mode';wrap.innerHTML=`<label for="v14WishlistEditMode">Como tratar alterações de preço ao editar esta meta?</label><select class="field" id="v14WishlistEditMode"><option value="actual">Mudança real de preço · guardar novo ponto histórico</option><option value="correction">Correcção de erro de digitação · corrigir observação, sem simular queda</option></select><small class="subhint">A opção afecta apenas o histórico comparativo, não o valor da meta que será guardado.</small>`;
  if(live?.parentNode)live.parentNode.insertBefore(wrap,live);else form.appendChild(wrap);
 }
 const oldWishlistRender=window.pfxRenderWishlist;
 if(typeof oldWishlistRender==='function')window.pfxRenderWishlist=function(){oldWishlistRender.apply(this,arguments);appendWishlistModeControl();};
 function applyWishlistPriceHistory(oldPlan,newPlan,mode){
  const rows=safe().priceHistory;
  (newPlan.items||[]).forEach(item=>{
   const oldItem=(oldPlan?.items||[]).find(x=>norm(x.name)===norm(item.name));
   const key=priceKey(item.name,'un'),stableSource=`Meta de aquisição ${newPlan.id}`;
   if(!oldItem){addPrice({name:item.name,priceCents:item.unitPriceCents,unit:'un',date:now(),source:stableSource,origin:'wishlist-baseline'});return;}
   const sources=[`Meta: ${oldPlan?.title||''}`,`Meta: ${newPlan.title}`,stableSource].map(norm);
   rows.filter(x=>x.key===key&&sources.includes(norm(x.source))).forEach(x=>{x.source=stableSource;});
   const latest=rows.filter(x=>x.key===key&&norm(x.source)===norm(stableSource)).sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt||'').localeCompare(String(a.createdAt||'')))[0];
   if(cents(oldItem.unitPriceCents)===cents(item.unitPriceCents)){
    const month=monthOf(now()),alreadyObserved=rows.some(x=>x.key===key&&x.month===month&&norm(x.source)===norm(stableSource));
    if(!alreadyObserved)addPrice({name:item.name,priceCents:item.unitPriceCents,unit:'un',date:now(),source:stableSource,origin:'wishlist-monthly-observation',note:'Observação mensal registada a partir da meta de aquisição.'});
    return;
   }
   if(mode==='correction'){
    if(latest){safe().priceCorrections.unshift({id:uid(),priceId:latest.id,previousPriceCents:latest.priceCents,newPriceCents:cents(item.unitPriceCents),previousDate:latest.date,previousSource:latest.source||'',at:new Date().toISOString(),reason:'Correcção de erro de digitação durante a edição da meta'});latest.priceCents=cents(item.unitPriceCents);latest.note='Valor corrigido; excluída a interpretação como variação de mercado.';latest.correctedAt=new Date().toISOString();}
    else addPrice({name:item.name,priceCents:item.unitPriceCents,unit:'un',date:now(),source:stableSource,origin:'wishlist-baseline-corrected',note:'Preço de referência registado após correcção de erro; sem comparação com o valor anterior.'});
   }else{
    if(!latest){const baseDate=String(oldPlan?.createdAt||oldPlan?.updatedAt||now()).slice(0,10);addPrice({name:item.name,priceCents:oldItem.unitPriceCents,unit:'un',date:/^\d{4}-\d{2}-\d{2}$/.test(baseDate)?baseDate:now(),source:stableSource,origin:'wishlist-baseline-migrated'});}
    addPrice({name:item.name,priceCents:item.unitPriceCents,unit:'un',date:now(),source:stableSource,origin:'wishlist-price-change'});
   }
  });
 }

 const oldWishlistSetForm=window.pfxWishlistSetForm;if(typeof oldWishlistSetForm==='function')window.pfxWishlistSetForm=function(){const r=oldWishlistSetForm.apply(this,arguments);const mode=$('v14WishlistEditMode');if(mode)mode.value='actual';return r;};
 const oldWishlistSave=window.pfxSaveWishlistGoal;
 if(typeof oldWishlistSave==='function')window.pfxSaveWishlistGoal=function(e){
  const id=$('pfxWishlistId')?.value,old=id?(pfx().purchaseWishlist||[]).find(x=>x.id===id):null,oldCopy=old?JSON.parse(JSON.stringify(old)):null,mode=$('v14WishlistEditMode')?.value||'actual';
  const before=old?.updatedAt||null;oldWishlistSave.apply(this,arguments);
  const saved=id?(pfx().purchaseWishlist||[]).find(x=>x.id===id):(pfx().purchaseWishlist||[])[0];
  if(saved&&saved.updatedAt!==before){applyWishlistPriceHistory(oldCopy,saved,mode);saveState();refresh();}
 };
 function renderAll(){
  try{renderDashboard();renderPlanning();renderIntelligence();renderIncome();renderVault();renderSettings();renderMovements();appendWishlistModeControl();}
  catch(e){console.error('Porquinho V14 render:',e);}
 }
 function refresh(){if(typeof window.renderAll==='function')window.renderAll();else renderAll();}
 function submitPrice(e){e.preventDefault();const name=$('v14PriceName').value.trim(),price=centsFromInput($('v14PriceValue').value),unit=$('v14PriceUnit').value.trim()||'un',date=$('v14PriceDate').value,source=$('v14PriceSource').value.trim(),mode=$('v14PriceMode').value;
  if(!name||price<=0||!date||date>now()){toast('Informe produto, preço válido e uma data não futura.','error');return;}
  if(mode==='correct'){
   const id=$('v14PriceCorrection').value,record=safe().priceHistory.find(x=>x.id===id);if(!record){toast('Escolha a observação que pretende corrigir.','error');return;}
   safe().priceCorrections.unshift({id:uid(),priceId:id,previousPriceCents:record.priceCents,newPriceCents:price,previousDate:record.date,previousSource:record.source||'',at:new Date().toISOString(),reason:'Correcção manual de erro de registo'});record.priceCents=price;record.date=date;record.month=monthOf(date);record.source=source||record.source;record.correctedAt=new Date().toISOString();record.note='Observação corrigida; esta alteração não é interpretada como variação de preço.';
  }else if(!addPrice({name,priceCents:price,unit,date,source,origin:'manual'})){toast('Uma observação idêntica para este produto, mês e fornecedor já existe.','info');return;}
  saveState();refresh();toast(mode==='correct'?'Erro de registo corrigido; a série histórica foi preservada sem criar uma variação artificial.':'Preço observado e guardado no histórico.');
 }
 function renderCutResult(){const el=$('v14CutResult'),v=cutSimulation($('v14CutPercent')?.value);if(!el)return;el.innerHTML=v?`<div><small>Base variável média</small><b>${cash(v.average)}</b></div><div><small>Economia mensal</small><b>${cash(v.monthly)}</b></div><div><small>Economia anual teórica</small><b>${cash(v.annual)}</b></div>`:'<div class="v14-empty">Histórico insuficiente para estimar economia.</div>';}
 function renderShockResult(){const el=$('v14ShockResult');if(!el)return;const s=incomeShock();el.innerHTML=`<div><small>Renda actual</small><b>${cash(s.total)}</b></div><div><small>Renda após redução</small><b>${cash(s.after)}</b></div><div><small>Défice mensal estimado</small><b>${cash(s.gap)}</b></div><div><small>Défice no período</small><b>${cash(s.totalGap)}</b></div>`;}
 function renderIndependentResult(){const form=$('v14IndependenceForm');if(!form)return;const host=form.nextElementSibling,fi=independence();if(host)host.innerHTML=`<div><small>Despesa mensal de referência</small><b>${fi.monthly?cash(fi.monthly):'Sem histórico'}</b></div><div><small>Capital teórico pela taxa informada</small><b>${cash(fi.target)}</b></div><div><small>Diferença face à liquidez actual</small><b>${cash(fi.gap)}</b></div>`;}
 function onSubmit(e){const f=e.target;if(!f?.id)return;
  if(f.id==='v14SettingsForm'){e.preventDefault();const rig=$('v14GlobalRigor').value,cap=centsFromInput($('v14DiscretionaryCap').value),reserve=centsFromInput($('v14ProtectedReserve').value),cut=num($('v14SavingsCutSetting').value),rate=num($('v14FiRateSetting').value);if(!profileMap[rig]||cut<0||cut>80||rate<.5||rate>10){toast('Revise o perfil e os limites informados.','error');return;}Object.assign(safe().settings,{globalRigor:rig,monthlyDiscretionaryCapCents:cap,protectedReserveCents:reserve,savingsCutPercent:cut,independenceWithdrawalRate:rate});saveState();refresh();toast(`Perfil ${profileMap[rig].label} aplicado às análises do Porquinho.`);}
  if(f.id==='v14PriceForm')submitPrice(e);
  if(f.id==='v14StockForm'){e.preventDefault();const name=$('v14StockName').value.trim(),unit=$('v14StockUnit').value.trim()||'un',stock=num($('v14StockQty').value),use=num($('v14StockUse').value),price=centsFromInput($('v14StockPrice').value),safety=num($('v14StockSafety').value);if(!name||stock<0||use<=0||safety<0){toast('Informe produto, stock e consumo mensal válidos.','error');return;}const id=priceKey(name,unit),existing=safe().productStock.find(x=>x.key===id);const obj={id:existing?.id||uid(),key:id,name,unit,stock,monthlyUse:use,unitPriceCents:price,safetyStock:safety,updatedAt:new Date().toISOString()};if(existing)Object.assign(existing,obj);else safe().productStock.push(obj);if(price>0&&$('v14StockRecordPrice')?.checked)addPrice({name,unit,priceCents:price,date:now(),source:'Controlo de reposição',origin:'stock-update'});saveState();refresh();toast('Stock e consumo guardados; a data de reposição foi recalculada.');}
  if(f.id==='v14QueueForm'){e.preventDefault();const name=$('v14QueueName').value.trim(),quantity=Math.max(1,Math.floor(num($('v14QueueQty').value))),unit=$('v14QueueUnit')?.value.trim()||'un',price=centsFromInput($('v14QueuePrice').value),priority=$('v14QueuePriority').value;if(!name){toast('Informe o produto ou a necessidade.','error');return;}safe().shoppingQueue.unshift({id:uid(),name,quantity,unit,priceCents:price,priority,status:'open',createdAt:new Date().toISOString()});saveState();refresh();toast('Item adicionado à lista por prioridade.');}
  if(f.id==='v14ImpulseForm'){e.preventDefault();const name=$('v14ImpulseName').value.trim(),price=centsFromInput($('v14ImpulsePrice').value),days=Math.max(1,Math.min(30,num($('v14ImpulseDays').value)));if(!name||price<=0){toast('Informe o item e o preço estimado.','error');return;}safe().impulseQueue.unshift({id:uid(),name,priceCents:price,waitDays:days,createdAt:now(),reviewDate:addDays(now(),days),status:'waiting'});saveState();refresh();toast(`Período de reflexão iniciado por ${days} dia(s).`);}
  if(f.id==='v14CutForm'){e.preventDefault();const p=num($('v14CutPercent').value);if(p<0||p>80){toast('A redução deve estar entre 0% e 80%.','error');return;}safe().settings.savingsCutPercent=p;saveState();renderCutResult();toast('Simulação de redução recalculada.');}
  if(f.id==='v14ShockForm'){e.preventDefault();renderShockResult();}
  if(f.id==='v14IndependenceForm'){e.preventDefault();const rate=num($('v14WithdrawalRate').value);if(rate<.5||rate>10){toast('Informe uma taxa hipotética entre 0,5% e 10%.','error');return;}safe().settings.independenceWithdrawalRate=rate;saveState();renderIndependentResult();}
  if(f.id==='v14InstallmentForm'){e.preventDefault();const x=installmentCalculation();if(x.amount<=0||x.entry>x.amount||x.count<1||x.count>48){toast('Revise preço, entrada e número de parcelas.','error');return;}renderInstallmentResult();}
 }
 function onChange(e){if(e.target?.id==='v14PriceMode'){const w=$('v14PriceCorrectionWrap');if(w)w.hidden=e.target.value!=='correct';}if(e.target?.id==='v14PriceCorrection'){const row=safe().priceHistory.find(x=>x.id===e.target.value);if(row){$('v14PriceName').value=row.name;$('v14PriceValue').value=(row.priceCents/100).toFixed(2);$('v14PriceUnit').value=row.unit;$('v14PriceDate').value=row.date;$('v14PriceSource').value=row.source||'';}}if(['v14QueueUnit','v14StockUnit'].includes(e.target?.id)){const stock=e.target.id==='v14StockUnit',name=$(stock?'v14StockName':'v14QueueName')?.value||'',key=priceKey(name,e.target.value||'un'),g=groupedPrices().find(x=>x.key===key);if(g?.latest){const price=$(stock?'v14StockPrice':'v14QueuePrice');if(price&&!price.dataset.userEdited)price.value=(g.latest.priceCents/100).toFixed(2);}}}
 function onClick(e){const b=e.target.closest('[data-v14-action]');if(!b)return;const id=b.dataset.id,action=b.dataset.v14Action;
  if(action==='clear-price-history'){const n=safe().priceHistory.length;if(!n){toast('Não há histórico de preços para limpar.','info');return;}const run=()=>{safe().priceHistory=[];safe().priceCorrections=[];saveState();refresh();toast('Histórico de preços limpo. Metas, listas, compras, stock e movimentações foram preservados.');};if(typeof confirmDialog==='function')confirmDialog(`Limpar ${n} observações de preços e as respectivas correcções? Nenhum outro dado será apagado.`,run,'Limpar histórico de preços','Limpar histórico');else if(confirm('Limpar apenas o histórico de preços?'))run();}
  if(action==='mark-data-review'){const items=staleSignals();items.forEach(x=>safe().reviewFlags.push({key:x.key,fingerprint:x.fingerprint,reviewedAt:now()}));safe().reviewFlags=safe().reviewFlags.filter(f=>dayDiff(f.reviewedAt,now())<=30).slice(-500);safe().settings.lastDataReview=now();saveState();refresh();toast('Sinais actuais marcados como revistos por 30 dias. Se os dados mudarem, serão sinalizados novamente.');}
  if(action==='review-signal'){const key=b.dataset.key,fingerprint=b.dataset.fingerprint;if(key&&fingerprint){safe().reviewFlags=safe().reviewFlags.filter(x=>x.key!==key);safe().reviewFlags.push({key,fingerprint,reviewedAt:now()});safe().reviewFlags=safe().reviewFlags.slice(-500);safe().settings.lastDataReview=now();saveState();refresh();toast('Sinal marcado como revisto por 30 dias.');}}
  if(action==='queue-done'){const x=safe().shoppingQueue.find(x=>x.id===id);if(x){x.status='done';x.completedAt=now();saveState();refresh();}}
  if(action==='queue-delete'){safe().shoppingQueue=safe().shoppingQueue.filter(x=>x.id!==id);saveState();refresh();}
  if(action==='stock-remove'){safe().productStock=safe().productStock.filter(x=>x.id!==id);saveState();refresh();toast('Produto removido do controlo de reposição; histórico de preços preservado.');}
  if(action==='stock-edit'){const x=safe().productStock.find(x=>x.id===id);if(x){$('v14StockName').value=x.name;$('v14StockUnit').value=x.unit;$('v14StockQty').value=x.stock;$('v14StockUse').value=x.monthlyUse;$('v14StockPrice').value=(x.unitPriceCents/100).toFixed(2);$('v14StockSafety').value=x.safetyStock;if($('v14StockRecordPrice'))$('v14StockRecordPrice').checked=false;$('v14StockPrice').dataset.userEdited='1';$('v14StockForm').scrollIntoView({behavior:'smooth',block:'center'});}}
  if(action==='impulse-keep'||action==='impulse-drop'){const x=safe().impulseQueue.find(x=>x.id===id);if(x){x.status=action==='impulse-keep'?'reconsidered':'discarded';x.closedAt=now();if(action==='impulse-keep'&&!safe().shoppingQueue.some(q=>q.status==='open'&&norm(q.name)===norm(x.name))){safe().shoppingQueue.unshift({id:uid(),name:x.name,quantity:1,unit:'un',priceCents:x.priceCents,priority:'wish',status:'open',source:'impulse-review',sourceImpulseId:x.id,createdAt:new Date().toISOString()});}saveState();refresh();toast(action==='impulse-keep'?'Interesse mantido e enviado à lista de desejos, sem registar uma compra.':'Compra descartada da lista de impulsos.');}}
  if(action==='go-settings'){if(typeof switchView==='function')switchView('settings');}
 }
 document.addEventListener('submit',onSubmit);
 document.addEventListener('change',onChange);
 document.addEventListener('click',onClick);
 document.addEventListener('input',e=>{
  if(e.target?.id==='v14QueueName'){if($('v14QueuePrice'))$('v14QueuePrice').dataset.userEdited='';const g=groupedPrices().find(x=>x.key===priceKey(e.target.value,$('v14QueueUnit')?.value||'un'));if(g?.latest)$('v14QueuePrice').value=(g.latest.priceCents/100).toFixed(2);}
  if(e.target?.id==='v14StockName'){if($('v14StockPrice'))$('v14StockPrice').dataset.userEdited='';const g=groupedPrices().find(x=>x.key===priceKey(e.target.value,$('v14StockUnit')?.value||'un'));if(g?.latest)$('v14StockPrice').value=(g.latest.priceCents/100).toFixed(2);}
  if(e.target?.id==='v14QueuePrice'||e.target?.id==='v14StockPrice')e.target.dataset.userEdited='1';
  if(['v14CutPercent','v14ShockDrop','v14ShockDuration','v14ShockSource','v14WithdrawalRate','v14InstallmentAmount','v14InstallmentEntry','v14InstallmentCount','v14InstallmentRate','v14InstallmentFees','v14InstallmentCard'].includes(e.target?.id)){
   if(e.target.id.startsWith('v14Installment'))renderInstallmentResult();if(e.target.id==='v14CutPercent')renderCutResult();if(['v14ShockDrop','v14ShockDuration','v14ShockSource'].includes(e.target.id))renderShockResult();if(e.target.id==='v14WithdrawalRate')renderIndependentResult();
  }
 });
 // Integrate global discipline into the spendable-liquidity and installment-capacity services.
 if(typeof pfxLiquidCash==='function'&&!pfxLiquidCash.__v14Wrapped){const base=pfxLiquidCash;pfxLiquidCash=function(){return Math.max(0,num(base.apply(this,arguments))-reserveFloor());};pfxLiquidCash.__v14Wrapped=true;}
 if(typeof pfxSafeInstallmentCapacity==='function'&&!pfxSafeInstallmentCapacity.__v14Wrapped){const base=pfxSafeInstallmentCapacity;pfxSafeInstallmentCapacity=function(){const x=base.apply(this,arguments),factor=profile().installment/(num(x.normalRatio)||.4);return {...x,ratio:x.ratio*factor,monthly:Math.max(0,Math.round(x.monthly*factor)),globalRigor:profile().label};};pfxSafeInstallmentCapacity.__v14Wrapped=true;}
 const oldAll=window.renderAll;
 if(typeof oldAll==='function'&&!oldAll.__v14Wrapped){const wrapped=function(){const result=oldAll.apply(this,arguments);renderAll();return result;};wrapped.__v14Wrapped=true;window.renderAll=wrapped; }
 // Keep the global month selector before the relocated secondary navigation.
 function placeGlobalPeriod(){const main=document.querySelector('.main'),host=$('porqTopSectionNav');if(!main||!host)return;const period=main.querySelector('.topbar-right .period-control, .global-period-control');if(period&&period.parentNode!==main)main.insertBefore(period,host);else if(period&&period.nextElementSibling!==host)main.insertBefore(period,host);}
 placeGlobalPeriod();
 window.PORQUINHO_V14={installed:true,profile,availableCash,reserveFloor,dailyWeekly,categoryRiskRows,overrunForecast,groupedPrices,staleSignals,utilityConsumptionAnomalies,dangerousMonths,incomeDependency,incomeShock,cardUtilization,hiddenSpend,annualRows,installmentCalculation,independence,cutSimulation,suspiciousPatterns,addPrice,applyWishlistPriceHistory,renderAll};
 try{renderAll();}catch(e){console.error('Porquinho V14 initial render:',e);}
})();
