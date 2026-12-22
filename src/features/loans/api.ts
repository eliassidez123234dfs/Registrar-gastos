import { FIELD_LIMITS, Loan, LoanInput } from '../../entities/finance';
import {
  createOwnerDoc,
  deleteOwnerDoc,
  listOwnerDocs,
  sanitizeText,
  updateOwnerDoc,
} from '../../shared/api/firebase';
import { roundMoney } from '../../shared/lib/number';

function toLoanPayload(input: LoanInput) {
  return {
    direction: input.direction,
    person: sanitizeText(input.person, FIELD_LIMITS.personMax),
    amount: roundMoney(input.amount),
    date: input.date,
    status: input.status,
    notes: sanitizeText(input.notes, FIELD_LIMITS.notesMax),
  };
}

/** Lista los préstamos rápidos ordenados por fecha descendente. */
export async function listLoans(userId: string): Promise<Loan[]> {
  const rows = await listOwnerDocs<Loan>(userId, 'loans', 100);
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

export async function createLoan(userId: string, input: LoanInput): Promise<string> {
  return createOwnerDoc(userId, 'loans', toLoanPayload(input));
}

export async function updateLoan(
  userId: string,
  loanId: string,
  input: LoanInput
): Promise<void> {
  return updateOwnerDoc(userId, 'loans', loanId, toLoanPayload(input));
}

export async function deleteLoan(userId: string, loanId: string): Promise<void> {
  return deleteOwnerDoc(userId, 'loans', loanId);
}
