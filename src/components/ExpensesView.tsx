import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  CATEGORY_LABELS,
  CurrencyCode,
  Expense,
  ExpenseCategory,
  PAYMENT_METHOD_LABELS,
} from '../types/finance';
import {
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  getCurrentWeekDays,
  getTodayISO,
} from '../utils/finance';

type ExpenseScope = 'todos' | 'hoy' | 'entre_semana' | 'fin_semana' | 'semana';

interface ExpensesViewProps {
  monthPrefix: string;
  expenses: Expense[];
  currency: CurrencyCode;
  onAdd: (defaultDate?: string) => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expenseId: string) => Promise<void>;
}

const CATEGORIES = Object.keys(CATEGORY_LABELS) as ExpenseCategory[];

export function ExpensesView({
  monthPrefix,
  expenses,
  currency,
  onAdd,
  onEdit,
  onDelete,
}: ExpensesViewProps) {
  const [scope, setScope] = useState<ExpenseScope>('entre_semana');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'todas'>('todas');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const today = getTodayISO();
  const weekDays = useMemo(() => getCurrentWeekDays(), []);
  const weekIsoSet = useMemo(() => new Set(weekDays.map((d) => d.iso)), [weekDays]);

  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.date.startsWith(monthPrefix)),
    [expenses, monthPrefix]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (selectedDay) {
        if (e.date !== selectedDay) return false;
      } else if (scope === 'hoy') {
        if (e.date !== today) return false;
      } else if (scope === 'semana') {
        if (!weekIsoSet.has(e.date)) return false;
      } else {
        if (!e.date.startsWith(monthPrefix)) return false;
        if (scope === 'entre_semana' && !e.isWeekday) return false;
        if (scope === 'fin_semana' && e.isWeekday) return false;
      }

      if (categoryFilter !== 'todas' && e.category !== categoryFilter) return false;
      if (q && !`${e.title} ${e.notes} ${CATEGORY_LABELS[e.category]}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [expenses, selectedDay, scope, today, weekIsoSet, monthPrefix, categoryFilter, search]);

  const filteredTotal = useMemo(
    () => filtered.reduce((sum, e) => sum + e.amount, 0),
    [filtered]
  );

  const weekdayTotal = useMemo(
    () => monthExpenses.filter((e) => e.isWeekday).reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  const weekendTotal = useMemo(
    () => monthExpenses.filter((e) => !e.isWeekday).reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  const handleConfirmDelete = async (id: string) => {
    await onDelete(id);
    setConfirmDeleteId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Gastos
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {formatMonthLabel(monthPrefix)} · Entre semana: {formatMoney(weekdayTotal, currency)} · Fin de semana: {formatMoney(weekendTotal, currency)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onAdd(selectedDay || today)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nuevo gasto
        </button>
      </div>

      {/* Horizontal day scroller for quick daily check */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedDay(null)}
          className={`min-h-[44px] px-4 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            selectedDay === null
              ? 'border-slate-900 dark:border-slate-100 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
          }`}
        >
          Todos
        </button>
        {weekDays.map((day) => {
          const daySum = expenses
            .filter((e) => e.date === day.iso)
            .reduce((sum, e) => sum + e.amount, 0);
          const active = selectedDay === day.iso;
          return (
            <button
              key={day.iso}
              type="button"
              onClick={() => setSelectedDay(active ? null : day.iso)}
              className={`min-h-[44px] min-w-[68px] px-3 py-1.5 rounded-xl border flex flex-col items-center justify-center transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <span className="text-[11px] font-medium">
                {day.labelShort} {day.dayNumber}
              </span>
              <span
                className={`text-[10px] font-mono tabular-nums ${
                  active ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {daySum > 0 ? formatMoney(daySum, currency) : '—'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto no-scrollbar">
          {([
            { id: 'entre_semana', label: 'Entre semana' },
            { id: 'hoy', label: 'Hoy' },
            { id: 'semana', label: 'Esta semana' },
            { id: 'fin_semana', label: 'Fin de semana' },
            { id: 'todos', label: 'Todo el mes' },
          ] as { id: ExpenseScope; label: string }[]).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSelectedDay(null);
                setScope(tab.id);
              }}
              className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                !selectedDay && scope === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[160px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="Buscar gasto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filtrar por categoría"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as ExpenseCategory | 'todas')}
            className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none shrink-0"
          >
            <option value="todas">Categorías</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results container */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {filtered.length} {filtered.length === 1 ? 'registro' : 'registros'}
            {selectedDay ? ` · ${formatShortDate(selectedDay)}` : ''}
          </span>
          <span className="font-mono text-sm font-semibold tabular-nums text-rose-700 dark:text-rose-400">
            -{formatMoney(filteredTotal, currency)}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No hay gastos registrados con este filtro.
            </p>
            <button
              type="button"
              onClick={() => onAdd(selectedDay || today)}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              Registrar gasto
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((expense) => (
              <li
                key={expense.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {expense.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {CATEGORY_LABELS[expense.category]} · {expense.isWeekday ? 'Entre semana' : 'Fin de semana'} · {PAYMENT_METHOD_LABELS[expense.paymentMethod]} · {formatShortDate(expense.date)}
                  </p>
                  {expense.notes && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {expense.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <span className="font-mono text-sm sm:text-base font-semibold tabular-nums text-rose-700 dark:text-rose-400 whitespace-nowrap">
                    -{formatMoney(expense.amount, currency)}
                  </span>

                  {confirmDeleteId === expense.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(expense.id)}
                        className="min-h-[36px] px-3 rounded-lg bg-rose-700 text-white text-xs font-medium hover:bg-rose-800 transition-colors"
                      >
                        Eliminar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(expense)}
                        aria-label={`Editar ${expense.title}`}
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(expense.id)}
                        aria-label={`Eliminar ${expense.title}`}
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
