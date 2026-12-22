/** Redondea de forma segura a 2 decimales evitando artefactos de punto flotante. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Convierte una entrada de texto numérica (permitiendo coma o punto decimal)
 * a número. Devuelve `0` si está vacía y `fallbackEmpty` es `true`.
 */
export function parseDecimalInput(raw: string, allowEmptyAsZero = false): number {
  const normalized = raw.trim().replace(',', '.');
  if (normalized === '') {
    return allowEmptyAsZero ? 0 : Number.NaN;
  }
  return Number(normalized);
}
