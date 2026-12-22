import { useState } from 'react';
import { Trash2 } from 'lucide-react';

interface ConfirmDeleteButtonProps {
  ariaLabel: string;
  onConfirm: () => Promise<void> | void;
  disabled?: boolean;
}

/**
 * Botón reutilizable de eliminación con confirmación en línea de dos pasos.
 * Evita duplicar la lógica de confirmación en listas de gastos, ingresos, regalos y préstamos.
 */
export function ConfirmDeleteButton({
  ariaLabel,
  onConfirm,
  disabled = false,
}: ConfirmDeleteButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (confirming) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={deleting}
          onClick={async () => {
            setDeleting(true);
            try {
              await onConfirm();
              setConfirming(false);
            } finally {
              setDeleting(false);
            }
          }}
          className="min-h-[36px] px-3 rounded-lg bg-rose-700 text-white text-xs font-medium hover:bg-rose-800 disabled:opacity-60"
        >
          {deleting ? 'Eliminando...' : 'Eliminar'}
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={() => setConfirming(false)}
          className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          No
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => setConfirming(true)}
      aria-label={ariaLabel}
      className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );
}
