import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Currency, Language, ToolCategory, Transaction, TransactionType } from '../types/types';
import { getTranslations } from '../config/i18n';
import { generateId, getTodayISO } from '../../services/calculations/accounting';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (tx: Transaction) => void;
  editing?: Transaction | null;
  currency: Currency;
  lang: Language;
  defaultType?: TransactionType;
  defaultTool?: ToolCategory;
  defaultCategory?: string;
}

const CATEGORIES_BY_TOOL: Record<ToolCategory, string[]> = {
  general: ['Salary', 'Groceries', 'Bills', 'Rent', 'Family', 'Medical', 'Emergency', 'General'],
  gold: ['Gold Purchase', 'Gold Savings', 'Gold Sale'],
  petrol: ['Petrol', 'Fuel', 'Bike Fuel', 'Car Fuel'],
  dollar: ['Currency Exchange', 'Remittance', 'USD Savings'],
  business: ['Daily Sale', 'Stock Purchase', 'Supplier Payment', 'Shop Rent', 'Utilities', 'Staff Salary', 'Business Income'],
  hajj: ['Hajj Savings', 'Umrah Savings', 'Travel Prep'],
  education: ['Tuition Fee', 'Books & Stationery', 'Transport', 'Uniform', 'Exam Fee', 'Education Savings'],
};

export function TransactionModal({
  open,
  onClose,
  onSave,
  editing,
  currency,
  lang,
  defaultType = 'expense',
  defaultTool = 'general',
  defaultCategory,
}: TransactionModalProps) {
  const t = getTranslations(lang);
  const [type, setType] = useState<TransactionType>(defaultType);
  const [tool, setTool] = useState<ToolCategory>(defaultTool);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(defaultCategory || 'General');
  const [date, setDate] = useState(getTodayISO());
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'cash' | 'credit'>('cash');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      setType(editing.type);
      setTool(editing.tool);
      setAmount(String(editing.amount));
      setCategory(editing.category);
      setDate(editing.date);
      setDescription(editing.description);
      setNotes(editing.notes ?? '');
      setCustomerName(editing.customerName ?? '');
      setPaymentStatus(editing.paymentStatus ?? 'cash');
    } else {
      setType(defaultType);
      setTool(defaultTool);
      setAmount('');
      const cats = CATEGORIES_BY_TOOL[defaultTool] ?? CATEGORIES_BY_TOOL.general;
      setCategory(defaultCategory || cats[0]);
      setDate(getTodayISO());
      setDescription('');
      setNotes('');
      setCustomerName('');
      setPaymentStatus('cash');
    }
  }, [open, editing, defaultType, defaultTool, defaultCategory]);

  if (!open) return null;

  const isBusiness = type.startsWith('business_');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError(
        lang === 'ur'
          ? 'براہ کرم صفر سے بڑی درست رقم درج کریں۔'
          : 'Please enter a valid positive amount.'
      );
      return;
    }
    if (!description.trim()) {
      setError(
        lang === 'ur'
          ? 'براہ کرم مختصر تفصیل درج کریں۔'
          : 'Please enter a short description.'
      );
      return;
    }
    const tx: Transaction = {
      id: editing ? editing.id : generateId('tx'),
      type,
      amount: numericAmount,
      category: category.trim() || 'General',
      tool: isBusiness ? 'business' : tool,
      date: date || getTodayISO(),
      description: description.trim(),
      notes: notes.trim() || undefined,
      customerName: isBusiness && customerName.trim() ? customerName.trim() : undefined,
      paymentStatus: isBusiness ? paymentStatus : 'cash',
      currency: editing ? editing.currency : currency,
      createdAt: editing ? editing.createdAt : Date.now(),
      updatedAt: editing ? Date.now() : undefined,
    };
    onSave(tx);
    onClose();
  };

  const typeOptions: { value: TransactionType; label: string }[] = [
    { value: 'income', label: t.income },
    { value: 'expense', label: t.expense },
    { value: 'savings', label: t.savings },
    { value: 'business_sale', label: `${t.business}: ${t.businessSale}` },
    { value: 'business_purchase', label: `${t.business}: ${t.businessPurchase}` },
    { value: 'business_income', label: `${t.business}: ${t.businessIncome}` },
    { value: 'business_expense', label: `${t.business}: ${t.businessExpense}` },
  ];

  const categories = CATEGORIES_BY_TOOL[isBusiness ? 'business' : tool] ?? CATEGORIES_BY_TOOL.general;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-[#C4E2D2] shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-white border-b border-[#E8F5EC]">
          <h2 id="tx-modal-title" className="text-lg font-bold text-[#171717]">
            {editing ? t.edit : t.addTransaction}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#777777] hover:bg-[#E8F5EC] hover:text-[#087A43] transition-colors cursor-pointer"
            aria-label={t.cancel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
              {error}
            </div>
          )}

          {/* Type selector */}
          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1.5">{t.type}</label>
            <select
              value={type}
              onChange={(e) => {
                const nextType = e.target.value as TransactionType;
                setType(nextType);
                if (nextType.startsWith('business_')) {
                  setTool('business');
                  setCategory('Daily Sale');
                }
              }}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-[#FFF8F0] text-sm font-medium text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            >
              {typeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Amount + Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1.5">
                {t.amount} ({editing ? editing.currency : currency})
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                required
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-base font-bold tabular-nums text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1.5">{t.date}</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm text-[#171717] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>
          </div>

          {/* Tool + Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1.5">{t.relatedTool}</label>
              <select
                value={isBusiness ? 'business' : tool}
                disabled={isBusiness}
                onChange={(e) => {
                  const next = e.target.value as ToolCategory;
                  setTool(next);
                  setCategory(CATEGORIES_BY_TOOL[next][0]);
                }}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm text-[#171717] disabled:bg-[#E8F5EC]/50 focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              >
                <option value="general">{lang === 'ur' ? 'عام گھر کا حساب' : 'General Household'}</option>
                <option value="gold">{t.toolGold}</option>
                <option value="petrol">{t.toolPetrol}</option>
                <option value="dollar">{t.toolDollar}</option>
                <option value="business">{t.toolBusiness}</option>
                <option value="hajj">{t.toolHajj}</option>
                <option value="education">{t.toolEducation}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1.5">{t.category}</label>
              <input
                list="ahp-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
              <datalist id="ahp-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          {isBusiness && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[#E8F5EC]/60 border border-[#C4E2D2]">
              <div>
                <label className="block text-xs font-semibold text-[#087A43] mb-1.5">{t.customerName}</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#087A43] mb-1.5">{t.paymentMethod}</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaymentStatus('cash')}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      paymentStatus === 'cash'
                        ? 'bg-[#087A43] text-white border-[#087A43]'
                        : 'bg-white text-[#171717] border-[#C4E2D2]'
                    }`}
                  >
                    {t.cash}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentStatus('credit')}
                    className={`min-h-[42px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      paymentStatus === 'credit'
                        ? 'bg-[#F97316] text-white border-[#F97316]'
                        : 'bg-white text-[#171717] border-[#C4E2D2]'
                    }`}
                  >
                    {t.credit}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1.5">{t.description}</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={lang === 'ur' ? 'مثال: گھر کا راشن، ماہانہ تنخواہ' : 'e.g. Monthly groceries, Salary'}
              required
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-[#777777] mb-1.5">{t.notes}</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#C4E2D2] bg-white text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
          </div>

          <div className="flex items-center gap-3 pt-2 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl border border-[#C4E2D2] bg-white text-sm font-semibold text-[#171717] hover:bg-[#E8F5EC] transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-sm font-bold text-white transition-colors cursor-pointer"
            >
              {t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
