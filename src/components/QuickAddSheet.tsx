import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  ExpenseInput,
  FIELD_LIMITS,
  FortnightSlot,
  Gift,
  GiftDirection,
  GiftInput,
  GiftKind,
  Income,
  IncomeFrequency,
  IncomeInput,
  OCCASION_SUGGESTIONS,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  QuickAddMode,
} from '../types/finance';
import {
  getAllCategories,
  getCategoryLabel,
  getFortnightSlotFromDate,
  getTodayISO,
  isWeekdayISO,
  validateExpenseInput,
  validateGiftInput,
  validateIncomeInput,
} from '../utils/finance';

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

const PAYMENT_METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];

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

  // Expense state
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('comida');
  const [expPayment, setExpPayment] = useState<PaymentMethod>('efectivo');
  const [expDate, setExpDate] = useState(defaultDate || getTodayISO());
  const [expNotes, setExpNotes] = useState('');

  // Income state
  const [incSource, setIncSource] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incFrequency, setIncFrequency] = useState<IncomeFrequency>('quincenal');
  const [incSlot, setIncSlot] = useState<FortnightSlot>(
    getFortnightSlotFromDate(defaultDate || getTodayISO())
  );
  const [incDate, setIncDate] = useState(defaultDate || getTodayISO());
  const [incNotes, setIncNotes] = useState('');

  // Gift state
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
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const isEditing = Boolean(editing);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'gasto') {
      const parsedAmount = Number(expAmount.replace(',', '.'));
      const input: ExpenseInput = {
        title: expTitle,
        amount: parsedAmount,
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
      const parsedAmount = Number(incAmount.replace(',', '.'));
      const resolvedSlot: FortnightSlot =
        incFrequency === 'quincenal'
          ? incSlot === 1 || incSlot === 2
            ? incSlot
            : getFortnightSlotFromDate(incDate)
          : 0;
      const input: IncomeInput = {
        source: incSource,
        amount: parsedAmount,
        frequency: incFrequency,
        fortnightSlot: resolvedSlot,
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

    const parsedValue = giftValue.trim() === '' ? 0 : Number(giftValue.replace(',', '.'));
    const input: GiftInput = {
      direction: giftDirection,
      person: giftPerson,
      occasion: giftOccasion,
      kind: giftKind,
      title: giftTitle,
      estimatedValue: parsedValue,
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

  const weekdayHint = expDate && FIELD_LIMITS.datePattern.test(expDate)
    ? isWeekdayISO(expDate)
      ? 'Se clasificará como entre semana (L–V)'
      : 'Se clasificará como fin de semana (S–D)'
    : '';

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
        {/* Drag handle on mobile */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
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
            aria-label="Cerrar"
            className="w-11 h-11 -mr-2 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <form id="quick-add-form" onSubmit={handleSubmit} className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5 flex-1">
          {!isEditing && (
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {([
                { id: 'gasto', label: 'Gasto' },
                { id: 'ingreso', label: 'Ingreso' },
                { id: 'regalo', label: 'Regalo' },
              ] as { id: QuickAddMode; label: string }[]).map((tab) => (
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
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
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
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                  />
                </div>
              </div>
              {weekdayHint && (
                <p className="text-xs text-slate-500 dark:text-slate-400 -mt-3">
                  {weekdayHint}
                </p>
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
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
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
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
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
                    value={expPayment}
                    onChange={(e) => setExpPayment(e.target.value as PaymentMethod)}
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
                  value={expNotes}
                  onChange={(e) => setExpNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none resize-none"
                />
              </div>
            </>
          )}

          {mode === 'ingreso' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="inc-amount" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Monto ({currency})
                  </label>
                  <input
                    id="inc-amount"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    max={FIELD_LIMITS.amountMax}
                    placeholder="0.00"
                    value={incAmount}
                    onChange={(e) => setIncAmount(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inc-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Fecha de cobro
                  </label>
                  <input
                    id="inc-date"
                    type="date"
                    value={incDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setIncDate(val);
                      if (FIELD_LIMITS.datePattern.test(val) && incFrequency === 'quincenal') {
                        setIncSlot(getFortnightSlotFromDate(val));
                      }
                    }}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="inc-source" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Fuente del ingreso
                </label>
                <input
                  id="inc-source"
                  type="text"
                  maxLength={FIELD_LIMITS.sourceMax}
                  placeholder="Ej. Sueldo quincena, proyecto freelance, renta"
                  value={incSource}
                  onChange={(e) => setIncSource(e.target.value)}
                  required
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Frecuencia
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'quincenal', label: 'Quincenal (15)' },
                    { id: 'mensual', label: 'Mensual' },
                    { id: 'extra', label: 'Extra' },
                  ] as { id: IncomeFrequency; label: string }[]).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setIncFrequency(opt.id);
                        if (opt.id === 'quincenal' && FIELD_LIMITS.datePattern.test(incDate)) {
                          setIncSlot(getFortnightSlotFromDate(incDate));
                        }
                      }}
                      className={`min-h-[44px] px-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                        incFrequency === opt.id
                          ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {incFrequency === 'quincenal' && (
                <div className="space-y-2">
                  <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    ¿A qué quincena corresponde?
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIncSlot(1)}
                      className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                        incSlot === 1
                          ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      1ª quincena (días 1–15)
                    </button>
                    <button
                      type="button"
                      onClick={() => setIncSlot(2)}
                      className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                        incSlot === 2
                          ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      2ª quincena (16–fin)
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="inc-notes" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nota (opcional)
                </label>
                <textarea
                  id="inc-notes"
                  rows={2}
                  maxLength={FIELD_LIMITS.notesMax}
                  placeholder="Detalle de nómina, bono o descuento"
                  value={incNotes}
                  onChange={(e) => setIncNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none resize-none"
                />
              </div>
            </>
          )}

          {mode === 'regalo' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGiftDirection('dado')}
                  className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                    giftDirection === 'dado'
                      ? 'border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Yo lo di
                </button>
                <button
                  type="button"
                  onClick={() => setGiftDirection('recibido')}
                  className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                    giftDirection === 'recibido'
                      ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Me lo dieron
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gift-person" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {giftDirection === 'dado' ? '¿Para quién fue?' : '¿Quién te lo dio?'}
                  </label>
                  <input
                    id="gift-person"
                    type="text"
                    maxLength={FIELD_LIMITS.personMax}
                    placeholder="Nombre de la persona"
                    value={giftPerson}
                    onChange={(e) => setGiftPerson(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="gift-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Fecha
                  </label>
                  <input
                    id="gift-date"
                    type="date"
                    value={giftDate}
                    onChange={(e) => setGiftDate(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="gift-title" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  ¿Qué regalo fue?
                </label>
                <input
                  id="gift-title"
                  type="text"
                  maxLength={FIELD_LIMITS.giftTitleMax}
                  placeholder="Ej. Perfume, libro, sobre con efectivo"
                  value={giftTitle}
                  onChange={(e) => setGiftTitle(e.target.value)}
                  required
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gift-occasion" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Ocasión
                  </label>
                  <input
                    id="gift-occasion"
                    list="occasion-list"
                    type="text"
                    maxLength={FIELD_LIMITS.occasionMax}
                    value={giftOccasion}
                    onChange={(e) => setGiftOccasion(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                  />
                  <datalist id="occasion-list">
                    {OCCASION_SUGGESTIONS.map((occ) => (
                      <option key={occ} value={occ} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label htmlFor="gift-value" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Valor estimado ({currency})
                  </label>
                  <input
                    id="gift-value"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    max={FIELD_LIMITS.amountMax}
                    placeholder="0.00"
                    value={giftValue}
                    onChange={(e) => setGiftValue(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGiftKind('objeto')}
                  className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                    giftKind === 'objeto'
                      ? 'border-slate-900 dark:border-slate-200 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Objeto o detalle
                </button>
                <button
                  type="button"
                  onClick={() => setGiftKind('dinero')}
                  className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                    giftKind === 'dinero'
                      ? 'border-slate-900 dark:border-slate-200 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Dinero
                </button>
              </div>

              <label className="flex items-start gap-3 cursor-pointer py-1">
                <input
                  type="checkbox"
                  checked={giftCashflow}
                  onChange={(e) => setGiftCashflow(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  {giftDirection === 'dado'
                    ? 'Descontar este regalo de mi balance del mes'
                    : 'Sumar este valor a mi balance del mes'}
                </span>
              </label>

              <div>
                <label htmlFor="gift-notes" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nota (opcional)
                </label>
                <textarea
                  id="gift-notes"
                  rows={2}
                  maxLength={FIELD_LIMITS.notesMax}
                  placeholder="Recuerdo, tienda o detalle para el futuro"
                  value={giftNotes}
                  onChange={(e) => setGiftNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none resize-none"
                />
              </div>
            </>
          )}

          {error && (
            <p role="alert" className="text-sm text-rose-700 dark:text-rose-400">
              {error}
            </p>
          )}
        </form>

        {/* Pinned footer actions */}
        <div className="px-5 sm:px-6 py-4 pb-safe border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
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
