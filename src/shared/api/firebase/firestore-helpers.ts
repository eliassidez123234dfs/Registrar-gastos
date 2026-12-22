import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './client';
import { handleFirestoreError, OperationType } from './errors';

export const DEFAULT_PAGE_SIZE = 200;

export type UserSubcollection =
  | 'expenses'
  | 'incomes'
  | 'gifts'
  | 'recurringExpenses'
  | 'giftReminders'
  | 'loans'
  | 'savingsAccounts'
  | 'savingsMovements';

/** Limpia espacios y recorta al límite máximo permitido por las reglas. */
export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

/** Lista documentos de una subcolección filtrando estrictamente por propietario (`userId`). */
export async function listOwnerDocs<T extends { id: string }>(
  userId: string,
  subcollection: UserSubcollection,
  maxItems: number = DEFAULT_PAGE_SIZE
): Promise<T[]> {
  const path = `users/${userId}/${subcollection}`;
  try {
    const q = query(
      collection(db, 'users', userId, subcollection),
      where('userId', '==', userId),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) })) as T[];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/** Crea un documento dentro de una subcolección del propietario con timestamps de servidor. */
export async function createOwnerDoc(
  userId: string,
  subcollection: UserSubcollection,
  data: DocumentData
): Promise<string> {
  const path = `users/${userId}/${subcollection}`;
  try {
    const ref = await addDoc(collection(db, 'users', userId, subcollection), {
      userId,
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/** Actualiza los campos permitidos de un documento del propietario. */
export async function updateOwnerDoc(
  userId: string,
  subcollection: UserSubcollection,
  docId: string,
  data: DocumentData
): Promise<void> {
  const path = `users/${userId}/${subcollection}/${docId}`;
  try {
    await updateDoc(doc(db, 'users', userId, subcollection, docId), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/** Elimina un documento dentro de una subcolección del propietario. */
export async function deleteOwnerDoc(
  userId: string,
  subcollection: UserSubcollection,
  docId: string
): Promise<void> {
  const path = `users/${userId}/${subcollection}/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, subcollection, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/** Elimina todos los documentos (hasta 500 por lote) de una subcolección del propietario. */
export async function deleteOwnerCollection(
  userId: string,
  subcollection: UserSubcollection,
  maxBatch: number = 500
): Promise<number> {
  const path = `users/${userId}/${subcollection}`;
  try {
    const q = query(
      collection(db, 'users', userId, subcollection),
      where('userId', '==', userId),
      limit(maxBatch)
    );
    const snap = await getDocs(q);
    for (const docSnap of snap.docs) {
      await deleteDoc(docSnap.ref);
    }
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
