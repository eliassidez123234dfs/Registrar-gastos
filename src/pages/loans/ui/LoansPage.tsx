import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Plus, Search } from 'lucide-react';
import {
  CurrencyCode,
  formatMoney,
  Loan,
  LoanDirection,
  LoanInput,
  LoanStatus,
} from '../../../entities/finance';
import { LoanForm } from '../../../features/loans';
import { formatShortDate } from '../../../shared/lib/date';
import { ConfirmDeleteButton } from '../../../shared/ui/ConfirmDeleteButton';

interface LoansPageProps {
  loans: Loan[];
  currency: CurrencyCode;
  masked: boolean;
  onCreate: (input: LoanInput) => Promise<void>;
  onUpdate: (loanId: string, input: LoanInput) => Promise<void>;
  onDelete: (loanId: string) => Promise<void>;
}

/** Página de préstamos rápidos (me deben / debo) delegando el alta a LoanForm. */
export function LoansPage({
  loans,
  currency,
  masked,
  onCreate,
  onUpdate,
  onDelete,
}: LoansPageProps) {
  const [filterDir, setFilterDir] = useState<'todos' | LoanDirection>('todos');
  const [filterStatus, setFilterStatus] = useState<'pendiente' | 'pagado' | 'todos'>('pendiente');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const summary = useMemo(() => {
    const owedToMe = loans
      .filter((l) => l.direction === 'me_deben' && l.status === 'pendiente')
      .reduce((s, l) => s + l.amount, 0);
    const iOwe = loans
      .filter((l) => l.direction === 'debo' && l.status === 'pendiente')
      .reduce((s, l) => s + l.amount, 0);
    return { owedToMe, iOwe, net: owedToMe - iOwe };
  }, [loans]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return loans.filter((l) => {
      if (filterDir !== 'todos' && l.direction !== filterDir) return false;
      if (filterStatus !== 'todos' && l.status !== filterStatus) return false;
      if (q && !`${l.person} ${l.notes}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [loans, filterDir, filterStatus, search]);

  const handleToggleStatus = async (loan: Loan) => {
    const nextStatus: LoanStatus = loan.status === 'pendiente' ? 'pagado' : 'pendiente';
    await onUpdate(loan.id, {
      direction: loan.direction,
      person: loan.person,
      amount: loan.amount,
      date: loan.date,
      status: nextStatus,
      notes: loan.notes,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Préstamos
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Control rápido de dinero pendiente: me deben y debo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Cerrar formulario' : 'Nuevo préstamo'}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Me deben (pendiente)
          </p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-teal-700 dark:text-teal-400 truncate">
            +{formatMoney(summary.owedToMe, currency, masked)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Debo (pendiente)</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-rose-700 dark:text-rose-400 truncate">
            -{formatMoney(summary.iOwe, currency, masked)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 col-span-2 lg:col-span-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Saldo neto</p>
          <p
            className={`mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums truncate ${
              summary.net >= 0
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {summary.net >= 0 && !masked ? '+' : ''}
            {formatMoney(summary.net, currency, masked)}
          </p>
        </div>
      </div>

      {showForm && (
        <LoanForm
          currency={currency}
          onCreate={onCreate}
          onCancel={() => setShowForm(false)}
        />
      )}

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'me_deben', label: 'Me deben' },
                { id: 'debo', label: 'Debo' },
              ] as { id: 'todos' | LoanDirection; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterDir(tab.id)}
                className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  filterDir === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
            {(
              [
                { id: 'pendiente', label: 'Pendientes' },
                { id: 'pagado', label: 'Pagados' },
                { id: 'todos', label: 'Historial' },
              ] as { id: 'pendiente' | 'pagado' | 'todos'; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  filterStatus === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            placeholder="Buscar persona..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
          />
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No hay préstamos en esta vista.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((loan) => {
              const isPaid = loan.status === 'pagado';
              const isOwedToMe = loan.direction === 'me_deben';
              return (
                <li
                  key={loan.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(loan)}
                      aria-label={isPaid ? 'Marcar como pendiente' : 'Marcar como pagado'}
                      className="mt-0.5 text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 transition-colors shrink-0 min-w-[28px] min-h-[28px] flex items-center justify-center"
                    >
                      {isPaid ? (
                        <CheckCircle2 className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          isPaid
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {loan.person}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {isOwedToMe ? 'Me debe' : 'Le debo'} · {isPaid ? 'Pagado' : 'Pendiente'} ·{' '}
                        {formatShortDate(loan.date)}
                      </p>
                      {loan.notes && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {loan.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-10 sm:pl-0">
                    <span
                      className={`font-mono text-sm sm:text-base font-semibold tabular-nums whitespace-nowrap ${
                        isPaid
                          ? 'text-slate-400 dark:text-slate-500'
                          : isOwedToMe
                            ? 'text-teal-700 dark:text-teal-400'
                            : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {!masked ? (isOwedToMe ? '+' : '-') : ''}
                      {formatMoney(loan.amount, currency, masked)}
                    </span>

                    <ConfirmDeleteButton
                      ariaLabel={`Eliminar préstamo de ${loan.person}`}
                      onConfirm={() => onDelete(loan.id)}
                    />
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
