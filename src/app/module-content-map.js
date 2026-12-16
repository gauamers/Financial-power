import { MODULES } from "./module-registry.js";
export const MODULE_CONTENT = Object.freeze({
  "overview": {
    "label": "Visão geral",
    "legacyViews": [
      "dashboard"
    ],
    "relatedViews": [],
    "description": "Painel mensal consolidado, caixa, tendências e actividade recente.",
    "sections": [
      [
        "Resultado e posição financeira",
        "Receitas, despesas, resultado, saldos por conta, liquidez livre, património estimado e taxa de poupança."
      ],
      [
        "Composição do consumo",
        "Categorias, maiores despesas, limites em acompanhamento e comparação entre períodos."
      ],
      [
        "Calendário resumido",
        "Salário previsto, recebimentos, compromissos, assinaturas, rotinas, cartões e contas domésticas."
      ],
      [
        "Actividade e memória",
        "Movimentações recentes, compras recentes, acontecimentos e fecho do período."
      ]
    ]
  },
  "intelligence": {
    "label": "Inteligência financeira",
    "legacyViews": [
      "intelligence"
    ],
    "relatedViews": [
      "dashboard"
    ],
    "description": "Motor analítico transversal com previsões, cenários, estabilidade, alertas e recomendações.",
    "sections": [
      [
        "Previsões e trajectórias",
        "Projecções de saldo de 3 a 12 meses, tendência, sazonalidade, liquidez livre e intervalos de incerteza."
      ],
      [
        "Cenários e stress tests",
        "Cenários conservador, moderado e optimista; queda de renda, aumento de despesas e comparação de decisões."
      ],
      [
        "Estabilidade e resiliência",
        "Cobertura da reserva, taxa de poupança, concentração da renda, peso dos compromissos e meses críticos."
      ],
      [
        "Comportamento de despesas",
        "Pequenos gastos, despesas repetidas, variação do custo de vida, ticket médio, ranking e limites adaptativos."
      ],
      [
        "Alertas e recomendações",
        "Anomalias, colisões de calendário, vencimentos, alertas de qualidade e acções sugeridas."
      ],
      [
        "Integridade analítica",
        "Conciliação previsto versus realizado, confiabilidade dos recebimentos e limites dos dados."
      ]
    ]
  },
  "cashflow": {
    "label": "Fluxo financeiro",
    "legacyViews": [
      "movements"
    ],
    "relatedViews": [],
    "description": "Livro universal de receitas, despesas e transferências, com classificação, procura e controlo de alterações.",
    "sections": [
      [
        "Livro de movimentos",
        "Criar, consultar, editar, filtrar, procurar e classificar receitas, despesas e transferências."
      ],
      [
        "Classificação e qualidade",
        "Categorias, subcategorias, notas, origem, despesas partilhadas e metadados."
      ],
      [
        "Conciliação e reversão",
        "Movimentos ligados a pagamentos, entradas, metas, cartões, compras e projectos."
      ],
      [
        "Exportação do período",
        "Exportação CSV por período e pesquisa global."
      ]
    ]
  },
  "occasional-income": {
    "label": "Entradas avulsas",
    "legacyViews": [
      "occasional"
    ],
    "relatedViews": [
      "movements"
    ],
    "description": "Recebimentos não recorrentes em conferência, confirmados e reconciliados sem duplicação.",
    "sections": [
      [
        "Registar uma entrada",
        "Presentes, vendas, reembolsos, rendimentos extraordinários e trabalho pontual."
      ],
      [
        "Aguardando conferência",
        "Dinheiro recebido mas ainda não confirmado como disponível; não entra no saldo."
      ],
      [
        "Conferência de disponibilidade",
        "Quanto permanece, quanto foi consumido e despesas associadas à entrada."
      ],
      [
        "Entradas conferidas",
        "Histórico, saldo restante e reconciliação posterior."
      ]
    ]
  },
  "income-work": {
    "label": "Renda e trabalho",
    "legacyViews": [
      "income"
    ],
    "relatedViews": [],
    "description": "Fontes recorrentes e variáveis, salário, contratos, propostas, rendimentos autónomos e atrasos.",
    "sections": [
      [
        "Fontes e perfis de renda",
        "Emprego, contratos, trabalho autónomo, benefícios, frequência, datas, estado e histórico remuneratório."
      ],
      [
        "Calendário de recebimentos",
        "Dia de pagamento, previsões por fonte, ocorrências e confirmação do valor recebido."
      ],
      [
        "Ofertas e contratos",
        "Comparação de remuneração líquida, benefícios, custos, horas, duração e condições."
      ],
      [
        "Serviços autónomos",
        "Clientes, serviços, receitas, custos associados, lucro e rendimento por hora."
      ],
      [
        "Atrasos e divergências",
        "Recebimentos atrasados, esperado versus realizado, chegada e histórico."
      ]
    ]
  },
  "financial-protection": {
    "label": "Protecção financeira",
    "legacyViews": [],
    "relatedViews": [
      "income",
      "intelligence"
    ],
    "description": "Reserva de segurança, cenários de perda/redução de renda e planos práticos de recuperação.",
    "sections": [
      [
        "Reserva de emergência",
        "Meses de cobertura, despesas essenciais, piso de liquidez e lacuna de cobertura."
      ],
      [
        "Choque de renda",
        "Simular perda total ou parcial de fonte, duração do choque e alternativas."
      ],
      [
        "Modo de emergência e renda reduzida",
        "Orçamento essencial, corte discricionário e modo de contenção com premissas explícitas."
      ],
      [
        "Plano de resposta",
        "Checklist, responsáveis, prioridades, prazos, progresso e revisões."
      ]
    ]
  },
  "budget": {
    "label": "Orçamento",
    "legacyViews": [
      "planning"
    ],
    "relatedViews": [
      "intelligence"
    ],
    "description": "Limites por categoria, planeado versus realizado, envelopes e modos de disciplina.",
    "sections": [
      [
        "Orçamento por categoria",
        "Limites mensais, subcategorias, consumo, restante e excesso."
      ],
      [
        "Planeado versus realizado",
        "Comparação dos valores previstos com despesas confirmadas."
      ],
      [
        "Envelopes e distribuição",
        "Alocação por envelope, categoria essencial, prioridade e importância."
      ],
      [
        "Limites adaptativos",
        "Estimativas por histórico, perfil de disciplina e cenários."
      ],
      [
        "Modos de disciplina",
        "Flexível, equilibrado, rigoroso e austeridade; modo automático ou manual."
      ]
    ]
  },
  "commitments": {
    "label": "Compromissos",
    "legacyViews": [],
    "relatedViews": [
      "planning"
    ],
    "description": "Obrigações únicas, anuais, familiares, contas domésticas e despesas com vencimento.",
    "sections": [
      [
        "Compromissos a vencer",
        "Obrigações previstas, estado, vencimento, pagamento, adiamento e histórico."
      ],
      [
        "Obrigações anuais",
        "Impostos, matrículas, seguros, renovações, manutenção e pagamentos anuais."
      ],
      [
        "Obrigações familiares e partilhadas",
        "Despesas familiares, responsável, valor, vencimento, pagamento e acerto."
      ],
      [
        "Contas domésticas",
        "Água, energia, gás, internet, telefone, aluguel, ciclos e valores fixos/variáveis."
      ],
      [
        "Atrasos e saldo transportado",
        "Pagamentos parciais, saldos anteriores, abatimentos e reconciliação."
      ]
    ]
  },
  "routines": {
    "label": "Rotinas e assinaturas",
    "legacyViews": [
      "recurring"
    ],
    "relatedViews": [
      "planning"
    ],
    "description": "Assinaturas, cobranças mensais, rotinas por dia, ocorrências recorrentes e auditoria de contratos.",
    "sections": [
      [
        "Assinaturas e cobranças",
        "Valor, periodicidade, renovação, duração, utilização e prioridade."
      ],
      [
        "Rotinas por calendário",
        "Despesas e tarefas por dia, semana, quinzena, mês ou ano."
      ],
      [
        "Ocorrências e excepções",
        "Gerar, pagar, ignorar, saltar, reactivar ou reagendar sem duplicidade."
      ],
      [
        "Auditoria de assinaturas",
        "Custo anualizado, redundância, utilidade, cancelamento e poupança."
      ]
    ]
  },
  "calendar": {
    "label": "Calendário financeiro",
    "legacyViews": [],
    "relatedViews": [
      "recurring",
      "dashboard",
      "planning",
      "income"
    ],
    "description": "Agenda cronológica unificada, derivada das fontes de renda e obrigações.",
    "sections": [
      [
        "Calendário mensal",
        "Recebimentos, salário, compromissos, obrigações anuais, assinaturas e rotinas."
      ],
      [
        "Radar de 7 dias",
        "Próximos vencimentos, entradas, pagamentos e colisões."
      ],
      [
        "Agenda de cartões e utilidades",
        "Fecho, vencimento, facturas, ciclos domésticos e leituras previstas."
      ],
      [
        "Lembretes personalizados",
        "Alertas por data, antecedência, gravidade e repetição."
      ]
    ]
  },
  "shopping": {
    "label": "Compras e abastecimento",
    "legacyViews": [],
    "relatedViews": [
      "planning"
    ],
    "description": "Planeamento de compras, abastecimento, pesquisa de preços, stock, listas e decisões de aquisição.",
    "sections": [
      [
        "Produtos e abastecimento",
        "Catálogo, compras em massa, quantidades, unidades, preços e reposição."
      ],
      [
        "Lista e carrinho",
        "Adicionar, remover, limpar, comparar e fechar compra com valores reais."
      ],
      [
        "Histórico de preços",
        "Observações, evolução, correcções, comparação e inflação pessoal."
      ],
      [
        "Stock e reposição",
        "Quantidade disponível, nível mínimo, consumo e produtos a repor."
      ],
      [
        "Lista de desejos e pausa de impulso",
        "Compras desejadas, prioridade, justificativa, adiamento e reavaliação."
      ],
      [
        "Planos de compra",
        "Preço à vista, entrada, desconto, parcelas, taxas, manutenção e custo total."
      ]
    ]
  },
  "vault": {
    "label": "Cofre e reservas",
    "legacyViews": [
      "vault"
    ],
    "relatedViews": [
      "dashboard"
    ],
    "description": "Contas, cofrinhos, reserva livre, metas de poupança e alocação protegida.",
    "sections": [
      [
        "Contas e saldos",
        "Conta principal, poupança, reservas e saldos reconciliados."
      ],
      [
        "Objectivos de poupança",
        "Meta, prioridade, valor guardado, prazo e progresso."
      ],
      [
        "Distribuição inteligente",
        "Simular alocação sem exceder o dinheiro livre ou o alvo."
      ],
      [
        "Reserva livre e movimentos",
        "Aportes, resgates, valor não alocado e histórico de transferências."
      ]
    ]
  },
  "goals-projects": {
    "label": "Metas e projectos",
    "legacyViews": [],
    "relatedViews": [
      "vault",
      "planning"
    ],
    "description": "Objectivos, projectos, despesas associadas, educação, partilhas e planos familiares.",
    "sections": [
      [
        "Metas e camadas de reserva",
        "Metas concorrentes, prioridades, alocação combinada, aportes e retiradas."
      ],
      [
        "Projectos e orçamento",
        "Projectos, marcos, orçamento, despesas vinculadas, consumo e saldo."
      ],
      [
        "Despesas partilhadas",
        "Participantes, proporções, valores devidos, liquidação e acertos."
      ],
      [
        "Investimento em educação",
        "Custo do curso, benefício, prazo de retorno, confiança e qualidade."
      ],
      [
        "Objectivos de aquisição",
        "Compras desejadas, fundos específicos e cenários."
      ]
    ]
  },
  "credit-assets": {
    "label": "Crédito e património",
    "legacyViews": [],
    "relatedViews": [
      "planning",
      "intelligence"
    ],
    "description": "Cartões, facturas, parcelamentos, utilidades, activos, passivos, dívida e fecho mensal.",
    "sections": [
      [
        "Cartões e facturas",
        "Limite, utilização, compras, ciclos, fecho, vencimento, prestações e pagamentos."
      ],
      [
        "Parcelamentos e juros",
        "Planos de compra, parcelas futuras, custos, juros e dívida remanescente."
      ],
      [
        "Contas domésticas e consumo",
        "Facturas, leituras, histórico, consumo, desvios e ciclos."
      ],
      [
        "Património e activos",
        "Bens, aquisição, reavaliações, depreciação e histórico."
      ],
      [
        "Passivos e amortização",
        "Dívidas, saldo, taxas, amortização, estratégias e simulação."
      ],
      [
        "Fecho mensal",
        "Conferência de caixa, cartões, passivos, activos e qualidade."
      ]
    ]
  },
  "administration": {
    "label": "Administração e integridade",
    "legacyViews": [
      "settings"
    ],
    "relatedViews": [],
    "description": "Configurações, categorias, preferências, armazenamento, backups, auditoria e retenção.",
    "sections": [
      [
        "Configurações e saldos de abertura",
        "Moeda, contas, saldo inicial, salário de referência, preferências e parâmetros."
      ],
      [
        "Categorias e subcategorias",
        "Taxonomia, ícones, categorias essenciais, prioridade e importância."
      ],
      [
        "Alertas e metodologia",
        "Limiares, zona de risco, metodologia de cálculo, premissas e limitações."
      ],
      [
        "Integridade e armazenamento",
        "Validação, duplicidades, dados órfãos, consistência e estado do armazenamento."
      ],
      [
        "Auditoria e recuperação",
        "Últimas alterações, desfazer, cópias, comparação e recuperação."
      ],
      [
        "Retenção e arquivo histórico",
        "Política de 36 meses, fechos arquivados e reconciliação."
      ],
      [
        "Ajuda e tutorial",
        "Orientações de utilização e regras financeiras."
      ]
    ]
  }
});
export const LEGACY_ACTION_OWNERS = Object.freeze({
  "overview": [
    "global-search",
    "go-view",
    "open-notifications",
    "search-open-result"
  ],
  "intelligence": [
    "apply-smart-suggestion",
    "pfx-review-quarterly",
    "pfx-review-weekly",
    "pfx-delete-scenario"
  ],
  "cashflow": [
    "new-transaction",
    "edit-tx",
    "delete-tx",
    "export-csv"
  ],
  "occasional-income": [
    "new-occasional",
    "review-income",
    "delete-pending",
    "reconcile-income",
    "save-income-reconciliation",
    "save-review-income",
    "set-review-remaining"
  ],
  "income-work": [
    "income-confirm-receipt",
    "income-edit-source",
    "income-focus-form",
    "income-lose-source",
    "income-pause-source",
    "income-reactivate-source",
    "income-reset-form",
    "pfx-delete-offer",
    "pfx-delete-delay",
    "pfx-received-delay",
    "pfx-delete-service"
  ],
  "financial-protection": [
    "pfx-delete-recovery",
    "pfx-toggle-recovery",
    "pfx-save-emergency-mode",
    "pfx-save-reduced-mode"
  ],
  "budget": [
    "apply-adaptive-budgets",
    "pfx-delete-envelope"
  ],
  "commitments": [
    "new-bill",
    "pay-bill",
    "delete-annual",
    "pay-annual",
    "reschedule-annual",
    "save-annual-payment",
    "save-annual-reschedule",
    "save-bill-payment",
    "pfx-delete-family",
    "pfx-pay-family"
  ],
  "routines": [
    "new-routine",
    "save-routine",
    "edit-routine",
    "delete-routine",
    "pause-routine",
    "resume-routine",
    "new-subscription",
    "save-subscription",
    "edit-subscription",
    "delete-subscription",
    "pause-subscription",
    "resume-subscription"
  ],
  "calendar": [
    "pay-scheduled",
    "save-scheduled-payment",
    "skip-scheduled",
    "unskip-scheduled",
    "pfx-toggle-reminder"
  ],
  "shopping": [
    "checkout-market",
    "clear-market-list",
    "remove-market-item",
    "use-market-product",
    "pfx-add-wishlist-item",
    "pfx-archive-purchase",
    "pfx-delete-purchase",
    "pfx-edit-purchase",
    "pfx-pay-purchase",
    "pfx-pay-purchase-entry",
    "pfx-reset-purchase",
    "pfx-delete-wishlist",
    "pfx-edit-wishlist",
    "pfx-remove-wishlist-item",
    "pfx-reset-wishlist",
    "pfx-toggle-wishlist"
  ],
  "vault": [
    "new-goal",
    "delete-goal",
    "edit-goal",
    "goal-contribute",
    "goal-withdraw",
    "save-goal-priority",
    "pfx-vault-free-add",
    "pfx-vault-free-withdraw",
    "apply-goal-allocation"
  ],
  "goals-projects": [
    "pfx-delete-education",
    "pfx-delete-project",
    "pfx-edit-project",
    "pfx-reset-project",
    "pfx-delete-share",
    "pfx-settle-share"
  ],
  "credit-assets": [
    "pfx-v11-delete-card",
    "pfx-v11-edit-card",
    "pfx-v11-pay-card",
    "pfx-v11-toggle-card",
    "pfx-v11-delete-utility",
    "pfx-v11-edit-utility",
    "pfx-v11-pay-utility",
    "pfx-v12-delete-asset",
    "pfx-v12-delete-debt",
    "pfx-v12-delete-reading",
    "pfx-v12-edit-debt",
    "pfx-v12-focus-reading",
    "pfx-v12-reopen-month",
    "pfx-v12-save-debt-edit"
  ],
  "administration": [
    "export-json",
    "reset-data",
    "tutorial",
    "tutorial-back",
    "tutorial-next",
    "tutorial-skip",
    "undo-last-change",
    "pfx-delete-reminder"
  ]
});
export const LEGACY_HEADINGS_BY_MODULE = Object.freeze({
  "overview": [
    "Visão geral",
    "Registros do período",
    "O seu dinheiro, sem zonas cegas.",
    "Recebimentos previstos e compromissos",
    "Atividade recente",
    "Compras recentes",
    "Resumo mensal arquivado",
    "Panorama financeiro",
    "Integridade e limites dos dados",
    "Resultado operacional e dinheiro movimentado",
    "Distribuição do consumo por categoria",
    "Memória financeira e acontecimentos",
    "Últimas movimentações relevantes"
  ],
  "intelligence": [
    "Financial Intelligence",
    "Metodologia dos cálculos",
    "Zona de risco",
    "Trajectória de saldo projectado",
    "Estabilidade financeira",
    "Pequenos gastos · últimos 30 dias",
    "Variação do seu custo de vida",
    "Ticket médio de despesas",
    "Ranking de categorias",
    "Evolução do gasto mensal",
    "Resiliência do orçamento",
    "Alertas financeiros",
    "Movimentações atípicas individuais",
    "Pequenas despesas repetidas",
    "Conciliação · previsto × realizado",
    "Rótulo dinâmico do painel",
    "Projecções com três cenários",
    "Fluxo de caixa integrado",
    "Projecção realista por horizonte seleccionado",
    "Teste de resistência · três cenários",
    "Desvios de despesas",
    "Inteligência de gastos e decisões",
    "Diversificação e cenários de rendimento",
    "Fecho e integridade do mês seleccionado",
    "Liquidez livre projectada",
    "Colisões de calendário",
    "Camadas de inteligência",
    "Três cenários de liquidez",
    "Resumo comparável dos cenários",
    "Comparação de decisões e custo de adiar",
    "Centro de inteligência financeira",
    "Concentração das obrigações",
    "Decisões e movimentos de maior impacto",
    "Rótulo dinâmico da análise"
  ],
  "cashflow": [
    "Movimentações",
    "Fluxo financeiro",
    "Para onde foi o dinheiro",
    "Qualidade do livro financeiro",
    "Resultado do período"
  ],
  "occasional-income": [
    "Entradas avulsas",
    "Registrar uma entrada",
    "Aguardando conferência",
    "Entradas já conferidas",
    "Distribuição de uma receita"
  ],
  "income-work": [
    "Renda & trabalho",
    "Cadastrar fonte de renda",
    "Fontes cadastradas",
    "Como confirmar um recebimento",
    "Histórico de renda",
    "Fontes de renda e calendário de recebimentos",
    "Planeamento de rendimento variável",
    "Confiabilidade dos recebimentos",
    "Ritmo habitual de recebimentos",
    "Composição da renda"
  ],
  "financial-protection": [
    "Protecção contra perda de renda",
    "Plano de resposta a perda ou redução de renda",
    "Título dinâmico da etapa de resposta",
    "Reserva de emergência",
    "Saúde da reserva",
    "Transforme a simulação em decisões executáveis",
    "Título dinâmico do cenário",
    "Meses que exigem atenção"
  ],
  "budget": [
    "Planejamento",
    "Orçamento por categoria",
    "Criar ou ajustar limites",
    "Orçamentos em acompanhamento",
    "Planeado versus realizado",
    "Limites adaptativos sugeridos",
    "Categorias e importância",
    "Orçamento · planeado versus realizado",
    "Parâmetros de monitorização e alertas",
    "Cascata do caixa",
    "Planejado versus realizado"
  ],
  "commitments": [
    "Compromissos a vencer",
    "Distribuição de compromissos",
    "Próximos vencimentos",
    "Adicionar obrigação anual",
    "Calendário anual registado",
    "Compromissos de crédito e contas",
    "Contas domésticas",
    "Atrasos e saldo transportado",
    "Ritmo de gastos e segurança",
    "Obrigações ainda abertas"
  ],
  "routines": [
    "Recorrências e calendário",
    "Assinaturas e cobranças mensais",
    "Despesas por dias selecionados",
    "Cobranças e rotinas previstas"
  ],
  "calendar": [
    "Calendário financeiro do mês seleccionado",
    "Resumo semanal do mês seleccionado",
    "Radar financeiro · próximos 7 dias",
    "Janela de compra com menor colisão prevista",
    "Calendário de recebimentos e obrigações"
  ],
  "shopping": [
    "Produtos em massa · feira e abastecimento",
    "Título da secção dinâmica",
    "Compras, reposições e compromissos anuais"
  ],
  "vault": [
    "Cofre",
    "Objectivos de poupança",
    "Movimentos recentes do cofrinho",
    "Distribuição inteligente por prioridade",
    "Classificar cofrinhos existentes",
    "Contas, reserva e metas"
  ],
  "goals-projects": [
    "Metas activas e análise actualizada",
    "Metas concorrentes · plano combinado"
  ],
  "credit-assets": [
    "Simulador de compra e parcelamento",
    "Cartões e contas domésticas",
    "Cartões de crédito",
    "Compras no cartão",
    "Pagamentos de facturas",
    "Contas domésticas recorrentes",
    "Facturas de cartões",
    "Contas domésticas · consumo, ciclos e histórico",
    "Nome da conta doméstica",
    "Registar leitura de contador",
    "Histórico de leituras",
    "Património complementar",
    "Plano de amortização de dívidas",
    "Fecho mensal e conferência",
    "Simulação de decisões de compra"
  ],
  "administration": [
    "Configurações",
    "Saldos de abertura",
    "Categorias e subcategorias",
    "Integridade e armazenamento",
    "Detalhes",
    "Integridade dos dados",
    "Últimas alterações",
    "Central de integridade financeira",
    "Backup, comparação e recuperação",
    "Integridade, previsões e recuperação",
    "Tipos de alerta activos",
    "Disciplina financeira e qualidade dos dados",
    "Retenção e arquivo histórico · 36 meses",
    "Movimentações do período",
    "Protecção financeira",
    "Como interpretar",
    "Diagnóstico do período",
    "Auditoria de alterações",
    "Qualidade e cobertura dos dados"
  ]
});

export function getModuleContent(id) { return MODULE_CONTENT[id] ?? null; }
export function auditLegacyCoverage(views, actions, headingTitles = []) {
 const viewOwners=Object.fromEntries(Object.entries(MODULE_CONTENT).flatMap(([id,item])=>item.legacyViews.map(x=>[x,id])));
 const actionOwners=Object.fromEntries(Object.entries(LEGACY_ACTION_OWNERS).flatMap(([id,items])=>items.map(x=>[x,id])));
 const missingViews=views.filter(x=>!viewOwners[x]), missingActions=actions.filter(x=>!actionOwners[x]);
 const duplicateViews=views.filter(x=>Object.values(MODULE_CONTENT).filter(item=>item.legacyViews.includes(x)).length>1);
 const duplicateActions=actions.filter(x=>Object.values(LEGACY_ACTION_OWNERS).filter(items=>items.includes(x)).length>1);
 const headingOwners=Object.fromEntries(Object.entries(LEGACY_HEADINGS_BY_MODULE).flatMap(([id,items])=>items.map(title=>[title,id])));
 const missingHeadings=headingTitles.filter(title=>!headingOwners[title]);
 const duplicateHeadings=headingTitles.filter(title=>Object.values(LEGACY_HEADINGS_BY_MODULE).filter(items=>items.includes(title)).length>1);
 const unknownModules=Object.keys(MODULE_CONTENT).filter(x=>!MODULES.some(item=>item.id===x));
 return {ok:!missingViews.length&&!missingActions.length&&!duplicateViews.length&&!duplicateActions.length&&!missingHeadings.length&&!duplicateHeadings.length&&!unknownModules.length,viewOwners,actionOwners,headingOwners,missingViews,missingActions,duplicateViews,duplicateActions,missingHeadings,duplicateHeadings,unknownModules};
}
