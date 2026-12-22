import {
  FIELD_LIMITS,
  SavingsAccountInput,
  SavingsMovementInput,
} from '../../../entities/finance';

/** Valida una cuenta de ahorro (entidad financiera o ahorro físico) antes de guardarla. */
export function validateSavingsAccountInput(input: SavingsAccountInput): string | null {
  const name = input.name.trim();
  if (!name) return 'Escribe un nombre para identificar tu ahorro.';
  if (name.length > FIELD_LIMITS.savingsNameMax) {
    return `El nombre debe tener máximo ${FIELD_LIMITS.savingsNameMax} caracteres.`;
  }
  if (input.kind !== 'entidad' && input.kind !== 'fisico') {
    return 'Selecciona si es una entidad de ahorro o ahorro físico.';
  }
  if (input.institution.trim().length > FIELD_LIMITS.institutionMax) {
    return `La entidad debe tener máximo ${FIELD_LIMITS.institutionMax} caracteres.`;
  }
  if (!Number.isFinite(input.balance) || input.balance < 0 || input.balance > FIELD_LIMITS.amountMax) {
    return 'El saldo debe ser un número igual o mayor a 0.';
  }
  if (
    !Number.isFinite(input.goalAmount) ||
    input.goalAmount < 0 ||
    input.goalAmount > FIELD_LIMITS.amountMax
  ) {
    return 'La meta debe ser un número igual o mayor a 0.';
  }
  if (
    !Number.isFinite(input.annualRate) ||
    input.annualRate < 0 ||
    input.annualRate > FIELD_LIMITS.annualRateMax
  ) {
    return `La tasa anual debe estar entre 0 y ${FIELD_LIMITS.annualRateMax}%.`;
  }
  if (input.notes.length > FIELD_LIMITS.notesMax) {
    return `Las notas deben tener máximo ${FIELD_LIMITS.notesMax} caracteres.`;
  }
  return null;
}

/** Valida un aporte, rendimiento/aumento de entidad o retiro (con posible 4×1000). */
export function validateSavingsMovementInput(input: SavingsMovementInput): string | null {
  if (!input.accountId.trim()) return 'Selecciona una cuenta de ahorro.';
  if (!input.accountName.trim()) return 'Falta el nombre de la cuenta de ahorro.';
  if (input.type !== 'deposito' && input.type !== 'rendimiento' && input.type !== 'retiro') {
    return 'Selecciona un tipo de movimiento válido.';
  }
  if (input.type === 'rendimiento' && input.accountKind !== 'entidad') {
    return 'Los aumentos o rendimientos aplican únicamente a entidades de ahorro.';
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > FIELD_LIMITS.amountMax) {
    return 'Ingresa un monto válido mayor a 0.';
  }
  if (
    !Number.isFinite(input.taxAmount) ||
    input.taxAmount < 0 ||
    input.taxAmount > FIELD_LIMITS.amountMax
  ) {
    return 'El monto de 4×1000 debe ser válido.';
  }
  if (input.type !== 'retiro' && input.taxAmount !== 0) {
    return 'El impuesto 4×1000 solo se registra en retiros.';
  }
  if (!FIELD_LIMITS.datePattern.test(input.date)) {
    return 'Selecciona una fecha válida.';
  }
  if (input.notes.length > FIELD_LIMITS.notesMax) {
    return `Las notas deben tener máximo ${FIELD_LIMITS.notesMax} caracteres.`;
  }
  return null;
}
