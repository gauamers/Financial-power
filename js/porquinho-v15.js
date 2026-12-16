/* =====================================================================
   PORQUINHO V15 · retenção histórica, automação por campo e entrada tátil
   Camada aditiva sobre V14. Não reescreve o livro financeiro.
   ===================================================================== */
(function installPorquinhoV15(){
 'use strict';
 if(window.PORQUINHO_V15?.installed)return;
 const $=id=>document.getElementById(id);
 const num=v=>Number.isFinite(Number(v))?Number(v):0;
 const cents=v=>Math.max(0,Math.round(num(v)));
 const dateISO=()=>typeof todayISO==='function'?todayISO():new Date().toISOString().slice(0,10);
 const monthNow=()=>typeof currentMonth==='function'?currentMonth():dateISO().slice(0,7);
 const moneyCents=v=>typeof money==='function'?money(cents(v)):`R$ ${(cents(v)/100).toFixed(2)}`;
 const shift=(m,n)=>typeof shiftMonth==='function'?shiftMonth(m,n):(()=>{const [y,mo]=m.split('-').map(Number),d=new Date(y,mo-1+n,1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;})();
 function data(){const root=typeof pfx==='function'?pfx():(state.advancedFinance||(state.advancedFinance={}));if(!root.v15||typeof root.v15!=='object')root.v15={};const d=root.v15;if(!d.settings||typeof d.settings!=='object')d.settings={};if(!d.budgetModes||typeof d.budgetModes!=='object')d.budgetModes={};if(!d.retentionArchive||typeof d.retentionArchive!=='object')d.retentionArchive={months:{},recordsRemoved:0,transactionsRemoved:0,priceObservationsRemoved:0};if(!d.retentionArchive.months||typeof d.retentionArchive.months!=='object')d.retentionArchive.months={};Object.assign(d.settings,{retentionEnabled:true,retentionMonths:36,lastRetentionRunMonth:'',discretionaryCapMode:'auto',manualDiscretionaryCapCents:0,automationEnabled:true},d.settings);return d;}
 const profileFactors={flexible:1.2,balanced:1.08,strict:.96,austerity:.82};
 function profileKey(){return window.PORQUINHO_V14?.profile?.().label==='Flexível'?'flexible':window.PORQUINHO_V14?.profile?.().label==='Rigoroso'?'strict':window.PORQUINHO_V14?.profile?.().label==='Austeridade'?'austerity':'balanced';}
 function monthExpenseTotal(month,categoryId){return (state.transactions||[]).filter(t=>t.type==='expense'&&String(t.date||'').slice(0,7)===month&&(!categoryId||t.categoryId===categoryId)).reduce((n,t)=>n+cents(t.amountCents),0);}
 function autoBudgetEstimate(categoryId,month=selectedMonth){
  const completed=[];
  for(let i=1;i<=6;i++){
   const m=shift(month,-i);if(m>=monthNow())continue;
   const rows=(state.transactions||[]).filter(t=>t.type==='expense'&&String(t.date||'').slice(0,7)===m);
   if(rows.length)completed.push({month:m,amount:monthExpenseTotal(m,categoryId)});
  }
  const v=data(),prefs=typeof pfx==='function'?pfx().preferences||{}:{},importance=num(prefs.categoryImportance?.[categoryId])||3,essential=(prefs.essentialCategoryIds||[]).includes(categoryId),factor=profileFactors[profileKey()]||1.08;
  let base=0,source='';
  if(completed.length){base=Math.round(completed.reduce((n,x)=>n+x.amount,0)/completed.length);source=`Média de ${completed.length} mês(es) com registos`;
   if(base===0){const fallback=incomeAllocation(categoryId,importance,essential);if(fallback>0){base=fallback;source='Distribuição estimada da renda; sem despesa histórica nesta categoria';}}
  }else{base=incomeAllocation(categoryId,importance,essential);source=base>0?'Distribuição estimada da renda; histórico ainda insuficiente':'';}
  if(!base)return {value:0,source:'Sem histórico ou renda suficiente para estimar',confidence:'low'};
  const weightedFactor=factor*(essential?1.06:1)*(1+(importance-3)*.025);
  return {value:Math.max(100,Math.round(base*weightedFactor)),source:`${source} · perfil ${profileKey()} · importância ${importance}/5`,confidence:completed.length>=4?'high':completed.length>=2?'moderate':'low'};
 }
 function incomeAllocation(categoryId,importance,essential){
  const cats=state.categories||[];if(!cats.length)return 0;
  const income=typeof pfxEffectiveMonthlyIncome==='function'?Math.max(0,num(pfxEffectiveMonthlyIncome())):typeof incomeTotalExpected==='function'?Math.max(0,num(incomeTotalExpected())):0;
  if(!income)return 0;
  const fixed=typeof porqFixedMonthlyEstimate==='function'?Math.max(0,num(porqFixedMonthlyEstimate())):0;
  const pool=Math.max(0,income-fixed-income*.08);if(!pool)return 0;
  const p=pfx().preferences||{},weights=cats.map(c=>{const imp=num(p.categoryImportance?.[c.id])||3,ess=(p.essentialCategoryIds||[]).includes(c.id);return {id:c.id,w:Math.max(.25,imp)*(ess?1.8:1)};}),total=weights.reduce((n,x)=>n+x.w,0),item=weights.find(x=>x.id===categoryId);
  return item&&total>0?Math.round(pool*item.w/total):0;
 }
 function budgetMode(month,categoryId){migrateBudgetModes();const modes=data().budgetModes[month]||(data().budgetModes[month]={});return modes[categoryId]||'auto';}
 function setBudgetMode(month,categoryId,mode){const d=data();if(!d.budgetModes[month])d.budgetModes[month]={};d.budgetModes[month][categoryId]=mode;}
 // Migrate actual limits from previous versions as manual so no existing user choice is overwritten.
 function migrateBudgetModes(){const d=data();if(d.settings.budgetModesMigrated)return;Object.entries(state.budgets||{}).forEach(([month,values])=>{if(!values||typeof values!=='object')return;if(!d.budgetModes[month])d.budgetModes[month]={};Object.entries(values).forEach(([id,value])=>{if(num(value)>0&&!d.budgetModes[month][id])d.budgetModes[month][id]='manual';});});d.settings.budgetModesMigrated=true;}
 migrateBudgetModes();
 const originalBudgetFor=window.budgetFor;
 if(typeof originalBudgetFor==='function'&&!originalBudgetFor.__v15Wrapped){window.budgetFor=function(categoryId){const month=selectedMonth||monthNow(),mode=budgetMode(month,categoryId);if(mode==='manual')return Math.max(0,num(state.budgets?.[month]?.[categoryId]));const estimate=autoBudgetEstimate(categoryId,month);if(!state.budgets[month])state.budgets[month]={};if(estimate.value>0)state.budgets[month][categoryId]=estimate.value;else delete state.budgets[month][categoryId];return estimate.value;};window.budgetFor.__v15Wrapped=true;}
 function primeAutoBudgets(){const month=selectedMonth||monthNow();if(!state.budgets[month])state.budgets[month]={};(state.categories||[]).forEach(c=>{if(budgetMode(month,c.id)==='auto'){const est=autoBudgetEstimate(c.id,month);if(est.value)state.budgets[month][c.id]=est.value;else delete state.budgets[month][c.id];}});}
 function renderBudgetControls(){
  const editor=$('budgetEditor'),list=$('budgetList');if(!editor||!list)return;
  const month=selectedMonth||monthNow(),rows=(state.categories||[]).map(c=>{const mode=budgetMode(month,c.id),estimate=autoBudgetEstimate(c.id,month),stored=cents(state.budgets?.[month]?.[c.id]),value=mode==='manual'?stored:estimate.value,spent=typeof monthlySpent==='function'?monthlySpent(c.id):monthExpenseTotal(month,c.id);return {c,mode,estimate,value,spent};});
  const active=rows.filter(x=>x.value>0).sort((a,b)=>(b.spent/Math.max(1,b.value))-(a.spent/Math.max(1,a.value)));
  list.innerHTML=active.length?active.map(x=>{const over=x.spent>x.value,p=x.value?Math.min(100,x.spent/x.value*100):0;return `<div class="budget-item"><div class="budget-top"><strong>${escapeHTML(x.c.icon)} ${escapeHTML(x.c.name)} <small style="color:var(--muted);font-weight:600">${x.mode==='auto'?'· automático':'· manual'}</small></strong><span class="${over?'negative':''}">${money(x.spent)} / ${money(x.value)}</span></div><div class="budget-meta"><span>${over?`Ultrapassou ${money(x.spent-x.value)}`:`Restam ${money(x.value-x.spent)}`}</span><span>${Math.round(p)}%</span></div></div>`;}).join(''):'<div class="empty"><strong>Sem estimativa numérica suficiente</strong>Os limites permanecem em automático. O Porquinho precisa de renda ou histórico de despesas para estimar um valor com fundamento.</div>';
  editor.innerHTML=`<form id="budgetForm"><div class="v15-budget-intro"><strong>Limites mensais inteligentes</strong><span>Todos os campos começam em automático. Troque uma categoria para Manual quando quiser definir o próprio tecto. Apagar o valor manual devolve essa categoria ao automático.</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Categoria</th><th>Gasto realizado</th><th>Modo</th><th>Limite mensal (R$)</th><th>Origem da estimativa</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${escapeHTML(x.c.icon)} ${escapeHTML(x.c.name)}</td><td>${money(x.spent)}</td><td><select class="field small-field v15-budget-mode" data-v15-budget-mode="${escapeHTML(x.c.id)}"><option value="auto" ${x.mode==='auto'?'selected':''}>Automático</option><option value="manual" ${x.mode==='manual'?'selected':''}>Manual</option></select></td><td><input class="field small-field budget-input v15-budget-value" data-budget-category="${escapeHTML(x.c.id)}" type="number" min="0" step="0.01" value="${x.value?(x.value/100).toFixed(2):''}" placeholder="${x.estimate.confidence==='low'?'Aguardando dados':'Auto'}" ${x.mode==='auto'?'readonly':''} aria-label="Limite mensal ${escapeHTML(x.c.name)}"></td><td><small>${escapeHTML(x.mode==='manual'?'Definido por si':x.estimate.source)}</small></td></tr>`).join('')}</tbody></table></div><div class="toolbar" style="justify-content:space-between;margin-top:12px;align-items:center"><small class="subtle">Perfil global actual: ${escapeHTML(profileKey())}. Os limites automáticos são recalculados à medida que o histórico muda.</small><button class="btn primary" type="submit">Guardar modos e limites</button></div></form>`;
 }
 const oldPlanning=window.renderPlanning;
 if(typeof oldPlanning==='function'&&!oldPlanning.__v15Wrapped){window.renderPlanning=function(){oldPlanning.apply(this,arguments);renderBudgetControls();};window.renderPlanning.__v15Wrapped=true;}
 document.addEventListener('change',e=>{
  const mode=e.target?.closest?.('[data-v15-budget-mode]');if(!mode)return;const id=mode.dataset.v15BudgetMode,month=selectedMonth||monthNow(),input=document.querySelector(`[data-budget-category="${CSS.escape(id)}"]`);if(!input)return;
  if(mode.value==='manual'){input.readOnly=false;if(!input.value){const est=autoBudgetEstimate(id,month);if(est.value)input.value=(est.value/100).toFixed(2);}}
  else{input.readOnly=true;const est=autoBudgetEstimate(id,month);input.value=est.value?(est.value/100).toFixed(2):'';}
 });
 document.addEventListener('submit',e=>{
  if(e.target?.id!=='budgetForm')return;e.preventDefault();e.stopImmediatePropagation();const month=selectedMonth||monthNow();if(!state.budgets[month])state.budgets[month]={};
  document.querySelectorAll('[data-v15-budget-mode]').forEach(sel=>{const id=sel.dataset.v15BudgetMode,input=document.querySelector(`[data-budget-category="${CSS.escape(id)}"]`),raw=String(input?.value??'').trim(),value=raw?centsFromInput(raw):0;if(sel.value==='auto'||!raw||value<=0){setBudgetMode(month,id,'auto');const est=autoBudgetEstimate(id,month);if(est.value)state.budgets[month][id]=est.value;else delete state.budgets[month][id];}else{setBudgetMode(month,id,'manual');state.budgets[month][id]=value;}});
  saveState();if(typeof renderAll==='function')renderAll();toast('Limites guardados. Campos vazios voltam automaticamente para o modo automático.');
 },true);

 function renderCapMode(){const input=$('v14DiscretionaryCap');if(!input)return;const label=input.closest('label');if(!label)return;let select=$('v15DiscretionaryCapMode');if(!select){select=document.createElement('select');select.id='v15DiscretionaryCapMode';select.className='field';select.style.margin='5px 0';select.innerHTML='<option value="auto">Automático · calcular pelo orçamento e histórico</option><option value="manual">Manual · utilizar o valor definido</option>';label.insertBefore(select,input);}const d=data().settings;let mode=d.discretionaryCapMode;if(!['auto','manual'].includes(mode)){mode=cents(d.monthlyDiscretionaryCapCents)>0?'manual':'auto';d.discretionaryCapMode=mode;}select.value=mode;input.readOnly=mode==='auto';if(mode==='auto')input.value='';else if(!input.value||num(input.value)===0)input.value=(cents(d.monthlyDiscretionaryCapCents)/100).toFixed(2);let preview=$('v15CapAutoPreview');if(!preview){preview=document.createElement('small');preview.id='v15CapAutoPreview';preview.className='subhint';label.appendChild(preview);}const estimate=window.PORQUINHO_V14?.dailyWeekly?.();preview.textContent=mode==='auto'?(estimate?.known?`Tecto automático estimado neste mês: ${moneyCents(estimate.cap)}. Baseado nos limites de categoria ou no histórico disponível.`:'Ainda sem dados suficientes para calcular um tecto automático.'):'O valor manual substitui a estimativa automática enquanto este modo estiver seleccionado.';}
 function renderRetentionPanel(){const host=$('pfxV14Settings');if(!host)return;let block=$('v15RetentionPanel');if(!block){block=document.createElement('section');block.id='v15RetentionPanel';block.className='v14-panel';block.style.marginTop='14px';host.appendChild(block);}const d=data(),r=d.retentionArchive,months=Object.keys(r.months||{}).length,cutoff=retentionCutoff(),enabled=d.settings.retentionEnabled!==false,archiveRows=Object.values(r.months||{}).sort((a,b)=>b.month.localeCompare(a.month)).slice(0,12);const archiveTable=archiveRows.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Mês arquivado</th><th>Entradas</th><th>Despesas</th><th>Transferências</th><th>Registos</th></tr></thead><tbody>${archiveRows.map(x=>`<tr><td>${escapeHTML(typeof porqMonthLabel==='function'?porqMonthLabel(x.month):x.month)}</td><td>${moneyCents(x.incomeCents)}</td><td>${moneyCents(x.expenseCents)}</td><td>${moneyCents(x.transferCents)}</td><td>${num(x.count)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="v14-empty">Ainda não há competências compactadas.</div>';block.innerHTML=`<header><h3>Retenção e arquivo histórico · 36 meses</h3><p>O detalhe financeiro antigo é compactado mensalmente. Saldos actuais são preservados por rebase do saldo de abertura; os totais mensais continuam consultáveis abaixo.</p></header><div class="v14-kpis"><div><small>Movimentações detalhadas compactadas</small><b>${num(r.transactionsRemoved)}</b></div><div><small>Meses no arquivo agregado</small><b>${months}</b></div><div><small>Observações de preços removidas</small><b>${num(r.priceObservationsRemoved)}</b></div><div><small>Início da janela de detalhe</small><b>${cutoff}</b></div></div><form id="v15RetentionForm" class="v14-form"><label class="v14-span"><span>Limpeza automática após 36 meses</span><select class="field" id="v15RetentionEnabled"><option value="yes" ${enabled?'selected':''}>Activada · compactar automaticamente</option><option value="no" ${!enabled?'selected':''}>Pausada · conservar detalhes antigos</option></select></label><button class="btn primary v14-span" type="submit">Guardar política de retenção</button></form><h4>Resumo mensal arquivado</h4>${archiveTable}<div class="v14-note">São removidos os detalhes de movimentações antigas já liquidadas, observações de preços e leituras históricas. Mantêm-se saldos actuais, totais mensais agregados, pagamentos de água/energia agregados por competência e compras de cartão ainda necessárias para calcular dívida em aberto. Compromissos activos, dívidas pendentes, metas e dados actuais nunca são apagados. O saldo de abertura passa a representar o saldo de transição para a janela de detalhe, não o saldo original do primeiro dia de utilização.</div>`;}
 function retentionCutoff(){const d=new Date(`${dateISO()}T12:00:00`);d.setMonth(d.getMonth()-36);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
 function txAccountDelta(t){const out={checking:0,savings:0},v=cents(t.amountCents);if(t.type==='income'&&['checking','savings'].includes(t.account))out[t.account]+=v;else if(t.type==='expense'&&['checking','savings'].includes(t.account))out[t.account]-=v;else if(t.type==='transfer'){if(['checking','savings'].includes(t.fromAccount))out[t.fromAccount]-=v;if(['checking','savings'].includes(t.toAccount))out[t.toAccount]+=v;}return out;}
 function utilityTxSettled(t){
  if(!t.utilityBillId)return true;
  const bill=(pfx().utilityBills||[]).find(b=>b.id===t.utilityBillId),api=window.PORQUINHO_V13;
  if(!bill||!api?.utilityAllocations||!api?.utilityCycles)return false;
  const allocations=api.utilityAllocations(t),cycles=api.utilityCycles(bill,monthNow());
  return allocations.length>0&&allocations.every(a=>{const cycle=cycles.find(c=>c.month===a.month);return !!cycle&&cycle.closed&&cycle.remainingCents===0;});
 }
 function cardTxSettled(t){
  if(!utilityTxSettled(t))return false;
  const root=pfx(),cards=root.creditCards||[],cutoffMonth=retentionCutoff().slice(0,7);
  if(t.cardId){const card=cards.find(c=>c.id===t.cardId);if(!card||typeof pfxV11DueMonthForPurchase!=='function'||typeof pfxV11Invoice!=='function')return false;const first=pfxV11DueMonthForPurchase(t.date,card.closingDay,card.dueDay),n=Math.max(1,Math.min(48,Number(t.installmentCount)||1));for(let i=0;i<n;i++){const m=shift(first,i);if(m>=cutoffMonth||m>monthNow())return false;const inv=pfxV11Invoice(card,m);if(inv.remaining>0)return false;}return true;}
  if(t.cardPaymentCardId){const card=cards.find(c=>c.id===t.cardPaymentCardId),m=t.cardPaymentMonth;if(!card||!m||m>=cutoffMonth||m>=monthNow()||typeof pfxV11Invoice!=='function')return false;return pfxV11Invoice(card,m).remaining===0;}
  return true;
 }
 function archiveOldUtilityTx(t){
  if(!t.utilityBillId)return;
  const bill=(pfx().utilityBills||[]).find(b=>b.id===t.utilityBillId),api=window.PORQUINHO_V13;if(!bill||!api?.utilityAllocations)return;
  bill.retainedUtilityPayments ||= {};
  const paymentMonth=String(t.date||'').slice(0,7),closed=(Array.isArray(t.utilityBillClosedMonths)?t.utilityBillClosedMonths:[]).map(String);
  if(t.utilityBillCycleClosed===true&&t.utilityBillMonth)closed.push(String(t.utilityBillMonth));
  api.utilityAllocations(t).forEach(a=>{const row=bill.retainedUtilityPayments[a.month]||(bill.retainedUtilityPayments[a.month]={paidByPaymentMonth:{},closedAtMonth:null});row.paidByPaymentMonth[paymentMonth]=(row.paidByPaymentMonth[paymentMonth]||0)+cents(a.amountCents);const legacyClosed=t.utilityBillCycleClosed===undefined&&!Array.isArray(t.utilityBillAllocations)&&a.month<monthNow();if((closed.includes(a.month)||legacyClosed)&&(!row.closedAtMonth||paymentMonth<row.closedAtMonth))row.closedAtMonth=paymentMonth;});
 }
 function aggregateOldTx(t){const a=data().retentionArchive,m=String(t.date||'').slice(0,7);if(!/^\d{4}-\d{2}$/.test(m))return;const row=a.months[m]||(a.months[m]={month:m,count:0,incomeCents:0,expenseCents:0,transferCents:0,checkingDeltaCents:0,savingsDeltaCents:0,byCategory:{},byType:{}});row.count++;const v=cents(t.amountCents);if(t.type==='income')row.incomeCents+=v;else if(t.type==='expense'){row.expenseCents+=v;const cat=t.categoryId||'uncategorised';row.byCategory[cat]=(row.byCategory[cat]||0)+v;}else if(t.type==='transfer')row.transferCents+=v;row.byType[t.type]=(row.byType[t.type]||0)+v;const delta=txAccountDelta(t);row.checkingDeltaCents+=delta.checking;row.savingsDeltaCents+=delta.savings;archiveOldUtilityTx(t);}
 function runRetention(force=false){
  const s=data().settings;if(s.retentionEnabled===false)return {removed:0,prices:0};const current=monthNow();if(!force&&s.lastRetentionRunMonth===current)return {removed:0,prices:0};const cutoff=retentionCutoff();let removed=0,prices=0,openingDelta={checking:0,savings:0};const kept=[];
  (state.transactions||[]).forEach(t=>{if(!t.date||t.date>=cutoff||!cardTxSettled(t)){kept.push(t);return;}aggregateOldTx(t);const delta=txAccountDelta(t);openingDelta.checking+=delta.checking;openingDelta.savings+=delta.savings;removed++;});
  if(removed){state.transactions=kept;state.settings.opening=state.settings.opening||{checking:0,savings:0};state.settings.opening.checking=num(state.settings.opening.checking)+openingDelta.checking;state.settings.opening.savings=num(state.settings.opening.savings)+openingDelta.savings;data().retentionArchive.transactionsRemoved+=removed;}
  const oldMonth=String(cutoff).slice(0,7);Object.keys(state.budgets||{}).forEach(m=>{if(m<oldMonth)delete state.budgets[m];});Object.keys(data().budgetModes||{}).forEach(m=>{if(m<oldMonth)delete data().budgetModes[m];});
  const v14=pfx().v14;if(v14?.priceHistory){const before=v14.priceHistory.length;v14.priceHistory=v14.priceHistory.filter(x=>!x.date||x.date>=cutoff);prices+=before-v14.priceHistory.length;v14.priceCorrections=(v14.priceCorrections||[]).filter(x=>String(x.at||'').slice(0,10)>=cutoff);}
  if(Array.isArray(state.marketHistory))state.marketHistory=state.marketHistory.filter(x=>!x.date||x.date>=cutoff);
  if(Array.isArray(pfx().v12?.meterReadings))pfx().v12.meterReadings=pfx().v12.meterReadings.filter(x=>!x.date||x.date>=cutoff);
  data().retentionArchive.priceObservationsRemoved+=prices;s.lastRetentionRunMonth=current;s.lastRetentionCutoff=cutoff;s.lastRetentionRemoved=removed;s.lastRetentionPriceObservations=prices;
  if(removed){const prior=window.__porquinhoRestoring;try{window.__porquinhoRestoring=true;saveState();}finally{window.__porquinhoRestoring=prior;}window.__porquinhoUndoStack=[];try{localStorage.removeItem(`${STORAGE_KEY}.history`);}catch(e){console.warn('Não foi possível limpar snapshots anteriores à compactação.',e);}}else saveState();try{const audit=(window.PORQUINHO_V10?.getAudit?.()||[]).filter(x=>String(x.at||'').slice(0,10)>=cutoff);window.PORQUINHO_V10?.restoreAudit?.(audit);}catch(e){console.warn('Não foi possível compactar a auditoria antiga.',e);}return {removed,prices,cutoff};
 }
 // Significant profile impact: use the stricter of the legacy instalment preference and global profile.
 if(typeof window.pfxSafeInstallmentCapacity==='function'&&!window.pfxSafeInstallmentCapacity.__v15Wrapped){const base=window.pfxSafeInstallmentCapacity;window.pfxSafeInstallmentCapacity=function(){const x=base.apply(this,arguments)||{},globalRatio=window.PORQUINHO_V14?.profile?.().installment??.4,legacy=({cautious:.25,balanced:.4,flexible:.55})[pfx().preferences?.riskTolerance]||.4,ratio=pfx().modes?.emergency?0:Math.min(globalRatio,legacy),surplus=num(x.surplus);return {...x,ratio,monthly:Math.max(0,Math.round(surplus*ratio)),globalRigor:window.PORQUINHO_V14?.profile?.().label||'Equilibrado'};};window.pfxSafeInstallmentCapacity.__v15Wrapped=true;}
 function attachSettings(){renderCapMode();renderRetentionPanel();}
 function maybeRunRetention(){const s=data().settings;if(s.retentionEnabled!==false&&s.lastRetentionRunMonth!==monthNow())runRetention(false);}
 const oldV14Render=window.PORQUINHO_V14?.renderAll;
 if(typeof oldV14Render==='function'&&!oldV14Render.__v15Wrapped){const wrapped=function(){maybeRunRetention();primeAutoBudgets();const r=oldV14Render.apply(this,arguments);attachSettings();renderBudgetControls();return r;};wrapped.__v15Wrapped=true;window.PORQUINHO_V14.renderAll=wrapped;}
 const oldRenderAll=window.renderAll;
 if(typeof oldRenderAll==='function'&&!oldRenderAll.__v15Wrapped){const wrapped=function(){maybeRunRetention();primeAutoBudgets();const r=oldRenderAll.apply(this,arguments);attachSettings();renderBudgetControls();return r;};wrapped.__v15Wrapped=true;window.renderAll=wrapped;}
 document.addEventListener('submit',e=>{if(e.target?.id==='v15RetentionForm'){e.preventDefault();data().settings.retentionEnabled=$('v15RetentionEnabled').value==='yes';saveState();if(data().settings.retentionEnabled){const result=runRetention(true);toast(`Política activada. ${result.removed} movimentações compactadas e ${result.prices} observações de preços removidas.`);}else toast('Retenção automática pausada. Os dados antigos serão conservados.');if(typeof renderAll==='function')renderAll();}},true);
 document.addEventListener('change',e=>{if(e.target?.id==='v15DiscretionaryCapMode'){const s=data().settings,input=$('v14DiscretionaryCap');if(!input)return;if(e.target.value==='auto'){const current=centsFromInput(input.value);if(current>0)s.manualDiscretionaryCapCents=current;input.value='';input.readOnly=true;s.discretionaryCapMode='auto';}else{s.discretionaryCapMode='manual';input.readOnly=false;const saved=cents(s.manualDiscretionaryCapCents||s.monthlyDiscretionaryCapCents);input.value=saved?(saved/100).toFixed(2):'';} }});
 document.addEventListener('submit',e=>{if(e.target?.id==='v14SettingsForm'){const select=$('v15DiscretionaryCapMode'),input=$('v14DiscretionaryCap');let mode=select?.value||'auto';if(mode==='manual'&&input&&centsFromInput(input.value)<=0){mode='auto';if(select)select.value='auto';}data().settings.discretionaryCapMode=mode;if(mode==='auto'&&input){const v=centsFromInput(input.value);if(v>0)data().settings.manualDiscretionaryCapCents=v;input.value='';}else if(input){data().settings.manualDiscretionaryCapCents=centsFromInput(input.value);}}},true);
 // V15.1: two-stage mobile editor. Inputs stay visually native but are read-only
 // until explicitly armed; the second touch activates the real control.
 const v15EditSelector='input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="file"]):not([type="hidden"]):not([type="range"]):not([type="color"]):not([type="month"]):not([type="date"]):not([type="time"]):not([type="week"]):not([type="datetime-local"]):not([disabled]),textarea:not([disabled])';
 let v15ArmedElement=null,v15ArmTimer=null,v15KeyboardWasOpen=false,v15LastViewportHeight=window.visualViewport?.height||window.innerHeight;
 const v15IsTouchDevice=()=>('ontouchstart' in window)||navigator.maxTouchPoints>0;
 function v15ResetArm(el){if(v15ArmTimer)clearTimeout(v15ArmTimer);v15ArmTimer=null;if(v15ArmedElement===el)v15ArmedElement=null;if(el?.dataset?.v15EditState==='armed'){el.dataset.v15EditState='idle';el.removeAttribute('data-v15-await-tap');}}
 function v15FinishEditing(el){if(!el||el.dataset?.v15EditManaged!=='1')return;if(document.activeElement===el)return;el.readOnly=true;el.dataset.v15EditState='idle';el.removeAttribute('data-v15-edit-active');el.removeAttribute('data-v15-await-tap');}
 function v15ManageField(el){if(!el||!el.matches?.(v15EditSelector)||el.dataset.v15EditManaged==='1'||el.readOnly)return;el.dataset.v15EditManaged='1';el.dataset.v15EditOriginalReadonly='false';el.readOnly=true;el.dataset.v15EditState='idle';}
 function v15ScanFields(root=document){if(!v15IsTouchDevice())return;if(root.matches?.(v15EditSelector))v15ManageField(root);root.querySelectorAll?.(v15EditSelector).forEach(v15ManageField);}
 v15ScanFields();
 const v15FieldObserver=new MutationObserver(records=>{for(const rec of records)for(const node of rec.addedNodes)if(node.nodeType===1)v15ScanFields(node);});
 v15FieldObserver.observe(document.documentElement,{childList:true,subtree:true});
 document.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||!v15IsTouchDevice())return;
  const el=e.target?.closest?.('[data-v15-edit-managed="1"]');
  if(!el){if(v15ArmedElement)v15ResetArm(v15ArmedElement);return;}
  if(el.dataset.v15EditState==='editing')return;
  e.preventDefault();e.stopPropagation();
  if(el.dataset.v15EditState==='armed'&&v15ArmedElement===el){
   if(v15ArmTimer)clearTimeout(v15ArmTimer);v15ArmTimer=null;v15ArmedElement=null;
   el.dataset.v15EditState='editing';el.readOnly=false;el.dataset.v15EditActive='1';
   try{el.focus({preventScroll:true});}catch(_){el.focus();}
   return;
  }
  if(v15ArmedElement&&v15ArmedElement!==el)v15ResetArm(v15ArmedElement);
  v15ArmedElement=el;el.dataset.v15EditState='armed';el.dataset.v15AwaitTap='1';
  if(v15ArmTimer)clearTimeout(v15ArmTimer);
  v15ArmTimer=setTimeout(()=>{if(v15ArmedElement===el)v15ResetArm(el);},6000);
 },{capture:true,passive:false});
 document.addEventListener('focusout',e=>{const el=e.target;if(el?.dataset?.v15EditManaged!=='1')return;setTimeout(()=>v15FinishEditing(el),0);},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const el=document.activeElement;if(el?.dataset?.v15EditManaged==='1')el.blur();}},true);
 if(window.visualViewport){window.visualViewport.addEventListener('resize',()=>{const h=window.visualViewport.height,active=document.activeElement;const keyboardOpen=(window.innerHeight-h)>120;if(keyboardOpen)v15KeyboardWasOpen=true;else if(v15KeyboardWasOpen){v15KeyboardWasOpen=false;if(active?.dataset?.v15EditManaged==='1')active.blur();}v15LastViewportHeight=h;});}
 // Run the 36-month rolling compaction once per calendar month, after the V14 services exist.
 let retentionResult={removed:0,prices:0};try{retentionResult=runRetention(false);}catch(err){console.error('Porquinho V15 retention:',err);}
 window.PORQUINHO_V15={installed:true,data,profileKey,autoBudgetEstimate,budgetMode,runRetention,retentionCutoff,retentionResult};
 try{primeAutoBudgets();attachSettings();renderBudgetControls();}catch(err){console.error('Porquinho V15 initial render:',err);}
})();
