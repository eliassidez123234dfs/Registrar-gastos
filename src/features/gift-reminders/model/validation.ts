import { FIELD_LIMITS, GiftReminderInput } from '../../../entities/finance';

/** Valida los datos de un recordatorio de próximo regalo. */
export function validateGiftReminderInput(input: GiftReminderInput): string | null {
  if (!input.person.trim() || input.person.trim().length > FIELD_LIMITS.personMax) {
    return `Indica la persona (máx. ${FIELD_LIMITS.personMax} caracteres).`;
  }
  if (!input.occasion.trim() || input.occasion.trim().length > FIELD_LIMITS.occasionMax) {
    return `Indica la ocasión (máx. ${FIELD_LIMITS.occasionMax} caracteres).`;
  }
  if (!FIELD_LIMITS.datePattern.test(input.eventDate)) {
    return 'Selecciona la fecha del evento.';
  }
  if (!input.idea.trim() || input.idea.trim().length > FIELD_LIMITS.ideaMax) {
    return `Escribe una idea de regalo (máx. ${FIELD_LIMITS.ideaMax} caracteres).`;
  }
  if (
    !Number.isFinite(input.plannedBudget) ||
    input.plannedBudget < 0 ||
    input.plannedBudget > FIELD_LIMITS.amountMax
  ) {
    return 'El presupuesto planeado debe ser mayor o igual a 0.';
  }
  if (input.notes.trim().length > FIELD_LIMITS.notesMax) {
    return `La nota no puede superar ${FIELD_LIMITS.notesMax} caracteres.`;
  }
  return null;
}
