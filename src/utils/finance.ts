import {
  BackupPayload,
  CATEGORY_LABELS,
  CURRENCY_OPTIONS,
  CurrencyCode,
  DEFAULT_CATEGORY_KEYS,
  DefaultExpenseCategory,
  Expense,
  ExpenseCategory,
  ExpenseInput,
  FIELD_LIMITS,
  FortnightSlot,
  Gift,
  GiftInput,
  GiftReminder,
  GiftReminderInput,
  Income,
  IncomeInput,
  Loan,
  LoanInput,
  RecurringExpense,
  RecurringExpenseInput,
  SortOption,
  UserSettings,
  UserSettingsInput,
} from '../types/finance';

/** Redondea de forma segura a 2 decimales evitando artefactos de punto flotante. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Formatea una cantidad monetaria en la divisa indicada, o la oculta si está activo el modo privacidad. */
export function formatMoney(amount: number, currency: CurrencyCode, masked = false): string {
  if (masked) {
    return '••••';
  }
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

/** Devuelve la etiqueta legible de una categoría base o personalizada. */
export function getCategoryLabel(category: ExpenseCategory): string {
  if (category in CATEGORY_LABELS) {
    return CATEGORY_LABELS[category as DefaultExpenseCategory];
  }
  return category.charAt(0).toUpperCase() + category.slice(1);
}

/** Combina las categorías base con las categorías personalizadas sin duplicados. */
export function getAllCategories(customCategories: string[] = []): string[] {
  const seen = new Set<string>(DEFAULT_CATEGORY_KEYS);
  const result: string[] = [...DEFAULT_CATEGORY_KEYS];
  for (const raw of customCategories) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

/** Obtiene la fecha local actual en formato `YYYY-MM-DD`. */
export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Convierte una cadena `YYYY-MM-DD` en un objeto `Date` en zona horaria local. */
export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Formatea un objeto `Date` local a `YYYY-MM-DD`. */
export function toLocalISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Indica si una fecha `YYYY-MM-DD` corresponde a un día entre semana (lunes a viernes). */
export function isWeekdayISO(isoDate: string): boolean {
  const day = parseLocalDate(isoDate).getDay(); // 0 = Dom, 1..5 = Lun..Vie, 6 = Sáb
  return day >= 1 && day <= 5;
}

/** Calcula la quincena correspondiente: `1` (días 1–15) o `2` (días 16–fin de mes). */
export function getFortnightSlotFromDate(isoDate: string): FortnightSlot {
  const dayOfMonth = parseLocalDate(isoDate).getDate();
  return dayOfMonth <= 15 ? 1 : 2;
}

/** Obtiene el prefijo mensual `YYYY-MM` a partir de una fecha ISO. */
export function getCurrentMonthPrefix(baseDate: string = getTodayISO()): string {
  return baseDate.slice(0, 7);
}

/** Desplaza un prefijo mensual `YYYY-MM` en `delta` meses. */
export function shiftMonthPrefix(monthPrefix: string, delta: number): string {
  const [y, m] = monthPrefix.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Devuelve el nombre legible del mes en español (ej. `Diciembre de 2026`). */
export function formatMonthLabel(monthPrefix: string): string {
  const [y, m] = monthPrefix.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  const raw = d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/** Formatea una fecha ISO de forma compacta en español (ej. `Lun, 22 dic`). */
export function formatShortDate(isoDate: string): string {
  const d = parseLocalDate(isoDate);
  const formatted = d.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Calcula cuántos días faltan desde hoy hasta una fecha futura (negativo si ya pasó). */
export function daysUntilISO(targetISO: string, fromISO: string = getTodayISO()): number {
  const a = parseLocalDate(fromISO);
  const b = parseLocalDate(targetISO);
  const diffMs = b.getTime() - a.getTime();
  return Math.round(diffMs / 86400000);
}

/** Devuelve el arreglo de los 7 días (Lunes a Domingo) de la semana que contiene `anchorISO`. */
export function getCurrentWeekDays(anchorISO: string = getTodayISO()): {
  iso: string;
  labelShort: string;
  dayNumber: number;
  isWeekday: boolean;
  isToday: boolean;
}[] {
  const anchor = parseLocalDate(anchorISO);
  const day = anchor.getDay();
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

/** Ordena cualquier arreglo con fecha y monto según el criterio `SortOption`. */
export function sortRecords<T>(
  items: T[],
  sortBy: SortOption,
  getDate: (item: T) => string,
  getAmount: (item: T) => number
): T[] {
  const copy = [...items];
  copy.sort((a, b) => {
    if (sortBy === 'reciente') return getDate(b).localeCompare(getDate(a));
    if (sortBy === 'antiguo') return getDate(a).localeCompare(getDate(b));
    if (sortBy === 'mayor') return getAmount(b) - getAmount(a);
    return getAmount(a) - getAmount(b);
  });
  return copy;
}

// ---------- Validadores sincronizados con Firestore Rules ----------

export function validateExpenseInput(input: ExpenseInput): string | null {
  const title = input.title.trim();
  if (!title || title.length > FIELD_LIMITS.titleMax) {
    return `Escribe un concepto entre 1 y ${FIELD_LIMITS.titleMax} caracteres.`;
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > FIELD_LIMITS.amountMax) {
    return 'Ingresa un monto válido mayor a 0.';
  }
  if (!input.category.trim() || input.category.trim().length > FIELD_LIMITS.categoryMax) {
    return `Selecciona una categoría válida (máx. ${FIELD_LIMITS.categoryMax} caracteres).`;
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

export function validateRecurringInput(input: RecurringExpenseInput): string | null {
  if (!input.title.trim() || input.title.trim().length > FIELD_LIMITS.titleMax) {
    return `Escribe el nombre del gasto fijo (máx. ${FIELD_LIMITS.titleMax} caracteres).`;
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > FIELD_LIMITS.amountMax) {
    return 'Ingresa un monto válido mayor a 0.';
  }
  if (!Number.isInteger(input.dueDay) || input.dueDay < 1 || input.dueDay > 31) {
    return 'Indica un día de pago entre 1 y 31.';
  }
  if (!FIELD_LIMITS.monthPattern.test(input.lastPaidMonth)) {
    return 'Mes de pago inválido.';
  }
  if (input.notes.trim().length > FIELD_LIMITS.notesMax) {
    return `La nota no puede superar ${FIELD_LIMITS.notesMax} caracteres.`;
  }
  return null;
}

export function validateGiftReminderInput(input: GiftReminderInput): string | null {
  if (!input.person.trim() || input.person.trim().length > FIELD_LIMITS.personMax) {
    return `Indica la persona (máx. ${FIELD_LIMITS.personMax} caracteres).`;
  }
  if (!input.occasion.trim() || input.occasion.trim().length > FIELD_LIMITS.occasionMax) {
    return `Indica la ocasión (máx. ${FIELD_LIMITS.occasionMax} caracteres).`;
  }
  if (!FIELD_LIMITS.datePattern.test(input.eventDate)) {
    return 'Selecciona la fecha del evento.';
  }
  if (!input.idea.trim() || input.idea.trim().length > FIELD_LIMITS.ideaMax) {
    return `Escribe una idea de regalo (máx. ${FIELD_LIMITS.ideaMax} caracteres).`;
  }
  if (
    !Number.isFinite(input.plannedBudget) ||
    input.plannedBudget < 0 ||
    input.plannedBudget > FIELD_LIMITS.amountMax
  ) {
    return 'El presupuesto planeado debe ser mayor o igual a 0.';
  }
  return null;
}

export function validateLoanInput(input: LoanInput): string | null {
  if (!input.person.trim() || input.person.trim().length > FIELD_LIMITS.personMax) {
    return `Indica la persona (máx. ${FIELD_LIMITS.personMax} caracteres).`;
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
  if (
    input.customCategories &&
    input.customCategories.length > FIELD_LIMITS.customCategoriesMax
  ) {
    return `Puedes crear máximo ${FIELD_LIMITS.customCategoriesMax} categorías personalizadas.`;
  }
  return null;
}

// ---------- Analítica derivada ----------

/**
 * Calcula los totales del mes seleccionado, cortes quincenales (1ª y 2ª),
 * desglose por categoría, comparativa contra el mes anterior y presupuesto diario disponible.
 */
export function computeMonthSummary(
  monthPrefix: string,
  expenses: Expense[],
  incomes: Income[],
  gifts: Gift[]
) {
  const monthExpenses = expenses.filter((e) => e.date.startsWith(monthPrefix));
  const monthIncomes = incomes.filter((i) => i.date.startsWith(monthPrefix));
  const monthGifts = gifts.filter((g) => g.date.startsWith(monthPrefix));

  const prevMonthPrefix = shiftMonthPrefix(monthPrefix, -1);
  const prevMonthExpenseTotal = expenses
    .filter((e) => e.date.startsWith(prevMonthPrefix))
    .reduce((sum, e) => sum + e.amount, 0);

  const totalExpenseBase = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const weekdayExpense = monthExpenses
    .filter((e) => e.isWeekday)
    .reduce((sum, e) => sum + e.amount, 0);
  const weekendExpense = monthExpenses
    .filter((e) => !e.isWeekday)
    .reduce((sum, e) => sum + e.amount, 0);

  const fortnight1Expense = monthExpenses
    .filter((e) => getFortnightSlotFromDate(e.date) === 1)
    .reduce((sum, e) => sum + e.amount, 0);
  const fortnight2Expense = monthExpenses
    .filter((e) => getFortnightSlotFromDate(e.date) === 2)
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

  const categoryMap = new Map<string, number>();
  for (const e of monthExpenses) {
    categoryMap.set(e.category, (categoryMap.get(e.category) || 0) + e.amount);
  }
  const categoryBreakdown = Array.from(categoryMap.entries())
    .map(([category, amount]) => ({
      category,
      label: getCategoryLabel(category),
      amount: roundMoney(amount),
      pct: totalExpenseBase > 0 ? Math.round((amount / totalExpenseBase) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const totalIncomes = roundMoney(totalIncomesBase + giftIncomesCashflow);
  const totalExpenses = roundMoney(totalExpenseBase + giftExpensesCashflow);
  const balance = roundMoney(totalIncomes - totalExpenses);

  const expenseDeltaPct =
    prevMonthExpenseTotal > 0
      ? Math.round(((totalExpenseBase - prevMonthExpenseTotal) / prevMonthExpenseTotal) * 100)
      : null;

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
    prevMonthExpenseTotal: roundMoney(prevMonthExpenseTotal),
    expenseDeltaPct,
    weekdayExpense: roundMoney(weekdayExpense),
    weekendExpense: roundMoney(weekendExpense),
    fortnight1Expense: roundMoney(fortnight1Expense),
    fortnight2Expense: roundMoney(fortnight2Expense),
    giftExpensesCashflow: roundMoney(giftExpensesCashflow),
    giftIncomesCashflow: roundMoney(giftIncomesCashflow),
    fortnight1Income: roundMoney(fortnight1Income),
    fortnight2Income: roundMoney(fortnight2Income),
    monthlyIncome: roundMoney(monthlyIncome),
    extraIncome: roundMoney(extraIncome),
    giftsReceivedCount: giftsReceived.length,
    giftsGivenCount: giftsGiven.length,
    giftsReceivedValue: roundMoney(giftsReceived.reduce((s, g) => s + g.estimatedValue, 0)),
    giftsGivenValue: roundMoney(giftsGiven.reduce((s, g) => s + g.estimatedValue, 0)),
    categoryBreakdown,
    balance,
    averageDailyExpense,
  };
}

/**
 * Calcula el presupuesto diario disponible para hoy según la meta semanal o quincenal activa.
 */
export function computeDailyAllowance(
  weeklyBudget: number,
  fortnightlyTarget: number,
  expenses: Expense[]
): { amount: number; sourceLabel: string; remainingDays: number } | null {
  const today = getTodayISO();
  const todayDate = parseLocalDate(today);

  if (weeklyBudget > 0) {
    const weekDays = getCurrentWeekDays(today);
    const isoSet = new Set(weekDays.map((d) => d.iso));
    const spentThisWeek = expenses
      .filter((e) => isoSet.has(e.date))
      .reduce((sum, e) => sum + e.amount, 0);
    const dayOfWeek = todayDate.getDay(); // 0=Dom..6=Sáb
    const remainingDays = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
    return {
      amount: roundMoney(Math.max(0, weeklyBudget - spentThisWeek) / remainingDays),
      sourceLabel: 'según tu meta semanal',
      remainingDays,
    };
  }

  if (fortnightlyTarget > 0) {
    const monthPrefix = getCurrentMonthPrefix(today);
    const slot = getFortnightSlotFromDate(today);
    const dayOfMonth = todayDate.getDate();
    const daysInMonth = new Date(todayDate.getFullYear(), todayDate.getMonth() + 1, 0).getDate();
    const remainingDays = slot === 1 ? 16 - dayOfMonth : daysInMonth - dayOfMonth + 1;
    const spentThisFortnight = expenses
      .filter((e) => e.date.startsWith(monthPrefix) && getFortnightSlotFromDate(e.date) === slot)
      .reduce((sum, e) => sum + e.amount, 0);
    return {
      amount: roundMoney(Math.max(0, fortnightlyTarget - spentThisFortnight) / Math.max(1, remainingDays)),
      sourceLabel: slot === 1 ? 'según tu meta de 1ª quincena' : 'según tu meta de 2ª quincena',
      remainingDays: Math.max(1, remainingDays),
    };
  }

  return null;
}

// ---------- Exportación CSV y Respaldo JSON ----------

function escapeCSV(value: string | number | boolean): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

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
  loans: Loan[]
): string {
  const payload: BackupPayload = {
    version: 1,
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
  };

  return JSON.stringify(payload, null, 2);
}

/** Dispara la descarga de un archivo de texto (CSV o JSON) en el navegador. */
export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([mimeType.includes('csv') ? `\uFEFF${content}` : content], {
    type: mimeType,
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
