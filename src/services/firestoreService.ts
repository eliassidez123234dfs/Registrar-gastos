import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BackupPayload,
  Expense,
  ExpenseInput,
  FIELD_LIMITS,
  FortnightSlot,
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
} from '../types/finance';
import { getFortnightSlotFromDate, isWeekdayISO, roundMoney } from '../utils/finance';

export const DEFAULT_PAGE_SIZE = 200;

/**
 * Obtiene el documento de preferencias del usuario o lo crea con valores seguros por defecto.
 */
export async function fetchOrCreateUserSettings(
  userId: string,
  fallbackDisplayName: string
): Promise<UserSettings> {
  const path = `users/${userId}`;
  const docRef = doc(db, 'users', userId);

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as UserSettings;
    }

    const cleanName = fallbackDisplayName.trim().slice(0, FIELD_LIMITS.displayNameMax) || 'Mi cuenta';
    await setDoc(docRef, {
      userId,
      displayName: cleanName,
      currency: 'MXN',
      weeklyBudget: 0,
      fortnightlyTarget: 0,
      customCategories: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const createdSnap = await getDoc(docRef);
    return createdSnap.data() as UserSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Actualiza preferencias, metas de presupuesto y categorías personalizadas del usuario.
 */
export async function saveUserSettings(
  userId: string,
  input: UserSettingsInput
): Promise<void> {
  const path = `users/${userId}`;
  const docRef = doc(db, 'users', userId);
  const payload: Record<string, unknown> = {
    displayName: input.displayName.trim().slice(0, FIELD_LIMITS.displayNameMax),
    currency: input.currency,
    weeklyBudget: roundMoney(Math.max(0, input.weeklyBudget)),
    fortnightlyTarget: roundMoney(Math.max(0, input.fortnightlyTarget)),
    updatedAt: serverTimestamp(),
  };

  if (input.customCategories !== undefined) {
    payload.customCategories = input.customCategories
      .map((c) => c.trim().slice(0, FIELD_LIMITS.categoryMax))
      .filter(Boolean)
      .slice(0, FIELD_LIMITS.customCategoriesMax);
  }

  try {
    await updateDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Gastos ----------

/** Lista los gastos del usuario con un límite configurable para paginación bajo demanda. */
export async function listExpenses(
  userId: string,
  maxItems: number = DEFAULT_PAGE_SIZE
): Promise<Expense[]> {
  const path = `users/${userId}/expenses`;
  try {
    const q = query(
      collection(db, 'users', userId, 'expenses'),
      where('userId', '==', userId),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Expense, 'id'>) }))
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createExpense(userId: string, input: ExpenseInput): Promise<string> {
  const path = `users/${userId}/expenses`;
  try {
    const ref = await addDoc(collection(db, 'users', userId, 'expenses'), {
      userId,
      title: input.title.trim().slice(0, FIELD_LIMITS.titleMax),
      amount: roundMoney(input.amount),
      category: input.category.trim().slice(0, FIELD_LIMITS.categoryMax),
      paymentMethod: input.paymentMethod,
      date: input.date,
      isWeekday: isWeekdayISO(input.date),
      notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpense(
  userId: string,
  expenseId: string,
  input: ExpenseInput
): Promise<void> {
  const path = `users/${userId}/expenses/${expenseId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'expenses', expenseId), {
      title: input.title.trim().slice(0, FIELD_LIMITS.titleMax),
      amount: roundMoney(input.amount),
      category: input.category.trim().slice(0, FIELD_LIMITS.categoryMax),
      paymentMethod: input.paymentMethod,
      date: input.date,
      isWeekday: isWeekdayISO(input.date),
      notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpense(userId: string, expenseId: string): Promise<void> {
  const path = `users/${userId}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Ingresos ----------

/** Lista los ingresos quincenales, mensuales y extra del usuario. */
export async function listIncomes(
  userId: string,
  maxItems: number = DEFAULT_PAGE_SIZE
): Promise<Income[]> {
  const path = `users/${userId}/incomes`;
  try {
    const q = query(
      collection(db, 'users', userId, 'incomes'),
      where('userId', '==', userId),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Income, 'id'>) }))
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createIncome(userId: string, input: IncomeInput): Promise<string> {
  const path = `users/${userId}/incomes`;
  const resolvedSlot: FortnightSlot =
    input.frequency === 'quincenal'
      ? input.fortnightSlot === 1 || input.fortnightSlot === 2
        ? input.fortnightSlot
        : getFortnightSlotFromDate(input.date)
      : 0;
  try {
    const ref = await addDoc(collection(db, 'users', userId, 'incomes'), {
      userId,
      source: input.source.trim().slice(0, FIELD_LIMITS.sourceMax),
      amount: roundMoney(input.amount),
      frequency: input.frequency,
      fortnightSlot: resolvedSlot,
      date: input.date,
      notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateIncome(
  userId: string,
  incomeId: string,
  input: IncomeInput
): Promise<void> {
  const path = `users/${userId}/incomes/${incomeId}`;
  const resolvedSlot: FortnightSlot =
    input.frequency === 'quincenal'
      ? input.fortnightSlot === 1 || input.fortnightSlot === 2
        ? input.fortnightSlot
        : getFortnightSlotFromDate(input.date)
      : 0;
  try {
    await updateDoc(doc(db, 'users', userId, 'incomes', incomeId), {
      source: input.source.trim().slice(0, FIELD_LIMITS.sourceMax),
      amount: roundMoney(input.amount),
      frequency: input.frequency,
      fortnightSlot: resolvedSlot,
      date: input.date,
      notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteIncome(userId: string, incomeId: string): Promise<void> {
  const path = `users/${userId}/incomes/${incomeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'incomes', incomeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Regalos ----------

/** Lista los regalos recibidos y entregados del usuario. */
export async function listGifts(
  userId: string,
  maxItems: number = DEFAULT_PAGE_SIZE
): Promise<Gift[]> {
  const path = `users/${userId}/gifts`;
  try {
    const q = query(
      collection(db, 'users', userId, 'gifts'),
      where('userId', '==', userId),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Gift, 'id'>) }))
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createGift(userId: string, input: GiftInput): Promise<string> {
  const path = `users/${userId}/gifts`;
  try {
    const ref = await addDoc(collection(db, 'users', userId, 'gifts'), {
      userId,
      direction: input.direction,
      person: input.person.trim().slice(0, FIELD_LIMITS.personMax),
      occasion: input.occasion.trim().slice(0, FIELD_LIMITS.occasionMax),
      kind: input.kind,
      title: input.title.trim().slice(0, FIELD_LIMITS.giftTitleMax),
      estimatedValue: roundMoney(Math.max(0, input.estimatedValue)),
      includeInCashflow: input.includeInCashflow,
      date: input.date,
      notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGift(
  userId: string,
  giftId: string,
  input: GiftInput
): Promise<void> {
  const path = `users/${userId}/gifts/${giftId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'gifts', giftId), {
      direction: input.direction,
      person: input.person.trim().slice(0, FIELD_LIMITS.personMax),
      occasion: input.occasion.trim().slice(0, FIELD_LIMITS.occasionMax),
      kind: input.kind,
      title: input.title.trim().slice(0, FIELD_LIMITS.giftTitleMax),
      estimatedValue: roundMoney(Math.max(0, input.estimatedValue)),
      includeInCashflow: input.includeInCashflow,
      date: input.date,
      notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGift(userId: string, giftId: string): Promise<void> {
  const path = `users/${userId}/gifts/${giftId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'gifts', giftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Gastos fijos y recurrentes (RF-11) ----------

/** Lista los gastos fijos mensuales configurados por el usuario. */
export async function listRecurringExpenses(userId: string): Promise<RecurringExpense[]> {
  const path = `users/${userId}/recurringExpenses`;
  try {
    const q = query(
      collection(db, 'users', userId, 'recurringExpenses'),
      where('userId', '==', userId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<RecurringExpense, 'id'>) }))
      .sort((a, b) => a.dueDay - b.dueDay);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createRecurringExpense(
  userId: string,
  input: RecurringExpenseInput
): Promise<string> {
  const path = `users/${userId}/recurringExpenses`;
  try {
    const ref = await addDoc(collection(db, 'users', userId, 'recurringExpenses'), {
      userId,
      title: input.title.trim().slice(0, FIELD_LIMITS.titleMax),
      amount: roundMoney(input.amount),
      category: input.category.trim().slice(0, FIELD_LIMITS.categoryMax),
      paymentMethod: input.paymentMethod,
      dueDay: Math.min(31, Math.max(1, Math.round(input.dueDay))),
      lastPaidMonth: input.lastPaidMonth,
      notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRecurringExpense(
  userId: string,
  recurringId: string,
  input: RecurringExpenseInput
): Promise<void> {
  const path = `users/${userId}/recurringExpenses/${recurringId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'recurringExpenses', recurringId), {
      title: input.title.trim().slice(0, FIELD_LIMITS.titleMax),
      amount: roundMoney(input.amount),
      category: input.category.trim().slice(0, FIELD_LIMITS.categoryMax),
      paymentMethod: input.paymentMethod,
      dueDay: Math.min(31, Math.max(1, Math.round(input.dueDay))),
      lastPaidMonth: input.lastPaidMonth,
      notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRecurringExpense(userId: string, recurringId: string): Promise<void> {
  const path = `users/${userId}/recurringExpenses/${recurringId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'recurringExpenses', recurringId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Recordatorios de regalos (RF-14) ----------

/** Lista los recordatorios y wishlist de regalos próximos del usuario. */
export async function listGiftReminders(userId: string): Promise<GiftReminder[]> {
  const path = `users/${userId}/giftReminders`;
  try {
    const q = query(
      collection(db, 'users', userId, 'giftReminders'),
      where('userId', '==', userId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<GiftReminder, 'id'>) }))
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createGiftReminder(
  userId: string,
  input: GiftReminderInput
): Promise<string> {
  const path = `users/${userId}/giftReminders`;
  try {
    const ref = await addDoc(collection(db, 'users', userId, 'giftReminders'), {
      userId,
      person: input.person.trim().slice(0, FIELD_LIMITS.personMax),
      occasion: input.occasion.trim().slice(0, FIELD_LIMITS.occasionMax),
      eventDate: input.eventDate,
      idea: input.idea.trim().slice(0, FIELD_LIMITS.ideaMax),
      plannedBudget: roundMoney(Math.max(0, input.plannedBudget)),
      notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteGiftReminder(userId: string, reminderId: string): Promise<void> {
  const path = `users/${userId}/giftReminders/${reminderId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'giftReminders', reminderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Préstamos rápidos (RF-15) ----------

/** Lista los préstamos rápidos (me deben / debo) del usuario. */
export async function listLoans(userId: string): Promise<Loan[]> {
  const path = `users/${userId}/loans`;
  try {
    const q = query(
      collection(db, 'users', userId, 'loans'),
      where('userId', '==', userId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Loan, 'id'>) }))
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createLoan(userId: string, input: LoanInput): Promise<string> {
  const path = `users/${userId}/loans`;
  try {
    const ref = await addDoc(collection(db, 'users', userId, 'loans'), {
      userId,
      direction: input.direction,
      person: input.person.trim().slice(0, FIELD_LIMITS.personMax),
      amount: roundMoney(input.amount),
      date: input.date,
      status: input.status,
      notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLoan(
  userId: string,
  loanId: string,
  input: LoanInput
): Promise<void> {
  const path = `users/${userId}/loans/${loanId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'loans', loanId), {
      direction: input.direction,
      person: input.person.trim().slice(0, FIELD_LIMITS.personMax),
      amount: roundMoney(input.amount),
      date: input.date,
      status: input.status,
      notes: input.notes.trim().slice(0, FIELD_LIMITS.notesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLoan(userId: string, loanId: string): Promise<void> {
  const path = `users/${userId}/loans/${loanId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'loans', loanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Respaldo / Importación (RF-16) y Borrado Total (RNF-12) ----------

/**
 * Importa registros desde un respaldo JSON previamente exportado por Claro.
 * Limita la cantidad por colección para proteger la cuota de escrituras.
 */
export async function importBackupData(
  userId: string,
  backup: BackupPayload
): Promise<number> {
  let count = 0;
  const expenses = Array.isArray(backup.expenses) ? backup.expenses.slice(0, 100) : [];
  const incomes = Array.isArray(backup.incomes) ? backup.incomes.slice(0, 100) : [];
  const gifts = Array.isArray(backup.gifts) ? backup.gifts.slice(0, 100) : [];
  const recurring = Array.isArray(backup.recurringExpenses)
    ? backup.recurringExpenses.slice(0, 50)
    : [];
  const reminders = Array.isArray(backup.giftReminders)
    ? backup.giftReminders.slice(0, 50)
    : [];
  const loans = Array.isArray(backup.loans) ? backup.loans.slice(0, 50) : [];

  for (const e of expenses) {
    await createExpense(userId, e);
    count += 1;
  }
  for (const i of incomes) {
    await createIncome(userId, i);
    count += 1;
  }
  for (const g of gifts) {
    await createGift(userId, g);
    count += 1;
  }
  for (const r of recurring) {
    await createRecurringExpense(userId, r);
    count += 1;
  }
  for (const rem of reminders) {
    await createGiftReminder(userId, rem);
    count += 1;
  }
  for (const l of loans) {
    await createLoan(userId, l);
    count += 1;
  }

  return count;
}

/**
 * Elimina todos los registros de las subcolecciones del usuario y reinicia sus metas.
 */
export async function deleteAllUserData(userId: string): Promise<void> {
  const subcollections = [
    'expenses',
    'incomes',
    'gifts',
    'recurringExpenses',
    'giftReminders',
    'loans',
  ] as const;

  for (const sub of subcollections) {
    const path = `users/${userId}/${sub}`;
    try {
      const q = query(collection(db, 'users', userId, sub), where('userId', '==', userId), limit(500));
      const snap = await getDocs(q);
      for (const docSnap of snap.docs) {
        await deleteDoc(docSnap.ref);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}
