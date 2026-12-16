import {calculate,formatMoney,parseMoney,validateTransaction} from "../domain/ledger.js";
import {loadState,saveState,exportBackup,importBackup} from "../infrastructure/storage.js";
const $ = (s,root=document) => root.querySelector(s);
const today = () => new Date().toISOString().slice(0,10);
let state, month = today().slice(0,7), view = "summary";
const labels = {summary:"Resumo",ledger:"Movimentações",income:"Entradas",plan:"Plano",vault:"Cofre",routines:"Rotinas"};
function persist(){saveState(state);render();}
function node(tag,attrs={},children=[]){const el=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==="class")el.className=v;else if(k==="text")el.textContent=v;else el.setAttribute(k,v)}for(const child of children)el.append(child);return el;}
function card(label,value,detail=""){return node("article",{class:"metric"},[node("span",{class:"muted",text:label}),node("strong",{text:value}),node("small",{text:detail})]);}
function render(){
 const totals=calculate(state),rows=state.transactions.filter(t=>t.date.startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date));
 $("#page-title").textContent=labels[view];
 $("#month").value=month;
 const main=$("#content");main.replaceChildren();
 if(view==="summary"){
  const grid=node("div",{class:"metrics"},[card("Patrimônio líquido em contas",formatMoney(totals.total),"Saldo confirmado até hoje"),card("Entradas do mês",formatMoney(rows.filter(x=>x.type==="income").reduce((n,x)=>n+x.amountCents,0))),card("Despesas do mês",formatMoney(rows.filter(x=>x.type==="expense").reduce((n,x)=>n+x.amountCents,0))),card("Resultado do mês",formatMoney(rows.reduce((n,x)=>n+(x.type==="income"?x.amountCents:x.type==="expense"?-x.amountCents:0),0)),"Transferências não alteram o resultado")]);
  main.append(grid,node("section",{class:"panel"},[node("h2",{text:"Actividade recente"}),transactionTable(rows.slice(0,8))]));
 } else if(view==="ledger") {
  main.append(node("section",{class:"panel"},[node("h2",{text:"Nova movimentação"}),transactionForm()]),node("section",{class:"panel"},[node("h2",{text:"Livro financeiro"}),transactionTable(rows)]));
 } else {
  const descriptions={income:"Entradas previstas permanecem fora do saldo até serem confirmadas.",plan:"Planejamento e orçamento serão conectados ao livro sem misturar previsão com realizado.",vault:"Reservas são contas e metas cobertas por dinheiro real. Aporte e retirada serão transferências.",routines:"Recorrências geram compromissos previstos. Só o pagamento confirmado vira despesa."};
  main.append(node("section",{class:"panel"},[node("h2",{text:labels[view]}),node("p",{text:descriptions[view]||""}),node("p",{class:"muted",text:"Esta área está sendo construída sobre o novo núcleo. Os dados existentes continuam preservados."})]));
 }
 $("#save-state").textContent="Salvo neste dispositivo";
}
function transactionTable(rows){
 const table=node("table");const head=node("tr");["Data","Descrição","Tipo","Valor"].forEach(x=>head.append(node("th",{text:x})));table.append(node("thead",{},[head]));
 const body=node("tbody");
 for(const tx of rows){const tr=node("tr");[tx.date,tx.description,tx.type==="income"?"Entrada":tx.type==="expense"?"Despesa":"Transferência",formatMoney(tx.amountCents)].forEach(x=>tr.append(node("td",{text:x})));body.append(tr)}
 if(!rows.length)body.append(node("tr",{},[node("td",{text:"Nenhum registo neste período."})]));
 table.append(body);return table;
}
function transactionForm(){
 const form=node("form",{id:"transaction-form",class:"form-grid"});
 form.innerHTML='<label>Tipo<select name="type"><option value="expense">Despesa</option><option value="income">Entrada</option><option value="transfer">Transferência</option></select></label><label>Descrição<input name="description" required maxlength="120"></label><label>Valor (R$)<input name="amount" inputmode="decimal" placeholder="0,00" required></label><label>Data<input name="date" type="date" value="'+today()+'" required></label><label>Conta<select name="account"><option value="checking">Conta principal</option><option value="savings">Reserva</option></select></label><label>Conta de destino<select name="toAccount"><option value="savings">Reserva</option><option value="checking">Conta principal</option></select></label><button class="primary" type="submit">Registar movimentação</button>';
 form.addEventListener("submit",event=>{event.preventDefault();try{const data=new FormData(form),type=data.get("type"),tx={id:crypto.randomUUID(),type,description:String(data.get("description")).trim(),amountCents:parseMoney(data.get("amount")),date:String(data.get("date")),createdAt:new Date().toISOString()};if(type==="transfer"){tx.fromAccount=String(data.get("account"));tx.toAccount=String(data.get("toAccount"))}else tx.account=String(data.get("account"));validateTransaction(tx);state.transactions.push(tx);persist()}catch(error){alert(error.message)}});
 return form;
}
document.addEventListener("click",event=>{const button=event.target.closest("[data-view]");if(button){view=button.dataset.view;document.querySelectorAll("[data-view]").forEach(x=>x.classList.toggle("active",x===button));render()}});
$("#month").addEventListener("change",event=>{if(/^\d{4}-\d{2}$/.test(event.target.value)){month=event.target.value;render()}});
$("#export").addEventListener("click",()=>{const blob=new Blob([exportBackup(state)],{type:"application/json"}),url=URL.createObjectURL(blob),a=node("a",{href:url,download:"financial-power-backup.json"});a.click();URL.revokeObjectURL(url)});
$("#import").addEventListener("change",async event=>{const file=event.target.files?.[0];if(!file)return;try{const incoming=importBackup(await file.text());if(confirm("Substituir os dados locais pelos dados deste backup?")){state=incoming;persist()}}catch(error){alert(error.message)}finally{event.target.value=""}});
try{state=loadState();saveState(state);render()}catch(error){$("#content").textContent=error.message;$("#save-state").textContent="Dados preservados; revisão necessária";}
