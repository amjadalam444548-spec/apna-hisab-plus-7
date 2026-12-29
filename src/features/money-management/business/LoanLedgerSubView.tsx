import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Edit2, Plus, Search, Trash2 } from 'lucide-react';
import type { BusinessLoan, Currency, Language } from '../../../core/types/types';
import { formatMoney } from '../../../services/calculations/accounting';
import { getLoanOutstanding, getLoanRepaidTotal } from '../../../services/calculations/businessAccounting';

interface LoanLedgerSubViewProps {
  direction: 'given' | 'taken';
  loans: BusinessLoan[];
  currency: Currency;
  lang: Language;
  hideBalances: boolean;
  onBack: () => void;
  onAddLoan: () => void;
  onEditLoan: (loan: BusinessLoan) => void;
  onDeleteLoan: (loan: BusinessLoan) => void;
  onAddRepayment: (loan: BusinessLoan) => void;
  onDeleteRepayment: (loan: BusinessLoan, repaymentId: string) => void;
}

export function LoanLedgerSubView({
  direction,
  loans,
  currency,
  lang,
  hideBalances,
  onBack,
  onAddLoan,
  onEditLoan,
  onDeleteLoan,
  onAddRepayment,
  onDeleteRepayment,
}: LoanLedgerSubViewProps) {
  const isUr = lang === 'ur';
  const isGiven = direction === 'given';
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'due' | 'settled'>('all');

  const scoped = loans.filter((l) => l.currency === currency && l.direction === direction);
  const q = search.trim().toLowerCase();
  const visible = scoped.filter((l) => {
    const out = getLoanOutstanding(l);
    if (filter === 'due' && out <= 0) return false;
    if (filter === 'settled' && out > 0) return false;
    if (q) {
      return `${l.partyName} ${l.phone ?? ''} ${l.description}`.toLowerCase().includes(q);
    }
    return true;
  });

  const totalPrincipal = scoped.reduce((s, l) => s + l.principalAmount, 0);
  const totalRepaid = scoped.reduce((s, l) => s + getLoanRepaidTotal(l), 0);
  const totalDue = scoped.reduce((s, l) => s + getLoanOutstanding(l), 0);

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
              {isGiven
                ? isUr ? 'قرض دیا / کھاتہ دیا' : 'Loan Given / Khata Given'
                : isUr ? 'قرض لیا' : 'Loan Taken'}
            </h1>
            <p className="text-xs text-[#777777]">
              {isGiven ? 'Qarz Diya / Khata Diya' : 'Qarz Liya'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onAddLoan}
          className="min-h-[42px] px-3.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isUr ? 'نیا قرض' : 'Add Loan'}</span>
        </button>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="bg-white border border-[#C4E2D2] rounded-2xl p-3">
          <p className="text-[11px] text-[#777777] font-medium">
            {isGiven ? (isUr ? 'کل دیا' : 'Total Given') : (isUr ? 'کل لیا' : 'Total Borrowed')}
          </p>
          <p className="text-sm sm:text-base font-bold text-[#171717] tabular-nums mt-0.5 truncate">
            {formatMoney(totalPrincipal, currency, hideBalances)}
          </p>
        </div>
        <div className="bg-white border border-[#C4E2D2] rounded-2xl p-3">
          <p className="text-[11px] text-[#777777] font-medium">
            {isGiven ? (isUr ? 'وصول ہوا' : 'Repaid') : (isUr ? 'ادا کیا' : 'Paid Back')}
          </p>
          <p className="text-sm sm:text-base font-bold text-[#087A43] tabular-nums mt-0.5 truncate">
            {formatMoney(totalRepaid, currency, hideBalances)}
          </p>
        </div>
        <div className="bg-[#E8F5EC] border border-[#C4E2D2] rounded-2xl p-3">
          <p className="text-[11px] text-[#087A43] font-semibold">
            {isUr ? 'باقی واجب' : 'Outstanding'}
          </p>
          <p className="text-sm sm:text-base font-bold text-[#087A43] tabular-nums mt-0.5 truncate">
            {formatMoney(totalDue, currency, hideBalances)}
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="card-surface p-3.5 flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#777777] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isGiven ? (isUr ? 'گاہک تلاش کریں' : 'Search customer...') : (isUr ? 'قرض دہندہ تلاش کریں' : 'Search lender...')}
            className="w-full min-h-[40px] ps-9 pe-3 rounded-xl border border-[#C4E2D2] bg-[#FFF8F0] text-xs focus:outline-none focus:ring-2 focus:ring-[#087A43]"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#E8F5EC] rounded-xl w-fit">
          {(['all', 'due', 'settled'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                filter === f ? 'bg-white text-[#087A43] shadow-sm' : 'text-[#777777]'
              }`}
            >
              {f === 'all'
                ? isUr ? 'سب' : 'All'
                : f === 'due'
                  ? isUr ? 'باقی' : 'Due'
                  : isUr ? 'ادا شدہ' : 'Settled'}
            </button>
          ))}
        </div>
      </div>

      {/* Loan Cards */}
      {visible.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-[#777777]">
          {isUr ? 'کوئی قرض ریکارڈ موجود نہیں ہے۔' : 'No loan records found.'}
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((loan) => {
            const repaid = getLoanRepaidTotal(loan);
            const outstanding = getLoanOutstanding(loan);
            const settled = outstanding <= 0;
            return (
              <div key={loan.id} className="card-surface p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-[#171717] truncate">
                        {loan.partyName}
                      </h2>
                      {settled && <CheckCircle2 className="w-4 h-4 text-[#087A43] shrink-0" />}
                    </div>
                    <p className="text-xs text-[#777777] mt-0.5 tabular-nums">
                      {loan.date}
                      {loan.dueDate ? ` · ${isUr ? 'واپسی:' : 'Due:'} ${loan.dueDate}` : ''}
                      {loan.phone ? ` · ${loan.phone}` : ''}
                    </p>
                    {loan.description && (
                      <p className="text-xs text-[#777777] mt-0.5">{loan.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditLoan(loan)}
                      className="min-h-[34px] min-w-[34px] rounded-lg text-[#777777] hover:bg-[#E8F5EC] hover:text-[#087A43] flex items-center justify-center cursor-pointer"
                      aria-label="Edit loan"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteLoan(loan)}
                      className="min-h-[34px] min-w-[34px] rounded-lg text-[#777777] hover:bg-red-50 hover:text-red-600 flex items-center justify-center cursor-pointer"
                      aria-label="Delete loan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Clear calculation row */}
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-2.5 text-xs tabular-nums">
                  <div>
                    <p className="text-[#777777]">{isUr ? 'اصل رقم' : 'Principal'}</p>
                    <p className="font-bold text-[#171717] mt-0.5">
                      {formatMoney(loan.principalAmount, loan.currency, hideBalances)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#777777]">{isGiven ? (isUr ? 'وصول' : 'Repaid') : (isUr ? 'ادا شدہ' : 'Paid')}</p>
                    <p className="font-bold text-[#087A43] mt-0.5">
                      {formatMoney(repaid, loan.currency, hideBalances)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#777777]">{isUr ? 'باقی' : 'Outstanding'}</p>
                    <p className={`font-bold mt-0.5 ${settled ? 'text-[#087A43]' : 'text-[#F97316]'}`}>
                      {formatMoney(outstanding, loan.currency, hideBalances)}
                    </p>
                  </div>
                </div>

                {!settled && (
                  <button
                    type="button"
                    onClick={() => onAddRepayment(loan)}
                    className="w-full min-h-[40px] rounded-xl bg-[#087A43] hover:bg-[#086B3C] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {isGiven
                        ? isUr ? 'وصولی / قسط درج کریں' : 'Record Partial / Full Repayment'
                        : isUr ? 'ادائیگی / قسط درج کریں' : 'Pay Partial / Full Repayment'}
                    </span>
                  </button>
                )}

                {loan.repayments.length > 0 && (
                  <div className="border-t border-[#E8F5EC] pt-2.5 space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#777777]">
                      {isUr ? 'واپسی ہسٹری' : 'Repayment History'}
                    </p>
                    {loan.repayments.map((rep) => (
                      <div key={rep.id} className="flex items-center justify-between text-xs gap-2">
                        <span className="text-[#777777] tabular-nums truncate">
                          {rep.date} · {rep.paymentMethod}
                          {rep.note ? ` · ${rep.note}` : ''}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-bold text-[#087A43] tabular-nums">
                            {formatMoney(rep.amount, loan.currency, hideBalances)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteRepayment(loan, rep.id)}
                            className="p-1 rounded text-[#777777] hover:text-red-600 cursor-pointer"
                            aria-label="Delete repayment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
