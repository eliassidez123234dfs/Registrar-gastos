import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Landmark,
  Pencil,
  Plus,
  Search,
  TrendingUp,
} from 'lucide-react';
import {
  calculateYieldFromRate,
  CurrencyCode,
  formatMoney,
  SAVINGS_KIND_LABELS,
  SAVINGS_MOVEMENT_LABELS,
  SavingsAccount,
  SavingsAccountInput,
  SavingsKind,
  SavingsMovement,
  SavingsMovementInput,
  SavingsMovementType,
} from '../../../entities/finance';
import { SavingsAccountForm, SavingsMovementForm } from '../../../features/savings';
import { formatShortDate } from '../../../shared/lib/date';
import { roundMoney } from '../../../shared/lib/number';
import { ConfirmDeleteButton } from '../../../shared/ui/ConfirmDeleteButton';

type SavingsViewTab = 'cuentas' | 'movimientos';

interface ActiveMovementState {
  account: SavingsAccount;
  initialType: SavingsMovementType;
}

interface SavingsPageProps {
  accounts: SavingsAccount[];
  movements: SavingsMovement[];
  currency: CurrencyCode;
  masked: boolean;
  onSaveAccount: (input: SavingsAccountInput, editingId?: string) => Promise<void>;
  onDeleteAccount: (accountId: string) => Promise<void>;
  onAddMovement: (account: SavingsAccount, input: SavingsMovementInput) => Promise<void>;
  onDeleteMovement: (movement: SavingsMovement) => Promise<void>;
}

/** Página de ahorros: entidades financieras (rendimientos + 4×1000) y ahorro físico. */
export function SavingsPage({
  accounts,
  movements,
  currency,
  masked,
  onSaveAccount,
  onDeleteAccount,
  onAddMovement,
  onDeleteMovement,
}: SavingsPageProps) {
  const [viewTab, setViewTab] = useState<SavingsViewTab>('cuentas');
  const [kindFilter, setKindFilter] = useState<'todos' | SavingsKind>('todos');
  const [movTypeFilter, setMovTypeFilter] = useState<'todos' | SavingsMovementType>('todos');
  const [search, setSearch] = useState('');

  const [showAccountForm, setShowAccountForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<SavingsAccount | null>(null);
  const [activeMovement, setActiveMovement] = useState<ActiveMovementState | null>(null);

  const summary = useMemo(() => {
    const entityAccounts = accounts.filter((a) => a.kind === 'entidad');
    const physicalAccounts = accounts.filter((a) => a.kind === 'fisico');
    const entityTotal = roundMoney(entityAccounts.reduce((s, a) => s + a.balance, 0));
    const physicalTotal = roundMoney(physicalAccounts.reduce((s, a) => s + a.balance, 0));
    const yieldsTotal = roundMoney(
      movements.filter((m) => m.type === 'rendimiento').reduce((s, m) => s + m.amount, 0)
    );
    const tax4x1000Total = roundMoney(
      movements.filter((m) => m.type === 'retiro').reduce((s, m) => s + m.taxAmount, 0)
    );
    return {
      total: roundMoney(entityTotal + physicalTotal),
      entityTotal,
      entityCount: entityAccounts.length,
      physicalTotal,
      physicalCount: physicalAccounts.length,
      yieldsTotal,
      tax4x1000Total,
    };
  }, [accounts, movements]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((a) => {
      if (kindFilter !== 'todos' && a.kind !== kindFilter) return false;
      if (q && !`${a.name} ${a.institution} ${a.notes}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [accounts, kindFilter, search]);

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movements.filter((m) => {
      if (kindFilter !== 'todos' && m.accountKind !== kindFilter) return false;
      if (movTypeFilter !== 'todos' && m.type !== movTypeFilter) return false;
      if (q && !`${m.accountName} ${m.notes}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [movements, kindFilter, movTypeFilter, search]);

  const openNewAccountForm = () => {
    setActiveMovement(null);
    setEditingAccount(null);
    setShowAccountForm((prev) => (editingAccount ? true : !prev));
  };

  const openEditAccountForm = (account: SavingsAccount) => {
    setActiveMovement(null);
    setEditingAccount(account);
    setShowAccountForm(true);
  };

  const openMovementForm = (account: SavingsAccount, initialType: SavingsMovementType) => {
    setShowAccountForm(false);
    setEditingAccount(null);
    setActiveMovement({ account, initialType });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Ahorros
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Entidades de ahorro con rendimientos y control de 4×1000, más ahorro físico.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewAccountForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {showAccountForm && !editingAccount ? 'Cerrar formulario' : 'Nuevo ahorro'}
        </button>
      </div>

      {/* 4 KPIs principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total ahorrado</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-teal-700 dark:text-teal-400 truncate">
            {formatMoney(summary.total, currency, masked)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {accounts.length} {accounts.length === 1 ? 'cuenta' : 'cuentas'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">En entidades</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-slate-900 dark:text-white truncate">
            {formatMoney(summary.entityTotal, currency, masked)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {summary.entityCount} {summary.entityCount === 1 ? 'entidad' : 'entidades'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Ahorro físico</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-amber-700 dark:text-amber-400 truncate">
            {formatMoney(summary.physicalTotal, currency, masked)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {summary.physicalCount} {summary.physicalCount === 1 ? 'alcancía / sobre' : 'registros'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Rendimientos sumados
          </p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-teal-700 dark:text-teal-400 truncate">
            {masked ? '' : '+'}
            {formatMoney(summary.yieldsTotal, currency, masked)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            4×1000 pagado: {formatMoney(summary.tax4x1000Total, currency, masked)}
          </p>
        </div>
      </div>

      {showAccountForm && (
        <SavingsAccountForm
          key={editingAccount?.id ?? 'new-account'}
          currency={currency}
          editing={editingAccount}
          onSave={onSaveAccount}
          onCancel={() => {
            setShowAccountForm(false);
            setEditingAccount(null);
          }}
        />
      )}

      {activeMovement && (
        <SavingsMovementForm
          key={`${activeMovement.account.id}-${activeMovement.initialType}`}
          account={activeMovement.account}
          initialType={activeMovement.initialType}
          currency={currency}
          masked={masked}
          onSubmit={onAddMovement}
          onEditAccount={() => openEditAccountForm(activeMovement.account)}
          onCancel={() => setActiveMovement(null)}
        />
      )}

      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setViewTab('cuentas')}
          className={`min-h-[40px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            viewTab === 'cuentas'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Cuentas ({accounts.length})
        </button>
        <button
          type="button"
          onClick={() => setViewTab('movimientos')}
          className={`min-h-[40px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            viewTab === 'movimientos'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Movimientos ({movements.length})
        </button>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'entidad', label: 'Entidades' },
                { id: 'fisico', label: 'Físico' },
              ] as { id: 'todos' | SavingsKind; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id)}
                className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  kindFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {viewTab === 'movimientos' && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
              {(
                [
                  { id: 'todos', label: 'Todo tipo' },
                  { id: 'deposito', label: 'Aportes' },
                  { id: 'rendimiento', label: 'Aumentos' },
                  { id: 'retiro', label: 'Retiros' },
                ] as { id: 'todos' | SavingsMovementType; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMovTypeFilter(tab.id)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                    movTypeFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative flex-1 min-w-[160px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            placeholder={
              viewTab === 'cuentas'
                ? 'Buscar entidad o ahorro...'
                : 'Buscar por cuenta o nota...'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
          />
        </div>
      </div>

      {viewTab === 'cuentas' ? (
        filteredAccounts.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-12 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {accounts.length === 0
                ? 'Aún no has creado cuentas de ahorro en entidades ni ahorro físico.'
                : 'No hay cuentas de ahorro que coincidan con este filtro.'}
            </p>
            <button
              type="button"
              onClick={openNewAccountForm}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              Crear primer ahorro
            </button>
          </section>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAccounts.map((account) => {
              const isEntity = account.kind === 'entidad';
              const hasGoal = account.goalAmount > 0;
              const progressPct = hasGoal
                ? Math.min(100, Math.round((account.balance / account.goalAmount) * 100))
                : 0;
              const accountYield = isEntity
                ? roundMoney(
                    movements
                      .filter((m) => m.accountId === account.id && m.type === 'rendimiento')
                      .reduce((s, m) => s + m.amount, 0)
                  )
                : 0;

              return (
                <article
                  key={account.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isEntity
                              ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400'
                              : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {isEntity ? (
                            <Landmark className="w-5 h-5" />
                          ) : (
                            <Banknote className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                            {account.name}
                          </h2>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {SAVINGS_KIND_LABELS[account.kind]}
                            {account.institution ? ` · ${account.institution}` : ''}
                            {account.annualRate > 0 ? ` · ${account.annualRate}% EA` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditAccountForm(account)}
                          aria-label={`Editar ${account.name}`}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <ConfirmDeleteButton
                          ariaLabel={`Eliminar ${account.name}`}
                          onConfirm={() => onDeleteAccount(account.id)}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex items-baseline justify-between gap-2">
                      <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white truncate">
                        {formatMoney(account.balance, currency, masked)}
                      </p>
                      {isEntity && (
                        <span
                          className={`text-xs font-medium whitespace-nowrap ${
                            account.applies4x1000
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {account.applies4x1000 ? '4×1000 al retirar' : 'Exento 4×1000'}
                        </span>
                      )}
                    </div>

                    {isEntity && account.annualRate > 0 && account.balance > 0 && (
                      <p className="mt-1 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        Est. 1 d: +{formatMoney(calculateYieldFromRate(account.balance, account.annualRate, 1), currency, masked)} · 30 d: +{formatMoney(calculateYieldFromRate(account.balance, account.annualRate, 30), currency, masked)}
                      </p>
                    )}

                    {isEntity && accountYield > 0 && (
                      <p className="mt-1 text-xs font-mono tabular-nums text-teal-700 dark:text-teal-400">
                        Aumentos registrados: +{formatMoney(accountYield, currency, masked)}
                      </p>
                    )}

                    {hasGoal && (
                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          <span>Meta: {formatMoney(account.goalAmount, currency, masked)}</span>
                          <span>{progressPct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isEntity ? 'bg-teal-700' : 'bg-amber-600'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {account.notes && (
                      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {account.notes}
                      </p>
                    )}
                  </div>

                  <div className={`grid ${isEntity ? 'grid-cols-3' : 'grid-cols-2'} gap-2 pt-2 border-t border-slate-100 dark:border-slate-800`}>
                    <button
                      type="button"
                      onClick={() => openMovementForm(account, 'deposito')}
                      className="min-h-[40px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 inline-flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                      Aportar
                    </button>
                    {isEntity && (
                      <button
                        type="button"
                        onClick={() => openMovementForm(account, 'rendimiento')}
                        className="min-h-[40px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 inline-flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <TrendingUp className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
                        Aumento
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openMovementForm(account, 'retiro')}
                      className="min-h-[40px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 inline-flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400 shrink-0" />
                      Retirar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {filteredMovements.length}{' '}
              {filteredMovements.length === 1 ? 'movimiento' : 'movimientos'}
            </span>
          </div>

          {filteredMovements.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                No hay movimientos registrados con este filtro.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredMovements.map((mov) => {
                const isWithdrawal = mov.type === 'retiro';
                const total = isWithdrawal ? roundMoney(mov.amount + mov.taxAmount) : mov.amount;
                return (
                  <li
                    key={mov.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {mov.accountName} · {SAVINGS_MOVEMENT_LABELS[mov.type]}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {SAVINGS_KIND_LABELS[mov.accountKind]} · {formatShortDate(mov.date)}
                        {mov.taxAmount > 0
                          ? ` · 4×1000: ${formatMoney(mov.taxAmount, currency, masked)}`
                          : ''}
                      </p>
                      {mov.notes && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {mov.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-right">
                        <span
                          className={`font-mono text-sm sm:text-base font-semibold tabular-nums whitespace-nowrap ${
                            isWithdrawal
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-teal-700 dark:text-teal-400'
                          }`}
                        >
                          {masked ? '' : isWithdrawal ? '-' : '+'}
                          {formatMoney(total, currency, masked)}
                        </span>
                        {mov.taxAmount > 0 && (
                          <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            Neto: {formatMoney(mov.amount, currency, masked)}
                          </p>
                        )}
                      </div>

                      <ConfirmDeleteButton
                        ariaLabel={`Eliminar movimiento de ${mov.accountName}`}
                        onConfirm={() => onDeleteMovement(mov)}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
