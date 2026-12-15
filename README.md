# Porquinho · Financial Power

Aplicação financeira pessoal Porquinho V16.3, integrada ao repositório e preparada para publicação como site estático.

## Estado desta importação

O código original foi preservado integralmente em `index.html`. O arquivo recebido contém o HTML, CSS e JavaScript compactados em um único documento, que descompacta a aplicação no navegador. Isso permite publicar e testar o site sem introduzir um processo de build ou alterar a lógica financeira.

## Publicação no GitHub Pages

1. Abra **Settings → Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch**.
3. Selecione a branch `main` e a pasta `/(root)`.
4. Salve e aguarde a publicação.

## Requisitos

Navegador moderno com suporte a `DecompressionStream`. O próprio documento apresenta uma mensagem caso o navegador não tenha esse recurso.

## Dados

Os dados são mantidos localmente no navegador/dispositivo. Não há sincronização com servidor nesta versão. Faça backup pelos recursos da aplicação antes de limpar os dados do navegador ou trocar de dispositivo.

## Próxima etapa de desenvolvimento

A importação inicial prioriza preservar o funcionamento do V16.3. A separação real em módulos de HTML, CSS e JavaScript será feita posteriormente, extraindo responsabilidades gradualmente e testando cada alteração para não comprometer o armazenamento, os cálculos, as migrações ou o histórico financeiro.
