import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  ExpenseInput,
  FortnightSlot,
  getAllCategories,
  getFortnightSlotFromDate,
  Gift,
  GiftDirection,
  GiftInput,
  GiftKind,
  Income,
  IncomeFrequency,
  IncomeInput,
  PaymentMethod,
  QuickAddMode,
  resolveFortnightSlot,
} from '../../../entities/finance';
import { ExpenseFormFields, validateExpenseInput } from '../../../features/expenses';
import { GiftFormFields, validateGiftInput } from '../../../features/gifts';
import { IncomeFormFields, validateIncomeInput } from '../../../features/incomes';
import { getTodayISO } from '../../../shared/lib/date';
import { parseDecimalInput } from '../../../shared/lib/number';

export interface EditingRecord {
  mode: QuickAddMode;
  expense?: Expense;
  income?: Income;
  gift?: Gift;
}

interface QuickAddSheetProps {
  open: boolean;
  initialMode: QuickAddMode;
  editing: EditingRecord | null;
  currency: CurrencyCode;
  customCategories?: string[];
  defaultDate?: string;
  onClose: () => void;
  onSaveExpense: (input: ExpenseInput, editingId?: string) => Promise<void>;
  onSaveIncome: (input: IncomeInput, editingId?: string) => Promise<void>;
  onSaveGift: (input: GiftInput, editingId?: string) => Promise<void>;
}

const MODE_TABS: { id: QuickAddMode; label: string }[] = [
  { id: 'gasto', label: 'Gasto' },
  { id: 'ingreso', label: 'Ingreso' },
  { id: 'regalo', label: 'Regalo' },
];

/**
 * Hoja modal de registro rápido (gasto, ingreso o regalo).
 * Se cierra con el botón X, la tecla Escape o haciendo clic fuera del cuadro
 * (siempre que no haya un guardado en curso).
 */
export function QuickAddSheet({
  open,
  initialMode,
  editing,
  currency,
  customCategories = [],
  defaultDate,
  onClose,
  onSaveExpense,
  onSaveIncome,
  onSaveGift,
}: QuickAddSheetProps) {
  const categories = getAllCategories(customCategories);
  const [mode, setMode] = useState<QuickAddMode>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estado de gasto
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('comida');
  const [expPayment, setExpPayment] = useState<PaymentMethod>('efectivo');
  const [expDate, setExpDate] = useState(defaultDate || getTodayISO());
  const [expNotes, setExpNotes] = useState('');

  // Estado de ingreso
  const [incSource, setIncSource] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incFrequency, setIncFrequency] = useState<IncomeFrequency>('quincenal');
  const [incSlot, setIncSlot] = useState<FortnightSlot>(
    getFortnightSlotFromDate(defaultDate || getTodayISO())
  );
  const [incDate, setIncDate] = useState(defaultDate || getTodayISO());
  const [incNotes, setIncNotes] = useState('');

  // Estado de regalo
  const [giftDirection, setGiftDirection] = useState<GiftDirection>('dado');
  const [giftPerson, setGiftPerson] = useState('');
  const [giftOccasion, setGiftOccasion] = useState('Cumpleaños');
  const [giftKind, setGiftKind] = useState<GiftKind>('objeto');
  const [giftTitle, setGiftTitle] = useState('');
  const [giftValue, setGiftValue] = useState('');
  const [giftCashflow, setGiftCashflow] = useState(true);
  const [giftDate, setGiftDate] = useState(defaultDate || getTodayISO());
  const [giftNotes, setGiftNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSubmitting(false);

    const fallbackDate = defaultDate || getTodayISO();

    if (editing) {
      setMode(editing.mode);
      if (editing.mode === 'gasto' && editing.expense) {
        setExpTitle(editing.expense.title);
        setExpAmount(String(editing.expense.amount));
        setExpCategory(editing.expense.category);
        setExpPayment(editing.expense.paymentMethod);
        setExpDate(editing.expense.date);
        setExpNotes(editing.expense.notes);
      } else if (editing.mode === 'ingreso' && editing.income) {
        setIncSource(editing.income.source);
        setIncAmount(String(editing.income.amount));
        setIncFrequency(editing.income.frequency);
        setIncSlot(editing.income.fortnightSlot);
        setIncDate(editing.income.date);
        setIncNotes(editing.income.notes);
      } else if (editing.mode === 'regalo' && editing.gift) {
        setGiftDirection(editing.gift.direction);
        setGiftPerson(editing.gift.person);
        setGiftOccasion(editing.gift.occasion);
        setGiftKind(editing.gift.kind);
        setGiftTitle(editing.gift.title);
        setGiftValue(String(editing.gift.estimatedValue));
        setGiftCashflow(editing.gift.includeInCashflow);
        setGiftDate(editing.gift.date);
        setGiftNotes(editing.gift.notes);
      }
      return;
    }

    setMode(initialMode);
    setExpTitle('');
    setExpAmount('');
    setExpCategory('comida');
    setExpPayment('efectivo');
    setExpDate(fallbackDate);
    setExpNotes('');

    setIncSource('');
    setIncAmount('');
    setIncFrequency('quincenal');
    setIncSlot(getFortnightSlotFromDate(fallbackDate));
    setIncDate(fallbackDate);
    setIncNotes('');

    setGiftDirection('dado');
    setGiftPerson('');
    setGiftOccasion('Cumpleaños');
    setGiftKind('objeto');
    setGiftTitle('');
    setGiftValue('');
    setGiftCashflow(true);
    setGiftDate(fallbackDate);
    setGiftNotes('');
  }, [open, initialMode, editing, defaultDate]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const isEditing = Boolean(editing);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'gasto') {
      const input: ExpenseInput = {
        title: expTitle,
        amount: parseDecimalInput(expAmount),
        category: expCategory,
        paymentMethod: expPayment,
        date: expDate,
        notes: expNotes,
      };
      const validationError = validateExpenseInput(input);
      if (validationError) {
        setError(validationError);
        return;
      }
      setSubmitting(true);
      try {
        await onSaveExpense(input, editing?.expense?.id);
        onClose();
      } catch {
        setError('No pudimos guardar el gasto. Revisa tu conexión e intenta de nuevo.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'ingreso') {
      const input: IncomeInput = {
        source: incSource,
        amount: parseDecimalInput(incAmount),
        frequency: incFrequency,
        fortnightSlot: resolveFortnightSlot(incFrequency, incSlot, incDate),
        date: incDate,
        notes: incNotes,
      };
      const validationError = validateIncomeInput(input);
      if (validationError) {
        setError(validationError);
        return;
      }
      setSubmitting(true);
      try {
        await onSaveIncome(input, editing?.income?.id);
        onClose();
      } catch {
        setError('No pudimos guardar el ingreso. Revisa tu conexión e intenta de nuevo.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const input: GiftInput = {
      direction: giftDirection,
      person: giftPerson,
      occasion: giftOccasion,
      kind: giftKind,
      title: giftTitle,
      estimatedValue: parseDecimalInput(giftValue, true),
      includeInCashflow: giftCashflow,
      date: giftDate,
      notes: giftNotes,
    };
    const validationError = validateGiftInput(input);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSubmitting(true);
    try {
      await onSaveGift(input, editing?.gift?.id);
      onClose();
    } catch {
      setError('No pudimos guardar el regalo. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Editar registro' : 'Nuevo registro'}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="px-5 sm:px-6 pt-3 sm:pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {isEditing
              ? mode === 'gasto'
                ? 'Editar gasto'
                : mode === 'ingreso'
                  ? 'Editar ingreso'
                  : 'Editar regalo'
              : 'Registrar movimiento'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Cerrar"
            className="w-11 h-11 -mr-2 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form id="quick-add-form" onSubmit={handleSubmit} className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5 flex-1">
          {!isEditing && (
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {MODE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setError(null);
                  }}
                  className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mode === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {mode === 'gasto' && (
            <ExpenseFormFields
              currency={currency}
              categories={categories}
              title={expTitle}
              amount={expAmount}
              category={expCategory}
              paymentMethod={expPayment}
              date={expDate}
              notes={expNotes}
              onTitleChange={setExpTitle}
              onAmountChange={setExpAmount}
              onCategoryChange={setExpCategory}
              onPaymentMethodChange={setExpPayment}
              onDateChange={setExpDate}
              onNotesChange={setExpNotes}
            />
          )}

          {mode === 'ingreso' && (
            <IncomeFormFields
              currency={currency}
              source={incSource}
              amount={incAmount}
              frequency={incFrequency}
              fortnightSlot={incSlot}
              date={incDate}
              notes={incNotes}
              onSourceChange={setIncSource}
              onAmountChange={setIncAmount}
              onFrequencyChange={setIncFrequency}
              onSlotChange={setIncSlot}
              onDateChange={setIncDate}
              onNotesChange={setIncNotes}
            />
          )}

          {mode === 'regalo' && (
            <GiftFormFields
              currency={currency}
              direction={giftDirection}
              person={giftPerson}
              occasion={giftOccasion}
              kind={giftKind}
              title={giftTitle}
              estimatedValue={giftValue}
              includeInCashflow={giftCashflow}
              date={giftDate}
              notes={giftNotes}
              onDirectionChange={setGiftDirection}
              onPersonChange={setGiftPerson}
              onOccasionChange={setGiftOccasion}
              onKindChange={setGiftKind}
              onTitleChange={setGiftTitle}
              onEstimatedValueChange={setGiftValue}
              onIncludeInCashflowChange={setGiftCashflow}
              onDateChange={setGiftDate}
              onNotesChange={setGiftNotes}
            />
          )}

          {error && (
            <p role="alert" className="text-sm text-rose-700 dark:text-rose-400">
              {error}
            </p>
          )}
        </form>

        <div className="px-5 sm:px-6 py-4 pb-safe border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="flex-1 min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="quick-add-form"
            disabled={submitting}
            className="flex-1 min-h-[46px] rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-sm font-semibold text-white transition-colors"
          >
            {submitting ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}
