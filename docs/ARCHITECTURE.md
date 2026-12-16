# Arquitectura do Porquinho V16.4

## 1. Ponto de entrada e ordem de execução

`index.html` contém a estrutura sem blocos inline de CSS/JavaScript. Carrega seis folhas de estilo e quatro scripts clássicos em sequência. Os scripts não usam `async` nem `type="module"`: versões posteriores dependem de funções e objectos globais criados pelas versões anteriores.

### CSS
| Ordem | Ficheiro | Origem / finalidade |
|---:|---|---|
| 1 | `css/style.css` | Estilos principais. |
| 2 | `css/layers/v13-purposeful-ui.css` | Refinamentos de interface V13. |
| 3 | `css/layers/v15-refinements.css` | Ajustes visuais V15. |
| 4 | `css/layers/v12-3-period-order.css` | Correcção do selector global de período V12.3. |
| 5 | `css/layers/v16-analysis-components.css` | Componentes analíticos V16. |
| 6 | `css/layers/v16-3-controls.css` | Controlos e apresentação V16.3/V16.4. |

### JavaScript
| Ordem | Ficheiro | Responsabilidade |
|---:|---|---|
| 1 | `js/app.js` | Núcleo V1–V12: estado, interface base, armazenamento, eventos e cálculos. |
| 2 | `js/porquinho-v13.js` | Extensões de interface, contas domésticas, compras e ferramentas auxiliares. |
| 3 | `js/porquinho-v15.js` | Arquivo, retenção, histórico, integridade e extensões V15. |
| 4 | `js/porquinho-v16.js` | Análises distribuídas, previsão melhorada e simulador. |

`js/modules.js` continua no repositório como registo de módulos, mas não é carregado pelo ponto de entrada. Converter o núcleo para ES Modules exigiria resolver as dependências globais e a ordem de inicialização; esta alteração evita essa migração arriscada.

## 2. Distribuição das análises

O antigo `view-intelligence` e o ecrã separado foram removidos. O motor V16 continua a calcular os grupos de informação, mas cria blocos dentro das vistas funcionais existentes.

| Vista | Blocos integrados |
|---|---|
| `view-dashboard` | Panorama, trajectória, previsões, margem de incerteza, sinais e memória financeira. |
| `view-movements` | Resultado operacional, consumo por categoria, cascata de caixa, movimentos recentes, operações de maior impacto e selector global de histórico (6/12/24/36 meses ou até 120 meses). |
| `view-planning` | Planeado versus realizado, janela temporal de compra, simulador, ferramentas de compra e fluxo de compromissos/dívidas. |
| `view-recurring` | Obrigações abertas, calendário de recebimentos e vencimentos, concentração e colisões de datas, auditoria de recorrências. |
| `view-income` | Composição e dependência de fontes, regularidade e atrasos observados. |
| `view-vault` | Contas, reserva, metas e cobertura. |
| `view-settings` | Integridade, conciliação, cenários de controlo, histórico de auditoria, backups e recuperação. |

Ferramentas de compra e avaliação foram realocadas para Planeamento; diagnóstico de decisões para Painel; auditoria de assinaturas para Rotinas; e o conjunto V10 de integridade/recuperação para Ajustes. Atalhos antigos para `intelligence` redireccionam para o Painel, e os passos do guia foram associados às áreas funcionais correspondentes.

## 3. Interfaces e actualização

O controlador V16 cria um contentor analítico em cada vista e actualiza esses contentores após o ciclo global de renderização. A renderização usa os dados existentes e não cria transacções, altera metas, modifica saldos nem confirma recebimentos. O simulador permanece isolado do livro financeiro.

A selecção de datas no calendário revela os eventos daquele dia. A simulação de compra mantém as hipóteses de preço, entrada, parcelas e mês de execução, sem presumir juros, taxas ou aprovação de crédito não informados.

## 4. Persistência e dados

O armazenamento principal e as migrações originais foram mantidos. A chave de apresentação analítica é separada do armazenamento financeiro. A chave de dados financeiros `porquinho.financeiro.v4`, os snapshots e as rotinas de migração não foram substituídos por uma nova estrutura.

Os dados continuam locais ao navegador. Não existe sincronização remota nesta versão. A exportação de backup deve ser guardada fora do dispositivo.

## 5. Próximos limites de refactorização

O núcleo `js/app.js` continua extenso e contém responsabilidades históricas entrelaçadas. Esta separação não equivale a uma extracção completa de domínio. Próximas etapas seguras:
1. Mapear entradas e saídas públicas de armazenamento, cálculos, validação, transacções e gráficos.
2. Criar testes de regressão para saldos, transferências, facturas, atrasados, metas e migrações.
3. Extrair uma responsabilidade de cada vez atrás de interfaces compatíveis.
4. Só depois avaliar ES Modules e importações explícitas.

Não preencher módulos reservados com duplicações da lógica existente. A fonte de verdade deve permanecer única.


## 6. Motor financeiro transversal V16.5

`js/financial-engine.js` passa a ser carregado depois das camadas V13/V15 e antes da análise V16. Produz uma fotografia única a partir do livro, fontes de renda, agenda de compromissos, contas domésticas, cartões, metas, orçamentos e parâmetros de Ajustes. A camada V16 consome a previsão desse motor; os seis módulos analíticos exibem indicadores ligados à mesma fotografia. A API disponibiliza também contextos e subscrição para futuras interfaces sem dependências circulares.

A validação não corrige nem apaga automaticamente registos. Os problemas são classificados e apresentados como alertas de qualidade; o estado original e as chaves de armazenamento são preservados. Consulte `docs/FINANCIAL_ENGINE.md` e execute a suite em `tests/financial-engine.test.js`.
