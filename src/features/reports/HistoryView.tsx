import { useMemo, useState } from 'react';
import { ArrowLeft, Download, Edit2, Plus, Search, Trash2 } from 'lucide-react';
import type { AppSettings, Transaction, TransactionType } from '../../core/types/types';
import { getTranslations } from '../../core/config/i18n';
import { exportTransactionsCsv, formatMoney } from '../../services/calculations/accounting';

interface HistoryViewProps {
  settings: AppSettings;
  transactions: Transaction[];
  onBack: () => void;
  onAddTransaction: () => void;
  onEditTx: (tx: Transaction) => void;
  onDeleteTx: (tx: Transaction) => void;
}

export function HistoryView({
  settings,
  transactions,
  onBack,
  onAddTransaction,
  onEditTx,
  onDeleteTx,
}: HistoryViewProps) {
  const t = getTranslations(settings.language);
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');

  const currencyTx = useMemo(
    () => transactions.filter((tx) => tx.currency === settings.currency),
    [transactions, settings.currency]
  );

  const months = useMemo(() => {
    const set = new Set<string>();
    for (const tx of currencyTx) {
      if (tx.date?.length >= 7) set.add(tx.date.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [currencyTx]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const tx of currencyTx) {
      if (tx.category) set.add(tx.category);
    }
    return Array.from(set).sort();
  }, [currencyTx]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return currencyTx.filter((tx) => {
      if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (q) {
        const hay = `${tx.description} ${tx.category} ${tx.notes ?? ''} ${tx.customerName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [currencyTx, monthFilter, categoryFilter, typeFilter, search]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    let savings = 0;
    for (const tx of filtered) {
      if (tx.type === 'income' || tx.type === 'business_sale' || tx.type === 'business_income') {
        income += tx.amount;
      } else if (tx.type === 'savings') {
        savings += tx.amount;
      } else {
        expense += tx.amount;
      }
    }
    return { income, expense, savings, net: income - expense - savings };
  }, [filtered]);

  const typeLabel = (type: TransactionType) => {
    switch (type) {
      case 'income':
        return t.income;
      case 'expense':
        return t.expense;
      case 'savings':
        return t.savings;
      case 'business_sale':
        return t.businessSale;
      case 'business_purchase':
        return t.businessPurchase;
      case 'business_income':
        return t.businessIncome;
      case 'business_expense':
        return t.businessExpense;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer"
            aria-label={t.back}
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-[#171717]">{t.history}</h1>
            <p className="text-xs text-[#777777] tabular-nums">
              {filtered.length} {settings.language === 'ur' ? 'اندراجات' : 'records'} ·{' '}
              {settings.currency}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportTransactionsCsv(filtered)}
            disabled={filtered.length === 0}
            className="min-h-[40px] px-3 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] text-[#087A43] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={onAddTransaction}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.addTransaction}</span>
          </button>
        </div>
      </div>

      {/* Summary Card */}
      <div className="card-surface p-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-3">
          <p className="text-xs text-[#087A43] font-medium">{t.totalIncome}</p>
          <p className="text-base sm:text-lg font-bold text-[#087A43] tabular-nums mt-0.5">
            {formatMoney(totals.income, settings.currency, settings.hideBalances)}
          </p>
        </div>
        <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3">
          <p className="text-xs text-[#777777] font-medium">{t.totalExpenses}</p>
          <p className="text-base sm:text-lg font-bold text-[#171717] tabular-nums mt-0.5">
            {formatMoney(totals.expense, settings.currency, settings.hideBalances)}
          </p>
        </div>
        <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3">
          <p className="text-xs text-[#777777] font-medium">{t.totalSaved}</p>
          <p className="text-base sm:text-lg font-bold text-[#087A43] tabular-nums mt-0.5">
            {formatMoney(totals.savings, settings.currency, settings.hideBalances)}
          </p>
        </div>
        <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3">
          <p className="text-xs text-[#777777] font-medium">{t.netBalance}</p>
          <p
            className={`text-base sm:text-lg font-bold tabular-nums mt-0.5 ${
              totals.net >= 0 ? 'text-[#087A43]' : 'text-red-600'
            }`}
          >
            {formatMoney(totals.net, settings.currency, settings.hideBalances)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card-surface p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#777777] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.search}
            className="w-full min-h-[42px] ps-9 pe-3 rounded-xl border border-[#C4E2D2] bg-[#FFF8F0] text-sm focus:outline-none focus:ring-2 focus:ring-[#087A43]"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label={t.filterByDate}
            className="min-h-[40px] px-2.5 rounded-xl border border-[#C4E2D2] bg-white text-xs font-medium focus:outline-none"
          >
            <option value="all">{t.allTime}</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label={t.filterByCategory}
            className="min-h-[40px] px-2.5 rounded-xl border border-[#C4E2D2] bg-white text-xs font-medium focus:outline-none"
          >
            <option value="all">{t.filterByCategory}: {t.all}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
            aria-label={t.type}
            className="min-h-[40px] px-2.5 rounded-xl border border-[#C4E2D2] bg-white text-xs font-medium focus:outline-none"
          >
            <option value="all">{t.type}: {t.all}</option>
            <option value="income">{t.income}</option>
            <option value="expense">{t.expense}</option>
            <option value="savings">{t.savings}</option>
            <option value="business_sale">{t.businessSale}</option>
            <option value="business_purchase">{t.businessPurchase}</option>
            <option value="business_income">{t.businessIncome}</option>
            <option value="business_expense">{t.businessExpense}</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSearch('');
              setMonthFilter('all');
              setCategoryFilter('all');
              setTypeFilter('all');
            }}
            className="min-h-[40px] px-3 rounded-xl border border-[#C4E2D2] bg-[#E8F5EC] text-[#087A43] text-xs font-semibold cursor-pointer"
          >
            {t.resetFilters}
          </button>
        </div>
      </div>

      {/* List */}
      <div className="card-surface p-4">
        {filtered.length === 0 ? (
          <p className="text-sm text-[#777777] text-center py-8">{t.noTransactions}</p>
        ) : (
          <div className="divide-y divide-[#E8F5EC]">
            {filtered.map((tx) => {
              const isIn =
                tx.type === 'income' || tx.type === 'business_sale' || tx.type === 'business_income';
              const isSav = tx.type === 'savings';
              return (
                <div key={tx.id} className="py-3 flex items-start sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#171717] truncate">
                      {tx.description}
                    </p>
                    <p className="text-xs text-[#777777] mt-0.5 tabular-nums">
                      {typeLabel(tx.type)} · {tx.category} · {tx.date}
                      {tx.customerName ? ` · ${tx.customerName}` : ''}
                    </p>
                    {tx.notes && (
                      <p className="text-xs text-[#777777] mt-0.5 truncate">{tx.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        isIn || isSav ? 'text-[#087A43]' : 'text-[#171717]'
                      }`}
                    >
                      {isIn ? '+' : isSav ? '→ ' : '-'}
                      {formatMoney(tx.amount, tx.currency, settings.hideBalances)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditTx(tx)}
                      className="min-h-[36px] min-w-[36px] rounded-lg text-[#777777] hover:bg-[#E8F5EC] hover:text-[#087A43] flex items-center justify-center cursor-pointer"
                      aria-label={t.edit}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTx(tx)}
                      className="min-h-[36px] min-w-[36px] rounded-lg text-[#777777] hover:bg-red-50 hover:text-red-600 flex items-center justify-center cursor-pointer"
                      aria-label={t.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
