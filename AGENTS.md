# Instruções de manutenção do SPANTIAL

- Antes de editar, leia `docs/ARCHITECTURE_V2.md` e `docs/FINANCIAL_INVARIANTS.md`.
- Use os módulos canónicos em `src/domain/{core,planning,credit,operations,analytics,migration}/`. Os ficheiros `src/domain/*.js` são apenas fachadas de compatibilidade.
- Mantenha cada alteração localizada. Não reformate ficheiros inteiros para mudar uma regra pequena.
- Não misture apresentação, regras financeiras, persistência e migração.
- Nunca transforme previsão em movimento confirmado; nunca duplique despesa ao pagar cartão; não apague dados desconhecidos na migração.
- Acrescente teste unitário para cada regra nova ou alterada.
- Verifique `npm test`, `npm run check` e `npm run test:e2e`.
- Não declare validação concluída enquanto o workflow correspondente não terminar com sucesso.
- Não alterar o esquema persistido sem migração retrocompatível e testes de backup/restauração.
