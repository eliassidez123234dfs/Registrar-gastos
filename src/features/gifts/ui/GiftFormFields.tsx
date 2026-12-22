import {
  CurrencyCode,
  FIELD_LIMITS,
  GiftDirection,
  GiftKind,
  OCCASION_SUGGESTIONS,
} from '../../../entities/finance';

interface GiftFormFieldsProps {
  currency: CurrencyCode;
  direction: GiftDirection;
  person: string;
  occasion: string;
  kind: GiftKind;
  title: string;
  estimatedValue: string;
  includeInCashflow: boolean;
  date: string;
  notes: string;
  onDirectionChange: (value: GiftDirection) => void;
  onPersonChange: (value: string) => void;
  onOccasionChange: (value: string) => void;
  onKindChange: (value: GiftKind) => void;
  onTitleChange: (value: string) => void;
  onEstimatedValueChange: (value: string) => void;
  onIncludeInCashflowChange: (value: boolean) => void;
  onDateChange: (value: string) => void;
  onNotesChange: (value: string) => void;
}

/** Campos del formulario de regalo recibido o dado. */
export function GiftFormFields({
  currency,
  direction,
  person,
  occasion,
  kind,
  title,
  estimatedValue,
  includeInCashflow,
  date,
  notes,
  onDirectionChange,
  onPersonChange,
  onOccasionChange,
  onKindChange,
  onTitleChange,
  onEstimatedValueChange,
  onIncludeInCashflowChange,
  onDateChange,
  onNotesChange,
}: GiftFormFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onDirectionChange('dado')}
          className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
            direction === 'dado'
              ? 'border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          Yo lo di
        </button>
        <button
          type="button"
          onClick={() => onDirectionChange('recibido')}
          className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
            direction === 'recibido'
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
            {direction === 'dado' ? '¿Para quién fue?' : '¿Quién te lo dio?'}
          </label>
          <input
            id="gift-person"
            type="text"
            maxLength={FIELD_LIMITS.personMax}
            placeholder="Nombre de la persona"
            value={person}
            onChange={(e) => onPersonChange(e.target.value)}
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
            value={date}
            onChange={(e) => onDateChange(e.target.value)}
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
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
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
            value={occasion}
            onChange={(e) => onOccasionChange(e.target.value)}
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
            value={estimatedValue}
            onChange={(e) => onEstimatedValueChange(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-base font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onKindChange('objeto')}
          className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
            kind === 'objeto'
              ? 'border-slate-900 dark:border-slate-200 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          Objeto o detalle
        </button>
        <button
          type="button"
          onClick={() => onKindChange('dinero')}
          className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
            kind === 'dinero'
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
          checked={includeInCashflow}
          onChange={(e) => onIncludeInCashflowChange(e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
        />
        <span className="text-sm text-slate-700 dark:text-slate-300">
          {direction === 'dado'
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
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none resize-none"
        />
      </div>
    </>
  );
}
