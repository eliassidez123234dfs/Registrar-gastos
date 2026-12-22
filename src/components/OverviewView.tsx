import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  ActiveTab,
  CATEGORY_LABELS,
  CurrencyCode,
  Expense,
  Gift,
  Income,
  QuickAddMode,
  UserSettings,
} from '../types/finance';
import {
  computeMonthSummary,
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  getCurrentWeekDays,
} from '../utils/finance';

interface OverviewViewProps {
  monthPrefix: string;
  onChangeMonth: (delta: number) => void;
  expenses: Expense[];
  incomes: Income[];
  gifts: Gift[];
  settings: UserSettings;
  onQuickAdd: (mode: QuickAddMode) => void;
  onNavigate: (tab: ActiveTab) => void;
}

export function OverviewView({
  monthPrefix,
  onChangeMonth,
  expenses,
  incomes,
  gifts,
  settings,
  onQuickAdd,
  onNavigate,
}: OverviewViewProps) {
  const currency: CurrencyCode = settings.currency;
  const summary = useMemo(
    () => computeMonthSummary(monthPrefix, expenses, incomes, gifts),
    [monthPrefix, expenses, incomes, gifts]
  );

  const weekDays = useMemo(() => getCurrentWeekDays(), []);
  const weekTotals = useMemo(() => {
    const totals = weekDays.map((day) => {
      const amount = expenses
        .filter((e) => e.date === day.iso)
        .reduce((sum, e) => sum + e.amount, 0);
      return { ...day, amount };
    });
    const maxAmount = Math.max(...totals.map((t) => t.amount), 1);
    const totalWeek = totals.reduce((sum, t) => sum + t.amount, 0);
    const totalWeekdays = totals
      .filter((t) => t.isWeekday)
      .reduce((sum, t) => sum + t.amount, 0);
    return { totals, maxAmount, totalWeek, totalWeekdays };
  }, [weekDays, expenses]);

  const weeklyBudgetPct =
    settings.weeklyBudget > 0
      ? Math.min(100, Math.round((weekTotals.totalWeek / settings.weeklyBudget) * 100))
      : null;

  const recentFeed = useMemo(() => {
    const items: {
      id: string;
      type: 'Gasto' | 'Ingreso' | 'Regalo';
      title: string;
      meta: string;
      amountText: string;
      colorClass: string;
      date: string;
      tab: ActiveTab;
    }[] = [];

    for (const e of summary.monthExpenses) {
      items.push({
        id: `exp-${e.id}`,
        type: 'Gasto',
        title: e.title,
        meta: `${CATEGORY_LABELS[e.category]} · ${e.isWeekday ? 'Entre semana' : 'Fin de semana'}`,
        amountText: `-${formatMoney(e.amount, currency)}`,
        colorClass: 'text-rose-700 dark:text-rose-400',
        date: e.date,
        tab: 'gastos',
      });
    }

    for (const i of summary.monthIncomes) {
      const freq =
        i.frequency === 'quincenal'
          ? i.fortnightSlot === 1
            ? '1ª quincena'
            : '2ª quincena'
          : i.frequency === 'mensual'
            ? 'Mensual'
            : 'Extra';
      items.push({
        id: `inc-${i.id}`,
        type: 'Ingreso',
        title: i.source,
        meta: `Ingreso · ${freq}`,
        amountText: `+${formatMoney(i.amount, currency)}`,
        colorClass: 'text-teal-700 dark:text-teal-400',
        date: i.date,
        tab: 'ingresos',
      });
    }

    for (const g of summary.monthGifts) {
      const sign = g.direction === 'dado' ? '-' : '+';
      items.push({
        id: `gift-${g.id}`,
        type: 'Regalo',
        title: g.title,
        meta: `${g.direction === 'recibido' ? 'Recibido de' : 'Dado a'} ${g.person} · ${g.occasion}`,
        amountText:
          g.estimatedValue > 0 ? `${sign}${formatMoney(g.estimatedValue, currency)}` : 'Sin monto',
        colorClass:
          g.direction === 'dado'
            ? 'text-amber-700 dark:text-amber-400'
            : 'text-teal-700 dark:text-teal-400',
        date: g.date,
        tab: 'regalos',
      });
    }

    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  }, [summary, currency]);

  const hasAnyData =
    summary.monthExpenses.length > 0 ||
    summary.monthIncomes.length > 0 ||
    summary.monthGifts.length > 0;

  return (
    <div className="space-y-6">
      {/* Month selector header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Resumen
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Flujo del mes y comportamiento de tu semana actual.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <button
              type="button"
              onClick={() => onChangeMonth(-1)}
              aria-label="Mes anterior"
              className="w-11 h-11 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-sm font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap min-w-[132px] text-center">
              {formatMonthLabel(monthPrefix)}
            </span>
            <button
              type="button"
              onClick={() => onChangeMonth(1)}
              aria-label="Mes siguiente"
              className="w-11 h-11 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 4 Primary KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Balance del mes</p>
          <p
            className={`mt-2 font-mono text-xl sm:text-2xl font-semibold tabular-nums truncate ${
              summary.balance >= 0
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {summary.balance >= 0 ? '+' : ''}
            {formatMoney(summary.balance, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.balance >= 0 ? 'Disponible estimado' : 'Gastos sobre ingresos'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('ingresos')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Ingresos</p>
          <p className="mt-2 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-slate-900 dark:text-white truncate">
            +{formatMoney(summary.totalIncomes, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
            {summary.monthIncomes.length} {summary.monthIncomes.length === 1 ? 'entrada' : 'entradas'} · Qna y mes
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('gastos')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Gastos</p>
          <p className="mt-2 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-rose-700 dark:text-rose-400 truncate">
            -{formatMoney(summary.totalExpenses, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
            L–V: {formatMoney(summary.weekdayExpense, currency)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('regalos')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Regalos</p>
          <p className="mt-2 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-400 truncate">
            {summary.giftsReceivedCount} / {summary.giftsGivenCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
            Recibidos / dados
          </p>
        </button>
      </div>

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Weekly bars + Fortnight breakdown */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Gastos de esta semana
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Entre semana (L–V): {formatMoney(weekTotals.totalWeekdays, currency)} · Total semana: {formatMoney(weekTotals.totalWeek, currency)}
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
                  {weeklyBudgetPct}% de tu meta semanal
                </span>
              )}
            </div>

            {settings.weeklyBudget > 0 && (
              <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    weeklyBudgetPct !== null && weeklyBudgetPct >= 90
                      ? 'bg-rose-600'
                      : 'bg-teal-600'
                  }`}
                  style={{ width: `${weeklyBudgetPct ?? 0}%` }}
                />
              </div>
            )}

            <div className="mt-6 grid grid-cols-7 gap-2 items-end h-36">
              {weekTotals.totals.map((day) => {
                const heightPct = day.amount > 0 ? Math.max(10, Math.round((day.amount / weekTotals.maxAmount) * 100)) : 4;
                return (
                  <div key={day.iso} className="flex flex-col items-center h-full justify-end gap-2">
                    <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate max-w-full">
                      {day.amount > 0 ? formatMoney(day.amount, currency).replace(/\.00$/, '') : '—'}
                    </span>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        title={`${day.labelShort} ${day.dayNumber}: ${formatMoney(day.amount, currency)}`}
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

          {/* Fortnight & monthly income breakdown */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Entradas por corte
              </h2>
              <button
                type="button"
                onClick={() => onQuickAdd('ingreso')}
                className="text-sm font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0 min-h-[44px]"
              >
                + Añadir ingreso
              </button>
            </div>

            <dl className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-sm text-slate-600 dark:text-slate-400">1ª quincena (días 1–15)</dt>
                <dd className="font-mono text-sm font-medium tabular-nums text-slate-900 dark:text-white">
                  {formatMoney(summary.fortnight1Income, currency)}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-sm text-slate-600 dark:text-slate-400">2ª quincena (días 16–fin)</dt>
                <dd className="font-mono text-sm font-medium tabular-nums text-slate-900 dark:text-white">
                  {formatMoney(summary.fortnight2Income, currency)}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-sm text-slate-600 dark:text-slate-400">Ingreso mensual</dt>
                <dd className="font-mono text-sm font-medium tabular-nums text-slate-900 dark:text-white">
                  {formatMoney(summary.monthlyIncome, currency)}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-sm text-slate-600 dark:text-slate-400">Ingresos extra</dt>
                <dd className="font-mono text-sm font-medium tabular-nums text-slate-900 dark:text-white">
                  {formatMoney(summary.extraIncome, currency)}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right: Recent activity */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Movimientos recientes
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {recentFeed.length} en este mes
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
              {recentFeed.map((item) => (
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
      </div>
    </div>
  );
}
