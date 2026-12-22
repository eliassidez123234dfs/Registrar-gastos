import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight, CalendarDays, Gift, Wallet } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

interface AuthGateProps {
  darkMode: boolean;
  onToggleTheme: () => void;
}

export function AuthGate({ darkMode, onToggleTheme }: AuthGateProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Se cerró la ventana de acceso antes de terminar.');
      } else if (code === 'auth/popup-blocked') {
        setError('Permite las ventanas emergentes en tu navegador para continuar.');
      } else {
        setError('No se pudo iniciar sesión con Google. Intenta de nuevo.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
          Claro
        </span>
        <button
          type="button"
          onClick={onToggleTheme}
          className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-3 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
        >
          {darkMode ? 'Modo claro' : 'Modo oscuro'}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 sm:px-8 py-10">
        <div className="w-full max-w-5xl grid lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
              Tus gastos, tu quincena y tus regalos en orden.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
              Lleva el control diario y de entre semana, organiza lo que te entra al mes o cada día 15, y registra los obsequios que das o recibes desde el celular o la computadora.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 px-6 py-3 text-sm font-semibold text-white transition-colors min-h-[48px] whitespace-nowrap shrink-0 active:scale-[0.99]"
              >
                <span>{signingIn ? 'Conectando...' : 'Continuar con Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <p
                role="alert"
                className="text-sm text-rose-700 dark:text-rose-400"
              >
                {error}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Gastos diarios y entre semana
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Separa automáticamente tus compras de lunes a viernes y las de fin de semana.
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-6 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Ingresos mensuales y de la 15
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Registra 1ª quincena, 2ª quincena, sueldo mensual e ingresos extra con balance inmediato.
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-6 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Regalos dados y recibidos
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Guarda persona, ocasión y valor estimado; tú eliges si afecta tu dinero disponible.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
