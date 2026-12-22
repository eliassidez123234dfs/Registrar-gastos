import { FIELD_LIMITS, IncomeInput } from '../../../entities/finance';

/** Valida los datos de un ingreso quincenal, mensual o extraordinario. */
export function validateIncomeInput(input: IncomeInput): string | null {
  const source = input.source.trim();
  if (!source || source.length > FIELD_LIMITS.sourceMax) {
    return `Escribe la fuente del ingreso (máx. ${FIELD_LIMITS.sourceMax} caracteres).`;
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > FIELD_LIMITS.amountMax) {
    return 'Ingresa un monto válido mayor a 0.';
  }
  if (!FIELD_LIMITS.datePattern.test(input.date)) {
    return 'Selecciona una fecha válida.';
  }
  if (input.notes.trim().length > FIELD_LIMITS.notesMax) {
    return `La nota no puede superar ${FIELD_LIMITS.notesMax} caracteres.`;
  }
  return null;
}
