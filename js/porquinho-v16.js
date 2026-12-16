(function installPorquinhoV16FIG(){
 'use strict';
 if(window.PORQUINHO_V16?.installed)return;
 const $=id=>document.getElementById(id);
 const ui={range:'12',view:'trajectory',focusMonth:null,expanded:false,sim:{price:'500',entry:'0',installments:'4',offset:'0',mode:'cash'},scenarios:{optimisticIncome:5,optimisticExpense:-5,conservativeIncome:-10,conservativeExpense:10}};
 const storageKey='porquinho.fig.presentation.v1';
 try{const saved=JSON.parse(localStorage.getItem(storageKey)||'null');if(saved&&typeof saved==='object'){if(['6','12','24','36','all'].includes(saved.range))ui.range=saved.range;if(['trajectory','flow','temporal','intelligence','simulation'].includes(saved.view))ui.view=saved.view;if(saved.scenarios&&typeof saved.scenarios==='object')Object.keys(ui.scenarios).forEach(k=>{const n=Number(saved.scenarios[k]);if(Number.isFinite(n))ui.scenarios[k]=Math.max(-80,Math.min(80,n));});}}catch(e){}
 let lastModel=null;
 const hostIds=['porqAnalysisDashboard','porqAnalysisMovements','porqAnalysisPlanning','porqAnalysisRecurring','porqAnalysisIncome','porqAnalysisVault'];
 const safeNum=v=>Number.isFinite(Number(v))?Number(v):0;
 const cents=v=>Math.max(0,Math.round(safeNum(v)));
 const today=()=>typeof todayISO==='function'?todayISO():new Date().toISOString().slice(0,10);
 const thisMonth=()=>typeof currentMonth==='function'?currentMonth():today().slice(0,7);
 const monthKey=d=>String(d||'').slice(0,7);
 const validMonth=m=>/^\d{4}-\d{2}$/.test(String(m||''));
 const shift=(m,n)=>{if(typeof shiftMonth==='function')return shiftMonth(m,n);const [y,mo]=m.split('-').map(Number),d=new Date(y,mo-1+n,1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;};
 const dateObj=d=>{const [y,m,day]=String(d||'').slice(0,10).split('-').map(Number);return y&&m&&day?new Date(y,m-1,day,12):null;};
 const dateDiff=(a,b)=>{const x=dateObj(a),y=dateObj(b);return x&&y?Math.round((y-x)/86400000):null;};
 const money=v=>{const n=safeNum(v)/100;try{return new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:2}).format(n);}catch(e){return `R$ ${n.toFixed(2).replace('.',',')}`;}};
 const shortMoney=v=>{const n=safeNum(v)/100,abs=Math.abs(n);if(abs>=1e6)return `R$ ${(n/1e6).toFixed(1).replace('.',',')} mi`;if(abs>=1e3)return `R$ ${(n/1e3).toFixed(1).replace('.',',')} mil`;return money(v);};
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmtMonth=m=>{const [y,mo]=m.split('-').map(Number);return new Intl.DateTimeFormat('pt-BR',{month:'short',year:'2-digit'}).format(new Date(y,mo-1,1,12)).replace('.','');};
 const fmtDate=d=>{const x=dateObj(d);return x?new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short'}).format(x):'Data não informada';};
 const rootData=()=>typeof state!=='undefined'?state:{};
 const advanced=()=>rootData().advancedFinance||{};
 const v14=()=>window.PORQUINHO_V14||{};
 const safeApi=fn=>{try{return typeof fn==='function'?fn():null;}catch(e){console.warn('FIG analytics:',e);return null;}};
 const activeTx=()=>Array.isArray(rootData().transactions)?rootData().transactions:[];
 const openingCash=()=>safeNum(rootData().settings?.opening?.checking)+safeNum(rootData().settings?.opening?.savings);
 function cashDelta(t){
  const v=cents(t.amountCents);let n=0;
  if(t.type==='income'&&['checking','savings'].includes(t.account))n+=v;
  else if(t.type==='expense'&&['checking','savings'].includes(t.account))n-=v;
  else if(t.type==='transfer'){if(['checking','savings'].includes(t.fromAccount))n-=v;if(['checking','savings'].includes(t.toAccount))n+=v;}
  return n;
 }
 function blankMonth(m){return {month:m,income:0,expense:0,transfer:0,cashDelta:0,cashIn:0,cashOut:0,cashOutReconstructed:false,cardConsumption:0,cardConsumptionUnknown:false,count:0,byCategory:{},records:[],archived:false};}

 function buildMonthlyLedger(){
  const map=new Map(),ensure=m=>{if(!validMonth(m))return null;if(!map.has(m))map.set(m,blankMonth(m));return map.get(m);};
  const archive=advanced().v15?.retentionArchive?.months||{};
  Object.entries(archive).forEach(([m,a])=>{
   const row=ensure(m);if(!row)return;
   row.archived=true;
   const archivedIncome=cents(a.incomeCents),archivedDelta=safeNum(a.checkingDeltaCents)+safeNum(a.savingsDeltaCents);
   row.income+=archivedIncome;row.cashIn+=archivedIncome;row.expense+=cents(a.expenseCents);row.transfer+=cents(a.transferCents);
   row.cashDelta+=archivedDelta;row.count+=safeNum(a.count);
   const reconstructedDisbursement=archivedIncome-archivedDelta;
   if(reconstructedDisbursement>=0&&row.cashOut!==null){row.cashOut+=reconstructedDisbursement;row.cashOutReconstructed=true;}else row.cashOut=null;
   row.cardConsumption=null;row.cardConsumptionUnknown=true;
   Object.entries(a.byCategory||{}).forEach(([id,val])=>row.byCategory[id]=(row.byCategory[id]||0)+cents(val));
  });
  activeTx().forEach(t=>{
   const row=ensure(monthKey(t.date));if(!row)return;row.count++;row.records.push(t);const v=cents(t.amountCents);
   if(t.type==='income'){row.income+=v;row.cashIn+=v;}
   else if(t.type==='expense'){
    row.expense+=v;const id=t.categoryId||'outros';row.byCategory[id]=(row.byCategory[id]||0)+v;
    if(['checking','savings'].includes(t.account)){if(row.cashOut!==null)row.cashOut+=v;}
    else if(String(t.account||'').startsWith('credit:')){if(row.cardConsumption!==null)row.cardConsumption+=v;}
   }else if(t.type==='transfer'){
    row.transfer+=v;
    if(t.source==='credit-card-payment'&&['checking','savings'].includes(t.fromAccount)){if(row.cashOut!==null)row.cashOut+=v;}
   }
   row.cashDelta+=cashDelta(t);
  });
  const cutoff=advanced().v15?.settings?.lastRetentionCutoff||advanced().v15?.retentionArchive?.lastRetentionCutoff||'';
  const hasArchive=Object.keys(archive).length>0;
  const baseMonth=validMonth(monthKey(cutoff))?monthKey(cutoff):(hasArchive?Object.keys(archive).sort().at(-1):'');
  const balances={};
  if(hasArchive){
   let backwards=openingCash();
   Object.keys(archive).filter(m=>!baseMonth||m<=baseMonth).sort().reverse().forEach(m=>{
    balances[m]=backwards;
    const a=archive[m]||{};backwards-=safeNum(a.checkingDeltaCents)+safeNum(a.savingsDeltaCents);
   });
   let running=openingCash();
   const liveMonths=[...map.keys()].filter(m=>!baseMonth||m>=baseMonth).sort();
   liveMonths.forEach(m=>{
    const row=map.get(m);let delta=row.cashDelta;
    const archivedDelta=archive[m]?safeNum(archive[m].checkingDeltaCents)+safeNum(archive[m].savingsDeltaCents):0;
    delta-=archivedDelta;
    if(validMonth(monthKey(cutoff))&&m===baseMonth){
      const cutoffDate=String(cutoff).slice(0,10);
      delta=activeTx().filter(t=>monthKey(t.date)===m&&(!cutoffDate||t.date>=cutoffDate)).reduce((n,t)=>n+cashDelta(t),0);
    }
    running+=delta;balances[m]=running;
   });
  }else{
   let running=openingCash();
   [...map.keys()].sort().forEach(m=>{running+=map.get(m).cashDelta;balances[m]=running;});
  }
  return {map,balances,archive,cutoff,baseMonth,hasArchive};
 }

 function chooseMonths(ledger){
  const existing=[...ledger.map.keys()].filter(validMonth).sort();
  const end=thisMonth();
  let count=ui.range==='all'?Math.min(120,Math.max(12,existing.length)):Number(ui.range)||12;
  if(ui.range==='all'&&existing.length) return existing.slice(-count);
  const start=shift(end,-count+1),out=[];
  for(let i=0;i<count;i++)out.push(shift(start,i));
  return out;
 }
 function monthlyData(ledger,months){
  return months.map(m=>{
   const row=ledger.map.get(m)||blankMonth(m);
   return {...row,balance:ledger.balances[m]??null,net:row.income-row.expense};
  });
 }
 function currentPeriod(){
  const m=validMonth(typeof selectedMonth!=='undefined'?selectedMonth:null)?selectedMonth:thisMonth();
  return m;
 }
 function getCommitments(month){
  if(month<thisMonth())return {total:0,items:[],known:false};
  let items=[];
  try{
   if(typeof porqProjectedOccurrences==='function'){
    items=porqProjectedOccurrences(month).filter(x=>!x.paid&&!x.skipped&&cents(x.amountCents)>0).map(x=>({date:x.date,title:x.title||'Compromisso previsto',amountCents:cents(x.amountCents),kind:'expense',source:x.kind||'planejamento',id:x.id||x.key}));
   }
  }catch(e){}
  const total=items.reduce((n,x)=>n+x.amountCents,0);
  return {total,items,known:typeof porqProjectedOccurrences==='function'};
 }
 function getForecast(){
  const rows=safeApi(v14().dangerousMonths);
  return Array.isArray(rows)?rows:[];
 }
 function getTemporalEvents(days=90){
  const first=today(),limit=new Date(`${first}T12:00:00`);limit.setDate(limit.getDate()+days);const last=`${limit.getFullYear()}-${String(limit.getMonth()+1).padStart(2,'0')}-${String(limit.getDate()).padStart(2,'0')}`;
  const events=[],seen=new Set();
  const add=(date,kind,amount,title,source,id,extra={})=>{
   if(!date||date>last||cents(amount)<=0)return;
   const originalDate=date,late=date<first;
   if(late)date=first;
   const key=[originalDate,kind,id||title,source].join('|');if(seen.has(key))return;seen.add(key);
   events.push({date,originalDate,kind,amountCents:cents(amount),title:String(title||'Evento financeiro'),source:String(source||''),id:id||'',late:late||!!extra.late,...extra});
  };
  for(let i=0;i<=Math.ceil(days/31);i++){
   const m=shift(thisMonth(),i);
   try{
    if(typeof incomeOccurrencesForMonth==='function'){
     incomeOccurrencesForMonth(m).filter(x=>!x.paid).forEach(x=>add(x.date,'income',x.amountCents,x.sourceName||'Recebimento previsto','renda',x.sourceId,{expected:true,late:x.date<first}));
    }
   }catch(e){}
   try{
    if(typeof porqProjectedOccurrences==='function'){
     porqProjectedOccurrences(m).filter(x=>!x.paid&&!x.skipped).forEach(x=>add(x.date,'expense',x.amountCents,x.title||'Compromisso','planejamento',x.id||x.key,{late:x.date<first,categoryId:x.categoryId}));
    }
   }catch(e){}
   try{
    const utility=window.PORQUINHO_V13?.utilityRows?.(m)||[];
    utility.forEach(x=>{
     const billName=x.bill?.name||'Conta doméstica';
     if(cents(x.currentRemainingCents)>0)add(x.currentDueDate||x.date,'expense',x.currentRemainingCents,billName,'conta doméstica',x.bill?.id,{late:(x.currentDueDate||x.date)<first,utility:true});
     const settle=String(x.bill?.arrearsExpectedMonth||'');
     if(cents(x.arrearsCents)>0&&settle===m)add(`${m}-15`,'expense',x.arrearsCents,`Atrasados · ${billName}`,'atrasados',`${x.bill?.id||billName}:${m}`,{arrears:true});
    });
   }catch(e){}
   try{
    const cards=advanced().creditCards||[];
    cards.filter(c=>c.active!==false).forEach(c=>{
     if(typeof pfxV11Invoice!=='function')return;
     const inv=pfxV11Invoice(c,m);
     if(inv?.remaining>0)add(inv.dueDate,'expense',inv.remaining,`Fatura · ${c.name}`,'cartão de crédito',`${c.id}:${m}`,{card:true});
    });
   }catch(e){}
   try{
    const annual=v14().annualRows?.()||[];
    annual.filter(x=>monthKey(x.dueDate)===m).forEach(x=>add(x.dueDate,'expense',x.amountCents,x.title||x.name||'Obrigação anual','obrigação anual',x.id||x.title));
   }catch(e){}
  }
  return events.sort((a,b)=>a.date.localeCompare(b.date)||(a.kind==='expense'?-1:1));
 }
 function incomePatterns(){
  const sources=rootData().incomeSources||[];
  return sources.map(src=>{
   const records=activeTx().filter(t=>t.type==='income'&&t.incomeSourceId===src.id&&t.date<=today()).sort((a,b)=>a.date.localeCompare(b.date));
   const intervals=records.slice(1).map((t,i)=>dateDiff(records[i].date,t.date)).filter(x=>x!==null&&x>0);
   const delays=[];
   try{
    if(typeof incomeScheduleOccurrences==='function'&&typeof incomeMatchedTransaction==='function'){
     const months=Array.from({length:12},(_,i)=>shift(thisMonth(),i-11));
     months.forEach(m=>incomeScheduleOccurrences(src,m).forEach(o=>{
      const t=incomeMatchedTransaction(src,o);if(t){const d=dateDiff(o.date,t.date);if(d!==null)delays.push(d);}
     }));
    }
   }catch(e){}
   const avg=arr=>arr.length?arr.reduce((a,b)=>a+b,0)/arr.length:null;
   const expectedDays=src.frequency==='monthly'?[safeNum(src.payDay)]:src.frequency==='twiceMonthly'?[safeNum(src.payDay),safeNum(src.secondPayDay||20)]:[];
   return {id:src.id,name:src.name,frequency:src.frequency,records:records.length,averageInterval:avg(intervals),minInterval:intervals.length?Math.min(...intervals):null,maxInterval:intervals.length?Math.max(...intervals):null,averageDelay:avg(delays),lateCount:delays.filter(x=>x>0).length,delaySamples:delays.length,expectedDays};
  }).filter(x=>x.records||x.frequency!=='irregular');
 }
 function categoryOverruns(ledgerInput){
  const st=rootData(),ids=st.categories||[],out=[];
  const months=Array.from({length:6},(_,i)=>shift(thisMonth(),i-5));
  ids.forEach(cat=>{
   let streak=0,detail=[];
   for(let i=months.length-1;i>=0;i--){
    const m=months[i],limit=cents(st.budgets?.[m]?.[cat.id]),ledger=ledgerInput?.map?.get(m),spent=ledger?.byCategory?.[cat.id]||0;
    if(limit>0&&spent>limit){streak++;detail.push({month:m,spent,limit});}
    else if(detail.length)break;
   }
   if(streak>=2)out.push({name:cat.name,streak,detail});
  });
  return out.sort((a,b)=>b.streak-a.streak);
 }
 function buildInsights(ledger,forecast,events){
  const api=v14(),out=[];
  const add=(level,title,detail,value=null,source='cálculo FIG')=>out.push({level,title,detail,value,source});
  const risks=safeApi(api.categoryRiskRows)||[];
  const overruns=safeApi(api.overrunForecast)||[];
  risks.filter(x=>x.status&&x.status!=='safe').slice(0,5).forEach(x=>add(x.status==='critical'?'bad':'warn',`Pressão em ${x.name}`,`Realizado ${money(x.spent)} de ${money(x.limit)} · ritmo estimado ${money(x.pace)}.`,x.pace,'Limites por categoria e despesas do livro'));
  overruns.slice(0,5).forEach(x=>add('warn',`Risco de ultrapassar ${x.name}`,`Excesso projetado de ${money(x.overrunCents)} ao ritmo atual.`,x.overrunCents,'Projeção do orçamento'));
  const danger=forecast.find(x=>x.risk!=='safe');
  if(danger)add(danger.risk==='critical'?'bad':'warn',`Pressão de liquidez em ${fmtMonth(danger.month)}`,`Saldo livre projetado de ${money(danger.balance)} após renda calendarizada, obrigações e variável histórica.`,danger.balance,'Projeção de 12 meses');
  const arrears=safeApi(api.utilityConsumptionAnomalies)||[];
  arrears.slice(0,3).forEach(x=>add('warn',`Consumo doméstico acima do histórico: ${x.bill?.name||'conta'}`,`Leitura mais recente ${safeNum(x.latest?.consumption).toLocaleString('pt-BR')} ${x.latest?.unit||''}; média anterior ${safeNum(x.avg).toFixed(2).replace('.',',')} · variação ${x.pct.toFixed(1).replace('.',',')}%.`,null,'Leituras domésticas registradas'));
  const due=safeApi(api.cardUtilization)||[];
  due.filter(x=>x.ratio>=.7).slice(0,4).forEach(x=>add(x.ratio>=.9?'bad':'warn',`Utilização elevada: ${x.name}`,`${money(x.used)} utilizados de ${money(x.limit)} · ${money(x.available)} de limite estimado disponível.`,x.used,'Compras e pagamentos de cartão'));
  const prices=safeApi(api.groupedPrices)||[];
  prices.filter(x=>x.change!==null&&Math.abs(x.change)>=10).slice(0,4).forEach(x=>add(x.change>0?'warn':'good',`Variação de preço: ${x.latest.name}`,`${money(x.prev?.priceCents||0)} → ${money(x.latest.priceCents)} · ${x.change>0?'+':''}${x.change.toFixed(1).replace('.',',')}% entre observações.`,x.latest.priceCents,'Histórico de preços; correcções excluídas quando marcadas'));
  const susp=safeApi(api.suspiciousPatterns)||{};
  (susp.dup||[]).slice(0,3).forEach(x=>add('warn','Possível movimentação duplicada',`${x.transaction?.description||'Movimentação'} · ${fmtDate(x.transaction?.date)} · semelhante a ${fmtDate(x.original?.date)}. Requer conferência humana.`,x.transaction?.amountCents,'Comparação de registros; não é prova de duplicação'));
  (susp.anomaly||[]).slice(0,3).forEach(x=>add('warn',`Variação fora do padrão: ${x.name}`,`Valor recente ${money(x.current)} · diferença de ${safeNum(x.pct).toFixed(1).replace('.',',')}% face à referência proporcional.`,x.current,'Histórico de categorias'));
  (susp.small||[]).slice(0,3).forEach(x=>add('neutral',`Pequenas despesas acumuladas: ${x.name}`,`${x.count} registros · total ${money(x.total)} · média ${money(x.average)} por compra.`,x.total,'Movimentações dos últimos 90 dias'));
  const hidden=safeApi(api.hiddenSpend);
  if(hidden&&hidden.repeated?.length)hidden.repeated.slice(0,3).forEach(x=>add('neutral',`Repetição identificada: ${x.name}`,`${x.months} meses com ocorrência · total observado ${money(x.total)}.`,x.total,'Movimentações recorrentes'));
  const stale=safeApi(api.staleSignals)||[];
  stale.slice(0,3).forEach(x=>add('warn',`Dado por rever: ${x.name}`,`${x.type} · ${x.detail}`,null,'Datas de revisão registradas'));
  const dependence=safeApi(api.incomeDependency)||[];
  dependence.filter(x=>x.share>=.6).forEach(x=>add('warn',`Concentração de renda: ${x.name}`,`${(x.share*100).toFixed(1).replace('.',',')}% da renda mensal esperada depende desta fonte.`,x.value,'Fontes de renda ativas e equivalência mensal'));
  const delays=incomePatterns().filter(x=>x.delaySamples>=2&&x.lateCount>0);
  delays.forEach(x=>add(x.averageDelay>=5?'warn':'neutral',`Atrasos de recebimento: ${x.name}`,`${x.lateCount} de ${x.delaySamples} recebimentos ocorreram depois da data prevista · atraso médio ${x.averageDelay.toFixed(1).replace('.',',')} dia(s).`,null,'Calendário de renda comparado com entradas confirmadas'));
  const over=categoryOverruns(ledger);
  over.forEach(x=>add('warn',`Limite excedido por ${x.streak} meses: ${x.name}`,x.detail.map(d=>`${fmtMonth(d.month)} ${money(d.spent)} / ${money(d.limit)}`).join(' · '),null,'Orçamento mensal e livro'));
  const largeMonths=[];
  const rows=[...ledger.map.values()].sort((a,b)=>a.month.localeCompare(b.month));
  rows.forEach((r,i)=>{
   if(i<3||!r.expense)return;
   const prev=rows.slice(Math.max(0,i-3),i).map(x=>x.expense).filter(x=>x>0);
   if(prev.length>=2){const avg=prev.reduce((a,b)=>a+b,0)/prev.length;if(r.expense>avg*1.5)largeMonths.push({month:r.month,expense:r.expense,avg});}
  });
  largeMonths.slice(-4).reverse().forEach(x=>add(x.expense>x.avg*2?'warn':'neutral',`Mês com consumo acima da própria média: ${fmtMonth(x.month)}`,`Despesas de ${money(x.expense)} contra média recente de ${money(Math.round(x.avg))}. Investigue os lançamentos de maior impacto.`,x.expense,'Comparação mensal histórica; sinal indicativo'));
  const reserveTransfers=activeTx().filter(t=>t.type==='transfer'&&t.fromAccount==='savings'&&t.toAccount==='checking'&&t.date>=shift(`${thisMonth()}-01`,-12)).sort((a,b)=>b.date.localeCompare(a.date));
  if(reserveTransfers.length)add('neutral','Resgates da reserva para a conta principal',`${reserveTransfers.length} transferência(s) identificadas · total ${money(reserveTransfers.reduce((n,t)=>n+cents(t.amountCents),0))}. O registo não identifica por si só se foi uma emergência.`,null,'Transferências internas entre contas');
  if(!out.length)add('good','Nenhum alerta analítico relevante encontrado','Os indicadores disponíveis não sinalizam anomalias prioritárias. Isso não equivale a uma auditoria bancária.',null,'Dados atualmente registrados');
  return out;
 }
 function buildEnhancedForecast(rawForecast){
  const raw=Array.isArray(rawForecast)?rawForecast:[];
  if(!raw.length)return [];
  const current=thisMonth();
  const lookback=24;
  const historicalMonths=Array.from({length:lookback},(_,i)=>shift(current,-lookback+i));
  const excludedSources=new Set(['recurring','planned','annual','utility-bill','utility-bill-credit-card','credit-card-payment','utility-arrears','credit-card-invoice']);
  const txs=activeTx();
  const samples=historicalMonths.map(month=>{
   const all=txs.filter(t=>monthKey(t.date)===month);
   const variable=all.filter(t=>t.type==='expense'&&!t.utilityBillId&&!t.annualObligationId&&!excludedSources.has(String(t.source||'')));
   return {month,value:variable.reduce((n,t)=>n+cents(t.amountCents),0),records:all.filter(t=>t.type==='expense').length,expenses:variable.length};
  }).filter(x=>x.records>0);
  const values=samples.map(x=>x.value);
  const median=a=>{if(!a.length)return 0;const z=[...a].sort((x,y)=>x-y),m=Math.floor(z.length/2);return z.length%2?z[m]:(z[m-1]+z[m])/2;};
  const med=median(values),mad=median(values.map(x=>Math.abs(x-med)));
  const robust=samples.map(x=>{
   if(mad<=0)return x;
   const limit=2.8*1.4826*mad;
   return {...x,value:Math.max(med-limit,Math.min(med+limit,x.value))};
  });
  const weights=robust.map(x=>Math.pow(.84,Math.max(0,(Number(current.slice(0,4))*12+Number(current.slice(5,7)))-(Number(x.month.slice(0,4))*12+Number(x.month.slice(5,7))))));
  const weightTotal=weights.reduce((a,b)=>a+b,0);
  const weightedBase=weightTotal?Math.round(robust.reduce((n,x,i)=>n+x.value*weights[i],0)/weightTotal):0;
  const fallback=raw.length?Math.max(0,cents(raw[0].variable)):0;
  const base=robust.length?weightedBase:fallback;
  const recent=robust.slice(-6);
  let trend=0;
  if(recent.length>=4&&base>0){
   const xs=recent.map((_,i)=>i),meanX=xs.reduce((a,b)=>a+b,0)/xs.length,meanY=recent.reduce((a,b)=>a+b.value,0)/recent.length;
   const denom=xs.reduce((n,x)=>n+(x-meanX)**2,0);
   const slope=denom?xs.reduce((n,x,i)=>n+(x-meanX)*(recent[i].value-meanY),0)/denom:0;
   trend=Math.max(-.025,Math.min(.025,slope/Math.max(1,base)));
  }
  const cv=robust.length>=3&&base>0?Math.sqrt(robust.reduce((n,x)=>n+(x.value-base)**2,0)/robust.length)/base:0;
  const dispersion=Math.max(robust.length<3?.32:robust.length<6?.26:.12,Math.min(.45,cv*.65));
  const evidence=robust.length;
  const confidence=evidence>=18?'Alta':evidence>=12?'Moderada':evidence>=6?'Limitada':'Baixa';
  const source=evidence?'despesas variáveis em meses com registos activos':'estimativa de contingência já disponível';
  const seasonalFactor=month=>{
   const mm=month.slice(5,7),same=robust.filter(x=>x.month.slice(5,7)===mm);
   if(same.length<2||base<=0)return 1;
   const avg=same.reduce((n,x)=>n+x.value,0)/same.length;
   return Math.max(.80,Math.min(1.25,1+(avg/base-1)*.35));
  };
  const first=raw[0];
  const opening=Math.round(safeNum(first.balance)-safeNum(first.income)+safeNum(first.obligations)+safeNum(first.variable));
  let central=opening,lower=opening,upper=opening;
  return raw.map((r,i)=>{
   const month=r.month||shift(current,i),parts=month.split('-').map(Number),days=new Date(parts[0],parts[1],0).getDate();
   const remaining=i===0?Math.max(0,days-Number(today().slice(-2))+1):days;
   const fraction=Math.max(0,Math.min(1,remaining/Math.max(1,days)));
   const trendFactor=1+trend*Math.min(i,8)*.65;
   const seasonal=seasonalFactor(month);
   const expected=Math.max(0,Math.round(base*trendFactor*seasonal*fraction));
   const spread=Math.max(.08,Math.min(.50,dispersion+(i*.003)));
   const lowSpend=Math.max(0,Math.round(expected*(1-spread)));
   const highSpend=Math.max(0,Math.round(expected*(1+spread)));
   const income=cents(r.income),obligations=cents(r.obligations);
   const net=income-obligations-expected;
   central+=net;
   lower+=income-obligations-highSpend;
   upper+=income-obligations-lowSpend;
   const risk=lower<0?'critical':lower<Math.max(1,expected*.25)?'warning':'safe';
   return {...r,month,income,obligations,variable:expected,net,balance:central,lowerBalance:lower,upperBalance:upper,variableLow:lowSpend,variableHigh:highSpend,trendPercent:trend*100,seasonalFactor:seasonal,dispersionPercent:spread*100,historyMonths:evidence,confidence,source,risk};
  });
 }
 function forecastMethodMarkup(model){
  const rows=model.forecast||[];if(!rows.length)return '<section class="fig-panel"><div class="fig-panel-head"><div><h3>Previsão indisponível</h3><p>O sistema ainda não conseguiu montar uma trajetória com a base actual.</p></div></div><div class="fig-empty">Revise as fontes de renda, os compromissos e os saldos de abertura.</div></section>';
  const end=rows.at(-1),worst=rows.reduce((a,b)=>(b.lowerBalance??b.balance)<(a.lowerBalance??a.balance)?b:a,rows[0]);
  const confidence=end.confidence||'Baixa',history=end.historyMonths||0;
  return `<section class="fig-panel fig-forecast-method"><div class="fig-panel-head"><div><h3>Motor de previsão e margem de incerteza</h3><p>Projecção central acompanhada por uma faixa de sensibilidade baseada na dispersão do histórico.</p></div><span class="fig-pill ${history>=12?'good':history>=6?'warm':'warn'}">Base ${confidence.toLowerCase()}</span></div><div class="fig-sim-results"><div class="fig-sim-result"><small>Saldo central · 12 meses</small><strong class="${end.balance>=0?'positive':'negative'}">${money(end.balance)}</strong><em>Trajectória calculada com a estimativa central de despesas.</em></div><div class="fig-sim-result"><small>Faixa de maior pressão</small><strong class="${worst.lowerBalance<0?'negative':'amber'}">${money(worst.lowerBalance)}</strong><em>Mínimo da trajectória conservadora · ${esc(fmtMonth(worst.month))}.</em></div><div class="fig-sim-result"><small>Faixa favorável</small><strong class="positive">${money(end.upperBalance)}</strong><em>Saldo final com despesas variáveis abaixo da referência central.</em></div></div><div class="fig-forecast-meta"><span><strong>${history}</strong> mês(es) com registos na amostra de 24 meses</span><span><strong>${Math.abs(end.trendPercent||0).toFixed(1).replace('.',',')}%</strong> tendência mensal estimada</span><span><strong>${(end.dispersionPercent||0).toFixed(1).replace('.',',')}%</strong> dispersão histórica aplicada</span></div><div class="fig-note">Método: média ponderada pela recência, limitação de valores extremos pelo desvio absoluto mediano, tendência linear recente limitada e sazonalidade suavizada quando há pelo menos duas observações do mesmo mês do ano. A faixa é uma análise de sensibilidade, não um intervalo estatístico garantido. Receitas futuras só entram quando estão calendarizadas; compromissos conhecidos são mantidos separadamente; despesas já realizadas estão reflectidas no saldo actual.</div>${history<6?'<div class="fig-note">Amostra curta: a confiança é baixa e a faixa é deliberadamente mais larga. Registos ausentes não são interpretados como prova de despesa zero.</div>':''}</section>`;
 }
 function buildModel(){
  const ledger=buildMonthlyLedger(),months=chooseMonths(ledger),data=monthlyData(ledger,months),selected=currentPeriod();
  const selectedRow=ledger.map.get(selected)||blankMonth(selected);
  const eventsAll=getTemporalEvents(400),patterns=incomePatterns();
  const events=eventsAll.filter(e=>{const d=dateDiff(today(),e.date);return d!==null&&d>=0&&d<=90;});
  const commitmentItems=selected>=thisMonth()?eventsAll.filter(e=>e.kind==='expense'&&monthKey(e.date)===selected):[];
  const commitments={total:commitmentItems.reduce((n,x)=>n+x.amountCents,0),items:commitmentItems,known:eventsAll.length>0||typeof porqProjectedOccurrences==='function'};
  const commitmentsByMonth={};eventsAll.filter(e=>e.kind==='expense').forEach(e=>{const m=monthKey(e.date);commitmentsByMonth[m]=(commitmentsByMonth[m]||0)+e.amountCents;});
  data.forEach(row=>{row.commitmentCents=commitmentsByMonth[row.month]||0;});
  const v=v14(),reserveValue=safeApi(v.reserveFloor),reserve=reserveValue===null?0:cents(reserveValue);
  const sharedEngine=window.PORQUINHO_FINANCIAL_ENGINE;
  const shared=sharedEngine?.getSnapshot?.()||null;
  const goals=(rootData().goals||[]).filter(g=>g.active!==false);
  const protectedGoals=goals.reduce((n,g)=>n+cents(g.savedCents),0);
  let checking=null,savings=null;
  try{if(typeof calculateAccountBalance==='function'){checking=calculateAccountBalance('checking');savings=calculateAccountBalance('savings');}}catch(e){}
  const backedGoals=savings===null?protectedGoals:Math.min(protectedGoals,Math.max(0,safeNum(savings)));
  const unbackedGoals=Math.max(0,protectedGoals-backedGoals);
  const reserved=backedGoals+reserve;
  // Reuse the app's canonical liquidity and forecast engines to preserve its global reserve semantics.
  const available=shared?.liquidity?.availableCents??safeApi(v.availableCash);
  const forecast=shared?.forecast?.months?.length?shared.forecast.months:buildEnhancedForecast(safeApi(v.dangerousMonths)||[]);
  const cards=safeApi(v.cardUtilization)||[];
  const cardOutstanding=cards.reduce((n,x)=>n+cents(x.used),0);
  const insight=buildInsights(ledger,forecast,events);
  (shared?.riskSignals||[]).slice(0,8).forEach(signal=>insight.push({level:signal.level==='critical'?'bad':signal.level==='warning'?'warn':'info',title:signal.title,detail:signal.detail,value:null,source:'Motor financeiro partilhado'}));
  const selectedCommitments=selected>=thisMonth()?commitments.total:0;
  const futureBalance=forecast.at(-1)?.balance??null;
  const sourceCount=(rootData().incomeSources||[]).filter(x=>x.status==='active').length;
  const historicalCount=data.reduce((n,x)=>n+x.count,0);
  const budgetMap=rootData().budgets?.[selected]||{};
  const budgetRows=(rootData().categories||[]).map(c=>({id:c.id,name:c.name,icon:c.icon||'',limit:cents(budgetMap[c.id]),spent:cents(selectedRow.byCategory?.[c.id]||0)})).filter(x=>x.limit>0).map(x=>({...x,remaining:x.limit-x.spent,ratio:x.limit?x.spent/x.limit:0}));
  const budgetTotal=budgetRows.reduce((n,x)=>n+x.limit,0),budgetActual=budgetRows.reduce((n,x)=>n+x.spent,0);
  const goalRows=goals.map(g=>({...g,progress:cents(g.targetCents)>0?Math.min(100,cents(g.savedCents)/cents(g.targetCents)*100):null,gap:Math.max(0,cents(g.targetCents)-cents(g.savedCents))})).sort((a,b)=>(Number(a.priority)||5)-(Number(b.priority)||5));
  const unallocatedSavings=savings===null?null:safeNum(savings)-protectedGoals;
  return {ledger,months,data,selected,selectedRow,forecast,events,eventsAll,patterns,commitments,selectedCommitments,available,reserve,reserved,protectedGoals,backedGoals,unbackedGoals,goalsCount:goals.length,goalRows,checking,savings,unallocatedSavings,cards,cardOutstanding,insight,futureBalance,sourceCount,historicalCount,budgetRows,budgetTotal,budgetActual,shared};
 }


 function setGraphMount(){
  const definitions=[
   ['porqAnalysisDashboard','view-dashboard','PAINEL','Panorama e diagnóstico','Posição financeira, tendências, riscos e qualidade das previsões.'],
   ['porqAnalysisMovements','view-movements','MOVIMENTAÇÕES','Leitura do fluxo','Recebimentos, consumo, desembolso e comportamento do caixa.'],
   ['porqAnalysisPlanning','view-planning','PLANEJAMENTO','Orçamento e decisões','Limites, compromissos planeados e simulações de compra.'],
   ['porqAnalysisRecurring','view-recurring','ROTINAS','Agenda e compromissos','Calendário previsto, concentrações de saídas e colisões de datas.'],
   ['porqAnalysisIncome','view-income','RENDA','Regularidade dos recebimentos','Periodicidade observada, atrasos e concentração por fonte.'],
   ['porqAnalysisVault','view-vault','COFRE','Protecção e cobertura','Metas, valores protegidos e liquidez que permanece livre.'],
   ['porqAnalysisForecast','view-forecast','PREVISÕES','Projecções e cenários','Trajectória do caixa, faixa conservadora e hipóteses simuladas.'],
   ['porqAnalysisIntelligence','view-intelligence','INTELIGÊNCIA','Diagnóstico e sinais','Qualidade dos dados, padrões, riscos e memória financeira.']
  ];
  definitions.forEach(([id,viewId,kicker,title,subtitle])=>{
   const view=$(viewId);if(!view)return;
   let host=$(id);
   if(!host){host=document.createElement('section');host.id=id;host.className='porq-distributed-analysis';host.innerHTML=`<header class="porq-analysis-heading"><div><span>${kicker}</span><h2>${title}</h2><p>${subtitle}</p></div></header><div class="porq-analysis-body"></div>`;view.appendChild(host);if(id==='porqAnalysisMovements'){const range=document.createElement('div');range.className='fig-analysis-range';range.innerHTML=`<div class="fig-analysis-range-copy"><span>HISTÓRICO</span><strong>Período de comparação</strong><small>Aplica-se às leituras históricas dos módulos. “Tudo” considera até 120 meses disponíveis.</small></div><div class="fig-period-buttons" role="group" aria-label="Período do histórico">${[['6','6 meses'],['12','12 meses'],['24','24 meses'],['36','36 meses'],['all','Tudo']].map(([value,label])=>`<button class="fig-range" type="button" data-fig-range="${value}" aria-pressed="${ui.range===value}">${label}</button>`).join('')}</div>`;host.querySelector('.porq-analysis-heading').insertAdjacentElement('afterend',range);}}
  });
 }
 function setHostMarkup(id,markup){const host=$(id)?.querySelector('.porq-analysis-body');if(host)host.innerHTML=markup||'<div class="fig-empty">Ainda não há dados suficientes para esta leitura.</div>';}
 function panelsFrom(markup){const box=document.createElement('div');box.innerHTML=markup;return [...box.querySelectorAll('section.fig-panel')];}
 function panelTitle(panel){return panel.querySelector('h3')?.textContent?.trim()||'';}
 function panelFor(panels,title){return panels.find(p=>panelTitle(p)===title)||null;}
 function panelGrid(items){return `<div class="fig-section-grid">${items.filter(Boolean).map(x=>x.outerHTML).join('')}</div>`;}
 
 function sharedModuleMarkup(model,key){
  const ctx=model.shared?.modules?.[key];if(!ctx)return '';
  const signals=(ctx.signals||[]).slice(0,3);
  const related=(ctx.relatedModules||[]).map(x=>({dashboard:'Visão geral',movements:'Movimentações',planning:'Planejamento',routines:'Rotinas',income:'Entradas',vault:'Cofre',forecast:'Previsões',intelligence:'Inteligência',accounts:'Contas',expenses:'Despesas',cards:'Cartões',goals:'Metas',budget:'Orçamento',settings:'Configuração'}[x]||x));
  const rows={
   dashboard:[['Liquidez disponível',money(ctx.liquidity?.availableCents||0)],['Renda mensal de referência',money(ctx.income?.monthlyExpectedCents||0)],['Compromissos próximos',money(ctx.routines?.dueSoonCents||0)]],
   movements:[['Resultado realizado',money(ctx.actual?.net||0)],['Consumo em cartão (histórico)',money(ctx.cardConsumptionHistoryCents||0)],['Liquidez ligada aos movimentos',money(ctx.liquidity?.availableCents||0)]],
   planning:[['Compromissos conhecidos',money(ctx.commitments?.totalCents||0)],['Limites de orçamento',money((ctx.budgets||[]).reduce((n,x)=>n+x.limit,0))],['Renda de referência',money(ctx.income?.monthlyExpectedCents||0)]],
   routines:[['Eventos em aberto',String((ctx.calendar||[]).length)],['Vencimentos próximos',money(ctx.totalCents||0)],['Liquidez relacionada',money(ctx.liquidity?.availableCents||0)]],
   income:[['Renda mensal esperada',money(ctx.expectedMonthlyCents||0)],['Fontes activas',String((ctx.sources||[]).length)],['Compromissos conhecidos',money(ctx.commitments?.totalCents||0)]],
   vault:[['Liquidez disponível',money(ctx.liquidity?.availableCents||0)],['Reserva protegida',money(ctx.liquidity?.reserveFloorCents||0)],['Metas cobertas',money(ctx.goals?.backedCents||0)]]
  };
  const summary=rows[key]||[];
  return '<section class="panel porq-shared-engine-panel" style="margin-top:14px"><div class="panel-head"><div><h3 class="panel-title">Leituras conectadas</h3><p class="panel-subtitle">Este módulo utiliza a mesma base de renda, movimentos, compromissos, liquidez e metas.</p></div><span class="tag">Motor partilhado</span></div><div class="grid metric-grid">'+summary.map(x=>'<div class="metric"><div class="metric-label">'+esc(x[0])+'</div><div class="metric-value">'+esc(x[1])+'</div></div>').join('')+'</div>'+(signals.length?'<div class="fig-insight-list">'+signals.map(x=>'<div class="fig-insight '+(x.level==='critical'?'bad':x.level==='warning'?'warn':'')+'"><strong>'+esc(x.title)+'</strong><p>'+esc(x.detail)+'</p></div>').join('')+'</div>':'<p class="panel-subtitle" style="margin-top:10px">Sem alertas transversais relevantes neste momento.</p>')+'<p class="panel-subtitle" style="margin-top:10px">Também ligado a: '+esc(related.join(' · '))+'.</p></section>';
 }
function renderDistributed(model){
  setGraphMount();
  const dashboard=[renderTrajectory(model),forecastMethodMarkup(model)];
  const flowPanels=panelsFrom(renderFlow(model));
  const intelligencePanels=panelsFrom(renderIntelligence(model));
  const temporalPanels=panelsFrom(renderTemporal(model));
  const movementPanels=[
   panelFor(flowPanels,'Resultado operacional e dinheiro movimentado'),
   panelFor(flowPanels,'Distribuição do consumo por categoria'),
   panelFor(flowPanels,'Cascata do caixa'),
   panelFor(intelligencePanels,'Últimas movimentações relevantes'),
   panelFor(intelligencePanels,'Decisões e movimentos de maior impacto')
  ];
  const planningPanels=[
   panelFor(flowPanels,'Planejado versus realizado'),
   panelFor(temporalPanels,'Janela de compra com menor colisão prevista')
  ];
  const recurringPanels=[
   panelFor(flowPanels,'Obrigações ainda abertas'),
   panelFor(temporalPanels,'Calendário de recebimentos e obrigações'),
   panelFor(temporalPanels,'Concentração das obrigações'),
   panelFor(temporalPanels,'Colisões de calendário')
  ];
  const incomePanels=[
   panelFor(intelligencePanels,'Composição da renda'),
   panelFor(temporalPanels,'Ritmo habitual de recebimentos')
  ];
  const vaultPanels=[panelFor(flowPanels,'Contas, reserva e metas')];
  const dashboardPanels=[
   panelFor(intelligencePanels,'Camadas de inteligência'),
   panelFor(intelligencePanels,'Memória financeira e acontecimentos')
  ];
  setHostMarkup('porqAnalysisDashboard',sharedModuleMarkup(model,'dashboard'));
  setHostMarkup('porqAnalysisMovements',panelGrid(movementPanels)+sharedModuleMarkup(model,'movements'));
  setHostMarkup('porqAnalysisPlanning',panelGrid(planningPanels)+sharedModuleMarkup(model,'planning'));
  setHostMarkup('porqAnalysisRecurring',panelGrid(recurringPanels)+sharedModuleMarkup(model,'routines'));
  setHostMarkup('porqAnalysisIncome',panelGrid(incomePanels)+sharedModuleMarkup(model,'income'));
  setHostMarkup('porqAnalysisVault',panelGrid(vaultPanels)+sharedModuleMarkup(model,'vault'));
  setHostMarkup('porqAnalysisForecast',dashboard.join('')+renderSimulation(model)+sharedModuleMarkup(model,'forecast'));
  setHostMarkup('porqAnalysisIntelligence',panelGrid(dashboardPanels)+sharedModuleMarkup(model,'intelligence'));
 }
 const fmtTick=v=>{const n=v/100;if(Math.abs(n)>=1000000)return (n/1000000).toFixed(1).replace('.',',')+' mi';if(Math.abs(n)>=1000)return (n/1000).toFixed(0)+' mil';return n.toFixed(0).replace('.',',');};
function drawWaterfallSvg(row,opening,closing){
  if(opening===null||closing===null||row.cashOut===null)return `<div class="fig-empty"><strong>Reconstrução parcial</strong>O ponto de abertura, o fecho ou o desembolso de caixa não pode ser reconstruído com segurança neste período.</div>`;
  const values=[opening,opening+row.cashIn,opening+row.cashIn-row.cashOut,closing];
  const low=Math.min(0,...values),high=Math.max(1,...values),pad=Math.max(1000,(high-low)*.1),lo=low-pad,hi=high+pad;
  const W=820,H=230,L=36,R=22,T=22,B=170,usable=B-T,scale=v=>B-(v-lo)/(hi-lo)*usable;
  const x=[110,300,490,680],w=92;
  const y0=scale(0),labels=['Abertura','Entradas','Saída de caixa','Fecho'];
  const bottoms=[0,opening,opening+row.cashIn-row.cashOut,0];
  const tops=[opening,opening+row.cashIn,opening+row.cashIn,closing];
  const fill=['#8d72d6','#70d9ae','#ff8995','#b89cff'];
  const rects=x.map((cx,i)=>{const top=Math.max(0,Math.min(scale(tops[i]),scale(bottoms[i]))),bottom=Math.min(B,Math.max(scale(tops[i]),scale(bottoms[i]))),height=Math.max(2,bottom-top);return `<rect x="${cx-w/2}" y="${top}" width="${w}" height="${height}" rx="6" fill="${fill[i]}" opacity=".88"><title>${labels[i]} · ${money(i===0?opening:i===1?row.cashIn:i===2?row.cashOut:closing)}</title></rect><text x="${cx}" y="${B+24}" text-anchor="middle" class="fig-axis">${labels[i]}</text><text x="${cx}" y="${Math.max(T+12,top-8)}" text-anchor="middle" class="fig-axis">${esc(shortMoney(i===0?opening:i===1?row.cashIn:i===2?row.cashOut:closing))}</text>`;}).join('');
  const connectors=`<path d="M ${x[0]+w/2} ${scale(opening)} H ${x[1]-w/2} M ${x[1]+w/2} ${scale(opening+row.cashIn)} H ${x[2]-w/2} M ${x[2]+w/2} ${scale(opening+row.cashIn-row.cashOut)} H ${x[3]-w/2}" stroke="#5b6880" stroke-dasharray="4 5" fill="none"/>`;
  return `<div class="fig-svg-scroll"><svg class="fig-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cascata de saldo de abertura, entradas, saídas de caixa e fecho">${[0,.25,.5,.75,1].map(v=>{const y=T+(B-T)*v;return `<line x1="${L}" y1="${y}" x2="${W-R}" y2="${y}" class="fig-gridline"/>`;}).join('')}<line x1="${L}" y1="${y0}" x2="${W-R}" y2="${y0}" class="fig-baseline"/>${connectors}${rects}</svg></div>`;
}
function scenarioRows(model,incomePct,expensePct){
  let cumulative=0;
  return (model.forecast||[]).map(row=>{
    const adjustment=safeNum(row.income)*incomePct/100-safeNum(row.variable)*expensePct/100;
    cumulative+=adjustment;
    return {...row,balance:safeNum(row.balance)+cumulative,scenarioAdjustment:cumulative};
  });
}
function scenarioSummary(rows){
  const valid=rows.filter(x=>Number.isFinite(x.balance));
  if(!valid.length)return {minimum:null,firstNegative:null,end:null};
  const minRow=valid.reduce((a,b)=>b.balance<a.balance?b:a,valid[0]);
  return {minimum:minRow.balance,minimumMonth:minRow.month,firstNegative:valid.find(x=>x.balance<0)||null,end:valid.at(-1).balance};
}
function drawScenarioSvg(scenarios){
  const all=scenarios.flatMap(s=>s.rows.map(x=>x.balance)).filter(Number.isFinite);
  if(all.length<2)return `<div class="fig-empty">Não existem pontos suficientes para comparar cenários.</div>`;
  const W=950,H=285,L=76,R=24,T=26,B=228,lo=Math.min(0,...all),hi=Math.max(1,...all),pad=Math.max(2500,(hi-lo)*.1),min=lo-pad,max=hi+pad,span=max-min||1;
  const n=Math.max(...scenarios.map(s=>s.rows.length)),x=i=>L+i/Math.max(1,n-1)*(W-L-R),y=v=>B-(v-min)/span*(B-T);
  const grid=[0,.25,.5,.75,1].map(f=>{const value=min+(max-min)*f,yy=y(value);return `<line x1="${L}" y1="${yy}" x2="${W-R}" y2="${yy}" class="fig-gridline"/><text x="${L-10}" y="${yy+4}" class="fig-axis" text-anchor="end">${esc(fmtTick(value))}</text>`;}).join('');
  const colors=['#70d9ae','#b89cff','#ffb36b'];
  const lines=scenarios.map((s,i)=>{const d=s.rows.map((r,j)=>`${j?'L':'M'}${x(j)} ${y(r.balance)}`).join(' ');return `<path d="${d}" fill="none" stroke="${colors[i]}" stroke-width="${i===1?3.1:2.3}" ${i===1?'':'stroke-dasharray="6 5"'} stroke-linecap="round"><title>${esc(s.name)}</title></path>`;}).join('');
  const labels=scenarios[1].rows.map((r,i)=>i%Math.max(1,Math.ceil(n/7))===0||i===n-1?`<text x="${x(i)}" y="${B+22}" class="fig-axis" text-anchor="middle">${esc(fmtMonth(r.month))}</text>`:'').join('');
  return `<div class="fig-svg-scroll"><svg class="fig-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Comparação temporal dos cenários otimista, realista e conservador">${grid}<line x1="${L}" y1="${y(0)}" x2="${W-R}" y2="${y(0)}" class="fig-baseline"/>${lines}${labels}</svg></div>`;
}

function renderTrajectory(model){
  const selected=model.data.find(x=>x.month===ui.focusMonth)||model.data.find(x=>x.month===model.selected)||model.data.at(-1);
  const risks=(model.forecast||[]).filter(x=>x.risk!=='safe');
  const movements=activeTx().filter(t=>monthKey(t.date)===model.selected).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,8);
  const movementLabel=t=>t.type==='income'?'Receita confirmada':t.type==='expense'?'Despesa reconhecida':t.type==='transfer'?'Transferência interna':'Movimentação';
  const movementClass=t=>t.type==='income'?'income':t.type==='expense'?'expense':t.type==='transfer'?'transfer':'';
  const movementSymbol=t=>t.type==='income'?'+':t.type==='expense'?'−':t.type==='transfer'?'↔':'•';
  const movementRows=movements.length?movements.map(t=>`<div class="fig-overview-movement"><span class="fig-movement-symbol ${movementClass(t)}">${movementSymbol(t)}</span><span class="fig-movement-copy"><strong>${esc(t.description||t.name||movementLabel(t))}</strong><small>${esc(fmtDate(t.date))} · ${movementLabel(t)}</small></span><b class="${t.type==='income'?'positive':t.type==='expense'?'negative':''}">${money(t.amountCents)}</b></div>`).join(''):`<div class="fig-overview-empty">Não há movimentações registadas para ${esc(fmtMonth(model.selected))}. Quando forem lançadas no livro financeiro, elas aparecerão aqui. Os dados e as projeções continuam disponíveis nas outras áreas de análise.</div>`;
  const riskRows=risks.length?risks.slice(0,5).map(x=>`<div class="fig-mini-row"><span><strong>${esc(fmtMonth(x.month))}</strong><small>${x.risk==='critical'?'Liquidez livre projetada negativa':'Margem de segurança reduzida'}</small></span><b class="${x.risk==='critical'?'negative':'amber'}">${money(x.balance)}</b></div>`).join(''):'<span class="fig-pill good">Sem pressão sinalizada</span><div class="fig-side-copy">Nenhum mês aparece como crítico no horizonte actualmente calculado.</div>';
  return `<div class="fig-view-heading"><div><h3>Panorama financeiro</h3><p>Resumo do período seleccionado, sem gráfico de trajetória. Os registos continuam ligados ao livro financeiro original.</p></div><span class="fig-pill">${model.data.some(x=>x.archived)?'Histórico + agregados':'Livro de movimentações'}</span></div>
  <div class="fig-overview-grid">
   <section class="fig-panel fig-overview-main">
    <div class="fig-panel-head"><div><h3>Resultado do período</h3><p>Recebimentos, consumo, desembolso e movimentos entre contas são apresentados separadamente.</p></div><span class="fig-pill">${esc(fmtMonth(model.selected))}</span></div>
    <div class="fig-overview-metrics">
     <div class="fig-overview-metric"><span>Receita confirmada</span><strong class="positive">${money(selected?.income||0)}</strong><small>Dinheiro efectivamente recebido e lançado.</small></div>
     <div class="fig-overview-metric"><span>Consumo reconhecido</span><strong class="negative">${money(selected?.expense||0)}</strong><small>Despesas reconhecidas, sem duplicar a liquidação de cartão.</small></div>
     <div class="fig-overview-metric"><span>Saída efectiva de caixa</span><strong>${selected?.cashOut===null?'—':money(selected?.cashOut||0)}</strong><small>Desembolso na conta, incluindo pagamentos de facturas.</small></div>
     <div class="fig-overview-metric"><span>Resultado operacional</span><strong class="${(selected?.net||0)>=0?'positive':'negative'}">${money(selected?.net||0)}</strong><small>Entradas menos despesas reconhecidas; transferências internas ficam fora.</small></div>
    </div>
    <div class="fig-overview-subhead"><h4>Movimentações do período</h4><small>${selected?.count||0} registo(s) contabilizado(s)</small></div>
    <div class="fig-overview-movements">${movementRows}</div>
    ${selected?`<div class="fig-focus-detail"><h4>Fecho e integridade · ${esc(fmtMonth(selected.month))}</h4><p>Transferências internas: <strong>${money(selected.transfer||0)}</strong> · saldo de fecho: <strong>${selected.balance===null?'não reconstruível':money(selected.balance)}</strong>.</p><p>${selected.archived?'Período parcialmente representado por agregado de retenção.':'Período baseado nos registos disponíveis no livro financeiro.'}${selected.cashOutReconstructed?' O desembolso foi reconstruído a partir de agregados de caixa.':''}</p></div>`:''}
   </section>
   <aside class="fig-side-panel fig-overview-side">
    <div class="fig-side-block"><h4>Liquidez livre projectada</h4><div class="fig-side-value ${model.futureBalance!==null&&model.futureBalance<0?'negative':'positive'}">${model.futureBalance===null?'—':money(model.futureBalance)}</div><div class="fig-side-copy">Estimativa no último mês do horizonte de 12 meses, após compromissos e referência de despesas variáveis. Não é saldo bancário confirmado.</div></div>
    <div class="fig-side-block"><h4>Meses que exigem atenção</h4><div class="fig-mini-list">${riskRows}</div></div>
    <div class="fig-side-block"><h4>Protecção financeira</h4><div class="fig-mini-list"><div class="fig-mini-row"><span><strong>Metas activas alocadas</strong><small>${model.goalsCount} objectivo(s)</small></span><b>${money(model.protectedGoals)}</b></div><div class="fig-mini-row"><span><strong>Metas sem cobertura</strong><small>Valor acima do saldo disponível no cofrinho</small></span><b class="${model.unbackedGoals>0?'negative':''}">${money(model.unbackedGoals)}</b></div><div class="fig-mini-row"><span><strong>Piso global da reserva</strong><small>Perfil de rigor e protecção configurada</small></span><b>${money(model.reserve)}</b></div><div class="fig-mini-row"><span><strong>Total protegido</strong><small>Metas cobertas + piso global</small></span><b>${money(model.reserved)}</b></div></div></div>
    <div class="fig-side-block"><h4>Como interpretar</h4><div class="fig-side-copy">Saldo das contas, liquidez livre e compromissos são dimensões distintas. Crédito disponível não é dinheiro em caixa; previsões não alteram o livro financeiro.</div></div>
   </aside>
  </div>
  <div class="fig-overview-diagnostics">
   <section class="fig-panel"><div class="fig-panel-head"><div><h3>Diagnóstico do período</h3><p>Indicadores calculados a partir das movimentações e obrigações.</p></div></div><div class="fig-mini-list"><div class="fig-mini-row"><span><strong>Compromissos ainda não pagos</strong><small>${model.commitments.known?'Ocorrências futuras registadas':'Fonte de ocorrências indisponível'}</small></span><b>${model.selectedCommitments?money(model.selectedCommitments):'—'}</b></div><div class="fig-mini-row"><span><strong>Utilização total de cartões</strong><small>Passivo estimado, fora do caixa</small></span><b>${money(model.cardOutstanding)}</b></div><div class="fig-mini-row"><span><strong>Disponível para decisões hoje</strong><small>Após protecção global de liquidez</small></span><b>${model.available===null?'—':money(model.available)}</b></div></div></section>
   <section class="fig-panel"><div class="fig-panel-head"><div><h3>Integridade e limites dos dados</h3><p>O que o sistema consegue afirmar sobre este período.</p></div></div><div class="fig-side-copy">${model.historicalCount?`${model.historicalCount.toLocaleString('pt-BR')} registo(s) e agregado(s) foram incorporados na análise.`:'Ainda não há histórico suficiente para produzir conclusões robustas.'} ${selected?.archived?'Parte do histórico foi compactada e pode não conter a classificação detalhada de cada compra.':'Os registos disponíveis são apresentados sem os converter em previsões confirmadas.'} Valores desconhecidos permanecem identificados como indisponíveis.</div></section>
  </div>`;
}
 function renderFlow(model){
  const row=model.ledger.map.get(model.selected)||blankMonth(model.selected);
  const cats=Object.entries(row.byCategory||{}).map(([id,value])=>({id,value,name:(rootData().categories||[]).find(c=>c.id===id)?.name||'Sem categoria'})).sort((a,b)=>b.value-a.value).slice(0,12);
  const max=Math.max(1,...cats.map(x=>x.value));
  const bars=cats.map(x=>`<div class="fig-bar-row"><span class="fig-bar-label" title="${esc(x.name)}">${esc(x.name)}</span><span class="fig-bar-track"><i style="--bar-width:${Math.max(1,x.value/max*100)}%"></i></span><span class="fig-bar-value">${money(x.value)}</span></div>`).join('');
  const opening=(()=>{const prev=shift(model.selected,-1);return model.ledger.balances[prev]??null;})();
  const closing=model.ledger.balances[model.selected]??null;
  const budgetBars=model.budgetRows.map(x=>{const over=x.spent>x.limit,percent=Math.min(100,Math.max(0,x.ratio*100));return `<div class="fig-budget-row"><div class="fig-budget-head"><strong>${esc(x.icon)} ${esc(x.name)}</strong><b class="${over?'negative':'positive'}">${money(x.spent)} / ${money(x.limit)}</b></div><div class="fig-budget-track"><i class="${over?'over':''}" style="width:${percent}%"></i></div><div class="fig-budget-foot"><span>${over?`Excesso de ${money(x.spent-x.limit)}`:`Restam ${money(x.limit-x.spent)}`}</span><span>${Math.round(x.ratio*100)}%</span></div></div>`;}).join('');
  const goalRows=model.goalRows.map(g=>`<div class="fig-goal-row"><div class="fig-budget-head"><strong>${esc(g.title)}</strong><b>${g.progress===null?'Meta sem alvo':`${Math.round(g.progress)}%`}</b></div>${g.progress===null?'<div class="fig-note">Defina um valor-alvo para calcular a progressão.</div>':`<div class="fig-goal-track"><i style="width:${g.progress}%"></i></div>`}<div class="fig-budget-foot"><span>${money(g.savedCents)} guardados</span><span>${g.targetCents?`${money(g.gap)} restantes`:''}</span></div></div>`).join('');
  const cardConsumption=row.cardConsumption===null?'Não separável no agregado histórico':money(row.cardConsumption);
  const cashOut=row.cashOut===null?'Não reconstruível':money(row.cashOut);
  const savings=model.savings===null?'—':money(model.savings);
  const checking=model.checking===null?'—':money(model.checking);
  const unallocated=model.unallocatedSavings===null?'—':money(model.unallocatedSavings);
  return `<div class="fig-section-grid">
  <section class="fig-panel"><div class="fig-panel-head"><div><h3>Resultado operacional e dinheiro movimentado</h3><p>Receita, consumo e desembolso são medidas diferentes. Pagamentos de fatura entram na saída de caixa, não são uma segunda despesa.</p></div><span class="fig-pill">${esc(fmtMonth(model.selected))}</span></div><div class="fig-sim-results"><div class="fig-sim-result"><small>Entrou · receita confirmada</small><strong class="positive">${money(row.income)}</strong><em>Recebida e lançada</em></div><div class="fig-sim-result"><small>Saiu · caixa desembolsado</small><strong class="negative">${cashOut}</strong><em>Despesas em conta + liquidações de cartão</em></div><div class="fig-sim-result"><small>Consumido · despesa registrada</small><strong class="amber">${money(row.expense)}</strong><em>Inclui compras no cartão, sem antecipar o pagamento</em></div></div><div class="fig-mini-row"><span><strong>Consumo em cartão de crédito</strong><small>Compras reconhecidas no mês, ainda não equivalentes a pagamento de fatura</small></span><b>${cardConsumption}</b></div><div class="fig-mini-row"><span><strong>Resultado operacional</strong><small>Entradas confirmadas menos consumo registrado</small></span><b class="${row.net>=0?'positive':'negative'}">${money(row.net)}</b></div><div class="fig-note">A saída de caixa inclui despesas debitadas em conta e pagamentos de faturas. Transferências entre conta principal e poupança não são saída externa. Consumo no cartão é reconhecido na compra; a liquidação posterior é saída de caixa, sem repetir a despesa.</div></section>
  <section class="fig-panel"><div class="fig-panel-head"><div><h3>Distribuição do consumo por categoria</h3><p>Despesas reconhecidas no mês, incluindo compras realizadas no cartão.</p></div><span class="fig-pill">${cats.length} categorias</span></div>${bars?`<div class="fig-bar-list">${bars}</div>`:'<div class="fig-empty">Não existem despesas categorizadas neste período.</div>'}</section>
  <section class="fig-panel"><div class="fig-panel-head"><div><h3>Cascata do caixa</h3><p>Saldo de abertura + entradas − desembolsos = saldo de fecho. Transferências internas são neutras no caixa total.</p></div><span class="fig-pill">R$</span></div>${drawWaterfallSvg(row,opening,closing)}<div class="fig-chart-foot"><span>Saldo inicial: ${opening===null?'não reconstruível':money(opening)}</span><span>Saldo final: ${closing===null?'não reconstruível':money(closing)}</span></div></section>
  <section class="fig-panel"><div class="fig-panel-head"><div><h3>Planejado versus realizado</h3><p>Limites cadastrados no Planejamento comparados com o consumo real das mesmas categorias.</p></div><span class="fig-pill">${model.budgetRows.length} limites</span></div>${budgetBars?`<div class="fig-budget-list">${budgetBars}</div><div class="fig-sim-results"><div class="fig-sim-result"><small>Limites somados</small><strong>${money(model.budgetTotal)}</strong><em>Somente categorias com limite definido</em></div><div class="fig-sim-result"><small>Consumo nessas categorias</small><strong>${money(model.budgetActual)}</strong><em>Realizado até o período registrado</em></div><div class="fig-sim-result"><small>Diferença agregada</small><strong class="${model.budgetTotal-model.budgetActual<0?'negative':'positive'}">${money(model.budgetTotal-model.budgetActual)}</strong><em>Não substitui a leitura categoria a categoria</em></div></div>`:'<div class="fig-empty"><strong>Sem orçamento comparável neste mês</strong>O módulo Planejamento não tem limites manuais registrados para as categorias deste período. O FIG não inventa um orçamento ausente.</div>'}</section>
  <section class="fig-panel"><div class="fig-panel-head"><div><h3>Contas, reserva e metas</h3><p>Caixa, recursos alocados e proteção mínima global, sem contabilização dupla.</p></div><span class="fig-pill">${model.goalsCount} metas</span></div><div class="fig-reserve-grid"><div><small>Conta principal</small><strong>${checking}</strong></div><div><small>Cofrinho</small><strong>${savings}</strong></div><div><small>Metas alocadas</small><strong>${money(model.protectedGoals)}</strong></div><div><small>Metas sem cobertura no cofrinho</small><strong class="${model.unbackedGoals>0?'negative':''}">${money(model.unbackedGoals)}</strong></div><div><small>Valor não alocado no cofrinho</small><strong>${unallocated}</strong></div><div><small>Proteção mínima global</small><strong>${money(model.reserve)}</strong></div><div><small>Total protegido pela regra do sistema</small><strong>${money(model.reserved)}</strong></div></div>${goalRows?`<div class="fig-goal-list">${goalRows}</div>`:'<div class="fig-empty">Nenhuma meta ativa. O saldo não é automaticamente reservado sem uma regra ou meta cadastrada.</div>'}<div class="fig-note">O motor de liquidez desconta do caixa as metas até o limite do saldo no cofrinho e aplica separadamente o piso global de reserva. Metas sem cobertura são sinalizadas, pois o valor alocado excede o saldo de poupança disponível.</div></section>
  <section class="fig-panel"><div class="fig-panel-head"><div><h3>Obrigações ainda abertas</h3><p>Compromissos previstos no mês selecionado, sem confundi-los com despesas já liquidadas.</p></div><span class="fig-pill">${model.commitments.items.length} ocorrências</span></div>${model.commitments.items.length?`<div class="fig-event-list">${model.commitments.items.slice(0,16).map(x=>`<div class="fig-event"><i class="fig-event-mark" style="--event-color:#f3c879"></i><span><strong>${esc(x.title)}</strong><small>${esc(fmtDate(x.date))} · ${esc(x.source)}${x.late?` · em atraso desde ${esc(fmtDate(x.originalDate))}`:''}</small></span><b>${money(x.amountCents)}</b></div>`).join('')}</div>`:'<div class="fig-empty"><strong>Nenhum compromisso pendente apresentado</strong>Ou não há ocorrência aberta no mês, ou a previsão depende de dados ainda não cadastrados.</div>'}</section>
  </div>`;
 }

 function renderTemporal(model){
  const events=model.events||[],todayDate=dateObj(today()),start=new Date(todayDate);start.setDate(1);const gridStart=new Date(start);gridStart.setDate(start.getDate()-((start.getDay()+6)%7));
  const days=[];for(let i=0;i<98;i++){const d=new Date(gridStart);d.setDate(gridStart.getDate()+i);const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;if(key>shift(thisMonth(),4)+'-01')break;days.push(key);}
  const buckets=new Map();events.forEach(e=>{const b=buckets.get(e.date)||{income:0,expense:0,items:[]};b[e.kind==='income'?'income':'expense']+=e.amountCents;b.items.push(e);buckets.set(e.date,b);});
  const calendar=days.map((d,i)=>{const b=buckets.get(d),kind=b?(b.income&&b.expense?'both':b.income?'income':'expense'):'',heavy=b&&b.expense>Math.max(10000,model.available||0)*.2,late=b&&b.items.some(e=>e.late);return `<button type="button" class="fig-day ${kind} ${heavy?'heavy':''} ${late?'late':''}" data-fig-day="${d}" title="${esc(fmtDate(d))}${b?` · entradas ${money(b.income)} · obrigações ${money(b.expense)}${late?' · inclui ocorrência em atraso':''}`:''}"><b>${Number(d.slice(-2))}</b><small>${b?`${b.items.length} evento(s)${late?' · atraso':''}`:' '}</small></button>`;}).join('');
  const ranked=[...buckets.entries()].map(([date,b])=>({date,...b})).sort((a,b)=>b.expense-a.expense).slice(0,8);
  const sources=model.patterns.map(x=>{
   const period=x.averageInterval===null?'intervalo ainda não mensurável':`intervalo médio de ${x.averageInterval.toFixed(1).replace('.',',')} dias`;
   const delay=x.delaySamples?` · ${x.lateCount}/${x.delaySamples} atrasos, média ${x.averageDelay.toFixed(1).replace('.',',')} dia(s)`:' · sem histórico suficiente para medir atrasos';
   return `<div class="fig-mini-row"><span><strong>${esc(x.name)}</strong><small>${esc(period+delay)}</small></span><b>${x.records} receb.</b></div>`;
  }).join('');
  const incomeEvents=events.filter(x=>x.kind==='income').sort((a,b)=>a.date.localeCompare(b.date));
  const expenseEvents=events.filter(x=>x.kind==='expense').sort((a,b)=>a.date.localeCompare(b.date));
  let safeWindow=null;
  const horizon=Array.from({length:61},(_,i)=>{const d=new Date(dateObj(today()));d.setDate(d.getDate()+i);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;});
  const base=model.available??0;
  const daily=new Map();events.forEach(e=>{const z=daily.get(e.date)||{inc:0,out:0};if(e.kind==='income')z.inc+=e.amountCents;else z.out+=e.amountCents;daily.set(e.date,z);});
  let projected=base,best=null;
  horizon.forEach(d=>{const z=daily.get(d)||{inc:0,out:0};projected+=z.inc-z.out;const next7=events.filter(e=>e.kind==='expense'&&e.date>d&&dateDiff(d,e.date)<=7).reduce((n,e)=>n+e.amountCents,0);const margin=projected-next7;if(margin>=0&&(!best||margin>best.margin))best={date:d,margin,next7,projected};});
  if(best){const nextDue=expenseEvents.find(e=>e.date>best.date);safeWindow={start:best.date,end:nextDue?new Date(dateObj(nextDue.date).getTime()-86400000):new Date(dateObj(best.date).getTime()+6*86400000),margin:best.margin,next7:best.next7};if(safeWindow.end instanceof Date){const d=safeWindow.end;safeWindow.end=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}}
  const concentrations=ranked.filter(x=>x.items.filter(e=>e.kind==='expense').length>=2);
  return `<div class="fig-section-grid"><section class="fig-panel"><div class="fig-panel-head"><div><h3>Calendário de recebimentos e obrigações</h3><p>Próximos dias, com colisões e concentrações evidenciadas.</p></div><span class="fig-pill">90 dias</span></div><div class="fig-calendar-wrap"><div class="fig-calendar"><span class="fig-calendar-label">Seg</span><span class="fig-calendar-label">Ter</span><span class="fig-calendar-label">Qua</span><span class="fig-calendar-label">Qui</span><span class="fig-calendar-label">Sex</span><span class="fig-calendar-label">Sáb</span><span class="fig-calendar-label">Dom</span>${calendar}</div></div><div class="fig-legend"><span><i style="--legend-color:#70d9ae"></i>Recebimento</span><span><i style="--legend-color:#ff8995"></i>Obrigação</span><span><i style="--legend-color:#b89cff"></i>Ambos no dia</span><span>● dia de saída elevada</span></div></section><section class="fig-panel"><div class="fig-panel-head"><div><h3>Concentração das obrigações</h3><p>Dias com maior volume previsto de saídas.</p></div></div>${ranked.length?`<div class="fig-event-list">${ranked.map(x=>`<div class="fig-event"><i class="fig-event-mark" style="--event-color:${x.income&&x.expense?'#b89cff':'#ff8995'}"></i><span><strong>${esc(fmtDate(x.date))} · ${x.items.length} evento(s)</strong><small>${x.items.map(e=>`${esc(e.title)}${e.late?` (em atraso desde ${esc(fmtDate(e.originalDate))})`:''}`).join(' · ')}</small></span><b>${money(x.expense)}</b></div>`).join('')}</div>`:'<div class="fig-empty">Nenhum vencimento futuro foi encontrado no calendário atualmente configurado.</div>'}</section><section class="fig-panel"><div class="fig-panel-head"><div><h3>Ritmo habitual de recebimentos</h3><p>Intervalos reais e atrasos medidos contra o calendário cadastrado.</p></div></div>${sources?`<div class="fig-mini-list">${sources}</div>`:'<div class="fig-empty">Cadastre fontes de renda e confirme recebimentos para medir periodicidade e pontualidade.</div>'}<div class="fig-note">As datas previstas são provenientes dos cadastros de renda; os intervalos e atrasos são calculados a partir das entradas efetivamente lançadas e associadas à fonte.</div></section><section class="fig-panel"><div class="fig-panel-head"><div><h3>Janela de compra com menor colisão prevista</h3><p>Procura uma janela em que a liquidez projetada cubra as saídas próximas.</p></div><span class="fig-pill ${safeWindow?'good':'warn'}">${safeWindow?'janela encontrada':'sem janela segura identificável'}</span></div>${safeWindow?`<div class="fig-side-value positive">${esc(fmtDate(safeWindow.start))} – ${esc(fmtDate(safeWindow.end))}</div><div class="fig-side-copy">Liquidez estimada no melhor ponto: ${money(safeWindow.projected)} · compromissos nos sete dias seguintes: ${money(safeWindow.next7)} · margem depois dessas saídas: ${money(safeWindow.margin)}.</div>`:'<div class="fig-empty">Não há dados suficientes para identificar uma janela sem colisão. Confirme renda, vencimentos e liquidez antes de interpretar uma data como segura.</div>'}<div class="fig-note">A janela não considera o preço de uma compra específica. Ela indica apenas menor pressão temporal relativa entre eventos registrados, não uma autorização automática de compra.</div></section><section class="fig-panel"><div class="fig-panel-head"><div><h3>Colisões de calendário</h3><p>Recebimentos e obrigações que disputam a mesma janela.</p></div></div>${concentrations.length?`<div class="fig-mini-list">${concentrations.map(x=>`<div class="fig-mini-row"><span><strong>${esc(fmtDate(x.date))} · ${x.items.length} eventos</strong><small>${x.items.filter(e=>e.kind==='expense').map(e=>esc(e.title)).join(' · ')}</small></span><b class="negative">${money(x.expense)}</b></div>`).join('')}</div>`:'<div class="fig-empty">Não foram identificados dias com duas ou mais obrigações futuras no período visível.</div>'}</section></div>`;
 }
 function renderIntelligence(model){
  const items=model.insight||[];
  const levelLabel=l=>l==='bad'?'Risco elevado':l==='warn'?'Atenção':l==='good'?'Condição favorável':'Observação';
  const overviews=[
   {label:'Inteligência financeira',desc:'Padrões, anomalias e riscos a partir de dados efetivamente registrados.',count:items.length},
   {label:'Inteligência temporal',desc:'Pontualidade de recebimentos, concentração de obrigações e colisões de calendário.',count:model.events.length},
   {label:'Inteligência de decisões',desc:'Efeito provável de compras, compromissos e utilização de liquidez.',count:model.forecast.filter(x=>x.risk!=='safe').length}
  ];
  const top=items.slice(0,20);
  const events=activeTx().filter(t=>t.date>=shift(`${thisMonth()}-01`,-12)).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12);
  const eventHtml=events.map(t=>`<div class="fig-event"><i class="fig-event-mark" style="--event-color:${t.type==='income'?'#70d9ae':t.type==='expense'?'#ff8995':'#8abaff'}"></i><span><strong>${esc(t.description|| (t.type==='income'?'Entrada':t.type==='expense'?'Despesa':'Transferência'))}</strong><small>${esc(fmtDate(t.date))} · ${esc(t.type==='income'?'Receita confirmada':t.type==='expense'?'Consumo registrado':'Transferência interna')} · ${esc((rootData().categories||[]).find(c=>c.id===t.categoryId)?.name||'')}</small></span><b>${money(t.amountCents)}</b></div>`).join('');
  const highImpact=activeTx().filter(t=>t.date>=shift(`${thisMonth()}-01`,-5)).slice().sort((a,b)=>cents(b.amountCents)-cents(a.amountCents)).slice(0,8);
  const highImpactHtml=highImpact.map(t=>`<div class="fig-mini-row"><span><strong>${esc(t.description||'Movimentação sem descrição')}</strong><small>${esc(fmtDate(t.date))} · ${esc(t.type==='income'?'Entrada':t.type==='expense'?'Despesa':'Transferência interna')} · ${esc((rootData().categories||[]).find(c=>c.id===t.categoryId)?.name||'')}</small></span><b class="${t.type==='income'?'positive':t.type==='expense'?'negative':''}">${money(t.amountCents)}</b></div>`).join('');
  return `<div class="fig-section-grid"><section class="fig-panel"><div class="fig-panel-head"><div><h3>Camadas de inteligência</h3><p>Três motores analíticos partilham o mesmo livro e a mesma linha temporal.</p></div><span class="fig-pill">${items.length} sinais</span></div><div class="fig-insights">${overviews.map(x=>`<article class="fig-insight"><div class="fig-insight-head"><h4>${esc(x.label)}</h4><span class="fig-pill">${x.count}</span></div><p>${esc(x.desc)}</p></article>`).join('')}</div><div class="fig-note">A leitura analítica identifica padrões e anomalias. A análise temporal estuda a sequência de recebimentos e vencimentos. As simulações testam alternativas sem criar lançamentos reais.</div></section><section class="fig-panel"><div class="fig-panel-head"><div><h3>Memória financeira e acontecimentos</h3><p>Eventos derivados do histórico, sem atribuir intenção nem causa que os registros não comprovam.</p></div></div>${top.length?`<div class="fig-event-list">${top.map(x=>`<div class="fig-event"><i class="fig-event-mark" style="--event-color:${x.level==='bad'?'#ff8995':x.level==='warn'?'#f3c879':x.level==='good'?'#70d9ae':'#8abaff'}"></i><span><strong>${esc(x.title)}</strong><small>${esc(x.detail)} · Fonte: ${esc(x.source)}</small></span><b>${x.value!==null&&x.value!==undefined?money(x.value):levelLabel(x.level)}</b></div>`).join('')}</div>`:'<div class="fig-empty">Ainda não há acontecimentos suficientes para criar uma memória financeira fundamentada.</div>'}</section><section class="fig-panel"><div class="fig-panel-head"><div><h3>Últimas movimentações relevantes</h3><p>Registros do livro preservados; transferências aparecem separadas de consumo.</p></div></div>${eventHtml?`<div class="fig-event-list">${eventHtml}</div>`:'<div class="fig-empty">Não há movimentações no intervalo recente.</div>'}</section><section class="fig-panel"><div class="fig-panel-head"><div><h3>Decisões e movimentos de maior impacto</h3><p>Maiores valores registrados recentemente; magnitude não determina, sozinha, se a decisão foi boa ou má.</p></div></div>${highImpactHtml?`<div class="fig-mini-list">${highImpactHtml}</div>`:'<div class="fig-empty">Ainda não há movimentações suficientes para comparar impacto.</div>'}</section><section class="fig-panel"><div class="fig-panel-head"><div><h3>Composição da renda</h3><p>Dependência por fonte, usando equivalência mensal e dados confirmados/cadastrados.</p></div></div>${model.patterns.length?`<div class="fig-mini-list">${model.patterns.map(x=>{const d=(rootData().incomeSources||[]).find(s=>s.id===x.id);const value=d&&typeof incomeMonthlyEquivalent==='function'?incomeMonthlyEquivalent(d):0;return `<div class="fig-mini-row"><span><strong>${esc(x.name)}</strong><small>${esc(x.frequency||'frequência não definida')} · ${x.records} recebimento(s) observado(s)</small></span><b>${value?money(value)+'/mês':'—'}</b></div>`;}).join('')}</div>`:'<div class="fig-empty">Sem fontes de renda cadastradas ou observações suficientes.</div>'}</section></div>`;
 }
 function simulationData(model,price,entry,n,offset,mode){
  const base=model.forecast||[],priceC=cents(price*100),entryC=Math.min(priceC,cents(entry*100)),count=Math.max(1,Math.min(48,Math.floor(n)||1)),start=Math.max(0,Math.min(11,Math.floor(offset)||0));
  const rows=base.slice(0,12).map(x=>({month:x.month,base:safeNum(x.balance),value:safeNum(x.balance)}));
  const installment=Math.ceil(Math.max(0,priceC-entryC)/count);
  if(mode==='cash'){if(rows[start])rows[start].value-=priceC;}
  else{if(rows[start])rows[start].value-=entryC;for(let i=1;i<=count;i++){if(rows[start+i])rows[start+i].value-=installment;}}
  const minRow=rows.reduce((m,x)=>x.value<m.value?x:m,rows[0]||{value:Infinity,month:null});
  const firstNegative=rows.find(x=>x.value<0);
  const coveredInstallments=mode==='installments'?Math.max(0,Math.min(count,rows.length-start-1)):0;
  const outsideInstallments=mode==='installments'?Math.max(0,count-coveredInstallments):0;
  const outsideAmountCents=outsideInstallments*installment;
  const min=Number.isFinite(minRow.value)?minRow.value:null;
  return {rows,min,minMonth:minRow.month,firstNegative,final:rows.at(-1)?.value??null,installment,priceC,entryC,count,start,mode,coveredInstallments,outsideInstallments,outsideAmountCents};
 }

 function renderSimulation(model){
  const sim=ui.sim,price=Math.max(0,safeNum(sim.price)),entry=Math.max(0,safeNum(sim.entry)),n=Math.max(1,Math.min(48,safeNum(sim.installments)||1)),offset=Math.max(0,Math.min(11,safeNum(sim.offset))),mode=sim.mode;
  const chosen=simulationData(model,price,entry,n,offset,mode);
  const nowCash=simulationData(model,price,entry,n,0,'cash');
  const waitCash=simulationData(model,price,entry,n,Math.min(1,Math.max(0,model.forecast.length-1)),'cash');
  const waitTwoCash=simulationData(model,price,entry,n,Math.min(2,Math.max(0,model.forecast.length-1)),'cash');
  const nowInstallments=simulationData(model,price,entry,n,0,'installments');
  const impact=chosen.final===null||model.forecast.at(-1)?.balance===undefined?null:chosen.final-model.forecast.at(-1).balance;
  const result=chosen.firstNegative?`A projeção cruza a zona negativa em ${fmtMonth(chosen.firstNegative.month)}.`:'A liquidez livre permanece não negativa no horizonte modelado.';
  const scenario=ui.scenarios;
  const optimistic=scenarioRows(model,scenario.optimisticIncome,scenario.optimisticExpense);
  const realistic=scenarioRows(model,0,0);
  const conservative=scenarioRows(model,scenario.conservativeIncome,scenario.conservativeExpense);
  const scenarios=[
   {name:'Otimista',rows:optimistic,desc:`Renda ${scenario.optimisticIncome>=0?'+':''}${scenario.optimisticIncome}% · despesas variáveis ${scenario.optimisticExpense>=0?'+':''}${scenario.optimisticExpense}%`,summary:scenarioSummary(optimistic)},
   {name:'Realista',rows:realistic,desc:'Motor atual sem ajuste adicional',summary:scenarioSummary(realistic)},
   {name:'Conservador',rows:conservative,desc:`Renda ${scenario.conservativeIncome>=0?'+':''}${scenario.conservativeIncome}% · despesas variáveis ${scenario.conservativeExpense>=0?'+':''}${scenario.conservativeExpense}%`,summary:scenarioSummary(conservative)}
  ];
  const scenarioRowsHtml=scenarios.map(s=>`<tr><td><strong>${s.name}</strong><small>${esc(s.desc)}</small></td><td>${s.summary.minimum===null?'—':money(s.summary.minimum)}${s.summary.minimumMonth?`<small>${esc(fmtMonth(s.summary.minimumMonth))}</small>`:''}</td><td>${s.summary.firstNegative?`<span class="negative">${esc(fmtMonth(s.summary.firstNegative.month))}</span>`:'Sem cruzamento negativo'}</td><td>${s.summary.end===null?'—':money(s.summary.end)}</td></tr>`).join('');
  const alternatives=[
   {name:'Comprar agora · à vista',data:nowCash,detail:'Preço integral no mês atual'},
   {name:'Comprar agora · parcelado',data:nowInstallments,detail:`${n} parcelas aproximadas, sem juros informados`},
   {name:'Aguardar 1 mês · à vista',data:waitCash,detail:'Preço integral no mês seguinte'},
   {name:'Aguardar 2 meses · à vista',data:waitTwoCash,detail:'Preço integral daqui a dois meses'},
   {name:'Trajetória escolhida',data:chosen,detail:`${mode==='cash'?'À vista':`${n} parcelas`} · ${offset===0?'agora':`em ${offset} mês(es)`}`}
  ];
  const alternativeHtml=alternatives.map(x=>`<tr><td><strong>${esc(x.name)}</strong><small>${esc(x.detail)}</small></td><td class="${x.data.min!==null&&x.data.min<0?'negative':'positive'}">${x.data.min===null?'—':money(x.data.min)}${x.data.minMonth?`<small>${esc(fmtMonth(x.data.minMonth))}</small>`:''}</td><td>${x.data.final===null?'—':money(x.data.final)}</td></tr>`).join('');
  const protectedDecision=money(model.reserved);
  return `<section class="fig-panel"><div class="fig-panel-head"><div><h3>Simulação de decisões de compra</h3><p>Teste preço, data e forma de pagamento sobre a trajetória projetada, sem tocar no livro financeiro.</p></div><span class="fig-pill">Simulação isolada</span></div>
  <form id="figSimulationForm" class="fig-sim-form">
   <label>Preço total estimado (R$)<input class="field" name="price" type="number" min="0" step="0.01" value="${esc(sim.price)}"></label>
   <label>Entrada (R$)<input class="field" name="entry" type="number" min="0" step="0.01" value="${esc(sim.entry)}"></label>
   <label>Forma de pagamento<select class="field" name="mode"><option value="cash" ${mode==='cash'?'selected':''}>À vista</option><option value="installments" ${mode==='installments'?'selected':''}>Parcelado</option></select></label>
   <label>Número de parcelas<input class="field" name="installments" type="number" min="1" max="48" step="1" value="${esc(sim.installments)}" ${mode==='cash'?'disabled':''}></label>
   <label>Mês da compra<select class="field" name="offset">${Array.from({length:Math.max(1,Math.min(12,model.forecast.length))},(_,i)=>`<option value="${i}" ${offset===i?'selected':''}>${i===0?'Agora':i===1?'Daqui a 1 mês':`Daqui a ${i} meses`} · ${esc(fmtMonth(model.forecast[i]?.month||thisMonth()))}</option>`).join('')}</select></label>
   <label><span>Proteção preservada</span><span class="field" style="display:flex;align-items:center">${protectedDecision}</span></label>
   <div class="fig-scenario-assumptions"><strong>Parâmetros dos cenários de sensibilidade</strong><span>São hipóteses ajustáveis, não probabilidades nem previsões garantidas.</span>
    <label>Otimista · variação da renda (%)<input class="field" name="optimisticIncome" type="number" min="-80" max="80" step="1" value="${esc(scenario.optimisticIncome)}"></label>
    <label>Otimista · variação das despesas variáveis (%)<input class="field" name="optimisticExpense" type="number" min="-80" max="80" step="1" value="${esc(scenario.optimisticExpense)}"></label>
    <label>Conservador · variação da renda (%)<input class="field" name="conservativeIncome" type="number" min="-80" max="80" step="1" value="${esc(scenario.conservativeIncome)}"></label>
    <label>Conservador · variação das despesas variáveis (%)<input class="field" name="conservativeExpense" type="number" min="-80" max="80" step="1" value="${esc(scenario.conservativeExpense)}"></label>
   </div>
   <button class="fig-btn primary" type="submit">Recalcular todos os cenários</button>
  </form>
  <div class="fig-sim-results">
   <div class="fig-sim-result"><small>Parcela aproximada</small><strong>${mode==='cash'?'—':money(chosen.installment)}</strong><em>${mode==='cash'?'Compra integral no mês escolhido':`${n} pagamentos estimados, sem juros ou taxas presumidos`}</em></div>
   <div class="fig-sim-result"><small>Menor liquidez livre</small><strong class="${chosen.min!==null&&chosen.min<0?'negative':'positive'}">${chosen.min===null?'—':money(chosen.min)}</strong><em>${esc(result)}</em></div>
   <div class="fig-sim-result"><small>Impacto no fim do horizonte</small><strong class="${impact!==null&&impact<0?'negative':'positive'}">${impact===null?'—':money(impact)}</strong><em>Impacto capturado dentro dos 12 meses projetados</em></div>
  </div>
  <div class="fig-section-grid"><section class="fig-panel"><div class="fig-panel-head"><div><h3>Três cenários de liquidez</h3><p>Comparação da trajetória inteira, mantendo compromissos conhecidos fixos.</p></div><span class="fig-pill">12 meses</span></div>${drawScenarioSvg(scenarios)}<div class="fig-legend"><span><i style="--legend-color:#70d9ae"></i>Otimista</span><span><i style="--legend-color:#b89cff"></i>Realista</span><span><i style="--legend-color:#ffb36b"></i>Conservador</span></div><div class="fig-note">Os ajustes incidem apenas sobre recebimentos projetados e despesas variáveis. Obrigações cadastradas permanecem iguais. A hipótese realista reproduz o motor atual, sem choque adicional.</div></section>
   <section class="fig-panel"><div class="fig-panel-head"><div><h3>Resumo comparável dos cenários</h3><p>Menor saldo livre, mês de risco e saldo final em cada trajetória.</p></div></div><div class="fig-table-wrap"><table class="fig-table"><thead><tr><th>Cenário</th><th>Mínimo</th><th>Risco</th><th>Final</th></tr></thead><tbody>${scenarioRowsHtml}</tbody></table></div></section>
  </div>
  <section class="fig-panel" style="margin-top:10px"><div class="fig-panel-head"><div><h3>Comparação de decisões e custo de adiar</h3><p>Compara quatro estratégias sobre o mesmo cenário-base; a escolha não é executada automaticamente.</p></div></div><div class="fig-table-wrap"><table class="fig-table"><thead><tr><th>Alternativa</th><th>Menor liquidez</th><th>Saldo final</th></tr></thead><tbody>${alternativeHtml}</tbody></table></div><div class="fig-mini-row" style="margin-top:10px"><span><strong>Diferença de liquidez mínima entre esperar um mês e comprar agora</strong><small>Indicador de folga financeira, não custo de oportunidade de investimento.</small></span><b class="${waitCash.min!==null&&nowCash.min!==null&&waitCash.min>=nowCash.min?'positive':'negative'}">${waitCash.min===null||nowCash.min===null?'—':money(waitCash.min-nowCash.min)}</b></div></section>
  <div class="fig-sim-results"><div class="fig-sim-result"><small>Entrada / pagamento imediato</small><strong>${mode==='cash'?money(chosen.priceC):money(chosen.entryC)}</strong><em>Débito aplicado no mês escolhido</em></div><div class="fig-sim-result"><small>Parcelas dentro do horizonte</small><strong>${chosen.coveredInstallments}</strong><em>${chosen.outsideInstallments} parcela(s) ficam após o horizonte de 12 meses</em></div><div class="fig-sim-result"><small>Compromisso além do horizonte</small><strong>${money(chosen.outsideAmountCents)}</strong><em>Não é somado ao saldo final de 12 meses</em></div></div>
  <div class="fig-note">Hipóteses da compra: no modo parcelado, a entrada ocorre no mês escolhido e a primeira parcela é descontada no mês seguinte; as parcelas são iguais e sem juros, taxas ou mudança de preço, salvo se o preço informado já incluir esses custos. Parcelas que excedem o horizonte de 12 meses são identificadas separadamente e não são escondidas. O calendário de faturas e a proteção de liquidez vêm dos dados existentes. Não simula limite de cartão, taxa real de juros, aprovação de crédito nem data de corte de fatura. Nenhuma movimentação, meta, orçamento ou saldo é alterado.</div></section>`;
 }

 function renderRoot(model){renderDistributed(model);}
 function savePresentation(){
  try{localStorage.setItem(storageKey,JSON.stringify({range:ui.range,view:ui.view,scenarios:ui.scenarios}));}catch(e){}
 }

 function render(){
  try{lastModel=buildModel();renderRoot(lastModel);}catch(e){console.error('Porquinho análise distribuída:',e);hostIds.forEach(id=>setHostMarkup(id,`<div class="fig-empty"><strong>A análise encontrou uma inconsistência de leitura.</strong> Os registos financeiros foram preservados. Verifique os dados e tente actualizar novamente.</div>`));}
 }
 const priorV14=window.PORQUINHO_V14||{};
 window.PORQUINHO_V14=Object.assign({},priorV14,{distributedAnalysis:{buildModel,render,version:'16.4'}});
 document.addEventListener('click',e=>{const button=e.target.closest('[data-fig-range]');if(!button)return;const value=button.dataset.figRange;if(!['6','12','24','36','all'].includes(value))return;ui.range=value;savePresentation();document.querySelectorAll('[data-fig-range]').forEach(item=>item.setAttribute('aria-pressed',String(item.dataset.figRange===value)));render();});
 setGraphMount();render();
 window.PORQUINHO_V16={installed:true,version:'16.4',buildModel,render,setExpanded};
})();
