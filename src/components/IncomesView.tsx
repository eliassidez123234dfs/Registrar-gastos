import { useMemo, useState } from 'react';
import { Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import {
  CurrencyCode,
  FREQUENCY_LABELS,
  Income,
  IncomeFrequency,
  IncomeInput,
  SORT_LABELS,
  SortOption,
} from '../types/finance';
import {
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  getFortnightSlotFromDate,
  getTodayISO,
  sortRecords,
} from '../utils/finance';

type IncomeFilter = 'todos' | IncomeFrequency;

interface IncomesViewProps {
  monthPrefix: string;
  incomes: Income[];
  currency: CurrencyCode;
  masked: boolean;
  onAdd: () => void;
  onEdit: (income: Income) => void;
  onDelete: (incomeId: string) => Promise<void>;
  onQuickRepeat: (input: IncomeInput) => Promise<void>;
}

/**
 * Vista de ingresos mensuales, 1ª y 2ª quincena ("la 15") y extras (RF-03, RF-08).
 */
export function IncomesView({
  monthPrefix,
  incomes,
  currency,
  masked,
  onAdd,
  onEdit,
  onDelete,
  onQuickRepeat,
}: IncomesViewProps) {
  const [filter, setFilter] = useState<IncomeFilter>('todos');
  const [sortBy, setSortBy] = useState<SortOption>('reciente');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [repeating, setRepeating] = useState(false);

  const monthIncomes = useMemo(
    () => incomes.filter((i) => i.date.startsWith(monthPrefix)),
    [incomes, monthPrefix]
  );

  const latestRecurring = useMemo(
    () => incomes.find((i) => i.frequency === 'quincenal' || i.frequency === 'mensual') || null,
    [incomes]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = monthIncomes.filter((i) => {
      if (filter !== 'todos' && i.frequency !== filter) return false;
      if (q && !`${i.source} ${i.notes}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return sortRecords(list, sortBy, (item) => item.date, (item) => item.amount);
  }, [monthIncomes, filter, search, sortBy]);

  const totals = useMemo(() => {
    const q1 = monthIncomes
      .filter((i) => i.frequency === 'quincenal' && i.fortnightSlot === 1)
      .reduce((sum, i) => sum + i.amount, 0);
    const q2 = monthIncomes
      .filter((i) => i.frequency === 'quincenal' && i.fortnightSlot === 2)
      .reduce((sum, i) => sum + i.amount, 0);
    const monthly = monthIncomes
      .filter((i) => i.frequency === 'mensual')
      .reduce((sum, i) => sum + i.amount, 0);
    const extra = monthIncomes
      .filter((i) => i.frequency === 'extra')
      .reduce((sum, i) => sum + i.amount, 0);
    return {
      q1,
      q2,
      monthly,
      extra,
      all: q1 + q2 + monthly + extra,
    };
  }, [monthIncomes]);

  const handleRepeat = async () => {
    if (!latestRecurring) return;
    setRepeating(true);
    try {
      const today = getTodayISO();
      await onQuickRepeat({
        source: latestRecurring.source,
        amount: latestRecurring.amount,
        frequency: latestRecurring.frequency,
        fortnightSlot:
          latestRecurring.frequency === 'quincenal' ? getFortnightSlotFromDate(today) : 0,
        date: today,
        notes: latestRecurring.notes,
      });
    } finally {
      setRepeating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Ingresos
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {formatMonthLabel(monthPrefix)} · Entradas de la 15, mensuales y extras.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {latestRecurring && (
            <button
              type="button"
              onClick={handleRepeat}
              disabled={repeating}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 transition-colors min-h-[44px] whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <RotateCcw className="w-4 h-4" />
              {repeating
                ? 'Guardando...'
                : `Repetir ${latestRecurring.frequency === 'quincenal' ? 'quincena' : 'mes'}`}
            </button>
          )}
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Nuevo ingreso
          </button>
        </div>
      </div>

      {/* Cortes */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">1ª quincena (1–15)</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-teal-700 dark:text-teal-400 truncate">
            {formatMoney(totals.q1, currency, masked)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">2ª quincena (16–fin)</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-teal-700 dark:text-teal-400 truncate">
            {formatMoney(totals.q2, currency, masked)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Mensual</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-slate-900 dark:text-white truncate">
            {formatMoney(totals.monthly, currency, masked)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total del mes</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-slate-900 dark:text-white truncate">
            {masked ? '' : '+'}
            {formatMoney(totals.all, currency, masked)}
          </p>
        </div>
      </div>

      {/* Filtros y orden */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto no-scrollbar">
          {([
            { id: 'todos', label: 'Todos' },
            { id: 'quincenal', label: 'Quincenal (15)' },
            { id: 'mensual', label: 'Mensual' },
            { id: 'extra', label: 'Extra' },
          ] as { id: IncomeFilter; label: string }[]).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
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
              placeholder="Buscar ingreso..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
            />
          </div>

          <select
            aria-label="Ordenar ingresos"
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

      {/* Lista */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {filtered.length} {filtered.length === 1 ? 'ingreso' : 'ingresos'}
          </span>
          <span className="font-mono text-sm font-semibold tabular-nums text-teal-700 dark:text-teal-400">
            {masked ? '' : '+'}
            {formatMoney(filtered.reduce((s, i) => s + i.amount, 0), currency, masked)}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No hay ingresos registrados en este periodo.
            </p>
            <button
              type="button"
              onClick={onAdd}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              Registrar ingreso
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((income) => {
              const slotLabel =
                income.frequency === 'quincenal'
                  ? income.fortnightSlot === 1
                    ? '1ª quincena (1–15)'
                    : '2ª quincena (16–fin)'
                  : FREQUENCY_LABELS[income.frequency];
              return (
                <li
                  key={income.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {income.source}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {slotLabel} · {formatShortDate(income.date)}
                    </p>
                    {income.notes && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {income.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="font-mono text-sm sm:text-base font-semibold tabular-nums text-teal-700 dark:text-teal-400 whitespace-nowrap">
                      {masked ? '' : '+'}
                      {formatMoney(income.amount, currency, masked)}
                    </span>

                    {confirmDeleteId === income.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDelete(income.id);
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
                          onClick={() => onEdit(income)}
                          aria-label={`Editar ${income.source}`}
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(income.id)}
                          aria-label={`Eliminar ${income.source}`}
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
