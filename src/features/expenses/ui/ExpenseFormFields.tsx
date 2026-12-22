import {
  CurrencyCode,
  ExpenseCategory,
  FIELD_LIMITS,
  getCategoryLabel,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  PaymentMethod,
} from '../../../entities/finance';
import { isWeekdayISO } from '../../../shared/lib/date';

interface ExpenseFormFieldsProps {
  currency: CurrencyCode;
  categories: string[];
  title: string;
  amount: string;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  date: string;
  notes: string;
  onTitleChange: (value: string) => void;
  onAmountChange: (value: string) => void;
  onCategoryChange: (value: ExpenseCategory) => void;
  onPaymentMethodChange: (value: PaymentMethod) => void;
  onDateChange: (value: string) => void;
  onNotesChange: (value: string) => void;
}

/** Campos del formulario de gasto diario, entre semana (L–V) o fin de semana (S–D). */
export function ExpenseFormFields({
  currency,
  categories,
  title,
  amount,
  category,
  paymentMethod,
  date,
  notes,
  onTitleChange,
  onAmountChange,
  onCategoryChange,
  onPaymentMethodChange,
  onDateChange,
  onNotesChange,
}: ExpenseFormFieldsProps) {
  const weekdayHint =
    date && FIELD_LIMITS.datePattern.test(date)
      ? isWeekdayISO(date)
        ? 'Se clasificará como entre semana (L–V)'
        : 'Se clasificará como fin de semana (S–D)'
      : '';

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="exp-amount" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Monto ({currency})
          </label>
          <input
            id="exp-amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            max={FIELD_LIMITS.amountMax}
            placeholder="0.00"
            value={amount}
            onChange={(e) => onAmountChange(e.target.value)}
            required
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="exp-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Fecha
          </label>
          <input
            id="exp-date"
            type="date"
            value={date}
            onChange={(e) => onDateChange(e.target.value)}
            required
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
          />
        </div>
      </div>

      {weekdayHint && (
        <p className="text-xs text-slate-500 dark:text-slate-400 -mt-3">{weekdayHint}</p>
      )}

      <div>
        <label htmlFor="exp-title" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          Concepto
        </label>
        <input
          id="exp-title"
          type="text"
          maxLength={FIELD_LIMITS.titleMax}
          placeholder="Ej. Almuerzo del martes, café, pasaje"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          required
          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="exp-category" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Categoría
          </label>
          <select
            id="exp-category"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value as ExpenseCategory)}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {getCategoryLabel(cat)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="exp-payment" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Método de pago
          </label>
          <select
            id="exp-payment"
            value={paymentMethod}
            onChange={(e) => onPaymentMethodChange(e.target.value as PaymentMethod)}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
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
        <label htmlFor="exp-notes" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          Nota (opcional)
        </label>
        <textarea
          id="exp-notes"
          rows={2}
          maxLength={FIELD_LIMITS.notesMax}
          placeholder="Algún detalle adicional"
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none resize-none"
        />
      </div>
    </>
  );
}
