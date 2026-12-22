import { FormEvent, useEffect, useState } from 'react';
import {
  calculate4x1000,
  calculateYieldFromRate,
  CurrencyCode,
  FIELD_LIMITS,
  formatMoney,
  SavingsAccount,
  SavingsMovementInput,
  SavingsMovementType,
} from '../../../entities/finance';
import { getTodayISO } from '../../../shared/lib/date';
import { parseDecimalInput, roundMoney } from '../../../shared/lib/number';
import { validateSavingsMovementInput } from '../model/validation';

const PERIOD_PRESETS: { days: number; label: string }[] = [
  { days: 1, label: '1 día' },
  { days: 15, label: '15 días' },
  { days: 30, label: '30 días' },
  { days: 365, label: '1 año' },
];

interface SavingsMovementFormProps {
  account: SavingsAccount;
  initialType: SavingsMovementType;
  currency: CurrencyCode;
  masked: boolean;
  onSubmit: (account: SavingsAccount, input: SavingsMovementInput) => Promise<void>;
  onEditAccount?: () => void;
  onCancel: () => void;
}

/**
 * Formulario para registrar aportes, aumentos de la entidad calculados
 * exclusivamente con la tasa de referencia (% EA), y retiros con 4×1000 (0,4%).
 */
export function SavingsMovementForm({
  account,
  initialType,
  currency,
  masked,
  onSubmit,
  onEditAccount,
  onCancel,
}: SavingsMovementFormProps) {
  const isEntity = account.kind === 'entidad';
  const [type, setType] = useState<SavingsMovementType>(
    initialType === 'rendimiento' && !isEntity ? 'deposito' : initialType
  );
  const [amount, setAmount] = useState('');
  const [periodDays, setPeriodDays] = useState('30');
  const [date, setDate] = useState(getTodayISO());
  const [applyTax, setApplyTax] = useState<boolean>(isEntity && account.applies4x1000);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setType(initialType === 'rendimiento' && !isEntity ? 'deposito' : initialType);
    setApplyTax(isEntity && account.applies4x1000);
    setError(null);
  }, [account.id, account.applies4x1000, initialType, isEntity]);

  const isYield = type === 'rendimiento';
  const hasRate = isEntity && account.annualRate > 0;
  const hasPositiveBalance = account.balance > 0;

  const parsedDays = Math.floor(Number(periodDays));
  const validDays = Number.isFinite(parsedDays) && parsedDays > 0 ? Math.min(3650, parsedDays) : 0;

  const calculatedYield =
    isYield && hasRate && hasPositiveBalance && validDays > 0
      ? calculateYieldFromRate(account.balance, account.annualRate, validDays)
      : 0;

  const manualAmount = parseDecimalInput(amount);
  const resolvedAmount = isYield ? calculatedYield : manualAmount;
  const validPositiveAmount =
    Number.isFinite(resolvedAmount) && resolvedAmount > 0 ? resolvedAmount : 0;

  const taxAmount =
    type === 'retiro' && isEntity && applyTax ? calculate4x1000(validPositiveAmount) : 0;
  const totalDeducted = roundMoney(validPositiveAmount + taxAmount);
  const projectedBalance =
    type === 'retiro'
      ? roundMoney(account.balance - totalDeducted)
      : roundMoney(account.balance + validPositiveAmount);

  const yieldBlocked = isYield && (!hasRate || !hasPositiveBalance || validDays <= 0 || calculatedYield <= 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isYield) {
      if (!hasRate) {
        setError('Configura una tasa de referencia (% EA) mayor a 0 en esta entidad.');
        return;
      }
      if (!hasPositiveBalance) {
        setError('El saldo actual debe ser mayor a 0 para calcular el aumento.');
        return;
      }
      if (validDays <= 0) {
        setError('Ingresa una cantidad de días válida mayor a 0.');
        return;
      }
      if (calculatedYield <= 0) {
        setError('Con ese saldo, tasa y días el aumento calculado es $0.');
        return;
      }
    }

    const finalNotes =
      isYield && !notes.trim()
        ? `Rendimiento ${validDays} ${validDays === 1 ? 'día' : 'días'} (${account.annualRate}% EA)`
        : notes;

    const input: SavingsMovementInput = {
      accountId: account.id,
      accountName: account.name,
      accountKind: account.kind,
      type,
      amount: resolvedAmount,
      taxAmount,
      date,
      notes: finalNotes,
    };
    const err = validateSavingsMovementInput(input);
    if (err) {
      setError(err);
      return;
    }
    if (type === 'retiro' && totalDeducted > account.balance) {
      setError(
        `Saldo insuficiente. Total a descontar (${formatMoney(totalDeducted, currency)}) supera el saldo actual (${formatMoney(account.balance, currency)}).`
      );
      return;
    }
    setSaving(true);
    try {
      await onSubmit(account, input);
      onCancel();
    } catch {
      setError('No pudimos registrar el movimiento. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Registrar movimiento · {account.name}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Saldo disponible: {formatMoney(account.balance, currency, masked)}
            {isEntity && account.annualRate > 0 ? ` · Tasa ref.: ${account.annualRate}% EA` : ''}
          </p>
        </div>
      </div>

      <div className={`grid ${isEntity ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
        <button
          type="button"
          onClick={() => setType('deposito')}
          className={`min-h-[42px] rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
            type === 'deposito'
              ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          Aportar
        </button>
        {isEntity && (
          <button
            type="button"
            onClick={() => setType('rendimiento')}
            className={`min-h-[42px] rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
              type === 'rendimiento'
                ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
            }`}
          >
            Aumento entidad
          </button>
        )}
        <button
          type="button"
          onClick={() => setType('retiro')}
          className={`min-h-[42px] rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
            type === 'retiro'
              ? 'border-rose-700 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          Retirar
        </button>
      </div>

      {isYield ? (
        !hasRate ? (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 p-4 space-y-2.5">
            <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
              Esta entidad no tiene tasa de referencia (% EA)
            </p>
            <p className="text-xs text-amber-800 dark:text-amber-300">
              El monto sumado por la entidad se calcula automáticamente solo con la tasa de
              referencia. Configúrala en esta cuenta para poder registrar aumentos.
            </p>
            {onEditAccount && (
              <button
                type="button"
                onClick={onEditAccount}
                className="inline-flex items-center justify-center rounded-xl bg-amber-700 hover:bg-amber-800 px-3.5 py-2 text-xs font-semibold text-white min-h-[38px]"
              >
                Configurar tasa ref.
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Período a calcular
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PERIOD_PRESETS.map((preset) => {
                  const active = validDays === preset.days;
                  return (
                    <button
                      key={preset.days}
                      type="button"
                      onClick={() => setPeriodDays(String(preset.days))}
                      className={`min-h-[40px] rounded-xl border text-xs font-medium transition-colors ${
                        active
                          ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="sav-mov-days"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Días transcurridos
                </label>
                <input
                  id="sav-mov-days"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="3650"
                  step="1"
                  value={periodDays}
                  onChange={(e) => setPeriodDays(e.target.value)}
                  required
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="sav-mov-date"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Fecha
                </label>
                <input
                  id="sav-mov-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-xl border border-teal-200 dark:border-teal-900/60 bg-teal-50/70 dark:bg-teal-950/30 p-4">
              <p className="text-xs font-medium text-teal-800 dark:text-teal-300">
                Monto calculado automáticamente ({account.annualRate}% EA)
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-teal-800 dark:text-teal-200">
                {masked ? '' : '+'}
                {formatMoney(calculatedYield, currency, masked)}
              </p>
              <p className="mt-1 text-[11px] text-teal-700/90 dark:text-teal-300/80">
                {hasPositiveBalance
                  ? `Fórmula compuesta sobre ${formatMoney(account.balance, currency, masked)} durante ${validDays || 0} ${validDays === 1 ? 'día' : 'días'}.`
                  : 'El saldo actual es 0; realiza primero un aporte para generar rendimiento.'}
              </p>
            </div>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="sav-mov-amount"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Monto ({currency})
            </label>
            <input
              id="sav-mov-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="sav-mov-date"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Fecha
            </label>
            <input
              id="sav-mov-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
            />
          </div>
        </div>
      )}

      {type === 'retiro' && isEntity && (
        <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 cursor-pointer">
          <input
            type="checkbox"
            checked={applyTax}
            onChange={(e) => setApplyTax(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-rose-700 focus:ring-rose-700"
          />
          <span className="text-sm leading-snug text-slate-800 dark:text-slate-200">
            Aplicar 4×1000 (0,4%) a este retiro
            <span className="block mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {account.applies4x1000
                ? 'Esta entidad está marcada como gravada. Desmárcalo solo si este retiro puntual fue exento.'
                : 'Márcalo si este retiro puntual superó el tope exento o generó cobro de 4×1000.'}
            </span>
          </span>
        </label>
      )}

      {validPositiveAmount > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3.5 space-y-1.5 text-xs font-mono tabular-nums">
          {type === 'retiro' ? (
            <>
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                <span>Monto retirado</span>
                <span>{formatMoney(validPositiveAmount, currency, masked)}</span>
              </div>
              {taxAmount > 0 && (
                <div className="flex items-center justify-between text-rose-700 dark:text-rose-400">
                  <span>Impuesto 4×1000 (0,4%)</span>
                  <span>+{formatMoney(taxAmount, currency, masked)}</span>
                </div>
              )}
              <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-800 pt-1.5">
                <span>Total descontado</span>
                <span>-{formatMoney(totalDeducted, currency, masked)}</span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between text-teal-700 dark:text-teal-400">
              <span>{isYield ? `Aumento (${validDays} d · ${account.annualRate}% EA)` : 'Aporte'}</span>
              <span>+{formatMoney(validPositiveAmount, currency, masked)}</span>
            </div>
          )}
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 pt-0.5">
            <span>Nuevo saldo estimado</span>
            <span
              className={
                projectedBalance < 0 ? 'text-rose-700 dark:text-rose-400 font-semibold' : ''
              }
            >
              {formatMoney(projectedBalance, currency, masked)}
            </span>
          </div>
        </div>
      )}

      <div>
        <label
          htmlFor="sav-mov-notes"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
        >
          Nota (opcional)
        </label>
        <input
          id="sav-mov-notes"
          type="text"
          maxLength={FIELD_LIMITS.notesMax}
          placeholder={
            isYield
              ? `Rendimiento ${validDays || 0} ${validDays === 1 ? 'día' : 'días'} (${account.annualRate}% EA)`
              : type === 'retiro'
                ? 'Ej. Transferencia o retiro en efectivo'
                : 'Ej. Ahorro de la quincena'
          }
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
          disabled={saving || yieldBlocked}
          className={`min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white disabled:opacity-60 ${
            type === 'retiro'
              ? 'bg-rose-700 hover:bg-rose-800'
              : 'bg-teal-700 hover:bg-teal-800'
          }`}
        >
          {saving
            ? 'Guardando...'
            : type === 'retiro'
              ? 'Confirmar retiro'
              : isYield
                ? 'Sumar aumento'
                : 'Guardar aporte'}
        </button>
      </div>
    </form>
  );
}
