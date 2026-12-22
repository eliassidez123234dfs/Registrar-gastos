import {
  FIELD_LIMITS,
  SavingsAccount,
  SavingsAccountInput,
  SavingsMovement,
  SavingsMovementInput,
} from '../../entities/finance';
import {
  createOwnerDoc,
  deleteOwnerDoc,
  listOwnerDocs,
  sanitizeText,
  updateOwnerDoc,
} from '../../shared/api/firebase';
import { roundMoney } from '../../shared/lib/number';

function toSavingsAccountPayload(input: SavingsAccountInput) {
  const isEntity = input.kind === 'entidad';
  return {
    name: sanitizeText(input.name, FIELD_LIMITS.savingsNameMax),
    kind: input.kind,
    institution: isEntity ? sanitizeText(input.institution, FIELD_LIMITS.institutionMax) : '',
    balance: roundMoney(Math.max(0, input.balance)),
    goalAmount: roundMoney(Math.max(0, input.goalAmount)),
    annualRate: isEntity
      ? roundMoney(Math.min(FIELD_LIMITS.annualRateMax, Math.max(0, input.annualRate)))
      : 0,
    applies4x1000: isEntity ? Boolean(input.applies4x1000) : false,
    notes: sanitizeText(input.notes, FIELD_LIMITS.notesMax),
  };
}

function toSavingsMovementPayload(input: SavingsMovementInput) {
  return {
    accountId: input.accountId,
    accountName: sanitizeText(input.accountName, FIELD_LIMITS.savingsNameMax),
    accountKind: input.accountKind,
    type: input.type,
    amount: roundMoney(input.amount),
    taxAmount: input.type === 'retiro' ? roundMoney(Math.max(0, input.taxAmount)) : 0,
    date: input.date,
    notes: sanitizeText(input.notes, FIELD_LIMITS.notesMax),
  };
}

/** Lista las cuentas de ahorro (entidades y físico) ordenadas por saldo descendente. */
export async function listSavingsAccounts(userId: string): Promise<SavingsAccount[]> {
  const rows = await listOwnerDocs<SavingsAccount>(userId, 'savingsAccounts', 100);
  return rows.sort((a, b) => b.balance - a.balance);
}

export async function createSavingsAccount(
  userId: string,
  input: SavingsAccountInput
): Promise<string> {
  return createOwnerDoc(userId, 'savingsAccounts', toSavingsAccountPayload(input));
}

export async function updateSavingsAccount(
  userId: string,
  accountId: string,
  input: SavingsAccountInput
): Promise<void> {
  return updateOwnerDoc(userId, 'savingsAccounts', accountId, toSavingsAccountPayload(input));
}

export async function deleteSavingsAccount(userId: string, accountId: string): Promise<void> {
  return deleteOwnerDoc(userId, 'savingsAccounts', accountId);
}

/** Lista el historial de movimientos de ahorro ordenado por fecha descendente. */
export async function listSavingsMovements(
  userId: string,
  maxItems = 200
): Promise<SavingsMovement[]> {
  const rows = await listOwnerDocs<SavingsMovement>(userId, 'savingsMovements', maxItems);
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

export async function createSavingsMovement(
  userId: string,
  input: SavingsMovementInput
): Promise<string> {
  return createOwnerDoc(userId, 'savingsMovements', toSavingsMovementPayload(input));
}

export async function deleteSavingsMovement(userId: string, movementId: string): Promise<void> {
  return deleteOwnerDoc(userId, 'savingsMovements', movementId);
}
