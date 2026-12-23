import {
  Briefcase,
  ChevronRight,
  Coins,
  Compass,
  DollarSign,
  Fuel,
  GraduationCap,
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
} from '../types';
import { getTranslations } from '../lib/i18n';
import { computeLedgerSummary, formatMoney } from '../lib/accounting';
import { computeBusinessSummary } from '../lib/businessAccounting';
import {
  computeCombinedTotalSaved,
  computeSavingsGoalSummary,
  computeSixGoalsTotalSaved,
  type PrimaryGoalId,
} from '../lib/savingsAccounting';

interface GoalsMapViewProps {
  settings: AppSettings;
  goals: SavingsGoal[];
  savingsEntries: SavingsEntry[];
  transactions: Transaction[];
  businessEntries: BusinessEntry[];
  businessLoans: BusinessLoan[];
  businessProfile: BusinessProfile;
  onNavigate: (route: RouteId) => void;
  onOpenGoal: (goalId: string) => void;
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
  onNavigate,
  onOpenGoal,
}: GoalsMapViewProps) {
  const isUr = settings.language === 'ur';
  const t = getTranslations(settings.language);
  const currency = settings.currency;
  const summary = computeLedgerSummary(transactions, currency);

  // Strictly positive combined total from the six primary Goals only
  const sixBreakdown = computeSixGoalsTotalSaved(goals, savingsEntries, currency);

  // Isolated Business Ledger summary (loss is shown in red on Business Goal only)
  const businessSummary = computeBusinessSummary(
    businessEntries,
    businessLoans,
    currency,
    'all',
    businessProfile.openingCash ?? 0
  );
  const businessNetProfit = businessSummary.netProfit;
  const isBusinessLoss = businessNetProfit < 0;
  const combinedTotalSaved = computeCombinedTotalSaved(sixBreakdown.totalSaved, businessNetProfit);

  const getSum = (id: string) => {
    const g = goals.find((item) => item.id === id);
    return g ? computeSavingsGoalSummary(g, savingsEntries, currency) : null;
  };

  // Preserved additional goals (Hajj, Umrah, custom user goals)
  const additionalGoals = goals.filter(
    (g) => g.id === 'hajj' || g.id === 'umrah' || Boolean(g.isCustom)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
          <Compass className="w-5 h-5" strokeWidth={2} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#171717]">{t.mapTitle}</h1>
          <p className="text-sm text-[#777777] mt-0.5">{t.mapSubtitle}</p>
        </div>
      </div>

      {/* Prominent Top Total Saved Banner (strictly 6 primary Goals, never reduced by Business loss) */}
      <div className="rounded-2xl bg-[#1E7A4C] text-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#E8F5F0]">{t.sixGoalsTotalLabel}</p>
          <p className="text-2xl font-bold tabular-nums mt-0.5">
            {formatMoney(combinedTotalSaved, currency, settings.hideBalances)}
          </p>
          <p className="text-[10px] text-[#E8F5F0]/85 mt-1 leading-snug">
            {isUr
              ? '6 بنیادی اہداف کی بچت اور مثبت کاروباری منافع شامل ہے۔ کاروباری نقصان دوسرے اہداف سے نہیں کٹتا۔'
              : 'Combines the 6 primary Goals and positive business net profit. Business loss never reduces Total Saved or other Goals.'}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#E8F5F0]">{t.availableBalance}</p>
          <p className="text-base font-bold tabular-nums mt-0.5">
            {formatMoney(summary.availableBalance, currency, settings.hideBalances)}
          </p>
        </div>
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
