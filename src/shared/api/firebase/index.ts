export { auth, db, googleProvider, testConnection } from './client';
export {
  getUserFriendlyErrorMessage,
  handleFirestoreError,
  OperationType,
  type FirestoreErrorInfo,
} from './errors';
export {
  createOwnerDoc,
  DEFAULT_PAGE_SIZE,
  deleteOwnerCollection,
  deleteOwnerDoc,
  listOwnerDocs,
  sanitizeText,
  updateOwnerDoc,
  type UserSubcollection,
} from './firestore-helpers';
