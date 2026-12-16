# Motor de previsão · Porquinho V17.1

## O que a projecção representa

O motor parte da liquidez disponível depois da protecção global e soma, mês a mês, recebimentos futuros calendarizados e retira compromissos conhecidos e despesa variável estimada. A projecção não é saldo bancário, promessa de rendimento nem garantia de que uma conta será paga ou recebida na data prevista.

## Estimativa de despesa variável

A referência usa até 24 meses anteriores de transacções activas. Um mês só entra na amostra quando há registos de despesas; um mês ausente não é automaticamente interpretado como consumo zero. Linhas de origem tipicamente fixa ou de liquidação (recorrências, planeamento, anuais, contas domésticas, atrasados, pagamentos de cartão e facturas) são excluídas da amostra variável para reduzir dupla contagem.

O cálculo aplica quatro operações:
1. **Ponderação temporal:** cada mês recebe peso `0,84 ^ idade_em_meses`, privilegiando registos recentes.
2. **Controlo de extremos:** mediana e desvio absoluto mediano (MAD); valores distantes são limitados a aproximadamente `2,8 × 1,4826 × MAD` da mediana.
3. **Tendência:** com pelo menos quatro observações, estima-se uma inclinação linear nos seis meses recentes. A variação mensal é limitada a ±2,5% da referência, com influência suavizada ao longo do horizonte.
4. **Sazonalidade:** com pelo menos duas observações para o mesmo mês do ano, a diferença sazonal é aplicada parcialmente (35%) e limitada ao intervalo de 0,80 a 1,25.

O primeiro mês é proporcional aos dias ainda restantes; os meses seguintes usam a referência mensal completa.

## Faixa de sensibilidade

- **Central:** despesas variáveis na estimativa ponderada.
- **Conservadora:** despesas variáveis acima da referência central.
- **Favorável:** despesas variáveis abaixo da referência central.

A dispersão histórica determina a amplitude da faixa. A amplitude mínima é maior quando há poucos meses observados e aumenta gradualmente ao longo do horizonte. A faixa é uma análise de sensibilidade, não um intervalo estatístico com cobertura probabilística calibrada. O rótulo de confiança descreve apenas a quantidade de meses com despesas observadas, não a qualidade integral dos dados.

## Recebimentos e compromissos

Os recebimentos futuros e os compromissos são mantidos pelo motor de calendário existente; esta camada não cria entradas confirmadas. Recebimentos pendentes não entram no saldo actual. As obrigações conhecidas permanecem separadas da estimativa variável.

A classificação de risco usa a trajectória conservadora: saldo abaixo de zero é crítico; margem demasiado curta é sinalizada como atenção. O saldo central continua visível para comparação.

## Limitações

A previsão herda limitações dos registos: fontes de renda incompletas, datas incorrectas, despesas sem categoria, movimentos omitidos, retenção histórica e compromissos não cadastrados podem enviesar o resultado. O motor não conhece inflação futura, alterações contratuais, impostos não informados, juros de crédito não cadastrados nem despesas desconhecidas. Não toma decisões nem executa movimentos.
