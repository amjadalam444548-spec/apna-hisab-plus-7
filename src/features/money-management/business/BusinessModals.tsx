import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  BusinessEntry,
  BusinessLoan,
  BusinessLoanRepayment,
  BusinessPaymentMethod,
  Currency,
  Language,
} from '../../../core/types/types';
import { formatMoney, generateId, getTodayISO } from '../../../services/calculations/accounting';
import { getLoanOutstanding } from '../../../services/calculations/businessAccounting';

const EXPENSE_CATEGORIES = [
  'Stock Purchase',
  'Shop Rent',
  'Utilities',
  'Staff Salary',
  'Transport',
  'Maintenance',
  'Packaging',
  'Other',
];

const PAYMENT_METHODS: { value: BusinessPaymentMethod; en: string; ur: string }[] = [
  { value: 'cash', en: 'Cash', ur: 'نقد' },
  { value: 'bank', en: 'Bank', ur: 'بینک' },
  { value: 'jazzcash', en: 'JazzCash', ur: 'جاز کیش' },
  { value: 'easypaisa', en: 'EasyPaisa', ur: 'ایزی پیسہ' },
  { value: 'other', en: 'Other', ur: 'دیگر' },
];

interface EarningExpenseModalProps {
  open: boolean;
  kind: 'earning' | 'expense';
  editing?: BusinessEntry | null;
  currency: Currency;
  lang: Language;
  onClose: () => void;
  onSave: (entry: BusinessEntry) => void;
}

export function EarningExpenseModal({
  open,
  kind,
  editing,
  currency,
  lang,
  onClose,
  onSave,
}: EarningExpenseModalProps) {
  const isUr = lang === 'ur';
  const isEarning = kind === 'earning';
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [customerName, setCustomerName] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<BusinessPaymentMethod>('cash');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      setAmount(String(editing.amount));
      setDate(editing.date);
      setCustomerName(editing.customerName ?? '');
      setCategory(editing.category || EXPENSE_CATEGORIES[0]);
      setDescription(editing.description);
      setPaymentMethod(editing.paymentMethod);
    } else {
      setAmount('');
      setDate(getTodayISO());
      setCustomerName('');
      setCategory(EXPENSE_CATEGORIES[0]);
      setDescription('');
      setPaymentMethod('cash');
    }
  }, [open, editing, kind]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError(isUr ? 'صفر سے بڑی درست رقم درج کریں۔' : 'Enter a valid positive amount.');
      return;
    }
    if (!description.trim()) {
      setError(isUr ? 'مختصر تفصیل درج کریں۔' : 'Please enter a short description.');
      return;
    }
    onSave({
      id: editing ? editing.id : generateId(isEarning ? 'earn' : 'bexp'),
      kind,
      amount: num,
      date: date || getTodayISO(),
      category: isEarning ? undefined : category,
      customerName: isEarning && customerName.trim() ? customerName.trim() : undefined,
      description: description.trim(),
      paymentMethod,
      currency: editing ? editing.currency : currency,
      createdAt: editing ? editing.createdAt : Date.now(),
      updatedAt: editing ? Date.now() : undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-[#C4E2D2] shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8F5EC]">
          <h2 className="text-lg font-bold text-[#171717]">
            {editing
              ? isUr ? 'اندراج میں ترمیم' : 'Edit Record'
              : isEarning
                ? isUr ? 'آج کی کمائی شامل کریں' : "Add Today's Earning"
                : isUr ? 'آج کا خرچ شامل کریں' : "Add Today's Expense"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#777777] hover:bg-[#E8F5EC] hover:text-[#087A43] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <p className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'رقم' : 'Amount'} ({editing ? editing.currency : currency})
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'تاریخ' : 'Date'}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>
          </div>

          {isEarning ? (
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'گاہک کا نام (اختیاری)' : 'Customer Name (optional)'}
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'خرچ کی کیٹیگری' : 'Expense Category'}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">
              {isUr ? 'تفصیل' : 'Description'}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                isEarning
                  ? isUr ? 'مثال: نقد فروخت' : 'e.g. Daily shop sale'
                  : isUr ? 'مثال: بجلی کا بل' : 'e.g. Electricity bill'
              }
              required
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">
              {isUr ? 'ادائیگی کا طریقہ' : 'Payment Method'}
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as BusinessPaymentMethod)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.value} value={pm.value}>
                  {isUr ? pm.ur : pm.en}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2.5 pt-1 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl border border-[#C4E2D2] text-sm font-semibold text-[#171717] hover:bg-[#E8F5EC] cursor-pointer"
            >
              {isUr ? 'منسوخ کریں' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-sm font-bold text-white cursor-pointer"
            >
              {isUr ? 'محفوظ کریں' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface LoanModalProps {
  open: boolean;
  direction: 'given' | 'taken';
  editing?: BusinessLoan | null;
  currency: Currency;
  lang: Language;
  onClose: () => void;
  onSave: (loan: BusinessLoan) => void;
}

export function LoanModal({
  open,
  direction,
  editing,
  currency,
  lang,
  onClose,
  onSave,
}: LoanModalProps) {
  const isUr = lang === 'ur';
  const isGiven = direction === 'given';
  const [partyName, setPartyName] = useState('');
  const [phone, setPhone] = useState('');
  const [principalAmount, setPrincipalAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      setPartyName(editing.partyName);
      setPhone(editing.phone ?? '');
      setPrincipalAmount(String(editing.principalAmount));
      setDate(editing.date);
      setDueDate(editing.dueDate ?? '');
      setDescription(editing.description);
    } else {
      setPartyName('');
      setPhone('');
      setPrincipalAmount('');
      setDate(getTodayISO());
      setDueDate('');
      setDescription('');
    }
  }, [open, editing, direction]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(principalAmount);
    if (!partyName.trim()) {
      setError(
        isGiven
          ? isUr ? 'گاہک کا نام درج کریں۔' : 'Please enter customer name.'
          : isUr ? 'قرض دہندہ کا نام درج کریں۔' : 'Please enter lender name.'
      );
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError(isUr ? 'صفر سے بڑی درست رقم درج کریں۔' : 'Enter a valid positive amount.');
      return;
    }
    const existingRepaid = editing ? editing.repayments.reduce((s, r) => s + r.amount, 0) : 0;
    if (num < existingRepaid) {
      setError(
        isUr
          ? 'اصل رقم پہلے سے ادا شدہ رقم سے کم نہیں ہو سکتی۔'
          : 'Principal amount cannot be less than already repaid total.'
      );
      return;
    }
    onSave({
      id: editing ? editing.id : generateId(isGiven ? 'lgiv' : 'ltak'),
      direction,
      partyName: partyName.trim(),
      phone: phone.trim() || undefined,
      principalAmount: num,
      date: date || getTodayISO(),
      dueDate: dueDate || undefined,
      description: description.trim() || (isGiven ? 'Khata / Loan Given' : 'Loan Taken'),
      currency: editing ? editing.currency : currency,
      repayments: editing ? editing.repayments : [],
      createdAt: editing ? editing.createdAt : Date.now(),
      updatedAt: editing ? Date.now() : undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-[#C4E2D2] shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8F5EC]">
          <h2 className="text-lg font-bold text-[#171717]">
            {editing
              ? isUr ? 'قرض ریکارڈ میں ترمیم' : 'Edit Loan Record'
              : isGiven
                ? isUr ? 'قرض دیا / کھاتہ شامل کریں' : 'Add Loan Given (Khata)'
                : isUr ? 'قرض لیا شامل کریں' : 'Add Loan Taken'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#777777] hover:bg-[#E8F5EC] hover:text-[#087A43] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-[#087A43] bg-[#E8F5EC] rounded-xl p-3">
            {isGiven
              ? isUr
                ? 'نوٹ: قرض دی گئی رقم کاروباری خرچ یا آمدنی شمار نہیں ہوتی، بلکہ ہاتھ میں نقد اور واجب الوصول کھاتے کو اپڈیٹ کرتی ہے۔'
                : 'Note: Loan given is tracked separately and never counted as business income or expense.'
              : isUr
                ? 'نوٹ: قرض لی گئی رقم کاروباری آمدنی شمار نہیں ہوتی، بلکہ نقد اور واجب الادا قرض کو اپڈیٹ کرتی ہے۔'
                : 'Note: Borrowed money is never counted as business income — it updates cash and Loans Taken (Due).'}
          </p>

          {error && (
            <p className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">
              {isGiven
                ? isUr ? 'گاہک کا نام' : 'Customer Name'
                : isUr ? 'قرض دہندہ کا نام' : 'Lender Name'}
            </label>
            <input
              type="text"
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
              required
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isGiven
                  ? isUr ? 'دی گئی رقم' : 'Amount Given'
                  : isUr ? 'لی گئی رقم' : 'Amount Borrowed'}{' '}
                ({editing ? editing.currency : currency})
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                inputMode="decimal"
                value={principalAmount}
                onChange={(e) => setPrincipalAmount(e.target.value)}
                required
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'فون نمبر (اختیاری)' : 'Phone (optional)'}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'تاریخ' : 'Date'}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'واپسی کی تاریخ (اختیاری)' : 'Due Date (optional)'}
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">
              {isUr ? 'تفصیل' : 'Description'}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
          </div>

          <div className="flex gap-2.5 pt-1 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl border border-[#C4E2D2] text-sm font-semibold text-[#171717] hover:bg-[#E8F5EC] cursor-pointer"
            >
              {isUr ? 'منسوخ کریں' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-sm font-bold text-white cursor-pointer"
            >
              {isUr ? 'محفوظ کریں' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface RepaymentModalProps {
  open: boolean;
  loan: BusinessLoan | null;
  lang: Language;
  onClose: () => void;
  onSaveRepayment: (loanId: string, repayment: BusinessLoanRepayment) => void;
}

export function RepaymentModal({
  open,
  loan,
  lang,
  onClose,
  onSaveRepayment,
}: RepaymentModalProps) {
  const isUr = lang === 'ur';
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<BusinessPaymentMethod>('cash');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !loan) return;
    setError('');
    setAmount('');
    setDate(getTodayISO());
    setNote('');
    setPaymentMethod('cash');
  }, [open, loan]);

  if (!open || !loan) return null;
  const outstanding = getLoanOutstanding(loan);
  const numericAmount = Number(amount);
  const previewRemaining =
    Number.isFinite(numericAmount) && numericAmount > 0
      ? Math.max(0, outstanding - numericAmount)
      : outstanding;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError(isUr ? 'صفر سے بڑی درست رقم درج کریں۔' : 'Enter a valid positive repayment amount.');
      return;
    }
    if (numericAmount > outstanding + 0.001) {
      setError(
        isUr
          ? 'وصولی/ادائیگی باقی واجب رقم سے زیادہ نہیں ہو سکتی۔'
          : 'Repayment cannot exceed the remaining outstanding balance.'
      );
      return;
    }
    onSaveRepayment(loan.id, {
      id: generateId('rep'),
      amount: numericAmount,
      date: date || getTodayISO(),
      note: note.trim() || undefined,
      paymentMethod,
      createdAt: Date.now(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#C4E2D2] shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8F5EC]">
          <h2 className="text-lg font-bold text-[#171717]">
            {loan.direction === 'given'
              ? isUr ? 'وصولی درج کریں' : 'Record Repayment Received'
              : isUr ? 'ادائیگی درج کریں' : 'Record Repayment Paid'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#777777] hover:bg-[#E8F5EC] hover:text-[#087A43] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-3 text-xs space-y-1">
            <p className="font-bold text-[#087A43]">{loan.partyName}</p>
            <p className="text-[#171717] tabular-nums">
              {isUr ? 'باقی رقم:' : 'Outstanding Balance:'}{' '}
              <strong>{formatMoney(outstanding, loan.currency)}</strong>
            </p>
          </div>

          {error && (
            <p className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#777777]">
                {isUr ? 'رقم' : 'Repayment Amount'} ({loan.currency})
              </label>
              <button
                type="button"
                onClick={() => setAmount(String(outstanding))}
                className="text-xs font-semibold text-[#087A43] hover:underline cursor-pointer"
              >
                {isUr ? 'مکمل ادائیگی' : 'Full Repayment'}
              </button>
            </div>
            <input
              type="number"
              step="any"
              min="0.01"
              max={outstanding}
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
            <p className="text-[11px] text-[#777777] mt-1 tabular-nums">
              {isUr ? 'اس کے بعد باقی:' : 'Remaining after this:'}{' '}
              {formatMoney(previewRemaining, loan.currency)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'تاریخ' : 'Date'}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'طریقہ' : 'Method'}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as BusinessPaymentMethod)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm bg-white"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.value} value={pm.value}>
                    {isUr ? pm.ur : pm.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1">
              {isUr ? 'نوٹ (اختیاری)' : 'Note (optional)'}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm"
            />
          </div>

          <div className="flex gap-2.5 pt-1 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl border border-[#C4E2D2] text-sm font-semibold text-[#171717] hover:bg-[#E8F5EC] cursor-pointer"
            >
              {isUr ? 'منسوخ کریں' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-sm font-bold text-white cursor-pointer"
            >
              {isUr ? 'محفوظ کریں' : 'Save Repayment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
