(function(root){
'use strict';const doc=root.document;if(!doc)return;const $=id=>doc.getElementById(id);
const getState=()=>{try{return typeof state!=='undefined'?state:null}catch(_){return null}};
const getSteps=()=>{try{return typeof tutorialSteps!=='undefined'?tutorialSteps:null}catch(_){return null}};
const getIndex=()=>{try{return typeof tutorialIndex!=='undefined'?tutorialIndex:0}catch(_){return 0}};
const esc=v=>typeof root.escapeHTML==='function'?root.escapeHTML(String(v??'')):String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>typeof root.money==='function'?root.money(Number(v)||0):new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format((Number(v)||0)/100);
const titles={dashboard:['Visão geral','PANORAMA'],movements:['Movimentações','LIVRO FINANCEIRO'],accounts:['Contas','SALDOS'],income:['Entradas','RENDA'],expenses:['Despesas','SAÍDAS'],cards:['Cartões','CRÉDITO'],vault:['Cofre','RESERVAS'],goals:['Metas','OBJECTIVOS'],budget:['Orçamento','LIMITES'],planning:['Planejamento','COMPROMISSOS'],routines:['Rotinas','CALENDÁRIO'],forecast:['Previsões','PROJECÇÕES'],intelligence:['Inteligência','DIAGNÓSTICO'],settings:['Configuração','SISTEMA']};
const groups={dashboard:'panel',movements:'movements',accounts:'accounts',income:'income',expenses:'expenses',cards:'cards',vault:'vault',goals:'goals',budget:'budget',planning:'planning',routines:'planning',forecast:'forecast',intelligence:'intelligence',settings:'settings'};
const base={dashboard:'dashboard',movements:'movements',accounts:'dashboard',income:'income',expenses:'movements',cards:'dashboard',vault:'vault',goals:'vault',budget:'planning',planning:'planning',routines:'recurring',forecast:'dashboard',intelligence:'dashboard',settings:'settings'};
const fresh=()=>{const s=getState(),a=s?.advancedFinance||{};return !!s&&!(s.transactions||[]).length&&!(s.pendingIncome||[]).length&&!(s.incomeSources||[]).length&&!(s.goals||[]).length&&!(s.plannedPayments||[]).length&&!(a.creditCards||[]).length&&!(a.utilityBills||[]).length&&!Number(s.settings?.opening?.checking)&&!Number(s.settings?.opening?.savings)&&!Number(s.settings?.salary?.amountCents)};
const originalSwitch=root.switchView;
function closeDrawer(){$('appSidebar')?.classList.remove('open');$('sidebarScrim')?.classList.remove('open');doc.querySelector('.sidebar-toggle')?.setAttribute('aria-expanded','false');doc.body.classList.remove('sidebar-drawer-open')}
function openDrawer(){$('appSidebar')?.classList.add('open');$('sidebarScrim')?.classList.add('open');doc.querySelector('.sidebar-toggle')?.setAttribute('aria-expanded','true');doc.body.classList.add('sidebar-drawer-open')}
function isDrawerLayout(){return doc.documentElement.classList.contains('outext-touch-desktop')||!!(root.matchMedia&&root.matchMedia('(max-width: 900px)').matches)}
function closeDrawer(){const side=$('appSidebar'),scrim=$('sidebarScrim'),main=doc.querySelector('.main');side?.classList.remove('open');scrim?.classList.remove('open');doc.body.classList.remove('sidebar-drawer-open');main?.removeAttribute('inert');doc.querySelector('.sidebar-toggle')?.setAttribute('aria-expanded','false')}
function openDrawer(){const side=$('appSidebar'),scrim=$('sidebarScrim'),main=doc.querySelector('.main');side?.classList.add('open');scrim?.classList.add('open');doc.body.classList.add('sidebar-drawer-open');main?.setAttribute('inert','');doc.querySelector('.sidebar-toggle')?.setAttribute('aria-expanded','true');side?.querySelector('[data-nav-module]')?.focus({preventScroll:true})}
function toggleSidebar(){if(isDrawerLayout()){if($('appSidebar')?.classList.contains('open'))closeDrawer();else openDrawer()}else{const c=doc.querySelector('.app')?.classList.toggle('sidebar-collapsed');doc.querySelector('.sidebar-collapse')?.setAttribute('aria-label',c?'Expandir menu':'Recolher menu')}}
function mountIncomeAreas(){
 const view=$('view-income'),legacy=$('view-occasional');if(!view)return;
 let source=$('incomeSourcesPane');
 if(!source){
  source=doc.createElement('div');source.id='incomeSourcesPane';source.className='income-pane';
  while(view.firstChild)source.appendChild(view.firstChild);view.appendChild(source);
  const tabs=doc.createElement('div');tabs.className='income-module-switcher';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Tipo de entrada');
  tabs.innerHTML='<button type="button" data-income-pane="sources" aria-pressed="true"><span>↗</span><span>Fontes de renda</span></button><button type="button" data-income-pane="occasional" aria-pressed="false"><span>＋</span><span>Entradas avulsas</span></button>';
  const welcome=source.querySelector('.welcome');if(welcome)welcome.insertAdjacentElement('afterend',tabs);else source.prepend(tabs);
 }
 let oneoff=$('incomeOneOffPane');
 if(!oneoff){
  oneoff=doc.createElement('div');oneoff.id='incomeOneOffPane';oneoff.className='income-pane';
  if(legacy){[...legacy.children].forEach(node=>{if(!node.classList.contains('section-switcher'))oneoff.appendChild(node)});legacy.remove();}
  view.appendChild(oneoff);
 }
 oneoff.hidden=true;source.hidden=false;
}
function setIncomePane(which){
 mountIncomeAreas();const mode=which==='occasional'?'occasional':'sources',source=$('incomeSourcesPane'),oneoff=$('incomeOneOffPane');
 if(source)source.hidden=mode!=='sources';if(oneoff)oneoff.hidden=mode!=='occasional';
 doc.querySelectorAll('[data-income-pane]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.incomePane===mode)));
 const title=$('pageTitle'),code=$('viewCode');if(title)title.textContent=mode==='occasional'?'Entradas avulsas':'Entradas';if(code)code.textContent=mode==='occasional'?'ENTRADAS AVULSAS':'RENDA';
}
function mountMovementWorkspace(target){
 const workspace=$('movementWorkspace'),host=target==='expenses'?$('expensesMount'):$('movementsMount');if(!workspace||!host)return;
 if(workspace.parentElement!==host)host.appendChild(workspace);
 const filter=$('movementType');if(filter)filter.value=target==='expenses'?'expense':'all';
 const summary=$('movementSummary');if(summary)summary.hidden=target==='expenses';
 root.renderMovements?.();if(target==='expenses')renderExpenseSummary();
}
function renderExpenseSummary(){
 const host=$('expenseSummaryMount');if(!host)return;const s=getState()||{},month=$('monthPicker')?.value||new Date().toISOString().slice(0,7);
 const rows=(s.transactions||[]).filter(t=>t&&t.type==='expense'&&String(t.date||'').slice(0,7)===month&&Number(t.amountCents)>0);
 const total=rows.reduce((n,t)=>n+Number(t.amountCents||0),0),average=rows.length?Math.round(total/rows.length):0;
 const cats=new Map();rows.forEach(t=>cats.set(t.categoryId||'other',(cats.get(t.categoryId||'other')||0)+Number(t.amountCents||0)));
 const best=[...cats.entries()].sort((a,b)=>b[1]-a[1])[0],category=(s.categories||[]).find(x=>x.id===best?.[0]);
 host.innerHTML='<article class="module-stat-card"><span>Total de despesas registadas</span><strong>'+money(total)+'</strong><small>'+rows.length+' lançamento(s) no período seleccionado.</small></article><article class="module-stat-card"><span>Valor médio por lançamento</span><strong>'+money(average)+'</strong><small>Calculado apenas com despesas confirmadas.</small></article><article class="module-stat-card"><span>Maior categoria</span><strong>'+(category?esc(category.name):'Sem classificação')+'</strong><small>'+money(best?.[1]||0)+' registados nesta categoria.</small></article>';
}
function mountAnalysisAreas(){
 [['porqAnalysisForecast','forecastMount'],['porqAnalysisIntelligence','intelligenceMount']].forEach(([id,hostId])=>{const node=$(id),host=$(hostId);if(node&&host&&node.parentElement!==host)host.appendChild(node)});
}
function mount(){
 const am=$('accountsMount'),gm=$('goalsMount'),bm=$('budgetMount'),cm=$('cardsMount'),acct=$('vaultAccounts');
 if(am&&acct&&acct.parentElement!==am)am.appendChild(acct);
 const goals=$('goalList');
 if(gm&&goals&&goals.parentElement!==gm){const heading=goals.previousElementSibling;if(heading?.classList.contains('section-heading'))gm.appendChild(heading);gm.appendChild(goals);['pfxWishlistHost','vaultAllocator'].forEach(id=>{const x=$(id);if(x)gm.appendChild(x)})}
 ['budgetList','budgetEditor'].forEach(id=>{const x=$(id),panel=x?.closest('.panel');if(bm&&panel&&panel.parentElement!==bm)bm.appendChild(panel)});
 const card=$('pfxV11FinanceCenter');if(cm&&card&&card.parentElement!==cm)cm.appendChild(card);
 mountIncomeAreas();mountMovementWorkspace('movements');mountAnalysisAreas();
}
function renderAccounts(){mount();}
function renderVault(){
 const host=$('vaultOverviewMount'),eng=root.PORQUINHO_FINANCIAL_ENGINE;if(!host)return;let s=null;try{s=eng?.getSnapshot?.()||null}catch(_){}
 const l=s?.liquidity||{};host.innerHTML='<div class="module-stat-grid"><article class="module-stat-card"><span>Reserva disponível após protecções</span><strong>'+money(l.availableCents||0)+'</strong><small>Não inclui crédito nem entradas pendentes como dinheiro confirmado.</small></article><article class="module-stat-card"><span>Cobertura essencial</span><strong>'+(l.coverageMonths==null?'Sem base suficiente':Number(l.coverageMonths).toFixed(1)+' meses')+'</strong><small>Depende da estimativa de despesas essenciais.</small></article><article class="module-stat-card"><span>Piso de reserva configurado</span><strong>'+money(l.reserveFloorCents||0)+'</strong><small>Protecção mínima considerada pelo motor.</small></article></div>'
}
function renderCardSummary(){
 const host=$('cardsMount'),s=getState(),all=s?.advancedFinance?.creditCards||[];if(!host)return;host.querySelectorAll('.cards-summary').forEach(x=>x.remove());
 const active=all.filter(x=>x.active!==false),out=active.reduce((n,c)=>n+(typeof root.pfxV11Outstanding==='function'?root.pfxV11Outstanding(c):0),0),lim=active.reduce((n,c)=>n+(Number(c.limitCents)||0),0);
 const node=doc.createElement('div');node.className='module-stat-grid cards-summary';
 node.innerHTML='<article class="module-stat-card"><span>Cartões activos</span><strong>'+active.length+'</strong><small>Sem expor dados sensíveis.</small></article><article class="module-stat-card"><span>Limite total</span><strong>'+money(lim)+'</strong><small>Limites cadastrados nos cartões activos.</small></article><article class="module-stat-card"><span>Comprometimento</span><strong>'+money(out)+'</strong><small>Parcelas e facturas não liquidadas.</small></article>';host.prepend(node)
}
function renderForecast(){
 const host=$('forecastMount'),eng=root.PORQUINHO_FINANCIAL_ENGINE;if(!host)return;let s=null;try{s=eng?.getSnapshot?.()||null}catch(_){}
 if(!s){host.innerHTML='<div class="empty"><strong>Motor financeiro indisponível</strong>Os registos continuam preservados.</div>';return}
 const rows=s.forecast?.months||[],peak=Math.max(1,...rows.map(x=>Math.max(0,Number(x.upperBalance)||0))),pct=n=>Math.max(0,Math.min(100,Number(n)||0));
 const label=m=>{try{return new Intl.DateTimeFormat('pt-BR',{month:'short',year:'2-digit'}).format(new Date(String(m)+'-15T12:00:00')).replace('.','')}catch(_){return m}};
 const html=rows.map(r=>{const bal=Number(r.balance)||0,lo=Number(r.lowerBalance)||0,kind=r.risk==='critical'?'bad':r.risk==='warning'?'warn':r.risk==='unknown'?'unknown':'good';return '<div class="forecast-row"><div class="forecast-month"><strong>'+esc(label(r.month))+'</strong><small>'+esc(r.confidence||'')+' · '+Number(r.historyMonths||0)+' meses</small></div><div class="forecast-track"><i style="width:'+pct(Math.max(0,bal)/peak*100)+'%"></i><b style="left:'+pct(lo<0?0:lo/peak*100)+'%"></b></div><div class="forecast-values"><strong class="'+(bal<0?'negative':'')+'">'+money(bal)+'</strong><small>Conservador: '+money(lo)+'</small></div><span class="forecast-risk '+kind+'">'+(kind==='bad'?'Crítico':kind==='warn'?'Atenção':kind==='unknown'?'Incerto':'Estável')+'</span></div>'}).join('');
 host.innerHTML='<div class="module-stat-grid"><article class="module-stat-card"><span>Disponível inicial</span><strong>'+money(s.forecast.startingAvailableCents||0)+'</strong><small>Caixa confirmado após protecções.</small></article><article class="module-stat-card"><span>Mínimo conservador</span><strong>'+money(s.forecast.minimumConservativeBalanceCents||0)+'</strong><small>Faixa inferior no horizonte.</small></article><article class="module-stat-card"><span>Confiança do histórico</span><strong>'+esc(s.forecast.confidence||'insuficiente')+'</strong><small>'+Number(s.forecast.historyMonths||0)+' meses completos.</small></article></div><section class="module-panel"><div class="module-panel-head"><div><h3>Trajectória mensal projectada</h3><p>Faixa central e conservadora calculadas pelo motor partilhado.</p></div><span class="module-chip">12 meses</span></div><div class="forecast-list">'+(html||'<div class="empty">Ainda não há dados suficientes.</div>')+'</div></section><section class="module-panel"><div class="module-panel-head"><div><h3>Simulador de cenários</h3><p>Teste hipóteses sem gravar movimentações.</p></div><span class="module-chip">Simulação isolada</span></div><div class="scenario-controls"><label>Variação da renda (%)<input id="scenarioIncome" type="number" min="-100" max="300" value="0"></label><label>Despesas variáveis (%)<input id="scenarioVariable" type="number" min="-100" max="300" value="0"></label><label>Compromissos (%)<input id="scenarioCommitment" type="number" min="-100" max="300" value="0"></label><button class="btn primary" type="button" data-action="forecast-recalculate">Simular</button></div><div id="forecastScenarioOutput" class="scenario-output"><div class="empty">Ajuste as hipóteses e execute a simulação.</div></div><p class="module-footnote">Previsões não são garantias. A confiança depende da integridade dos dados e da quantidade de histórico.</p></section>'
}
function runScenario(){
 const eng=root.PORQUINHO_FINANCIAL_ENGINE,host=$('forecastScenarioOutput');if(!host||!eng?.simulateScenario)return;
 const v=id=>Math.max(-100,Math.min(300,Number($(id)?.value||0)||0));let out=null;
 try{out=eng.simulateScenario({incomePercent:v('scenarioIncome'),variablePercent:v('scenarioVariable'),commitmentPercent:v('scenarioCommitment')})}catch(_){}
 if(!out?.valid){host.innerHTML='<div class="empty">Não foi possível calcular este cenário.</div>';return}
 const low=Number(out.minimumConservativeBalanceCents)||0;host.innerHTML='<div class="module-stat-grid"><article class="module-stat-card"><span>Saldo ao fim de 12 meses</span><strong>'+money(out.endingBalanceCents||0)+'</strong></article><article class="module-stat-card"><span>Mínimo conservador</span><strong class="'+(low<0?'negative':'')+'">'+money(low)+'</strong></article><article class="module-stat-card"><span>Primeiro risco de défice</span><strong>'+(out.firstShortfallMonth?esc(out.firstShortfallMonth):'Não identificado')+'</strong></article></div><p class="scenario-result-note">'+(out.firstShortfallMonth?'A faixa conservadora fica negativa em pelo menos um mês.':'Nenhum défice conservador foi identificado neste cenário.')+'</p>'
}
function renderIntelligence(){
 const host=$('intelligenceQualityMount'),engine=root.PORQUINHO_FINANCIAL_ENGINE;if(!host)return;
 let snap=null;try{snap=engine?.getSnapshot?.()||null}catch(_){}
 if(!snap){host.innerHTML='<div class="empty"><strong>Diagnóstico indisponível</strong>Os registos continuam preservados; a camada analítica não conseguiu obter uma leitura.</div>';return}
 const q=snap.quality||{},missing=(q.missing||[]).map(x=>'<li>'+esc(x)+'</li>').join('');
 const status=q.status==='consistent'?'Consistente':q.status==='partial'?'Parcial':q.status==='needs-review'?'Requer revisão':'Indeterminado';
 host.innerHTML='<section class="module-panel intelligence-quality"><div class="module-panel-head"><div><h3>Qualidade e cobertura dos dados</h3><p>Este indicador mede a integridade dos registos, não a saúde financeira por si só.</p></div><span class="module-chip">'+status+'</span></div><div class="module-stat-grid"><article class="module-stat-card"><span>Pontuação de qualidade</span><strong>'+esc(String(q.score??'—'))+'/100</strong><small>Consistência dos dados disponíveis.</small></article><article class="module-stat-card"><span>Avisos encontrados</span><strong>'+Number(q.warningCount||0)+'</strong><small>Elementos que merecem revisão.</small></article><article class="module-stat-card"><span>Erros detectados</span><strong>'+Number(q.errorCount||0)+'</strong><small>Inconsistências que afectam a leitura.</small></article></div>'+(missing?'<div class="intelligence-missing"><strong>Dados ainda ausentes</strong><ul>'+missing+'</ul></div>':'<p class="module-footnote">Não há campos essenciais em falta na validação actual.</p>')+'</section>';
}
function renderSetup(){
 const host=$('initialSetupPanel'),s=getState();if(!host||!s)return;const o=s.settings?.opening||{},hasBal=Number(o.checking||0)>0||Number(o.savings||0)>0,hasIncome=(s.incomeSources||[]).some(x=>x&&x.status==='active'&&Number(x.amountCents)>0)||Number(s.settings?.salary?.amountCents)>0;
 const tasks=[{ok:hasBal,title:'Definir saldos de abertura',desc:'Informe quanto existe agora nas contas acompanhadas.',action:'setup-opening'},{ok:hasIncome,title:'Cadastrar uma fonte de renda',desc:'Salário, trabalho autónomo, benefício ou outra entrada recorrente.',action:'setup-income'},{ok:(s.categories||[]).length>0,title:'Rever categorias',desc:'As categorias iniciais já existem e podem ser personalizadas.',action:'setup-categories'}],done=tasks.filter(x=>x.ok).length;
 host.innerHTML='<div class="setup-heading"><span class="setup-overline">PRIMEIROS PASSOS</span><h2>Configure a base antes de interpretar os números.</h2><p>Não invente saldos nem renda. Pode concluir parcialmente e actualizar os dados mais tarde.</p></div><div class="setup-progress"><span>'+done+' de '+tasks.length+' etapas essenciais</span><i><b style="width:'+done/tasks.length*100+'%"></b></i></div><div class="setup-task-list">'+tasks.map(t=>'<div class="setup-task '+(t.ok?'done':'')+'"><span class="setup-check">'+(t.ok?'✓':'○')+'</span><span><strong>'+t.title+'</strong><small>'+t.desc+'</small></span><button type="button" class="btn small" data-action="'+t.action+'">'+(t.ok?'Rever':'Configurar')+'</button></div>').join('')+'</div><div class="setup-footer"><p>Cartões, metas, orçamentos e despesas são opcionais no início. A previsão indicará quando faltam dados.</p><button type="button" class="btn primary" data-action="complete-initial-setup">Concluir configuração e abrir o painel</button></div>'
}
const THEME_KEY='porquinho.ui.theme.v1';
function applyTheme(value){
 const theme=value==='light'?'light':'dark';doc.documentElement.dataset.theme=theme;
 try{root.localStorage.setItem(THEME_KEY,theme)}catch(_){}
 const meta=$('porquinhoThemeColor');if(meta)meta.setAttribute('content',theme==='light'?'#f2f5f1':'#080b0f');
}
function renderThemeSelector(){const theme=doc.documentElement.dataset.theme||'dark';doc.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===theme)))}
const catalog=[
{id:'general',title:'Tutorial geral',icon:'⌂',desc:'Estrutura, princípios e fluxo de trabalho.',steps:[['dashboard','Comece pela visão geral','O painel resume os dados confirmados e separa os compromissos futuros.','O saldo real nasce dos registos, não das previsões.','Visão geral'],['movements','Registe o que aconteceu','Movimentações reúne entradas, despesas e transferências realizadas.','Transferir para o Cofre muda a localização do dinheiro, não é despesa.','Livro financeiro'],['settings','Configure antes de interpretar','Saldos de abertura e fontes de renda dão contexto aos cálculos.','Um campo desconhecido não deve ser preenchido com palpite.','Configuração']]},
{id:'work',title:'Trabalho e renda',icon:'▣',desc:'Emprego, frequência de pagamento e recebimentos.',steps:[['income','Cadastre as fontes','Cada emprego ou actividade tem calendário e valor líquido próprios.','Previsão salarial só entra no saldo depois da confirmação.','Renda'],['movements','Confirme o pagamento','Registe valor e data efectivamente recebidos.','A data prevista pode ser diferente da data real.','Recebimento'],['intelligence','Observe a concentração','Uma única fonte pode representar grande parte da renda.','O sistema não presume uma segunda fonte.','Risco']]},
{id:'saving',title:'Economizar e criar reserva',icon:'◇',desc:'Sobra mensal, reserva livre e metas.',steps:[['vault','Entenda o Cofre','O Cofre acompanha valores reservados e o que permanece disponível.','Aporte e retirada são transferências entre contas.','Reserva'],['goals','Defina metas realistas','Crie objectivos e valores-alvo compatíveis com o orçamento.','Meta sem cobertura é um compromisso por rever.','Metas'],['intelligence','Acompanhe a evolução','Observe o resultado operacional e a consistência dos dados.','Economizar também depende de renda e obrigações.','Evolução']]},
{id:'critical',title:'Estado crítico e recuperação',icon:'!',desc:'Risco de caixa, despesas essenciais e redução de renda.',steps:[['intelligence','Leia os sinais de risco','Alertas críticos mostram critérios accionados pelos registos.','Ausência de alerta não garante ausência de risco.','Diagnóstico'],['income','Simule perda de renda','Teste redução ou interrupção sem alterar os registos.','Benefícios não cadastrados não são presumidos.','Contingência'],['forecast','Veja o mês de pressão','A faixa conservadora destaca quando o caixa pode ficar negativo.','Previsão é estimativa, não certeza.','Previsão']]},
{id:'forecast',title:'Previsões e cenários',icon:'⌁',desc:'Confiança, histórico, tendência e simulação.',steps:[['forecast','A previsão usa histórico','O motor pondera os meses recentes e controla valores extremos quando possível.','Poucos meses significam menor confiança.','Modelo'],['forecast','Faça uma simulação','Altere renda, despesas variáveis ou compromissos.','A simulação não modifica o saldo real.','Cenários'],['intelligence','Verifique a qualidade','Dados ausentes ou contraditórios geram avisos.','O sistema deve saber quando não sabe.','Integridade']]},
{id:'cards',title:'Cartões e gastos',icon:'▤',desc:'Limite, parcelamento, fechamento e facturas.',steps:[['cards','Cadastre o cartão','Informe nome, limite e dias de fechamento e vencimento. Não informe CVV ou número completo.','Limite não é dinheiro disponível.','Cartões'],['cards','Registe compras','A compra é reconhecida como despesa e parcelas alimentam facturas.','A compra não é subtraída de novo ao pagar a factura.','Parcelas'],['movements','Pague a factura','O pagamento liquida a dívida através da conta seleccionada.','Pagar a factura não é segunda despesa de consumo.','Liquidação']]},
{id:'gains',title:'Ganho financeiro e evolução',icon:'↗',desc:'Resultado operacional, poupança e progresso.',steps:[['intelligence','Resultado não é retorno','Resultado operacional é receita confirmada menos despesa realizada.','Não representa juros nem valorização de activos.','Resultado'],['intelligence','Compare períodos completos','A evolução depende de meses e registos com cobertura adequada.','Mês sem dados não é mês de gasto zero.','Histórico'],['forecast','Conecte o presente ao futuro','Cenários mostram como alterações afectam a liquidez.','Simulações são hipóteses explícitas.','Planeamento']]},
{id:'accounts',title:'Contas e movimentações',icon:'▣',desc:'Abertura, entradas, saídas e transferências.',steps:[['accounts','Confira cada conta','Saldos derivam do valor de abertura e movimentos confirmados.','Conta sem saldo informado não recebe valor presumido.','Contas'],['movements','Classifique movimentos','Entradas, despesas e transferências têm efeitos diferentes.','Transferência interna não altera resultado operacional.','Classificação']]},
{id:'budget',title:'Orçamento, planejamento e rotinas',icon:'▥',desc:'Limites, compromissos e vencimentos.',steps:[['budget','Escolha limites úteis','Defina limites para categorias que deseja acompanhar.','Limite não é dinheiro separado nem despesa realizada.','Orçamento'],['planning','Cadastre compromissos','Registe pagamentos esperados e vencimentos.','Compromisso não pago não entra nas despesas realizadas.','Planejamento'],['routines','Crie rotinas','Assinaturas e despesas regulares aparecem no calendário.','Confirme cada pagamento quando ocorrer.','Rotinas']]},
{id:'goals',title:'Metas e cofres',icon:'◎',desc:'Objectivos, aportes e cobertura.',steps:[['goals','Crie um objectivo','Defina nome, prioridade e valor-alvo.','Valor guardado precisa existir no saldo do Cofre.','Objectivos'],['vault','Faça aportes e retiradas','As operações são transferências registadas no livro.','Elas não devem inflar a despesa do mês.','Transferências']]}
];
let backupSteps=null;
function openTutorials(){$('tutorialCenter')?.classList.add('open');$('tutorialCenter')?.setAttribute('aria-hidden','false');doc.body.classList.add('tutorial-center-open');if($('tutorialSearch'))$('tutorialSearch').value='';renderTutorials()}
function closeTutorials(){$('tutorialCenter')?.classList.remove('open');$('tutorialCenter')?.setAttribute('aria-hidden','true');doc.body.classList.remove('tutorial-center-open')}
function renderTutorials(){const host=$('tutorialCatalog');if(!host)return;const q=String($('tutorialSearch')?.value||'').toLocaleLowerCase('pt-BR').trim(),items=catalog.filter(x=>(x.title+' '+x.desc).toLocaleLowerCase('pt-BR').includes(q));host.innerHTML=items.map(x=>'<button type="button" class="tutorial-topic" data-action="run-topic-tutorial" data-tutorial-id="'+x.id+'"><span class="tutorial-topic-icon">'+x.icon+'</span><span class="tutorial-topic-copy"><strong>'+x.title+'</strong><small>'+x.desc+'</small><em>'+x.steps.length+' etapas · guia interactivo</em></span><span class="tutorial-topic-arrow">→</span></button>').join('')||'<div class="empty">Nenhum tutorial corresponde à pesquisa.</div>'}
function runTopic(id){const t=catalog.find(x=>x.id===id),steps=getSteps();if(!t||!steps)return;backupSteps=steps.slice();steps.splice(0,steps.length,...t.steps.map((x,i)=>({view:x[0],title:(i+1)+'. '+x[1],text:x[2],example:x[3],label:x[4]})));closeTutorials();root.startTutorial?.(false)}
function restoreSteps(){const steps=getSteps();if(backupSteps&&steps)steps.splice(0,steps.length,...backupSteps);backupSteps=null}
const finish=root.finishTutorial,cancel=root.cancelTutorial;
if(typeof finish==='function')root.finishTutorial=function(){try{return finish.apply(this,arguments)}finally{restoreSteps()}};
if(typeof cancel==='function')root.cancelTutorial=function(){try{return cancel.apply(this,arguments)}finally{restoreSteps()}};
root.renderTutorialStep=function(){const steps=getSteps()||[],i=getIndex(),s=steps[i];if(!s)return;doc.querySelectorAll('.view.tutorial-focus,.nav button.tutorial-nav-focus').forEach(x=>x.classList.remove('tutorial-focus','tutorial-nav-focus'));moduleSwitch(s.view);$('view-'+s.view)?.classList.add('tutorial-focus');const group=groups[s.view]||'panel',nav=doc.querySelector('.nav button[data-nav-group="'+group+'"]')||doc.querySelector('.sidebar-utility button[data-nav-group="'+group+'"]');nav?.classList.add('tutorial-nav-focus');if($('tutorialContent'))$('tutorialContent').innerHTML='<div class="tutorial-kicker">PORQUINHO · GUIA INTERACTIVO · '+String(i+1).padStart(2,'0')+' / '+steps.length+'</div><h2 id="tutorialTitle">'+esc(String(s.title||'').replace(/^\s*\d+\.\s*/,''))+'</h2><p>'+esc(s.text||'')+'</p><div class="tutorial-example">'+esc(s.example||'')+'</div><span class="tutorial-badge">'+esc(s.label||'')+'</span>';$('tutorialProgress')&&($('tutorialProgress').innerHTML=steps.map((_,j)=>'<i class="'+(j<=i?'done':'')+'"></i>').join(''));doc.querySelector('[data-action="tutorial-back"]')?.toggleAttribute('disabled',i===0);const n=doc.querySelector('[data-action="tutorial-next"]');if(n)n.textContent=i===steps.length-1?'Concluir guia ✓':'Próximo passo →'};
function switchModule(route){
 const raw=String(route||'dashboard');if(raw==='tutorials'){openTutorials();closeDrawer();return 'tutorials'}
 const target=raw==='occasional'?'income':raw==='recurring'?'routines':(titles[raw]?raw:'dashboard');
 if(typeof originalSwitch==='function')originalSwitch(base[target]||'dashboard');
 doc.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id==='view-'+target));
 try{currentView=target}catch(_){}
 const title=$('pageTitle'),code=$('viewCode');if(title)title.textContent=titles[target][0];if(code)code.textContent=titles[target][1];
 doc.querySelectorAll('[data-nav-module]').forEach(b=>{const active=b.dataset.navModule===target;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 if(target==='income'){mountIncomeAreas();setIncomePane(raw==='occasional'?'occasional':'sources')}
 else if(target==='movements'){mountMovementWorkspace('movements')}
 else if(target==='expenses'){mountMovementWorkspace('expenses')}
 else if(target==='accounts'){mount();renderAccounts()}
 else if(target==='cards'){root.pfxV11Render?.();mount()}
 else if(target==='goals'){mount()}
 else if(target==='budget'){mount();root.renderPlanning?.()}
 else if(target==='routines'){mount()}
 else if(target==='forecast'){root.PORQUINHO_V16?.render?.();mountAnalysisAreas()}
 else if(target==='intelligence'){root.PORQUINHO_V16?.render?.();mountAnalysisAreas();renderIntelligence()}
 else if(target==='vault'){renderVault()}
 else if(target==='settings'){renderSetup();renderThemeSelector()}
 if(target==='expenses')renderExpenseSummary();
 closeDrawer();return target
}
root.switchView=switchModule;root.PORQUINHO_NAV={switchView,isFreshProfile:fresh,initialRoute:()=>switchModule(fresh()?'settings':'dashboard'),groupForView:x=>groups[x]||'panel',mountLegacyModules:mount,refreshExpenseSummary:renderExpenseSummary,applyTheme};
function onAction(a,b){
 const s=getState();
 if(a==='toggle-sidebar'){toggleSidebar();return true}
 if(a==='close-sidebar'){closeDrawer();return true}
 if(a==='open-tutorial-center'){openTutorials();return true}
 if(a==='close-tutorial-center'){closeTutorials();return true}
 if(a==='run-topic-tutorial'){runTopic(b.dataset.tutorialId);return true}
 if(a==='setup-opening'){switchModule('settings');$('openingChecking')?.scrollIntoView({behavior:'smooth',block:'center'});$('openingChecking')?.focus({preventScroll:true});return true}
 if(a==='setup-income'){switchModule('income');$('incomeSourceName')?.scrollIntoView({behavior:'smooth',block:'center'});$('incomeSourceName')?.focus({preventScroll:true});return true}
 if(a==='setup-categories'){switchModule('settings');$('categoryManager')?.scrollIntoView({behavior:'smooth',block:'center'});return true}
 if(a==='complete-initial-setup'&&s){s.settings=s.settings||{};s.settings.profileSetupComplete=true;s.settings.onboardingComplete=true;root.saveState?.();switchModule('dashboard');return true}
 if(a==='forecast-recalculate'){runScenario();return true}
 if(a==='tutorial'){openTutorials();return true}
 return false
}
doc.addEventListener('click',e=>{
 const theme=e.target.closest('[data-theme-choice]');if(theme){e.preventDefault();applyTheme(theme.dataset.themeChoice);renderThemeSelector();e.stopImmediatePropagation();return}
 const nav=e.target.closest('[data-nav-module]');if(nav){e.preventDefault();switchModule(nav.dataset.navModule);e.stopImmediatePropagation();return}
 const incomeTab=e.target.closest('[data-income-pane]');if(incomeTab){e.preventDefault();setIncomePane(incomeTab.dataset.incomePane);e.stopImmediatePropagation();return}
 const legacy=e.target.closest('[data-view]');if(legacy&&['movements','occasional','planning','recurring'].includes(legacy.dataset.view)){e.preventDefault();switchModule(legacy.dataset.view);e.stopImmediatePropagation();return}
 const b=e.target.closest('[data-action]');if(b&&onAction(b.dataset.action,b)){e.preventDefault();e.stopImmediatePropagation()}
},true);
doc.addEventListener('input',e=>{if(e.target.id==='tutorialSearch')renderTutorials()});
doc.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDrawer();closeTutorials()}});
$('sidebarScrim')?.addEventListener('click',closeDrawer);
function installCenter(){if($('tutorialCenter'))return;const n=doc.createElement('div');n.id='tutorialCenter';n.className='tutorial-center';n.setAttribute('aria-hidden','true');n.innerHTML='<div class="tutorial-center-dialog" role="dialog" aria-modal="true" aria-labelledby="tutorialCenterTitle"><div class="tutorial-center-head"><div><span class="setup-overline">CENTRAL DE APRENDIZAGEM</span><h2 id="tutorialCenterTitle">Escolha o que deseja aprender.</h2><p>Guias independentes, organizados por tarefa. Não precisa seguir todos nem concluir um curso inteiro.</p></div><button type="button" class="tutorial-center-close" data-action="close-tutorial-center" aria-label="Fechar">×</button></div><label class="tutorial-search-wrap"><span>⌕</span><input id="tutorialSearch" type="search" placeholder="Pesquisar um tutorial..."></label><div id="tutorialCatalog" class="tutorial-catalog"></div></div>';doc.body.appendChild(n)}
function init(){
 const mark=doc.createElement('span');mark.id='porqHubInstalled';mark.hidden=true;doc.body.appendChild(mark);
 let theme='dark';try{theme=root.localStorage.getItem(THEME_KEY)||'dark'}catch(_){}
 applyTheme(theme);installCenter();mountIncomeAreas();mountMovementWorkspace('movements');mount();
 root.PORQUINHO_V16?.render?.();mountAnalysisAreas();root.pfxV11Render?.();mount();
 if(fresh()&&!getState()?.settings?.profileSetupComplete)switchModule('settings');
 renderSetup();renderVault();renderThemeSelector();renderExpenseSummary();
 doc.querySelectorAll('#appSidebar [data-nav-module]').forEach(b=>b.setAttribute('aria-label',b.title||b.textContent.trim()));
}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(window);