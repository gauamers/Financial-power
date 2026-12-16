# Motor financeiro partilhado

## Objectivo

O motor é a camada comum de leitura e cálculo de todos os módulos. Não mantém uma segunda base de dados, não cria movimentos e não substitui a fonte de verdade de cada área. Lê o estado financeiro actual, valida as dependências entre entidades e produz uma única fotografia analítica reutilizada por Painel, Movimentações, Planeamento, Rotinas, Renda, Cofre e Ajustes.

## Contrato entre módulos

O ponto público é \`window.PORQUINHO_FINANCIAL_ENGINE\` (também exposto como \`window.PORQUINHO_FINANCIAL\`). Os consumidores usam:

- \`getSnapshot()\`: fotografia transversal actual.
- \`moduleContext('dashboard' | 'movements' | 'planning' | 'routines' | 'income' | 'vault' | 'settings')\`: visão do mesmo conjunto de dados adaptada ao módulo.
- \`subscribe(listener)\`: notificação após actualização do estado.
- \`invalidate(reason)\` / \`refresh(reason)\`: controlo da cache analítica.
- \`simulateScenario({ incomePercent, variablePercent, commitmentPercent })\`: cenário hipotético sem gravar movimentos.

O motor é carregado entre V15 e V16. A camada de análise V16 consome a previsão central. Os adaptadores consultam os serviços já existentes de recebimentos, compromissos, contas domésticas, cartões e disciplina global. Cada módulo vê os resultados dos restantes sem duplicar os seus cálculos locais.

## Modelo canónico

Todos os valores monetários são inteiros em cêntimos. Os saldos confirmados usam apenas movimentos válidos com data até à data de referência. Transferências internas actualizam contas de origem/destino, mas não são receitas ou despesas operacionais. Movimentos futuros não são saldo confirmado. Entradas pendentes aparecem como contingência na faixa favorável, nunca no cenário central.

O livro é a base dos movimentos realizados. A renda fornece calendário e fiabilidade dos recebimentos. Planeamento, Rotinas, obrigações anuais, contas domésticas, compras familiares e parcelas de aquisição alimentam a mesma lista de compromissos. Cartões fornecem consumo histórico e facturas em aberto. Cofre fornece metas protegidas e piso de reserva. Orçamentos e categorias classificam o consumo. A camada de Ajustes recebe problemas de integridade e de cobertura.

## Validação e segurança

A validação é somente leitura. Identifica montantes fraccionários, ausentes ou fora da faixa segura de cêntimos, datas inválidas/futuras, tipos desconhecidos, transferências impossíveis, IDs repetidos, possíveis duplicações, categorias/fontes órfãs, metas sem cobertura e compromissos incompletos. Uma possível duplicação é reportada, nunca apagada automaticamente.

O motor não usa \`eval\`, \`Function\`, HTML fornecido pelo utilizador, mutações de estado ou chaves de armazenamento próprias. Mapas e cálculos temporários ficam em memória. A assinatura do estado é invalidada depois da gravação principal e após mudanças entre separadores do navegador. Uma falha de análise não impede o livro original de ser guardado.

## Métodos quantitativos

- **Robustez:** mediana, desvio absoluto mediano (MAD), winsorização limitada e média ponderada por recência.
- **Tendência:** inclinação Theil–Sen calculada por medianas de declives entre pares, limitada para evitar extrapolação explosiva.
- **Sazonalidade:** comparação do mesmo mês do ano com encolhimento estatístico em direcção à média global e limites explícitos.
- **Incerteza:** dispersão robusta, faixas de sensibilidade e confiança condicionada pela quantidade de meses com actividade.
- **Renda:** calendário de ocorrências, medição de atrasos e taxa de realização suavizada por prior Beta; rendimento irregular exige observações confirmadas em vários meses.
- **Concentração:** índice Herfindahl–Hirschman (HHI) e número efectivo de fontes.
- **Liquidez:** saldo de contas, metas efectivamente cobertas, reserva protegida e obrigações conhecidas.

As estimativas não são probabilidades calibradas nem garantias. O nível de confiança descreve cobertura e consistência dos dados, não certeza sobre o futuro.

## Regra de não dupla contagem

Despesas em cartão ajudam a estimar consumo, mas não são subtraídas novamente da liquidez como se fossem pagamentos em dinheiro. O caixa projectado desconta a factura do cartão em aberto e as saídas em conta corrente/poupança. Transferências entre contas não entram em consumo. Obrigações planeadas, anuais e utilidades entram como compromissos em aberto. A identidade do evento é usada para evitar repetir a mesma ocorrência da mesma entidade.

## Limitações explícitas

O sistema não consulta bancos, não confirma pagamentos externos, não conhece despesas não registadas, não prevê inflação/juros que não estejam cadastrados e não inventa valores para campos obrigatórios ausentes. O consumo futuro no cartão ainda não faturado é apresentado como estimativa de consumo, não como uma factura futura já conhecida. Os dados continuam locais ao navegador.

## Testes

Executar \`node --test tests/financial-engine.test.js\`. A suite cobre transferências, cobertura de metas, valores extremos, compromissos combinados, movimentos futuros, duplicações, entradas pendentes, consistência transversal, cenários e ausência de mutação.
