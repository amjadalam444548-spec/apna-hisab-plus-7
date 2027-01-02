import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Coins,
  Download,
  Plus,
  TrendingDown,
  TrendingUp,
  Upload,
  Wallet,
} from 'lucide-react';
import type {
  AppSettings,
  BusinessEntry,
  BusinessLoan,
  BusinessLoanRepayment,
  BusinessPeriod,
  BusinessProfile,
  BusinessSubPage,
} from '../../../core/types/types';
import { formatMoney } from '../../../services/calculations/accounting';
import { computeBusinessSummary } from '../../../services/calculations/businessAccounting';
import { EarningExpenseModal, LoanModal, RepaymentModal } from './BusinessModals';
import { EntriesSubView } from './EntriesSubView';
import { ProfitSubView } from './ProfitSubView';
import { LoanLedgerSubView } from './LoanLedgerSubView';
import { CashBalanceSubView } from './CashBalanceSubView';

interface BusinessToolProps {
  settings: AppSettings;
  businessProfile: BusinessProfile;
  entries: BusinessEntry[];
  loans: BusinessLoan[];
  initialSubPage?: BusinessSubPage;
  onBack?: () => void;
  onSubPageBack?: () => void;
  onSubPageChange?: (sub: BusinessSubPage) => void;
  onSaveBusinessProfile: (bp: BusinessProfile) => void;
  onSaveEntry: (entry: BusinessEntry) => void;
  onDeleteEntry: (entry: BusinessEntry) => void;
  onSaveLoan: (loan: BusinessLoan) => void;
  onDeleteLoan: (loan: BusinessLoan) => void;
  onAddRepayment: (loanId: string, repayment: BusinessLoanRepayment) => void;
  onDeleteRepayment: (loan: BusinessLoan, repaymentId: string) => void;
  onExportBusinessBackup: () => void;
  onImportBusinessBackup: (file: File) => void;
}

export function BusinessTool({
  settings,
  businessProfile,
  entries,
  loans,
  initialSubPage = 'hub',
  onBack,
  onSubPageBack,
  onSubPageChange,
  onSaveBusinessProfile,
  onSaveEntry,
  onDeleteEntry,
  onSaveLoan,
  onDeleteLoan,
  onAddRepayment,
  onDeleteRepayment,
  onExportBusinessBackup,
  onImportBusinessBackup,
}: BusinessToolProps) {
  const isUr = settings.language === 'ur';
  const [period, setPeriod] = useState<BusinessPeriod>('all');
  const [subPage, setSubPage] = useState<BusinessSubPage>(initialSubPage);

  useEffect(() => {
    setSubPage(initialSubPage);
  }, [initialSubPage]);

  const changeSubPage = (next: BusinessSubPage) => {
    setSubPage(next);
    onSubPageChange?.(next);
  };

  const handleSubViewBack = () => {
    if (onSubPageBack) {
      onSubPageBack();
    } else {
      changeSubPage('hub');
    }
  };
  const [editingShop, setEditingShop] = useState(false);
  const [shopName, setShopName] = useState(businessProfile.shopName);
  const [ownerName, setOwnerName] = useState(businessProfile.ownerName);
  const [address, setAddress] = useState(businessProfile.address);
  const fileRef = useRef<HTMLInputElement>(null);

  // Entry modal state
  const [entryModal, setEntryModal] = useState<{
    open: boolean;
    kind: 'earning' | 'expense';
    editing: BusinessEntry | null;
  }>({ open: false, kind: 'earning', editing: null });

  // Loan modal state
  const [loanModal, setLoanModal] = useState<{
    open: boolean;
    direction: 'given' | 'taken';
    editing: BusinessLoan | null;
  }>({ open: false, direction: 'given', editing: null });

  // Repayment modal state
  const [repayLoan, setRepayLoan] = useState<BusinessLoan | null>(null);

  const summary = computeBusinessSummary(
    entries,
    loans,
    settings.currency,
    period,
    businessProfile.openingCash ?? 0
  );

  const allTimeSummary = computeBusinessSummary(
    entries,
    loans,
    settings.currency,
    'all',
    businessProfile.openingCash ?? 0
  );

  const handleSaveShop = () => {
    onSaveBusinessProfile({
      ...businessProfile,
      shopName: shopName.trim(),
      ownerName: ownerName.trim(),
      address: address.trim(),
      updatedAt: Date.now(),
    });
    setEditingShop(false);
  };

  const handleSaveOpeningCash = (amount: number) => {
    onSaveBusinessProfile({
      ...businessProfile,
      openingCash: amount,
      updatedAt: Date.now(),
    });
  };

  const filterButtons: { id: BusinessPeriod; en: string; ur: string }[] = [
    { id: 'all', en: 'All', ur: 'سب' },
    { id: 'daily', en: 'Daily', ur: 'روزانہ' },
    { id: 'weekly', en: 'Weekly', ur: 'ہفتہ وار' },
    { id: 'monthly', en: 'Monthly', ur: 'ماہانہ' },
  ];

  // Shared Modals (accessible from hub orange '+' buttons and inside sub-pages!)
  const renderModals = () => (
    <>
      <EarningExpenseModal
        open={entryModal.open}
        kind={entryModal.kind}
        editing={entryModal.editing}
        currency={settings.currency}
        lang={settings.language}
        onClose={() => setEntryModal((m) => ({ ...m, open: false, editing: null }))}
        onSave={onSaveEntry}
      />
      <LoanModal
        open={loanModal.open}
        direction={loanModal.direction}
        editing={loanModal.editing}
        currency={settings.currency}
        lang={settings.language}
        onClose={() => setLoanModal((m) => ({ ...m, open: false, editing: null }))}
        onSave={onSaveLoan}
      />
      <RepaymentModal
        open={Boolean(repayLoan)}
        loan={repayLoan}
        lang={settings.language}
        onClose={() => setRepayLoan(null)}
        onSaveRepayment={onAddRepayment}
      />
    </>
  );

  // Sub-pages
  if (subPage === 'earning') {
    return (
      <>
        <EntriesSubView
          kind="earning"
          entries={entries}
          currency={settings.currency}
          lang={settings.language}
          hideBalances={settings.hideBalances}
          initialPeriod={period}
          onBack={handleSubViewBack}
          onAdd={() => setEntryModal({ open: true, kind: 'earning', editing: null })}
          onEdit={(entry) => setEntryModal({ open: true, kind: 'earning', editing: entry })}
          onDelete={onDeleteEntry}
        />
        {renderModals()}
      </>
    );
  }

  if (subPage === 'expense') {
    return (
      <>
        <EntriesSubView
          kind="expense"
          entries={entries}
          currency={settings.currency}
          lang={settings.language}
          hideBalances={settings.hideBalances}
          initialPeriod={period}
          onBack={handleSubViewBack}
          onAdd={() => setEntryModal({ open: true, kind: 'expense', editing: null })}
          onEdit={(entry) => setEntryModal({ open: true, kind: 'expense', editing: entry })}
          onDelete={onDeleteEntry}
        />
        {renderModals()}
      </>
    );
  }

  if (subPage === 'profit') {
    return (
      <>
        <ProfitSubView
          entries={entries}
          currency={settings.currency}
          lang={settings.language}
          hideBalances={settings.hideBalances}
          initialPeriod={period}
          onBack={handleSubViewBack}
        />
        {renderModals()}
      </>
    );
  }

  if (subPage === 'loan_given') {
    return (
      <>
        <LoanLedgerSubView
          direction="given"
          loans={loans}
          currency={settings.currency}
          lang={settings.language}
          hideBalances={settings.hideBalances}
          onBack={handleSubViewBack}
          onAddLoan={() => setLoanModal({ open: true, direction: 'given', editing: null })}
          onEditLoan={(loan) => setLoanModal({ open: true, direction: 'given', editing: loan })}
          onDeleteLoan={onDeleteLoan}
          onAddRepayment={(loan) => setRepayLoan(loan)}
          onDeleteRepayment={onDeleteRepayment}
        />
        {renderModals()}
      </>
    );
  }

  if (subPage === 'loan_taken') {
    return (
      <>
        <LoanLedgerSubView
          direction="taken"
          loans={loans}
          currency={settings.currency}
          lang={settings.language}
          hideBalances={settings.hideBalances}
          onBack={handleSubViewBack}
          onAddLoan={() => setLoanModal({ open: true, direction: 'taken', editing: null })}
          onEditLoan={(loan) => setLoanModal({ open: true, direction: 'taken', editing: loan })}
          onDeleteLoan={onDeleteLoan}
          onAddRepayment={(loan) => setRepayLoan(loan)}
          onDeleteRepayment={onDeleteRepayment}
        />
        {renderModals()}
      </>
    );
  }

  if (subPage === 'cash') {
    return (
      <>
        <CashBalanceSubView
          summary={period === 'all' ? allTimeSummary : summary}
          entries={entries}
          loans={loans}
          currency={settings.currency}
          period={period}
          lang={settings.language}
          hideBalances={settings.hideBalances}
          onBack={handleSubViewBack}
          onSaveOpeningCash={handleSaveOpeningCash}
        />
        {renderModals()}
      </>
    );
  }

  // Main Business Hub matching exact uploaded screenshot layout
  const summaryCards = [
    {
      label: isUr ? 'کل آمدنی' : 'Total Income',
      value: formatMoney(summary.totalIncome, settings.currency, settings.hideBalances),
      color: 'text-[#087A43]',
      bg: 'bg-white',
    },
    {
      label: isUr ? 'کل اخراجات' : 'Total Expenses',
      value: formatMoney(summary.totalExpenses, settings.currency, settings.hideBalances),
      color: 'text-[#171717]',
      bg: 'bg-white',
    },
    {
      label: isUr ? 'خالص منافع' : 'Net Profit',
      value: formatMoney(summary.netProfit, settings.currency, settings.hideBalances),
      color: summary.netProfit >= 0 ? 'text-[#087A43]' : 'text-red-600',
      bg: 'bg-white',
    },
    {
      label: isUr ? 'موجودہ بیلنس' : 'Current Balance',
      value: formatMoney(allTimeSummary.currentBalance, settings.currency, settings.hideBalances),
      color: 'text-[#087A43]',
      bg: 'bg-[#E8F5EC]',
    },
    {
      label: isUr ? 'قرض دیا (واجب)' : 'Loans Given (Due)',
      value: formatMoney(summary.loansGivenDue, settings.currency, settings.hideBalances),
      color: 'text-[#171717]',
      bg: 'bg-white',
    },
    {
      label: isUr ? 'قرض لیا (واجب)' : 'Loans Taken (Due)',
      value: formatMoney(summary.loansTakenDue, settings.currency, settings.hideBalances),
      color: 'text-[#F97316]',
      bg: 'bg-white',
    },
  ];

  const mainTools: {
    id: BusinessSubPage;
    title: string;
    subtitle: string;
    value: string;
    icon: typeof TrendingUp;
    onPlus: () => void;
    plusLabel: string;
  }[] = [
    {
      id: 'earning',
      title: isUr ? 'آج کی کمائی' : "Today's Earning",
      subtitle: 'Aaj Ki Kamai',
      value: formatMoney(summary.totalIncome, settings.currency, settings.hideBalances),
      icon: TrendingUp,
      onPlus: () => setEntryModal({ open: true, kind: 'earning', editing: null }),
      plusLabel: 'Add earning',
    },
    {
      id: 'expense',
      title: isUr ? 'آج کا خرچ' : "Today's Expense",
      subtitle: 'Aaj Ka Kharcha',
      value: formatMoney(summary.totalExpenses, settings.currency, settings.hideBalances),
      icon: TrendingDown,
      onPlus: () => setEntryModal({ open: true, kind: 'expense', editing: null }),
      plusLabel: 'Add expense',
    },
    {
      id: 'profit',
      title: isUr ? 'آج کا منافع' : "Today's Profit",
      subtitle: 'Aaj Ka Profit',
      value: formatMoney(summary.netProfit, settings.currency, settings.hideBalances),
      icon: Coins,
      onPlus: () => setEntryModal({ open: true, kind: 'earning', editing: null }),
      plusLabel: 'Add earning for profit',
    },
    {
      id: 'loan_given',
      title: isUr ? 'قرض دیا / کھاتہ' : 'Loan Given',
      subtitle: 'Qarz Diya / Khata Diya',
      value: formatMoney(summary.loansGivenDue, settings.currency, settings.hideBalances),
      icon: ArrowUpRight,
      onPlus: () => setLoanModal({ open: true, direction: 'given', editing: null }),
      plusLabel: 'Add loan given',
    },
    {
      id: 'loan_taken',
      title: isUr ? 'قرض لیا' : 'Loan Taken',
      subtitle: 'Qarz Liya',
      value: formatMoney(summary.loansTakenDue, settings.currency, settings.hideBalances),
      icon: ArrowDownLeft,
      onPlus: () => setLoanModal({ open: true, direction: 'taken', editing: null }),
      plusLabel: 'Add loan taken',
    },
    {
      id: 'cash',
      title: isUr ? 'کتنے پیسے ہیں؟' : 'How Much Money?',
      subtitle: 'Mere Paas Kitne Paise Hain',
      value: formatMoney(allTimeSummary.currentBalance, settings.currency, settings.hideBalances),
      icon: Wallet,
      onPlus: () => changeSubPage('cash'),
      plusLabel: 'Manage opening cash',
    },
  ];

  return (
    <div className="space-y-4">
      {onBack && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer shrink-0"
            aria-label={isUr ? 'واپس' : 'Back'}
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-[#171717] truncate">
              {isUr ? 'کاروباری حساب' : 'Business Hisab'}
            </h2>
            <p className="text-xs text-[#777777] truncate">
              {isUr ? 'دکان کا کھاتہ اور کیش لیجر' : 'Shop Account & Cash Ledger'}
            </p>
          </div>
        </div>
      )}
      {/* 1. Green Rounded Business Header + Four Filter Buttons */}
      <section className="bg-[#086B3C] text-white rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold truncate">
              {businessProfile.shopName || (isUr ? 'کاروبار' : 'Business')}
            </h1>
            <p className="text-xs text-[#E8F5EC] truncate">
              {businessProfile.ownerName || (isUr ? 'کاروباری کھاتہ' : 'Shop Account & Cash Ledger')}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onExportBusinessBackup}
              className="min-h-[36px] min-w-[36px] rounded-xl bg-[#0B7A43] hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              aria-label="Export business backup"
              title="Export business backup (JSON)"
            >
              <Download className="w-4 h-4" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportBusinessBackup(f);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="min-h-[36px] min-w-[36px] rounded-xl bg-[#0B7A43] hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              aria-label="Import business backup"
              title="Import business backup (JSON)"
            >
              <Upload className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShopName(businessProfile.shopName);
                setOwnerName(businessProfile.ownerName);
                setAddress(businessProfile.address);
                setEditingShop((v) => !v);
              }}
              className="min-h-[36px] px-2.5 rounded-xl bg-[#0B7A43] hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{editingShop ? (isUr ? 'بند' : 'Close') : (isUr ? 'دکان' : 'Shop')}</span>
            </button>
          </div>
        </div>

        {/* All | Daily | Weekly | Monthly */}
        <div className="grid grid-cols-4 gap-2">
          {filterButtons.map((btn) => {
            const active = period === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setPeriod(btn.id)}
                className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#087A43]'
                    : 'bg-[#0B7A43] text-white border border-white/15 hover:bg-white/20'
                }`}
              >
                {isUr ? btn.ur : btn.en}
              </button>
            );
          })}
        </div>
      </section>

      {editingShop && (
        <div className="card-surface p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'دکان / کاروبار کا نام' : 'Shop / Business Name'}
              </label>
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#C4E2D2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'مالک کا نام' : 'Owner Name'}
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#C4E2D2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'پتہ' : 'Address'}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#C4E2D2] text-sm"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveShop}
            className="min-h-[40px] px-5 rounded-xl bg-[#087A43] text-white text-xs font-bold cursor-pointer"
          >
            {isUr ? 'محفوظ کریں' : 'Save Shop Info'}
          </button>
        </div>
      )}

      {/* 2. Six Summary Cards — 2-column grid */}
      <section aria-label="Business summary" className="grid grid-cols-2 gap-3">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className={`${card.bg} border border-[#C4E2D2] rounded-xl p-3.5 sm:p-4 min-w-0`}
          >
            <p className="text-xs font-medium text-[#777777] truncate">{card.label}</p>
            <p className={`text-base sm:text-xl font-bold tabular-nums mt-1 truncate ${card.color}`}>
              {card.value}
            </p>
          </div>
        ))}
      </section>

      {/* 3. Business Main Tools — Six matching square cards in 2-column grid with orange '+' buttons */}
      <section className="space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-[#171717] px-0.5">
          {isUr ? 'کاروباری ٹولز' : 'Business Tools'}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 items-stretch">
          {mainTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.id}
                onClick={() => changeSubPage(tool.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    changeSubPage(tool.id);
                  }
                }}
                className="relative bg-white border border-[#C4E2D2] hover:border-[#087A43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087A43] rounded-xl p-3.5 sm:p-5 flex flex-col justify-between aspect-square lg:aspect-[6/5] min-w-0 transition-colors cursor-pointer"
              >
                {/* Orange Plus button in upper-right corner */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    tool.onPlus();
                  }}
                  aria-label={tool.plusLabel}
                  className="absolute top-3 end-3 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.8]" />
                </button>

                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
                  <Icon className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2} />
                </div>

                <div className="mt-auto pt-2 min-w-0 space-y-0.5">
                  <h3 className="text-sm sm:text-base font-bold text-[#171717] leading-tight truncate">
                    {tool.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#777777] leading-snug truncate">
                    {tool.subtitle}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-[#087A43] tabular-nums pt-0.5 truncate">
                    {tool.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {renderModals()}
    </div>
  );
}
