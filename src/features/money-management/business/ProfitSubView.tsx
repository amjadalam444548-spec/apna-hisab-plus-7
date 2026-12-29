import { useState } from 'react';
import { ArrowLeft, Coins } from 'lucide-react';
import type { BusinessEntry, BusinessPeriod, Currency, Language } from '../../../core/types/types';
import { formatMoney } from '../../../services/calculations/accounting';
import { computeBusinessSummary, computeDailyProfitHistory } from '../../../services/calculations/businessAccounting';

interface ProfitSubViewProps {
  entries: BusinessEntry[];
  currency: Currency;
  lang: Language;
  hideBalances: boolean;
  initialPeriod: BusinessPeriod;
  onBack: () => void;
}

export function ProfitSubView({
  entries,
  currency,
  lang,
  hideBalances,
  initialPeriod,
  onBack,
}: ProfitSubViewProps) {
  const isUr = lang === 'ur';
  const [period, setPeriod] = useState<BusinessPeriod>(initialPeriod);

  const daily = computeBusinessSummary(entries, [], currency, 'daily');
  const weekly = computeBusinessSummary(entries, [], currency, 'weekly');
  const monthly = computeBusinessSummary(entries, [], currency, 'monthly');
  const active = computeBusinessSummary(entries, [], currency, period);
  const historyRows = computeDailyProfitHistory(entries, currency, period);

  const tabs: { id: BusinessPeriod; en: string; ur: string }[] = [
    { id: 'all', en: 'All', ur: 'سب' },
    { id: 'daily', en: 'Daily', ur: 'روزانہ' },
    { id: 'weekly', en: 'Weekly', ur: 'ہفتہ وار' },
    { id: 'monthly', en: 'Monthly', ur: 'ماہانہ' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#171717]">
            {isUr ? 'آج کا پرافٹ' : "Today's Profit"}
          </h1>
          <p className="text-xs text-[#777777]">Aaj Ka Profit</p>
        </div>
      </div>

      {/* Period Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {[
          { label: isUr ? 'روزانہ منافع' : 'Daily Profit', val: daily.netProfit },
          { label: isUr ? 'ہفتہ وار منافع' : 'Weekly Profit', val: weekly.netProfit },
          { label: isUr ? 'ماہانہ منافع' : 'Monthly Profit', val: monthly.netProfit },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-[#C4E2D2] rounded-2xl p-3">
            <p className="text-[11px] text-[#777777] font-medium truncate">{card.label}</p>
            <p
              className={`text-sm sm:text-base font-bold tabular-nums mt-0.5 truncate ${
                card.val >= 0 ? 'text-[#087A43]' : 'text-red-600'
              }`}
            >
              {formatMoney(card.val, currency, hideBalances)}
            </p>
          </div>
        ))}
      </div>

      {/* Active Period Breakdown */}
      <div className="rounded-2xl bg-[#086B3C] text-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#E8F5EC]" />
            <span className="text-sm font-bold">
              {isUr ? 'خالص منافع = آمدنی - اخراجات' : 'Net Profit = Total Income - Total Expenses'}
            </span>
          </div>
          <div className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriod(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  period === tab.id ? 'bg-white text-[#087A43]' : 'bg-[#0B7A43] text-white'
                }`}
              >
                {isUr ? tab.ur : tab.en}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#0B7A43] p-3">
            <p className="text-[11px] text-[#E8F5EC]">{isUr ? 'کل آمدنی' : 'Total Income'}</p>
            <p className="text-sm sm:text-lg font-bold tabular-nums mt-0.5 truncate">
              {formatMoney(active.totalIncome, currency, hideBalances)}
            </p>
          </div>
          <div className="rounded-xl bg-[#0B7A43] p-3">
            <p className="text-[11px] text-[#E8F5EC]">{isUr ? 'کل خرچ' : 'Total Expenses'}</p>
            <p className="text-sm sm:text-lg font-bold tabular-nums mt-0.5 truncate">
              {formatMoney(active.totalExpenses, currency, hideBalances)}
            </p>
          </div>
          <div className="rounded-xl bg-white text-[#087A43] p-3">
            <p className="text-[11px] font-semibold">{isUr ? 'خالص منافع' : 'Net Profit'}</p>
            <p className="text-sm sm:text-lg font-bold tabular-nums mt-0.5 truncate">
              {formatMoney(active.netProfit, currency, hideBalances)}
            </p>
          </div>
        </div>
        <p className="text-[11px] text-[#E8F5EC]/85">
          {isUr
            ? 'قرض لینا یا دینا منافع میں شامل نہیں ہوتا۔ ہر آمدنی و خرچ ایک منفرد ID کے ساتھ صرف ایک بار شمار ہوتا ہے۔'
            : 'Loans and repayments are strictly excluded from profit. Each earning and expense uses a unique ID so nothing is counted twice.'}
        </p>
      </div>

      {/* Profit History Table */}
      <div className="card-surface p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#171717]">
          {isUr ? 'تاریخ وار منافع ہسٹری' : 'Profit History'}
        </h2>
        {historyRows.length === 0 ? (
          <p className="text-xs text-[#777777] py-4">
            {isUr ? 'کوئی ریکارڈ موجود نہیں۔' : 'No profit records for this period.'}
          </p>
        ) : (
          <div className="divide-y divide-[#E8F5EC]">
            {historyRows.map((row) => (
              <div key={row.date} className="py-2.5 grid grid-cols-4 gap-2 text-xs tabular-nums items-center">
                <span className="font-semibold text-[#171717]">{row.date}</span>
                <span className="text-[#087A43] text-end">
                  +{formatMoney(row.income, currency, hideBalances)}
                </span>
                <span className="text-[#777777] text-end">
                  -{formatMoney(row.expenses, currency, hideBalances)}
                </span>
                <span
                  className={`font-bold text-end ${
                    row.profit >= 0 ? 'text-[#087A43]' : 'text-red-600'
                  }`}
                >
                  {formatMoney(row.profit, currency, hideBalances)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
