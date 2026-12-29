import { AlertTriangle } from 'lucide-react';
import type { Currency, Language } from '../../../core/types/types';
import { formatMoney } from '../../../services/calculations/accounting';
import type { FinancialOverviewStats } from '../../../services/calculations/homeHisabAccounting';

interface FinancialOverviewDonutProps {
  overview: FinancialOverviewStats;
  currency: Currency;
  lang: Language;
  hideBalances?: boolean;
}

/**
 * Dynamic two-segment donut chart strictly for Financial Overview:
 * - BLUE (#2563EB): Available Balance / Remaining Budget
 * - RED  (#DC2626): Total Expenses
 *
 * Income is never displayed as a separate colored chart segment.
 */
export function FinancialOverviewDonut({
  overview,
  currency,
  lang,
  hideBalances = false,
}: FinancialOverviewDonutProps) {
  const isUr = lang === 'ur';

  const SIZE = 180;
  const STROKE = 24;
  const RADIUS = (SIZE - STROKE) / 2;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  const redPct = overview.chartExpenseRatio;
  const bluePct = overview.chartRemainingRatio;

  const redLength = (redPct / 100) * CIRCUMFERENCE;
  const blueLength = (bluePct / 100) * CIRCUMFERENCE;

  const fmtPct = (val: number | null) => {
    if (val === null || !Number.isFinite(val)) return '—';
    const rounded = Math.round(val * 10) / 10;
    return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)}%`;
  };

  const isOverBudget = overview.status === 'over_budget';
  const isNoIncomeWithExpense = overview.status === 'no_income_expenses';
  const isEmpty = overview.status === 'empty';

  return (
    <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base sm:text-lg font-bold text-[#171717]">
          {isUr ? 'مالی جائزہ' : 'Financial Overview'}
        </h2>
        <span className="text-[11px] font-semibold text-[#777777] whitespace-nowrap">
          {isUr ? 'بقیہ بجٹ بمقابلہ اخراجات' : 'Balance vs Expenses'}
        </span>
      </div>

      {/* Warning banner for zero-income-with-expenses or deficit */}
      {(isOverBudget || isNoIncomeWithExpense) && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-700"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
          <div className="space-y-0.5">
            {isNoIncomeWithExpense ? (
              <p className="font-semibold">
                {isUr
                  ? `اس مدت میں کوئی آمدنی درج نہیں ہے۔ اخراجات: ${formatMoney(overview.totalExpenses, currency, hideBalances)}`
                  : `No income recorded for this period yet. Expenses recorded: ${formatMoney(overview.totalExpenses, currency, hideBalances)}.`}
              </p>
            ) : (
              <p className="font-semibold">
                {isUr
                  ? `اخراجات آمدنی سے ${formatMoney(overview.deficitAmount, currency, hideBalances)} زیادہ ہیں۔`
                  : `Expenses exceed income by ${formatMoney(overview.deficitAmount, currency, hideBalances)}.`}
              </p>
            )}
            <p className="text-[11px] text-red-600">
              {isUr
                ? 'بقیہ بجٹ 0% پر محدود ہے تاکہ غلط فیصد نہ دکھائی جائے۔'
                : 'Remaining budget is capped at 0% to avoid negative chart percentages.'}
            </p>
          </div>
        </div>
      )}

      {/* Donut + strictly two indicators (BLUE & RED) */}
      <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-7">
        {/* Dynamic SVG Donut */}
        <div className="relative w-[180px] h-[180px] shrink-0">
          <svg
            width={SIZE}
            height={SIZE}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="w-full h-full -rotate-90"
            role="img"
            aria-label={
              isUr
                ? 'مالی جائزہ ڈونٹ چارٹ: نیلا بقیہ بیلنس، سرخ کل اخراجات'
                : 'Financial Overview donut chart: blue remaining balance, red total expenses'
            }
          >
            {/* Base neutral track */}
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="#E5E7EB"
              strokeWidth={STROKE}
            />

            {/* BLUE segment: Available Balance / Remaining Budget */}
            {blueLength > 0 && (
              <circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke="#2563EB"
                strokeWidth={STROKE}
                strokeDasharray={`${blueLength} ${CIRCUMFERENCE}`}
                strokeDashoffset={0}
                strokeLinecap="butt"
                className="transition-all duration-500 ease-out"
              />
            )}

            {/* RED segment: Total Expenses (starts cleanly where blue ends) */}
            {redLength > 0 && (
              <circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke="#DC2626"
                strokeWidth={STROKE}
                strokeDasharray={`${redLength} ${CIRCUMFERENCE}`}
                strokeDashoffset={-blueLength}
                strokeLinecap="butt"
                className="transition-all duration-500 ease-out"
              />
            )}
          </svg>

          {/* Center readout */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pointer-events-none">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#777777]">
              {isOverBudget || isNoIncomeWithExpense
                ? isUr ? 'بجٹ خسارہ' : 'Over Budget'
                : isUr ? 'بقیہ بیلنس' : 'Remaining'}
            </span>
            <span
              className={`text-sm sm:text-base font-extrabold tabular-nums leading-tight mt-0.5 break-all ${
                isOverBudget || isNoIncomeWithExpense
                  ? 'text-[#DC2626]'
                  : isEmpty
                    ? 'text-[#777777]'
                    : 'text-[#2563EB]'
              }`}
            >
              {isOverBudget || isNoIncomeWithExpense
                ? formatMoney(-overview.deficitAmount, currency, hideBalances)
                : formatMoney(overview.remainingDisplay, currency, hideBalances)}
            </span>
            {!isEmpty && !isNoIncomeWithExpense && (
              <span className="text-[11px] font-bold text-[#777777] tabular-nums mt-0.5">
                {fmtPct(overview.remainingPercent)}
              </span>
            )}
          </div>
        </div>

        {/* Strictly TWO indicator cards: BLUE (Available Balance) & RED (Total Expenses) */}
        <div className="w-full flex-1 space-y-3 min-w-0">
          {/* BLUE: Available Balance */}
          <div className="rounded-xl bg-blue-50/70 border border-blue-200 px-3.5 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-3.5 h-3.5 rounded-full bg-[#2563EB] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#1E3A8A] truncate">
                  {isUr ? 'دستیاب بیلنس / بقیہ بجٹ' : 'Available Balance'}
                </p>
                <p className="text-[11px] text-[#2563EB]/80 truncate">
                  {isUr ? 'آمدنی میں سے بچ جانے والی رقم' : 'Remaining household budget'}
                </p>
              </div>
            </div>
            <div className="text-end shrink-0">
              <p className="text-sm font-extrabold text-[#2563EB] tabular-nums">
                {formatMoney(overview.remainingDisplay, currency, hideBalances)}
              </p>
              <p className="text-xs font-bold text-[#1E40AF] tabular-nums">
                {isEmpty ? '0%' : fmtPct(overview.remainingPercent)}
              </p>
            </div>
          </div>

          {/* RED: Total Expenses */}
          <div className="rounded-xl bg-red-50/70 border border-red-200 px-3.5 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-3.5 h-3.5 rounded-full bg-[#DC2626] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#7F1D1D] truncate">
                  {isUr ? 'کل اخراجات' : 'Total Expenses'}
                </p>
                <p className="text-[11px] text-[#DC2626]/80 truncate">
                  {isUr ? 'خرچ ہونے والی کل رقم' : 'Total household spending'}
                </p>
              </div>
            </div>
            <div className="text-end shrink-0">
              <p className="text-sm font-extrabold text-[#DC2626] tabular-nums">
                {formatMoney(overview.totalExpenses, currency, hideBalances)}
              </p>
              <p className="text-xs font-bold text-[#991B1B] tabular-nums">
                {isEmpty
                  ? '0%'
                  : isNoIncomeWithExpense
                    ? isUr ? 'آمدنی نہیں' : 'No income'
                    : isOverBudget
                      ? `${fmtPct(overview.expensePercent)} (${isUr ? 'حد سے زائد' : 'over'})`
                      : fmtPct(overview.expensePercent)}
              </p>
            </div>
          </div>

          {isEmpty && (
            <p className="text-xs text-[#777777] text-center sm:text-start pt-0.5">
              {isUr
                ? 'بجٹ کا تناسب دیکھنے کے لیے آمدنی یا خرچ شامل کریں۔'
                : 'Add income or an expense below to see your live chart proportions.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
