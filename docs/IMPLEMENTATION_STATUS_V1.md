# Porquinho V1 · Estado de implementação

Última actualização: 2026-12-16.

## Implementado nesta fase

- Estado canónico V3 com colecções únicas para livro, contas, renda, compromissos, recorrências, cartões, património, orçamentos, compras, metas, projectos, protecção e auditoria.
- Domínio de cartões: limite, compras no livro como despesa, pagamentos como transferência interna, limite disponível e resumo mensal de factura.
- Património: aquisição ligada a uma despesa do livro e histórico de reavaliações.
- Recorrências: regras tipadas e geração de ocorrências pendentes com identificador determinístico.
- Compras: listas, itens e confirmação de compra como despesa única.
- Metas: aportes como transferências entre contas, com limite para não exceder o alvo.
- Projectos: despesas ligadas ao livro e limitadas pelo orçamento do projecto.
- Protecção: plano de cobertura e cálculo de insuficiência a partir da reserva associada.
- Orçamentos: consumo derivado de despesas confirmadas por categoria e mês.
- Persistência: migração V1/V2 para V3, backup bruto antes da migração, validação antes de gravar e diagnóstico.
- Importação: conversor de compatibilidade para a estrutura V10 conhecida e campos legados comuns; movimentações não convertíveis são reportadas e não inventadas.
- Interface: navegação com os 15 módulos da taxonomia oficial, formulários de criação e painéis de leitura ligados ao estado canónico; no telemóvel a navegação é fixa, com ícones e sem deslocamento horizontal.

## Limitações ainda abertas

- O conversor legado não substitui uma reconciliação integral campo a campo da aplicação V16/V17. Dados antigos com esquemas ou formatos não reconhecidos exigem revisão antes de serem considerados importados.
- As áreas de cartões, compras, metas e projectos já possuem comandos de domínio, mas nem todas as operações estão expostas na interface.
- Edição, exclusão com trilha de auditoria, conciliação de facturas, parcelamentos, juros, stock, histórico de preços, metas em camadas, simulações de risco, previsão sazonal e recomendações avançadas ainda exigem implementação.
- O calendário apresenta compromissos e entradas previstas; a expansão para recorrências, cartões e pagamentos parcelados ainda está pendente.
- Os testes automatizados cobrem invariantes e fluxos principais; testes de navegador ponta a ponta e teste manual de acessibilidade/responsividade continuam necessários.

## Regras financeiras preservadas

- Previsões não entram no saldo até confirmação.
- Transferências não são receitas nem despesas.
- Pagamento de cartão é transferência para a conta de passivo, não uma segunda despesa.
- A compra no cartão é lançada como despesa na conta do cartão.
- Aportes para metas são transferências entre contas.
- Compromissos em aberto não são despesas pagas.
- Orçamentos e limites de projectos são análises sobre movimentos, não saldos.
- Estado inválido ou migração não suportada não apaga nem substitui o original.
