import { useState } from 'react';
import { ArrowLeft, Edit2, Plus, Trash2 } from 'lucide-react';
import type { BusinessEntry, BusinessPeriod, Currency, Language } from '../../../core/types/types';
import { formatMoney } from '../../../services/calculations/accounting';
import { isDateInPeriod } from '../../../services/calculations/businessAccounting';

interface EntriesSubViewProps {
  kind: 'earning' | 'expense';
  entries: BusinessEntry[];
  currency: Currency;
  lang: Language;
  hideBalances: boolean;
  initialPeriod: BusinessPeriod;
  onBack: () => void;
  onAdd: () => void;
  onEdit: (entry: BusinessEntry) => void;
  onDelete: (entry: BusinessEntry) => void;
}

export function EntriesSubView({
  kind,
  entries,
  currency,
  lang,
  hideBalances,
  initialPeriod,
  onBack,
  onAdd,
  onEdit,
  onDelete,
}: EntriesSubViewProps) {
  const isUr = lang === 'ur';
  const isEarning = kind === 'earning';
  const [period, setPeriod] = useState<BusinessPeriod>(initialPeriod);

  const allCurrency = entries.filter((e) => e.currency === currency && e.kind === kind);
  const dailyTotal = allCurrency
    .filter((e) => isDateInPeriod(e.date, 'daily'))
    .reduce((s, e) => s + e.amount, 0);
  const weeklyTotal = allCurrency
    .filter((e) => isDateInPeriod(e.date, 'weekly'))
    .reduce((s, e) => s + e.amount, 0);
  const monthlyTotal = allCurrency
    .filter((e) => isDateInPeriod(e.date, 'monthly'))
    .reduce((s, e) => s + e.amount, 0);

  const visible = allCurrency.filter((e) => isDateInPeriod(e.date, period));
  const periodTotal = visible.reduce((s, e) => s + e.amount, 0);

  const periodTabs: { id: BusinessPeriod; en: string; ur: string }[] = [
    { id: 'all', en: 'All', ur: 'سب' },
    { id: 'daily', en: 'Daily', ur: 'روزانہ' },
    { id: 'weekly', en: 'Weekly', ur: 'ہفتہ وار' },
    { id: 'monthly', en: 'Monthly', ur: 'ماہانہ' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-[#171717] truncate">
              {isEarning
                ? isUr ? 'آج کی کمائی' : "Today's Earning"
                : isUr ? 'آج کا خرچ' : "Today's Expense"}
            </h1>
            <p className="text-xs text-[#777777]">
              {isEarning ? 'Aaj Ki Kamai' : 'Aaj Ka Kharcha'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="min-h-[42px] px-3.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isEarning ? (isUr ? 'کمائی شامل' : 'Add Earning') : (isUr ? 'خرچ شامل' : 'Add Expense')}</span>
        </button>
      </div>

      {/* Period Summary Reports */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="bg-white border border-[#C4E2D2] rounded-2xl p-3">
          <p className="text-[11px] text-[#777777] font-medium">{isUr ? 'روزانہ' : 'Daily'}</p>
          <p className={`text-sm sm:text-base font-bold tabular-nums mt-0.5 truncate ${isEarning ? 'text-[#087A43]' : 'text-[#171717]'}`}>
            {formatMoney(dailyTotal, currency, hideBalances)}
          </p>
        </div>
        <div className="bg-white border border-[#C4E2D2] rounded-2xl p-3">
          <p className="text-[11px] text-[#777777] font-medium">{isUr ? 'ہفتہ وار' : 'Weekly'}</p>
          <p className={`text-sm sm:text-base font-bold tabular-nums mt-0.5 truncate ${isEarning ? 'text-[#087A43]' : 'text-[#171717]'}`}>
            {formatMoney(weeklyTotal, currency, hideBalances)}
          </p>
        </div>
        <div className="bg-white border border-[#C4E2D2] rounded-2xl p-3">
          <p className="text-[11px] text-[#777777] font-medium">{isUr ? 'ماہانہ' : 'Monthly'}</p>
          <p className={`text-sm sm:text-base font-bold tabular-nums mt-0.5 truncate ${isEarning ? 'text-[#087A43]' : 'text-[#171717]'}`}>
            {formatMoney(monthlyTotal, currency, hideBalances)}
          </p>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 bg-[#E8F5EC] rounded-xl">
          {periodTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                period === tab.id ? 'bg-white text-[#087A43] shadow-sm' : 'text-[#777777]'
              }`}
            >
              {isUr ? tab.ur : tab.en}
            </button>
          ))}
        </div>
        <p className="text-xs font-bold text-[#087A43] tabular-nums">
          {visible.length} · {formatMoney(periodTotal, currency, hideBalances)}
        </p>
      </div>

      {/* History */}
      <div className="card-surface p-4">
        {visible.length === 0 ? (
          <p className="text-sm text-[#777777] text-center py-8">
            {isUr ? 'اس مدت میں کوئی ریکارڈ موجود نہیں ہے۔' : 'No records found for this period.'}
          </p>
        ) : (
          <div className="divide-y divide-[#E8F5EC]">
            {visible.map((entry) => (
              <div key={entry.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#171717] truncate">
                    {entry.description}
                  </p>
                  <p className="text-xs text-[#777777] tabular-nums mt-0.5">
                    {entry.date}
                    {entry.category ? ` · ${entry.category}` : ''}
                    {entry.customerName ? ` · ${entry.customerName}` : ''}
                    {` · ${entry.paymentMethod}`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      isEarning ? 'text-[#087A43]' : 'text-[#171717]'
                    }`}
                  >
                    {isEarning ? '+' : '-'}
                    {formatMoney(entry.amount, entry.currency, hideBalances)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEdit(entry)}
                    className="min-h-[34px] min-w-[34px] rounded-lg text-[#777777] hover:bg-[#E8F5EC] hover:text-[#087A43] flex items-center justify-center cursor-pointer"
                    aria-label="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(entry)}
                    className="min-h-[34px] min-w-[34px] rounded-lg text-[#777777] hover:bg-red-50 hover:text-red-600 flex items-center justify-center cursor-pointer"
                    aria-label="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
