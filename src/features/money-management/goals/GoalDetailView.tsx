import {
  ArrowLeft,
  Briefcase,
  Coins,
  DollarSign,
  Fuel,
  GraduationCap,
  PiggyBank,
} from 'lucide-react';
import type {
  AppSettings,
  BusinessEntry,
  BusinessLoan,
  BusinessProfile,
  SavingsEntry,
  SavingsGoal,
} from '../../../core/types/types';
import { formatMoney } from '../../../services/calculations/accounting';
import { computeBusinessSummary } from '../../../services/calculations/businessAccounting';
import { SavingsGoalManager } from '../savings/SavingsGoalManager';

interface GoalDetailViewProps {
  settings: AppSettings;
  goal: SavingsGoal;
  savingsEntries: SavingsEntry[];
  businessEntries: BusinessEntry[];
  businessLoans: BusinessLoan[];
  businessProfile: BusinessProfile;
  onBack: () => void;
  onOpenBusinessLedger: () => void;
  onSaveGoal: (goal: SavingsGoal) => void | Promise<void>;
  onSaveSavingsEntry: (entry: SavingsEntry) => void | Promise<void>;
  onDeleteSavingsEntry: (entry: SavingsEntry) => void;
}

const ICON_BY_GOAL: Record<string, typeof Coins> = {
  gold: Coins,
  petrol: Fuel,
  dollar: DollarSign,
  business_goal: Briefcase,
  saving_money: PiggyBank,
  education: GraduationCap,
};

/**
 * Dedicated Goal detail page supporting all six primary Goals:
 * Gold, Petrol, Dollar, Business Goal, Saving Money, and Education.
 * For Business Goal, displays the independent Business Ledger profit/loss
 * separately in red if negative — never deducting losses from any other Goal.
 */
export function GoalDetailView({
  settings,
  goal,
  savingsEntries,
  businessEntries,
  businessLoans,
  businessProfile,
  onBack,
  onOpenBusinessLedger,
  onSaveGoal,
  onSaveSavingsEntry,
  onDeleteSavingsEntry,
}: GoalDetailViewProps) {
  const isUr = settings.language === 'ur';
  const Icon = ICON_BY_GOAL[goal.id] ?? PiggyBank;

  const isBusinessGoal = goal.id === 'business_goal';
  const bizSummary = isBusinessGoal
    ? computeBusinessSummary(
        businessEntries,
        businessLoans,
        settings.currency,
        'all',
        businessProfile.openingCash ?? 0
      )
    : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5F0] cursor-pointer shrink-0"
          aria-label={isUr ? 'واپس' : 'Back'}
        >
          <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
        <div className="w-10 h-10 rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
          <Icon className="w-5 h-5" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-[#171717] truncate">
            {isUr ? goal.titleUr : goal.titleEn}
          </h1>
          <p className="text-xs text-[#777777]">
            {isUr
              ? 'علیحدہ ہدف اور بچت کی مکمل ہسٹری'
              : 'Isolated goal target, monthly savings plan & history'}
          </p>
        </div>
      </div>

      {/* Independent Business Profit/Loss Isolation Card */}
      {isBusinessGoal && bizSummary && (
        <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#171717]">
                {isUr ? 'آزاد کاروباری حساب (علیحدہ)' : 'Independent Business Accounting'}
              </h2>
              <p className="text-[11px] text-[#777777]">
                {isUr
                  ? 'کاروباری نقصان دوسرے اہداف (سونا، پیٹرول، ڈالر، بچت، تعلیم) سے کبھی منہا نہیں ہوتا۔'
                  : 'Business profit/loss stays isolated here and never reduces other Goals.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenBusinessLedger}
              className="min-h-[36px] px-3.5 rounded-xl bg-[#FF7A00] hover:bg-[#EA6D00] text-white text-xs font-bold cursor-pointer"
            >
              {isUr ? 'کاروباری کھاتہ کھولیں' : 'Open Business Ledger'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] p-2.5">
              <p className="text-[10.5px] text-[#087A43]">{isUr ? 'آمدنی' : 'Income'}</p>
              <p className="text-xs sm:text-sm font-bold text-[#087A43] tabular-nums truncate">
                {formatMoney(bizSummary.totalIncome, settings.currency, settings.hideBalances)}
              </p>
            </div>
            <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-2.5">
              <p className="text-[10.5px] text-[#777777]">{isUr ? 'اخراجات' : 'Expenses'}</p>
              <p className="text-xs sm:text-sm font-bold text-[#171717] tabular-nums truncate">
                {formatMoney(bizSummary.totalExpenses, settings.currency, settings.hideBalances)}
              </p>
            </div>
            <div
              className={`rounded-xl border p-2.5 ${
                bizSummary.netProfit < 0
                  ? 'bg-red-50 border-red-200'
                  : 'bg-[#E8F5F0] border-[#C4E2D2]'
              }`}
            >
              <p className="text-[10.5px] text-[#777777]">
                {bizSummary.netProfit < 0
                  ? isUr ? 'نقصان' : 'Loss'
                  : isUr ? 'نفع' : 'Profit'}
              </p>
              <p
                className={`text-xs sm:text-sm font-extrabold tabular-nums truncate ${
                  bizSummary.netProfit < 0 ? 'text-red-600' : 'text-[#087A43]'
                }`}
              >
                {formatMoney(bizSummary.netProfit, settings.currency, settings.hideBalances)}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-[#777777]">
            {isUr
              ? 'نیچے صرف وہ رقم شامل کریں جو آپ کاروباری بچت ہدف کے طور پر الگ محفوظ کرنا چاہتے ہیں۔'
              : 'Gross business income is not counted automatically as personal savings. Add explicit savings contributions below.'}
          </p>
        </section>
      )}

      <SavingsGoalManager
        goal={goal}
        entries={savingsEntries}
        currency={settings.currency}
        lang={settings.language}
        hideBalances={settings.hideBalances}
        onSaveGoal={onSaveGoal}
        onSaveEntry={onSaveSavingsEntry}
        onDeleteEntry={onDeleteSavingsEntry}
      />
    </div>
  );
}
