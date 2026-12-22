import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  CalendarDays,
  Gift as GiftIcon,
  LayoutDashboard,
  Moon,
  Plus,
  Settings,
  Sun,
  Wallet,
} from 'lucide-react';
import { auth, testConnection } from './firebase';
import {
  ActiveTab,
  Expense,
  ExpenseInput,
  Gift,
  GiftInput,
  Income,
  IncomeInput,
  QuickAddMode,
  UserSettings,
  UserSettingsInput,
} from './types/finance';
import {
  createExpense,
  createGift,
  createIncome,
  deleteExpense,
  deleteGift,
  deleteIncome,
  fetchOrCreateUserSettings,
  listExpenses,
  listGifts,
  listIncomes,
  saveUserSettings,
  updateExpense,
  updateGift,
  updateIncome,
} from './services/firestoreService';
import { getCurrentMonthPrefix, shiftMonthPrefix } from './utils/finance';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { OverviewView } from './components/OverviewView';
import { ExpensesView } from './components/ExpensesView';
import { IncomesView } from './components/IncomesView';
import { GiftsView } from './components/GiftsView';
import { SettingsView } from './components/SettingsView';
import { EditingRecord, QuickAddSheet } from './components/QuickAddSheet';

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  { id: 'gastos', label: 'Gastos', icon: CalendarDays },
  { id: 'ingresos', label: 'Ingresos', icon: Wallet },
  { id: 'regalos', label: 'Regalos', icon: GiftIcon },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
];

const THEME_STORAGE_KEY = 'claro-theme';

function ClaroWorkspace() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('resumen');
  const [monthPrefix, setMonthPrefix] = useState<string>(() => getCurrentMonthPrefix());

  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [gifts, setGifts] = useState<Gift[]>([]);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<QuickAddMode>('gasto');
  const [sheetDefaultDate, setSheetDefaultDate] = useState<string | undefined>(undefined);
  const [editing, setEditing] = useState<EditingRecord | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage write errors in restricted browsing modes
    }
  }, [darkMode]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadAllData = useCallback(async (uid: string, displayName: string) => {
    setLoadingData(true);
    setLoadError(null);
    try {
      const userSettings = await fetchOrCreateUserSettings(uid, displayName);
      const [expRows, incRows, giftRows] = await Promise.all([
        listExpenses(uid),
        listIncomes(uid),
        listGifts(uid),
      ]);
      setSettings(userSettings);
      setExpenses(expRows);
      setIncomes(incRows);
      setGifts(giftRows);
    } catch {
      setLoadError('No pudimos cargar tus datos. Revisa tu conexión e intenta nuevamente.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setSettings(null);
      setExpenses([]);
      setIncomes([]);
      setGifts([]);
      setLoadError(null);
      return;
    }
    loadAllData(user.uid, user.displayName || user.email?.split('@')[0] || 'Mi cuenta');
  }, [authReady, user, loadAllData]);

  const openQuickAdd = (mode: QuickAddMode, defaultDate?: string) => {
    setEditing(null);
    setSheetMode(mode);
    setSheetDefaultDate(defaultDate);
    setSheetOpen(true);
  };

  const handleSaveExpense = async (input: ExpenseInput, editingId?: string) => {
    if (!user) return;
    if (editingId) {
      await updateExpense(user.uid, editingId, input);
      showToast('Gasto actualizado.');
    } else {
      await createExpense(user.uid, input);
      showToast('Gasto registrado.');
    }
    const updated = await listExpenses(user.uid);
    setExpenses(updated);
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!user) return;
    await deleteExpense(user.uid, expenseId);
    setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
    showToast('Gasto eliminado.');
  };

  const handleSaveIncome = async (input: IncomeInput, editingId?: string) => {
    if (!user) return;
    if (editingId) {
      await updateIncome(user.uid, editingId, input);
      showToast('Ingreso actualizado.');
    } else {
      await createIncome(user.uid, input);
      showToast('Ingreso registrado.');
    }
    const updated = await listIncomes(user.uid);
    setIncomes(updated);
  };

  const handleDeleteIncome = async (incomeId: string) => {
    if (!user) return;
    await deleteIncome(user.uid, incomeId);
    setIncomes((prev) => prev.filter((i) => i.id !== incomeId));
    showToast('Ingreso eliminado.');
  };

  const handleSaveGift = async (input: GiftInput, editingId?: string) => {
    if (!user) return;
    if (editingId) {
      await updateGift(user.uid, editingId, input);
      showToast('Regalo actualizado.');
    } else {
      await createGift(user.uid, input);
      showToast('Regalo registrado.');
    }
    const updated = await listGifts(user.uid);
    setGifts(updated);
  };

  const handleDeleteGift = async (giftId: string) => {
    if (!user) return;
    await deleteGift(user.uid, giftId);
    setGifts((prev) => prev.filter((g) => g.id !== giftId));
    showToast('Regalo eliminado.');
  };

  const handleSaveSettings = async (input: UserSettingsInput) => {
    if (!user) return;
    await saveUserSettings(user.uid, input);
    const refreshed = await fetchOrCreateUserSettings(user.uid, input.displayName);
    setSettings(refreshed);
    showToast('Preferencias guardadas.');
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="text-sm text-slate-500 dark:text-slate-400">Cargando Claro...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((prev) => !prev)}
      />
    );
  }

  const resolvedCurrency = settings?.currency || 'MXN';
  const activeModeForFAB: QuickAddMode =
    activeTab === 'ingresos' ? 'ingreso' : activeTab === 'regalos' ? 'regalo' : 'gasto';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <div className="px-6 h-16 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Claro
          </span>
        </div>

        <div className="px-4 pt-5 pb-3">
          <button
            type="button"
            onClick={() => openQuickAdd(activeModeForFAB)}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Registrar
          </button>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-teal-700 dark:text-teal-400' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{darkMode ? 'Modo claro' : 'Modo oscuro'}</span>
          </button>
          <div className="px-3">
            <p className="text-xs font-medium text-slate-900 dark:text-slate-200 truncate">
              {settings?.displayName || user.displayName || 'Mi cuenta'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {user.email}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Header (52px compact) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Claro
          </span>
          <button
            type="button"
            onClick={() => openQuickAdd(activeModeForFAB)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 px-3 min-h-[38px] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Registrar
          </button>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-8 pb-24 lg:pb-12">
          {loadingData ? (
            <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Cargando registros">
              <div className="h-9 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="h-64 rounded-2xl bg-slate-200 dark:bg-slate-800" />
            </div>
          ) : loadError ? (
            <div className="max-w-md mx-auto mt-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Error al cargar datos
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{loadError}</p>
              <button
                type="button"
                onClick={() =>
                  loadAllData(user.uid, user.displayName || user.email?.split('@')[0] || 'Mi cuenta')
                }
                className="mt-4 inline-flex items-center justify-center rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-sm font-medium text-white min-h-[44px]"
              >
                Reintentar
              </button>
            </div>
          ) : settings ? (
            <>
              {activeTab === 'resumen' && (
                <OverviewView
                  monthPrefix={monthPrefix}
                  onChangeMonth={(delta) => setMonthPrefix((prev) => shiftMonthPrefix(prev, delta))}
                  expenses={expenses}
                  incomes={incomes}
                  gifts={gifts}
                  settings={settings}
                  onQuickAdd={(mode) => openQuickAdd(mode)}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'gastos' && (
                <ExpensesView
                  monthPrefix={monthPrefix}
                  expenses={expenses}
                  currency={resolvedCurrency}
                  onAdd={(defaultDate) => openQuickAdd('gasto', defaultDate)}
                  onEdit={(expense) => {
                    setEditing({ mode: 'gasto', expense });
                    setSheetMode('gasto');
                    setSheetOpen(true);
                  }}
                  onDelete={handleDeleteExpense}
                />
              )}

              {activeTab === 'ingresos' && (
                <IncomesView
                  monthPrefix={monthPrefix}
                  incomes={incomes}
                  currency={resolvedCurrency}
                  onAdd={() => openQuickAdd('ingreso')}
                  onEdit={(income) => {
                    setEditing({ mode: 'ingreso', income });
                    setSheetMode('ingreso');
                    setSheetOpen(true);
                  }}
                  onDelete={handleDeleteIncome}
                  onQuickRepeat={(input) => handleSaveIncome(input)}
                />
              )}

              {activeTab === 'regalos' && (
                <GiftsView
                  monthPrefix={monthPrefix}
                  gifts={gifts}
                  currency={resolvedCurrency}
                  onAdd={() => openQuickAdd('regalo')}
                  onEdit={(gift) => {
                    setEditing({ mode: 'regalo', gift });
                    setSheetMode('regalo');
                    setSheetOpen(true);
                  }}
                  onDelete={handleDeleteGift}
                />
              )}

              {activeTab === 'ajustes' && (
                <SettingsView
                  userEmail={user.email}
                  monthPrefix={monthPrefix}
                  settings={settings}
                  expenses={expenses}
                  incomes={incomes}
                  gifts={gifts}
                  darkMode={darkMode}
                  onToggleTheme={() => setDarkMode((prev) => !prev)}
                  onSaveSettings={handleSaveSettings}
                  onSignOut={handleSignOut}
                  onNotify={showToast}
                />
              )}
            </>
          ) : null}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (60px height; top 52px + bottom 60px = 112px <= 15% cap) */}
      <nav
        aria-label="Navegación inferior"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-[60px] items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Add / Edit Sheet */}
      <QuickAddSheet
        open={sheetOpen}
        initialMode={sheetMode}
        editing={editing}
        currency={resolvedCurrency}
        defaultDate={sheetDefaultDate}
        onClose={() => {
          setSheetOpen(false);
          setEditing(null);
        }}
        onSaveExpense={handleSaveExpense}
        onSaveIncome={handleSaveIncome}
        onSaveGift={handleSaveGift}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-sm font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ClaroWorkspace />
    </ErrorBoundary>
  );
}
