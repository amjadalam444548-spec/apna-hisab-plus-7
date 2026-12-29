import type {
  BusinessEntry,
  BusinessLoan,
  BusinessPeriod,
  Currency,
} from '../../core/types/types';
import { getTodayISO } from './accounting';

export interface BusinessSummary {
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  openingCash: number;
  loansGivenPrincipal: number;
  loansTakenPrincipal: number;
  repaymentsReceived: number;
  repaymentsPaid: number;
  currentBalance: number;
  loansGivenDue: number;
  loansTakenDue: number;
  earningCount: number;
  expenseCount: number;
  givenLoanCount: number;
  takenLoanCount: number;
}

export function getLoanRepaidTotal(loan: BusinessLoan): number {
  return (loan.repayments ?? []).reduce(
    (sum, r) => sum + (Number.isFinite(r.amount) && r.amount > 0 ? r.amount : 0),
    0
  );
}

export function getLoanOutstanding(loan: BusinessLoan): number {
  const repaid = getLoanRepaidTotal(loan);
  return Math.max(0, loan.principalAmount - repaid);
}

export function isDateInPeriod(dateISO: string, period: BusinessPeriod, todayISO = getTodayISO()): boolean {
  if (period === 'all') return true;
  if (!dateISO) return false;
  if (period === 'daily') return dateISO === todayISO;
  if (period === 'monthly') return dateISO.slice(0, 7) === todayISO.slice(0, 7);
  // weekly: last 7 calendar days inclusive (today - 6 days .. today)
  const target = new Date(`${dateISO}T00:00:00`);
  const today = new Date(`${todayISO}T00:00:00`);
  const diffDays = (today.getTime() - target.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays < 7;
}

/**
 * Pure accounting calculator for the Business section.
 * Strictly separates income/expenses from loans/repayments so nothing is ever double-counted.
 */
export function computeBusinessSummary(
  entries: BusinessEntry[],
  loans: BusinessLoan[],
  currency: Currency,
  period: BusinessPeriod,
  openingCash = 0
): BusinessSummary {
  const todayISO = getTodayISO();
  const safeOpening = Number.isFinite(openingCash) ? openingCash : 0;

  const currencyEntries = entries.filter((e) => e.currency === currency);
  const currencyLoans = loans.filter((l) => l.currency === currency);

  let totalIncome = 0;
  let totalExpenses = 0;
  let earningCount = 0;
  let expenseCount = 0;

  for (const e of currencyEntries) {
    if (!isDateInPeriod(e.date, period, todayISO)) continue;
    const amt = Number.isFinite(e.amount) && e.amount > 0 ? e.amount : 0;
    if (e.kind === 'earning') {
      totalIncome += amt;
      earningCount += 1;
    } else {
      totalExpenses += amt;
      expenseCount += 1;
    }
  }

  let loansGivenPrincipal = 0;
  let loansTakenPrincipal = 0;
  let repaymentsReceived = 0;
  let repaymentsPaid = 0;
  let loansGivenDue = 0;
  let loansTakenDue = 0;
  let givenLoanCount = 0;
  let takenLoanCount = 0;

  for (const l of currencyLoans) {
    const principal = Number.isFinite(l.principalAmount) && l.principalAmount > 0 ? l.principalAmount : 0;
    const outstanding = getLoanOutstanding(l);
    if (l.direction === 'given') {
      loansGivenDue += outstanding;
      givenLoanCount += 1;
      if (isDateInPeriod(l.date, period, todayISO)) {
        loansGivenPrincipal += principal;
      }
      for (const r of l.repayments ?? []) {
        if (isDateInPeriod(r.date, period, todayISO)) {
          repaymentsReceived += Number.isFinite(r.amount) && r.amount > 0 ? r.amount : 0;
        }
      }
    } else {
      loansTakenDue += outstanding;
      takenLoanCount += 1;
      if (isDateInPeriod(l.date, period, todayISO)) {
        loansTakenPrincipal += principal;
      }
      for (const r of l.repayments ?? []) {
        if (isDateInPeriod(r.date, period, todayISO)) {
          repaymentsPaid += Number.isFinite(r.amount) && r.amount > 0 ? r.amount : 0;
        }
      }
    }
  }

  // Exact formula: Opening Cash + Business Income - Business Expenses
  //                + Loans Taken - Loans Given + Loan Repayments Received - Loan Repayments Paid
  const currentBalance =
    (period === 'all' ? safeOpening : 0) +
    totalIncome -
    totalExpenses +
    loansTakenPrincipal -
    loansGivenPrincipal +
    repaymentsReceived -
    repaymentsPaid;

  return {
    totalIncome,
    totalExpenses,
    netProfit: totalIncome - totalExpenses,
    openingCash: safeOpening,
    loansGivenPrincipal,
    loansTakenPrincipal,
    repaymentsReceived,
    repaymentsPaid,
    currentBalance,
    loansGivenDue,
    loansTakenDue,
    earningCount,
    expenseCount,
    givenLoanCount,
    takenLoanCount,
  };
}

export interface DailyProfitRow {
  date: string;
  income: number;
  expenses: number;
  profit: number;
}

export function computeDailyProfitHistory(
  entries: BusinessEntry[],
  currency: Currency,
  period: BusinessPeriod
): DailyProfitRow[] {
  const todayISO = getTodayISO();
  const map = new Map<string, { income: number; expenses: number }>();

  for (const e of entries) {
    if (e.currency !== currency || !isDateInPeriod(e.date, period, todayISO)) continue;
    const row = map.get(e.date) ?? { income: 0, expenses: 0 };
    if (e.kind === 'earning') row.income += e.amount;
    else row.expenses += e.amount;
    map.set(e.date, row);
  }

  return Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, val]) => ({
      date,
      income: val.income,
      expenses: val.expenses,
      profit: val.income - val.expenses,
    }));
}

export interface BusinessActivityRow {
  id: string;
  date: string;
  createdAt: number;
  kind: 'earning' | 'expense' | 'loan_given' | 'loan_taken' | 'repayment_received' | 'repayment_paid';
  title: string;
  subtitle: string;
  amount: number;
  isCashIn: boolean;
  currency: Currency;
}

export function buildBusinessActivityFeed(
  entries: BusinessEntry[],
  loans: BusinessLoan[],
  currency: Currency,
  period: BusinessPeriod
): BusinessActivityRow[] {
  const todayISO = getTodayISO();
  const rows: BusinessActivityRow[] = [];

  for (const e of entries) {
    if (e.currency !== currency || !isDateInPeriod(e.date, period, todayISO)) continue;
    rows.push({
      id: e.id,
      date: e.date,
      createdAt: e.createdAt,
      kind: e.kind,
      title: e.description,
      subtitle: [e.kind === 'earning' ? 'Earning' : e.category || 'Expense', e.customerName, e.paymentMethod]
        .filter(Boolean)
        .join(' · '),
      amount: e.amount,
      isCashIn: e.kind === 'earning',
      currency: e.currency,
    });
  }

  for (const l of loans) {
    if (l.currency !== currency) continue;
    if (isDateInPeriod(l.date, period, todayISO)) {
      rows.push({
        id: l.id,
        date: l.date,
        createdAt: l.createdAt,
        kind: l.direction === 'given' ? 'loan_given' : 'loan_taken',
        title: `${l.direction === 'given' ? 'Loan Given' : 'Loan Taken'} — ${l.partyName}`,
        subtitle: l.description || (l.direction === 'given' ? 'Qarz Diya' : 'Qarz Liya'),
        amount: l.principalAmount,
        isCashIn: l.direction === 'taken',
        currency: l.currency,
      });
    }
    for (const r of l.repayments ?? []) {
      if (!isDateInPeriod(r.date, period, todayISO)) continue;
      rows.push({
        id: r.id,
        date: r.date,
        createdAt: r.createdAt,
        kind: l.direction === 'given' ? 'repayment_received' : 'repayment_paid',
        title: `${l.direction === 'given' ? 'Repayment Received' : 'Repayment Paid'} — ${l.partyName}`,
        subtitle: r.note || r.paymentMethod,
        amount: r.amount,
        isCashIn: l.direction === 'given',
        currency: l.currency,
      });
    }
  }

  return rows.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}
