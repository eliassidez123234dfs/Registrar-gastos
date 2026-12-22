import { FIELD_LIMITS, RecurringExpenseInput } from '../../../entities/finance';

/** Valida los datos de un gasto fijo recurrente mensual. */
export function validateRecurringInput(input: RecurringExpenseInput): string | null {
  if (!input.title.trim() || input.title.trim().length > FIELD_LIMITS.titleMax) {
    return `Escribe el nombre del gasto fijo (máx. ${FIELD_LIMITS.titleMax} caracteres).`;
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > FIELD_LIMITS.amountMax) {
    return 'Ingresa un monto válido mayor a 0.';
  }
  if (!Number.isInteger(input.dueDay) || input.dueDay < 1 || input.dueDay > 31) {
    return 'Indica un día de pago entre 1 y 31.';
  }
  if (!FIELD_LIMITS.monthPattern.test(input.lastPaidMonth)) {
    return 'Mes de pago inválido.';
  }
  if (input.notes.trim().length > FIELD_LIMITS.notesMax) {
    return `La nota no puede superar ${FIELD_LIMITS.notesMax} caracteres.`;
  }
  return null;
}
