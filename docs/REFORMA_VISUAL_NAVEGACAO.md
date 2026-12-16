# Porquinho · Reforma visual e navegação modular

## Estrutura
A navegação tem 15 destinos: Visão geral, Movimentações, Contas, Entradas, Despesas, Cartões, Cofre, Metas, Orçamento, Planejamento, Rotinas, Previsões, Inteligência, Configuração e Tutoriais. Os itens são agrupados por função. Configuração e Tutoriais ficam no rodapé do menu. Não há avatar, foto ou bloco de perfil.

## Responsividade
No desktop, a barra lateral fica fixa e pode ser recolhida para uma coluna de ícones. Em ecrãs até 900 px, transforma-se num drawer lateral com camada de fundo e botão no cabeçalho. A navegação inferior antiga deixa de ser usada.

## Primeiro acesso
Perfis sem registos são encaminhados para Configuração. A lista destaca saldos de abertura, fonte de renda e categorias. Não inventa valores; a configuração pode ser concluída parcialmente.

## Tutoriais
A Central oferece guias independentes: geral, trabalho e renda, economia e reserva, estado crítico, previsões, cartões e gastos, ganho financeiro e evolução, contas e saldos, orçamento e rotinas, metas e cofres.

## Cálculos
Previsões, liquidez, qualidade e sinais de risco reutilizam PORQUINHO_FINANCIAL_ENGINE. O simulador chama simulateScenario sem gravar movimentações. Resultado operacional é apresentado separadamente de retorno de investimento. Histórico incompleto continua a reduzir a confiança.

A reforma reposiciona componentes existentes para preservar formulários, registos e identificadores. Não altera o formato de backup nem converte previsões em lançamentos confirmados.
