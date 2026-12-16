
# Porquinho V1 · Estado de implementação

Última actualização: 16/12/2026.

## Implementado nesta fase

- Estado canónico Schema V4 com `financialWorkspace` para os domínios V10/PFX/V11/V12/V14/V15.
- Migrações aditivas V1 → V2 → V3 → V4.
- Importador V10 com preservação integral do objecto original e conversão das movimentações reconhecidas.
- Preservação separada de categorias, entradas pendentes, assinaturas, rotinas, calendário, obrigações anuais, mercado, compras, preços, stock, planos, partilhas, educação, cenários, ofertas, atrasos, serviços, cartões, utilidades, leituras, activos, passivos, fechos, modos e arquivo.
- Distribuição dos nove ecrãs antigos pelos quinze módulos canónicos.
- Matriz testável com 116 acções legadas, cada uma com destino único.
- Secções de conteúdo V16.3 visíveis em cada módulo, com contagem e prévia dos dados disponíveis.

## Ainda não concluído

A distribuição e preservação não equivalem à reimplementação de cada acção. Ainda precisam de trabalho próprio: edição/exclusão com auditoria; ciclos completos de cartões, facturas, juros e parcelas; reconciliação de leituras/atrasos domésticos; gestão de preços e stock; geração automática de recorrências; inteligência e previsões completas; reconciliação campo a campo dos esquemas não reconhecidos; e testes ponta a ponta para todos os fluxos.

O payload legado integral permanece em `financialWorkspace.legacySource`. Dados não convertidos não são inventados nem silenciosamente descartados.

## Invariantes

- Previsões não entram no saldo até confirmação.
- Transferências não são receitas nem despesas.
- Pagamento de cartão não duplica despesas.
- Aportes para metas são transferências internas.
- Estado inválido ou formato não suportado nunca é substituído por estado vazio silenciosamente.
