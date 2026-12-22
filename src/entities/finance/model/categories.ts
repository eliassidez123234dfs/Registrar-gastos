import {
  CATEGORY_LABELS,
  DEFAULT_CATEGORY_KEYS,
  DefaultExpenseCategory,
  ExpenseCategory,
} from './types';

/** Devuelve la etiqueta legible de una categoría base o personalizada. */
export function getCategoryLabel(category: ExpenseCategory): string {
  if (category in CATEGORY_LABELS) {
    return CATEGORY_LABELS[category as DefaultExpenseCategory];
  }
  return category.charAt(0).toUpperCase() + category.slice(1);
}

/** Combina las categorías base con las categorías personalizadas sin duplicados. */
export function getAllCategories(customCategories: string[] = []): string[] {
  const seen = new Set<string>(DEFAULT_CATEGORY_KEYS);
  const result: string[] = [...DEFAULT_CATEGORY_KEYS];
  for (const raw of customCategories) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}
