# OUTEXT — Sistema de responsividade

A camada OUTEXT adapta a interface ao espaço CSS efectivamente disponível, sem bloquear o zoom do navegador nem alterar dados financeiros.

## Matriz de referência

| Classe | Viewports de referência |
|---|---|
| Smartphone vertical | 320×568, 375×812, 430×932 |
| Smartphone horizontal | 844×390 |
| Smartphone com pedido de site desktop | Recuperação por ecrã físico + toque |
| Tablet vertical | 768×1024 |
| Tablet horizontal | 1024×768 |
| Quadrado / dobrável | 800×800 |
| Janela desktop compacta | 800×700 |
| Notebook / desktop | 1280×720, 1440×900 |
| Monitor grande / ultrawide | 1920×1080, 2560×1080 |

## Zoom

A camada não define `zoom`, `transform: scale()`, `maximum-scale` nem `user-scalable=no`. Os breakpoints respondem ao viewport em píxeis CSS, permitindo que o navegador reordene os módulos naturalmente a 80%, 90%, 100%, 110%, 125%, 150%, 175% e 200%.

## Implementação

- `css/responsive.css`: regras de composição, grelhas, navegação, áreas seguras, tabelas e janelas compactas.
- `js/responsive.js`: detecta a combinação de ecrã pequeno, toque e viewport desktop para recuperar a composição móvel quando o navegador pede a versão desktop.
- `index.html`: viewport com `viewport-fit=cover`; camada responsiva carregada depois dos estilos anteriores.

A detecção não usa user-agent. O estado financeiro, o armazenamento e os cálculos não são alterados pela camada.

## Limites de validação

O CI valida sintaxe, existência e ordem dos recursos, bem como a presença das regras essenciais. Isto não equivale a uma captura visual automatizada em todos os navegadores, dispositivos físicos ou níveis de zoom. A aprovação visual final deve ser feita na matriz real, incluindo Safari iOS, Chrome Android e navegadores desktop.
