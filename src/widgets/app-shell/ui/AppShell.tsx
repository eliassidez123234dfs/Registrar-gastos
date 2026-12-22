import type { ReactNode } from 'react';
import {
  CalendarDays,
  Eye,
  EyeOff,
  Gift as GiftIcon,
  HandCoins,
  LayoutDashboard,
  Moon,
  PiggyBank,
  Plus,
  Settings,
  Sun,
  Wallet,
  WifiOff,
} from 'lucide-react';
import { ActiveTab, QuickAddMode } from '../../../entities/finance';
import { PWAInstallButton } from '../../../features/pwa-install';

const DESKTOP_NAV: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  { id: 'gastos', label: 'Gastos', icon: CalendarDays },
  { id: 'ingresos', label: 'Ingresos', icon: Wallet },
  { id: 'ahorros', label: 'Ahorros', icon: PiggyBank },
  { id: 'regalos', label: 'Regalos', icon: GiftIcon },
  { id: 'prestamos', label: 'Préstamos', icon: HandCoins },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
];

const MOBILE_NAV: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  { id: 'gastos', label: 'Gastos', icon: CalendarDays },
  { id: 'ingresos', label: 'Ingresos', icon: Wallet },
  { id: 'ahorros', label: 'Ahorros', icon: PiggyBank },
  { id: 'regalos', label: 'Regalos', icon: GiftIcon },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
];

interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onQuickAdd: (mode: QuickAddMode) => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  masked: boolean;
  onToggleMask: () => void;
  isOnline: boolean;
  displayName: string;
  userEmail: string | null;
  children: ReactNode;
}

/**
 * Marco principal responsivo de Claro: barra lateral fija en escritorio,
 * cabecera compacta (52px) y navegación inferior (60px) en móvil,
 * más aviso discreto cuando el dispositivo está sin conexión.
 */
export function AppShell({
  activeTab,
  onSelectTab,
  onQuickAdd,
  darkMode,
  onToggleTheme,
  masked,
  onToggleMask,
  isOnline,
  displayName,
  userEmail,
  children,
}: AppShellProps) {
  const activeModeForFAB: QuickAddMode =
    activeTab === 'ingresos' ? 'ingreso' : activeTab === 'regalos' ? 'regalo' : 'gasto';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Barra lateral de escritorio */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <div className="px-6 h-16 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Claro
          </span>
          <button
            type="button"
            onClick={onToggleMask}
            aria-label={masked ? 'Mostrar montos' : 'Ocultar montos'}
            title={masked ? 'Mostrar montos' : 'Ocultar montos'}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {masked ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        </div>

        <div className="px-4 pt-5 pb-3">
          <button
            type="button"
            onClick={() => onQuickAdd(activeModeForFAB)}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Registrar
          </button>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1" aria-label="Navegación principal">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-teal-700 dark:text-teal-400' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{darkMode ? 'Modo claro' : 'Modo oscuro'}</span>
          </button>
          <div className="px-3">
            <p className="text-xs font-medium text-slate-900 dark:text-slate-200 truncate">
              {displayName}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {userEmail}
            </p>
          </div>
        </div>
      </aside>

      {/* Columna principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Cabecera móvil compacta (52px) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Claro
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMask}
              aria-label={masked ? 'Mostrar montos' : 'Ocultar montos'}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300"
            >
              {masked ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onQuickAdd(activeModeForFAB)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 px-3 min-h-[38px] text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Registrar
            </button>
          </div>
        </header>

        {/* Aviso sin conexión */}
        {!isOnline && (
          <div
            role="status"
            className="px-4 py-2 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-center gap-2"
          >
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>Sin conexión: estás viendo los datos guardados en caché.</span>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-8 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Barra de navegación inferior móvil (60px) */}
      <nav
        aria-label="Navegación inferior"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-6 h-[60px] items-center">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              activeTab === item.id || (item.id === 'resumen' && activeTab === 'prestamos');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
