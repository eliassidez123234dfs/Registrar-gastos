import { FormEvent, useEffect, useState } from 'react';
import { Download, LogOut, Moon, Sun } from 'lucide-react';
import {
  CURRENCY_OPTIONS,
  CurrencyCode,
  Expense,
  FIELD_LIMITS,
  Gift,
  Income,
  UserSettings,
  UserSettingsInput,
} from '../types/finance';
import { buildCSV, formatMonthLabel, triggerCSVDownload, validateSettingsInput } from '../utils/finance';

interface SettingsViewProps {
  userEmail: string | null;
  monthPrefix: string;
  settings: UserSettings;
  expenses: Expense[];
  incomes: Income[];
  gifts: Gift[];
  darkMode: boolean;
  onToggleTheme: () => void;
  onSaveSettings: (input: UserSettingsInput) => Promise<void>;
  onSignOut: () => Promise<void>;
  onNotify: (message: string) => void;
}

export function SettingsView({
  userEmail,
  monthPrefix,
  settings,
  expenses,
  incomes,
  gifts,
  darkMode,
  onToggleTheme,
  onSaveSettings,
  onSignOut,
  onNotify,
}: SettingsViewProps) {
  const [displayName, setDisplayName] = useState(settings.displayName);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency);
  const [weeklyBudget, setWeeklyBudget] = useState(
    settings.weeklyBudget > 0 ? String(settings.weeklyBudget) : ''
  );
  const [fortnightlyTarget, setFortnightlyTarget] = useState(
    settings.fortnightlyTarget > 0 ? String(settings.fortnightlyTarget) : ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(settings.displayName);
    setCurrency(settings.currency);
    setWeeklyBudget(settings.weeklyBudget > 0 ? String(settings.weeklyBudget) : '');
    setFortnightlyTarget(settings.fortnightlyTarget > 0 ? String(settings.fortnightlyTarget) : '');
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const input: UserSettingsInput = {
      displayName,
      currency,
      weeklyBudget: weeklyBudget.trim() === '' ? 0 : Number(weeklyBudget.replace(',', '.')),
      fortnightlyTarget:
        fortnightlyTarget.trim() === '' ? 0 : Number(fortnightlyTarget.replace(',', '.')),
    };
    const err = validateSettingsInput(input);
    if (err) {
      setError(err);
      return;
    }
    setSaving(true);
    try {
      await onSaveSettings(input);
    } catch {
      setError('No se pudieron guardar los cambios. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportMonth = () => {
    const csv = buildCSV(
      expenses.filter((e) => e.date.startsWith(monthPrefix)),
      incomes.filter((i) => i.date.startsWith(monthPrefix)),
      gifts.filter((g) => g.date.startsWith(monthPrefix)),
      settings.currency
    );
    triggerCSVDownload(`claro-${monthPrefix}.csv`, csv);
    onNotify('Archivo CSV del mes descargado.');
  };

  const handleExportAll = () => {
    const csv = buildCSV(expenses, incomes, gifts, settings.currency);
    triggerCSVDownload('claro-historial-completo.csv', csv);
    onNotify('Historial completo exportado en CSV.');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Ajustes
        </h1>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          Preferencias de moneda, metas de gasto y exportación de tus registros.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Perfil y metas
        </h2>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Nombre para mostrar
              </label>
              <input
                id="set-name"
                type="text"
                maxLength={FIELD_LIMITS.displayNameMax}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-currency" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Moneda principal
              </label>
              <select
                id="set-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-weekly" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Meta de gasto semanal ({currency})
              </label>
              <input
                id="set-weekly"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                max={FIELD_LIMITS.amountMax}
                placeholder="Opcional"
                value={weeklyBudget}
                onChange={(e) => setWeeklyBudget(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-fortnight" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Meta de gasto quincenal ({currency})
              </label>
              <input
                id="set-fortnight"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                max={FIELD_LIMITS.amountMax}
                placeholder="Opcional"
                value={fortnightlyTarget}
                onChange={(e) => setFortnightlyTarget(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-rose-700 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px]"
            >
              {saving ? 'Guardando...' : 'Guardar preferencias'}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Apariencia y datos
        </h2>

        <div className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Tema de pantalla</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Actualmente en {darkMode ? 'modo oscuro' : 'modo claro'}.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[44px] whitespace-nowrap shrink-0"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {darkMode ? 'Cambiar a claro' : 'Cambiar a oscuro'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Exportar registros (CSV)</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Compatible con Excel y Google Sheets.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportMonth}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[44px] whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              {formatMonthLabel(monthPrefix)}
            </button>
            <button
              type="button"
              onClick={handleExportAll}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors min-h-[44px] whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              Todo
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Cuenta conectada</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {userEmail || 'Sesión iniciada con Google'}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900/60 px-4 py-2 text-sm font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors min-h-[44px] whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        </div>
      </section>
    </div>
  );
}
