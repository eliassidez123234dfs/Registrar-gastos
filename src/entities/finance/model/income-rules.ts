import { parseLocalDate } from '../../../shared/lib/date';
import { FortnightSlot, IncomeFrequency } from './types';

/** Calcula la quincena correspondiente: `1` (días 1–15) o `2` (días 16–fin de mes). */
export function getFortnightSlotFromDate(isoDate: string): FortnightSlot {
  const dayOfMonth = parseLocalDate(isoDate).getDate();
  return dayOfMonth <= 15 ? 1 : 2;
}

/**
 * Resuelve el corte quincenal efectivo para un ingreso.
 * Centraliza la regla que antes estaba duplicada en `firestoreService` y `QuickAddSheet`.
 */
export function resolveFortnightSlot(
  frequency: IncomeFrequency,
  requestedSlot: FortnightSlot,
  isoDate: string
): FortnightSlot {
  if (frequency !== 'quincenal') {
    return 0;
  }
  return requestedSlot === 1 || requestedSlot === 2
    ? requestedSlot
    : getFortnightSlotFromDate(isoDate);
}
