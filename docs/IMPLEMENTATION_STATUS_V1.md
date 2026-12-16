
# Porquinho V1 · Estado de implementação

Última actualização: 16/12/2026.

**Estado vigente:** as pendências descritas nas secções históricas abaixo foram trabalhadas nas actualizações posteriores. Para o estado actual e a evidência de validação, prevalece a secção final “Fecho da validação”.

## Implementado nesta fase

- Estado canónico Schema V4 com `financialWorkspace` para os domínios V10/PFX/V11/V12/V14/V15.
- Migrações aditivas V1 → V2 → V3 → V4.
- Importador V10 com preservação integral do objecto original, conversão das movimentações reconhecidas, perfil salarial V16, protecção por choque de renda, histórico de auditoria e modos de disciplina legados.
- Preservação separada de categorias, entradas pendentes, assinaturas, rotinas, calendário, obrigações anuais, mercado, compras, preços, stock, planos, partilhas, educação, cenários, ofertas, atrasos, serviços, cartões, utilidades, leituras, activos, passivos, fechos, modos e arquivo.
- Distribuição dos nove ecrãs antigos pelos quinze módulos canónicos.
- Matriz testável com 116 acções legadas, cada uma com destino único.
- Interface substituída por áreas operacionais com formulários específicos nas quinze áreas, colecções locais, criação/edição/exclusão com registo de auditoria e estados vazios accionáveis.
- Simulador de trajectória baseado na média dos três meses mais recentes e nas hipóteses de variação de rendimento/despesa.
- Acções antes confinadas aos domínios expostas na interface para despesas de projectos e reavaliação de activos.
- Geração em lote, idempotente e pendente de todos os períodos vencidos de recorrências, com tratamento de datas de fim de mês.
- Planos de parcelamento no cartão com taxa mensal simples explícita, distribuição exacta de centavos, parcelas pendentes e reserva do limite.
- Ciclos de cartão calculados por data de compra, com fecho e vencimento.
- Stock com movimentos de entrada/consumo, impedimento de saldo negativo, despesa ligada ao livro nas compras e histórico de preços.
- Motor de previsão com janela histórica de 12 meses, médias móveis recentes, cenários de variação e indicação de confiança conforme os meses com actividade.

## Ainda não concluído

A distribuição e preservação não equivalem à reimplementação de cada acção. Permanecem em aberto: edição/reversão auditável de movimentos financeiros canónicos; liquidação de parcelas e alocação de pagamentos por factura; juros rotativos/compostos e encargos reais; reconciliação de leituras e atrasos domésticos; gestão de stock por lote/validade e ajustes auditáveis; inteligência sazonal e intervalos estatísticos; reconciliação campo a campo dos esquemas V16/V17 ainda não reconhecidos; e validação manual em dispositivos físicos.

O payload legado integral permanece em `financialWorkspace.legacySource`. Dados não convertidos não são inventados nem silenciosamente descartados.

## Invariantes

- Previsões não entram no saldo até confirmação.
- Transferências não são receitas nem despesas.
- Pagamento de cartão não duplica despesas.
- Aportes para metas são transferências internas.
- Estado inválido ou formato não suportado nunca é substituído por estado vazio silenciosamente.


## Actualização de interface operacional · 16/12/2026

Os cartões “Conteúdos originais identificados”, as listas de cabeçalhos, os chips de nomes de colecções e as prévias de registos deixaram de ser renderizados nos módulos. O inventário V16.3 permanece apenas como metadado de auditoria e documentação.

As áreas operacionais usam formulários associados às colecções de trabalho. Registos destas colecções podem ser criados, editados e excluídos; cada alteração acrescenta uma entrada ao auditLog. O simulador de inteligência apresenta cenários de saldo a partir da média dos últimos três meses, com variações parametrizáveis. Orçamentos mostram consumo calculado por despesas confirmadas. Projectos permitem lançar despesas no livro universal e activos permitem registar reavaliações.

Limites desta fase: os formulários genéricos das colecções históricas não substituem toda a lógica específica de cada acção V16.3. A previsão é uma estimativa simples, não um modelo sazonal/estatístico avançado. Ainda faltam os ciclos completos de facturas e juros, geração automática de todas as recorrências vencidas, reconciliação de todos os campos legados não reconhecidos e ensaios manuais em dispositivos físicos. Os testes de navegador cobrem os quinze módulos e os fluxos automatizados disponíveis, mas não equivalem a validação física em todos os telemóveis.


## Actualização de operações avançadas · 16/12/2026

A área Rotinas agora permite gerar em lote todas as ocorrências vencidas até uma data escolhida. As ocorrências são idempotentes e permanecem pendentes para confirmação; a operação não credita nem debita o saldo automaticamente. O motor trata frequências diárias, semanais, quinzenais, mensais, trimestrais e anuais, incluindo datas ancoradas no fim do mês.

A área Crédito e património permite criar planos de parcelamento com cálculo de juros simples mensal declarado, distribuição exacta dos centavos e reserva de limite para parcelas futuras. Os ciclos de cartão são determinados pela data de compra e pelos dias de fecho/vencimento. Compras parceladas são lançamentos pendentes no livro e não entram no saldo confirmado.

A área Compras e abastecimento permite registar entradas e consumo de stock. Compras geram uma despesa confirmada e uma observação no histórico de preços; consumo reduz stock sem inventar uma despesa adicional. Quantidade negativa é bloqueada.

A previsão usa até doze meses de movimentos confirmados, exclui transferências e pendências, projecta até 36 meses e indica quando a amostra é insuficiente ou fraca. Não deve ser interpretada como aconselhamento nem como previsão estatística garantida.

Ainda exige validação adicional: alocação de pagamentos a facturas específicas, taxas de juros compostos/rotativos e encargos reais de emissores, importação de facturas externas, contagem de stock por lote/validade e reconciliação semântica dos campos V16/V17 não reconhecidos. Os dados legados brutos continuam preservados para não perder conteúdo.


A importação V16.3 também converte o perfil salarial legado em fonte de renda quando não há uma fonte equivalente, converte os parâmetros de segurança de renda num plano de protecção e preserva o histórico de auditoria e os modos de disciplina. As chaves de origem não reconhecidas são sinalizadas e o payload bruto completo permanece guardado. A reconciliação semântica de cada estrutura não reconhecida ainda não é considerada concluída.


## Complemento de funcionalidades V16.3 · 16/12/2026

### Concluído nesta etapa
- Módulo 14: cadastro de cartões agora guarda banco/emissor, finalidade (uso geral, online, presencial ou reserva) e indicação de cartão principal.
- A criação de um novo cartão principal retira essa indicação dos cartões anteriores, mantendo apenas um principal.
- Módulo 14: cartões podem ser arquivados e reactivados sem apagar compras, pagamentos ou histórico.
- Módulo 14: o painel apresenta limite total, crédito disponível estimado, utilização, compras e pagamentos do mês de referência e saldo acumulado em aberto.
- Módulo 14: simulador de amortização compara Avalanche e Bola de Neve, utiliza taxa anual quando informada e mantém compatibilidade com registos antigos que só possuem taxa mensal.
- A simulação de amortização é não-mutável: não altera saldos nem cria pagamentos.
- Foram adicionados testes unitários para metadados e ciclo de vida dos cartões, cálculo de factura e estratégias de amortização.

### Ainda exige implementação ou validação
- Os campos de finalidade e emissor dos cartões ainda não substituem uma integração com o emissor; o limite disponível continua estimado pelo livro local.
- A alocação de pagamentos parciais a facturas/ciclos específicos ainda precisa de uma modelação própria.
- Juros rotativos/compostos, encargos, multas e regras reais do emissor continuam fora do cálculo de factura.
- A simulação de amortização usa pagamentos mínimos e taxa anual/mensal informada; não é um calendário contratual de credor e não executa pagamentos.
- A edição completa do perfil do cartão e a remoção segura de cartões ainda não estão expostas na interface.
- A bateria de testes adicionada ainda precisa de execução no ambiente de CI; os resultados não foram presumidos.

- Módulo 02: painel analítico operacional com ticket médio, pequenos gastos dos últimos 30 dias, variação mensal, ranking de categorias, resumo em blocos semanais e evolução de seis meses. Apenas despesas confirmadas entram nos cálculos; transferências e pendências são excluídas.
- Foram acrescentados testes de renderização analítica que verificam a exclusão de movimentos pendentes e transferências.
- A verificação automática foi configurada em GitHub Actions para executar os testes e verificações sintácticas em pushes e pull requests. Ainda não foi possível confirmar uma execução do workflow nesta sessão.

- Módulo 08: contas domésticas agora permitem pagamentos parciais ou integrais, por conta não creditícia ou cartão activo, com cada pagamento ligado a um movimento confirmado no livro universal.
- O saldo em aberto e o estado da conta doméstica são recalculados após cada pagamento; pagamentos acima do saldo e identificadores duplicados são recusados.
- Foram acrescentados testes para pagamentos parciais, liquidação total, prevenção de duplicidade e pagamento com cartão.
- Ainda falta transportar automaticamente saldos domésticos vencidos para ciclos seguintes e reconciliar leituras de contador com valores facturados.

## Reconciliação operacional e lacunas fechadas (16/12/2026)

- Cartões: facturas agrupadas por data real de fecho, pagamentos associados a ciclo específico ou FIFO para registos antigos; juros rotativos mensais compostos e multa por atraso calculados a partir do saldo histórico em aberto. Facturas liquidadas até ao vencimento não recebem encargos.
- Contas domésticas: transporte em cadeia dos saldos não pagos mês a mês, sem replicar pagamentos anteriores; pagamentos feitos a partir de uma referência antiga são encaminhados para o ciclo actualmente activo. O transporte é executado na abertura da aplicação e pode também ser solicitado manualmente.
- Contadores: leituras sucessivas por contador calculam consumo; reconciliação compara consumo e valor estimado com a factura, guardando diferenças e estado.
- Inventário: entrada de lotes com custo e validade, despesa ligada ao livro, consumo FEFO (primeiro a expirar, primeiro a sair), bloqueio de lotes expirados e relatório de validade.
- Livro universal: edição substitui o registo anterior sem apagar a linhagem; reversão cancela a movimentação no saldo e guarda motivo e snapshot no histórico de auditoria.
- Inteligência: médias sazonais por mês do calendário, desvio-padrão e intervalo descritivo aproximado de 95%; o sistema assinala quando a amostra é insuficiente.
- Migração: perfis de cartão e leituras de contador V16/V17 normalizados; cópia integral da origem legada continua preservada para reconciliação posterior.
- Interface: ferramentas operacionais ligadas nos módulos Compromissos, Compras, Fluxo, Inteligência e Crédito; configuração de juros e multa no cadastro de cartão; pagamento por ciclo no formulário de liquidação.
- Verificação: testes unitários/regressão e verificação sintáctica executados com sucesso no commit 6d5c3d5ef29bcf19b25143c820148b7bf5da9015. Testes E2E e viewport móvel estão em execução no workflow correspondente; não declarar validação visual final até à conclusão.

## Fecho da validação

- Edição e reversão de pagamentos domésticos também actualizam o ciclo de factura associado; se a conta já foi transportada, a alteração é propagada ao saldo do ciclo activo.
- Reversão de compra de inventário encerra o lote e retira a entrada revertida do stock disponível; compras de lotes já consumidos ficam protegidas contra reversão destrutiva.
- Migração V16/V17 normaliza também facturas, histórico de pagamentos, lotes, quantidades e datas de validade, mantendo a cópia bruta de origem.
- A criação de cartão mantém o emissor opcional e inicia juros rotativos/multa em zero, sem exigir valores artificiais para concluir o cadastro.
- **Validação concluída no commit 3871a6c42693d352bf3db6095ad9496bbc2154dd:** npm test, npm run check e npm run test:e2e passaram. A suite Playwright executou em Chromium desktop e mobile, incluindo os fluxos de leitura de contador e recebimento de lote em viewport móvel.
