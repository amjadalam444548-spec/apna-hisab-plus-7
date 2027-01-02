import {
  ArrowLeft,
  Briefcase,
  ChevronRight,
  Coins,
  DollarSign,
  Eye,
  EyeOff,
  Fuel,
  GraduationCap,
  Home,
  Landmark,
  PiggyBank,
} from 'lucide-react';
import type {
  AppSettings,
  BusinessEntry,
  BusinessLoan,
  BusinessProfile,
  RouteId,
  SavingsEntry,
  SavingsGoal,
  Transaction,
} from '../../../core/types/types';
import { getTranslations } from '../../../core/config/i18n';
import { formatMoney } from '../../../services/calculations/accounting';
import { computeBusinessSummary } from '../../../services/calculations/businessAccounting';
import { computeHomeHisabSummary } from '../../../services/calculations/homeHisabAccounting';
import {
  computeAllGoalsTotalSaved,
  computeSavingsGoalSummary,
  type PrimaryGoalId,
} from '../../../services/calculations/savingsAccounting';
import { ApnaHisabLogo } from '../../../core/components/ApnaHisabLogo';

export interface GoalsDashboardMetrics {
  availableBusinessBalance: number;
  availableHomeIncome: number;
  cashInHand: number;
  totalSaved: number;
  availableBalance: number;
  totalSpent: number;
}

/**
 * Pure aggregation & overspending-protection helper for the Goals Dashboard.
 * Never mutates individual tool balances or deducts one tool's deficit from another.
 * - Cash in Hand = max(0, Business balance) + max(0, remaining Home income)
 * - Total Saved = sum of positive saved balances from ALL eligible Goals tools
 *   (including Hajj, Umrah, custom, and future goals — excluding business_goal)
 * - Available Balance = Cash in Hand + Total Saved
 * - Total Spent = existing household expenses from Home system only
 */
export function computeGoalsDashboardMetrics(
  homeAvailableBalance: number,
  homeTotalExpenses: number,
  businessCurrentBalance: number,
  eligibleGoalsTotalSaved: number
): GoalsDashboardMetrics {
  const safePositive = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
  const availableBusinessBalance = safePositive(businessCurrentBalance);
  const availableHomeIncome = safePositive(homeAvailableBalance);
  const cashInHand = availableBusinessBalance + availableHomeIncome;
  const totalSaved = safePositive(eligibleGoalsTotalSaved);
  const availableBalance = cashInHand + totalSaved;
  const totalSpent = safePositive(homeTotalExpenses);

  return {
    availableBusinessBalance,
    availableHomeIncome,
    cashInHand,
    totalSaved,
    availableBalance,
    totalSpent,
  };
}

interface GoalsMapViewProps {
  settings: AppSettings;
  goals: SavingsGoal[];
  savingsEntries: SavingsEntry[];
  transactions: Transaction[];
  businessEntries: BusinessEntry[];
  businessLoans: BusinessLoan[];
  businessProfile: BusinessProfile;
  onBack?: () => void;
  onNavigate: (route: RouteId) => void;
  onOpenGoal: (goalId: string) => void;
  onToggleHideBalances: () => void;
}

const PRIMARY_GOAL_META: {
  id: PrimaryGoalId;
  icon: typeof Coins;
  titleEn: string;
  titleUr: string;
}[] = [
  { id: 'gold', icon: Coins, titleEn: 'Gold Goal', titleUr: 'سونے کا ہدف' },
  { id: 'petrol', icon: Fuel, titleEn: 'Petrol Goal', titleUr: 'پیٹرول کا ہدف' },
  { id: 'dollar', icon: DollarSign, titleEn: 'Dollar Goal', titleUr: 'ڈالر کا ہدف' },
  { id: 'business_goal', icon: Briefcase, titleEn: 'Business Goal', titleUr: 'کاروبار کا ہدف' },
  { id: 'saving_money', icon: PiggyBank, titleEn: 'Saving Money Goal', titleUr: 'بچت رقم کا ہدف' },
  { id: 'education', icon: GraduationCap, titleEn: 'Education Goal', titleUr: 'تعلیم کا ہدف' },
];

export function GoalsMapView({
  settings,
  goals,
  savingsEntries,
  transactions,
  businessEntries,
  businessLoans,
  businessProfile,
  onBack,
  onNavigate,
  onOpenGoal,
  onToggleHideBalances,
}: GoalsMapViewProps) {
  const isUr = settings.language === 'ur';
  const t = getTranslations(settings.language);
  const currency = settings.currency;
  const hide = settings.hideBalances;

  // Home system: existing household income (budget), household expenses, and remaining balance
  const homeOverview = computeHomeHisabSummary(transactions, currency, 'all').overview;

  // Goals system: ALL existing & newly added Goals tools (including Hajj, Umrah, custom),
  // excluding business_goal so Business balance is never double-counted with Cash in Hand
  const allEligibleGoalsTotalSaved = computeAllGoalsTotalSaved(
    goals,
    savingsEntries,
    currency,
    ['business_goal']
  );

  // Business system: isolated Business Ledger summary (loss is shown in red on Business Goal only)
  const businessSummary = computeBusinessSummary(
    businessEntries,
    businessLoans,
    currency,
    'all',
    businessProfile.openingCash ?? 0
  );
  const businessNetProfit = businessSummary.netProfit;
  const isBusinessLoss = businessNetProfit < 0;

  // Combined Dashboard metrics (strictly non-negative, zero cross-tool deductions, zero double counting)
  const dashboardMetrics = computeGoalsDashboardMetrics(
    homeOverview.availableBalance,
    homeOverview.totalExpenses,
    businessSummary.currentBalance,
    allEligibleGoalsTotalSaved
  );

  const getSum = (id: string) => {
    const g = goals.find((item) => item.id === id);
    return g ? computeSavingsGoalSummary(g, savingsEntries, currency) : null;
  };

  // All non-primary goals (Hajj, Umrah, custom user goals, and any future added goals)
  const primaryIdSet = new Set<string>(PRIMARY_GOAL_META.map((m) => m.id));
  const additionalGoals = goals.filter((g) => !primaryIdSet.has(g.id));

  return (
    <div className="space-y-4">
      {onBack && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer shrink-0"
            aria-label={t.back}
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div className="min-w-0">
            <p className="text-lg sm:text-xl font-bold text-[#171717] truncate">
              {isUr ? 'اہداف ڈیش بورڈ' : 'Goals Dashboard'}
            </p>
            <p className="text-xs text-[#777777] truncate">
              {t.mapSubtitle}
            </p>
          </div>
        </div>
      )}
      {/* Goals Dashboard — compact height, exact same width, colors & horizontal layout */}
      <section
        aria-label={isUr ? 'اہداف ڈیش بورڈ' : 'Goals Dashboard'}
        className="rounded-[22px] bg-gradient-to-br from-[#069448] via-[#078440] to-[#057036] text-white px-4 py-2.5 sm:px-5 sm:py-3 shadow-[0_6px_18px_rgba(5,112,54,0.2)] space-y-2.5"
      >
        {/* Top Header: Logo + App Name */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/25 flex items-center justify-center shrink-0">
            <ApnaHisabLogo size={24} inverted />
          </div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-white truncate leading-tight">
            Apna Hisab Plus
          </h1>
        </div>

        {/* Inner Available Balance Panel */}
        <div className="rounded-2xl bg-black/15 border border-white/10 px-3.5 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/85 leading-tight">
              {t.availableBalance}
            </p>
            <div className="flex items-center gap-2.5 mt-1 min-w-0">
              <p className="text-xl sm:text-2xl font-extrabold text-white tabular-nums leading-none truncate">
                {formatMoney(dashboardMetrics.availableBalance, currency, hide)}
              </p>
              <button
                type="button"
                onClick={onToggleHideBalances}
                aria-label={hide ? t.showBalances : t.hideBalances}
                title={hide ? t.showBalances : t.hideBalances}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 border-[#D9A726] ring-2 ring-white/80 bg-[#0A7D43] hover:bg-[#0D8F4D] text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                {hide ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[10.5px] text-white/85 mt-1 leading-tight truncate">
              {hide
                ? isUr
                  ? 'بیلنس دکھانے کے لیے آنکھ کے آئیکن کو دبائیں'
                  : 'Tap eye icon to show balance'
                : isUr
                  ? 'بیلنس چھپانے کے لیے آنکھ کے آئیکن کو دبائیں'
                  : 'Tap eye icon to hide balance'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="shrink-0 bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-white rounded-xl px-3.5 sm:px-4 py-1.5 sm:py-2 min-w-[68px] sm:min-w-[76px] flex flex-col items-center justify-center gap-0.5 shadow-md transition-all cursor-pointer"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span className="text-[11px] font-bold leading-none">{t.navHome}</span>
          </button>
        </div>

        {/* Three Summary Cards: Total Saved | Total Spent | Cash in Hand */}
        <div className="grid grid-cols-3 gap-2 sm:gap-2.5 items-stretch">
          <div className="rounded-xl bg-white/12 border border-white/10 px-2 py-1.5 sm:py-2 text-center min-w-0 flex flex-col justify-center">
            <p className="text-[10px] sm:text-[11px] font-medium text-white/90 truncate leading-tight">
              {t.totalSaved}
            </p>
            <p className="text-xs sm:text-sm font-extrabold text-white tabular-nums mt-0.5 truncate leading-tight">
              {formatMoney(dashboardMetrics.totalSaved, currency, hide)}
            </p>
          </div>

          <div className="rounded-xl bg-white/12 border border-white/10 px-2 py-1.5 sm:py-2 text-center min-w-0 flex flex-col justify-center">
            <p className="text-[10px] sm:text-[11px] font-medium text-white/90 truncate leading-tight">
              {t.totalSpent}
            </p>
            <p className="text-xs sm:text-sm font-extrabold text-white tabular-nums mt-0.5 truncate leading-tight">
              {formatMoney(dashboardMetrics.totalSpent, currency, hide)}
            </p>
          </div>

          <div className="rounded-xl bg-white/12 border border-white/10 px-2 py-1.5 sm:py-2 text-center min-w-0 flex flex-col justify-center">
            <p className="text-[10px] sm:text-[11px] font-medium text-white/90 truncate leading-tight">
              {t.cashInHand}
            </p>
            <p className="text-xs sm:text-sm font-extrabold text-white tabular-nums mt-0.5 truncate leading-tight">
              {formatMoney(dashboardMetrics.cashInHand, currency, hide)}
            </p>
          </div>
        </div>
      </section>

      {/* Goals section header (preserved above the 6 primary Goals tools) */}
      <div className="px-0.5 pt-0.5">
        <h2 className="text-base font-bold text-[#171717]">{t.mapTitle}</h2>
        <p className="text-xs text-[#777777] mt-0.5">{t.mapSubtitle}</p>
      </div>

      {/* Six Primary Goals Grid */}
      <div className="grid grid-cols-2 gap-2.5 items-stretch">
        {PRIMARY_GOAL_META.map((meta) => {
          const Icon = meta.icon;
          const goalObj = goals.find((g) => g.id === meta.id);
          const sum = getSum(meta.id);
          const saved = sum?.totalSaved ?? 0;
          const target = sum?.targetAmount ?? 0;
          const remaining = sum?.remainingAmount ?? 0;
          const clampedPct =
            target > 0 ? Math.min(100, Math.max(0, Math.round(sum?.progressPercent ?? 0))) : 0;
          const monthlyTarget =
            goalObj && goalObj.currency === currency ? goalObj.monthlyTarget ?? 0 : 0;
          const isBusinessCard = meta.id === 'business_goal';

          return (
            <button
              key={meta.id}
              type="button"
              onClick={() => onOpenGoal(meta.id)}
              className="bg-white border border-[#C4E2D2] hover:border-[#087A43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087A43] rounded-2xl p-3.5 sm:p-4 text-start transition-colors flex flex-col justify-between min-w-0 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div className="w-10 h-10 rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
                  <Icon className="w-5 h-5" strokeWidth={2} />
                </div>
                {target > 0 ? (
                  <span className="text-xs font-bold text-[#087A43] tabular-nums pt-0.5 shrink-0">
                    {clampedPct}%
                  </span>
                ) : (
                  <ChevronRight className="w-4 h-4 text-[#777777] shrink-0 mt-1 rtl:rotate-180" />
                )}
              </div>

              <div className="w-full min-w-0 mt-3 space-y-1">
                <h2 className="text-sm sm:text-base font-bold text-[#171717] leading-tight truncate">
                  {isUr ? meta.titleUr : meta.titleEn}
                </h2>
                <p className="text-sm sm:text-base font-extrabold text-[#087A43] tabular-nums truncate">
                  {formatMoney(saved, currency, settings.hideBalances)}
                </p>
                <p className="text-[11px] text-[#777777] leading-snug truncate tabular-nums">
                  {target > 0
                    ? `${t.remainingAmount}: ${formatMoney(remaining, currency, settings.hideBalances)}`
                    : isUr
                      ? 'ہدف مقرر کریں'
                      : 'Tap to set target'}
                </p>
                {monthlyTarget > 0 && (
                  <p className="text-[10.5px] font-semibold text-[#087A43] tabular-nums truncate">
                    {isUr ? 'ماہانہ ہدف:' : 'Monthly:'}{' '}
                    {formatMoney(monthlyTarget, currency, settings.hideBalances)}
                  </p>
                )}

                {isBusinessCard && (businessEntries.length > 0 || isBusinessLoss) && (
                  <p
                    className={`text-[10.5px] font-bold tabular-nums pt-0.5 truncate ${
                      isBusinessLoss ? 'text-red-600' : 'text-[#087A43]'
                    }`}
                  >
                    {isBusinessLoss
                      ? isUr
                        ? 'کاروباری نقصان:'
                        : 'Business Loss:'
                      : isUr
                        ? 'کاروباری نفع:'
                        : 'Business Profit:'}{' '}
                    {isBusinessLoss ? '-' : '+'}
                    {formatMoney(Math.abs(businessNetProfit), currency, settings.hideBalances)}
                  </p>
                )}

                <div
                  className="w-full h-1.5 rounded-full bg-[#E8F5F0] overflow-hidden mt-2"
                  role="progressbar"
                  aria-valuenow={clampedPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={isUr ? meta.titleUr : meta.titleEn}
                >
                  <div
                    className="h-full bg-[#087A43] rounded-full transition-all duration-300"
                    style={{ width: `${clampedPct}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Preserved Additional Saved Goals (Hajj, Umrah, and Custom Goals) */}
      {additionalGoals.length > 0 && (
        <section className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className="text-sm font-bold text-[#171717]">
              {isUr ? 'اضافی بچت اہداف' : 'Additional Saved Goals'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('savings')}
              className="text-xs font-semibold text-[#087A43] hover:underline cursor-pointer"
            >
              {isUr ? 'تمام بچت کھولیں' : 'Manage savings'}
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 items-stretch">
            {additionalGoals.map((cg) => {
              const cs = computeSavingsGoalSummary(cg, savingsEntries, currency);
              const clampedPct =
                cs.targetAmount > 0
                  ? Math.min(100, Math.max(0, Math.round(cs.progressPercent)))
                  : 0;
              const isPilgrimage = cg.id === 'hajj' || cg.id === 'umrah';
              const Icon = isPilgrimage ? Landmark : PiggyBank;

              return (
                <button
                  key={cg.id}
                  type="button"
                  onClick={() => onNavigate(isPilgrimage ? 'hajj' : 'savings')}
                  className="bg-white border border-[#C4E2D2] hover:border-[#087A43] rounded-xl p-3.5 text-start transition-colors flex flex-col justify-between min-w-0 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div className="w-9 h-9 rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
                      <Icon className="w-4 h-4" strokeWidth={2} />
                    </div>
                    {cs.targetAmount > 0 ? (
                      <span className="text-[11px] font-bold text-[#087A43] tabular-nums shrink-0">
                        {clampedPct}%
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#777777] shrink-0 rtl:rotate-180" />
                    )}
                  </div>
                  <div className="mt-2.5 space-y-0.5 min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#171717] truncate">
                      {isUr ? cg.titleUr : cg.titleEn}
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-[#087A43] tabular-nums truncate">
                      {formatMoney(cs.totalSaved, currency, settings.hideBalances)}
                    </p>
                    {cs.targetAmount > 0 && (
                      <div className="w-full h-1.5 rounded-full bg-[#E8F5F0] overflow-hidden mt-1.5">
                        <div
                          className="h-full bg-[#087A43] rounded-full"
                          style={{ width: `${clampedPct}%` }}
                        />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
