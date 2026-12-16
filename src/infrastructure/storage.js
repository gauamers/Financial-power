const KEY = "financial-power.v1";
const LEGACY = ["porquinho.financeiro.v4","porquinho.financeiro.v3"];
const empty = () => ({schemaVersion:1,createdAt:new Date().toISOString(),settings:{opening:{checking:0,savings:0},discipline:"balanced"},transactions:[],pendingIncome:[],incomeSources:[],categories:[],budgets:{},plannedPayments:[],goals:[],subscriptions:[],routines:[],annualObligations:[],advancedFinance:{}});
export function loadState(storage=localStorage) {
  const current = storage.getItem(KEY);
  if (current) {
    const parsed = JSON.parse(current);
    if (!parsed || parsed.schemaVersion !== 1 || !Array.isArray(parsed.transactions)) throw new Error("Os dados V1 estão corrompidos ou têm um formato desconhecido. Nenhum dado foi substituído.");
    return parsed;
  }
  for (const key of LEGACY) {
    const raw = storage.getItem(key);
    if (!raw) continue;
    const parsed = JSON.parse(raw);
    const source = parsed?.data || parsed;
    if (!source || !Array.isArray(source.transactions)) throw new Error("Backup legado não reconhecido. O original foi preservado.");
    const migrated = {...empty(),...source,schemaVersion:1,settings:{...empty().settings,...source.settings,opening:{...empty().settings.opening,...source.settings?.opening}}};
    return migrated;
  }
  return empty();
}
export function saveState(state, storage=localStorage) {
  const payload = JSON.stringify({...state,schemaVersion:1,updatedAt:new Date().toISOString()});
  storage.setItem(KEY,payload);
}
export function exportBackup(state) {
  return JSON.stringify({app:"FINANCIAL Power",formatVersion:1,exportedAt:new Date().toISOString(),data:state},null,2);
}
export function importBackup(raw) {
  const parsed = JSON.parse(raw);
  const data = parsed?.data || parsed;
  if (!data || !Array.isArray(data.transactions) || !data.settings || typeof data.settings !== "object") throw new Error("Estrutura de backup inválida.");
  return {...empty(),...data,schemaVersion:1};
}
