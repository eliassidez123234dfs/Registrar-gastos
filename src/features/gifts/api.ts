import { FIELD_LIMITS, Gift, GiftInput } from '../../entities/finance';
import {
  createOwnerDoc,
  DEFAULT_PAGE_SIZE,
  deleteOwnerDoc,
  listOwnerDocs,
  sanitizeText,
  updateOwnerDoc,
} from '../../shared/api/firebase';
import { roundMoney } from '../../shared/lib/number';

function toGiftPayload(input: GiftInput) {
  return {
    direction: input.direction,
    person: sanitizeText(input.person, FIELD_LIMITS.personMax),
    occasion: sanitizeText(input.occasion, FIELD_LIMITS.occasionMax),
    kind: input.kind,
    title: sanitizeText(input.title, FIELD_LIMITS.giftTitleMax),
    estimatedValue: roundMoney(Math.max(0, input.estimatedValue)),
    includeInCashflow: input.includeInCashflow,
    date: input.date,
    notes: sanitizeText(input.notes, FIELD_LIMITS.notesMax),
  };
}

/** Lista los regalos recibidos y dados ordenados por fecha descendente. */
export async function listGifts(
  userId: string,
  maxItems: number = DEFAULT_PAGE_SIZE
): Promise<Gift[]> {
  const rows = await listOwnerDocs<Gift>(userId, 'gifts', maxItems);
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

export async function createGift(userId: string, input: GiftInput): Promise<string> {
  return createOwnerDoc(userId, 'gifts', toGiftPayload(input));
}

export async function updateGift(
  userId: string,
  giftId: string,
  input: GiftInput
): Promise<void> {
  return updateOwnerDoc(userId, 'gifts', giftId, toGiftPayload(input));
}

export async function deleteGift(userId: string, giftId: string): Promise<void> {
  return deleteOwnerDoc(userId, 'gifts', giftId);
}
