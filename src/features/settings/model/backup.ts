import {
  BackupPayload,
  CurrencyCode,
  Expense,
  getCategoryLabel,
  Gift,
  GiftReminder,
  Income,
  Loan,
  RecurringExpense,
  SavingsAccount,
  SavingsMovement,
  UserSettings,
} from '../../../entities/finance';
import { escapeCSV } from '../../../shared/lib/download';
import { roundMoney } from '../../../shared/lib/number';

/** Genera un archivo CSV compatible con Excel/Sheets a partir de gastos, ingresos y regalos. */
export function buildCSV(
  expenses: Expense[],
  incomes: Income[],
  gifts: Gift[],
  currency: CurrencyCode
): string {
  const header = [
    'Fecha',
    'Tipo',
    'Concepto / Fuente / Regalo',
    'Monto / Valor',
    'Moneda',
    'Detalle',
    'Persona / Método',
    'Incluye en balance',
    'Notas',
  ];

  const rows: string[][] = [];

  for (const e of expenses) {
    rows.push([
      e.date,
      'Gasto',
      e.title,
      `-${roundMoney(e.amount)}`,
      currency,
      `${getCategoryLabel(e.category)} · ${e.isWeekday ? 'Entre semana' : 'Fin de semana'}`,
      e.paymentMethod,
      'Sí',
      e.notes,
    ]);
  }

  for (const i of incomes) {
    const slotText =
      i.frequency === 'quincenal'
        ? i.fortnightSlot === 1
          ? '1ª quincena'
          : '2ª quincena'
        : i.frequency;
    rows.push([
      i.date,
      'Ingreso',
      i.source,
      `${roundMoney(i.amount)}`,
      currency,
      slotText,
      '',
      'Sí',
      i.notes,
    ]);
  }

  for (const g of gifts) {
    const sign = g.direction === 'dado' ? '-' : '+';
    rows.push([
      g.date,
      g.direction === 'recibido' ? 'Regalo recibido' : 'Regalo dado',
      g.title,
      `${sign}${roundMoney(g.estimatedValue)}`,
      currency,
      `${g.kind} · ${g.occasion}`,
      g.person,
      g.includeInCashflow ? 'Sí' : 'No',
      g.notes,
    ]);
  }

  rows.sort((a, b) => b[0].localeCompare(a[0]));
  return [header, ...rows].map((row) => row.map(escapeCSV).join(',')).join('\n');
}

/** Construye un respaldo JSON completo listo para descargar y restaurar después. */
export function buildBackupJSON(
  settings: UserSettings,
  expenses: Expense[],
  incomes: Income[],
  gifts: Gift[],
  recurringExpenses: RecurringExpense[],
  giftReminders: GiftReminder[],
  loans: Loan[],
  savingsAccounts: SavingsAccount[] = [],
  savingsMovements: SavingsMovement[] = []
): string {
  const payload: BackupPayload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    settings: {
      displayName: settings.displayName,
      currency: settings.currency,
      weeklyBudget: settings.weeklyBudget,
      fortnightlyTarget: settings.fortnightlyTarget,
      customCategories: settings.customCategories || [],
    },
    expenses: expenses.map(({ title, amount, category, paymentMethod, date, notes }) => ({
      title,
      amount,
      category,
      paymentMethod,
      date,
      notes,
    })),
    incomes: incomes.map(({ source, amount, frequency, fortnightSlot, date, notes }) => ({
      source,
      amount,
      frequency,
      fortnightSlot,
      date,
      notes,
    })),
    gifts: gifts.map(
      ({ direction, person, occasion, kind, title, estimatedValue, includeInCashflow, date, notes }) => ({
        direction,
        person,
        occasion,
        kind,
        title,
        estimatedValue,
        includeInCashflow,
        date,
        notes,
      })
    ),
    recurringExpenses: recurringExpenses.map(
      ({ title, amount, category, paymentMethod, dueDay, lastPaidMonth, notes }) => ({
        title,
        amount,
        category,
        paymentMethod,
        dueDay,
        lastPaidMonth,
        notes,
      })
    ),
    giftReminders: giftReminders.map(
      ({ person, occasion, eventDate, idea, plannedBudget, notes }) => ({
        person,
        occasion,
        eventDate,
        idea,
        plannedBudget,
        notes,
      })
    ),
    loans: loans.map(({ direction, person, amount, date, status, notes }) => ({
      direction,
      person,
      amount,
      date,
      status,
      notes,
    })),
    savingsAccounts: savingsAccounts.map(
      ({ name, kind, institution, balance, goalAmount, annualRate, applies4x1000, notes }) => ({
        name,
        kind,
        institution,
        balance,
        goalAmount,
        annualRate,
        applies4x1000,
        notes,
      })
    ),
    savingsMovements: savingsMovements.map(
      ({ accountId, accountName, accountKind, type, amount, taxAmount, date, notes }) => ({
        accountId,
        accountName,
        accountKind,
        type,
        amount,
        taxAmount,
        date,
        notes,
      })
    ),
  };

  return JSON.stringify(payload, null, 2);
}

/** Valida la estructura base de un objeto JSON antes de intentar importarlo. */
export function parseBackupPayload(rawText: string): { payload: BackupPayload | null; error: string | null } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      payload: null,
      error: 'No se pudo leer el archivo JSON. Verifica que sea un respaldo válido.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { payload: null, error: 'El archivo no tiene un formato de respaldo válido de Claro.' };
  }

  const candidate = parsed as Partial<BackupPayload>;
  if (typeof candidate.version !== 'number') {
    return { payload: null, error: 'El archivo no contiene una versión de respaldo válida.' };
  }

  return {
    payload: {
      version: candidate.version,
      exportedAt: typeof candidate.exportedAt === 'string' ? candidate.exportedAt : '',
      settings: candidate.settings,
      expenses: Array.isArray(candidate.expenses) ? candidate.expenses : [],
      incomes: Array.isArray(candidate.incomes) ? candidate.incomes : [],
      gifts: Array.isArray(candidate.gifts) ? candidate.gifts : [],
      recurringExpenses: Array.isArray(candidate.recurringExpenses) ? candidate.recurringExpenses : [],
      giftReminders: Array.isArray(candidate.giftReminders) ? candidate.giftReminders : [],
      loans: Array.isArray(candidate.loans) ? candidate.loans : [],
      savingsAccounts: Array.isArray(candidate.savingsAccounts) ? candidate.savingsAccounts : [],
      savingsMovements: Array.isArray(candidate.savingsMovements) ? candidate.savingsMovements : [],
    },
    error: null,
  };
}
