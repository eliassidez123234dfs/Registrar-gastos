import { Timestamp } from 'firebase/firestore';

export type CurrencyCode = 'MXN' | 'USD' | 'COP' | 'EUR' | 'ARS' | 'CLP';

export type ExpenseCategory =
  | 'comida'
  | 'transporte'
  | 'servicios'
  | 'hogar'
  | 'salud'
  | 'ocio'
  | 'otros';

export type PaymentMethod = 'efectivo' | 'debito' | 'credito' | 'transferencia';

export type IncomeFrequency = 'quincenal' | 'mensual' | 'extra';

export type FortnightSlot = 0 | 1 | 2;

export type GiftDirection = 'recibido' | 'dado';

export type GiftKind = 'dinero' | 'objeto';

export type ActiveTab = 'resumen' | 'gastos' | 'ingresos' | 'regalos' | 'ajustes';

export type QuickAddMode = 'gasto' | 'ingreso' | 'regalo';

export interface UserSettings {
  userId: string;
  displayName: string;
  currency: CurrencyCode;
  weeklyBudget: number;
  fortnightlyTarget: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Expense {
  id: string;
  userId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  isWeekday: boolean;
  notes: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Income {
  id: string;
  userId: string;
  source: string;
  amount: number;
  frequency: IncomeFrequency;
  fortnightSlot: FortnightSlot;
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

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
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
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

export interface UserSettingsInput {
  displayName: string;
  currency: CurrencyCode;
  weeklyBudget: number;
  fortnightlyTarget: number;
}

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  titleMax: 80,
  giftTitleMax: 100,
  sourceMax: 80,
  personMax: 80,
  occasionMax: 60,
  notesMax: 280,
  displayNameMax: 80,
  amountMax: 99999999,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export const CURRENCY_OPTIONS: { code: CurrencyCode; label: string; locale: string }[] = [
  { code: 'MXN', label: 'MXN · Peso mexicano', locale: 'es-MX' },
  { code: 'COP', label: 'COP · Peso colombiano', locale: 'es-CO' },
  { code: 'USD', label: 'USD · Dólar estadounidense', locale: 'es-US' },
  { code: 'EUR', label: 'EUR · Euro', locale: 'es-ES' },
  { code: 'ARS', label: 'ARS · Peso argentino', locale: 'es-AR' },
  { code: 'CLP', label: 'CLP · Peso chileno', locale: 'es-CL' },
];

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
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

export const FREQUENCY_LABELS: Record<IncomeFrequency, string> = {
  quincenal: 'Quincenal',
  mensual: 'Mensual',
  extra: 'Extra',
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
