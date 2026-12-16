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

## Navegação actualizada

- Os 15 módulos são apresentados numa gaveta lateral vertical, aberta pelo controlo nativo `details/summary` no canto superior esquerdo; a abertura não depende da inicialização do JavaScript.
- A gaveta sobrepõe o conteúdo, possui rolagem independente e fecha ao seleccionar um módulo ou tocar fora dela. A tecla Escape também fecha quando a aplicação está inicializada.
- No telemóvel, deixa de existir a grelha permanente de ícones no rodapé; o conteúdo recupera o espaço vertical anteriormente ocupado pela navegação.

## Escopo pendente oficial

Os seguintes oito pontos permanecem abertos e não devem ser considerados concluídos sem implementação e validação explícitas:

1. Edição e exclusão controladas de registos, com histórico de auditoria.
2. Exposição na interface de operações de domínio ainda não acessíveis, incluindo despesas de projectos e reavaliação de activos.
3. Gestão avançada de facturas, parcelamentos, juros e ciclos de cartões.
4. Gestão de stock, histórico de preços e abastecimento mais completo.
5. Recorrências com geração automática de todos os períodos devidos.
6. Inteligência financeira avançada, simulações, testes de stress e previsões completas.
7. Reconciliação integral dos dados antigos V16/V17, incluindo estruturas cujo formato ainda não foi mapeado.
8. Testes ponta a ponta em navegador e validação manual da experiência móvel.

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
