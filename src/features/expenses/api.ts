import { Expense, ExpenseInput, FIELD_LIMITS } from '../../entities/finance';
import {
  createOwnerDoc,
  DEFAULT_PAGE_SIZE,
  deleteOwnerDoc,
  listOwnerDocs,
  sanitizeText,
  updateOwnerDoc,
} from '../../shared/api/firebase';
import { isWeekdayISO } from '../../shared/lib/date';
import { roundMoney } from '../../shared/lib/number';

function toExpensePayload(input: ExpenseInput) {
  return {
    title: sanitizeText(input.title, FIELD_LIMITS.titleMax),
    amount: roundMoney(input.amount),
    category: sanitizeText(input.category, FIELD_LIMITS.categoryMax),
    paymentMethod: input.paymentMethod,
    date: input.date,
    isWeekday: isWeekdayISO(input.date),
    notes: sanitizeText(input.notes, FIELD_LIMITS.notesMax),
  };
}

/** Lista los gastos del usuario ordenados de más reciente a más antiguo. */
export async function listExpenses(
  userId: string,
  maxItems: number = DEFAULT_PAGE_SIZE
): Promise<Expense[]> {
  const rows = await listOwnerDocs<Expense>(userId, 'expenses', maxItems);
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

export async function createExpense(userId: string, input: ExpenseInput): Promise<string> {
  return createOwnerDoc(userId, 'expenses', toExpensePayload(input));
}

export async function updateExpense(
  userId: string,
  expenseId: string,
  input: ExpenseInput
): Promise<void> {
  return updateOwnerDoc(userId, 'expenses', expenseId, toExpensePayload(input));
}

export async function deleteExpense(userId: string, expenseId: string): Promise<void> {
  return deleteOwnerDoc(userId, 'expenses', expenseId);
}
