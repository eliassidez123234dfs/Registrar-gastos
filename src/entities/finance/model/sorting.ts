import { SortOption } from './types';

/** Ordena cualquier arreglo con fecha y monto según el criterio `SortOption`. */
export function sortRecords<T>(
  items: T[],
  sortBy: SortOption,
  getDate: (item: T) => string,
  getAmount: (item: T) => number
): T[] {
  const copy = [...items];
  copy.sort((a, b) => {
    if (sortBy === 'reciente') return getDate(b).localeCompare(getDate(a));
    if (sortBy === 'antiguo') return getDate(a).localeCompare(getDate(b));
    if (sortBy === 'mayor') return getAmount(b) - getAmount(a);
    return getAmount(a) - getAmount(b);
  });
  return copy;
}
