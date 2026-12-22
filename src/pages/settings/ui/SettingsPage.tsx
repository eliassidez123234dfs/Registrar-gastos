import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Download, Eye, EyeOff, LogOut, Moon, Plus, Sun, Trash2, Upload } from 'lucide-react';
import {
  BackupPayload,
  CURRENCY_OPTIONS,
  CurrencyCode,
  DEFAULT_CATEGORY_KEYS,
  Expense,
  FIELD_LIMITS,
  getCategoryLabel,
  Gift,
  GiftReminder,
  Income,
  Loan,
  RecurringExpense,
  SavingsAccount,
  SavingsMovement,
  UserSettings,
  UserSettingsInput,
} from '../../../entities/finance';
import { PWAInstallButton } from '../../../features/pwa-install';
import {
  buildBackupJSON,
  buildCSV,
  parseBackupPayload,
  validateSettingsInput,
} from '../../../features/settings';
import { formatMonthLabel } from '../../../shared/lib/date';
import { triggerFileDownload } from '../../../shared/lib/download';
import { parseDecimalInput } from '../../../shared/lib/number';

interface SettingsPageProps {
  userEmail: string | null;
  monthPrefix: string;
  settings: UserSettings;
  expenses: Expense[];
  incomes: Income[];
  gifts: Gift[];
  recurringExpenses: RecurringExpense[];
  giftReminders: GiftReminder[];
  loans: Loan[];
  savingsAccounts: SavingsAccount[];
  savingsMovements: SavingsMovement[];
  darkMode: boolean;
  masked: boolean;
  onToggleTheme: () => void;
  onToggleMask: () => void;
  onSaveSettings: (input: UserSettingsInput) => Promise<void>;
  onImportBackup: (payload: BackupPayload) => Promise<void>;
  onDeleteAllData: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onNotify: (message: string) => void;
}

/** Página de configuración personal, privacidad, instalación PWA y respaldo CSV/JSON. */
export function SettingsPage({
  userEmail,
  monthPrefix,
  settings,
  expenses,
  incomes,
  gifts,
  recurringExpenses,
  giftReminders,
  loans,
  savingsAccounts,
  savingsMovements,
  darkMode,
  masked,
  onToggleTheme,
  onToggleMask,
  onSaveSettings,
  onImportBackup,
  onDeleteAllData,
  onSignOut,
  onNotify,
}: SettingsPageProps) {
  const [displayName, setDisplayName] = useState(settings.displayName);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency);
  const [weeklyBudget, setWeeklyBudget] = useState(
    settings.weeklyBudget > 0 ? String(settings.weeklyBudget) : ''
  );
  const [fortnightlyTarget, setFortnightlyTarget] = useState(
    settings.fortnightlyTarget > 0 ? String(settings.fortnightlyTarget) : ''
  );
  const [customCategories, setCustomCategories] = useState<string[]>(
    settings.customCategories || []
  );
  const [newCategory, setNewCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDisplayName(settings.displayName);
    setCurrency(settings.currency);
    setWeeklyBudget(settings.weeklyBudget > 0 ? String(settings.weeklyBudget) : '');
    setFortnightlyTarget(settings.fortnightlyTarget > 0 ? String(settings.fortnightlyTarget) : '');
    setCustomCategories(settings.customCategories || []);
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const input: UserSettingsInput = {
      displayName,
      currency,
      weeklyBudget: parseDecimalInput(weeklyBudget, true),
      fortnightlyTarget: parseDecimalInput(fortnightlyTarget, true),
      customCategories,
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

  const handleAddCategory = () => {
    const clean = newCategory.trim();
    if (!clean) return;
    if (clean.length > FIELD_LIMITS.categoryMax) {
      setError(`La categoría debe tener máximo ${FIELD_LIMITS.categoryMax} caracteres.`);
      return;
    }
    if (customCategories.length >= FIELD_LIMITS.customCategoriesMax) {
      setError(`Puedes tener hasta ${FIELD_LIMITS.customCategoriesMax} categorías personalizadas.`);
      return;
    }
    const lower = clean.toLowerCase();
    const exists =
      DEFAULT_CATEGORY_KEYS.some((k) => k === lower) ||
      customCategories.some((c) => c.toLowerCase() === lower);
    if (exists) {
      setError('Esa categoría ya existe.');
      return;
    }
    setError(null);
    setCustomCategories((prev) => [...prev, clean]);
    setNewCategory('');
  };

  const handleExportMonthCSV = () => {
    const csv = buildCSV(
      expenses.filter((e) => e.date.startsWith(monthPrefix)),
      incomes.filter((i) => i.date.startsWith(monthPrefix)),
      gifts.filter((g) => g.date.startsWith(monthPrefix)),
      settings.currency
    );
    triggerFileDownload(`claro-${monthPrefix}.csv`, csv, 'text/csv;charset=utf-8;');
    onNotify('Archivo CSV del mes descargado.');
  };

  const handleExportJSON = () => {
    const json = buildBackupJSON(
      settings,
      expenses,
      incomes,
      gifts,
      recurringExpenses,
      giftReminders,
      loans,
      savingsAccounts,
      savingsMovements
    );
    triggerFileDownload('claro-respaldo.json', json, 'application/json;charset=utf-8;');
    onNotify('Respaldo JSON descargado.');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setImporting(true);
    try {
      const text = await file.text();
      const { payload, error: parseError } = parseBackupPayload(text);
      if (parseError || !payload) {
        setError(parseError || 'El archivo no tiene un formato válido.');
        return;
      }
      await onImportBackup(payload);
    } catch {
      setError('No se pudo importar el respaldo. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmWipe = async () => {
    setDeletingAll(true);
    try {
      await onDeleteAllData();
      setConfirmWipe(false);
    } finally {
      setDeletingAll(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Ajustes
        </h1>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          Moneda, metas, categorías personalizadas, instalación y respaldo de datos.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Perfil, metas y categorías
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
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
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
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-white"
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
                placeholder="Opcional"
                value={weeklyBudget}
                onChange={(e) => setWeeklyBudget(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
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
                placeholder="Opcional"
                value={fortnightlyTarget}
                onChange={(e) => setFortnightlyTarget(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Categorías personalizadas ({customCategories.length}/{FIELD_LIMITS.customCategoriesMax})
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={FIELD_LIMITS.categoryMax}
                placeholder="Ej. Mascotas, Gimnasio, Educación"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCategory();
                  }
                }}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
              >
                <Plus className="w-4 h-4" />
                Añadir
              </button>
            </div>

            {customCategories.length > 0 && (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-100 dark:border-slate-800 px-3">
                {customCategories.map((cat) => (
                  <li key={cat} className="py-2 flex items-center justify-between gap-2 text-sm">
                    <span className="text-slate-700 dark:text-slate-300">
                      {getCategoryLabel(cat)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCustomCategories((prev) => prev.filter((item) => item !== cat))
                      }
                      aria-label={`Quitar categoría ${cat}`}
                      className="text-xs font-medium text-rose-700 dark:text-rose-400 hover:underline px-2 py-1"
                    >
                      Quitar
                    </button>
                  </li>
                ))}
              </ul>
            )}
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
          Apariencia, privacidad e instalación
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
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px] whitespace-nowrap shrink-0"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {darkMode ? 'Cambiar a claro' : 'Cambiar a oscuro'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Ocultar montos</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Útil para abrir Claro en público sin exponer tus cifras.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleMask}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px] whitespace-nowrap shrink-0"
          >
            {masked ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {masked ? 'Mostrar' : 'Ocultar'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-1">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">App en el celular</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Instálala en tu pantalla de inicio para abrirla como app nativa.
            </p>
          </div>
          <PWAInstallButton />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Respaldo y cuenta
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Exportar datos</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              CSV para Excel/Sheets o JSON para respaldo completo.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportMonthCSV}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px] whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              CSV {formatMonthLabel(monthPrefix)}
            </button>
            <button
              type="button"
              onClick={handleExportJSON}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px] whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Respaldo JSON
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Restaurar desde JSON
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Importa un respaldo previo exportado desde Claro.
            </p>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px] whitespace-nowrap disabled:opacity-60"
            >
              <Upload className="w-4 h-4" />
              {importing ? 'Importando...' : 'Importar JSON'}
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Reiniciar mis datos
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Elimina todos tus gastos, ingresos, regalos, fijos, recordatorios y préstamos.
            </p>
          </div>
          {confirmWipe ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={deletingAll}
                onClick={handleConfirmWipe}
                className="min-h-[40px] px-3.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-xs font-semibold text-white disabled:opacity-60 whitespace-nowrap"
              >
                {deletingAll ? 'Borrando...' : 'Sí, borrar todo'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900/60 px-3.5 py-2 text-sm font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 min-h-[44px] whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              Borrar datos
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Cuenta conectada
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {userEmail || 'Sesión iniciada con Google'}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900/60 px-4 py-2 text-sm font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 min-h-[44px] whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        </div>
      </section>
    </div>
  );
}
