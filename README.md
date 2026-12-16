# Porquinho · Financial Power

**Porquinho V16.5** é uma aplicação financeira pessoal com registo local, planeamento, acompanhamento de compromissos e análise de liquidez.

## Executar
Abra `index.html` num navegador moderno ou sirva esta pasta por HTTP local. Não há dependências externas obrigatórias nem etapa de compilação.

## Publicar no GitHub Pages
1. Abra **Settings → Pages** no repositório.
2. Em **Build and deployment**, seleccione **Deploy from a branch**.
3. Escolha a branch `main` e a pasta `/(root)`.
4. Guarde a configuração e abra o endereço apresentado pelo GitHub Pages.

## Navegação funcional
| Módulo | Conteúdo principal |
|---|---|
| Painel | Situação actual, previsões, riscos, tendências e diagnóstico. |
| Movimentações | Livro financeiro, fluxo, consumo por categoria, impacto dos registos e selector global de histórico (6/12/24/36 meses ou até 120 meses). |
| Planeamento | Orçamentos, compromissos, compras, prestações e simulações. |
| Rotinas | Recorrências, calendário, vencimentos e colisões de compromissos. |
| Renda | Fontes de rendimento, regularidade, atrasos e dependência por fonte. |
| Cofre | Metas, reservas, cobertura e liquidez protegida. |
| Ajustes | Parâmetros, integridade, conciliação, backups e recuperação. |

O antigo destino independente **Financial Intelligence / FIG** foi retirado da navegação. As análises foram integradas nos módulos acima; não é necessário pesquisar para descobrir a área correcta. Cada bloco analítico é apresentado com título e descrição contextual.

## Estrutura
- `index.html`: estrutura e ponto de entrada.
- `css/style.css` e `css/layers/`: estilos e camadas incrementais.
- `js/app.js`: núcleo original da aplicação.
- `js/porquinho-v13.js`, `js/porquinho-v15.js`, `js/porquinho-v16.js`: extensões versionadas na ordem original.
- `js/modules.js`: registo de módulos preparado anteriormente; não é carregado nesta fase porque o núcleo depende de scripts clássicos e APIs globais.
- `docs/ARCHITECTURE.md`: mapa de dependências e distribuição funcional.
- `docs/FORECASTING.md`: motor de previsão e limitações.

A divisão preserva a ordem dos scripts clássicos para não quebrar inicialização, migrações, armazenamento e integrações entre versões. A extracção de serviços internos será incremental, com testes de regressão.

## Previsões e limites
O motor V16.4 combina compromissos e recebimentos calendarizados com histórico de despesas variáveis, ponderação por recência, controlo de valores extremos, tendência limitada e sazonalidade suavizada. Apresenta um cenário central e uma faixa conservadora/favorável de sensibilidade. A faixa não é um intervalo estatístico garantido e a projecção não é saldo bancário confirmado. Consulte `docs/FORECASTING.md`.

## Dados e privacidade
Os dados financeiros são armazenados localmente no navegador/dispositivo. Esta versão não sincroniza movimentos com um servidor ou conta. Limpar os dados do navegador pode apagar os registos locais. Exporte e guarde backups fora do dispositivo.

## Verificação técnica
Os quatro ficheiros JavaScript passaram por `node --check`. Isso confirma sintaxe, mas não substitui testes funcionais de ponta a ponta nem a conferência dos dados com extractos bancários.


## Motor financeiro transversal V16.5

Todos os módulos analíticos consomem o mesmo motor de dados. A fotografia partilhada relaciona liquidez, renda, movimentos, orçamentos, compromissos, cartões, metas e qualidade dos dados. A previsão usa estimadores robustos, tendência Theil–Sen, sazonalidade suavizada, análise de concentração e cenários de sensibilidade. Veja [docs/FINANCIAL_ENGINE.md](docs/FINANCIAL_ENGINE.md).

## Testes
Execute `node --test tests/financial-engine.test.js`. O GitHub Actions verifica a sintaxe dos scripts, a ordem de carregamento e a suite de cálculos.
