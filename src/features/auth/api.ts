import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../../shared/api/firebase';

export type AuthUser = User;

/** Suscribe a los cambios de sesión autenticada en Firebase Auth. */
export function subscribeToAuthChanges(callback: (user: AuthUser | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

/** Inicia sesión mediante ventana emergente de Google. */
export async function signInWithGoogle(): Promise<void> {
  await signInWithPopup(auth, googleProvider);
}

/** Cierra la sesión actual de Firebase Auth. */
export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

/** Traduce errores frecuentes de Firebase Auth a mensajes claros en español. */
export function getAuthErrorMessage(err: unknown): string {
  const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
  if (code === 'auth/popup-closed-by-user') {
    return 'Se cerró la ventana de acceso antes de terminar.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Permite las ventanas emergentes en tu navegador para continuar.';
  }
  return 'No se pudo iniciar sesión con Google. Intenta de nuevo.';
}
