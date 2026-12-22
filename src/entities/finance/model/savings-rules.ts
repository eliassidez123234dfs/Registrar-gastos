import { roundMoney } from '../../../shared/lib/number';
import { FIELD_LIMITS, SavingsKind, SavingsMovementType } from './types';

export const SAVINGS_KIND_LABELS: Record<SavingsKind, string> = {
  entidad: 'Entidad de ahorro',
  fisico: 'Ahorro físico',
};

export const SAVINGS_MOVEMENT_LABELS: Record<SavingsMovementType, string> = {
  deposito: 'Aporte',
  rendimiento: 'Aumento / rendimiento',
  retiro: 'Retiro',
};

/** Calcula el impuesto 4×1000 (0,4%) para un retiro gravado, redondeado a 2 decimales. */
export function calculate4x1000(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return roundMoney(amount * FIELD_LIMITS.taxRate4x1000);
}

/**
 * Calcula el aumento/rendimiento generado por una entidad a partir únicamente
 * de su saldo actual, su tasa de referencia (% EA) y la cantidad de días.
 * Fórmula efectiva anual compuesta: saldo * ((1 + tasa/100)^(días/365) - 1).
 */
export function calculateYieldFromRate(
  balance: number,
  annualRate: number,
  days: number
): number {
  if (
    !Number.isFinite(balance) ||
    balance <= 0 ||
    !Number.isFinite(annualRate) ||
    annualRate <= 0 ||
    !Number.isFinite(days) ||
    days <= 0
  ) {
    return 0;
  }
  const periodFactor = Math.pow(1 + annualRate / 100, days / 365) - 1;
  return roundMoney(balance * periodFactor);
}

/**
 * Devuelve el impacto neto del movimiento sobre el saldo de la cuenta.
 * - Aporte o rendimiento: suma `amount`.
 * - Retiro: resta `amount + taxAmount` (incluye 4×1000 cuando aplica).
 */
export function getMovementBalanceDelta(
  type: SavingsMovementType,
  amount: number,
  taxAmount: number
): number {
  if (type === 'retiro') {
    return -roundMoney(amount + taxAmount);
  }
  return roundMoney(amount);
}
