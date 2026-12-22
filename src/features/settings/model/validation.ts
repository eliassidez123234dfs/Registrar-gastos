import { FIELD_LIMITS, UserSettingsInput } from '../../../entities/finance';

/** Valida preferencias de perfil, metas de presupuesto y categorías personalizadas. */
export function validateSettingsInput(input: UserSettingsInput): string | null {
  const displayName = input.displayName.trim();
  if (!displayName || displayName.length > FIELD_LIMITS.displayNameMax) {
    return `Escribe un nombre válido (máx. ${FIELD_LIMITS.displayNameMax} caracteres).`;
  }
  if (!Number.isFinite(input.weeklyBudget) || input.weeklyBudget < 0) {
    return 'El presupuesto semanal debe ser mayor o igual a 0.';
  }
  if (!Number.isFinite(input.fortnightlyTarget) || input.fortnightlyTarget < 0) {
    return 'La meta quincenal debe ser mayor o igual a 0.';
  }
  if (
    input.customCategories &&
    input.customCategories.length > FIELD_LIMITS.customCategoriesMax
  ) {
    return `Puedes crear máximo ${FIELD_LIMITS.customCategoriesMax} categorías personalizadas.`;
  }
  return null;
}
