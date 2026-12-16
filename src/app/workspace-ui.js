import { MODULES } from "./module-registry.js";
import { MODULE_CONTENT } from "./module-content-map.js";
import { getCardCycleStatements, analyseSeasonalSpending, inventoryExpiryReport } from "../domain/operations/reconciliation.js";

import { WORKSPACE_PANELS } from "./workspace-panels.js";
export { WORKSPACE_PANELS };

function getCollection(state, key) {
  if (key.startsWith("workspace.")) return state.financialWorkspace?.[key.slice(10)] ?? [];
  return state[key] ?? state.financialWorkspace?.[key] ?? [];
}

function money(cents) {
  return (Number(cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[char]);
}

function displayValue(record, field) {
  const value = record[field.key];
  if (value === undefined || value === null || value === "") return "";
  if (field.type === "money") return money(value);
  if (field.type === "checkbox") return value ? "Sim" : "Não";
  if (field.type === "multiselect" && field.options) {
    const selected = Array.isArray(value) ? value : [];
    return selected.map(item => field.options.find(option => option[0] === item)?.[1] ?? item).join(", ");
  }
  if (field.type === "select" && field.options) return field.options.find(option => option[0] === value)?.[1] ?? value;
  return String(value);
}

function renderEditorField(field, record = {}) {
  const value = record[field.key] ?? "";
  const required = field.required ? " required" : "";
  const id = "ws-" + field.key;
  let control = "";
  if (field.type === "select") {
    control = '<select id="' + id + '" name="' + field.key + '"' + required + '>' +
      '<option value="">Seleccionar</option>' +
      (field.options ?? []).map(option => '<option value="' + esc(option[0]) + '"' +
        (String(value) === String(option[0]) ? " selected" : "") + ">" + esc(option[1]) + "</option>").join("") +
      "</select>";
  } else if (field.type === "checkbox") {
    control = '<input id="' + id + '" name="' + field.key + '" type="checkbox" value="true"' +
      (value ? " checked" : "") + ">";
  } else if (field.type === "textarea") {
    control = '<textarea id="' + id + '" name="' + field.key + '" rows="3"' + required + ">" + esc(value) + "</textarea>";
  } else {
    const inputType = field.type === "money" ? "number" :
      (["date","month","number"].includes(field.type) ? field.type : "text");
    let inputValue = value;
    if (field.type === "money") inputValue = value === "" ? "" : (Number(value) / 100).toFixed(2);
    control = '<input id="' + id + '" name="' + field.key + '" type="' + inputType + '"' +
      (field.type === "money" ? ' inputmode="decimal" min="0" step="0.01"' :
        field.type === "number" ? ' step="any"' : "") +
      ' value="' + esc(inputValue) + '"' + required + ">";
  }
  return '<label class="workspace-field" for="' + id + '">' + esc(field.label) + control + "</label>";
}

function renderPanel(state, spec) {
  const items = getCollection(state, spec.collection);
  const safeItems = Array.isArray(items) ? items : [];
  const collection = esc("workspace." + spec.collection);
  const rows = safeItems.map(record => {
    const recordId = record.id ?? "";
    const mainField = spec.fields.find(field => ["name","title","course","company","service","provider"].includes(field.key)) ?? spec.fields[0];
    const title = displayValue(record, mainField) || "Registo sem título";
    const details = spec.fields.filter(field => field.key !== mainField.key)
      .map(field => displayValue(record, field) ? '<span><b>' + esc(field.label) + ':</b> ' + esc(displayValue(record, field)) + "</span>" : "")
      .filter(Boolean).slice(0,4).join("");
    const utilityPaymentAction = spec.collection === "utilityBills" && record.status !== "rolled-over"
      ? '<button type="button" class="secondary-button" data-utility-pay="' + esc(recordId) + '">Registar pagamento</button>' : "";
    const controls = recordId
      ? '<div class="workspace-record-actions">' + utilityPaymentAction + '<button type="button" class="secondary-button" data-workspace-edit="' + collection + '" data-record-id="' + esc(recordId) + '">Editar</button><button type="button" class="danger-button" data-workspace-delete="' + collection + '" data-record-id="' + esc(recordId) + '">Excluir</button></div>'
      : '<small class="workspace-legacy-note">Registo importado sem ID: edição protegida até à reconciliação.</small>';
    return '<article class="workspace-record"><div class="workspace-record-top"><strong>' + esc(title) + "</strong>" + controls + '</div><div class="workspace-record-details">' + details + "</div></article>";
  }).join("");
  return '<section class="workspace-card" data-workspace-collection="' + collection + '">' +
    '<header class="workspace-card-head"><div><p class="eyebrow">ÁREA OPERACIONAL</p><h2>' + esc(spec.title) + '</h2><p>' + esc(spec.description) + '</p></div>' +
    '<span class="workspace-count">' + safeItems.length + '</span></header>' +
    '<div class="workspace-card-toolbar"><span>' + safeItems.length + (safeItems.length === 1 ? " registo" : " registos") + '</span><button type="button" class="primary-button" data-workspace-add="' + collection + '">+ Adicionar</button></div>' +
    '<div class="workspace-record-list">' + (rows || '<div class="workspace-empty"><strong>Esta área está pronta para uso.</strong><span>Adicione o primeiro registo para começar a acompanhar estes dados.</span></div>') + '</div></section>';
}


function renderIntelligenceAnalyticsTool(state, month) {
  const all=(state.transactions??[]).filter(tx=>tx.status==="confirmed"&&tx.type==="expense"&&/^\d{4}-\d{2}-\d{2}$/.test(tx.date));
  const reference=/^\d{4}-\d{2}$/.test(month)?month:new Date().toISOString().slice(0,7);
  const monthExpenses=all.filter(tx=>tx.date.startsWith(reference));
  const total=items=>items.reduce((sum,tx)=>sum+tx.amountCents,0);
  const previousDate=new Date(reference+"-01T00:00:00.000Z");previousDate.setUTCMonth(previousDate.getUTCMonth()-1);
  const previous=previousDate.toISOString().slice(0,7);
  const previousTotal=total(all.filter(tx=>tx.date.startsWith(previous)));
  const currentTotal=total(monthExpenses);
  const variation=previousTotal>0?((currentTotal-previousTotal)/previousTotal)*100:null;
  const threshold=Number(state.financialWorkspace?.alertRules?.smallExpenseCents??2500);
  const cutoff=new Date();cutoff.setUTCDate(cutoff.getUTCDate()-30);
  const cutoffKey=cutoff.toISOString().slice(0,10);
  const small=all.filter(tx=>tx.date>=cutoffKey&&tx.amountCents<=threshold);
  const categories=new Map();
  for(const tx of monthExpenses){const key=tx.categoryId||"Sem categoria";categories.set(key,(categories.get(key)||0)+tx.amountCents);}
  const ranking=[...categories.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6);
  const categoryRows=ranking.map(([name,value],index)=>'<tr><td>'+(index+1)+'. '+esc(name)+'</td><td class="right">'+money(value)+'</td><td class="right">'+(currentTotal?Math.round(value/currentTotal*100):0)+'%</td></tr>').join("");
  const weeks=[];
  for(let start=1;start<=31;start+=7){const end=Math.min(31,start+6);const rows=monthExpenses.filter(tx=>{const day=Number(tx.date.slice(8,10));return day>=start&&day<=end;});if(rows.length)weeks.push({label:String(start).padStart(2,"0")+"–"+String(end).padStart(2,"0"),count:rows.length,value:total(rows)});}
  const weekRows=weeks.map(row=>'<tr><td>'+row.label+'</td><td class="right">'+row.count+'</td><td class="right">'+money(row.value)+'</td></tr>').join("");
  const trend=[];
  for(let offset=5;offset>=0;offset--){const date=new Date(reference+"-01T00:00:00.000Z");date.setUTCMonth(date.getUTCMonth()-offset);const key=date.toISOString().slice(0,7);trend.push({month:key,value:total(all.filter(tx=>tx.date.startsWith(key)))});}
  const trendRows=trend.map(row=>'<tr><td>'+row.month+'</td><td class="right">'+money(row.value)+'</td></tr>').join("");
  return '<section class="workspace-card workspace-calculator"><header class="workspace-card-head"><div><p class="eyebrow">LEITURA DOS GASTOS</p><h2>Indicadores e padrões de consumo</h2><p>Somente despesas confirmadas entram nesta análise. Transferências, previsões e compras ainda não confirmadas ficam de fora.</p></div></header><div class="workspace-result-metrics"><span>Despesas do mês <b>'+money(currentTotal)+'</b></span><span>Ticket médio <b>'+money(monthExpenses.length?Math.round(currentTotal/monthExpenses.length):0)+'</b></span><span>Pequenos gastos · 30 dias <b>'+money(total(small))+'</b></span><span>Quantidade de pequenos gastos <b>'+small.length+'</b></span></div><div class="workspace-form-grid"><section><h3>Variação do custo acompanhado</h3><p>'+ (variation===null?'Sem mês anterior comparável.':(variation>0?'+':'')+variation.toFixed(1).replace(".",",")+'% em relação a '+previous)+'</p><small>Referência seleccionada: '+esc(reference)+'</small></section><section><h3>Ranking de categorias</h3><div class="table-wrap"><table><thead><tr><th>Categoria</th><th class="right">Total</th><th class="right">Peso</th></tr></thead><tbody>'+(categoryRows||'<tr><td colspan="3">Sem despesas confirmadas.</td></tr>')+'</tbody></table></div></section><section><h3>Resumo semanal · blocos de 7 dias</h3><div class="table-wrap"><table><thead><tr><th>Dias</th><th class="right">Movimentos</th><th class="right">Total</th></tr></thead><tbody>'+(weekRows||'<tr><td colspan="3">Sem actividade neste mês.</td></tr>')+'</tbody></table></div></section><section><h3>Evolução das despesas · 6 meses</h3><div class="table-wrap"><table><thead><tr><th>Mês</th><th class="right">Despesas</th></tr></thead><tbody>'+trendRows+'</tbody></table></div></section></div></section>';
}

function renderForecastTool(state) {
  const tx = (state.transactions ?? []).filter(item => item.status === "confirmed" && item.type !== "transfer");
  const now = new Date();
  const monthKey = now.toISOString().slice(0,7);
  const income = tx.filter(item => item.type === "income").reduce((sum,item) => sum + item.amountCents,0);
  const expense = tx.filter(item => item.type === "expense").reduce((sum,item) => sum + item.amountCents,0);
  return '<section class="workspace-card workspace-calculator"><header class="workspace-card-head"><div><p class="eyebrow">SIMULAÇÃO DINÂMICA</p><h2>Previsão e teste de resistência</h2><p>Parta das movimentações confirmadas e aplique hipóteses sem gravar alterações no saldo.</p></div></header>' +
    '<div class="workspace-form-grid"><label class="workspace-field">Horizonte<select id="forecast-horizon"><option value="3">3 meses</option><option value="6" selected>6 meses</option><option value="12">12 meses</option></select></label>' +
    '<label class="workspace-field">Cenário<select id="forecast-scenario"><option value="conservative">Conservador</option><option value="moderate" selected>Moderado</option><option value="optimistic">Optimista</option></select></label>' +
    '<label class="workspace-field">Variação de rendimento (%)<input id="forecast-income" type="number" value="0" step="any"></label>' +
    '<label class="workspace-field">Variação de despesas (%)<input id="forecast-expense" type="number" value="0" step="any"></label></div>' +
    '<div class="workspace-calculator-source"><span>Receitas confirmadas desde o início do mês: <b>' + money(income) + '</b></span><span>Despesas confirmadas desde o início do mês: <b>' + money(expense) + '</b></span><span>Referência: ' + esc(monthKey) + '</span></div>' +
    '<button type="button" class="primary-button" data-calculate-forecast>Calcular trajectória</button><div id="forecast-result" class="workspace-result" aria-live="polite"><span>Seleccione as premissas e execute a simulação.</span></div></section>';
}

function renderBudgetTool(state, month) {
  const budgets = state.budgets ?? [];
  const tx = state.transactions ?? [];
  const rows = budgets.map(budget => {
    const spent = tx.filter(item => item.type === "expense" && item.status === "confirmed" &&
      item.categoryId === budget.categoryId && String(item.date || "").startsWith(budget.month || month))
      .reduce((sum,item) => sum + item.amountCents,0);
    const limit = Number(budget.limitCents || 0);
    const ratio = limit > 0 ? Math.min(100, Math.round(spent / limit * 100)) : 0;
    const remaining = limit - spent;
    return '<article class="budget-meter"><div><strong>' + esc(budget.name || budget.categoryId || "Orçamento") + '</strong><b>' + money(spent) + ' / ' + money(limit) + '</b></div><div class="budget-track"><span style="width:' + ratio + '%" class="' + (remaining < 0 ? "over" : "") + '"></span></div><small>' + (remaining >= 0 ? "Restante: " + money(remaining) : "Excedido em " + money(Math.abs(remaining))) + '</small></article>';
  }).join("");
  return '<section class="workspace-card"><header class="workspace-card-head"><div><p class="eyebrow">CONTROLO DO MÊS</p><h2>Planeado versus realizado</h2><p>O consumo é calculado a partir das despesas confirmadas no livro universal.</p></div><span class="workspace-count">' + budgets.length + '</span></header>' +
    (rows ? '<div class="budget-meter-list">' + rows + '</div>' : '<div class="workspace-empty"><strong>Nenhum limite definido.</strong><span>Crie um orçamento por categoria para acompanhar o consumo.</span></div>') +
    '<button type="button" class="primary-button" data-add="budget">+ Criar orçamento</button></section>';
}


function renderRecurringBatchTool() {
 const today = new Date().toISOString().slice(0,10);
 return '<section class="workspace-card workspace-calculator"><header class="workspace-card-head"><div><p class="eyebrow">GERAÇÃO DE OCORRÊNCIAS</p><h2>Regularizar recorrências vencidas</h2><p>Gera todos os períodos em falta até à data escolhida. Os movimentos ficam pendentes e não alteram o saldo antes da confirmação.</p></div></header><label class="workspace-field">Gerar até <input id="recurrence-through-date" type="date" value="' + today + '"></label><button type="button" class="primary-button" data-generate-due-recurrences>Gerar períodos devidos</button><div id="recurrence-generation-result" class="workspace-result" aria-live="polite"></div></section>';
}

function renderDebtAmortizationTool(state) {
  const debts=(state.financialWorkspace?.liabilities??[]).filter(item=>Number(item.balanceCents)>0);
  const total=debts.reduce((sum,item)=>sum+Number(item.balanceCents||0),0);
  return '<section class="workspace-card workspace-calculator"><header class="workspace-card-head"><div><p class="eyebrow">PLANO DE AMORTIZAÇÃO</p><h2>Avalanche versus bola de neve</h2><p>Simule a ordem de quitação sem alterar saldos, registar pagamentos ou presumir taxas que não foram informadas.</p></div></header><div class="workspace-calculator-source"><span>Dívidas activas: <b>'+debts.length+'</b></span><span>Saldo total: <b>'+money(total)+'</b></span></div><div class="workspace-form-grid"><label class="workspace-field">Valor extra mensal (R$)<input id="debt-extra-payment" type="number" min="0" step="0.01" value="0"></label><label class="workspace-field">Estratégia<select id="debt-strategy"><option value="avalanche">Avalanche · maior juro primeiro</option><option value="snowball">Bola de neve · menor saldo primeiro</option></select></label></div><button type="button" class="primary-button" data-simulate-debt>Simular amortização</button><div id="debt-simulation-result" class="workspace-result" aria-live="polite"><span>Adicione as dívidas e execute a simulação.</span></div></section>';
}

function renderStockOperationsTool(state) {
 const grouped = new Map();
 for (const row of state.financialWorkspace.productStock ?? []) {
  if(row.status==="reversed")continue;
  const current = grouped.get(row.productId) ?? {name:row.productName,quantity:0,minimum:row.minimumQuantity??0,unit:row.unit??""};
  current.quantity += Number(row.quantityDelta??0);
  current.minimum = Number(row.minimumQuantity??current.minimum);
  grouped.set(row.productId,current);
 }
 const rows = [...grouped.values()].map(item => '<div class="budget-meter"><div><strong>' + esc(item.name) + '</strong><b>' + item.quantity + ' ' + esc(item.unit) + '</b></div><small>' + (item.quantity <= item.minimum ? 'Repor agora' : 'Stock disponível') + ' · mínimo ' + item.minimum + '</small></div>').join("");
 return '<section class="workspace-card workspace-calculator"><header class="workspace-card-head"><div><p class="eyebrow">MOVIMENTAÇÃO DE STOCK</p><h2>Abastecimento e consumo</h2><p>Compras de reposição geram despesa no livro e histórico de preços. O consumo reduz a quantidade sem criar despesa fictícia.</p></div></header>' + (rows ? '<div class="budget-meter-list">' + rows + '</div>' : '<div class="workspace-empty"><strong>Stock ainda não registado.</strong><span>Registe a primeira entrada de produtos.</span></div>') + '<button type="button" class="primary-button" data-stock-purchase>Registar abastecimento</button><button type="button" class="secondary-button" data-stock-consumption>Registar consumo</button></section>';
}
function renderReconciliationTools(state,moduleId,month){
 const ws=state.financialWorkspace??{};
 if(moduleId==="intelligence"){
  const report=analyseSeasonalSpending(state.transactions??[],{throughMonth:month,months:36});
  const rows=report.seasonality.filter(item=>item.samples>0).map(item=>'<div class="budget-meter"><div><strong>'+new Date(Date.UTC(2020,item.monthNumber-1,1)).toLocaleDateString("pt-BR",{month:"long",timeZone:"UTC"})+'</strong><b>'+money(item.meanCents)+'</b></div><small>'+item.samples+' ano(s) · '+(item.lower95Cents===null?"intervalo indisponível":money(item.lower95Cents)+" a "+money(item.upper95Cents))+'</small></div>').join("");
  return '<section class="workspace-card workspace-calculator"><header class="workspace-card-head"><div><p class="eyebrow">SAZONALIDADE · 36 MESES</p><h2>Padrões anuais de despesa</h2><p>Médias por mês do calendário. Intervalos aproximados de 95%, apenas descritivos; três observações por mês são o mínimo para exibição.</p></div><span class="workspace-count">'+report.observations+'</span></header>'+(rows?'<div class="budget-meter-list">'+rows+'</div>':'<div class="workspace-empty"><strong>Histórico insuficiente.</strong><span>São necessários registos confirmados ao longo do tempo. Não serão fabricadas tendências.</span></div>')+'<p class="muted">Confiabilidade actual: '+esc(report.confidence)+' · '+esc(report.method)+'</p></section>';
 }
 if(moduleId==="credit-assets"){
  const cards=(state.creditCards??[]).map(card=>{
   const statements=getCardCycleStatements(card,state.transactions??[]);
   const rows=statements.slice(-4).reverse().map(item=>'<div class="budget-meter"><div><strong>Fecho '+esc(item.closingDate)+'</strong><b>'+money(item.remainingCents)+'</b></div><small>Vencimento '+esc(item.dueDate)+' · Compras '+money(item.purchasesCents)+' · Encargos '+money(item.chargesCents)+' · Pago '+money(item.paidCents)+'</small></div>').join("");
   return '<article class="workspace-record"><div class="workspace-record-top"><strong>'+esc(card.name)+'</strong><button type="button" class="secondary-button" data-apply-card-charges="'+esc(card.id)+'">Calcular encargos até hoje</button></div><div class="workspace-record-details"><span>Rotativo: '+Number(card.revolvingMonthlyPercent??0)+'% ao mês · Multa: '+money(card.lateFeeCents??0)+'</span></div>'+(rows||'<p class="muted">Ainda não há facturas com compras confirmadas.</p>')+'</article>';
  }).join("");
  return '<section class="workspace-card workspace-calculator"><header class="workspace-card-head"><div><p class="eyebrow">RECONCILIAÇÃO DE FACTURAS</p><h2>Ciclos, pagamentos e encargos</h2><p>Os pagamentos são alocados por ciclo; juros e multas só são lançados quando solicitados e ficam identificados no livro.</p></div></header>'+(cards||'<div class="workspace-empty">Cadastre um cartão para acompanhar facturas.</div>')+'</section>';
 }
 if(moduleId==="commitments"){
  const bills=(ws.utilityBills??[]).filter(item=>item.dueDate&&item.dueDate<new Date().toISOString().slice(0,10)&&item.status!=="paid"&&!item.rolledOverTo).length;
  const readings=(ws.meterReadings??[]).slice(-6).reverse().map(item=>'<div class="budget-meter"><div><strong>'+esc(item.utility)+' · '+esc(item.meterId??"contador")+'</strong><b>'+esc(item.readingValue??item.currentReading??"")+' '+esc(item.unit??"")+'</b></div><small>'+esc(item.readingDate??item.readAt??"")+' · Consumo: '+esc(item.consumption??"não calculado")+'</small></div>').join("");
  return '<section class="workspace-card workspace-calculator"><header class="workspace-card-head"><div><p class="eyebrow">CONTADORES E CICLOS</p><h2>Leituras e reconciliação de consumo</h2><p>Leituras sucessivas calculam consumo; a factura pode ser comparada com a leitura e com a estimativa tarifária.</p></div></header><div class="workspace-record-actions"><button type="button" class="primary-button" data-record-meter>Registar leitura</button><button type="button" class="secondary-button" data-rollover-bills>Transportar contas vencidas ('+bills+')</button></div>'+(readings||'<p class="muted">Nenhuma leitura registada.</p>')+'<div id="meter-action-result" class="workspace-result" aria-live="polite"></div></section>';
 }
 if(moduleId==="shopping"){
  const today=new Date().toISOString().slice(0,10);
  const expiry=inventoryExpiryReport(ws.inventoryBatches??[],today,30);
  const rows=expiry.slice(0,12).map(item=>'<div class="budget-meter"><div><strong>'+esc(item.productName)+' · '+esc(item.batchCode)+'</strong><b>'+Number(item.quantityRemaining)+' '+esc(item.unit)+'</b></div><small>Validade '+esc(item.expiryDate)+' · '+esc(item.expiryState)+'</small></div>').join("");
  return '<section class="workspace-card workspace-calculator"><header class="workspace-card-head"><div><p class="eyebrow">INVENTÁRIO POR LOTE</p><h2>Validades e consumo FEFO</h2><p>As saídas consomem primeiro os lotes válidos com vencimento mais próximo. Lotes expirados não são seleccionados.</p></div><span class="workspace-count">'+(ws.inventoryBatches??[]).length+'</span></header><div class="workspace-record-actions"><button type="button" class="primary-button" data-receive-batch>Receber lote</button><button type="button" class="secondary-button" data-consume-batch>Consumir stock</button></div>'+(rows||'<p class="muted">Nenhum lote cadastrado ou próximo da validade.</p>')+'</section>';
 }
 if(moduleId==="cashflow"){
  const rows=(state.transactions??[]).filter(tx=>tx.status==="confirmed").slice(-12).reverse().map(tx=>'<article class="workspace-record"><div class="workspace-record-top"><strong>'+esc(tx.description||tx.id)+'</strong><button type="button" class="danger-button" data-reverse-transaction="'+esc(tx.id)+'">Reverter</button></div><div class="workspace-record-details"><span>'+esc(tx.date)+' · '+esc(tx.type)+' · '+money(tx.amountCents)+'</span></div></article>').join("");
  return '<section class="workspace-card workspace-calculator"><header class="workspace-card-head"><div><p class="eyebrow">AUDITORIA DO LIVRO</p><h2>Reversão rastreável</h2><p>Movimentações confirmadas podem ser anuladas com motivo obrigatório; o registo original e a trilha de auditoria permanecem preservados.</p></div></header>'+(rows||'<p class="muted">Nenhuma movimentação confirmada.</p>')+'</section>';
 }
 return "";
}

export function renderWorkspace(state, moduleId, month) {
  if (!MODULES.some(module => module.id === moduleId)) return "";
  const definitions = MODULE_CONTENT[moduleId];
  const panels = WORKSPACE_PANELS[moduleId] ?? [];
  const groups = new Map((definitions?.sections ?? []).map(([title, description]) => [title, { description, panels: [] }]));
  for (const spec of panels) {
    const title = spec.group || "Ferramentas complementares";
    if (!groups.has(title)) groups.set(title, { description: "Registos e ferramentas de apoio deste módulo.", panels: [] });
    groups.get(title).panels.push(spec);
  }
  const groupedMarkup = [...groups.entries()].filter(([, group]) => group.panels.length).map(([title, group]) =>
    '<section class="workspace-group" data-workspace-group="' + esc(title) + '">' +
      '<header class="workspace-group-heading"><div><p class="eyebrow">SECÇÃO OPERACIONAL</p><h3>' + esc(title) + '</h3><p>' + esc(group.description) + '</p></div>' +
      '<span class="workspace-group-count">' + group.panels.length + '</span></header>' +
      '<div class="workspace-panel-grid">' + group.panels.map(spec => renderPanel(state, spec)).join("") + '</div></section>'
  ).join("");
  const extra = moduleId === "intelligence" ? renderIntelligenceAnalyticsTool(state, month) + renderForecastTool(state) + renderReconciliationTools(state,moduleId,month) :
    moduleId === "budget" ? renderBudgetTool(state, month) :
    moduleId === "routines" ? renderRecurringBatchTool() :
    moduleId === "shopping" ? renderStockOperationsTool(state) + renderReconciliationTools(state,moduleId,month) :
    moduleId === "credit-assets" ? renderDebtAmortizationTool(state) + renderReconciliationTools(state,moduleId,month) :
    ["commitments","shopping","cashflow"].includes(moduleId) ? renderReconciliationTools(state,moduleId,month) : "";
  const description = definitions?.description ?? "Ferramentas operacionais e registos deste módulo.";
  return '<section class="workspace-area" data-operational-module="' + esc(moduleId) + '">' +
    '<header class="workspace-area-heading"><div><p class="eyebrow">CENTRO DE OPERAÇÕES</p><h2>Ferramentas e registos</h2><p>' + esc(description) + '</p></div>' +
    '<span class="workspace-count">' + panels.length + ' áreas</span></header>' +
    (extra || "") + '<div class="workspace-groups">' + groupedMarkup + '</div></section>';
}

export function getWorkspacePanel(collection) {
  const key = collection.startsWith("workspace.") ? collection.slice(10) : collection;
  for (const panels of Object.values(WORKSPACE_PANELS)) {
    const match = panels.find(panel => panel.collection === key);
    if (match) return match;
  }
  return null;
}

export function getWorkspaceItems(state, collection) {
  const value = getCollection(state, collection);
  return Array.isArray(value) ? value : [];
}
