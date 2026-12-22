import { FIELD_LIMITS, RecurringExpense, RecurringExpenseInput } from '../../entities/finance';
import {
  createOwnerDoc,
  deleteOwnerDoc,
  listOwnerDocs,
  sanitizeText,
  updateOwnerDoc,
} from '../../shared/api/firebase';
import { roundMoney } from '../../shared/lib/number';

function toRecurringPayload(input: RecurringExpenseInput) {
  return {
    title: sanitizeText(input.title, FIELD_LIMITS.titleMax),
    amount: roundMoney(input.amount),
    category: sanitizeText(input.category, FIELD_LIMITS.categoryMax),
    paymentMethod: input.paymentMethod,
    dueDay: Math.min(31, Math.max(1, Math.round(input.dueDay))),
    lastPaidMonth: input.lastPaidMonth,
    notes: sanitizeText(input.notes, FIELD_LIMITS.notesMax),
  };
}

/** Lista los gastos fijos mensuales ordenados por día de vencimiento. */
export async function listRecurringExpenses(userId: string): Promise<RecurringExpense[]> {
  const rows = await listOwnerDocs<RecurringExpense>(userId, 'recurringExpenses', 100);
  return rows.sort((a, b) => a.dueDay - b.dueDay);
}

export async function createRecurringExpense(
  userId: string,
  input: RecurringExpenseInput
): Promise<string> {
  return createOwnerDoc(userId, 'recurringExpenses', toRecurringPayload(input));
}

export async function updateRecurringExpense(
  userId: string,
  recurringId: string,
  input: RecurringExpenseInput
): Promise<void> {
  return updateOwnerDoc(userId, 'recurringExpenses', recurringId, toRecurringPayload(input));
}

export async function deleteRecurringExpense(userId: string, recurringId: string): Promise<void> {
  return deleteOwnerDoc(userId, 'recurringExpenses', recurringId);
}
