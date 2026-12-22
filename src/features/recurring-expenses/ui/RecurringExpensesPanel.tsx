import { FormEvent, useState } from 'react';
import { Check } from 'lucide-react';
import {
  CurrencyCode,
  ExpenseCategory,
  FIELD_LIMITS,
  formatMoney,
  getCategoryLabel,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  PaymentMethod,
  RecurringExpense,
  RecurringExpenseInput,
} from '../../../entities/finance';
import { formatMonthLabel } from '../../../shared/lib/date';
import { parseDecimalInput } from '../../../shared/lib/number';
import { ConfirmDeleteButton } from '../../../shared/ui/ConfirmDeleteButton';
import { validateRecurringInput } from '../model/validation';

interface RecurringExpensesPanelProps {
  monthPrefix: string;
  currency: CurrencyCode;
  masked: boolean;
  allCategories: string[];
  recurringExpenses: RecurringExpense[];
  showForm: boolean;
  onCloseForm: () => void;
  onCreate: (input: RecurringExpenseInput) => Promise<void>;
  onPay: (rec: RecurringExpense) => Promise<void>;
  onDelete: (recurringId: string) => Promise<void>;
}

/** Panel de gestión de gastos fijos mensuales y registro rápido de pago. */
export function RecurringExpensesPanel({
  monthPrefix,
  currency,
  masked,
  allCategories,
  recurringExpenses,
  showForm,
  onCloseForm,
  onCreate,
  onPay,
  onDelete,
}: RecurringExpensesPanelProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('servicios');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transferencia');
  const [dueDay, setDueDay] = useState('15');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const input: RecurringExpenseInput = {
      title,
      amount: parseDecimalInput(amount),
      category,
      paymentMethod,
      dueDay: Number(dueDay),
      lastPaidMonth: '',
      notes,
    };
    const err = validateRecurringInput(input);
    if (err) {
      setError(err);
      return;
    }
    setSaving(true);
    try {
      await onCreate(input);
      setTitle('');
      setAmount('');
      setNotes('');
      setDueDay('15');
      onCloseForm();
    } catch {
      setError('No pudimos guardar el gasto fijo. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {showForm && (
        <form
          onSubmit={handleSubmit}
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
                value={title}
                onChange={(e) => setTitle(e.target.value)}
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
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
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
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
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
                value={category}
                onChange={(e) => setCategory(e.target.value)}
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
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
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
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-rose-700 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCloseForm}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? 'Guardando...' : 'Guardar gasto fijo'}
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
                      Día {rec.dueDay} de cada mes · {getCategoryLabel(rec.category)} ·{' '}
                      {paidThisMonth
                        ? `Pagado en ${formatMonthLabel(monthPrefix)}`
                        : 'Pendiente este mes'}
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
                            await onPay(rec);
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

                    <ConfirmDeleteButton
                      ariaLabel={`Eliminar gasto fijo ${rec.title}`}
                      onConfirm={() => onDelete(rec.id)}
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
