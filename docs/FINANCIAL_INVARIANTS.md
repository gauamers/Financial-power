# Invariantes financeiros da V1

1. Dinheiro é representado por inteiros em centavos; nunca usar ponto flutuante como fonte de verdade.
2. Apenas movimentações confirmadas e datadas até à data de referência alteram saldos confirmados.
3. Transferência interna debita uma conta e credita outra pelo mesmo valor.
4. Transferências não são receita, despesa ou resultado operacional.
5. Movimentações canceladas não alteram saldos nem indicadores.
6. Uma previsão pendente não é dinheiro recebido.
7. A conta de origem deve existir; transferências exigem destino existente e diferente da origem.
8. Datas, valores, IDs e relações são validados antes da persistência.
9. A aplicação não corrige nem descarta dados inválidos silenciosamente.
10. A interface é uma projecção do domínio, não a fonte das regras financeiras.

## Escopo explicitamente pendente

Cartões de crédito e facturas, recorrências, compromissos, metas e reservas cobertas, orçamentos, previsão de fluxo e auditoria detalhada precisam de modelos próprios e testes de cenário. Não serão simulados com categorias genéricas ou cálculos aproximados.
