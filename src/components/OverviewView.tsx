import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  ActiveTab,
  CurrencyCode,
  Expense,
  Gift,
  GiftReminder,
  Income,
  Loan,
  QuickAddMode,
  UserSettings,
} from '../types/finance';
import {
  computeDailyAllowance,
  computeMonthSummary,
  daysUntilISO,
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  getCategoryLabel,
  getCurrentWeekDays,
} from '../utils/finance';

interface OverviewViewProps {
  monthPrefix: string;
  onChangeMonth: (delta: number) => void;
  expenses: Expense[];
  incomes: Income[];
  gifts: Gift[];
  giftReminders: GiftReminder[];
  loans: Loan[];
  settings: UserSettings;
  masked: boolean;
  onQuickAdd: (mode: QuickAddMode) => void;
  onNavigate: (tab: ActiveTab) => void;
}

/**
 * Panel principal de Claro con balance mensual, presupuesto diario disponible,
 * progreso quincenal (días 1–15 y 16–fin), barras semanales L–D,
 * desglose por categoría, comparativa mensual y accesos a préstamos/recordatorios.
 */
export function OverviewView({
  monthPrefix,
  onChangeMonth,
  expenses,
  incomes,
  gifts,
  giftReminders,
  loans,
  settings,
  masked,
  onQuickAdd,
  onNavigate,
}: OverviewViewProps) {
  const currency: CurrencyCode = settings.currency;
  const summary = useMemo(
    () => computeMonthSummary(monthPrefix, expenses, incomes, gifts),
    [monthPrefix, expenses, incomes, gifts]
  );

  const dailyAllowance = useMemo(
    () => computeDailyAllowance(settings.weeklyBudget, settings.fortnightlyTarget, expenses),
    [settings.weeklyBudget, settings.fortnightlyTarget, expenses]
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

  const q1Pct =
    settings.fortnightlyTarget > 0
      ? Math.min(100, Math.round((summary.fortnight1Expense / settings.fortnightlyTarget) * 100))
      : null;
  const q2Pct =
    settings.fortnightlyTarget > 0
      ? Math.min(100, Math.round((summary.fortnight2Expense / settings.fortnightlyTarget) * 100))
      : null;

  const pendingOwedToMe = useMemo(
    () =>
      loans
        .filter((l) => l.direction === 'me_deben' && l.status === 'pendiente')
        .reduce((s, l) => s + l.amount, 0),
    [loans]
  );
  const pendingIOwe = useMemo(
    () =>
      loans
        .filter((l) => l.direction === 'debo' && l.status === 'pendiente')
        .reduce((s, l) => s + l.amount, 0),
    [loans]
  );

  const upcomingReminders = useMemo(
    () =>
      giftReminders
        .filter((r) => daysUntilISO(r.eventDate) >= 0)
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
        .slice(0, 3),
    [giftReminders]
  );

  const recentFeed = useMemo(() => {
    const items: {
      id: string;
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
        title: e.title,
        meta: `${getCategoryLabel(e.category)} · ${e.isWeekday ? 'Entre semana' : 'Fin de semana'}`,
        amountText: `${masked ? '' : '-'}${formatMoney(e.amount, currency, masked)}`,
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
        title: i.source,
        meta: `Ingreso · ${freq}`,
        amountText: `${masked ? '' : '+'}${formatMoney(i.amount, currency, masked)}`,
        colorClass: 'text-teal-700 dark:text-teal-400',
        date: i.date,
        tab: 'ingresos',
      });
    }

    for (const g of summary.monthGifts) {
      const sign = g.direction === 'dado' ? '-' : '+';
      items.push({
        id: `gift-${g.id}`,
        title: g.title,
        meta: `${g.direction === 'recibido' ? 'Recibido de' : 'Dado a'} ${g.person} · ${g.occasion}`,
        amountText:
          g.estimatedValue > 0
            ? `${masked ? '' : sign}${formatMoney(g.estimatedValue, currency, masked)}`
            : 'Sin monto',
        colorClass:
          g.direction === 'dado'
            ? 'text-amber-700 dark:text-amber-400'
            : 'text-teal-700 dark:text-teal-400',
        date: g.date,
        tab: 'regalos',
      });
    }

    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  }, [summary, currency, masked]);

  const hasAnyData =
    summary.monthExpenses.length > 0 ||
    summary.monthIncomes.length > 0 ||
    summary.monthGifts.length > 0;

  return (
    <div className="space-y-6">
      {/* Encabezado y selector mensual */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Resumen
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Flujo del mes, avance de metas y actividad semanal.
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

      {/* 4 KPIs principales */}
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
            {summary.balance >= 0 && !masked ? '+' : ''}
            {formatMoney(summary.balance, currency, masked)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
            {dailyAllowance
              ? `Hoy: ${formatMoney(dailyAllowance.amount, currency, masked)}`
              : summary.balance >= 0
                ? 'Disponible estimado'
                : 'Gastos sobre ingresos'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('ingresos')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Ingresos</p>
          <p className="mt-2 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-slate-900 dark:text-white truncate">
            {masked ? '' : '+'}
            {formatMoney(summary.totalIncomes, currency, masked)}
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
            {masked ? '' : '-'}
            {formatMoney(summary.totalExpenses, currency, masked)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
            {summary.expenseDeltaPct !== null
              ? `${summary.expenseDeltaPct > 0 ? '+' : ''}${summary.expenseDeltaPct}% vs mes ant.`
              : `L–V: ${formatMoney(summary.weekdayExpense, currency, masked)}`}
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

      {/* Presupuesto diario disponible si el usuario configuró metas */}
      {dailyAllowance && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              Disponible sugerido por día
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Calculado para los próximos {dailyAllowance.remainingDays}{' '}
              {dailyAllowance.remainingDays === 1 ? 'día' : 'días'} {dailyAllowance.sourceLabel}.
            </p>
          </div>
          <span className="font-mono text-xl font-semibold tabular-nums text-teal-700 dark:text-teal-400">
            {formatMoney(dailyAllowance.amount, currency, masked)}
          </span>
        </div>
      )}

      {/* División principal de 2 columnas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Barras semanales L–D */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Gastos de esta semana
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Entre semana (L–V): {formatMoney(weekTotals.totalWeekdays, currency, masked)} · Total: {formatMoney(weekTotals.totalWeek, currency, masked)}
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
                const heightPct =
                  day.amount > 0
                    ? Math.max(10, Math.round((day.amount / weekTotals.maxAmount) * 100))
                    : 4;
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

          {/* Progreso quincenal y cortes de ingreso */}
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
                    Gastado {formatMoney(summary.fortnight1Expense, currency, masked)} · Ingreso {formatMoney(summary.fortnight1Income, currency, masked)}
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
                    Gastado {formatMoney(summary.fortnight2Expense, currency, masked)} · Ingreso {formatMoney(summary.fortnight2Income, currency, masked)}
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

            {settings.fortnightlyTarget === 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configura tu meta de gasto quincenal en Ajustes para ver las barras de avance.
              </p>
            )}
          </section>

          {/* Desglose por categoría (RF-13) */}
          {summary.categoryBreakdown.length > 0 && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Gasto por categoría
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Promedio por día activo: {formatMoney(summary.averageDailyExpense, currency, masked)}
                </span>
              </div>

              <ul className="mt-4 space-y-3">
                {summary.categoryBreakdown.slice(0, 6).map((item) => (
                  <li key={item.category}>
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="text-slate-700 dark:text-slate-300 truncate">
                        {item.label}
                      </span>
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
          )}
        </div>

        {/* Columna derecha */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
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

          {/* Tarjeta compacta de Préstamos pendientes (RF-15) */}
          <button
            type="button"
            onClick={() => onNavigate('prestamos')}
            className="w-full text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Préstamos pendientes
              </h2>
              <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                Ver detalle
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
              <span>Me deben: {formatMoney(pendingOwedToMe, currency, masked)}</span>
              <span>Debo: {formatMoney(pendingIOwe, currency, masked)}</span>
            </div>
          </button>

          {/* Próximos recordatorios de regalos (RF-14) */}
          {upcomingReminders.length > 0 && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Próximos regalos
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('regalos')}
                  className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                >
                  Ver todos
                </button>
              </div>
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingReminders.map((r) => {
                  const days = daysUntilISO(r.eventDate);
                  return (
                    <li key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {r.person} · {r.occasion}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          Idea: {r.idea}
                        </p>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-amber-700 dark:text-amber-400 shrink-0">
                        {days === 0 ? 'Hoy' : `En ${days} d`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
