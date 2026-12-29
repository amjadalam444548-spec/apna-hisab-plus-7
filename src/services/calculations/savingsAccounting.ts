import type { Currency, SavingsEntry, SavingsGoal } from '../../core/types/types';
import { getTodayISO } from './accounting';

export type DailyPlanStatus =
  | 'completed'
  | 'active'
  | 'due_today'
  | 'overdue'
  | 'no_target'
  | 'no_date';

export interface SavingsGoalSummary {
  goalId: string;
  baseline: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalSaved: number; // baseline + deposits - withdrawals (never double-counted)
  targetAmount: number;
  targetDate?: string;
  remainingAmount: number;
  progressPercent: number; // clamped 0–100 for bar width
  rawProgressPercent: number; // uncapped e.g. 115%
  todaysDeposits: number;
  todaysWithdrawals: number;
  todaysSaving: number; // today's net (deposits - withdrawals)
  remainingDays: number | null;
  dailyPlan: number;
  planStatus: DailyPlanStatus;
  isCompleted: boolean;
  depositCount: number;
  withdrawalCount: number;
}

/**
 * Format YYYY-MM-DD as DD/MM/YYYY for display and inputs.
 */
export function formatDateDDMMYYYY(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Parse DD/MM/YYYY (or YYYY-MM-DD) safely into canonical YYYY-MM-DD.
 * Returns null if the string is not a real calendar date.
 */
export function parseDDMMYYYYToISO(input: string): string | null {
  const trimmed = input.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  let y: number;
  let m: number;
  let d: number;

  if (isoMatch) {
    y = Number(isoMatch[1]);
    m = Number(isoMatch[2]);
    d = Number(isoMatch[3]);
  } else {
    const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
    if (!dmyMatch) return null;
    d = Number(dmyMatch[1]);
    m = Number(dmyMatch[2]);
    y = Number(dmyMatch[3]);
  }

  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(y, m - 1, d);
  if (check.getFullYear() !== y || check.getMonth() !== m - 1 || check.getDate() !== d) {
    return null;
  }
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * Format current local time as HH:MM (24h).
 */
export function getCurrentTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

/**
 * Format HH:MM (24h) as 12-hour readable string (e.g. 02:45 PM).
 */
export function formatTimeDisplay(hhmm: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
  if (!match) return hhmm || '';
  const hour24 = Number(match[1]);
  const mins = match[2];
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  return `${String(hour12).padStart(2, '0')}:${mins} ${suffix}`;
}

/**
 * Whole calendar days from `fromIso` to `toIso` (negative if overdue).
 */
export function diffCalendarDays(fromIso: string, toIso: string): number | null {
  const a = parseDDMMYYYYToISO(fromIso);
  const b = parseDDMMYYYYToISO(toIso);
  if (!a || !b) return null;
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  const utcA = Date.UTC(ay, am - 1, ad);
  const utcB = Date.UTC(by, bm - 1, bd);
  return Math.round((utcB - utcA) / (24 * 60 * 60 * 1000));
}

/**
 * Deduplicate savings entries strictly by non-empty trimmed ID, preserving the
 * first occurrence without mutating or deleting stored records.
 */
export function deduplicateSavingsEntries(allEntries: SavingsEntry[]): SavingsEntry[] {
  const seenIds = new Set<string>();
  const unique: SavingsEntry[] = [];
  for (const e of allEntries) {
    const id = typeof e?.id === 'string' ? e.id.trim() : '';
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);
    unique.push(e);
  }
  return unique;
}

/**
 * Inspect stored savings entries for duplicate IDs without modifying data.
 */
export function findDuplicateSavingsEntryIds(allEntries: SavingsEntry[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const e of allEntries) {
    const id = typeof e?.id === 'string' ? e.id.trim() : '';
    if (!id) continue;
    if (seen.has(id)) dupes.add(id);
    else seen.add(id);
  }
  return Array.from(dupes).sort();
}

/**
 * Return strictly isolated, deduplicated entries for one goal and currency, newest first.
 */
export function getGoalEntries(
  goalId: string,
  allEntries: SavingsEntry[],
  currency: Currency
): SavingsEntry[] {
  return deduplicateSavingsEntries(allEntries)
    .filter((e) => e.goalId === goalId && e.currency === currency)
    .sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      const timeCmp = (b.time || '').localeCompare(a.time || '');
      if (timeCmp !== 0) return timeCmp;
      return b.createdAt - a.createdAt;
    });
}

/**
 * Compute all dashboard metrics strictly from a single goal's own records.
 */
export function computeSavingsGoalSummary(
  goal: SavingsGoal,
  allEntries: SavingsEntry[],
  currency: Currency,
  todayIso: string = getTodayISO()
): SavingsGoalSummary {
  const entries = getGoalEntries(goal.id, allEntries, currency);

  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let todaysDeposits = 0;
  let todaysWithdrawals = 0;
  let depositCount = 0;
  let withdrawalCount = 0;

  for (const e of entries) {
    const amt = Number.isFinite(e.amount) && e.amount > 0 ? e.amount : 0;
    if (e.type === 'deposit') {
      totalDeposits += amt;
      depositCount += 1;
      if (e.date === todayIso) todaysDeposits += amt;
    } else {
      totalWithdrawals += amt;
      withdrawalCount += 1;
      if (e.date === todayIso) todaysWithdrawals += amt;
    }
  }

  const baseline = goal.currency === currency ? Math.max(0, goal.initialSaved || 0) : 0;
  const totalSaved = Math.max(0, baseline + totalDeposits - totalWithdrawals);
  const targetAmount = goal.currency === currency ? Math.max(0, goal.targetAmount || 0) : 0;
  const remainingAmount = targetAmount > 0 ? Math.max(0, targetAmount - totalSaved) : 0;
  const rawProgressPercent = targetAmount > 0 ? (totalSaved / targetAmount) * 100 : 0;
  const progressPercent = Math.min(100, Math.max(0, rawProgressPercent));
  const isCompleted = targetAmount > 0 && totalSaved >= targetAmount;

  let remainingDays: number | null = null;
  let dailyPlan = 0;
  let planStatus: DailyPlanStatus = 'no_target';

  if (isCompleted) {
    planStatus = 'completed';
    if (goal.targetDate) remainingDays = diffCalendarDays(todayIso, goal.targetDate);
  } else if (targetAmount <= 0) {
    planStatus = 'no_target';
  } else if (!goal.targetDate) {
    planStatus = 'no_date';
  } else {
    remainingDays = diffCalendarDays(todayIso, goal.targetDate);
    if (remainingDays === null) {
      planStatus = 'no_date';
    } else if (remainingDays < 0) {
      planStatus = 'overdue';
      dailyPlan = remainingAmount;
    } else if (remainingDays === 0) {
      planStatus = 'due_today';
      dailyPlan = remainingAmount;
    } else {
      planStatus = 'active';
      dailyPlan = remainingAmount / remainingDays;
    }
  }

  return {
    goalId: goal.id,
    baseline,
    totalDeposits,
    totalWithdrawals,
    totalSaved,
    targetAmount,
    targetDate: goal.targetDate,
    remainingAmount,
    progressPercent,
    rawProgressPercent,
    todaysDeposits,
    todaysWithdrawals,
    todaysSaving: todaysDeposits - todaysWithdrawals,
    remainingDays,
    dailyPlan,
    planStatus,
    isCompleted,
    depositCount,
    withdrawalCount,
  };
}

/**
 * Total net saved across all goals (for homepage Total Saved summary).
 */
export function computeTotalSavingsEntriesNet(
  allEntries: SavingsEntry[],
  goals: SavingsGoal[],
  currency: Currency,
  includeBaseline = true
): number {
  const goalBaseline = includeBaseline
    ? goals
        .filter((g) => g.currency === currency)
        .reduce((sum, g) => sum + Math.max(0, g.initialSaved || 0), 0)
    : 0;
  let net = goalBaseline;
  for (const e of deduplicateSavingsEntries(allEntries)) {
    if (e.currency !== currency) continue;
    const amt = Number.isFinite(e.amount) && e.amount > 0 ? e.amount : 0;
    if (e.type === 'deposit') net += amt;
    else net -= amt;
  }
  return Math.max(0, net);
}

/**
 * The six primary Goals used to calculate Top Total Saved PKR.
 * Strictly excludes negative values, expenses, temporary Home calculations,
 * and independent Business Ledger losses.
 */
export const SIX_PRIMARY_GOAL_IDS = [
  'gold',
  'petrol',
  'dollar',
  'business_goal',
  'saving_money',
  'education',
] as const;

export type PrimaryGoalId = (typeof SIX_PRIMARY_GOAL_IDS)[number];

export interface SixGoalsBreakdown {
  byId: Record<PrimaryGoalId, number>;
  totalSaved: number;
  totalTarget: number;
  overallProgressPercent: number;
}

export function computeSixGoalsTotalSaved(
  goals: SavingsGoal[],
  allEntries: SavingsEntry[],
  currency: Currency
): SixGoalsBreakdown {
  const byId: Record<PrimaryGoalId, number> = {
    gold: 0,
    petrol: 0,
    dollar: 0,
    business_goal: 0,
    saving_money: 0,
    education: 0,
  };
  let totalSaved = 0;
  let totalTarget = 0;

  // Deduplicate consistently using the shared ID-integrity helper
  const uniqueEntries = deduplicateSavingsEntries(allEntries);

  for (const id of SIX_PRIMARY_GOAL_IDS) {
    const g = goals.find((item) => item.id === id);
    if (!g) continue;
    const sum = computeSavingsGoalSummary(g, uniqueEntries, currency);
    // Floor at 0 so no goal can ever deduct from another goal's balance
    const safeSaved = Math.max(0, sum.totalSaved);
    byId[id] = safeSaved;
    totalSaved += safeSaved;
    totalTarget += Math.max(0, sum.targetAmount);
  }

  const overallProgressPercent =
    totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  return {
    byId,
    totalSaved,
    totalTarget,
    overallProgressPercent,
  };
}

/**
 * Returns strictly positive business net profit (losses contribute 0 so they
 * never deduct from Total Saved or other Goals while remaining reflected in Business balance).
 */
export function computePositiveBusinessProfit(businessNetProfit: number): number {
  return Number.isFinite(businessNetProfit) && businessNetProfit > 0 ? businessNetProfit : 0;
}

/**
 * Combines positive six-goal savings with positive business net profit exactly once.
 * Business entries live in a separate ledger from savingsEntries so there is zero double counting.
 */
export function computeCombinedTotalSaved(
  sixGoalsTotalSaved: number,
  businessNetProfit: number
): number {
  const safeGoals = Number.isFinite(sixGoalsTotalSaved) && sixGoalsTotalSaved > 0 ? sixGoalsTotalSaved : 0;
  return safeGoals + computePositiveBusinessProfit(businessNetProfit);
}

/**
 * Independent maximum permitted balance/amount per individual tool (One Billion PKR).
 */
export const MAX_TOOL_BALANCE_PKR = 1_000_000_000;

/**
 * Returns true if the given amount or projected tool balance exceeds the per-tool limit.
 */
export function exceedsToolBalanceLimit(
  value: number,
  limit: number = MAX_TOOL_BALANCE_PKR
): boolean {
  return !Number.isFinite(value) || value > limit + 1e-9;
}

/**
 * Sums the independently available, non-negative saved balances across ALL existing
 * and newly added Goals tools (including Hajj, Umrah, custom, and any future Goal),
 * deduplicating by goal ID and excluding specified IDs (e.g. 'business_goal' so the
 * Business balance is never double-counted with Cash in Hand).
 */
export function computeAllGoalsTotalSaved(
  goals: SavingsGoal[],
  allEntries: SavingsEntry[],
  currency: Currency,
  excludeIds: string[] = ['business_goal']
): number {
  const excluded = new Set(excludeIds);
  const seen = new Set<string>();
  const uniqueEntries = deduplicateSavingsEntries(allEntries);
  let total = 0;

  for (const g of goals) {
    if (!g || !g.id || excluded.has(g.id) || seen.has(g.id)) continue;
    seen.add(g.id);
    const sum = computeSavingsGoalSummary(g, uniqueEntries, currency);
    if (Number.isFinite(sum.totalSaved) && sum.totalSaved > 0) {
      total += sum.totalSaved;
    }
  }

  return total;
}
