import {
  CURRENCY_OPTIONS,
  CurrencyCode,
  Expense,
  ExpenseInput,
  FIELD_LIMITS,
  FortnightSlot,
  Gift,
  GiftInput,
  Income,
  IncomeInput,
  UserSettingsInput,
} from '../types/finance';

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const option = CURRENCY_OPTIONS.find((c) => c.code === currency) || CURRENCY_OPTIONS[0];
  try {
    return new Intl.NumberFormat(option.locale, {
      style: 'currency',
      currency: option.code,
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${roundMoney(amount).toLocaleString('es-MX', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;
  }
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toLocalISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns true if the ISO date falls Monday through Friday (entre semana).
 */
export function isWeekdayISO(isoDate: string): boolean {
  const day = parseLocalDate(isoDate).getDay(); // 0 = Sun, 1..5 = Mon..Fri, 6 = Sat
  return day >= 1 && day <= 5;
}

export function getFortnightSlotFromDate(isoDate: string): FortnightSlot {
  const dayOfMonth = parseLocalDate(isoDate).getDate();
  return dayOfMonth <= 15 ? 1 : 2;
}

export function getCurrentMonthPrefix(baseDate: string = getTodayISO()): string {
  return baseDate.slice(0, 7); // YYYY-MM
}

export function shiftMonthPrefix(monthPrefix: string, delta: number): string {
  const [y, m] = monthPrefix.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthPrefix: string): string {
  const [y, m] = monthPrefix.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  const raw = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function formatShortDate(isoDate: string): string {
  const d = parseLocalDate(isoDate);
  const formatted = d.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function getCurrentWeekDays(anchorISO: string = getTodayISO()): {
  iso: string;
  labelShort: string;
  dayNumber: number;
  isWeekday: boolean;
  isToday: boolean;
}[] {
  const anchor = parseLocalDate(anchorISO);
  const day = anchor.getDay();
  // Shift so Monday is index 0
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + diffToMonday);

  const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const today = getTodayISO();

  return dayNames.map((labelShort, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const iso = toLocalISO(d);
    return {
      iso,
      labelShort,
      dayNumber: d.getDate(),
      isWeekday: idx < 5,
      isToday: iso === today,
    };
  });
}

// ---------- Validators synchronized with Firestore rules ----------
export function validateExpenseInput(input: ExpenseInput): string | null {
  const title = input.title.trim();
  if (!title || title.length > FIELD_LIMITS.titleMax) {
    return `Escribe un concepto entre 1 y ${FIELD_LIMITS.titleMax} caracteres.`;
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > FIELD_LIMITS.amountMax) {
    return 'Ingresa un monto válido mayor a 0.';
  }
  if (!FIELD_LIMITS.datePattern.test(input.date)) {
    return 'Selecciona una fecha válida.';
  }
  if (input.notes.trim().length > FIELD_LIMITS.notesMax) {
    return `La nota no puede superar ${FIELD_LIMITS.notesMax} caracteres.`;
  }
  return null;
}

export function validateIncomeInput(input: IncomeInput): string | null {
  const source = input.source.trim();
  if (!source || source.length > FIELD_LIMITS.sourceMax) {
    return `Escribe la fuente del ingreso (máx. ${FIELD_LIMITS.sourceMax} caracteres).`;
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > FIELD_LIMITS.amountMax) {
    return 'Ingresa un monto válido mayor a 0.';
  }
  if (!FIELD_LIMITS.datePattern.test(input.date)) {
    return 'Selecciona una fecha válida.';
  }
  if (input.notes.trim().length > FIELD_LIMITS.notesMax) {
    return `La nota no puede superar ${FIELD_LIMITS.notesMax} caracteres.`;
  }
  return null;
}

export function validateGiftInput(input: GiftInput): string | null {
  const title = input.title.trim();
  const person = input.person.trim();
  const occasion = input.occasion.trim();
  if (!person || person.length > FIELD_LIMITS.personMax) {
    return `Indica la persona (máx. ${FIELD_LIMITS.personMax} caracteres).`;
  }
  if (!title || title.length > FIELD_LIMITS.giftTitleMax) {
    return `Describe el regalo (máx. ${FIELD_LIMITS.giftTitleMax} caracteres).`;
  }
  if (!occasion || occasion.length > FIELD_LIMITS.occasionMax) {
    return `Indica la ocasión (máx. ${FIELD_LIMITS.occasionMax} caracteres).`;
  }
  if (
    !Number.isFinite(input.estimatedValue) ||
    input.estimatedValue < 0 ||
    input.estimatedValue > FIELD_LIMITS.amountMax
  ) {
    return 'Ingresa un valor estimado mayor o igual a 0.';
  }
  if (!FIELD_LIMITS.datePattern.test(input.date)) {
    return 'Selecciona una fecha válida.';
  }
  if (input.notes.trim().length > FIELD_LIMITS.notesMax) {
    return `La nota no puede superar ${FIELD_LIMITS.notesMax} caracteres.`;
  }
  return null;
}

export function validateSettingsInput(input: UserSettingsInput): string | null {
  const displayName = input.displayName.trim();
  if (!displayName || displayName.length > FIELD_LIMITS.displayNameMax) {
    return `Escribe un nombre válido (máx. ${FIELD_LIMITS.displayNameMax} caracteres).`;
  }
  if (!Number.isFinite(input.weeklyBudget) || input.weeklyBudget < 0) {
    return 'El presupuesto semanal debe ser mayor o igual a 0.';
  }
  if (!Number.isFinite(input.fortnightlyTarget) || input.fortnightlyTarget < 0) {
    return 'La meta quincenal debe ser mayor o igual a 0.';
  }
  return null;
}

// ---------- Derived Analytics ----------
export function computeMonthSummary(
  monthPrefix: string,
  expenses: Expense[],
  incomes: Income[],
  gifts: Gift[]
) {
  const monthExpenses = expenses.filter((e) => e.date.startsWith(monthPrefix));
  const monthIncomes = incomes.filter((i) => i.date.startsWith(monthPrefix));
  const monthGifts = gifts.filter((g) => g.date.startsWith(monthPrefix));

  const totalExpenseBase = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const weekdayExpense = monthExpenses
    .filter((e) => e.isWeekday)
    .reduce((sum, e) => sum + e.amount, 0);
  const weekendExpense = monthExpenses
    .filter((e) => !e.isWeekday)
    .reduce((sum, e) => sum + e.amount, 0);

  const giftExpensesCashflow = monthGifts
    .filter((g) => g.direction === 'dado' && g.includeInCashflow)
    .reduce((sum, g) => sum + g.estimatedValue, 0);
  const giftIncomesCashflow = monthGifts
    .filter((g) => g.direction === 'recibido' && g.includeInCashflow)
    .reduce((sum, g) => sum + g.estimatedValue, 0);

  const totalIncomesBase = monthIncomes.reduce((sum, i) => sum + i.amount, 0);
  const fortnight1Income = monthIncomes
    .filter((i) => i.frequency === 'quincenal' && i.fortnightSlot === 1)
    .reduce((sum, i) => sum + i.amount, 0);
  const fortnight2Income = monthIncomes
    .filter((i) => i.frequency === 'quincenal' && i.fortnightSlot === 2)
    .reduce((sum, i) => sum + i.amount, 0);
  const monthlyIncome = monthIncomes
    .filter((i) => i.frequency === 'mensual')
    .reduce((sum, i) => sum + i.amount, 0);
  const extraIncome = monthIncomes
    .filter((i) => i.frequency === 'extra')
    .reduce((sum, i) => sum + i.amount, 0);

  const giftsReceived = monthGifts.filter((g) => g.direction === 'recibido');
  const giftsGiven = monthGifts.filter((g) => g.direction === 'dado');
  const giftsReceivedValue = giftsReceived.reduce((sum, g) => sum + g.estimatedValue, 0);
  const giftsGivenValue = giftsGiven.reduce((sum, g) => sum + g.estimatedValue, 0);

  const totalIncomes = roundMoney(totalIncomesBase + giftIncomesCashflow);
  const totalExpenses = roundMoney(totalExpenseBase + giftExpensesCashflow);
  const balance = roundMoney(totalIncomes - totalExpenses);

  const uniqueExpenseDays = new Set(monthExpenses.map((e) => e.date)).size;
  const averageDailyExpense =
    uniqueExpenseDays > 0 ? roundMoney(totalExpenseBase / uniqueExpenseDays) : 0;

  return {
    monthExpenses,
    monthIncomes,
    monthGifts,
    totalIncomes,
    totalIncomesBase: roundMoney(totalIncomesBase),
    totalExpenses,
    totalExpenseBase: roundMoney(totalExpenseBase),
    weekdayExpense: roundMoney(weekdayExpense),
    weekendExpense: roundMoney(weekendExpense),
    giftExpensesCashflow: roundMoney(giftExpensesCashflow),
    giftIncomesCashflow: roundMoney(giftIncomesCashflow),
    fortnight1Income: roundMoney(fortnight1Income),
    fortnight2Income: roundMoney(fortnight2Income),
    monthlyIncome: roundMoney(monthlyIncome),
    extraIncome: roundMoney(extraIncome),
    giftsReceivedCount: giftsReceived.length,
    giftsGivenCount: giftsGiven.length,
    giftsReceivedValue: roundMoney(giftsReceivedValue),
    giftsGivenValue: roundMoney(giftsGivenValue),
    balance,
    averageDailyExpense,
  };
}

// ---------- CSV Export ----------
function escapeCSV(value: string | number | boolean): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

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
      `${e.category} · ${e.isWeekday ? 'Entre semana' : 'Fin de semana'}`,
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

export function triggerCSVDownload(filename: string, csvContent: string): void {
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
