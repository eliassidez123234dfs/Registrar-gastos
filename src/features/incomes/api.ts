import {
  FIELD_LIMITS,
  Income,
  IncomeInput,
  resolveFortnightSlot,
} from '../../entities/finance';
import {
  createOwnerDoc,
  DEFAULT_PAGE_SIZE,
  deleteOwnerDoc,
  listOwnerDocs,
  sanitizeText,
  updateOwnerDoc,
} from '../../shared/api/firebase';
import { roundMoney } from '../../shared/lib/number';

function toIncomePayload(input: IncomeInput) {
  return {
    source: sanitizeText(input.source, FIELD_LIMITS.sourceMax),
    amount: roundMoney(input.amount),
    frequency: input.frequency,
    fortnightSlot: resolveFortnightSlot(input.frequency, input.fortnightSlot, input.date),
    date: input.date,
    notes: sanitizeText(input.notes, FIELD_LIMITS.notesMax),
  };
}

/** Lista los ingresos del usuario ordenados por fecha descendente. */
export async function listIncomes(
  userId: string,
  maxItems: number = DEFAULT_PAGE_SIZE
): Promise<Income[]> {
  const rows = await listOwnerDocs<Income>(userId, 'incomes', maxItems);
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

export async function createIncome(userId: string, input: IncomeInput): Promise<string> {
  return createOwnerDoc(userId, 'incomes', toIncomePayload(input));
}

export async function updateIncome(
  userId: string,
  incomeId: string,
  input: IncomeInput
): Promise<void> {
  return updateOwnerDoc(userId, 'incomes', incomeId, toIncomePayload(input));
}

export async function deleteIncome(userId: string, incomeId: string): Promise<void> {
  return deleteOwnerDoc(userId, 'incomes', incomeId);
}
