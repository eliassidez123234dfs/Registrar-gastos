import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  ActiveTab,
  CurrencyCode,
  Expense,
  formatMoney,
  getCategoryLabel,
  Gift,
  GiftReminder,
  Income,
  Loan,
  QuickAddMode,
  SavingsAccount,
  UserSettings,
} from '../../../entities/finance';
import { computeDailyAllowance, computeMonthSummary } from '../../../features/analytics';
import {
  CategoryBreakdownCard,
  FortnightProgressCard,
  RecentFeedCard,
  RecentFeedItem,
  WeeklySpendingChart,
} from '../../../widgets/overview-panels';
import {
  daysUntilISO,
  formatMonthLabel,
  getCurrentWeekDays,
} from '../../../shared/lib/date';

interface OverviewPageProps {
  monthPrefix: string;
  onChangeMonth: (delta: number) => void;
  expenses: Expense[];
  incomes: Income[];
  gifts: Gift[];
  giftReminders: GiftReminder[];
  loans: Loan[];
  savingsAccounts: SavingsAccount[];
  settings: UserSettings;
  masked: boolean;
  onQuickAdd: (mode: QuickAddMode) => void;
  onNavigate: (tab: ActiveTab) => void;
}

/**
 * Página principal de Claro: compone los KPIs del mes, el presupuesto diario
 * y los paneles de gráficas, quincenas, categorías, préstamos y recordatorios.
 */
export function OverviewPage({
  monthPrefix,
  onChangeMonth,
  expenses,
  incomes,
  gifts,
  giftReminders,
  loans,
  savingsAccounts,
  settings,
  masked,
  onQuickAdd,
  onNavigate,
}: OverviewPageProps) {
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

  const savingsSummary = useMemo(() => {
    const entity = savingsAccounts
      .filter((a) => a.kind === 'entidad')
      .reduce((s, a) => s + a.balance, 0);
    const physical = savingsAccounts
      .filter((a) => a.kind === 'fisico')
      .reduce((s, a) => s + a.balance, 0);
    return { entity, physical, total: entity + physical };
  }, [savingsAccounts]);

  const upcomingReminders = useMemo(
    () =>
      giftReminders
        .filter((r) => daysUntilISO(r.eventDate) >= 0)
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
        .slice(0, 3),
    [giftReminders]
  );

  const recentFeed = useMemo<RecentFeedItem[]>(() => {
    const items: RecentFeedItem[] = [];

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
            {summary.monthIncomes.length}{' '}
            {summary.monthIncomes.length === 1 ? 'entrada' : 'entradas'} · Qna y mes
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <WeeklySpendingChart
            totals={weekTotals.totals}
            maxAmount={weekTotals.maxAmount}
            totalWeek={weekTotals.totalWeek}
            totalWeekdays={weekTotals.totalWeekdays}
            weeklyBudget={settings.weeklyBudget}
            currency={currency}
            masked={masked}
          />

          <FortnightProgressCard
            fortnight1Expense={summary.fortnight1Expense}
            fortnight1Income={summary.fortnight1Income}
            fortnight2Expense={summary.fortnight2Expense}
            fortnight2Income={summary.fortnight2Income}
            fortnightlyTarget={settings.fortnightlyTarget}
            currency={currency}
            masked={masked}
            onQuickAdd={onQuickAdd}
          />

          <CategoryBreakdownCard
            items={summary.categoryBreakdown}
            averageDailyExpense={summary.averageDailyExpense}
            currency={currency}
            masked={masked}
          />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <RecentFeedCard
            monthPrefix={monthPrefix}
            items={recentFeed}
            hasAnyData={hasAnyData}
            onQuickAdd={onQuickAdd}
            onNavigate={onNavigate}
          />

          <button
            type="button"
            onClick={() => onNavigate('ahorros')}
            className="w-full text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Ahorros
              </h2>
              <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                Ver detalle
              </span>
            </div>
            <p className="mt-2 font-mono text-lg font-semibold tabular-nums text-teal-700 dark:text-teal-400">
              {formatMoney(savingsSummary.total, currency, masked)}
            </p>
            <div className="mt-2 flex items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
              <span>Entidades: {formatMoney(savingsSummary.entity, currency, masked)}</span>
              <span>Físico: {formatMoney(savingsSummary.physical, currency, masked)}</span>
            </div>
          </button>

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
