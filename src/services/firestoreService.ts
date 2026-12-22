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
  Expense,
  ExpenseInput,
  FortnightSlot,
  Gift,
  GiftInput,
  Income,
  IncomeInput,
  UserSettings,
  UserSettingsInput,
} from '../types/finance';
import { getFortnightSlotFromDate, isWeekdayISO, roundMoney } from '../utils/finance';

const MAX_RECORDS = 200;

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

    const cleanName = fallbackDisplayName.trim().slice(0, 80) || 'Mi cuenta';
    await setDoc(docRef, {
      userId,
      displayName: cleanName,
      currency: 'MXN',
      weeklyBudget: 0,
      fortnightlyTarget: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const createdSnap = await getDoc(docRef);
    return createdSnap.data() as UserSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserSettings(
  userId: string,
  input: UserSettingsInput
): Promise<void> {
  const path = `users/${userId}`;
  const docRef = doc(db, 'users', userId);
  try {
    await updateDoc(docRef, {
      displayName: input.displayName.trim().slice(0, 80),
      currency: input.currency,
      weeklyBudget: roundMoney(Math.max(0, input.weeklyBudget)),
      fortnightlyTarget: roundMoney(Math.max(0, input.fortnightlyTarget)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Expenses ----------
export async function listExpenses(userId: string): Promise<Expense[]> {
  const path = `users/${userId}/expenses`;
  try {
    const q = query(
      collection(db, 'users', userId, 'expenses'),
      where('userId', '==', userId),
      limit(MAX_RECORDS)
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
    const payload = {
      userId,
      title: input.title.trim().slice(0, 80),
      amount: roundMoney(input.amount),
      category: input.category,
      paymentMethod: input.paymentMethod,
      date: input.date,
      isWeekday: isWeekdayISO(input.date),
      notes: input.notes.trim().slice(0, 280),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', userId, 'expenses'), payload);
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
      title: input.title.trim().slice(0, 80),
      amount: roundMoney(input.amount),
      category: input.category,
      paymentMethod: input.paymentMethod,
      date: input.date,
      isWeekday: isWeekdayISO(input.date),
      notes: input.notes.trim().slice(0, 280),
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

// ---------- Incomes ----------
export async function listIncomes(userId: string): Promise<Income[]> {
  const path = `users/${userId}/incomes`;
  try {
    const q = query(
      collection(db, 'users', userId, 'incomes'),
      where('userId', '==', userId),
      limit(MAX_RECORDS)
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
    const payload = {
      userId,
      source: input.source.trim().slice(0, 80),
      amount: roundMoney(input.amount),
      frequency: input.frequency,
      fortnightSlot: resolvedSlot,
      date: input.date,
      notes: input.notes.trim().slice(0, 280),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', userId, 'incomes'), payload);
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
      source: input.source.trim().slice(0, 80),
      amount: roundMoney(input.amount),
      frequency: input.frequency,
      fortnightSlot: resolvedSlot,
      date: input.date,
      notes: input.notes.trim().slice(0, 280),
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

// ---------- Gifts ----------
export async function listGifts(userId: string): Promise<Gift[]> {
  const path = `users/${userId}/gifts`;
  try {
    const q = query(
      collection(db, 'users', userId, 'gifts'),
      where('userId', '==', userId),
      limit(MAX_RECORDS)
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
    const payload = {
      userId,
      direction: input.direction,
      person: input.person.trim().slice(0, 80),
      occasion: input.occasion.trim().slice(0, 60),
      kind: input.kind,
      title: input.title.trim().slice(0, 100),
      estimatedValue: roundMoney(Math.max(0, input.estimatedValue)),
      includeInCashflow: input.includeInCashflow,
      date: input.date,
      notes: input.notes.trim().slice(0, 280),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'users', userId, 'gifts'), payload);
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
      person: input.person.trim().slice(0, 80),
      occasion: input.occasion.trim().slice(0, 60),
      kind: input.kind,
      title: input.title.trim().slice(0, 100),
      estimatedValue: roundMoney(Math.max(0, input.estimatedValue)),
      includeInCashflow: input.includeInCashflow,
      date: input.date,
      notes: input.notes.trim().slice(0, 280),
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
