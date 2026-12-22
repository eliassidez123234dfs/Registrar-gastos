import { FormEvent, useState } from 'react';
import { Gift as GiftIcon } from 'lucide-react';
import {
  CurrencyCode,
  FIELD_LIMITS,
  formatMoney,
  GiftInput,
  GiftReminder,
  GiftReminderInput,
  OCCASION_SUGGESTIONS,
} from '../../../entities/finance';
import { daysUntilISO, formatShortDate, getTodayISO } from '../../../shared/lib/date';
import { parseDecimalInput } from '../../../shared/lib/number';
import { ConfirmDeleteButton } from '../../../shared/ui/ConfirmDeleteButton';
import { validateGiftReminderInput } from '../model/validation';

interface GiftRemindersPanelProps {
  currency: CurrencyCode;
  masked: boolean;
  giftReminders: GiftReminder[];
  showForm: boolean;
  onCloseForm: () => void;
  onCreate: (input: GiftReminderInput) => Promise<void>;
  onDelete: (reminderId: string) => Promise<void>;
  onConvertToGift: (giftInput: GiftInput, reminderId: string) => Promise<void>;
}

/** Panel de recordatorios de próximos regalos e ideas con conversión directa a regalo dado. */
export function GiftRemindersPanel({
  currency,
  masked,
  giftReminders,
  showForm,
  onCloseForm,
  onCreate,
  onDelete,
  onConvertToGift,
}: GiftRemindersPanelProps) {
  const [person, setPerson] = useState('');
  const [occasion, setOccasion] = useState('Cumpleaños');
  const [eventDate, setEventDate] = useState(getTodayISO());
  const [idea, setIdea] = useState('');
  const [plannedBudget, setPlannedBudget] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const input: GiftReminderInput = {
      person,
      occasion,
      eventDate,
      idea,
      plannedBudget: parseDecimalInput(plannedBudget, true),
      notes,
    };
    const err = validateGiftReminderInput(input);
    if (err) {
      setError(err);
      return;
    }
    setSaving(true);
    try {
      await onCreate(input);
      setPerson('');
      setIdea('');
      setPlannedBudget('');
      setNotes('');
      onCloseForm();
    } catch {
      setError('No pudimos guardar el recordatorio. Intenta de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {showForm && (
        <form
          onSubmit={handleSubmit}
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
                value={person}
                onChange={(e) => setPerson(e.target.value)}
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
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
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
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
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
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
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
                value={plannedBudget}
                onChange={(e) => setPlannedBudget(e.target.value)}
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
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-rose-700 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCloseForm}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? 'Guardando...' : 'Guardar recordatorio'}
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
                      disabled={convertingId === rem.id}
                      onClick={async () => {
                        setConvertingId(rem.id);
                        try {
                          await onConvertToGift(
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
                          );
                        } finally {
                          setConvertingId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-xs font-medium text-white whitespace-nowrap disabled:opacity-60"
                    >
                      <GiftIcon className="w-3.5 h-3.5" />
                      {convertingId === rem.id ? 'Registrando...' : 'Ya lo di'}
                    </button>

                    <ConfirmDeleteButton
                      ariaLabel={`Eliminar recordatorio de ${rem.person}`}
                      onConfirm={() => onDelete(rem.id)}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
