import {
  CurrencyCode,
  FIELD_LIMITS,
  FortnightSlot,
  getFortnightSlotFromDate,
  IncomeFrequency,
} from '../../../entities/finance';

interface IncomeFormFieldsProps {
  currency: CurrencyCode;
  source: string;
  amount: string;
  frequency: IncomeFrequency;
  fortnightSlot: FortnightSlot;
  date: string;
  notes: string;
  onSourceChange: (value: string) => void;
  onAmountChange: (value: string) => void;
  onFrequencyChange: (value: IncomeFrequency) => void;
  onSlotChange: (value: FortnightSlot) => void;
  onDateChange: (value: string) => void;
  onNotesChange: (value: string) => void;
}

const FREQUENCY_OPTIONS: { id: IncomeFrequency; label: string }[] = [
  { id: 'quincenal', label: 'Quincenal (15)' },
  { id: 'mensual', label: 'Mensual' },
  { id: 'extra', label: 'Extra' },
];

/** Campos del formulario de ingreso quincenal ("la 15"), mensual o extra. */
export function IncomeFormFields({
  currency,
  source,
  amount,
  frequency,
  fortnightSlot,
  date,
  notes,
  onSourceChange,
  onAmountChange,
  onFrequencyChange,
  onSlotChange,
  onDateChange,
  onNotesChange,
}: IncomeFormFieldsProps) {
  return (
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
            value={amount}
            onChange={(e) => onAmountChange(e.target.value)}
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
            value={date}
            onChange={(e) => {
              const val = e.target.value;
              onDateChange(val);
              if (FIELD_LIMITS.datePattern.test(val) && frequency === 'quincenal') {
                onSlotChange(getFortnightSlotFromDate(val));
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
          value={source}
          onChange={(e) => onSourceChange(e.target.value)}
          required
          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
        />
      </div>

      <div className="space-y-2">
        <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          Frecuencia
        </span>
        <div className="grid grid-cols-3 gap-2">
          {FREQUENCY_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                onFrequencyChange(opt.id);
                if (opt.id === 'quincenal' && FIELD_LIMITS.datePattern.test(date)) {
                  onSlotChange(getFortnightSlotFromDate(date));
                }
              }}
              className={`min-h-[44px] px-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                frequency === opt.id
                  ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {frequency === 'quincenal' && (
        <div className="space-y-2">
          <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            ¿A qué quincena corresponde?
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSlotChange(1)}
              className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                fortnightSlot === 1
                  ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              1ª quincena (días 1–15)
            </button>
            <button
              type="button"
              onClick={() => onSlotChange(2)}
              className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                fortnightSlot === 2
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
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none resize-none"
        />
      </div>
    </>
  );
}
