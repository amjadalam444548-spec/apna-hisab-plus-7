import type { Currency, HomeHisabPeriod, Transaction } from '../../core/types/types';
import { getTodayISO } from './accounting';
import { isDateInPeriod } from './businessAccounting';

export type FinancialOverviewStatus =
  | 'empty'
  | 'healthy'
  | 'no_income_expenses'
  | 'over_budget';

export interface FinancialOverviewStats {
  totalIncome: number;
  totalExpenses: number;
  /** Signed balance: Total Income - Total Expenses (negative when over budget) */
  availableBalance: number;
  /** Clamped non-negative remaining budget for display inside the blue chart segment */
  remainingDisplay: number;
  /** Positive deficit amount when expenses exceed income */
  deficitAmount: number;
  status: FinancialOverviewStatus;
  /** Exact (Total Expenses / Total Income) * 100 when totalIncome > 0, else null */
  expensePercent: number | null;
  /** Clamped non-negative (Remaining / Total Income) * 100 when totalIncome > 0, else null */
  remainingPercent: number | null;
  /** 0..100 sweep percentage for the RED chart segment */
  chartExpenseRatio: number;
  /** 0..100 sweep percentage for the BLUE chart segment */
  chartRemainingRatio: number;
}

export interface HomeHisabSummary {
  transactions: Transaction[];
  incomeCount: number;
  expenseCount: number;
  overview: FinancialOverviewStats;
}

/**
 * Computes strictly two-segment Financial Overview statistics:
 * BLUE = Remaining Available Balance, RED = Total Expenses.
 * Income is used as the total budget denominator and never returned as a chart segment.
 * Handles zero income, negative values, NaN, and over-budget deficits safely.
 */
export function computeFinancialOverview(
  rawIncome: number,
  rawExpenses: number
): FinancialOverviewStats {
  const totalIncome = Number.isFinite(rawIncome) && rawIncome > 0 ? rawIncome : 0;
  const totalExpenses = Number.isFinite(rawExpenses) && rawExpenses > 0 ? rawExpenses : 0;
  const availableBalance = totalIncome - totalExpenses;
  const remainingDisplay = Math.max(0, availableBalance);
  const deficitAmount = availableBalance < 0 ? Math.abs(availableBalance) : 0;

  if (totalIncome <= 0 && totalExpenses <= 0) {
    return {
      totalIncome: 0,
      totalExpenses: 0,
      availableBalance: 0,
      remainingDisplay: 0,
      deficitAmount: 0,
      status: 'empty',
      expensePercent: null,
      remainingPercent: null,
      chartExpenseRatio: 0,
      chartRemainingRatio: 0,
    };
  }

  if (totalIncome <= 0 && totalExpenses > 0) {
    return {
      totalIncome: 0,
      totalExpenses,
      availableBalance,
      remainingDisplay: 0,
      deficitAmount: totalExpenses,
      status: 'no_income_expenses',
      expensePercent: null,
      remainingPercent: 0,
      chartExpenseRatio: 100,
      chartRemainingRatio: 0,
    };
  }

  const rawExpensePct = (totalExpenses / totalIncome) * 100;

  if (totalExpenses > totalIncome) {
    return {
      totalIncome,
      totalExpenses,
      availableBalance,
      remainingDisplay: 0,
      deficitAmount,
      status: 'over_budget',
      expensePercent: rawExpensePct,
      remainingPercent: 0,
      chartExpenseRatio: 100,
      chartRemainingRatio: 0,
    };
  }

  const clampedExpenseRatio = Math.min(100, Math.max(0, rawExpensePct));
  const remainingRatio = Math.max(0, 100 - clampedExpenseRatio);

  return {
    totalIncome,
    totalExpenses,
    availableBalance,
    remainingDisplay,
    deficitAmount: 0,
    status: 'healthy',
    expensePercent: clampedExpenseRatio,
    remainingPercent: remainingRatio,
    chartExpenseRatio: clampedExpenseRatio,
    chartRemainingRatio: remainingRatio,
  };
}

/**
 * Filters existing household income & expense records for the given currency and period.
 * Never mutates or deletes stored transactions.
 */
export function filterHomeHisabTransactions(
  transactions: Transaction[],
  currency: Currency,
  period: HomeHisabPeriod,
  todayISO: string = getTodayISO()
): Transaction[] {
  return transactions
    .filter(
      (tx) =>
        tx.currency === currency &&
        (tx.type === 'income' || tx.type === 'expense') &&
        isDateInPeriod(tx.date, period, todayISO)
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

/**
 * Full household summary powering the Home Hisab page and Financial Overview donut chart.
 */
export function computeHomeHisabSummary(
  transactions: Transaction[],
  currency: Currency,
  period: HomeHisabPeriod,
  todayISO: string = getTodayISO()
): HomeHisabSummary {
  const filtered = filterHomeHisabTransactions(transactions, currency, period, todayISO);
  let totalIncome = 0;
  let totalExpenses = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const tx of filtered) {
    const amt = Number.isFinite(tx.amount) && tx.amount > 0 ? tx.amount : 0;
    if (tx.type === 'income') {
      totalIncome += amt;
      incomeCount += 1;
    } else if (tx.type === 'expense') {
      totalExpenses += amt;
      expenseCount += 1;
    }
  }

  return {
    transactions: filtered,
    incomeCount,
    expenseCount,
    overview: computeFinancialOverview(totalIncome, totalExpenses),
  };
}
