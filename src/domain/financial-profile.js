const nullable = value => value === "" || value === undefined || value === null ? null : value;
const boundedInteger = (value, fallback, min, max, label) => {
  if (value === "" || value === undefined || value === null) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) throw new RangeError(label + " inválido.");
  return number;
};
export function readFinancialProfile(state) {
  const preferences = state?.financialWorkspace?.preferences ?? {};
  const settings = state?.financialWorkspace?.settings ?? {};
  return {
    employmentStatus: preferences.employmentStatus ?? "",
    employmentType: preferences.employmentType ?? "",
    incomeFrequency: preferences.incomeFrequency ?? "",
    incomeStability: preferences.incomeStability ?? "",
    householdSize: preferences.householdSize ?? "",
    discipline: preferences.discipline ?? state?.settings?.discipline ?? "balanced",
    financialMode: preferences.financialMode ?? "",
    referenceNetIncomeCents: preferences.referenceNetIncomeCents ?? null,
    forecastMonths: settings.forecastMonths ?? 6,
    emergencyMonths: settings.emergencyMonths ?? 3
  };
}
export function updateFinancialProfile(state, values) {
  const referenceNetIncomeCents = values.referenceNetIncome === "" || values.referenceNetIncome === undefined || values.referenceNetIncome === null ? null : Math.round(Number(values.referenceNetIncome) * 100);
  if (referenceNetIncomeCents !== null && (!Number.isSafeInteger(referenceNetIncomeCents) || referenceNetIncomeCents < 0)) {
    throw new RangeError("O rendimento de referência deve ser um valor não negativo válido.");
  }
  const householdSize = values.householdSize === "" ? null : boundedInteger(values.householdSize, null, 1, 10, "Número de pessoas");
  const forecastMonths = boundedInteger(values.forecastMonths, state.financialWorkspace?.settings?.forecastMonths ?? 6, 1, 36, "Horizonte de previsão");
  const emergencyMonths = boundedInteger(values.emergencyMonths, state.financialWorkspace?.settings?.emergencyMonths ?? 3, 1, 24, "Cobertura de emergência");
  const discipline = nullable(values.discipline) ?? state.settings?.discipline ?? "balanced";
  return {
    ...state,
    settings: { ...state.settings, discipline },
    financialWorkspace: {
      ...state.financialWorkspace,
      settings: { ...state.financialWorkspace.settings, forecastMonths, emergencyMonths },
      preferences: {
        ...state.financialWorkspace.preferences,
        employmentStatus: nullable(values.employmentStatus),
        employmentType: nullable(values.employmentType),
        incomeFrequency: nullable(values.incomeFrequency),
        incomeStability: nullable(values.incomeStability),
        householdSize,
        discipline: nullable(values.discipline),
        financialMode: nullable(values.financialMode),
        referenceNetIncomeCents
      }
    }
  };
}
