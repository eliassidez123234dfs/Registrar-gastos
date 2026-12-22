interface ToastProps {
  message: string | null;
}

/** Aviso temporal flotante accesible en la parte inferior de la pantalla. */
export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-sm font-medium shadow-lg whitespace-nowrap"
    >
      {message}
    </div>
  );
}
