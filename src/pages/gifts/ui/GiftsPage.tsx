import { useMemo, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import {
  CurrencyCode,
  formatMoney,
  Gift,
  GiftDirection,
  GiftInput,
  GiftReminder,
  GiftReminderInput,
  SORT_LABELS,
  SortOption,
  sortRecords,
} from '../../../entities/finance';
import { GiftRemindersPanel } from '../../../features/gift-reminders';
import { formatMonthLabel, formatShortDate } from '../../../shared/lib/date';
import { ConfirmDeleteButton } from '../../../shared/ui/ConfirmDeleteButton';

type GiftViewTab = 'registro' | 'recordatorios';
type GiftFilter = 'todos' | GiftDirection;

interface GiftsPageProps {
  monthPrefix: string;
  gifts: Gift[];
  giftReminders: GiftReminder[];
  currency: CurrencyCode;
  masked: boolean;
  onAdd: () => void;
  onEdit: (gift: Gift) => void;
  onDelete: (giftId: string) => Promise<void>;
  onCreateReminder: (input: GiftReminderInput) => Promise<void>;
  onDeleteReminder: (reminderId: string) => Promise<void>;
  onConvertReminderToGift: (giftInput: GiftInput, reminderId: string) => Promise<void>;
}

/** Página de regalos recibidos/dados y recordatorios de fechas próximas. */
export function GiftsPage({
  monthPrefix,
  gifts,
  giftReminders,
  currency,
  masked,
  onAdd,
  onEdit,
  onDelete,
  onCreateReminder,
  onDeleteReminder,
  onConvertReminderToGift,
}: GiftsPageProps) {
  const [viewTab, setViewTab] = useState<GiftViewTab>('registro');
  const [filter, setFilter] = useState<GiftFilter>('todos');
  const [scope, setScope] = useState<'mes' | 'historial'>('mes');
  const [sortBy, setSortBy] = useState<SortOption>('reciente');
  const [search, setSearch] = useState('');
  const [showRemForm, setShowRemForm] = useState(false);

  const scopedGifts = useMemo(
    () => (scope === 'mes' ? gifts.filter((g) => g.date.startsWith(monthPrefix)) : gifts),
    [gifts, scope, monthPrefix]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = scopedGifts.filter((g) => {
      if (filter !== 'todos' && g.direction !== filter) return false;
      if (
        q &&
        !`${g.title} ${g.person} ${g.occasion} ${g.notes}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return sortRecords(list, sortBy, (item) => item.date, (item) => item.estimatedValue);
  }, [scopedGifts, filter, search, sortBy]);

  const stats = useMemo(() => {
    const received = scopedGifts.filter((g) => g.direction === 'recibido');
    const given = scopedGifts.filter((g) => g.direction === 'dado');
    return {
      receivedCount: received.length,
      givenCount: given.length,
      receivedValue: received.reduce((sum, g) => sum + g.estimatedValue, 0),
      givenValue: given.reduce((sum, g) => sum + g.estimatedValue, 0),
    };
  }, [scopedGifts]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Regalos
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {viewTab === 'registro'
              ? `${scope === 'mes' ? formatMonthLabel(monthPrefix) : 'Historial completo'} · Obsequios recibidos y dados.`
              : 'Fechas próximas, ideas y presupuesto estimado.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => (viewTab === 'registro' ? onAdd() : setShowRemForm((p) => !p))}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors min-h-[44px] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {viewTab === 'registro'
            ? 'Nuevo regalo'
            : showRemForm
              ? 'Cerrar formulario'
              : 'Nuevo recordatorio'}
        </button>
      </div>

      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setViewTab('registro')}
          className={`min-h-[40px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            viewTab === 'registro'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Registro
        </button>
        <button
          type="button"
          onClick={() => setViewTab('recordatorios')}
          className={`min-h-[40px] px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
            viewTab === 'recordatorios'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Próximos ({giftReminders.length})
        </button>
      </div>

      {viewTab === 'registro' ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Recibidos</p>
              <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-teal-700 dark:text-teal-400 truncate">
                {stats.receivedCount}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                Valor: {formatMoney(stats.receivedValue, currency, masked)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Dados</p>
              <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-amber-700 dark:text-amber-400 truncate">
                {stats.givenCount}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                Valor: {formatMoney(stats.givenValue, currency, masked)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 col-span-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Diferencia estimada
              </p>
              <p
                className={`mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums truncate ${
                  stats.receivedValue - stats.givenValue >= 0
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {stats.receivedValue - stats.givenValue >= 0 && !masked ? '+' : ''}
                {formatMoney(stats.receivedValue - stats.givenValue, currency, masked)}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Solo se incluyen en el balance mensual los regalos marcados para ello.
              </p>
            </div>
          </div>

          <div className="flex flex-col xl:flex-row xl:items-center gap-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
                {(
                  [
                    { id: 'todos', label: 'Todos' },
                    { id: 'recibido', label: 'Me dieron' },
                    { id: 'dado', label: 'Yo di' },
                  ] as { id: GiftFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      filter === tab.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setScope('mes')}
                  className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                    scope === 'mes'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Este mes
                </button>
                <button
                  type="button"
                  onClick={() => setScope('historial')}
                  className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                    scope === 'historial'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Todo
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[150px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  placeholder="Buscar por persona, regalo u ocasión..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:border-teal-700 focus:outline-none"
                />
              </div>

              <select
                aria-label="Ordenar regalos"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white shrink-0"
              >
                {(Object.keys(SORT_LABELS) as SortOption[]).map((opt) => (
                  <option key={opt} value={opt}>
                    {SORT_LABELS[opt]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {filtered.length} {filtered.length === 1 ? 'regalo' : 'regalos'}
              </span>
            </div>

            {filtered.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No hay regalos registrados con este filtro.
                </p>
                <button
                  type="button"
                  onClick={onAdd}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px]"
                >
                  <Plus className="w-4 h-4" />
                  Registrar regalo
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((gift) => {
                  const isGiven = gift.direction === 'dado';
                  return (
                    <li
                      key={gift.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {gift.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {isGiven ? `Dado a ${gift.person}` : `Recibido de ${gift.person}`} ·{' '}
                          {gift.occasion} · {gift.kind === 'dinero' ? 'Dinero' : 'Objeto'} ·{' '}
                          {formatShortDate(gift.date)}
                          {gift.includeInCashflow ? ' · En balance' : ' · Solo registro'}
                        </p>
                        {gift.notes && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                            {gift.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span
                          className={`font-mono text-sm sm:text-base font-semibold tabular-nums whitespace-nowrap ${
                            isGiven
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-teal-700 dark:text-teal-400'
                          }`}
                        >
                          {gift.estimatedValue > 0
                            ? `${masked ? '' : isGiven ? '-' : '+'}${formatMoney(gift.estimatedValue, currency, masked)}`
                            : 'Sin valor'}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(gift)}
                            aria-label={`Editar ${gift.title}`}
                            className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <ConfirmDeleteButton
                            ariaLabel={`Eliminar ${gift.title}`}
                            onConfirm={() => onDelete(gift.id)}
                          />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      ) : (
        <GiftRemindersPanel
          currency={currency}
          masked={masked}
          giftReminders={giftReminders}
          showForm={showRemForm}
          onCloseForm={() => setShowRemForm(false)}
          onCreate={onCreateReminder}
          onDelete={onDeleteReminder}
          onConvertToGift={onConvertReminderToGift}
        />
      )}
    </div>
  );
}
