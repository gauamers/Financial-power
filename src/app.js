import { formatMoney, toCents } from "./domain/money.js";
import { createTransaction, calculateBalances, summarize } from "./domain/ledger.js";
import { loadState, saveState, exportBackup } from "./infrastructure/storage.js";
import { createEmptyState } from "./domain/financial-state.js";

const loaded = loadState();
let recoveryBlocked = loaded.status === "recovery-required";
let state = loaded.state ?? createEmptyState();
let activeModule = "resumo";
let month = new Date().toISOString().slice(0, 7);
const $ = (s, root = document) => root.querySelector(s);
const view = $("#view");
const titles = {
  resumo: ["Resumo", "Uma leitura clara da sua situação financeira."],
  inteligencia: ["Inteligência", "Indicadores calculados a partir de movimentações confirmadas."],
  fluxo: ["Fluxo", "O livro de movimentações, sem duplicar transferências."],
  entradas: ["Entradas", "Receitas previstas e recebidas, sem antecipar saldo."],
  plano: ["Plano", "Organize contas, reservas e metas com cobertura real."],
  rotinas: ["Rotinas", "Ferramentas de manutenção e integridade dos seus dados."]
};
const money = n => formatMoney(n);
const balances = () => calculateBalances(state.accounts, state.transactions);
const save = () => { if (recoveryBlocked) throw new Error("Gravação bloqueada enquanto a recuperação não for concluída."); try { saveState(state); $("#storage-status").textContent = "Salvo neste dispositivo"; } catch (e) { alert(e.message); } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
function card(label, value, note = "") { return `<article class="metric-card"><span>${label}</span><strong>${value}</strong><small>${note}</small></article>`; }
function render() {
  if (recoveryBlocked) {
    $("#page-title").textContent = "Recuperação necessária";
    $("#page-subtitle").textContent = "Os dados guardados não passaram na validação. O original foi preservado.";
    view.innerHTML = `<section class="panel"><h2>Não foi possível carregar os dados</h2><p class="muted">${esc(loaded.warning ?? "Falha de integridade.")}</p><p>O sistema bloqueou gravações para evitar substituir o conteúdo original. A recuperação e a importação validada serão disponibilizadas pela Administração.</p></section>`;
    return;
  }
  const [title, subtitle] = titles[activeModule];
  $("#page-title").textContent = title; $("#page-subtitle").textContent = subtitle;
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.module === activeModule));
  const totals = summarize(state.transactions, month);
  totals.net = totals.income - totals.expense;
  const bal = balances();
  const totalBalance = Object.values(bal).reduce((a,b) => a+b, 0);
  if (activeModule === "resumo") {
    view.innerHTML = `<div class="metrics">${card("SALDO CONFIRMADO", money(totalBalance), "Não inclui previsões pendentes")}${card("ENTRADAS DO MÊS", money(totals.income), "Receitas confirmadas")}${card("SAÍDAS DO MÊS", money(totals.expense), "Despesas confirmadas")}${card("RESULTADO DO MÊS", money(totals.net), "Entradas menos saídas")}</div><div class="panel-grid"><section class="panel"><div class="panel-head"><h2>Contas</h2><span class="muted">Posição actual</span></div>${state.accounts.map(a => `<div class="account-row"><span>${esc(a.name)}</span><b>${money(bal[a.id] ?? 0)}</b></div>`).join("")}</section><section class="panel"><div class="panel-head"><h2>Movimentações recentes</h2><button class="text-button" data-go="fluxo">Ver livro</button></div>${transactionRows(state.transactions.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5))}</section></div>`;
  } else if (activeModule === "fluxo") {
    view.innerHTML = `<section class="panel"><div class="panel-head"><div><h2>Livro financeiro</h2><p class="muted">Transferências movimentam contas, mas não são receitas nem despesas.</p></div><button class="primary-button" id="new-transaction">+ Nova movimentação</button></div><div class="table-wrap"><table><thead><tr><th>Data</th><th>Descrição</th><th>Tipo</th><th>Estado</th><th class="right">Valor</th></tr></thead><tbody>${transactionRows(state.transactions.slice().sort((a,b)=>b.date.localeCompare(a.date)))}</tbody></table></div></section>`;
  } else if (activeModule === "entradas") {
    const incomes = state.transactions.filter(t => t.type === "income").sort((a,b)=>b.date.localeCompare(a.date));
    view.innerHTML = `<section class="panel"><div class="panel-head"><div><h2>Receitas</h2><p class="muted">Previsões pendentes não entram no saldo confirmado.</p></div><button class="primary-button" id="new-income">+ Registar entrada</button></div>${transactionRows(incomes)}</section>`;
  } else if (activeModule === "inteligencia") {
    const pending = state.transactions.filter(t => t.status === "pending");
    const count = state.transactions.filter(t => t.status === "confirmed").length;
    view.innerHTML = `<div class="metrics">${card("TAXA DE CONFIRMAÇÃO", state.transactions.length ? Math.round(count/state.transactions.length*100)+"%" : "—", "Movimentações confirmadas")}${card("PENDÊNCIAS", String(pending.length), "Não alteram o saldo")}${card("CONTAS", String(state.accounts.length), "Fontes de saldo")}${card("INTEGRIDADE", "Verificável", "Validação antes de persistir")}</div><section class="panel"><h2>Leitura do período</h2><p class="muted">Resultado líquido: <b>${money(totals.net)}</b>. O cálculo exclui transferências internas, lançamentos cancelados e previsões.</p></section>`;
  } else if (activeModule === "plano") {
    view.innerHTML = `<section class="panel"><div class="panel-head"><div><h2>Contas e reservas</h2><p class="muted">A estrutura de contas é explícita. Reservas serão representadas como alocação, nunca como dinheiro criado.</p></div><button class="primary-button" id="new-account">+ Nova conta</button></div>${state.accounts.map(a=>`<div class="account-row"><span>${esc(a.name)} <small class="muted">· ${esc(a.type)}</small></span><b>${money(bal[a.id] ?? 0)}</b></div>`).join("")}</section>`;
  } else {
    view.innerHTML = `<div class="panel-grid"><section class="panel"><h2>Backup</h2><p class="muted">Exporte uma cópia JSON dos dados guardados neste dispositivo.</p><button class="primary-button" id="backup">Exportar backup</button></section><section class="panel"><h2>Disciplina financeira</h2><p class="muted">Define o rigor das análises, sem alterar movimentações.</p><select id="discipline"><option value="flexible">Flexível</option><option value="balanced">Equilibrado</option><option value="strict">Rigoroso</option><option value="austerity">Austeridade</option></select></section></div><section class="panel"><h2>Integridade</h2><p>Os dados são validados antes de cada gravação. Erros estruturais interrompem a gravação em vez de apagar ou corrigir informação silenciosamente.</p></section>`;
    $("#discipline").value = state.settings.discipline;
  }
  $("#new-transaction")?.addEventListener("click", () => openTransaction());
  $("#new-income")?.addEventListener("click", () => openTransaction("income"));
  $("#new-account")?.addEventListener("click", openAccount);
  $("#backup")?.addEventListener("click", () => { const url = URL.createObjectURL(exportBackup(state)); const a = document.createElement("a"); a.href=url; a.download="financial-power-backup.json"; a.click(); URL.revokeObjectURL(url); });
  $("#discipline")?.addEventListener("change", e => { state.settings.discipline=e.target.value; save(); });
  view.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.go)));
}
function transactionRows(items) {
  if (!items.length) return '<p class="empty-state">Nenhuma movimentação registada neste período.</p>';
  return items.map(t=>`<div class="transaction-row"><span class="date">${t.date}</span><span class="description">${esc(t.description || "Sem descrição")}</span><span class="type-tag ${t.type}">${t.type==="income"?"Entrada":t.type==="expense"?"Saída":"Transferência"}</span><span class="state-tag">${t.status==="confirmed"?"Confirmada":t.status==="pending"?"Pendente":"Cancelada"}</span><b class="amount ${t.type}">${t.type==="expense"?"−":t.type==="income"?"+":""}${money(t.amountCents)}</b></div>`).join("");
}
function openTransaction(forceType) {
  const options = state.accounts.map(a=>`<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("");
  view.insertAdjacentHTML("afterbegin", `<div class="modal-backdrop" id="modal"><form class="dialog" id="transaction-form"><div class="panel-head"><h2>Nova movimentação</h2><button type="button" class="icon-button" id="close-modal">×</button></div><label>Tipo<select name="type"><option value="expense">Despesa</option><option value="income">Receita</option><option value="transfer">Transferência</option></select></label><label>Descrição<input name="description" maxlength="180" required placeholder="Ex.: Mercado, salário..."></label><label>Valor (R$)<input name="amount" inputmode="decimal" required placeholder="0,00"></label><label>Data<input name="date" type="date" required value="${new Date().toISOString().slice(0,10)}"></label><label>Conta de origem<select name="accountId">${options}</select></label><label id="destination-wrap" hidden>Conta de destino<select name="destinationAccountId">${options}</select></label><label>Estado<select name="status"><option value="confirmed">Confirmada</option><option value="pending">Pendente</option></select></label><p class="form-error" id="form-error"></p><button class="primary-button block" type="submit">Guardar movimentação</button></form></div>`);
  const form=$("#transaction-form"); const type=form.elements.type; if(forceType) type.value=forceType;
  type.addEventListener("change",()=>$("#destination-wrap").hidden=type.value!=="transfer");
  $("#close-modal").addEventListener("click",()=>$("#modal").remove());
  form.addEventListener("submit",e=>{e.preventDefault();try{const d=new FormData(form);const tx=createTransaction({type:d.get("type"),description:d.get("description"),amountCents:toCents(d.get("amount")),date:d.get("date"),accountId:d.get("accountId"),destinationAccountId:d.get("type")==="transfer"?d.get("destinationAccountId"):null,status:d.get("status")});state.transactions.push(tx);save();render();}catch(err){$("#form-error").textContent=err.message;}});
}
function openAccount() {
  view.insertAdjacentHTML("afterbegin",'<div class="modal-backdrop" id="modal"><form class="dialog" id="account-form"><div class="panel-head"><h2>Nova conta</h2><button type="button" class="icon-button" id="close-modal">×</button></div><label>Nome<input name="name" required maxlength="60"></label><label>Tipo<select name="type"><option value="bank">Conta bancária</option><option value="cash">Dinheiro</option><option value="reserve">Reserva</option></select></label><label>Saldo inicial (R$)<input name="balance" inputmode="decimal" value="0,00" required></label><p class="form-error" id="form-error"></p><button class="primary-button block">Criar conta</button></form></div>');
  $("#close-modal").addEventListener("click",()=>$("#modal").remove());
  $("#account-form").addEventListener("submit",e=>{e.preventDefault();try{const d=new FormData(e.currentTarget);const name=String(d.get("name")).trim();if(!name)throw Error("Informe um nome.");state.accounts.push({id:crypto.randomUUID(),name,type:d.get("type"),openingBalanceCents:toCents(d.get("balance"))});save();render();}catch(err){$("#form-error").textContent=err.message;}});
}
function navigate(module) { if (!titles[module]) return; activeModule=module; render(); }
$("#module-nav").addEventListener("click",e=>{const b=e.target.closest("[data-module]");if(b)navigate(b.dataset.module);});
$("#month-filter").value=month; $("#month-filter").addEventListener("change",e=>{month=e.target.value||month;render();});
$("#today").textContent=new Intl.DateTimeFormat("pt-BR",{dateStyle:"medium"}).format(new Date());
if (loaded.warning) { $("#storage-status").textContent="Aviso de integridade"; console.error(loaded.warning); }
render();