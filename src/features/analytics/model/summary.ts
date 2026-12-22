import {
  Expense,
  getCategoryLabel,
  getFortnightSlotFromDate,
  Gift,
  Income,
} from '../../../entities/finance';
import {
  getCurrentMonthPrefix,
  getCurrentWeekDays,
  getTodayISO,
  parseLocalDate,
  shiftMonthPrefix,
} from '../../../shared/lib/date';
import { roundMoney } from '../../../shared/lib/number';

export interface CategoryBreakdownItem {
  category: string;
  label: string;
  amount: number;
  pct: number;
}

export interface MonthSummary {
  monthExpenses: Expense[];
  monthIncomes: Income[];
  monthGifts: Gift[];
  totalIncomes: number;
  totalIncomesBase: number;
  totalExpenses: number;
  totalExpenseBase: number;
  prevMonthExpenseTotal: number;
  expenseDeltaPct: number | null;
  weekdayExpense: number;
  weekendExpense: number;
  fortnight1Expense: number;
  fortnight2Expense: number;
  giftExpensesCashflow: number;
  giftIncomesCashflow: number;
  fortnight1Income: number;
  fortnight2Income: number;
  monthlyIncome: number;
  extraIncome: number;
  giftsReceivedCount: number;
  giftsGivenCount: number;
  giftsReceivedValue: number;
  giftsGivenValue: number;
  categoryBreakdown: CategoryBreakdownItem[];
  balance: number;
  averageDailyExpense: number;
}

export interface IncomeTotals {
  q1: number;
  q2: number;
  monthly: number;
  extra: number;
  all: number;
}

/** Calcula los totales de ingresos por corte quincenal, mensual y extra (evita duplicación en IncomesView). */
export function computeIncomeTotals(incomes: Income[]): IncomeTotals {
  const q1 = incomes
    .filter((i) => i.frequency === 'quincenal' && i.fortnightSlot === 1)
    .reduce((sum, i) => sum + i.amount, 0);
  const q2 = incomes
    .filter((i) => i.frequency === 'quincenal' && i.fortnightSlot === 2)
    .reduce((sum, i) => sum + i.amount, 0);
  const monthly = incomes
    .filter((i) => i.frequency === 'mensual')
    .reduce((sum, i) => sum + i.amount, 0);
  const extra = incomes
    .filter((i) => i.frequency === 'extra')
    .reduce((sum, i) => sum + i.amount, 0);

  return {
    q1: roundMoney(q1),
    q2: roundMoney(q2),
    monthly: roundMoney(monthly),
    extra: roundMoney(extra),
    all: roundMoney(q1 + q2 + monthly + extra),
  };
}

/**
 * Calcula los totales del mes seleccionado, cortes quincenales (1ª y 2ª),
 * desglose por categoría y comparativa contra el mes anterior.
 */
export function computeMonthSummary(
  monthPrefix: string,
  expenses: Expense[],
  incomes: Income[],
  gifts: Gift[]
): MonthSummary {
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

  const incomeTotals = computeIncomeTotals(monthIncomes);
  const giftsReceived = monthGifts.filter((g) => g.direction === 'recibido');
  const giftsGiven = monthGifts.filter((g) => g.direction === 'dado');

  const categoryMap = new Map<string, number>();
  for (const e of monthExpenses) {
    categoryMap.set(e.category, (categoryMap.get(e.category) || 0) + e.amount);
  }
  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(categoryMap.entries())
    .map(([category, amount]) => ({
      category,
      label: getCategoryLabel(category),
      amount: roundMoney(amount),
      pct: totalExpenseBase > 0 ? Math.round((amount / totalExpenseBase) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const totalIncomes = roundMoney(incomeTotals.all + giftIncomesCashflow);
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
    totalIncomesBase: incomeTotals.all,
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
    fortnight1Income: incomeTotals.q1,
    fortnight2Income: incomeTotals.q2,
    monthlyIncome: incomeTotals.monthly,
    extraIncome: incomeTotals.extra,
    giftsReceivedCount: giftsReceived.length,
    giftsGivenCount: giftsGiven.length,
    giftsReceivedValue: roundMoney(giftsReceived.reduce((s, g) => s + g.estimatedValue, 0)),
    giftsGivenValue: roundMoney(giftsGiven.reduce((s, g) => s + g.estimatedValue, 0)),
    categoryBreakdown,
    balance,
    averageDailyExpense,
  };
}

export interface DailyAllowance {
  amount: number;
  sourceLabel: string;
  remainingDays: number;
}

/** Calcula el presupuesto diario disponible para hoy según la meta semanal o quincenal activa. */
export function computeDailyAllowance(
  weeklyBudget: number,
  fortnightlyTarget: number,
  expenses: Expense[]
): DailyAllowance | null {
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
