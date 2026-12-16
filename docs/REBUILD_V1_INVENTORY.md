# Inventário de reconstrução — Porquinho Financeiro

**Destino:** Porquinho Financeiro V1, exactamente 15 módulos.  
**Referência histórica principal:** V16.3 (commit `445722533f9cfef1ee9ad94269fc332fcfb27a37`).  
**Referência funcional extraída mais recente:** V17.1 (commit `d5ae470a604fb4f06ae3b3310b3659984fd99455`).  
**Implementação activa em `main`:** fundação FINANCIAL Power 1.0 publicada em 16/12/2026. Ainda não representa o escopo funcional completo descrito neste inventário.

## 1. Leitura da referência

A V16.3 foi publicada como um ponto de entrada HTML com um payload JavaScript comprimido e incorporado no próprio documento. A evolução V17.1 permite auditar os comportamentos em fontes separadas: `js/app.js`, `js/porquinho-v13.js`, `js/porquinho-v15.js`, `js/financial-engine.js`, `js/porquinho-v16.js`, `js/responsive.js` e `js/navigation-hub.js`.

A V17.1 tinha 15 contentores de vista, mas a sua navegação e agrupamento não correspondiam à nova taxonomia pedida. A presença de 15 vistas antigas não significa que os 15 novos módulos estejam concluídos.

## 2. Inventário funcional de origem

### Núcleo e livro
- Estado base: configurações, saldos de abertura, salário de referência, fontes de renda, categorias, transacções, entradas avulsas pendentes, orçamentos, compromissos, metas, assinaturas, rotinas, exclusões de ocorrências, produtos, carrinho, histórico de compras, obrigações anuais e dados financeiros avançados.
- Livro: receitas, despesas e transferências; data, montante em cêntimos, descrição, observação, conta, categoria, subcategoria, origem e chaves de ligação.
- Contas históricas: conta principal e cofrinho; cartões aparecem como contas especiais com prefixo `credit:`.
- Operações de metas: aportes e retiradas geram transferências no livro, com vínculo à meta.
- Entradas avulsas: pendentes e revistas; conferência pode associar gastos e saldo restante; apenas o valor efectivamente confirmado é integrado no livro.
- Renda: múltiplas fontes, estados activa/interrompida/perdida, frequências mensais, duas vezes no mês, semanais, quinzenais, anuais e variáveis, ocorrências e confirmação de recebimento.

### Planeamento e obrigações
- Orçamentos mensais por categoria, modos de limite e estimativas adaptativas.
- Compromissos previstos, pagamentos únicos e recorrentes, adiamento, pagamentos anuais e histórico de ocorrências.
- Assinaturas e rotinas por dias do mês, com pausa, retoma, exclusão e preservação dos pagamentos já registados.
- Calendário financeiro com ocorrências previstas, pagas, ignoradas e vencidas.
- Contas domésticas de água e energia, leituras, pagamentos parciais, alocações por competência, reconciliação de atrasados e correcções de ciclos.
- Compras e abastecimento: produtos, lista/carrinho, quantidades, unidades, preço unitário, checkout, histórico, preços e correcções, estoque, fila de compras e lista de desejos.

### Protecção, património e projectos
- Protecção de renda: estimativa de despesas essenciais, reserva, simulação de perda/redução de renda, interrupção de fonte e plano de acção com tarefas, responsáveis, prioridades e prazos.
- Cartões de crédito: cartões, limites, utilização, compras, facturas, pagamentos e ligação ao livro.
- Planos de compra e parcelamento: preço à vista, desconto, preço final, entrada, parcelas, taxas, manutenção, horizonte de propriedade, comparação de custo de oportunidade e registo de pagamentos.
- Metas/cofrinhos, prioridade, alvo, prazo, distribuição simulada, aporte e resgate.
- Projectos, envelopes, obrigações familiares, despesas partilhadas, acertos entre pessoas, ofertas e atrasos de recebimento.
- Casos de educação/investimento pessoal e simulações de decisão.

### Inteligência e administração
- Motor financeiro transversal com fotografia partilhada, contextos por módulo, subscrição/invalidação de cache e cenários.
- Previsões até 12 meses, cenários, robustez por mediana/MAD, tendência Theil–Sen, sazonalidade com encolhimento, dispersão e faixas de incerteza.
- Estabilidade e dependência da renda, taxa de realização suavizada, concentração de fontes, reserva, cobertura, pequenas despesas, recorrências, excesso de orçamento, colisões de compromissos e padrões suspeitos.
- Auditoria de qualidade, possíveis duplicidades, IDs repetidos, categorias órfãs, compromissos incompletos, metas sem cobertura e datas/valores inválidos.
- Alertas configuráveis, recomendações, histórico de revisão, backup JSON, importação validada, exportação CSV, snapshots de desfazer e trilho de auditoria.
- Retenção de 36 meses: a implementação V15 agrega transacções antigas por mês/categoria/tipo e ajusta saldos de abertura antes de compactar o livro; preserva pagamentos de cartão/utilidades que ainda não estejam liquidados.

## 3. Correspondência obrigatória: exactamente 15 módulos

| Nº | Módulo V1 | Origem funcional a preservar | Responsabilidade canónica V1 |
|---:|---|---|---|
| 01 | Visão geral | `renderDashboard`, resumos de calendário, métricas e gráficos V16 | Painel consolidado; gráficos gerais apenas aqui. |
| 02 | Inteligência financeira | `financial-engine.js`, `porquinho-v16.js`, previsão e diagnóstico | Uma fotografia analítica partilhada, cenários, incerteza, anomalias e recomendações. |
| 03 | Fluxo financeiro | `transactions`, `renderMovements`, importação/exportação CSV | Livro universal e única fonte de verdade para movimentos realizados. |
| 04 | Entradas avulsas | `pendingIncome`, conferência e reconciliação | Recebimentos extraordinários, pendentes, confirmados e reconciliados. |
| 05 | Renda e trabalho | `incomeSources`, perfis, ocorrências, ofertas e histórico | Fontes de renda e confirmação de recebimentos. |
| 06 | Protecção financeira | `incomeSafety`, `modes`, cenários de choque e `recoverySteps` | Reserva, capacidade de sobrevivência e planos de resposta. |
| 07 | Orçamento | `budgets`, modos de limite, premissas adaptativas | Limites de acompanhamento por categoria/subcategoria. |
| 08 | Compromissos | `plannedPayments`, obrigações anuais, adiamentos e parcelas | Obrigações com estados e ciclo de vida explícitos. |
| 09 | Rotinas e assinaturas | `subscriptions`, `routines`, auditoria e lembretes | Regras de recorrência; previsões não lançam despesas. |
| 10 | Calendário financeiro | ocorrências de renda, compromissos, recorrências e calendário de utilidades | Agenda cronológica derivada das fontes canónicas. |
| 11 | Compras e abastecimento | produtos, carrinho, histórico, preços, stock, filas e desejos | Listas/simulações isoladas até ao checkout confirmado. |
| 12 | Cofre e reservas | contas monitorizadas, metas protegidas, aportes/resgates e piso de reserva | Alocação coberta e transferências únicas no livro. |
| 13 | Metas e projectos | metas, projectos, envelopes, partilhas e obrigações familiares | Acompanhamento de objectivos sem duplicar lançamentos. |
| 14 | Crédito e património | cartões, facturas, utilidades, planos parcelados, activos/passivos e amortização | Modelo explícito de dívida, consumo, factura e pagamento. |
| 15 | Administração e integridade | configurações, categorias, saldos de abertura, retenção, auditoria, backups e recuperação | Gestão do sistema, validação e recuperação segura. |

## 4. Achados técnicos confirmados na V17.1

1. `js/app.js` tinha aproximadamente 628 KB e 2.500 linhas, concentrando estado, persistência, migração, interface, eventos, cálculos e formulários.
2. A aplicação carregava sete scripts clássicos numa ordem obrigatória e oito folhas CSS. Extensões consultavam funções e estado globais, o que criava acoplamento implícito.
3. A navegação antiga utilizava sidebar e agrupamentos de vistas; a V1 deve usar navegação horizontal no desktop e barra inferior fixa, apenas com ícones, no telemóvel.
4. O estado histórico usava `porquinho.financeiro.v4`, com fallback para `porquinho.financeiro.v3`, e declarava `SCHEMA_VERSION=10`.
5. A rotina de leitura antiga definia a versão do esquema no estado carregado e, em falha de leitura, devolvia um estado inicial em memória. A chave original não era necessariamente apagada, mas a interface podia aparentar estar vazia. A V1 deve mostrar um estado de recuperação explícito e nunca apresentar dados vazios como se fossem uma leitura bem-sucedida.
6. A retenção V15 usava uma janela de 36 meses e compactava o livro em resumos mensais, ajustando os saldos de abertura. A nova implementação deve preservar a semântica contabilística e auditar a compactação antes de a executar.
7. O motor V17.1 já continha uma bateria relevante de testes sobre transferências, metas sem cobertura, valores extremos, compromissos, cartões, duplicidades, entradas pendentes, cenários e ausência de mutação. Esses casos são requisitos de regressão, não devem ser descartados.
8. A primeira fundação publicada em V1 simplificou o produto para seis vistas e não implementa os domínios avançados. Ela é apenas uma base técnica transitória e não satisfaz o resultado final solicitado.

## 5. Riscos e correcções obrigatórias

- **Fonte de verdade única:** nenhum módulo pode manter uma segunda cópia contabilística de receitas, despesas ou transferências.
- **Cartões:** compra, reconhecimento de consumo, geração de factura e pagamento precisam de eventos relacionados e regras de contabilização explícitas.
- **Metas:** valores alocados não podem exceder o saldo real coberto; aporte/resgate e alteração da meta devem ser atómicos.
- **Recorrências:** cada ocorrência tem chave idempotente estável; gerar previsão nunca cria transacção.
- **Compromissos:** adiar altera vencimento/estado, não o estado de pagamento.
- **Migração:** detectar formato, validar integralmente, gerar cópia de segurança, migrar em memória, comparar contagens e saldos, só então confirmar a nova versão.
- **Retenção:** arquivar apenas períodos fechados e liquidados; conservar agregados auditáveis, IDs/chaves de referência e reconciliação dos saldos.
- **Falhas de armazenamento:** bloquear operações que não possam ser persistidas; nunca substituir dados inválidos por um estado vazio silenciosamente.
- **Projecções:** indicar premissas, observações disponíveis, horizonte e limitações; ausência de dados deve resultar em “insuficiente”, não em números fabricados.

## 6. Critério de conclusão da auditoria

A auditoria de referência está suficientemente mapeada para iniciar a extracção do domínio, mas não equivale à conclusão da reconstrução. Cada domínio deverá ter modelo, serviço, validação, testes unitários e testes de integração antes de ser ligado à interface dos 15 módulos.
