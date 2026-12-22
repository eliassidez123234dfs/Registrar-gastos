import { FormEvent, useState } from 'react';
import {
  CurrencyCode,
  FIELD_LIMITS,
  SavingsAccount,
  SavingsAccountInput,
  SavingsKind,
} from '../../../entities/finance';
import { parseDecimalInput } from '../../../shared/lib/number';
import { validateSavingsAccountInput } from '../model/validation';

interface SavingsAccountFormProps {
  currency: CurrencyCode;
  editing?: SavingsAccount | null;
  onSave: (input: SavingsAccountInput, editingId?: string) => Promise<void>;
  onCancel: () => void;
}

/** Formulario para crear o editar una entidad de ahorro o ahorro físico. */
export function SavingsAccountForm({
  currency,
  editing,
  onSave,
  onCancel,
}: SavingsAccountFormProps) {
  const [kind, setKind] = useState<SavingsKind>(editing?.kind ?? 'entidad');
  const [name, setName] = useState(editing?.name ?? '');
  const [institution, setInstitution] = useState(editing?.institution ?? '');
  const [balance, setBalance] = useState(
    editing ? String(editing.balance) : ''
  );
  const [goalAmount, setGoalAmount] = useState(
    editing && editing.goalAmount > 0 ? String(editing.goalAmount) : ''
  );
  const [annualRate, setAnnualRate] = useState(
    editing && editing.annualRate > 0 ? String(editing.annualRate) : ''
  );
  const [applies4x1000, setApplies4x1000] = useState(editing?.applies4x1000 ?? false);
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEntity = kind === 'entidad';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const input: SavingsAccountInput = {
      name,
      kind,
      institution: isEntity ? institution : '',
      balance: parseDecimalInput(balance, true),
      goalAmount: parseDecimalInput(goalAmount, true),
      annualRate: isEntity ? parseDecimalInput(annualRate, true) : 0,
      applies4x1000: isEntity ? applies4x1000 : false,
      notes,
    };
    const err = validateSavingsAccountInput(input);
    if (err) {
      setError(err);
      return;
    }
    setSaving(true);
    try {
      await onSave(input, editing?.id);
      onCancel();
    } catch {
      setError('No pudimos guardar esta cuenta de ahorro. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          {editing ? 'Editar ahorro' : 'Nuevo ahorro'}
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setKind('entidad')}
          className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
            kind === 'entidad'
              ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          Entidad de ahorro
        </button>
        <button
          type="button"
          onClick={() => {
            setKind('fisico');
            setApplies4x1000(false);
          }}
          className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
            kind === 'fisico'
              ? 'border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          Ahorro físico
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="sav-name"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Nombre
          </label>
          <input
            id="sav-name"
            type="text"
            maxLength={FIELD_LIMITS.savingsNameMax}
            placeholder={isEntity ? 'Ej. Cajita emergencia, CDT' : 'Ej. Alcancía casa, Sobre viaje'}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
          />
        </div>

        {isEntity && (
          <div>
            <label
              htmlFor="sav-inst"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Entidad o banco (opcional)
            </label>
            <input
              id="sav-inst"
              type="text"
              maxLength={FIELD_LIMITS.institutionMax}
              placeholder="Ej. Nu, Lulo, Nequi, Bancolombia"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
            />
          </div>
        )}
      </div>

      <div className={`grid grid-cols-1 ${isEntity ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-4`}>
        <div>
          <label
            htmlFor="sav-balance"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            {editing ? `Saldo actual (${currency})` : `Saldo inicial (${currency})`}
          </label>
          <input
            id="sav-balance"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="0"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="sav-goal"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Meta opcional ({currency})
          </label>
          <input
            id="sav-goal"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="Sin meta"
            value={goalAmount}
            onChange={(e) => setGoalAmount(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
          />
        </div>

        {isEntity && (
          <div>
            <label
              htmlFor="sav-rate"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Tasa ref. (% EA)
            </label>
            <input
              id="sav-rate"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              max="100"
              placeholder="Ej. 11.5"
              value={annualRate}
              onChange={(e) => setAnnualRate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Calcula automáticamente el aumento de la entidad.
            </p>
          </div>
        )}
      </div>

      {isEntity && (
        <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 cursor-pointer">
          <input
            type="checkbox"
            checked={applies4x1000}
            onChange={(e) => setApplies4x1000(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
          />
          <span className="text-sm leading-snug text-slate-800 dark:text-slate-200">
            Genera 4×1000 al retirar (0,4%)
            <span className="block mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Si está marcado, al registrar un retiro se calculará automáticamente el impuesto GMF
              y se sumará al total descontado de esta entidad.
            </span>
          </span>
        </label>
      )}

      <div>
        <label
          htmlFor="sav-notes"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
        >
          Nota (opcional)
        </label>
        <input
          id="sav-notes"
          type="text"
          maxLength={FIELD_LIMITS.notesMax}
          placeholder="Condiciones, ubicación o propósito del ahorro"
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
          {saving ? 'Guardando...' : editing ? 'Actualizar ahorro' : 'Guardar ahorro'}
        </button>
      </div>
    </form>
  );
}
