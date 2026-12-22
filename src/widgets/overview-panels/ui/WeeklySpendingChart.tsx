import { CurrencyCode, formatMoney } from '../../../entities/finance';
import type { WeekDayInfo } from '../../../shared/lib/date';

export interface WeeklyDayTotal extends WeekDayInfo {
  amount: number;
}

interface WeeklySpendingChartProps {
  totals: WeeklyDayTotal[];
  maxAmount: number;
  totalWeek: number;
  totalWeekdays: number;
  weeklyBudget: number;
  currency: CurrencyCode;
  masked: boolean;
}

/** Gráfica de barras L–D separando visualmente gastos entre semana y fin de semana. */
export function WeeklySpendingChart({
  totals,
  maxAmount,
  totalWeek,
  totalWeekdays,
  weeklyBudget,
  currency,
  masked,
}: WeeklySpendingChartProps) {
  const weeklyBudgetPct =
    weeklyBudget > 0 ? Math.min(100, Math.round((totalWeek / weeklyBudget) * 100)) : null;

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Gastos de esta semana
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Entre semana (L–V): {formatMoney(totalWeekdays, currency, masked)} · Total:{' '}
            {formatMoney(totalWeek, currency, masked)}
          </p>
        </div>
        {weeklyBudgetPct !== null && (
          <span
            className={`text-xs font-medium tabular-nums ${
              weeklyBudgetPct >= 90
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {weeklyBudgetPct}% de meta semanal
          </span>
        )}
      </div>

      {weeklyBudget > 0 && (
        <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              weeklyBudgetPct !== null && weeklyBudgetPct >= 90 ? 'bg-rose-600' : 'bg-teal-600'
            }`}
            style={{ width: `${weeklyBudgetPct ?? 0}%` }}
          />
        </div>
      )}

      <div className="mt-6 grid grid-cols-7 gap-2 items-end h-36">
        {totals.map((day) => {
          const heightPct =
            day.amount > 0 ? Math.max(10, Math.round((day.amount / maxAmount) * 100)) : 4;
          return (
            <div key={day.iso} className="flex flex-col items-center h-full justify-end gap-2">
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate max-w-full">
                {day.amount > 0
                  ? formatMoney(day.amount, currency, masked).replace(/\.00$/, '')
                  : '—'}
              </span>
              <div className="w-full flex-1 flex items-end justify-center">
                <div
                  title={`${day.labelShort} ${day.dayNumber}: ${formatMoney(day.amount, currency, masked)}`}
                  className={`w-full max-w-[34px] rounded-t-lg transition-all duration-300 ${
                    day.amount === 0
                      ? 'bg-slate-100 dark:bg-slate-800'
                      : day.isWeekday
                        ? 'bg-slate-800 dark:bg-slate-200'
                        : 'bg-amber-600 dark:bg-amber-500'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span
                className={`text-xs font-medium whitespace-nowrap ${
                  day.isToday
                    ? 'text-teal-700 dark:text-teal-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {day.labelShort}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span>Barras oscuras: Entre semana (L–V)</span>
        <span aria-hidden="true">·</span>
        <span>Barras ámbar: Fin de semana (S–D)</span>
      </div>
    </section>
  );
}
