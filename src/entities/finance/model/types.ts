import type { Timestamp } from 'firebase/firestore';

/** Códigos de divisa ISO 4217 soportados en la aplicación. */
export type CurrencyCode = 'MXN' | 'USD' | 'COP' | 'EUR' | 'ARS' | 'CLP';

/** Categorías base predefinidas para gastos cotidianos. */
export type DefaultExpenseCategory =
  | 'comida'
  | 'transporte'
  | 'servicios'
  | 'hogar'
  | 'salud'
  | 'ocio'
  | 'otros';

/** Categoría de gasto: puede ser una predefinida o una personalizada creada por el usuario. */
export type ExpenseCategory = DefaultExpenseCategory | string;

/** Métodos de pago admitidos en gastos y pagos fijos. */
export type PaymentMethod = 'efectivo' | 'debito' | 'credito' | 'transferencia';

/** Frecuencia de un registro de ingreso. */
export type IncomeFrequency = 'quincenal' | 'mensual' | 'extra';

/** Corte quincenal: `1` (días 1–15), `2` (días 16–fin de mes) o `0` (no aplica). */
export type FortnightSlot = 0 | 1 | 2;

/** Dirección de un regalo: recibido por el usuario o entregado a otra persona. */
export type GiftDirection = 'recibido' | 'dado';

/** Modalidad de un regalo: dinero en efectivo/transferencia u objeto físico. */
export type GiftKind = 'dinero' | 'objeto';

/** Dirección de un préstamo rápido. */
export type LoanDirection = 'me_deben' | 'debo';

/** Estado de liquidación de un préstamo rápido. */
export type LoanStatus = 'pendiente' | 'pagado';

/** Tipo de ahorro: en entidad financiera o ahorro físico en efectivo. */
export type SavingsKind = 'entidad' | 'fisico';

/** Tipo de movimiento en una cuenta de ahorro. */
export type SavingsMovementType = 'deposito' | 'rendimiento' | 'retiro';

/** Vistas principales de navegación dentro de Claro. */
export type ActiveTab =
  | 'resumen'
  | 'gastos'
  | 'ingresos'
  | 'ahorros'
  | 'regalos'
  | 'prestamos'
  | 'ajustes';

/** Pestañas disponibles dentro del modal de registro rápido. */
export type QuickAddMode = 'gasto' | 'ingreso' | 'regalo';

/** Criterios de ordenamiento compartidos entre listas. */
export type SortOption = 'reciente' | 'antiguo' | 'mayor' | 'menor';

/** Alias de marca temporal compatible con documentos existentes de Firestore. */
export type RecordTimestamp = Timestamp;

/** Preferencias personales y metas de presupuesto almacenadas en `/users/{uid}`. */
export interface UserSettings {
  userId: string;
  displayName: string;
  currency: CurrencyCode;
  weeklyBudget: number;
  fortnightlyTarget: number;
  customCategories?: string[];
  createdAt: RecordTimestamp;
  updatedAt: RecordTimestamp;
}

/** Gasto diario, entre semana (L–V) o de fin de semana (S–D). */
export interface Expense {
  id: string;
  userId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  date: string;
  isWeekday: boolean;
  notes: string;
  createdAt: RecordTimestamp;
  updatedAt: RecordTimestamp;
}

/** Ingreso quincenal ("la 15"), mensual o extraordinario. */
export interface Income {
  id: string;
  userId: string;
  source: string;
  amount: number;
  frequency: IncomeFrequency;
  fortnightSlot: FortnightSlot;
  date: string;
  notes: string;
  createdAt: RecordTimestamp;
  updatedAt: RecordTimestamp;
}

/** Regalo recibido o dado, con impacto opcional en el balance del mes. */
export interface Gift {
  id: string;
  userId: string;
  direction: GiftDirection;
  person: string;
  occasion: string;
  kind: GiftKind;
  title: string;
  estimatedValue: number;
  includeInCashflow: boolean;
  date: string;
  notes: string;
  createdAt: RecordTimestamp;
  updatedAt: RecordTimestamp;
}

/** Gasto fijo o suscripción recurrente mensual. */
export interface RecurringExpense {
  id: string;
  userId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  dueDay: number;
  lastPaidMonth: string; // '' o 'YYYY-MM'
  notes: string;
  createdAt: RecordTimestamp;
  updatedAt: RecordTimestamp;
}

/** Recordatorio o wishlist de próximo regalo. */
export interface GiftReminder {
  id: string;
  userId: string;
  person: string;
  occasion: string;
  eventDate: string;
  idea: string;
  plannedBudget: number;
  notes: string;
  createdAt: RecordTimestamp;
  updatedAt: RecordTimestamp;
}

/** Préstamo rápido entre personas (me deben o debo). */
export interface Loan {
  id: string;
  userId: string;
  direction: LoanDirection;
  person: string;
  amount: number;
  date: string;
  status: LoanStatus;
  notes: string;
  createdAt: RecordTimestamp;
  updatedAt: RecordTimestamp;
}

/** Cuenta de ahorro en una entidad financiera o ahorro físico (alcancía, sobre, efectivo). */
export interface SavingsAccount {
  id: string;
  userId: string;
  name: string;
  kind: SavingsKind;
  institution: string;
  balance: number;
  goalAmount: number;
  annualRate: number;
  applies4x1000: boolean;
  notes: string;
  createdAt: RecordTimestamp;
  updatedAt: RecordTimestamp;
}

/** Movimiento registrado sobre una cuenta de ahorro: aporte, rendimiento o retiro con posible 4x1000. */
export interface SavingsMovement {
  id: string;
  userId: string;
  accountId: string;
  accountName: string;
  accountKind: SavingsKind;
  type: SavingsMovementType;
  amount: number;
  taxAmount: number;
  date: string;
  notes: string;
  createdAt: RecordTimestamp;
  updatedAt: RecordTimestamp;
}

export interface ExpenseInput {
  title: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  date: string;
  notes: string;
}

export interface IncomeInput {
  source: string;
  amount: number;
  frequency: IncomeFrequency;
  fortnightSlot: FortnightSlot;
  date: string;
  notes: string;
}

export interface GiftInput {
  direction: GiftDirection;
  person: string;
  occasion: string;
  kind: GiftKind;
  title: string;
  estimatedValue: number;
  includeInCashflow: boolean;
  date: string;
  notes: string;
}

export interface RecurringExpenseInput {
  title: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  dueDay: number;
  lastPaidMonth: string;
  notes: string;
}

export interface GiftReminderInput {
  person: string;
  occasion: string;
  eventDate: string;
  idea: string;
  plannedBudget: number;
  notes: string;
}

export interface LoanInput {
  direction: LoanDirection;
  person: string;
  amount: number;
  date: string;
  status: LoanStatus;
  notes: string;
}

export interface SavingsAccountInput {
  name: string;
  kind: SavingsKind;
  institution: string;
  balance: number;
  goalAmount: number;
  annualRate: number;
  applies4x1000: boolean;
  notes: string;
}

export interface SavingsMovementInput {
  accountId: string;
  accountName: string;
  accountKind: SavingsKind;
  type: SavingsMovementType;
  amount: number;
  taxAmount: number;
  date: string;
  notes: string;
}

export interface UserSettingsInput {
  displayName: string;
  currency: CurrencyCode;
  weeklyBudget: number;
  fortnightlyTarget: number;
  customCategories?: string[];
}

/** Formato serializable usado para exportar e importar respaldos JSON. */
export interface BackupPayload {
  version: number;
  exportedAt: string;
  settings?: {
    displayName: string;
    currency: CurrencyCode;
    weeklyBudget: number;
    fortnightlyTarget: number;
    customCategories: string[];
  };
  expenses: ExpenseInput[];
  incomes: IncomeInput[];
  gifts: GiftInput[];
  recurringExpenses: RecurringExpenseInput[];
  giftReminders: GiftReminderInput[];
  loans: LoanInput[];
  savingsAccounts?: SavingsAccountInput[];
  savingsMovements?: SavingsMovementInput[];
}

/**
 * Límites y patrones de validación sincronizados con `firebase-blueprint.json`
 * y `firestore.rules` para garantizar integridad cliente-servidor.
 */
export const FIELD_LIMITS = {
  titleMax: 80,
  giftTitleMax: 100,
  sourceMax: 80,
  personMax: 80,
  occasionMax: 60,
  ideaMax: 100,
  categoryMax: 30,
  customCategoriesMax: 12,
  notesMax: 280,
  displayNameMax: 80,
  savingsNameMax: 80,
  institutionMax: 80,
  annualRateMax: 100,
  taxRate4x1000: 0.004,
  amountMax: 99999999,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
  monthPattern: /^(|\d{4}-\d{2})$/,
} as const;

export const CURRENCY_OPTIONS: { code: CurrencyCode; label: string; locale: string }[] = [
  { code: 'MXN', label: 'MXN · Peso mexicano', locale: 'es-MX' },
  { code: 'COP', label: 'COP · Peso colombiano', locale: 'es-CO' },
  { code: 'USD', label: 'USD · Dólar estadounidense', locale: 'es-US' },
  { code: 'EUR', label: 'EUR · Euro', locale: 'es-ES' },
  { code: 'ARS', label: 'ARS · Peso argentino', locale: 'es-AR' },
  { code: 'CLP', label: 'CLP · Peso chileno', locale: 'es-CL' },
];

export const DEFAULT_CATEGORY_KEYS: DefaultExpenseCategory[] = [
  'comida',
  'transporte',
  'servicios',
  'hogar',
  'salud',
  'ocio',
  'otros',
];

export const CATEGORY_LABELS: Record<DefaultExpenseCategory, string> = {
  comida: 'Comida',
  transporte: 'Transporte',
  servicios: 'Servicios',
  hogar: 'Hogar',
  salud: 'Salud',
  ocio: 'Ocio',
  otros: 'Otros',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  efectivo: 'Efectivo',
  debito: 'Débito',
  credito: 'Crédito',
  transferencia: 'Transferencia',
};

export const PAYMENT_METHODS: PaymentMethod[] = Object.keys(
  PAYMENT_METHOD_LABELS
) as PaymentMethod[];

export const FREQUENCY_LABELS: Record<IncomeFrequency, string> = {
  quincenal: 'Quincenal',
  mensual: 'Mensual',
  extra: 'Extra',
};

export const SORT_LABELS: Record<SortOption, string> = {
  reciente: 'Más reciente',
  antiguo: 'Más antiguo',
  mayor: 'Mayor monto',
  menor: 'Menor monto',
};

export const OCCASION_SUGGESTIONS = [
  'Cumpleaños',
  'Navidad',
  'Aniversario',
  'Graduación',
  'Agradecimiento',
  'Visita',
  'Sin ocasión especial',
];
