import { Plus } from 'lucide-react';
import { ActiveTab, QuickAddMode } from '../../../entities/finance';
import { formatMonthLabel, formatShortDate } from '../../../shared/lib/date';

export interface RecentFeedItem {
  id: string;
  title: string;
  meta: string;
  amountText: string;
  colorClass: string;
  date: string;
  tab: ActiveTab;
}

interface RecentFeedCardProps {
  monthPrefix: string;
  items: RecentFeedItem[];
  hasAnyData: boolean;
  onQuickAdd: (mode: QuickAddMode) => void;
  onNavigate: (tab: ActiveTab) => void;
}

/** Tarjeta de movimientos recientes unificados (gastos, ingresos y regalos). */
export function RecentFeedCard({
  monthPrefix,
  items,
  hasAnyData,
  onQuickAdd,
  onNavigate,
}: RecentFeedCardProps) {
  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Movimientos recientes
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {items.length} en este mes
        </span>
      </div>

      {!hasAnyData ? (
        <div className="py-10 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Aún no hay registros en {formatMonthLabel(monthPrefix).toLowerCase()}.
          </p>
          <button
            type="button"
            onClick={() => onQuickAdd('gasto')}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-sm font-medium text-white transition-colors min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            Registrar primero
          </button>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onNavigate(item.tab)}
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 -mx-2 px-2 rounded-xl transition-colors min-h-[56px]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.meta} · {formatShortDate(item.date)}
                  </p>
                </div>
                <span
                  className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 ${item.colorClass}`}
                >
                  {item.amountText}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
