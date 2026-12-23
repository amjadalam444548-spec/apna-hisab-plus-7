import { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import type { AppSettings, SavingsEntry, SavingsGoal, Transaction } from '../types';
import { getTranslations } from '../lib/i18n';
import { computeLedgerSummary, formatMoney } from '../lib/accounting';
import { computeSavingsGoalSummary, computeTotalSavingsEntriesNet } from '../lib/savingsAccounting';

interface InsightsViewProps {
  settings: AppSettings;
  goals: SavingsGoal[];
  savingsEntries: SavingsEntry[];
  transactions: Transaction[];
}

export function InsightsView({ settings, goals, savingsEntries, transactions }: InsightsViewProps) {
  const t = getTranslations(settings.language);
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
      const label = d.toLocaleDateString(settings.language === 'ur' ? 'ur-PK' : 'en-US', {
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
  }, [currencyTx, settings.language]);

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
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
    const total = items.reduce((sum, i) => sum + i.amount, 0) || 1;
    return items.map((item) => ({
      ...item,
      pct: Math.round((item.amount / total) * 100),
    }));
  }, [currencyTx]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
          <BarChart3 className="w-5 h-5" strokeWidth={2} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#171717]">{t.insightsTitle}</h1>
          <p className="text-sm text-[#777777] mt-0.5">{t.insightsSubtitle}</p>
        </div>
      </div>

      {/* Top KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card-surface p-4">
          <p className="text-xs text-[#777777] font-medium">{t.totalIncome}</p>
          <p className="text-lg font-bold text-[#087A43] tabular-nums mt-1">
            {formatMoney(
              summary.personalIncome + summary.businessSalesTotal + summary.businessIncomeTotal,
              settings.currency,
              settings.hideBalances
            )}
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
            {formatMoney(
              summary.totalSaved + totalSavingsGoalsNet,
              settings.currency,
              settings.hideBalances
            )}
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

      {/* 6-Month Bar Chart (Clean Inline SVG / Flex Chart) */}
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

      {/* Breakdown + Goals Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Expense Category Breakdown */}
        <div className="card-surface p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-bold text-[#171717]">{t.categoryBreakdown}</h2>
          {categoryBreakdown.length === 0 ? (
            <p className="text-xs text-[#777777] py-4">{t.noTransactions}</p>
          ) : (
            <div className="space-y-3">
              {categoryBreakdown.map((item) => (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#171717] truncate">{item.name}</span>
                    <span className="text-[#777777] tabular-nums shrink-0">
                      {formatMoney(item.amount, settings.currency, settings.hideBalances)} ({item.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#E8F5EC] overflow-hidden">
                    <div
                      className="h-full bg-[#F97316] rounded-full"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Savings Progress */}
        <div className="card-surface p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-bold text-[#171717]">{t.savingsProgress}</h2>
          <div className="space-y-3">
            {goals.map((g) => {
              const prog = computeSavingsGoalSummary(g, savingsEntries, settings.currency);
              return (
                <div key={g.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#171717]">
                      {settings.language === 'ur' ? g.titleUr : g.titleEn}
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
      </div>
    </div>
  );
}
