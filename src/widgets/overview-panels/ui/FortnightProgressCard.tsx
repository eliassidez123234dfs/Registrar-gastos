import { CurrencyCode, formatMoney, QuickAddMode } from '../../../entities/finance';

interface FortnightProgressCardProps {
  fortnight1Expense: number;
  fortnight1Income: number;
  fortnight2Expense: number;
  fortnight2Income: number;
  fortnightlyTarget: number;
  currency: CurrencyCode;
  masked: boolean;
  onQuickAdd: (mode: QuickAddMode) => void;
}

/** Tarjeta de progreso de 1ª (días 1–15) y 2ª quincena (16–fin de mes). */
export function FortnightProgressCard({
  fortnight1Expense,
  fortnight1Income,
  fortnight2Expense,
  fortnight2Income,
  fortnightlyTarget,
  currency,
  masked,
  onQuickAdd,
}: FortnightProgressCardProps) {
  const q1Pct =
    fortnightlyTarget > 0
      ? Math.min(100, Math.round((fortnight1Expense / fortnightlyTarget) * 100))
      : null;
  const q2Pct =
    fortnightlyTarget > 0
      ? Math.min(100, Math.round((fortnight2Expense / fortnightlyTarget) * 100))
      : null;

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Cortes de quincena (la 15)
        </h2>
        <button
          type="button"
          onClick={() => onQuickAdd('ingreso')}
          className="text-sm font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0 min-h-[40px]"
        >
          + Añadir ingreso
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="text-slate-700 dark:text-slate-300">1ª quincena (días 1–15)</span>
            <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
              Gastado {formatMoney(fortnight1Expense, currency, masked)} · Ingreso{' '}
              {formatMoney(fortnight1Income, currency, masked)}
            </span>
          </div>
          {q1Pct !== null && (
            <div className="mt-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  q1Pct >= 90 ? 'bg-rose-600' : 'bg-teal-600'
                }`}
                style={{ width: `${q1Pct}%` }}
              />
            </div>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="text-slate-700 dark:text-slate-300">2ª quincena (días 16–fin)</span>
            <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
              Gastado {formatMoney(fortnight2Expense, currency, masked)} · Ingreso{' '}
              {formatMoney(fortnight2Income, currency, masked)}
            </span>
          </div>
          {q2Pct !== null && (
            <div className="mt-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  q2Pct >= 90 ? 'bg-rose-600' : 'bg-teal-600'
                }`}
                style={{ width: `${q2Pct}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {fortnightlyTarget === 0 && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Configura tu meta de gasto quincenal en Ajustes para ver las barras de avance.
        </p>
      )}
    </section>
  );
}
