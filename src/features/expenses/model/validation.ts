import { ExpenseInput, FIELD_LIMITS } from '../../../entities/finance';

/** Valida los datos de un gasto contra los límites sincronizados con `firestore.rules`. */
export function validateExpenseInput(input: ExpenseInput): string | null {
  const title = input.title.trim();
  if (!title || title.length > FIELD_LIMITS.titleMax) {
    return `Escribe un concepto entre 1 y ${FIELD_LIMITS.titleMax} caracteres.`;
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > FIELD_LIMITS.amountMax) {
    return 'Ingresa un monto válido mayor a 0.';
  }
  if (!input.category.trim() || input.category.trim().length > FIELD_LIMITS.categoryMax) {
    return `Selecciona una categoría válida (máx. ${FIELD_LIMITS.categoryMax} caracteres).`;
  }
  if (!FIELD_LIMITS.datePattern.test(input.date)) {
    return 'Selecciona una fecha válida.';
  }
  if (input.notes.trim().length > FIELD_LIMITS.notesMax) {
    return `La nota no puede superar ${FIELD_LIMITS.notesMax} caracteres.`;
  }
  return null;
}
