# Arquitectura do Porquinho V17.1

## 1. Ponto de entrada e ordem de execução

`index.html` contém a estrutura sem blocos inline de CSS/JavaScript. Carrega oito folhas de estilo e sete scripts clássicos em sequência. Os scripts não usam `async` nem `type="module"`: versões posteriores dependem de funções e objectos globais criados pelas versões anteriores.

### CSS
| Ordem | Ficheiro | Origem / finalidade |
|---:|---|---|
| 1 | `css/style.css` | Estilos principais. |
| 2 | `css/layers/v13-purposeful-ui.css` | Refinamentos de interface V13. |
| 3 | `css/layers/v15-refinements.css` | Ajustes visuais V15. |
| 4 | `css/layers/v12-3-period-order.css` | Correcção do selector global de período V12.3. |
| 5 | `css/layers/v16-analysis-components.css` | Componentes analíticos V16. |
| 6 | `css/layers/v16-3-controls.css` | Controlos e apresentação V16.3/V16.4. |
| 7 | `css/responsive.css` | Regras de adaptação por viewport e dispositivo. |
| 8 | `css/navigation-hub.css` | Sidebar, drawer, temas e apresentação dos módulos. |

### JavaScript
| Ordem | Ficheiro | Responsabilidade |
|---:|---|---|
| 1 | `js/app.js` | Núcleo V1–V12: estado, interface base, armazenamento, eventos e cálculos. |
| 2 | `js/porquinho-v13.js` | Extensões de interface, contas domésticas, compras e ferramentas auxiliares. |
| 3 | `js/porquinho-v15.js` | Arquivo, retenção, histórico, integridade e extensões V15. |
| 4 | `js/financial-engine.js` | Motor transversal, validação somente leitura, fotografia partilhada, previsão e simulação. |
| 5 | `js/porquinho-v16.js` | Apresentação analítica distribuída e simulador. |
| 6 | `js/responsive.js` | Recuperação de composição para dispositivos tácteis e viewports desktop. |
| 7 | `js/navigation-hub.js` | Navegação, sidebar, temas e montagem dos módulos. |

O registo ES Modules experimental e os ficheiros vazios reservados para futuras extracções foram removidos: não participavam na execução e sugeriam uma modularidade que ainda não existia. Não foi iniciada uma migração para ES Modules, pois o núcleo depende de APIs globais e da ordem clássica de inicialização.

## 2. Distribuição das análises

A análise transversal deixou de depender de um centro FIG paralelo. O destino Inteligência e o destino Previsões são vistas funcionais próprias, alimentadas pela mesma fotografia do motor; os indicadores contextuais também são distribuídos pelas áreas operacionais.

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
2. Ampliar testes de regressão para migrações, cartões, recorrências, atrasados e recuperação de backups.
3. Extrair uma responsabilidade de cada vez atrás de interfaces compatíveis, sem manter duas fontes de verdade.
4. Só depois avaliar ES Modules e importações explícitas.

Não preencher módulos reservados com duplicações da lógica existente. A fonte de verdade deve permanecer única.


## 6. Motor financeiro transversal V17.1

`js/financial-engine.js` é carregado depois das camadas V13/V15 e antes da análise V16. Produz uma fotografia única a partir do livro, fontes de renda, agenda de compromissos, contas domésticas, cartões, metas, orçamentos e parâmetros de Ajustes. A camada V16 consome a previsão desse motor; os seis módulos analíticos exibem indicadores ligados à mesma fotografia. A API disponibiliza também contextos e subscrição para futuras interfaces sem dependências circulares.

A validação não corrige nem apaga automaticamente registos. Os problemas são classificados e apresentados como alertas de qualidade; o estado original e as chaves de armazenamento são preservados. Consulte `docs/FINANCIAL_ENGINE.md` e execute a suite em `tests/financial-engine.test.js`.
