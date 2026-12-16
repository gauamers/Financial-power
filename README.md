# FINANCIAL Power

Sistema pessoal de organização financeira. Versão 1.0.0, reconstruída com módulos independentes e domínio financeiro explícito.

## Executar

O projecto é estático e usa módulos nativos do navegador. Sirva a pasta por HTTP (por exemplo, `npx serve .`) e abra a URL local. Não abra `index.html` via `file://`, pois navegadores restringem módulos ES nesse contexto.

## Verificações

- `npm test`: testes unitários do domínio financeiro.
- `npm run check`: validação sintáctica dos módulos.

## Princípios financeiros

- Valores são armazenados como inteiros em centavos.
- Receitas pendentes não aumentam o saldo confirmado.
- Transferências internas alteram a distribuição entre contas, nunca o total de receitas ou despesas.
- Dados inválidos interrompem a gravação; não há reparação silenciosa.
- Os dados ficam no armazenamento local do navegador. Exporte backups regularmente.

## Estrutura

- `src/domain`: regras puras de dinheiro e livro financeiro.
- `src/application`: reservado para casos de uso quando a complexidade exigir orquestração.
- `src/infrastructure`: persistência e fronteiras externas.
- `src`: interface e composição da aplicação.
- `tests`: testes automatizados do domínio.

A reconstrução substitui a implementação legada. Funcionalidades avançadas como cartões de crédito, ciclos de facturação, metas com cobertura, previsões de renda e recorrências devem ser implementadas como domínios explícitos e testados antes de serem expostas na interface.
