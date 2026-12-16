# Instruções de manutenção

- Leia `docs/ARCHITECTURE_V2.md` e `docs/FINANCIAL_INVARIANTS.md` antes de alterações estruturais.
- Use módulos canónicos em `src/domain/{core,planning,credit,operations,analytics,migration}/`. Os ficheiros `src/domain/*.js` são fachadas de compatibilidade.
- Mantenha alterações pequenas; não reformate ficheiros inteiros para uma mudança localizada.
- Não misture apresentação, regras financeiras, persistência e migração.
- Nunca transforme previsão em movimento confirmado, duplique despesa ao pagar cartão ou descarte campos desconhecidos.
- Acrescente testes para cada regra nova ou alterada.
- Execute `npm test`, `npm run check` e `npm run test:e2e`.
- Não declare validação concluída antes de o workflow terminar com sucesso.
- Não altere o esquema persistido sem migração retrocompatível e testes de backup/restauração.
