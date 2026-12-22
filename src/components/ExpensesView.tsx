import { FormEvent, useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  FIELD_LIMITS,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  RecurringExpense,
  RecurringExpenseInput,
  SORT_LABELS,
  SortOption,
} from '../types/finance';
import {
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  getAllCategories,
  getCategoryLabel,
  getCurrentWeekDays,
  getTodayISO,
  sortRecords,
  validateRecurringInput,
} from '../utils/finance';

type ExpenseViewTab = 'movimientos' | 'fijos';
type ExpenseScope = 'todos' | 'hoy' | 'entre_semana' | 'fin_semana' | 'semana';

interface ExpensesViewProps {
  monthPrefix: string;
  expenses: Expense[];
  recurringExpenses: RecurringExpense[];
  currency: CurrencyCode;
  customCategories: string[];
  masked: boolean;
  canLoadMore: boolean;
  onLoadMore: () => void;
  onAdd: (defaultDate?: string) => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expenseId: string) => Promise<void>;
  onCreateRecurring: (input: RecurringExpenseInput) => Promise<void>;
  onPayRecurring: (rec: RecurringExpense) => Promise<void>;
  onDeleteRecurring: (recurringId: string) => Promise<void>;
}

const PAYMENT_METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];

/**
 * Vista de gastos diarios, entre semana (L–V), fin de semana (S–D)
 * y gastos fijos mensuales (RF-02, RF-08, RF-11, RNF-10).
 */
export function ExpensesView({
  monthPrefix,
  expenses,
  recurringExpenses,
  currency,
  customCategories,
  masked,
  canLoadMore,
  onLoadMore,
  onAdd,
  onEdit,
  onDelete,
  onCreateRecurring,
  onPayRecurring,
  onDeleteRecurring,
}: ExpensesViewProps) {
  const [viewTab, setViewTab] = useState<ExpenseViewTab>('movimientos');
  const [scope, setScope] = useState<ExpenseScope>('entre_semana');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('todas');
  const [sortBy, setSortBy] = useState<SortOption>('reciente');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Estado para formulario de gastos fijos
  const [showRecForm, setShowRecForm] = useState(false);
  const [recTitle, setRecTitle] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recCategory, setRecCategory] = useState<ExpenseCategory>('servicios');
  const [recPayment, setRecPayment] = useState<PaymentMethod>('transferencia');
  const [recDueDay, setRecDueDay] = useState('15');
  const [recNotes, setRecNotes] = useState('');
  const [recSaving, setRecSaving] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  const allCategories = useMemo(() => getAllCategories(customCategories), [customCategories]);
  const today = getTodayISO();
  const weekDays = useMemo(() => getCurrentWeekDays(), []);
  const weekIsoSet = useMemo(() => new Set(weekDays.map((d) => d.iso)), [weekDays]);

  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.date.startsWith(monthPrefix)),
    [expenses, monthPrefix]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = expenses.filter((e) => {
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
      if (
        q &&
        !`${e.title} ${e.notes} ${getCategoryLabel(e.category)}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return sortRecords(list, sortBy, (item) => item.date, (item) => item.amount);
  }, [expenses, selectedDay, scope, today, weekIsoSet, monthPrefix, categoryFilter, search, sortBy]);

  const filteredTotal = useMemo(() => filtered.reduce((sum, e) => sum + e.amount, 0), [filtered]);
  const weekdayTotal = useMemo(
    () => monthExpenses.filter((e) => e.isWeekday).reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );
  const weekendTotal = useMemo(
    () => monthExpenses.filter((e) => !e.isWeekday).reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  const totalRecurringMonthly = useMemo(
    () => recurringExpenses.reduce((sum, r) => sum + r.amount, 0),
    [recurringExpenses]
  );

  const handleCreateRecurringSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setRecError(null);
    const input: RecurringExpenseInput = {
      title: recTitle,
      amount: Number(recAmount.replace(',', '.')),
      category: recCategory,
      paymentMethod: recPayment,
      dueDay: Number(recDueDay),
      lastPaidMonth: '',
      notes: recNotes,
    };
    const err = validateRecurringInput(input);
    if (err) {
      setRecError(err);
      return;
    }
    setRecSaving(true);
    try {
      await onCreateRecurring(input);
      setRecTitle('');
      setRecAmount('');
      setRecNotes('');
      setRecDueDay('15');
      setShowRecForm(false);
    } catch {
      setRecError('No pudimos guardar el gasto fijo. Intenta de nuevo.');
    } finally {
      setRecSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Gastos
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {viewTab === 'movimientos'
              ? `${formatMonthLabel(monthPrefix)} · Entre semana: ${formatMoney(weekdayTotal, currency, masked)} · Fin de semana: ${formatMoney(weekendTotal, currency, masked)}`
              : `Gastos fijos mensuales: ${formatMoney(totalRecurringMonthly, currency, masked)}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            viewTab === 'movimientos' ? onAdd(selectedDay || today) : setShowRecForm((p) => !p)
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {viewTab === 'movimientos'
            ? 'Nuevo gasto'
            : showRecForm
              ? 'Cerrar formulario'
              : 'Nuevo gasto fijo'}
        </button>
      </div>

      {/* Selector de subvista */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setViewTab('movimientos')}
          className={`min-h-[40px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            viewTab === 'movimientos'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Movimientos
        </button>
        <button
          type="button"
          onClick={() => setViewTab('fijos')}
          className={`min-h-[40px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            viewTab === 'fijos'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Fijos ({recurringExpenses.length})
        </button>
      </div>

      {viewTab === 'movimientos' ? (
        <>
          {/* Selector horizontal de días */}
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
                    {daySum > 0 ? formatMoney(daySum, currency, masked) : '—'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Barra de filtros y ordenamiento */}
          <div className="flex flex-col xl:flex-row xl:items-center gap-3">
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

            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[150px]">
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
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none shrink-0"
              >
                <option value="todas">Categorías</option>
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {getCategoryLabel(cat)}
                  </option>
                ))}
              </select>

              <select
                aria-label="Ordenar gastos"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none shrink-0"
              >
                {(Object.keys(SORT_LABELS) as SortOption[]).map((opt) => (
                  <option key={opt} value={opt}>
                    {SORT_LABELS[opt]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Lista de gastos */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {filtered.length} {filtered.length === 1 ? 'registro' : 'registros'}
                {selectedDay ? ` · ${formatShortDate(selectedDay)}` : ''}
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                {masked ? '' : '-'}
                {formatMoney(filteredTotal, currency, masked)}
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
                        {getCategoryLabel(expense.category)} · {expense.isWeekday ? 'Entre semana' : 'Fin de semana'} · {PAYMENT_METHOD_LABELS[expense.paymentMethod]} · {formatShortDate(expense.date)}
                      </p>
                      {expense.notes && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {expense.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="font-mono text-sm sm:text-base font-semibold tabular-nums text-rose-700 dark:text-rose-400 whitespace-nowrap">
                        {masked ? '' : '-'}
                        {formatMoney(expense.amount, currency, masked)}
                      </span>

                      {confirmDeleteId === expense.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDelete(expense.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[36px] px-3 rounded-lg bg-rose-700 text-white text-xs font-medium hover:bg-rose-800"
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

            {canLoadMore && (
              <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 text-center">
                <button
                  type="button"
                  onClick={onLoadMore}
                  className="text-sm font-medium text-teal-700 dark:text-teal-400 hover:underline min-h-[40px]"
                >
                  Cargar más registros
                </button>
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="space-y-4">
          {showRecForm && (
            <form
              onSubmit={handleCreateRecurringSubmit}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="rec-title" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Nombre del pago fijo
                  </label>
                  <input
                    id="rec-title"
                    type="text"
                    maxLength={FIELD_LIMITS.titleMax}
                    placeholder="Ej. Arriendo, Internet, Luz"
                    value={recTitle}
                    onChange={(e) => setRecTitle(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="rec-amount" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Monto ({currency})
                  </label>
                  <input
                    id="rec-amount"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    placeholder="0.00"
                    value={recAmount}
                    onChange={(e) => setRecAmount(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="rec-day" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Día de pago (1–31)
                  </label>
                  <input
                    id="rec-day"
                    type="number"
                    min="1"
                    max="31"
                    value={recDueDay}
                    onChange={(e) => setRecDueDay(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rec-cat" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Categoría
                  </label>
                  <select
                    id="rec-cat"
                    value={recCategory}
                    onChange={(e) => setRecCategory(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                  >
                    {allCategories.map((c) => (
                      <option key={c} value={c}>
                        {getCategoryLabel(c)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rec-pm" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Método de pago
                  </label>
                  <select
                    id="rec-pm"
                    value={recPayment}
                    onChange={(e) => setRecPayment(e.target.value as PaymentMethod)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {PAYMENT_METHOD_LABELS[pm]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="rec-notes" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nota (opcional)
                </label>
                <input
                  id="rec-notes"
                  type="text"
                  maxLength={FIELD_LIMITS.notesMax}
                  placeholder="Referencia o detalle del servicio"
                  value={recNotes}
                  onChange={(e) => setRecNotes(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
                />
              </div>

              {recError && (
                <p role="alert" className="text-sm text-rose-700 dark:text-rose-400">
                  {recError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRecForm(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={recSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {recSaving ? 'Guardando...' : 'Guardar gasto fijo'}
                </button>
              </div>
            </form>
          )}

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {recurringExpenses.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Agrega tus pagos fijos (arriendo, internet, suscripciones) para marcarlos pagados cada mes con un toque.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {recurringExpenses.map((rec) => {
                  const paidThisMonth = rec.lastPaidMonth === monthPrefix;
                  return (
                    <li
                      key={rec.id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {rec.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Día {rec.dueDay} de cada mes · {getCategoryLabel(rec.category)} · {paidThisMonth ? `Pagado en ${formatMonthLabel(monthPrefix)}` : 'Pendiente este mes'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                        <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white mr-1">
                          {formatMoney(rec.amount, currency, masked)}
                        </span>

                        {!paidThisMonth ? (
                          <button
                            type="button"
                            disabled={payingId === rec.id}
                            onClick={async () => {
                              setPayingId(rec.id);
                              try {
                                await onPayRecurring(rec);
                              } finally {
                                setPayingId(null);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-xs font-medium text-white disabled:opacity-60 whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            {payingId === rec.id ? 'Registrando...' : 'Marcar pagado'}
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-teal-700 dark:text-teal-400 px-2 whitespace-nowrap">
                            Pagado
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => onDeleteRecurring(rec.id)}
                          aria-label={`Eliminar gasto fijo ${rec.title}`}
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
