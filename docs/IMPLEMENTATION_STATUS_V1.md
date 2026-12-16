
# Porquinho V1 · Estado de implementação

Última actualização: 16/12/2026.

## Implementado nesta fase

- Estado canónico Schema V4 com `financialWorkspace` para os domínios V10/PFX/V11/V12/V14/V15.
- Migrações aditivas V1 → V2 → V3 → V4.
- Importador V10 com preservação integral do objecto original e conversão das movimentações reconhecidas.
- Preservação separada de categorias, entradas pendentes, assinaturas, rotinas, calendário, obrigações anuais, mercado, compras, preços, stock, planos, partilhas, educação, cenários, ofertas, atrasos, serviços, cartões, utilidades, leituras, activos, passivos, fechos, modos e arquivo.
- Distribuição dos nove ecrãs antigos pelos quinze módulos canónicos.
- Matriz testável com 116 acções legadas, cada uma com destino único.
- Interface substituída por áreas operacionais com formulários específicos nas quinze áreas, colecções locais, criação/edição/exclusão com registo de auditoria e estados vazios accionáveis.
- Simulador de trajectória baseado na média dos três meses mais recentes e nas hipóteses de variação de rendimento/despesa.
- Acções antes confinadas aos domínios expostas na interface para despesas de projectos e reavaliação de activos.

## Ainda não concluído

A distribuição e preservação não equivalem à reimplementação de cada acção. Ainda precisam de trabalho próprio: edição/exclusão com auditoria; ciclos completos de cartões, facturas, juros e parcelas; reconciliação de leituras/atrasos domésticos; gestão de preços e stock; geração automática de recorrências; inteligência e previsões completas; reconciliação campo a campo dos esquemas não reconhecidos; e testes ponta a ponta para todos os fluxos.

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

Limites desta fase: os formulários genéricos das colecções históricas não substituem toda a lógica específica de cada acção V16.3. A previsão é uma estimativa simples, não um modelo sazonal/estatístico avançado. Ainda faltam os ciclos completos de facturas e juros, geração automática de todas as recorrências vencidas, reconciliação de todos os campos legados não reconhecidos e ensaios manuais em dispositivos físicos. Os testes de navegador cobrem os quinze módulos e os principais fluxos adicionados, mas não equivalem a validação física em todos os telemóveis.
