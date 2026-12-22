import { FormEvent, useState } from 'react';
import { CurrencyCode, FIELD_LIMITS, LoanDirection, LoanInput } from '../../../entities/finance';
import { getTodayISO } from '../../../shared/lib/date';
import { parseDecimalInput } from '../../../shared/lib/number';
import { validateLoanInput } from '../model/validation';

interface LoanFormProps {
  currency: CurrencyCode;
  onCreate: (input: LoanInput) => Promise<void>;
  onCancel: () => void;
}

/** Formulario en línea para registrar un préstamo rápido (me deben / yo debo). */
export function LoanForm({ currency, onCreate, onCancel }: LoanFormProps) {
  const [direction, setDirection] = useState<LoanDirection>('me_deben');
  const [person, setPerson] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const input: LoanInput = {
      direction,
      person,
      amount: parseDecimalInput(amount),
      date,
      status: 'pendiente',
      notes,
    };
    const err = validateLoanInput(input);
    if (err) {
      setError(err);
      return;
    }
    setSaving(true);
    try {
      await onCreate(input);
      setPerson('');
      setAmount('');
      setNotes('');
      setDate(getTodayISO());
      onCancel();
    } catch {
      setError('No pudimos guardar el préstamo. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
    >
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setDirection('me_deben')}
          className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
            direction === 'me_deben'
              ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          Me deben
        </button>
        <button
          type="button"
          onClick={() => setDirection('debo')}
          className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
            direction === 'debo'
              ? 'border-rose-700 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          Yo debo
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="loan-person" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Persona
          </label>
          <input
            id="loan-person"
            type="text"
            maxLength={FIELD_LIMITS.personMax}
            placeholder="Ej. Carlos, Ana"
            value={person}
            onChange={(e) => setPerson(e.target.value)}
            required
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="loan-amount" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Monto ({currency})
          </label>
          <input
            id="loan-amount"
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
          <label htmlFor="loan-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Fecha
          </label>
          <input
            id="loan-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="loan-notes" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          Nota (opcional)
        </label>
        <input
          id="loan-notes"
          type="text"
          maxLength={FIELD_LIMITS.notesMax}
          placeholder="Motivo o fecha acordada de pago"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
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
          onClick={onCancel}
          className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? 'Guardando...' : 'Guardar préstamo'}
        </button>
      </div>
    </form>
  );
}
