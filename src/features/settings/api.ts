import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { FIELD_LIMITS, UserSettings, UserSettingsInput } from '../../entities/finance';
import { db, handleFirestoreError, OperationType, sanitizeText } from '../../shared/api/firebase';
import { roundMoney } from '../../shared/lib/number';

/**
 * Obtiene las preferencias del usuario o las crea con valores seguros por defecto.
 * Separa los errores de lectura (`GET`) de los de escritura (`CREATE`) para diagnóstico exacto.
 */
export async function fetchOrCreateUserSettings(
  userId: string,
  fallbackDisplayName: string
): Promise<UserSettings> {
  const path = `users/${userId}`;
  const docRef = doc(db, 'users', userId);

  let exists = false;
  let existingData: UserSettings | undefined;
  try {
    const snap = await getDoc(docRef);
    exists = snap.exists();
    if (exists) {
      existingData = snap.data() as UserSettings;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (exists && existingData) {
    return existingData;
  }

  try {
    const cleanName = sanitizeText(fallbackDisplayName, FIELD_LIMITS.displayNameMax) || 'Mi cuenta';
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
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/** Actualiza preferencias, metas de presupuesto y categorías personalizadas del usuario. */
export async function saveUserSettings(
  userId: string,
  input: UserSettingsInput
): Promise<void> {
  const path = `users/${userId}`;
  const docRef = doc(db, 'users', userId);
  const payload: Record<string, unknown> = {
    displayName: sanitizeText(input.displayName, FIELD_LIMITS.displayNameMax),
    currency: input.currency,
    weeklyBudget: roundMoney(Math.max(0, input.weeklyBudget)),
    fortnightlyTarget: roundMoney(Math.max(0, input.fortnightlyTarget)),
    updatedAt: serverTimestamp(),
  };

  if (input.customCategories !== undefined) {
    payload.customCategories = input.customCategories
      .map((c) => sanitizeText(c, FIELD_LIMITS.categoryMax))
      .filter(Boolean)
      .slice(0, FIELD_LIMITS.customCategoriesMax);
  }

  try {
    await updateDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
