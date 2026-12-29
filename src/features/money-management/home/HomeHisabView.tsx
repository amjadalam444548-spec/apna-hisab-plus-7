import React, { useMemo, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowLeft,
  ArrowUpCircle,
  Home,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  HomeHisabPeriod,
  Transaction,
} from '../../../core/types/types';
import { formatMoney, generateId, getTodayISO } from '../../../services/calculations/accounting';
import { formatDateDDMMYYYY } from '../../../services/calculations/savingsAccounting';
import { computeHomeHisabSummary } from '../../../services/calculations/homeHisabAccounting';
import { FinancialOverviewDonut } from './FinancialOverviewDonut';

interface HomeHisabViewProps {
  settings: AppSettings;
  transactions: Transaction[];
  onBack: () => void;
  onSaveTx: (tx: Transaction) => Promise<void>;
  onDeleteTx: (tx: Transaction) => void;
}

const INCOME_CATEGORIES = ['Salary', 'Business Profit', 'Freelance', 'Rental Income', 'Bonus', 'Other Income'];
const EXPENSE_CATEGORIES = ['Groceries', 'Bills', 'Rent', 'Family', 'Medical', 'Petrol', 'Education', 'General'];

export function HomeHisabView({
  settings,
  transactions,
  onBack,
  onSaveTx,
  onDeleteTx,
}: HomeHisabViewProps) {
  const isUr = settings.language === 'ur';
  const [period, setPeriod] = useState<HomeHisabPeriod>('all');
  const [listFilter, setListFilter] = useState<'all' | 'income' | 'expense'>('all');

  // Inline Add / Edit form state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [category, setCategory] = useState('Groceries');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const summary = useMemo(
    () => computeHomeHisabSummary(transactions, settings.currency, period),
    [transactions, settings.currency, period]
  );

  const visibleTransactions = useMemo(() => {
    if (listFilter === 'all') return summary.transactions;
    return summary.transactions.filter((tx) => tx.type === listFilter);
  }, [summary.transactions, listFilter]);

  const openAddForm = (type: 'income' | 'expense') => {
    setEditing(null);
    setTxType(type);
    setAmount('');
    setDate(getTodayISO());
    setCategory(type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
    setNote('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (tx: Transaction) => {
    if (tx.type !== 'income' && tx.type !== 'expense') return;
    setEditing(tx);
    setTxType(tx.type);
    setAmount(String(tx.amount));
    setDate(tx.date || getTodayISO());
    setCategory(tx.category || (tx.type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]));
    setNote(tx.notes || tx.description || '');
    setFormError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setFormError(
        isUr
          ? 'براہ کرم صفر سے بڑی درست رقم درج کریں۔'
          : 'Please enter a valid positive amount.'
      );
      return;
    }

    const cleanDate = date.trim() || getTodayISO();
    const cleanNote = note.trim();
    const defaultDesc = txType === 'income' ? 'Household Income' : 'Household Expense';

    const tx: Transaction = {
      id: editing ? editing.id : generateId('tx_home'),
      type: txType,
      amount: num,
      category: category.trim() || (txType === 'income' ? 'Other Income' : 'General'),
      tool: editing ? editing.tool : 'general',
      date: cleanDate,
      description: cleanNote || (editing?.description || defaultDesc),
      notes: cleanNote || undefined,
      paymentStatus: 'cash',
      currency: editing ? editing.currency : settings.currency,
      createdAt: editing ? editing.createdAt : Date.now(),
      updatedAt: editing ? Date.now() : undefined,
    };

    try {
      setSubmitting(true);
      await onSaveTx(tx);
      closeForm();
    } finally {
      setSubmitting(false);
    }
  };

  const periodTabs: { id: HomeHisabPeriod; en: string; ur: string }[] = [
    { id: 'all', en: 'All', ur: 'تمام' },
    { id: 'daily', en: 'Daily', ur: 'روزانہ' },
    { id: 'weekly', en: 'Weekly', ur: 'ہفتہ وار' },
    { id: 'monthly', en: 'Monthly', ur: 'ماہانہ' },
  ];

  const categories = txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const ov = summary.overview;

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Compact Dark Green Header with Period Filter Tabs */}
      <section className="bg-[#086B3C] text-white rounded-b-[24px] lg:rounded-2xl px-4 sm:px-5 pt-3.5 pb-4 -mx-4 sm:-mx-6 lg:mx-0 space-y-3.5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-[#0B7A43] border border-white/15 hover:bg-white/20 flex items-center justify-center text-white shrink-0 cursor-pointer"
              aria-label={isUr ? 'واپس جائیں' : 'Back'}
            >
              <ArrowLeft className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
            </button>
            <div className="w-9 h-9 rounded-xl bg-[#F97316] flex items-center justify-center text-white shrink-0">
              <Home className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight truncate leading-tight">
                {isUr ? 'گھر کا حساب (Home Hisab)' : 'Home Hisab'}
              </h1>
              <p className="text-[11px] text-[#E8F5EC] truncate">
                {isUr ? 'گھریلو آمدنی، اخراجات اور بجٹ' : 'Household income, expenses & budget'}
              </p>
            </div>
          </div>
        </div>

        {/* Period Filter Buttons: All / Daily / Weekly / Monthly */}
        <div className="grid grid-cols-4 gap-1.5">
          {periodTabs.map((tab) => {
            const active = period === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriod(tab.id)}
                className={`min-h-[36px] rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#087A43]'
                    : 'bg-[#0B7A43] border border-white/20 text-white hover:bg-white/15'
                }`}
              >
                {isUr ? tab.ur : tab.en}
              </button>
            );
          })}
        </div>
      </section>

      {/* Primary Action Buttons: Add Income & Add Expense */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => openAddForm('income')}
          className="min-h-[44px] rounded-xl bg-[#087A43] hover:bg-[#086B3C] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{isUr ? 'آمدنی شامل کریں' : 'Add Income'}</span>
        </button>
        <button
          type="button"
          onClick={() => openAddForm('expense')}
          className="min-h-[44px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{isUr ? 'خرچ شامل کریں' : 'Add Expense'}</span>
        </button>
      </div>

      {/* Add / Edit Transaction Card */}
      {formOpen && (
        <section className="bg-white border border-[#087A43] rounded-2xl p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-[#171717]">
              {editing
                ? isUr ? 'اندراج میں ترمیم کریں' : 'Edit Transaction'
                : txType === 'income'
                  ? isUr ? 'نئی آمدنی درج کریں' : 'Add Household Income'
                  : isUr ? 'نیا خرچ درج کریں' : 'Add Household Expense'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="min-h-[34px] min-w-[34px] rounded-lg bg-[#FFF8F0] border border-[#C4E2D2] flex items-center justify-center text-[#777777] hover:text-[#171717] cursor-pointer"
              aria-label={isUr ? 'بند کریں' : 'Close'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Income / Expense Toggle */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#E8F5EC] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setTxType('income');
                  if (!INCOME_CATEGORIES.includes(category)) setCategory(INCOME_CATEGORIES[0]);
                }}
                className={`min-h-[36px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  txType === 'income' ? 'bg-[#087A43] text-white' : 'text-[#087A43]'
                }`}
              >
                {isUr ? 'آمدنی (Income)' : 'Income'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTxType('expense');
                  if (!EXPENSE_CATEGORIES.includes(category)) setCategory(EXPENSE_CATEGORIES[0]);
                }}
                className={`min-h-[36px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  txType === 'expense' ? 'bg-[#DC2626] text-white' : 'text-[#DC2626]'
                }`}
              >
                {isUr ? 'خرچ (Expense)' : 'Expense'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#777777] mb-1">
                  {isUr ? `رقم (${settings.currency})` : `Amount (${settings.currency})`}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  required
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setFormError('');
                  }}
                  placeholder="0"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#777777] mb-1">
                  {isUr ? 'تاریخ' : 'Date'}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#777777] mb-1">
                  {isUr ? 'کیٹیگری' : 'Category'}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#087A43]"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#777777] mb-1">
                  {isUr ? 'نوٹ (اختیاری)' : 'Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={isUr ? 'مثلاً ماہانہ تنخواہ یا راشن' : 'e.g. Monthly salary or groceries'}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#087A43]"
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs font-semibold text-[#DC2626]">{formError}</p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className={`flex-1 min-h-[42px] rounded-xl text-white text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer ${
                  txType === 'income'
                    ? 'bg-[#087A43] hover:bg-[#086B3C]'
                    : 'bg-[#F97316] hover:bg-[#EA580C]'
                }`}
              >
                {editing
                  ? isUr ? 'تبدیلیاں محفوظ کریں' : 'Save Changes'
                  : txType === 'income'
                    ? isUr ? 'آمدنی محفوظ کریں' : 'Save Income'
                    : isUr ? 'خرچ محفوظ کریں' : 'Save Expense'}
              </button>
              <button
                type="button"
                onClick={closeForm}
                className="min-h-[42px] px-4 rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] text-[#777777] text-xs font-semibold cursor-pointer"
              >
                {isUr ? 'منسوخ' : 'Cancel'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Three Compact Household Summary Cards */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="bg-white border border-[#C4E2D2] rounded-xl p-3 text-start min-w-0">
          <p className="text-[11px] font-medium text-[#777777] truncate">
            {isUr ? 'کل آمدنی' : 'Total Income'}
          </p>
          <p className="text-xs sm:text-base font-extrabold text-[#087A43] tabular-nums mt-0.5 truncate">
            {formatMoney(ov.totalIncome, settings.currency, settings.hideBalances)}
          </p>
          <p className="text-[10px] text-[#777777] mt-0.5 tabular-nums">
            {summary.incomeCount} {isUr ? 'اندراج' : summary.incomeCount === 1 ? 'entry' : 'entries'}
          </p>
        </div>

        <div className="bg-white border border-red-200 rounded-xl p-3 text-start min-w-0">
          <p className="text-[11px] font-medium text-[#777777] truncate">
            {isUr ? 'کل اخراجات' : 'Total Expenses'}
          </p>
          <p className="text-xs sm:text-base font-extrabold text-[#DC2626] tabular-nums mt-0.5 truncate">
            {formatMoney(ov.totalExpenses, settings.currency, settings.hideBalances)}
          </p>
          <p className="text-[10px] text-[#777777] mt-0.5 tabular-nums">
            {summary.expenseCount} {isUr ? 'اندراج' : summary.expenseCount === 1 ? 'entry' : 'entries'}
          </p>
        </div>

        <div className="bg-white border border-blue-200 rounded-xl p-3 text-start min-w-0">
          <p className="text-[11px] font-medium text-[#777777] truncate">
            {isUr ? 'بقیہ بجٹ' : 'Remaining'}
          </p>
          <p
            className={`text-xs sm:text-base font-extrabold tabular-nums mt-0.5 truncate ${
              ov.availableBalance < 0 ? 'text-[#DC2626]' : 'text-[#2563EB]'
            }`}
          >
            {formatMoney(ov.availableBalance, settings.currency, settings.hideBalances)}
          </p>
          <p className="text-[10px] text-[#777777] mt-0.5 truncate">
            {isUr ? 'دستیاب رقم' : 'Available'}
          </p>
        </div>
      </div>

      {/* Financial Overview — Two-Segment Donut Chart (BLUE Remaining / RED Total Expenses) */}
      <FinancialOverviewDonut
        overview={ov}
        currency={settings.currency}
        lang={settings.language}
        hideBalances={settings.hideBalances}
      />

      {/* Saved Household Transactions */}
      <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#171717]">
            {isUr ? 'محفوظ لین دین' : 'Saved Transactions'}
          </h2>
          <div className="flex items-center gap-1 p-0.5 bg-[#E8F5EC] rounded-lg">
            {(
              [
                { id: 'all', en: 'All', ur: 'تمام' },
                { id: 'income', en: 'Income', ur: 'آمدنی' },
                { id: 'expense', en: 'Expense', ur: 'خرچ' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setListFilter(f.id)}
                className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                  listFilter === f.id
                    ? 'bg-white text-[#087A43] shadow-sm'
                    : 'text-[#777777] hover:text-[#171717]'
                }`}
              >
                {isUr ? f.ur : f.en}
              </button>
            ))}
          </div>
        </div>

        {visibleTransactions.length === 0 ? (
          <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-6 text-center space-y-1">
            <p className="text-sm font-semibold text-[#171717]">
              {isUr ? 'اس مدت میں کوئی ریکارڈ موجود نہیں' : 'No household transactions found'}
            </p>
            <p className="text-xs text-[#777777]">
              {isUr
                ? 'اوپر "آمدنی شامل کریں" یا "خرچ شامل کریں" بٹن دبائیں۔'
                : 'Tap "Add Income" or "Add Expense" above to record your first entry.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E8F5EC] border border-[#C4E2D2] rounded-xl overflow-hidden">
            {visibleTransactions.map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <div
                  key={tx.id}
                  className="p-3 flex items-center justify-between gap-2.5 bg-white"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-[#E8F5EC] text-[#087A43]'
                          : 'bg-red-50 text-[#DC2626]'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowUpCircle className="w-5 h-5" />
                      ) : (
                        <ArrowDownCircle className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[#171717] truncate">
                        {tx.notes || tx.description || tx.category}
                      </p>
                      <p className="text-[11px] text-[#777777] truncate tabular-nums">
                        {formatDateDDMMYYYY(tx.date)} · {tx.category}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-xs sm:text-sm font-extrabold tabular-nums me-1 ${
                        isIncome ? 'text-[#087A43]' : 'text-[#DC2626]'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatMoney(tx.amount, tx.currency, settings.hideBalances)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditForm(tx)}
                      className="min-h-[32px] min-w-[32px] rounded-lg bg-[#FFF8F0] border border-[#C4E2D2] hover:border-[#087A43] flex items-center justify-center text-[#087A43] cursor-pointer"
                      aria-label={isUr ? 'ترمیم' : 'Edit'}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTx(tx)}
                      className="min-h-[32px] min-w-[32px] rounded-lg bg-red-50 border border-red-200 hover:border-[#DC2626] flex items-center justify-center text-[#DC2626] cursor-pointer"
                      aria-label={isUr ? 'حذف کریں' : 'Delete'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
