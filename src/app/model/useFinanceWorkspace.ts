import { useCallback, useEffect, useState } from 'react';
import {
  BackupPayload,
  Expense,
  ExpenseInput,
  Gift,
  GiftInput,
  GiftReminder,
  GiftReminderInput,
  Income,
  IncomeInput,
  Loan,
  LoanInput,
  RecurringExpense,
  RecurringExpenseInput,
  UserSettings,
  UserSettingsInput,
} from '../../entities/finance';
import { type AuthUser } from '../../features/auth';
import {
  createExpense,
  deleteExpense,
  listExpenses,
  updateExpense,
  validateExpenseInput,
} from '../../features/expenses';
import {
  createGiftReminder,
  deleteGiftReminder,
  listGiftReminders,
  validateGiftReminderInput,
} from '../../features/gift-reminders';
import {
  createGift,
  deleteGift,
  listGifts,
  updateGift,
  validateGiftInput,
} from '../../features/gifts';
import {
  createIncome,
  deleteIncome,
  listIncomes,
  updateIncome,
  validateIncomeInput,
} from '../../features/incomes';
import {
  createLoan,
  deleteLoan,
  listLoans,
  updateLoan,
  validateLoanInput,
} from '../../features/loans';
import {
  createRecurringExpense,
  deleteRecurringExpense,
  listRecurringExpenses,
  updateRecurringExpense,
  validateRecurringInput,
} from '../../features/recurring-expenses';
import { fetchOrCreateUserSettings, saveUserSettings } from '../../features/settings';
import {
  DEFAULT_PAGE_SIZE,
  deleteOwnerCollection,
  getUserFriendlyErrorMessage,
  type UserSubcollection,
} from '../../shared/api/firebase';
import { getTodayISO } from '../../shared/lib/date';

const ALL_SUBCOLLECTIONS: UserSubcollection[] = [
  'expenses',
  'incomes',
  'gifts',
  'recurringExpenses',
  'giftReminders',
  'loans',
];

interface UseFinanceWorkspaceOptions {
  user: AuthUser | null;
  authReady: boolean;
  monthPrefix: string;
  onNotify: (message: string) => void;
}

/**
 * Orquesta la carga inicial, paginación y operaciones CRUD de todas las
 * colecciones de Firestore por feature, con manejo consistente de errores y estados de carga.
 */
export function useFinanceWorkspace({
  user,
  authReady,
  monthPrefix,
  onNotify,
}: UseFinanceWorkspaceOptions) {
  const [expenseLimit, setExpenseLimit] = useState<number>(DEFAULT_PAGE_SIZE);
  const [loadingData, setLoadingData] = useState(false);
  const [loadingMoreExpenses, setLoadingMoreExpenses] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [recurringExpenses, setRecurringExpenses] = useState<RecurringExpense[]>([]);
  const [giftReminders, setGiftReminders] = useState<GiftReminder[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);

  const loadAllData = useCallback(
    async (uid: string, displayName: string, currentExpenseLimit = DEFAULT_PAGE_SIZE) => {
      setLoadingData(true);
      setLoadError(null);
      try {
        const userSettings = await fetchOrCreateUserSettings(uid, displayName);
        const [expRows, incRows, giftRows, recRows, remRows, loanRows] = await Promise.all([
          listExpenses(uid, currentExpenseLimit),
          listIncomes(uid),
          listGifts(uid),
          listRecurringExpenses(uid),
          listGiftReminders(uid),
          listLoans(uid),
        ]);
        setSettings(userSettings);
        setExpenses(expRows);
        setIncomes(incRows);
        setGifts(giftRows);
        setRecurringExpenses(recRows);
        setGiftReminders(remRows);
        setLoans(loanRows);
      } catch (err) {
        setLoadError(
          getUserFriendlyErrorMessage(
            err,
            'No pudimos cargar tus datos. Revisa tu conexión e intenta nuevamente.'
          )
        );
      } finally {
        setLoadingData(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setSettings(null);
      setExpenses([]);
      setIncomes([]);
      setGifts([]);
      setRecurringExpenses([]);
      setGiftReminders([]);
      setLoans([]);
      setExpenseLimit(DEFAULT_PAGE_SIZE);
      setLoadError(null);
      return;
    }
    loadAllData(user.uid, user.displayName || user.email?.split('@')[0] || 'Mi cuenta');
  }, [authReady, user, loadAllData]);

  // ---------- Gastos ----------
  const saveExpense = async (input: ExpenseInput, editingId?: string) => {
    if (!user) return;
    if (editingId) {
      await updateExpense(user.uid, editingId, input);
      onNotify('Gasto actualizado.');
    } else {
      await createExpense(user.uid, input);
      onNotify('Gasto registrado.');
    }
    setExpenses(await listExpenses(user.uid, expenseLimit));
  };

  const removeExpense = async (expenseId: string) => {
    if (!user) return;
    try {
      await deleteExpense(user.uid, expenseId);
      setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
      onNotify('Gasto eliminado.');
    } catch (err) {
      onNotify(getUserFriendlyErrorMessage(err, 'No se pudo eliminar el gasto.'));
    }
  };

  const loadMoreExpenses = async () => {
    if (!user || loadingMoreExpenses) return;
    const nextLimit = expenseLimit + DEFAULT_PAGE_SIZE;
    setLoadingMoreExpenses(true);
    try {
      const nextRows = await listExpenses(user.uid, nextLimit);
      setExpenseLimit(nextLimit);
      setExpenses(nextRows);
    } catch (err) {
      onNotify(getUserFriendlyErrorMessage(err, 'No pudimos cargar más gastos.'));
    } finally {
      setLoadingMoreExpenses(false);
    }
  };

  // ---------- Gastos fijos ----------
  const addRecurringExpense = async (input: RecurringExpenseInput) => {
    if (!user) return;
    await createRecurringExpense(user.uid, input);
    setRecurringExpenses(await listRecurringExpenses(user.uid));
    onNotify('Gasto fijo guardado.');
  };

  const payRecurringExpense = async (rec: RecurringExpense) => {
    if (!user) return;
    try {
      await createExpense(user.uid, {
        title: rec.title,
        amount: rec.amount,
        category: rec.category,
        paymentMethod: rec.paymentMethod,
        date: getTodayISO(),
        notes: rec.notes ? `${rec.notes} (pago fijo)` : 'Pago fijo mensual',
      });
      await updateRecurringExpense(user.uid, rec.id, {
        title: rec.title,
        amount: rec.amount,
        category: rec.category,
        paymentMethod: rec.paymentMethod,
        dueDay: rec.dueDay,
        lastPaidMonth: monthPrefix,
        notes: rec.notes,
      });
      const [expRows, recRows] = await Promise.all([
        listExpenses(user.uid, expenseLimit),
        listRecurringExpenses(user.uid),
      ]);
      setExpenses(expRows);
      setRecurringExpenses(recRows);
      onNotify(`${rec.title} marcado como pagado.`);
    } catch (err) {
      onNotify(getUserFriendlyErrorMessage(err, 'No se pudo registrar el pago fijo.'));
    }
  };

  const removeRecurringExpense = async (recurringId: string) => {
    if (!user) return;
    try {
      await deleteRecurringExpense(user.uid, recurringId);
      setRecurringExpenses((prev) => prev.filter((r) => r.id !== recurringId));
      onNotify('Gasto fijo eliminado.');
    } catch (err) {
      onNotify(getUserFriendlyErrorMessage(err, 'No se pudo eliminar el gasto fijo.'));
    }
  };

  // ---------- Ingresos ----------
  const saveIncome = async (input: IncomeInput, editingId?: string) => {
    if (!user) return;
    if (editingId) {
      await updateIncome(user.uid, editingId, input);
      onNotify('Ingreso actualizado.');
    } else {
      await createIncome(user.uid, input);
      onNotify('Ingreso registrado.');
    }
    setIncomes(await listIncomes(user.uid));
  };

  const removeIncome = async (incomeId: string) => {
    if (!user) return;
    try {
      await deleteIncome(user.uid, incomeId);
      setIncomes((prev) => prev.filter((i) => i.id !== incomeId));
      onNotify('Ingreso eliminado.');
    } catch (err) {
      onNotify(getUserFriendlyErrorMessage(err, 'No se pudo eliminar el ingreso.'));
    }
  };

  // ---------- Regalos y recordatorios ----------
  const saveGift = async (input: GiftInput, editingId?: string) => {
    if (!user) return;
    if (editingId) {
      await updateGift(user.uid, editingId, input);
      onNotify('Regalo actualizado.');
    } else {
      await createGift(user.uid, input);
      onNotify('Regalo registrado.');
    }
    setGifts(await listGifts(user.uid));
  };

  const removeGift = async (giftId: string) => {
    if (!user) return;
    try {
      await deleteGift(user.uid, giftId);
      setGifts((prev) => prev.filter((g) => g.id !== giftId));
      onNotify('Regalo eliminado.');
    } catch (err) {
      onNotify(getUserFriendlyErrorMessage(err, 'No se pudo eliminar el regalo.'));
    }
  };

  const addGiftReminder = async (input: GiftReminderInput) => {
    if (!user) return;
    await createGiftReminder(user.uid, input);
    setGiftReminders(await listGiftReminders(user.uid));
    onNotify('Recordatorio guardado.');
  };

  const removeGiftReminder = async (reminderId: string) => {
    if (!user) return;
    try {
      await deleteGiftReminder(user.uid, reminderId);
      setGiftReminders((prev) => prev.filter((r) => r.id !== reminderId));
      onNotify('Recordatorio eliminado.');
    } catch (err) {
      onNotify(getUserFriendlyErrorMessage(err, 'No se pudo eliminar el recordatorio.'));
    }
  };

  const convertReminderToGift = async (giftInput: GiftInput, reminderId: string) => {
    if (!user) return;
    try {
      await createGift(user.uid, giftInput);
      await deleteGiftReminder(user.uid, reminderId);
      const [gRows, rRows] = await Promise.all([
        listGifts(user.uid),
        listGiftReminders(user.uid),
      ]);
      setGifts(gRows);
      setGiftReminders(rRows);
      onNotify('Regalo registrado desde recordatorio.');
    } catch (err) {
      onNotify(getUserFriendlyErrorMessage(err, 'No se pudo convertir el recordatorio.'));
    }
  };

  // ---------- Préstamos ----------
  const addLoan = async (input: LoanInput) => {
    if (!user) return;
    await createLoan(user.uid, input);
    setLoans(await listLoans(user.uid));
    onNotify('Préstamo registrado.');
  };

  const modifyLoan = async (loanId: string, input: LoanInput) => {
    if (!user) return;
    try {
      await updateLoan(user.uid, loanId, input);
      setLoans(await listLoans(user.uid));
      onNotify(input.status === 'pagado' ? 'Marcado como pagado.' : 'Marcado como pendiente.');
    } catch (err) {
      onNotify(getUserFriendlyErrorMessage(err, 'No se pudo actualizar el préstamo.'));
    }
  };

  const removeLoan = async (loanId: string) => {
    if (!user) return;
    try {
      await deleteLoan(user.uid, loanId);
      setLoans((prev) => prev.filter((l) => l.id !== loanId));
      onNotify('Préstamo eliminado.');
    } catch (err) {
      onNotify(getUserFriendlyErrorMessage(err, 'No se pudo eliminar el préstamo.'));
    }
  };

  // ---------- Preferencias, respaldo validado y borrado total ----------
  const persistSettings = async (input: UserSettingsInput) => {
    if (!user) return;
    await saveUserSettings(user.uid, input);
    setSettings(await fetchOrCreateUserSettings(user.uid, input.displayName));
    onNotify('Preferencias guardadas.');
  };

  const importBackup = async (backup: BackupPayload) => {
    if (!user) return;
    let imported = 0;
    let skipped = 0;

    const validExpenses = backup.expenses
      .slice(0, 100)
      .filter((item) => {
        const ok = item && typeof item.title === 'string' && typeof item.notes === 'string' && validateExpenseInput(item) === null;
        if (!ok) skipped += 1;
        return ok;
      });
    const validIncomes = backup.incomes
      .slice(0, 100)
      .filter((item) => {
        const ok = item && typeof item.source === 'string' && typeof item.notes === 'string' && validateIncomeInput(item) === null;
        if (!ok) skipped += 1;
        return ok;
      });
    const validGifts = backup.gifts
      .slice(0, 100)
      .filter((item) => {
        const ok = item && typeof item.title === 'string' && typeof item.person === 'string' && typeof item.occasion === 'string' && typeof item.notes === 'string' && validateGiftInput(item) === null;
        if (!ok) skipped += 1;
        return ok;
      });
    const validRecurring = backup.recurringExpenses
      .slice(0, 50)
      .filter((item) => {
        const ok = item && typeof item.title === 'string' && typeof item.lastPaidMonth === 'string' && typeof item.notes === 'string' && validateRecurringInput(item) === null;
        if (!ok) skipped += 1;
        return ok;
      });
    const validReminders = backup.giftReminders
      .slice(0, 50)
      .filter((item) => {
        const ok = item && typeof item.person === 'string' && typeof item.occasion === 'string' && typeof item.idea === 'string' && typeof item.notes === 'string' && validateGiftReminderInput(item) === null;
        if (!ok) skipped += 1;
        return ok;
      });
    const validLoans = backup.loans
      .slice(0, 50)
      .filter((item) => {
        const ok = item && typeof item.person === 'string' && typeof item.notes === 'string' && validateLoanInput(item) === null;
        if (!ok) skipped += 1;
        return ok;
      });

    for (const e of validExpenses) {
      await createExpense(user.uid, e);
      imported += 1;
    }
    for (const i of validIncomes) {
      await createIncome(user.uid, i);
      imported += 1;
    }
    for (const g of validGifts) {
      await createGift(user.uid, g);
      imported += 1;
    }
    for (const r of validRecurring) {
      await createRecurringExpense(user.uid, r);
      imported += 1;
    }
    for (const rem of validReminders) {
      await createGiftReminder(user.uid, rem);
      imported += 1;
    }
    for (const l of validLoans) {
      await createLoan(user.uid, l);
      imported += 1;
    }

    await loadAllData(user.uid, user.displayName || 'Mi cuenta', expenseLimit);
    onNotify(
      skipped > 0
        ? `Se importaron ${imported} registros (${skipped} omitidos por formato inválido).`
        : `Se importaron ${imported} registros.`
    );
  };

  const wipeAllData = async () => {
    if (!user) return;
    try {
      for (const sub of ALL_SUBCOLLECTIONS) {
        await deleteOwnerCollection(user.uid, sub, 500);
      }
      setExpenseLimit(DEFAULT_PAGE_SIZE);
      await loadAllData(user.uid, user.displayName || 'Mi cuenta', DEFAULT_PAGE_SIZE);
      onNotify('Todos los registros fueron eliminados.');
    } catch (err) {
      onNotify(getUserFriendlyErrorMessage(err, 'No se pudieron borrar todos los registros.'));
    }
  };

  return {
    loadingData,
    loadingMoreExpenses,
    loadError,
    expenseLimit,
    settings,
    expenses,
    incomes,
    gifts,
    recurringExpenses,
    giftReminders,
    loans,
    reloadAll: () => {
      if (user) {
        loadAllData(user.uid, user.displayName || user.email?.split('@')[0] || 'Mi cuenta');
      }
    },
    saveExpense,
    removeExpense,
    loadMoreExpenses,
    addRecurringExpense,
    payRecurringExpense,
    removeRecurringExpense,
    saveIncome,
    removeIncome,
    saveGift,
    removeGift,
    addGiftReminder,
    removeGiftReminder,
    convertReminderToGift,
    addLoan,
    modifyLoan,
    removeLoan,
    persistSettings,
    importBackup,
    wipeAllData,
  };
}
