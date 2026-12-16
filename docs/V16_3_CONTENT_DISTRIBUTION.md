# Distribuição integral de conteúdo: V16.3 para os 15 módulos

Fonte de referência: `porquinho_financeiro_v16_3_centro_analitico_compacto.html`. Este documento e a matriz executável registam os destinos funcionais atribuídos aos conteúdos identificados durante a análise do projecto. A cobertura dos títulos não deve ser confundida com uma auditoria integral de cada comportamento interno nem com a migração campo a campo de todos os dados.

## O que existia na origem

A navegação apresentava seis botões, mas o produto continha nove vistas completas: `dashboard`, `movements`, `planning`, `intelligence`, `recurring`, `income`, `occasional`, `vault` e `settings`. A auditoria identificou ainda 116 identificadores estáticos de acção `data-action`. O inventário de origem também inclui cabeçalhos, subsecções dinâmicas e camadas de versão V11 a V16.

## Distribuição dos quinze módulos

### 01. Visão geral (`overview`)

**Origem principal:** dashboard.

Painel mensal consolidado, caixa, tendências e actividade recente.

- **Resultado e posição financeira:** Receitas, despesas, resultado, saldos por conta, liquidez livre, património estimado e taxa de poupança.
- **Composição do consumo:** Categorias, maiores despesas, limites em acompanhamento e comparação entre períodos.
- **Calendário resumido:** Salário previsto, recebimentos, compromissos, assinaturas, rotinas, cartões e contas domésticas.
- **Actividade e memória:** Movimentações recentes, compras recentes, acontecimentos e fecho do período.

### 02. Inteligência financeira (`intelligence`)

**Origem principal:** intelligence.

Motor analítico transversal com previsões, cenários, estabilidade, alertas e recomendações.

- **Previsões e trajectórias:** Projecções de saldo de 3 a 12 meses, tendência, sazonalidade, liquidez livre e intervalos de incerteza.
- **Cenários e stress tests:** Cenários conservador, moderado e optimista; queda de renda, aumento de despesas e comparação de decisões.
- **Estabilidade e resiliência:** Cobertura da reserva, taxa de poupança, concentração da renda, peso dos compromissos e meses críticos.
- **Comportamento de despesas:** Pequenos gastos, despesas repetidas, variação do custo de vida, ticket médio, ranking e limites adaptativos.
- **Alertas e recomendações:** Anomalias, colisões de calendário, vencimentos, alertas de qualidade e acções sugeridas.
- **Integridade analítica:** Conciliação previsto versus realizado, confiabilidade dos recebimentos e limites dos dados.

### 03. Fluxo financeiro (`cashflow`)

**Origem principal:** movements.

Livro universal de receitas, despesas e transferências, com classificação, procura e controlo de alterações.

- **Livro de movimentos:** Criar, consultar, editar, filtrar, procurar e classificar receitas, despesas e transferências.
- **Classificação e qualidade:** Categorias, subcategorias, notas, origem, despesas partilhadas e metadados.
- **Conciliação e reversão:** Movimentos ligados a pagamentos, entradas, metas, cartões, compras e projectos.
- **Exportação do período:** Exportação CSV por período e pesquisa global.

### 04. Entradas avulsas (`occasional-income`)

**Origem principal:** occasional.

Recebimentos não recorrentes em conferência, confirmados e reconciliados sem duplicação.

- **Registar uma entrada:** Presentes, vendas, reembolsos, rendimentos extraordinários e trabalho pontual.
- **Aguardando conferência:** Dinheiro recebido mas ainda não confirmado como disponível; não entra no saldo.
- **Conferência de disponibilidade:** Quanto permanece, quanto foi consumido e despesas associadas à entrada.
- **Entradas conferidas:** Histórico, saldo restante e reconciliação posterior.

### 05. Renda e trabalho (`income-work`)

**Origem principal:** income.

Fontes recorrentes e variáveis, salário, contratos, propostas, rendimentos autónomos e atrasos.

- **Fontes e perfis de renda:** Emprego, contratos, trabalho autónomo, benefícios, frequência, datas, estado e histórico remuneratório.
- **Calendário de recebimentos:** Dia de pagamento, previsões por fonte, ocorrências e confirmação do valor recebido.
- **Ofertas e contratos:** Comparação de remuneração líquida, benefícios, custos, horas, duração e condições.
- **Serviços autónomos:** Clientes, serviços, receitas, custos associados, lucro e rendimento por hora.
- **Atrasos e divergências:** Recebimentos atrasados, esperado versus realizado, chegada e histórico.

### 06. Protecção financeira (`financial-protection`)

**Origem principal:** conteúdo repartido de outras vistas.

Reserva de segurança, cenários de perda/redução de renda e planos práticos de recuperação.

- **Reserva de emergência:** Meses de cobertura, despesas essenciais, piso de liquidez e lacuna de cobertura.
- **Choque de renda:** Simular perda total ou parcial de fonte, duração do choque e alternativas.
- **Modo de emergência e renda reduzida:** Orçamento essencial, corte discricionário e modo de contenção com premissas explícitas.
- **Plano de resposta:** Checklist, responsáveis, prioridades, prazos, progresso e revisões.

### 07. Orçamento (`budget`)

**Origem principal:** planning.

Limites por categoria, planeado versus realizado, envelopes e modos de disciplina.

- **Orçamento por categoria:** Limites mensais, subcategorias, consumo, restante e excesso.
- **Planeado versus realizado:** Comparação dos valores previstos com despesas confirmadas.
- **Envelopes e distribuição:** Alocação por envelope, categoria essencial, prioridade e importância.
- **Limites adaptativos:** Estimativas por histórico, perfil de disciplina e cenários.
- **Modos de disciplina:** Flexível, equilibrado, rigoroso e austeridade; modo automático ou manual.

### 08. Compromissos (`commitments`)

**Origem principal:** conteúdo repartido de outras vistas.

Obrigações únicas, anuais, familiares, contas domésticas e despesas com vencimento.

- **Compromissos a vencer:** Obrigações previstas, estado, vencimento, pagamento, adiamento e histórico.
- **Obrigações anuais:** Impostos, matrículas, seguros, renovações, manutenção e pagamentos anuais.
- **Obrigações familiares e partilhadas:** Despesas familiares, responsável, valor, vencimento, pagamento e acerto.
- **Contas domésticas:** Água, energia, gás, internet, telefone, aluguel, ciclos e valores fixos/variáveis.
- **Atrasos e saldo transportado:** Pagamentos parciais, saldos anteriores, abatimentos e reconciliação.

### 09. Rotinas e assinaturas (`routines`)

**Origem principal:** recurring.

Assinaturas, cobranças mensais, rotinas por dia, ocorrências recorrentes e auditoria de contratos.

- **Assinaturas e cobranças:** Valor, periodicidade, renovação, duração, utilização e prioridade.
- **Rotinas por calendário:** Despesas e tarefas por dia, semana, quinzena, mês ou ano.
- **Ocorrências e excepções:** Gerar, pagar, ignorar, saltar, reactivar ou reagendar sem duplicidade.
- **Auditoria de assinaturas:** Custo anualizado, redundância, utilidade, cancelamento e poupança.

### 10. Calendário financeiro (`calendar`)

**Origem principal:** conteúdo repartido de outras vistas.

Agenda cronológica unificada, derivada das fontes de renda e obrigações.

- **Calendário mensal:** Recebimentos, salário, compromissos, obrigações anuais, assinaturas e rotinas.
- **Radar de 7 dias:** Próximos vencimentos, entradas, pagamentos e colisões.
- **Agenda de cartões e utilidades:** Fecho, vencimento, facturas, ciclos domésticos e leituras previstas.
- **Lembretes personalizados:** Alertas por data, antecedência, gravidade e repetição.

### 11. Compras e abastecimento (`shopping`)

**Origem principal:** conteúdo repartido de outras vistas.

Planeamento de compras, abastecimento, pesquisa de preços, stock, listas e decisões de aquisição.

- **Produtos e abastecimento:** Catálogo, compras em massa, quantidades, unidades, preços e reposição.
- **Lista e carrinho:** Adicionar, remover, limpar, comparar e fechar compra com valores reais.
- **Histórico de preços:** Observações, evolução, correcções, comparação e inflação pessoal.
- **Stock e reposição:** Quantidade disponível, nível mínimo, consumo e produtos a repor.
- **Lista de desejos e pausa de impulso:** Compras desejadas, prioridade, justificativa, adiamento e reavaliação.
- **Planos de compra:** Preço à vista, entrada, desconto, parcelas, taxas, manutenção e custo total.

### 12. Cofre e reservas (`vault`)

**Origem principal:** vault.

Contas, cofrinhos, reserva livre, metas de poupança e alocação protegida.

- **Contas e saldos:** Conta principal, poupança, reservas e saldos reconciliados.
- **Objectivos de poupança:** Meta, prioridade, valor guardado, prazo e progresso.
- **Distribuição inteligente:** Simular alocação sem exceder o dinheiro livre ou o alvo.
- **Reserva livre e movimentos:** Aportes, resgates, valor não alocado e histórico de transferências.

### 13. Metas e projectos (`goals-projects`)

**Origem principal:** conteúdo repartido de outras vistas.

Objectivos, projectos, despesas associadas, educação, partilhas e planos familiares.

- **Metas e camadas de reserva:** Metas concorrentes, prioridades, alocação combinada, aportes e retiradas.
- **Projectos e orçamento:** Projectos, marcos, orçamento, despesas vinculadas, consumo e saldo.
- **Despesas partilhadas:** Participantes, proporções, valores devidos, liquidação e acertos.
- **Investimento em educação:** Custo do curso, benefício, prazo de retorno, confiança e qualidade.
- **Objectivos de aquisição:** Compras desejadas, fundos específicos e cenários.

### 14. Crédito e património (`credit-assets`)

**Origem principal:** conteúdo repartido de outras vistas.

Cartões, facturas, parcelamentos, utilidades, activos, passivos, dívida e fecho mensal.

- **Cartões e facturas:** Limite, utilização, compras, ciclos, fecho, vencimento, prestações e pagamentos.
- **Parcelamentos e juros:** Planos de compra, parcelas futuras, custos, juros e dívida remanescente.
- **Contas domésticas e consumo:** Facturas, leituras, histórico, consumo, desvios e ciclos.
- **Património e activos:** Bens, aquisição, reavaliações, depreciação e histórico.
- **Passivos e amortização:** Dívidas, saldo, taxas, amortização, estratégias e simulação.
- **Fecho mensal:** Conferência de caixa, cartões, passivos, activos e qualidade.

### 15. Administração e integridade (`administration`)

**Origem principal:** settings.

Configurações, categorias, preferências, armazenamento, backups, auditoria e retenção.

- **Configurações e saldos de abertura:** Moeda, contas, saldo inicial, salário de referência, preferências e parâmetros.
- **Categorias e subcategorias:** Taxonomia, ícones, categorias essenciais, prioridade e importância.
- **Alertas e metodologia:** Limiares, zona de risco, metodologia de cálculo, premissas e limitações.
- **Integridade e armazenamento:** Validação, duplicidades, dados órfãos, consistência e estado do armazenamento.
- **Auditoria e recuperação:** Últimas alterações, desfazer, cópias, comparação e recuperação.
- **Retenção e arquivo histórico:** Política de 36 meses, fechos arquivados e reconciliação.
- **Ajuda e tutorial:** Orientações de utilização e regras financeiras.

## Vistas antigas e destino primário

| Vista antiga | Destino primário |
|---|---|
| `view-dashboard` | Visão geral |
| `view-movements` | Fluxo financeiro |
| `view-planning` | Orçamento |
| `view-intelligence` | Inteligência financeira |
| `view-recurring` | Rotinas e assinaturas |
| `view-income` | Renda e trabalho |
| `view-occasional` | Entradas avulsas |
| `view-vault` | Cofre e reservas |
| `view-settings` | Administração e integridade |

As partes que atravessam mais de um domínio foram divididas e aparecem em `relatedViews` na matriz executável.

## Camadas avançadas preservadas

- **Base V10:** configurações, saldos de abertura, salário, fontes de renda, categorias, movimentos, entradas pendentes, orçamentos, compromissos, metas, assinaturas, rotinas, exclusões de ocorrências, produtos, carrinho, histórico de compras, obrigações anuais e estrutura avançada.
- **PFX Advanced:** planos de compra, lista de desejos, auditoria de assinaturas, educação, cenários, despesas partilhadas, metadados, envelopes, projectos, obrigações familiares, revisões, passos de recuperação, ofertas, atrasos, serviços, camadas de metas, reservas, perfis, premissas, preferências, alertas e lembretes.
- **V11:** cartões, facturas, pagamentos e contas domésticas recorrentes.
- **V12:** leituras de contador, activos, passivos/dívidas, amortização, fecho mensal, alertas revistos e parâmetros de previsão/consumo.
- **V14:** histórico/correcção de preços, stock, fila de compras e pausa de compras por impulso.
- **V15:** modos de orçamento, disciplina, automação e arquivo de retenção de 36 meses.
- **V16 FIG:** apresentação de trajectória, intervalo e cenários. A camada de apresentação não substitui o livro contabilístico.

## Inventário exacto de cabeçalhos e painéis

Além das descrições de domínio, o código mantém uma lista dos **150 cabeçalhos e títulos de painel distintos** catalogados durante a análise. Cada título tem um destino único na matriz de auditoria. Esta lista permanece no código e nesta documentação apenas para rastreabilidade; não é renderizada como uma lista no produto. Os módulos mostram formulários, controlos, cálculos e gestores operacionais no lugar do inventário textual.

O teste de distribuição verifica a contagem de 150 títulos, a unicidade e a presença de pelo menos um título em cada módulo.

## Operações antigas com destino definido

A lista abaixo contém os identificadores exactos extraídos de `data-action`. Cada um está atribuído a exactamente um módulo e coberto por `tests/module-content-distribution.test.js`.

### Visão geral

`global-search`, `go-view`, `open-notifications`, `search-open-result`

### Inteligência financeira

`apply-smart-suggestion`, `pfx-review-quarterly`, `pfx-review-weekly`, `pfx-delete-scenario`

### Fluxo financeiro

`new-transaction`, `edit-tx`, `delete-tx`, `export-csv`

### Entradas avulsas

`new-occasional`, `review-income`, `delete-pending`, `reconcile-income`, `save-income-reconciliation`, `save-review-income`, `set-review-remaining`

### Renda e trabalho

`income-confirm-receipt`, `income-edit-source`, `income-focus-form`, `income-lose-source`, `income-pause-source`, `income-reactivate-source`, `income-reset-form`, `pfx-delete-offer`, `pfx-delete-delay`, `pfx-received-delay`, `pfx-delete-service`

### Protecção financeira

`pfx-delete-recovery`, `pfx-toggle-recovery`, `pfx-save-emergency-mode`, `pfx-save-reduced-mode`

### Orçamento

`apply-adaptive-budgets`, `pfx-delete-envelope`

### Compromissos

`new-bill`, `pay-bill`, `delete-annual`, `pay-annual`, `reschedule-annual`, `save-annual-payment`, `save-annual-reschedule`, `save-bill-payment`, `pfx-delete-family`, `pfx-pay-family`

### Rotinas e assinaturas

`new-routine`, `save-routine`, `edit-routine`, `delete-routine`, `pause-routine`, `resume-routine`, `new-subscription`, `save-subscription`, `edit-subscription`, `delete-subscription`, `pause-subscription`, `resume-subscription`

### Calendário financeiro

`pay-scheduled`, `save-scheduled-payment`, `skip-scheduled`, `unskip-scheduled`, `pfx-toggle-reminder`

### Compras e abastecimento

`checkout-market`, `clear-market-list`, `remove-market-item`, `use-market-product`, `pfx-add-wishlist-item`, `pfx-archive-purchase`, `pfx-delete-purchase`, `pfx-edit-purchase`, `pfx-pay-purchase`, `pfx-pay-purchase-entry`, `pfx-reset-purchase`, `pfx-delete-wishlist`, `pfx-edit-wishlist`, `pfx-remove-wishlist-item`, `pfx-reset-wishlist`, `pfx-toggle-wishlist`

### Cofre e reservas

`new-goal`, `delete-goal`, `edit-goal`, `goal-contribute`, `goal-withdraw`, `save-goal-priority`, `pfx-vault-free-add`, `pfx-vault-free-withdraw`, `apply-goal-allocation`

### Metas e projectos

`pfx-delete-education`, `pfx-delete-project`, `pfx-edit-project`, `pfx-reset-project`, `pfx-delete-share`, `pfx-settle-share`

### Crédito e património

`pfx-v11-delete-card`, `pfx-v11-edit-card`, `pfx-v11-pay-card`, `pfx-v11-toggle-card`, `pfx-v11-delete-utility`, `pfx-v11-edit-utility`, `pfx-v11-pay-utility`, `pfx-v12-delete-asset`, `pfx-v12-delete-debt`, `pfx-v12-delete-reading`, `pfx-v12-edit-debt`, `pfx-v12-focus-reading`, `pfx-v12-reopen-month`, `pfx-v12-save-debt-edit`

### Administração e integridade

`export-json`, `reset-data`, `tutorial`, `tutorial-back`, `tutorial-next`, `tutorial-skip`, `undo-last-change`, `pfx-delete-reminder`

## Migração e preservação

O esquema V4 cria `financialWorkspace` com colecções tipadas para os domínios adicionais. O importador converte movimentos que satisfazem as regras de tipo, conta, valor e data; mapeia as colecções conhecidas; mantém PFX/V11/V12/V14/V15 em áreas próprias; e conserva o objecto de origem integral em `financialWorkspace.legacySource`. Movimentos não normalizados são reportados, não inventados nem apagados do arquivo de origem.

As secções dos módulos mostram a contagem e uma pequena prévia dos dados actualmente disponíveis. Quando não há registos, a interface informa isso explicitamente. A matriz de destino não transforma uma operação antiga em funcionalidade reimplementada automaticamente: os handlers ainda precisam de ser portados, ligados à interface e testados.

## Critério de conclusão

A distribuição estrutural cobre as nove vistas e 116 acções antigas. A reconstrução funcional só poderá ser considerada concluída quando as operações associadas a cada secção tiverem comandos V1, validação, UI e testes próprios, incluindo importação/reconciliação campo a campo de esquemas antigos ainda desconhecidos.
