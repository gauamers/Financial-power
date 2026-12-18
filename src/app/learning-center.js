import { MODULES } from "./module-registry.js";
import { WORKSPACE_PANELS } from "./workspace-panels.js";
const MODULE_GUIDES=[
["overview","Visão geral","Como interpretar o painel, o saldo confirmado, os indicadores, os gráficos e o período seleccionado.","Comece pelo saldo confirmado. Previsões, movimentos pendentes e transferências não devem ser confundidos com dinheiro efectivamente disponível.","Painel, saldos, gráficos, indicadores, actividade recente"],
["intelligence","Inteligência financeira","Como ler previsões, cenários, anomalias, sazonalidade e alertas sem tratar estimativas como certezas.","Cada projecção depende da qualidade e da quantidade dos registos. Leia sempre as premissas e o intervalo analisado antes de tomar decisões.","Previsões, cenários, stress test, anomalias, alertas"],
["cashflow","Fluxo financeiro","Como registar receitas, despesas e transferências sem duplicar movimentos.","Use transferência apenas entre contas suas. Uma compra paga no cartão não deve voltar a ser lançada como despesa quando pagar a factura do cartão.","Movimentos, categorias, comprovativos, conciliação"],
["occasional-income","Entradas avulsas","Como registar dinheiro pontual, vendas, reembolsos e recebimentos que ainda precisam de conferência.","Separe valor esperado, valor recebido e valor realmente disponível. Só confirme quando o dinheiro estiver sob seu controlo.","Entradas pontuais, conferência, reconciliação"],
["income-work","Renda e trabalho","Como organizar empregos, salários, trabalho autónomo, benefícios, propostas e atrasos.","Mantenha fontes separadas. Registe remuneração líquida, periodicidade, datas, benefícios, descontos e estado do vínculo. Uma previsão não aumenta o saldo.","Emprego, CLT, freelance, salário, benefícios, turnos"],
["financial-protection","Protecção financeira","Como definir reserva de emergência e simular perda ou redução de rendimento.","Comece pelas despesas essenciais e pela cobertura em meses. Cenários são hipóteses, não dinheiro guardado.","Reserva de emergência, choque de renda, contenção"],
["budget","Orçamento","Como definir limites, envelopes, valores planeados e comparar com o realizado.","O orçamento é um limite de decisão, não uma movimentação. Só as despesas confirmadas consomem o realizado.","Categorias, limites, envelopes, disciplina"],
["commitments","Compromissos","Como organizar contas, aluguel, impostos, obrigações familiares e pagamentos parciais.","Registe vencimento, valor esperado, valor pago e saldo restante. Não transforme uma conta atrasada em despesa paga.","Contas, vencimentos, pagamentos parciais, obrigações"],
["routines","Rotinas e assinaturas","Como programar despesas recorrentes, renovações e excepções sem gerar duplicidades.","A regra recorrente agenda ocorrências; a ocorrência só deve virar movimento quando for efectivamente paga ou recebida.","Assinaturas, recorrências, renovação, pausas"],
["calendar","Calendário financeiro","Como visualizar recebimentos, vencimentos, renovações e datas críticas num único lugar.","O calendário reúne eventos de outras áreas. Corrija a fonte original quando uma data ou valor estiver errado.","Agenda, lembretes, vencimentos, ciclos"],
["shopping","Compras e abastecimento","Como gerir listas, produtos, unidades, stock, preços, compras recorrentes e planos de aquisição.","Registe produto, quantidade, unidade, preço unitário, loja, data e taxas. Compare preço por unidade e custo total, não apenas o preço da embalagem.","Lista semanal, lista mensal, stock, reposição, comparação, lista de desejos"],
["vault","Cofre e reservas","Como separar dinheiro disponível, reserva protegida e metas de poupança.","A transferência para uma reserva altera a distribuição entre contas, não o património total. Não conte o mesmo dinheiro duas vezes.","Contas, cofrinhos, aportes, resgates, liquidez"],
["goals-projects","Metas e projectos","Como dividir objectivos em etapas, orçamento, aportes e despesas vinculadas.","Defina custo total, prazo, prioridade e marcos. Vincule compras ao projecto para não perder a visão do custo real.","Metas, marcos, projectos, partilhas, educação"],
["credit-assets","Crédito e património","Como controlar cartões, facturas, parcelamentos, empréstimos, juros, activos e passivos.","Cartão exige ciclo, fecho, vencimento e pagamento. Empréstimo exige saldo, taxa, prazo, prestação e custo total. Não registe a mesma despesa duas vezes.","Cartões, facturas, empréstimos, amortização, activos"],
["administration","Administração e integridade","Como configurar o perfil financeiro, categorias, preferências, backups e qualidade dos dados.","Configurações globais alteram premissas dos módulos. Antes de restaurar um backup, exporte o estado actual.","Perfil, categorias, disciplina, backups, integridade"]
];
const TOPIC_GUIDES=[
["Compras semanais e mensais","shopping","Crie uma lista por período, agrupe produtos por categoria e loja, registe quantidade e unidade. Ao fechar a compra, confira quantidade real, preço unitário, desconto, taxa de entrega e total pago."],
["Produtos de reposição automática","shopping","Cadastre itens de consumo frequente, como pasta de dentes, escova, sabonete ou chinelos. Defina quantidade mínima, consumo médio e prazo de reposição. A previsão deve sugerir quando comprar, sem lançar despesa automaticamente."],
["Comparar o melhor momento para comprar","shopping","Registe histórico de preços, preço à vista, taxas, frete, garantia e disponibilidade. Compare meses e dias apenas quando houver observações suficientes. O sistema deve mostrar confiança e dados ausentes, nunca inventar uma promoção."],
["Cartão de crédito do início ao fim","credit-assets","Cadastre limite, dia de fecho, vencimento, taxa rotativa e encargos. Registe cada compra uma única vez, associe parcelas e acompanhe factura aberta, fechada, pagamento mínimo e pagamento integral."],
["Empréstimos e financiamentos","credit-assets","Registe principal, taxa nominal, CET quando disponível, prazo, prestação, seguros, tarifas e sistema de amortização. Compare o custo total e o saldo devedor; não compare propostas apenas pela prestação."],
["Como registar uma compra parcelada","shopping","Compare preço à vista com entrada, quantidade de parcelas, juros, tarifas, frete e custos acessórios. O custo total é a soma de todos os pagamentos, não apenas o valor anunciado."],
["Trabalho CLT, freelance e renda variável","income-work","Use um perfil por fonte de rendimento. Diferencie salário bruto e líquido, benefícios, descontos, comissões, horas extras, períodos sem trabalho e datas reais de recebimento."],
["Despesas alimentares","budget","Separe compras de supermercado, refeições fora, lanches, entrega e alimentação em viagem. Use categorias distintas para identificar padrões e evitar que uma compra grande esconda pequenos gastos diários."],
["Planeamento de despesas futuras","budget","Registe o valor estimado, mês desejado, prioridade, prazo e impacto no orçamento. Reserve dinheiro progressivamente e reveja a estimativa quando surgir um preço real."],
["Como interpretar os indicadores","intelligence","Cada indicador deve apresentar fórmula, período, fonte de dados, limitações e estado de confiança. Sem histórico suficiente, o resultado deve aparecer como indisponível, não como zero."],
["Backup e recuperação segura","administration","Exporte uma cópia antes de grandes alterações. Guarde-a fora do dispositivo. Ao importar, confirme versão e conteúdo e mantenha uma cópia de recuperação anterior."]
];
function escapeHtml(value){
 return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
export function fieldGuidance(field){
 const key=field.key??"";
 const type=field.type??"text";
 if(type==="money"||/amount|price|cost|balance|limit|target|value|income|expense|payment/i.test(key))return "Informe o montante em reais (R$), sem misturar valores de outros campos. O sistema guarda o valor em centavos para evitar erros de arredondamento.";
 if(type==="date")return "Escolha a data efectiva ou prevista conforme o nome do campo. Não use a data de registo como substituta do vencimento.";
 if(type==="time")return "Seleccione o horário exacto de entrada ou saída. Registe o horário real quando estiver a conferir um turno já realizado.";
 if(type==="month")return "Seleccione o mês ao qual o planeamento ou movimento pertence.";
 if(type==="select"||type==="category"||["category","categoryId","categoryName","expenseCategory"].includes(key)){
  const options=(field.options??[]).map(option=>option[1]).filter(Boolean);
  const category=["category","categoryId","categoryName","expenseCategory"].includes(key);
  return "Escolha a opção que melhor representa o registo. "+(options.length?"Opções disponíveis: "+options.join(", ")+". ":category?"Use uma das categorias predefinidas no catálogo financeiro. ":"")+"Se nenhuma opção corresponder, use «Outro» quando estiver disponível; não invente uma categoria semelhante.";
 }
 if(type==="multiselect")return "Marque todas as opções que realmente se aplicam. Evite seleccionar possibilidades apenas porque talvez aconteçam.";
 if(type==="checkbox")return "Active apenas quando a condição estiver confirmada. Uma caixa marcada representa uma afirmação, não uma previsão.";
 if(type==="number")return "Introduza apenas a quantidade, percentagem, prazo ou número indicado no rótulo. Confirme a unidade antes de guardar.";
 if(type==="textarea")return "Registe contexto verificável, premissas, comprovativos ou decisões. Separe factos de estimativas e identifique o que ainda precisa de confirmação.";
 return "Use um nome curto e inequívoco. Prefira informação específica que permita reconhecer este registo mais tarde; não repita valores que já tenham um campo próprio.";
}
export function renderLearningCenter(){
 const moduleCards=MODULE_GUIDES.map(([id,title,summary,method,tags])=>'<details class="learning-module" data-learning-item><summary><span class="learning-module-icon">◈</span><span><strong>'+escapeHtml(title)+'</strong><small>'+escapeHtml(summary)+'</small></span><i>⌄</i></summary><div class="learning-body"><h4>Como utilizar</h4><p>'+escapeHtml(method)+'</p><h4>Áreas relacionadas</h4><p>'+escapeHtml(tags)+'</p></div></details>').join("");
 const topics=TOPIC_GUIDES.map(([title,module,body])=>'<details class="learning-topic" data-learning-item data-module="'+escapeHtml(module)+'"><summary><strong>'+escapeHtml(title)+'</strong><i>⌄</i></summary><div class="learning-body"><p>'+escapeHtml(body)+'</p><small>Módulo relacionado: '+escapeHtml(MODULE_GUIDES.find(item=>item[0]===module)?.[1]??module)+'</small></div></details>').join("");
 const areaCount=Object.values(WORKSPACE_PANELS).reduce((sum,panels)=>sum+panels.length,0);
 const areaGuides=MODULES.map(module=>{
  const panels=WORKSPACE_PANELS[module.id]??[];
  if(!panels.length)return "";
  const cards=panels.map(panel=>{
   const fields=panel.fields.map(field=>'<li><strong>'+escapeHtml(field.label)+'</strong><span>'+escapeHtml(fieldGuidance(field))+'</span></li>').join("");
   return '<details class="learning-area" data-learning-item><summary><span><strong>'+escapeHtml(panel.title)+'</strong><small>'+escapeHtml(panel.description)+'</small></span><i>⌄</i></summary><div class="learning-body"><p>'+escapeHtml(panel.description)+'</p><h4>Como preencher os campos</h4><ul class="learning-field-guides">'+fields+'</ul><p class="learning-caution">Registe apenas dados que conhece. Se o valor for estimado, identifique-o como estimativa; se ainda não souber, deixe-o por preencher em vez de criar um número fictício.</p></div></details>';
  }).join("");
  return '<section class="learning-section learning-area-section" data-learning-module="'+escapeHtml(module.id)+'"><header><p class="eyebrow">'+escapeHtml(module.label)+'</p><h3>Guias das áreas · '+panels.length+'</h3></header><div class="learning-list">'+cards+'</div></section>';
 }).join("");
 return '<section class="learning-center"><header class="learning-hero"><p class="eyebrow">CENTRO DE APRENDIZAGEM</p><h2>Aprenda a utilizar o SPANTIAL</h2><p>Guias gerais, explicações por módulo, instruções para cada área operacional e procedimentos financeiros específicos. Os tutoriais distinguem valores confirmados, previsões e informação desconhecida.</p><label class="learning-search">⌕ <input id="learning-search" type="search" placeholder="Pesquisar tutoriais, áreas ou campos…"></label><div class="learning-stats"><span><b>15</b> guias de módulos</span><span><b>'+areaCount+'</b> guias de áreas</span><span><b>'+TOPIC_GUIDES.length+'</b> tutoriais especializados</span></div></header><section class="learning-section"><p class="eyebrow">COMECE POR AQUI</p><h3>Guias dos módulos</h3><div class="learning-list">'+moduleCards+'</div></section><section class="learning-section"><p class="eyebrow">TAREFAS E SITUAÇÕES</p><h3>Tutoriais especializados</h3><div class="learning-list">'+topics+'</div></section>'+areaGuides+'</section>';
}
export function filterLearningCenter(query){
 const term=String(query||"").trim().toLocaleLowerCase("pt-BR");
 document.querySelectorAll("[data-learning-item]").forEach(item=>{item.hidden=Boolean(term)&&!item.textContent.toLocaleLowerCase("pt-BR").includes(term);});
 document.querySelectorAll("[data-learning-module]").forEach(section=>{section.hidden=Boolean(term)&&!section.querySelector("[data-learning-item]:not([hidden])");});
}


/* Catálogo reutilizável pelo menu e pelos percursos tutoriais interactivos. */
export function getLearningCatalog(){
 const moduleGuides=MODULE_GUIDES.map(([id,title,summary,method,tags])=>({
  id,title,summary,method,tags,moduleId:id,
  panels:(WORKSPACE_PANELS[id]??[])
 }));
 const topicGuides=TOPIC_GUIDES.map(([title,moduleId,body],index)=>({
  id:"topic-"+index,title,moduleId,body,
  summary:body,
  panel:(WORKSPACE_PANELS[moduleId]??[])[0]??null
 }));
 const areaGuides=MODULES.flatMap(module=>(WORKSPACE_PANELS[module.id]??[]).map(panel=>({
  id:module.id+"::"+panel.collection,
  title:panel.title,
  summary:panel.description,
  moduleId:module.id,
  panel
 })));
 return {moduleGuides,topicGuides,areaGuides};
}
