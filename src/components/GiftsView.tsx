import { FormEvent, useMemo, useState } from 'react';
import { Gift as GiftIcon, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  CurrencyCode,
  FIELD_LIMITS,
  Gift,
  GiftDirection,
  GiftInput,
  GiftReminder,
  GiftReminderInput,
  OCCASION_SUGGESTIONS,
  SORT_LABELS,
  SortOption,
} from '../types/finance';
import {
  daysUntilISO,
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  getTodayISO,
  sortRecords,
  validateGiftReminderInput,
} from '../utils/finance';

type GiftViewTab = 'registro' | 'recordatorios';
type GiftFilter = 'todos' | GiftDirection;

interface GiftsViewProps {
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

/**
 * Vista de regalos recibidos/dados y recordatorios de fechas próximas (RF-04, RF-08, RF-14).
 */
export function GiftsView({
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
}: GiftsViewProps) {
  const [viewTab, setViewTab] = useState<GiftViewTab>('registro');
  const [filter, setFilter] = useState<GiftFilter>('todos');
  const [scope, setScope] = useState<'mes' | 'historial'>('mes');
  const [sortBy, setSortBy] = useState<SortOption>('reciente');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Estado formulario de recordatorio
  const [showRemForm, setShowRemForm] = useState(false);
  const [remPerson, setRemPerson] = useState('');
  const [remOccasion, setRemOccasion] = useState('Cumpleaños');
  const [remDate, setRemDate] = useState(getTodayISO());
  const [remIdea, setRemIdea] = useState('');
  const [remBudget, setRemBudget] = useState('');
  const [remNotes, setRemNotes] = useState('');
  const [remSaving, setRemSaving] = useState(false);
  const [remError, setRemError] = useState<string | null>(null);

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

  const handleReminderSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setRemError(null);
    const input: GiftReminderInput = {
      person: remPerson,
      occasion: remOccasion,
      eventDate: remDate,
      idea: remIdea,
      plannedBudget: remBudget.trim() === '' ? 0 : Number(remBudget.replace(',', '.')),
      notes: remNotes,
    };
    const err = validateGiftReminderInput(input);
    if (err) {
      setRemError(err);
      return;
    }
    setRemSaving(true);
    try {
      await onCreateReminder(input);
      setRemPerson('');
      setRemIdea('');
      setRemBudget('');
      setRemNotes('');
      setShowRemForm(false);
    } catch {
      setRemError('No pudimos guardar el recordatorio. Intenta de nuevo.');
    } finally {
      setRemSaving(false);
    }
  };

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

      {/* Selector Registro | Próximos */}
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
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Diferencia estimada</p>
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
                {([
                  { id: 'todos', label: 'Todos' },
                  { id: 'recibido', label: 'Me dieron' },
                  { id: 'dado', label: 'Yo di' },
                ] as { id: GiftFilter; label: string }[]).map((tab) => (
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
                          {isGiven ? `Dado a ${gift.person}` : `Recibido de ${gift.person}`} · {gift.occasion} · {gift.kind === 'dinero' ? 'Dinero' : 'Objeto'} · {formatShortDate(gift.date)}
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

                        {confirmDeleteId === gift.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDelete(gift.id);
                                setConfirmDeleteId(null);
                              }}
                              className="min-h-[36px] px-3 rounded-lg bg-rose-700 text-white text-xs font-medium"
                            >
                              Eliminar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(gift)}
                              aria-label={`Editar ${gift.title}`}
                              className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(gift.id)}
                              aria-label={`Eliminar ${gift.title}`}
                              className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      ) : (
        <div className="space-y-4">
          {showRemForm && (
            <form
              onSubmit={handleReminderSubmit}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="rem-person" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Persona
                  </label>
                  <input
                    id="rem-person"
                    type="text"
                    maxLength={FIELD_LIMITS.personMax}
                    placeholder="Nombre"
                    value={remPerson}
                    onChange={(e) => setRemPerson(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="rem-occasion" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Ocasión
                  </label>
                  <input
                    id="rem-occasion"
                    list="rem-occasion-list"
                    type="text"
                    maxLength={FIELD_LIMITS.occasionMax}
                    value={remOccasion}
                    onChange={(e) => setRemOccasion(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
                  />
                  <datalist id="rem-occasion-list">
                    {OCCASION_SUGGESTIONS.map((o) => (
                      <option key={o} value={o} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label htmlFor="rem-date" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Fecha del evento
                  </label>
                  <input
                    id="rem-date"
                    type="date"
                    value={remDate}
                    onChange={(e) => setRemDate(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rem-idea" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Idea de regalo
                  </label>
                  <input
                    id="rem-idea"
                    type="text"
                    maxLength={FIELD_LIMITS.ideaMax}
                    placeholder="Ej. Libro, cena, perfume"
                    value={remIdea}
                    onChange={(e) => setRemIdea(e.target.value)}
                    required
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="rem-budget" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Presupuesto planeado ({currency})
                  </label>
                  <input
                    id="rem-budget"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={remBudget}
                    onChange={(e) => setRemBudget(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rem-notes" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nota (opcional)
                </label>
                <input
                  id="rem-notes"
                  type="text"
                  maxLength={FIELD_LIMITS.notesMax}
                  placeholder="Talla, color favorito o enlace"
                  value={remNotes}
                  onChange={(e) => setRemNotes(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
                />
              </div>

              {remError && (
                <p role="alert" className="text-sm text-rose-700 dark:text-rose-400">
                  {remError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRemForm(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={remSaving}
                  className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {remSaving ? 'Guardando...' : 'Guardar recordatorio'}
                </button>
              </div>
            </form>
          )}

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {giftReminders.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Guarda cumpleaños o aniversarios próximos junto con ideas y presupuesto.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {giftReminders.map((rem) => {
                  const days = daysUntilISO(rem.eventDate);
                  return (
                    <li
                      key={rem.id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {rem.person} · {rem.occasion}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Idea: {rem.idea} · {formatShortDate(rem.eventDate)} ·{' '}
                          {days === 0
                            ? 'Es hoy'
                            : days > 0
                              ? `Faltan ${days} días`
                              : `Hace ${Math.abs(days)} días`}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                        <span className="font-mono text-sm font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                          {formatMoney(rem.plannedBudget, currency, masked)}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            onConvertReminderToGift(
                              {
                                direction: 'dado',
                                person: rem.person,
                                occasion: rem.occasion,
                                kind: 'objeto',
                                title: rem.idea,
                                estimatedValue: rem.plannedBudget,
                                includeInCashflow: true,
                                date: getTodayISO(),
                                notes: rem.notes,
                              },
                              rem.id
                            )
                          }
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-xs font-medium text-white whitespace-nowrap"
                        >
                          <GiftIcon className="w-3.5 h-3.5" />
                          Ya lo di
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteReminder(rem.id)}
                          aria-label={`Eliminar recordatorio de ${rem.person}`}
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
