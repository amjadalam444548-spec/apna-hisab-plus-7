import { useMemo } from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  BarChart3,
  CalendarDays,
  ChevronRight,
  History,
  PieChart,
  Target,
  Wrench,
} from 'lucide-react';
import type {
  AppSettings,
  InsightsSection,
  RouteId,
  SavingsEntry,
  SavingsGoal,
  ToolCategory,
  Transaction,
} from '../../core/types/types';
import { getTranslations } from '../../core/config/i18n';
import { computeLedgerSummary, formatMoney } from '../../services/calculations/accounting';
import { computeSavingsGoalSummary, computeTotalSavingsEntriesNet } from '../../services/calculations/savingsAccounting';
import { getRoutePath } from '../../core/config/seoRoutes';

interface InsightsViewProps {
  settings: AppSettings;
  goals: SavingsGoal[];
  savingsEntries: SavingsEntry[];
  transactions: Transaction[];
  section?: InsightsSection;
  onBack?: () => void;
  onNavigate?: (route: RouteId) => void;
}

const TOOL_LABELS: Record<ToolCategory, { en: string; ur: string }> = {
  general: { en: 'Ghar Ka Hisab', ur: 'گھر کا حساب' },
  gold: { en: 'Gold Rate & Calc', ur: 'سونا' },
  petrol: { en: 'Petrol & Fuel', ur: 'پیٹرول' },
  dollar: { en: 'Dollar & Currency', ur: 'ڈالر اور کرنسی' },
  business: { en: 'Business Hisab', ur: 'کاروباری حساب' },
  hajj: { en: 'Hajj & Umrah', ur: 'حج اور عمرہ' },
  education: { en: 'Education Fund', ur: 'تعلیمی فنڈ' },
};

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function InsightsView({
  settings,
  goals,
  savingsEntries,
  transactions,
  section = 'overview',
  onBack,
  onNavigate,
}: InsightsViewProps) {
  const t = getTranslations(settings.language);
  const isUr = settings.language === 'ur';

  const currencyTx = useMemo(
    () => transactions.filter((tx) => tx.currency === settings.currency),
    [transactions, settings.currency]
  );
  const summary = useMemo(
    () => computeLedgerSummary(currencyTx, settings.currency),
    [currencyTx, settings.currency]
  );
  const totalSavingsGoalsNet = useMemo(
    () => computeTotalSavingsEntriesNet(savingsEntries, goals, settings.currency),
    [savingsEntries, goals, settings.currency]
  );

  // Build last 6 months data
  const monthlySeries = useMemo(() => {
    const months: { key: string; label: string; income: number; expense: number; savings: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString(isUr ? 'ur-PK' : 'en-US', {
        month: 'short',
      });
      months.push({ key, label, income: 0, expense: 0, savings: 0 });
    }
    for (const tx of currencyTx) {
      const bucket = months.find((m) => tx.date.startsWith(m.key));
      if (!bucket) continue;
      if (tx.type === 'income' || tx.type === 'business_sale' || tx.type === 'business_income') {
        bucket.income += tx.amount;
      } else if (tx.type === 'savings') {
        bucket.savings += tx.amount;
      } else {
        bucket.expense += tx.amount;
      }
    }
    return months;
  }, [currencyTx, isUr]);

  const maxMonthly = Math.max(
    1,
    ...monthlySeries.map((m) => Math.max(m.income, m.expense, m.savings))
  );

  // Expense category breakdown
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of currencyTx) {
      if (tx.type === 'expense' || tx.type === 'business_expense' || tx.type === 'business_purchase') {
        map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
      }
    }
    const items = Array.from(map.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
    const total = items.reduce((sum, i) => sum + i.amount, 0) || 1;
    return items.map((item) => ({
      ...item,
      pct: Math.round((item.amount / total) * 100),
    }));
  }, [currencyTx]);

  // Weekly Spending (last 7 calendar days)
  const weeklySpending = useMemo(() => {
    const days: { date: string; label: string; amount: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      days.push({
        date: toIsoDate(d),
        label: d.toLocaleDateString(isUr ? 'ur-PK' : 'en-US', { weekday: 'short' }),
        amount: 0,
      });
    }
    for (const tx of currencyTx) {
      if (tx.type !== 'expense' && tx.type !== 'business_expense' && tx.type !== 'business_purchase') {
        continue;
      }
      const bucket = days.find((day) => day.date === tx.date);
      if (bucket) bucket.amount += tx.amount;
    }
    const total = days.reduce((s, d) => s + d.amount, 0);
    const max = Math.max(1, ...days.map((d) => d.amount));
    return { days, total, max };
  }, [currencyTx, isUr]);

  // Most Used Tool (counted from real transactions)
  const toolUsage = useMemo(() => {
    const map = new Map<ToolCategory, number>();
    for (const tx of transactions) {
      map.set(tx.tool, (map.get(tx.tool) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([tool, count]) => ({
        tool,
        label: isUr ? TOOL_LABELS[tool]?.ur ?? tool : TOOL_LABELS[tool]?.en ?? tool,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [transactions, isUr]);

  // Budget Health ratios
  const totalIncome =
    summary.personalIncome + summary.businessSalesTotal + summary.businessIncomeTotal;
  const totalSaved = summary.totalSaved + totalSavingsGoalsNet;
  const expenseRatio = totalIncome > 0 ? Math.min(200, Math.round((summary.totalSpent / totalIncome) * 100)) : 0;
  const savingsRate = totalIncome > 0 ? Math.max(0, Math.round((totalSaved / totalIncome) * 100)) : 0;
  const topCategory = categoryBreakdown[0] ?? null;
  const mostUsedTool = toolUsage[0] ?? null;

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, route: RouteId) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
  };

  const renderBackToInsights = (titleEn: string, titleUr: string, subtitleEn: string, subtitleUr: string) => (
    <div className="flex items-center gap-3">
      {(onBack || onNavigate) && (
        <a
          href={getRoutePath('insights')}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            if (onBack) {
              onBack();
            } else {
              onNavigate?.('insights');
            }
          }}
          className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC]"
          aria-label={t.back}
        >
          <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
        </a>
      )}
      <div className="min-w-0">
        <h1 className="text-xl font-bold text-[#171717]">{isUr ? titleUr : titleEn}</h1>
        <p className="text-xs text-[#777777] mt-0.5">{isUr ? subtitleUr : subtitleEn}</p>
      </div>
    </div>
  );

  const renderWeeklyCard = () => (
    <div className="card-surface p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[#087A43]" />
          <h2 className="text-base font-bold text-[#171717]">
            {isUr ? 'ہفتہ وار خرچ (پچھلے 7 دن)' : 'Weekly Spending (Last 7 Days)'}
          </h2>
        </div>
        <span className="text-sm font-bold text-[#F97316] tabular-nums">
          {formatMoney(weeklySpending.total, settings.currency, settings.hideBalances)}
        </span>
      </div>
      {weeklySpending.total === 0 ? (
        <p className="text-sm text-[#777777] text-center py-6">
          {isUr ? 'پچھلے 7 دن میں کوئی خرچ درج نہیں کیا گیا۔' : 'No expenses recorded in the last 7 days.'}
        </p>
      ) : (
        <div className="grid grid-cols-7 gap-2 items-end h-40 pt-3 border-b border-[#E8F5EC]">
          {weeklySpending.days.map((d) => (
            <div key={d.date} className="flex flex-col items-center h-full justify-end gap-1.5">
              <div
                className="w-full max-w-[30px] bg-[#F97316] rounded-t-md transition-all"
                style={{
                  height: `${Math.max(d.amount > 0 ? 8 : 0, (d.amount / weeklySpending.max) * 100)}%`,
                }}
                title={`${d.date}: ${formatMoney(d.amount, settings.currency)}`}
              />
              <span className="text-[11px] font-medium text-[#777777] pb-1.5">{d.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderTopCategoryCard = () => (
    <div className="card-surface p-4 sm:p-5 space-y-3">
      <div className="flex items-center gap-2">
        <Award className="w-4 h-4 text-[#087A43]" />
        <h2 className="text-base font-bold text-[#171717]">
          {isUr ? 'سب سے بڑا خرچ' : 'Top Category'}
        </h2>
      </div>
      {!topCategory ? (
        <p className="text-sm text-[#777777] py-4">{t.noTransactions}</p>
      ) : (
        <div className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-lg font-bold text-[#171717] truncate">{topCategory.name}</p>
            <p className="text-lg font-bold text-[#F97316] tabular-nums shrink-0">
              {formatMoney(topCategory.amount, settings.currency, settings.hideBalances)}
            </p>
          </div>
          <p className="text-xs text-[#777777]">
            {isUr
              ? `کل اخراجات کا ${topCategory.pct}% حصہ`
              : `${topCategory.pct}% of your total recorded expenses`}
          </p>
          <div className="w-full h-2.5 rounded-full bg-[#E8F5EC] overflow-hidden">
            <div className="h-full bg-[#F97316] rounded-full" style={{ width: `${topCategory.pct}%` }} />
          </div>
        </div>
      )}
    </div>
  );

  const renderMostUsedToolCard = () => (
    <div className="card-surface p-4 sm:p-5 space-y-3">
      <div className="flex items-center gap-2">
        <Wrench className="w-4 h-4 text-[#087A43]" />
        <h2 className="text-base font-bold text-[#171717]">
          {isUr ? 'زیادہ استعمال شدہ ٹول' : 'Most Used Tool'}
        </h2>
      </div>
      {!mostUsedTool ? (
        <p className="text-sm text-[#777777] py-4">{t.noTransactions}</p>
      ) : (
        <div className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-lg font-bold text-[#087A43] truncate">{mostUsedTool.label}</p>
            <p className="text-sm font-bold text-[#171717] tabular-nums shrink-0">
              {mostUsedTool.count} {isUr ? 'اندراجات' : 'entries'}
            </p>
          </div>
          <div className="divide-y divide-[#F0F0F0] border-t border-[#E8F5EC]">
            {toolUsage.map((item) => (
              <div key={item.tool} className="flex items-center justify-between py-2 text-xs">
                <span className="font-semibold text-[#171717]">{item.label}</span>
                <span className="text-[#777777] tabular-nums">
                  {item.count} {isUr ? 'بار' : 'entries'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderBudgetHealthCard = () => (
    <div className="card-surface p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Activity className="w-4 h-4 text-[#087A43]" />
        <h2 className="text-base font-bold text-[#171717]">
          {isUr ? 'بجٹ کی حالت' : 'Budget Health'}
        </h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-3">
          <p className="text-[11px] font-semibold text-[#777777]">{t.totalIncome}</p>
          <p className="text-base font-bold text-[#087A43] tabular-nums mt-0.5">
            {formatMoney(totalIncome, settings.currency, settings.hideBalances)}
          </p>
        </div>
        <div className="rounded-xl bg-[#FFF8F0] border border-[#F97316]/30 p-3">
          <p className="text-[11px] font-semibold text-[#777777]">{t.totalSpent}</p>
          <p className="text-base font-bold text-[#F97316] tabular-nums mt-0.5">
            {formatMoney(summary.totalSpent, settings.currency, settings.hideBalances)}
          </p>
        </div>
        <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-3">
          <p className="text-[11px] font-semibold text-[#777777]">{t.totalSaved}</p>
          <p className="text-base font-bold text-[#087A43] tabular-nums mt-0.5">
            {formatMoney(totalSaved, settings.currency, settings.hideBalances)}
          </p>
        </div>
      </div>
      {totalIncome === 0 ? (
        <p className="text-xs text-[#777777]">
          {isUr
            ? 'بجٹ کا تناسب دیکھنے کے لیے آمدنی اور اخراجات درج کریں۔'
            : 'Record income and expenses to calculate your spending and savings ratios.'}
        </p>
      ) : (
        <div className="space-y-2.5">
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-[#171717]">{isUr ? 'خرچ کا تناسب' : 'Spending vs Income'}</span>
              <span className={expenseRatio > 100 ? 'text-red-600' : 'text-[#F97316]'}>
                {expenseRatio}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#E8F5EC] overflow-hidden">
              <div
                className={`h-full rounded-full ${expenseRatio > 100 ? 'bg-red-500' : 'bg-[#F97316]'}`}
                style={{ width: `${Math.min(100, expenseRatio)}%` }}
              />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-[#171717]">{isUr ? 'بچت کا تناسب' : 'Savings Rate'}</span>
              <span className="text-[#087A43]">{savingsRate}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#E8F5EC] overflow-hidden">
              <div
                className="h-full bg-[#087A43] rounded-full"
                style={{ width: `${Math.min(100, savingsRate)}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderIncomeVsExpenseChart = () => (
    <div className="card-surface p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[#171717]">{t.incomeVsExpense}</h2>
        <div className="flex items-center gap-3 text-xs text-[#777777]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#087A43]" />
            {t.income}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F97316]" />
            {t.expense}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#72C28E]" />
            {t.savings}
          </span>
        </div>
      </div>

      {currencyTx.length === 0 ? (
        <p className="text-sm text-[#777777] text-center py-8">{t.noTransactions}</p>
      ) : (
        <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-48 pt-4 border-b border-[#E8F5EC]">
          {monthlySeries.map((m) => (
            <div key={m.key} className="flex flex-col items-center h-full justify-end gap-2">
              <div className="flex items-end justify-center gap-1 w-full h-36">
                <div
                  className="w-2.5 sm:w-4 bg-[#087A43] rounded-t-md transition-all"
                  style={{ height: `${Math.max(m.income > 0 ? 6 : 0, (m.income / maxMonthly) * 100)}%` }}
                  title={`${t.income}: ${formatMoney(m.income, settings.currency)}`}
                />
                <div
                  className="w-2.5 sm:w-4 bg-[#F97316] rounded-t-md transition-all"
                  style={{ height: `${Math.max(m.expense > 0 ? 6 : 0, (m.expense / maxMonthly) * 100)}%` }}
                  title={`${t.expense}: ${formatMoney(m.expense, settings.currency)}`}
                />
                <div
                  className="w-2.5 sm:w-4 bg-[#72C28E] rounded-t-md transition-all"
                  style={{ height: `${Math.max(m.savings > 0 ? 6 : 0, (m.savings / maxMonthly) * 100)}%` }}
                  title={`${t.savings}: ${formatMoney(m.savings, settings.currency)}`}
                />
              </div>
              <span className="text-xs font-medium text-[#777777] pb-2 truncate max-w-full">
                {m.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderCategoryBreakdownCard = (limit?: number) => {
    const rows = limit ? categoryBreakdown.slice(0, limit) : categoryBreakdown;
    return (
      <div className="card-surface p-4 sm:p-5 space-y-3">
        <h2 className="text-base font-bold text-[#171717]">{t.categoryBreakdown}</h2>
        {rows.length === 0 ? (
          <p className="text-xs text-[#777777] py-4">{t.noTransactions}</p>
        ) : (
          <div className="space-y-3">
            {rows.map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#171717] truncate">{item.name}</span>
                  <span className="text-[#777777] tabular-nums shrink-0">
                    {formatMoney(item.amount, settings.currency, settings.hideBalances)} ({item.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#E8F5EC] overflow-hidden">
                  <div className="h-full bg-[#F97316] rounded-full" style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderSavingsProgressCard = () => (
    <div className="card-surface p-4 sm:p-5 space-y-3">
      <h2 className="text-base font-bold text-[#171717]">{t.savingsProgress}</h2>
      <div className="space-y-3">
        {goals.map((g) => {
          const prog = computeSavingsGoalSummary(g, savingsEntries, settings.currency);
          return (
            <div key={g.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#171717]">
                  {isUr ? g.titleUr : g.titleEn}
                </span>
                <span className="text-[#087A43] tabular-nums">
                  {formatMoney(prog.totalSaved, settings.currency, settings.hideBalances)}
                  {prog.targetAmount > 0 ? ` / ${formatMoney(prog.targetAmount, settings.currency, settings.hideBalances)}` : ''}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E8F5EC] overflow-hidden">
                <div
                  className="h-full bg-[#087A43] rounded-full"
                  style={{ width: `${prog.progressPercent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // Focused standalone sub-pages inside Insights folder
  if (section === 'weekly') {
    return (
      <div className="space-y-4">
        {renderBackToInsights(
          'Weekly Spending',
          'ہفتہ وار خرچ',
          'Expenses recorded over the last 7 days',
          'پچھلے 7 دن کے درج شدہ اخراجات'
        )}
        {renderWeeklyCard()}
      </div>
    );
  }
  if (section === 'top_category') {
    return (
      <div className="space-y-4">
        {renderBackToInsights(
          'Top Category',
          'سب سے بڑا خرچ',
          'Your highest recorded expense category',
          'سب سے زیادہ خرچ ہونے والی قسم'
        )}
        {renderTopCategoryCard()}
        {renderCategoryBreakdownCard()}
      </div>
    );
  }
  if (section === 'most_used_tool') {
    return (
      <div className="space-y-4">
        {renderBackToInsights(
          'Most Used Tool',
          'زیادہ استعمال شدہ ٹول',
          'Ranked by your saved entries on this device',
          'آپ کے محفوظ اندراجات کے مطابق ترتیب'
        )}
        {renderMostUsedToolCard()}
      </div>
    );
  }
  if (section === 'budget_health') {
    return (
      <div className="space-y-4">
        {renderBackToInsights(
          'Budget Health',
          'بجٹ کی حالت',
          'Income compared with spending and savings',
          'آمدنی، خرچ اور بچت کا تناسب'
        )}
        {renderBudgetHealthCard()}
      </div>
    );
  }
  if (section === 'savings_progress') {
    return (
      <div className="space-y-4">
        {renderBackToInsights(
          'Savings Goal Progress',
          'بچت اہداف کی پیش رفت',
          'Completion across all your savings goals',
          'تمام بچت اہداف کی موجودہ صورتحال'
        )}
        {renderSavingsProgressCard()}
      </div>
    );
  }
  if (section === 'income_expense') {
    return (
      <div className="space-y-4">
        {renderBackToInsights(
          'Income vs Expense',
          'آمدنی بمقابلہ خرچ',
          '6-month income, expense, and savings trend',
          'چھ ماہ کی آمدنی، خرچ اور بچت کا چارٹ'
        )}
        {renderIncomeVsExpenseChart()}
      </div>
    );
  }
  if (section === 'category_breakdown') {
    return (
      <div className="space-y-4">
        {renderBackToInsights(
          'Category Breakdown',
          'اخراجات کی اقسام',
          'Every recorded expense category ranked by total',
          'تمام اخراجات کی اقسام کی تفصیل'
        )}
        {renderCategoryBreakdownCard()}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer shrink-0"
            aria-label={t.back}
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
        )}
        <div className="w-10 h-10 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
          <BarChart3 className="w-5 h-5" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-[#171717]">{t.insightsTitle}</h1>
          <p className="text-sm text-[#777777] mt-0.5">{t.insightsSubtitle}</p>
        </div>
      </div>

      {/* Top KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card-surface p-4">
          <p className="text-xs text-[#777777] font-medium">{t.totalIncome}</p>
          <p className="text-lg font-bold text-[#087A43] tabular-nums mt-1">
            {formatMoney(totalIncome, settings.currency, settings.hideBalances)}
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs text-[#777777] font-medium">{t.totalSpent}</p>
          <p className="text-lg font-bold text-[#171717] tabular-nums mt-1">
            {formatMoney(summary.totalSpent, settings.currency, settings.hideBalances)}
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs text-[#777777] font-medium">{t.totalSaved}</p>
          <p className="text-lg font-bold text-[#087A43] tabular-nums mt-1">
            {formatMoney(totalSaved, settings.currency, settings.hideBalances)}
          </p>
        </div>
        <div className="card-surface p-4">
          <p className="text-xs text-[#777777] font-medium">{t.businessProfitLoss}</p>
          <p
            className={`text-lg font-bold tabular-nums mt-1 ${
              summary.businessProfitLoss >= 0 ? 'text-[#087A43]' : 'text-red-600'
            }`}
          >
            {formatMoney(summary.businessProfitLoss, settings.currency, settings.hideBalances)}
          </p>
        </div>
      </div>

      {/* 6-Month Bar Chart */}
      {renderIncomeVsExpenseChart()}

      {/* Breakdown + Goals Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderCategoryBreakdownCard(6)}
        {renderSavingsProgressCard()}
      </div>

      {/* Insights Folder Quick Directory */}
      {onNavigate && (
        <div className="card-surface divide-y divide-[#E8F5F0] overflow-hidden">
          {[
            { route: 'insights_weekly' as RouteId, en: 'Weekly Spending', ur: 'ہفتہ وار خرچ', icon: CalendarDays },
            { route: 'insights_top_category' as RouteId, en: 'Top Category', ur: 'سب سے بڑا خرچ', icon: Award },
            { route: 'insights_most_used_tool' as RouteId, en: 'Most Used Tool', ur: 'زیادہ استعمال شدہ ٹول', icon: Wrench },
            { route: 'insights_budget_health' as RouteId, en: 'Budget Health', ur: 'بجٹ کی حالت', icon: Activity },
            { route: 'insights_savings_progress' as RouteId, en: 'Savings Goal Progress', ur: 'بچت اہداف کی پیش رفت', icon: Target },
            { route: 'insights_income_expense' as RouteId, en: 'Income vs Expense', ur: 'آمدنی بمقابلہ خرچ', icon: BarChart3 },
            { route: 'insights_category_breakdown' as RouteId, en: 'Category Breakdown', ur: 'اخراجات کی اقسام', icon: PieChart },
            { route: 'history' as RouteId, en: 'History', ur: 'لین دین کی تاریخ', icon: History },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.route}
                href={getRoutePath(item.route)}
                onClick={(e) => handleLink(e, item.route)}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#E8F5EC]/60 transition-colors"
              >
                <span className="flex items-center gap-3 text-sm font-semibold text-[#171717]">
                  <span className="w-8 h-8 rounded-lg bg-[#E8F5EC] text-[#087A43] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  {isUr ? item.ur : item.en}
                </span>
                <ChevronRight className="w-4 h-4 text-[#777777] rtl:rotate-180" />
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
