import { useCallback, useEffect, useState } from 'react';
import { ActiveTab, QuickAddMode } from '../entities/finance';
import { AuthGate, type AuthUser, signOutUser, subscribeToAuthChanges } from '../features/auth';
import { ExpensesPage } from '../pages/expenses';
import { GiftsPage } from '../pages/gifts';
import { IncomesPage } from '../pages/incomes';
import { LoansPage } from '../pages/loans';
import { OverviewPage } from '../pages/overview';
import { SavingsPage } from '../pages/savings';
import { SettingsPage } from '../pages/settings';
import { testConnection } from '../shared/api/firebase';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';
import { getCurrentMonthPrefix, shiftMonthPrefix } from '../shared/lib/date';
import { Toast } from '../shared/ui/Toast';
import { AppShell } from '../widgets/app-shell';
import { EditingRecord, QuickAddSheet } from '../widgets/quick-add-sheet';
import { useFinanceWorkspace } from './model/useFinanceWorkspace';
import { usePreferences } from './model/usePreferences';
import { ErrorBoundary } from './providers/ErrorBoundary';

/**
 * Composición raíz de Claro: conecta sesión, preferencias locales,
 * estado remoto por feature, navegación y modal de registro rápido.
 */
function ClaroWorkspace() {
  const isOnline = useOnlineStatus();
  const { darkMode, toggleTheme, masked, toggleMask } = usePreferences();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('resumen');
  const [monthPrefix, setMonthPrefix] = useState<string>(() => getCurrentMonthPrefix());

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<QuickAddMode>('gasto');
  const [sheetDefaultDate, setSheetDefaultDate] = useState<string | undefined>(undefined);
  const [editing, setEditing] = useState<EditingRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    testConnection();
    return subscribeToAuthChanges((firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
  }, []);

  const workspace = useFinanceWorkspace({
    user,
    authReady,
    monthPrefix,
    onNotify: showToast,
  });

  const openQuickAdd = (mode: QuickAddMode, defaultDate?: string) => {
    setEditing(null);
    setSheetMode(mode);
    setSheetDefaultDate(defaultDate);
    setSheetOpen(true);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="text-sm text-slate-500 dark:text-slate-400">Cargando Claro...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate darkMode={darkMode} onToggleTheme={toggleTheme} />;
  }

  const resolvedCurrency = workspace.settings?.currency || 'MXN';
  const displayName = workspace.settings?.displayName || user.displayName || 'Mi cuenta';

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickAdd={(mode) => openQuickAdd(mode)}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        masked={masked}
        onToggleMask={toggleMask}
        isOnline={isOnline}
        displayName={displayName}
        userEmail={user.email}
      >
        {workspace.loadingData ? (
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
        ) : workspace.loadError ? (
          <div className="max-w-md mx-auto mt-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Error al cargar datos
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{workspace.loadError}</p>
            <button
              type="button"
              onClick={workspace.reloadAll}
              className="mt-4 inline-flex items-center justify-center rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-sm font-medium text-white min-h-[44px]"
            >
              Reintentar
            </button>
          </div>
        ) : workspace.settings ? (
          <>
            {activeTab === 'resumen' && (
              <OverviewPage
                monthPrefix={monthPrefix}
                onChangeMonth={(delta) => setMonthPrefix((prev) => shiftMonthPrefix(prev, delta))}
                expenses={workspace.expenses}
                incomes={workspace.incomes}
                gifts={workspace.gifts}
                giftReminders={workspace.giftReminders}
                loans={workspace.loans}
                savingsAccounts={workspace.savingsAccounts}
                settings={workspace.settings}
                masked={masked}
                onQuickAdd={(mode) => openQuickAdd(mode)}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'gastos' && (
              <ExpensesPage
                monthPrefix={monthPrefix}
                expenses={workspace.expenses}
                recurringExpenses={workspace.recurringExpenses}
                currency={resolvedCurrency}
                customCategories={workspace.settings.customCategories || []}
                masked={masked}
                canLoadMore={workspace.expenses.length >= workspace.expenseLimit}
                loadingMore={workspace.loadingMoreExpenses}
                onLoadMore={workspace.loadMoreExpenses}
                onAdd={(defaultDate) => openQuickAdd('gasto', defaultDate)}
                onEdit={(expense) => {
                  setEditing({ mode: 'gasto', expense });
                  setSheetMode('gasto');
                  setSheetOpen(true);
                }}
                onDelete={workspace.removeExpense}
                onCreateRecurring={workspace.addRecurringExpense}
                onPayRecurring={workspace.payRecurringExpense}
                onDeleteRecurring={workspace.removeRecurringExpense}
              />
            )}

            {activeTab === 'ingresos' && (
              <IncomesPage
                monthPrefix={monthPrefix}
                incomes={workspace.incomes}
                currency={resolvedCurrency}
                masked={masked}
                onAdd={() => openQuickAdd('ingreso')}
                onEdit={(income) => {
                  setEditing({ mode: 'ingreso', income });
                  setSheetMode('ingreso');
                  setSheetOpen(true);
                }}
                onDelete={workspace.removeIncome}
                onQuickRepeat={(input) => workspace.saveIncome(input)}
              />
            )}

            {activeTab === 'ahorros' && (
              <SavingsPage
                accounts={workspace.savingsAccounts}
                movements={workspace.savingsMovements}
                currency={resolvedCurrency}
                masked={masked}
                onSaveAccount={workspace.saveSavingsAccount}
                onDeleteAccount={workspace.removeSavingsAccount}
                onAddMovement={workspace.addSavingsMovement}
                onDeleteMovement={workspace.removeSavingsMovement}
              />
            )}

            {activeTab === 'regalos' && (
              <GiftsPage
                monthPrefix={monthPrefix}
                gifts={workspace.gifts}
                giftReminders={workspace.giftReminders}
                currency={resolvedCurrency}
                masked={masked}
                onAdd={() => openQuickAdd('regalo')}
                onEdit={(gift) => {
                  setEditing({ mode: 'regalo', gift });
                  setSheetMode('regalo');
                  setSheetOpen(true);
                }}
                onDelete={workspace.removeGift}
                onCreateReminder={workspace.addGiftReminder}
                onDeleteReminder={workspace.removeGiftReminder}
                onConvertReminderToGift={workspace.convertReminderToGift}
              />
            )}

            {activeTab === 'prestamos' && (
              <LoansPage
                loans={workspace.loans}
                currency={resolvedCurrency}
                masked={masked}
                onCreate={workspace.addLoan}
                onUpdate={workspace.modifyLoan}
                onDelete={workspace.removeLoan}
              />
            )}

            {activeTab === 'ajustes' && (
              <SettingsPage
                userEmail={user.email}
                monthPrefix={monthPrefix}
                settings={workspace.settings}
                expenses={workspace.expenses}
                incomes={workspace.incomes}
                gifts={workspace.gifts}
                recurringExpenses={workspace.recurringExpenses}
                giftReminders={workspace.giftReminders}
                loans={workspace.loans}
                savingsAccounts={workspace.savingsAccounts}
                savingsMovements={workspace.savingsMovements}
                darkMode={darkMode}
                masked={masked}
                onToggleTheme={toggleTheme}
                onToggleMask={toggleMask}
                onSaveSettings={workspace.persistSettings}
                onImportBackup={workspace.importBackup}
                onDeleteAllData={workspace.wipeAllData}
                onSignOut={signOutUser}
                onNotify={showToast}
              />
            )}
          </>
        ) : null}
      </AppShell>

      <QuickAddSheet
        open={sheetOpen}
        initialMode={sheetMode}
        editing={editing}
        currency={resolvedCurrency}
        customCategories={workspace.settings?.customCategories || []}
        defaultDate={sheetDefaultDate}
        onClose={() => {
          setSheetOpen(false);
          setEditing(null);
        }}
        onSaveExpense={workspace.saveExpense}
        onSaveIncome={workspace.saveIncome}
        onSaveGift={workspace.saveGift}
      />

      <Toast message={toast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ClaroWorkspace />
    </ErrorBoundary>
  );
}
