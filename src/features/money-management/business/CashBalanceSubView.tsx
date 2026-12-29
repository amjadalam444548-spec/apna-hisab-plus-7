import { useState } from 'react';
import { ArrowLeft, Wallet } from 'lucide-react';
import type { BusinessEntry, BusinessLoan, BusinessPeriod, Currency, Language } from '../../../core/types/types';
import { formatMoney } from '../../../services/calculations/accounting';
import { buildBusinessActivityFeed, type BusinessSummary } from '../../../services/calculations/businessAccounting';

interface CashBalanceSubViewProps {
  summary: BusinessSummary;
  entries: BusinessEntry[];
  loans: BusinessLoan[];
  currency: Currency;
  period: BusinessPeriod;
  lang: Language;
  hideBalances: boolean;
  onBack: () => void;
  onSaveOpeningCash: (amount: number) => void;
}

export function CashBalanceSubView({
  summary,
  entries,
  loans,
  currency,
  period,
  lang,
  hideBalances,
  onBack,
  onSaveOpeningCash,
}: CashBalanceSubViewProps) {
  const isUr = lang === 'ur';
  const [openingInput, setOpeningInput] = useState(
    summary.openingCash > 0 ? String(summary.openingCash) : ''
  );

  const activity = buildBusinessActivityFeed(entries, loans, currency, period);

  const handleSaveOpening = () => {
    const num = Number(openingInput);
    onSaveOpeningCash(Number.isFinite(num) && num >= 0 ? num : 0);
  };

  const rows: { label: string; value: number; sign: '+' | '-' | '='; strong?: boolean }[] = [
    ...(period === 'all'
      ? [{ label: isUr ? 'ابتدائی نقد (Opening Cash)' : 'Opening Cash', value: summary.openingCash, sign: '+' as const }]
      : []),
    { label: isUr ? 'کاروباری آمدنی' : 'Business Income', value: summary.totalIncome, sign: '+' },
    { label: isUr ? 'کاروباری اخراجات' : 'Business Expenses', value: summary.totalExpenses, sign: '-' },
    { label: isUr ? 'قرض لیا گیا (Loans Received)' : 'Loans Received', value: summary.loansTakenPrincipal, sign: '+' },
    { label: isUr ? 'قرض دیا گیا (Loans Given)' : 'Loans Given', value: summary.loansGivenPrincipal, sign: '-' },
    { label: isUr ? 'قرض واپسی ملی' : 'Loan Repayments Received', value: summary.repaymentsReceived, sign: '+' },
    { label: isUr ? 'قرض واپسی ادا کی' : 'Loan Repayments Paid', value: summary.repaymentsPaid, sign: '-' },
    {
      label: isUr ? 'موجودہ نقد بیلنس' : 'Current Cash',
      value: summary.currentBalance,
      sign: '=',
      strong: true,
    },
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
            {isUr ? 'میرے پاس کتنے پیسے ہیں؟' : 'How Much Money Do I Have?'}
          </h1>
          <p className="text-xs text-[#777777]">Mere Paas Kitne Paise Hain</p>
        </div>
      </div>

      {/* Big Cash Display */}
      <div className="rounded-2xl bg-[#086B3C] text-white p-5 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E8F5EC]">
            {isUr ? 'موجودہ کاروباری نقد' : 'Current Business Cash'} ({period.toUpperCase()})
          </p>
          <p className="text-3xl font-extrabold tabular-nums mt-1">
            {formatMoney(summary.currentBalance, currency, hideBalances)}
          </p>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-[#0B7A43] flex items-center justify-center shrink-0">
          <Wallet className="w-6 h-6 text-white" />
        </div>
      </div>

      {/* Opening Cash Editor */}
      <div className="card-surface p-4 space-y-2.5">
        <label className="block text-xs font-bold text-[#171717]">
          {isUr ? 'ابتدائی نقد رقم (Opening Cash)' : 'Opening Cash Balance'} ({currency})
        </label>
        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={openingInput}
            onChange={(e) => setOpeningInput(e.target.value)}
            placeholder="0"
            className="flex-1 min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] text-sm font-bold tabular-nums"
          />
          <button
            type="button"
            onClick={handleSaveOpening}
            className="min-h-[42px] px-4 rounded-xl bg-[#087A43] hover:bg-[#086B3C] text-white text-xs font-bold cursor-pointer"
          >
            {isUr ? 'محفوظ کریں' : 'Save'}
          </button>
        </div>
      </div>

      {/* Exact Formula Breakdown */}
      <div className="card-surface p-4 space-y-2">
        <h2 className="text-sm font-bold text-[#171717] mb-2">
          {isUr ? 'نقد بیلنس کا مکمل حساب' : 'Cash Balance Calculation'}
        </h2>
        <div className="divide-y divide-[#E8F5EC]">
          {rows.map((r) => (
            <div
              key={r.label}
              className={`py-2.5 flex items-center justify-between gap-2 text-sm ${
                r.strong ? 'font-bold text-[#087A43] pt-3' : 'text-[#171717]'
              }`}
            >
              <span>
                <span className="inline-block w-5 text-[#777777] font-bold">{r.sign}</span>
                {r.label}
              </span>
              <span className="tabular-nums">
                {formatMoney(r.value, currency, hideBalances)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Combined History */}
      <div className="card-surface p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#171717]">
          {isUr ? 'تمام کاروباری لین دین ہسٹری' : 'Transaction History'}
        </h2>
        {activity.length === 0 ? (
          <p className="text-xs text-[#777777] py-4">
            {isUr ? 'کوئی لین دین موجود نہیں۔' : 'No business records in this period.'}
          </p>
        ) : (
          <div className="divide-y divide-[#E8F5EC]">
            {activity.map((row) => (
              <div key={`${row.kind}-${row.id}`} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#171717] truncate">{row.title}</p>
                  <p className="text-xs text-[#777777] tabular-nums">
                    {row.date} · {row.subtitle}
                  </p>
                </div>
                <span
                  className={`text-sm font-bold tabular-nums shrink-0 ${
                    row.isCashIn ? 'text-[#087A43]' : 'text-[#171717]'
                  }`}
                >
                  {row.isCashIn ? '+' : '-'}
                  {formatMoney(row.amount, row.currency, hideBalances)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
