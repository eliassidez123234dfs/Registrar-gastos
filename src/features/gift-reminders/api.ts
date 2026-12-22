import { FIELD_LIMITS, GiftReminder, GiftReminderInput } from '../../entities/finance';
import {
  createOwnerDoc,
  deleteOwnerDoc,
  listOwnerDocs,
  sanitizeText,
} from '../../shared/api/firebase';
import { roundMoney } from '../../shared/lib/number';

/** Lista los recordatorios y wishlist de regalos próximos ordenados por fecha. */
export async function listGiftReminders(userId: string): Promise<GiftReminder[]> {
  const rows = await listOwnerDocs<GiftReminder>(userId, 'giftReminders', 100);
  return rows.sort((a, b) => a.eventDate.localeCompare(b.eventDate));
}

export async function createGiftReminder(
  userId: string,
  input: GiftReminderInput
): Promise<string> {
  return createOwnerDoc(userId, 'giftReminders', {
    person: sanitizeText(input.person, FIELD_LIMITS.personMax),
    occasion: sanitizeText(input.occasion, FIELD_LIMITS.occasionMax),
    eventDate: input.eventDate,
    idea: sanitizeText(input.idea, FIELD_LIMITS.ideaMax),
    plannedBudget: roundMoney(Math.max(0, input.plannedBudget)),
    notes: sanitizeText(input.notes, FIELD_LIMITS.notesMax),
  });
}

export async function deleteGiftReminder(userId: string, reminderId: string): Promise<void> {
  return deleteOwnerDoc(userId, 'giftReminders', reminderId);
}
