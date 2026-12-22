import { FIELD_LIMITS, LoanInput } from '../../../entities/finance';

/** Valida los datos de un préstamo rápido. */
export function validateLoanInput(input: LoanInput): string | null {
  if (!input.person.trim() || input.person.trim().length > FIELD_LIMITS.personMax) {
    return `Indica la persona (máx. ${FIELD_LIMITS.personMax} caracteres).`;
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
