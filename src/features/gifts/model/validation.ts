import { FIELD_LIMITS, GiftInput } from '../../../entities/finance';

/** Valida los datos de un regalo recibido o entregado. */
export function validateGiftInput(input: GiftInput): string | null {
  const title = input.title.trim();
  const person = input.person.trim();
  const occasion = input.occasion.trim();
  if (!person || person.length > FIELD_LIMITS.personMax) {
    return `Indica la persona (máx. ${FIELD_LIMITS.personMax} caracteres).`;
  }
  if (!title || title.length > FIELD_LIMITS.giftTitleMax) {
    return `Describe el regalo (máx. ${FIELD_LIMITS.giftTitleMax} caracteres).`;
  }
  if (!occasion || occasion.length > FIELD_LIMITS.occasionMax) {
    return `Indica la ocasión (máx. ${FIELD_LIMITS.occasionMax} caracteres).`;
  }
  if (
    !Number.isFinite(input.estimatedValue) ||
    input.estimatedValue < 0 ||
    input.estimatedValue > FIELD_LIMITS.amountMax
  ) {
    return 'Ingresa un valor estimado mayor o igual a 0.';
  }
  if (!FIELD_LIMITS.datePattern.test(input.date)) {
    return 'Selecciona una fecha válida.';
  }
  if (input.notes.trim().length > FIELD_LIMITS.notesMax) {
    return `La nota no puede superar ${FIELD_LIMITS.notesMax} caracteres.`;
  }
  return null;
}
