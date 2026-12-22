import { CurrencyCode, formatMoney } from '../../../entities/finance';
import type { CategoryBreakdownItem } from '../../../features/analytics';

interface CategoryBreakdownCardProps {
  items: CategoryBreakdownItem[];
  averageDailyExpense: number;
  currency: CurrencyCode;
  masked: boolean;
}

/** Tarjeta de desglose mensual de gastos por categoría. */
export function CategoryBreakdownCard({
  items,
  averageDailyExpense,
  currency,
  masked,
}: CategoryBreakdownCardProps) {
  if (items.length === 0) return null;

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Gasto por categoría
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          Promedio por día activo: {formatMoney(averageDailyExpense, currency, masked)}
        </span>
      </div>

      <ul className="mt-4 space-y-3">
        {items.slice(0, 6).map((item) => (
          <li key={item.category}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-slate-700 dark:text-slate-300 truncate">{item.label}</span>
              <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                {formatMoney(item.amount, currency, masked)} · {item.pct}%
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-slate-700 dark:bg-slate-300"
                style={{ width: `${Math.max(4, item.pct)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
