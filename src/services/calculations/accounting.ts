import type { Currency, GoldKarat, Language, SavingsGoal, Transaction } from '../../core/types/types';

export const TROY_OUNCE_TO_GRAMS = 31.1034768;
export const TOLA_TO_GRAMS = 11.6638038;
export const MASHA_TO_GRAMS = TOLA_TO_GRAMS / 12; // 0.97198365g
export const RATTI_TO_GRAMS = TOLA_TO_GRAMS / 96; // 0.12149796g
export const GALLON_TO_LITRES = 3.785411784;

const CURRENCY_PREFIX: Record<Currency, { prefix: string; decimals: number; locale: string }> = {
  PKR: { prefix: 'PKR ', decimals: 0, locale: 'en-PK' },
  USD: { prefix: '$', decimals: 2, locale: 'en-US' },
  SAR: { prefix: 'SAR ', decimals: 2, locale: 'en-SA' },
  GBP: { prefix: '£', decimals: 2, locale: 'en-GB' },
  INR: { prefix: '₹', decimals: 2, locale: 'en-IN' },
  AED: { prefix: 'AED ', decimals: 2, locale: 'en-AE' },
  TRY: { prefix: '₺', decimals: 2, locale: 'tr-TR' },
  IDR: { prefix: 'Rp ', decimals: 0, locale: 'id-ID' },
  MYR: { prefix: 'RM ', decimals: 2, locale: 'ms-MY' },
  BDT: { prefix: '৳', decimals: 0, locale: 'en-BD' },
  EUR: { prefix: '€', decimals: 2, locale: 'en-IE' },
  KWD: { prefix: 'KWD ', decimals: 3, locale: 'en-KW' },
};

export function formatMoney(amount: number, currency: Currency, hide = false): string {
  const meta = CURRENCY_PREFIX[currency] ?? { prefix: `${currency} `, decimals: 2, locale: 'en-US' };
  if (hide) {
    return `${currency} •••••`;
  }
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const formatted =
    meta.decimals === 0
      ? Math.round(abs).toLocaleString(meta.locale)
      : abs.toLocaleString(meta.locale, {
          minimumFractionDigits: meta.decimals,
          maximumFractionDigits: meta.decimals,
        });
  const sign = safe < 0 ? '-' : '';
  return `${sign}${meta.prefix}${formatted}`;
}

export function formatCompactNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function tolaMashaRattiToGrams(tola: number, masha: number, ratti: number): number {
  const t = Math.max(0, Number.isFinite(tola) ? tola : 0);
  const m = Math.max(0, Number.isFinite(masha) ? masha : 0);
  const r = Math.max(0, Number.isFinite(ratti) ? ratti : 0);
  return t * TOLA_TO_GRAMS + m * MASHA_TO_GRAMS + r * RATTI_TO_GRAMS;
}

export function gramsToTolaMashaRatti(grams: number): { tola: number; masha: number; ratti: number } {
  const safe = Math.max(0, Number.isFinite(grams) ? grams : 0);
  const totalRatti = safe / RATTI_TO_GRAMS;
  const tola = Math.floor(totalRatti / 96);
  const remAfterTola = totalRatti - tola * 96;
  const masha = Math.floor(remAfterTola / 8);
  const ratti = remAfterTola - masha * 8;
  return { tola, masha, ratti: Number(ratti.toFixed(2)) };
}

export function karatMultiplier(karat: GoldKarat): number {
  return karat / 24;
}

export interface LedgerSummary {
  personalIncome: number;
  totalSaved: number; // Strictly savings transactions — NEVER includes expenses
  totalSpent: number; // Strictly personal expenses
  availableBalance: number; // personalIncome - totalSpent - totalSaved
  businessSalesTotal: number;
  businessIncomeTotal: number;
  businessPurchasesTotal: number;
  businessExpensesTotal: number;
  businessCashIn: number;
  businessCashOut: number;
  cashInHand: number; // business cash in - business cash out
  businessProfitLoss: number; // accrual (sales + biz income) - (purchases + biz expense)
  businessCreditPending: number; // credit-tagged entries count
  businessCreditAmount: number;
  totalCount: number;
}

export function computeLedgerSummary(transactions: Transaction[], currency: Currency): LedgerSummary {
  const filtered = transactions.filter((t) => t.currency === currency);
  let personalIncome = 0;
  let totalSaved = 0;
  let totalSpent = 0;
  let businessSalesTotal = 0;
  let businessIncomeTotal = 0;
  let businessPurchasesTotal = 0;
  let businessExpensesTotal = 0;
  let businessCashIn = 0;
  let businessCashOut = 0;
  let businessCreditPending = 0;
  let businessCreditAmount = 0;

  for (const t of filtered) {
    const amt = Number.isFinite(t.amount) && t.amount > 0 ? t.amount : 0;
    const isCash = t.paymentStatus !== 'credit';
    switch (t.type) {
      case 'income':
        personalIncome += amt;
        break;
      case 'savings':
        totalSaved += amt;
        break;
      case 'expense':
        totalSpent += amt;
        break;
      case 'business_sale':
        businessSalesTotal += amt;
        if (isCash) businessCashIn += amt;
        else {
          businessCreditPending += 1;
          businessCreditAmount += amt;
        }
        break;
      case 'business_income':
        businessIncomeTotal += amt;
        if (isCash) businessCashIn += amt;
        else {
          businessCreditPending += 1;
          businessCreditAmount += amt;
        }
        break;
      case 'business_purchase':
        businessPurchasesTotal += amt;
        if (isCash) businessCashOut += amt;
        else {
          businessCreditPending += 1;
          businessCreditAmount += amt;
        }
        break;
      case 'business_expense':
        businessExpensesTotal += amt;
        if (isCash) businessCashOut += amt;
        else {
          businessCreditPending += 1;
          businessCreditAmount += amt;
        }
        break;
    }
  }

  return {
    personalIncome,
    totalSaved,
    totalSpent,
    availableBalance: personalIncome - totalSpent - totalSaved,
    businessSalesTotal,
    businessIncomeTotal,
    businessPurchasesTotal,
    businessExpensesTotal,
    businessCashIn,
    businessCashOut,
    cashInHand: businessCashIn - businessCashOut,
    businessProfitLoss: businessSalesTotal + businessIncomeTotal - (businessPurchasesTotal + businessExpensesTotal),
    businessCreditPending,
    businessCreditAmount,
    totalCount: filtered.length,
  };
}

export function computeGoalProgress(
  goal: SavingsGoal,
  transactions: Transaction[],
  currency: Currency
): { saved: number; target: number; remaining: number; percent: number } {
  const txSaved = transactions
    .filter((t) => {
      if (t.currency !== currency || t.type !== 'savings') return false;
      if (goal.id === 'hajj') return t.tool === 'hajj' && t.category.toLowerCase().includes('hajj');
      if (goal.id === 'umrah') return t.tool === 'hajj' && t.category.toLowerCase().includes('umrah');
      if (goal.id === 'education') return t.tool === 'education';
      if (goal.id === 'gold') return t.tool === 'gold';
      return false;
    })
    .reduce((sum, t) => sum + (Number.isFinite(t.amount) ? t.amount : 0), 0);

  const baseline = goal.currency === currency ? goal.initialSaved || 0 : 0;
  const saved = baseline + txSaved;
  const target = goal.currency === currency ? goal.targetAmount || 0 : 0;
  const remaining = Math.max(0, target - saved);
  const percent = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
  return { saved, target, remaining, percent };
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentMonthISO(): string {
  return getTodayISO().slice(0, 7);
}

export function exportTransactionsCsv(transactions: Transaction[], filename = 'apna-hisab-transactions.csv'): void {
  const headers = ['Date', 'Type', 'Category', 'Tool', 'Amount', 'Currency', 'Payment', 'Customer', 'Description', 'Notes'];
  const escapeCsv = (val: string | number | undefined) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const rows = transactions.map((t) =>
    [
      t.date,
      t.type,
      t.category,
      t.tool,
      t.amount,
      t.currency,
      t.paymentStatus ?? 'cash',
      t.customerName ?? '',
      t.description,
      t.notes ?? '',
    ]
      .map(escapeCsv)
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildWhatsAppSummary(
  summary: LedgerSummary,
  currency: Currency,
  lang: Language,
  shopName?: string,
  userName?: string
): string {
  const dateStr = new Date().toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  if (lang === 'ur') {
    return [
      `*اپنا حساب پلس — اکاؤنٹ خلاصہ*`,
      userName ? `نام: ${userName}` : '',
      shopName ? `کاروبار: ${shopName}` : '',
      `تاریخ: ${dateStr}`,
      ``,
      `• موجودہ بیلنس: ${formatMoney(summary.availableBalance, currency)}`,
      `• کل بچت: ${formatMoney(summary.totalSaved, currency)}`,
      `• کل خرچ: ${formatMoney(summary.totalSpent, currency)}`,
      `• ہاتھ میں نقد (کاروبار): ${formatMoney(summary.cashInHand, currency)}`,
      `• کاروباری نفع و نقصان: ${formatMoney(summary.businessProfitLoss, currency)}`,
      ``,
      `کل اندراجات: ${summary.totalCount}`,
    ]
      .filter(Boolean)
      .join('\n');
  }
  return [
    `*Apna Hisab Plus — Account Summary*`,
    userName ? `Name: ${userName}` : '',
    shopName ? `Business: ${shopName}` : '',
    `Date: ${dateStr}`,
    ``,
    `• Available Balance: ${formatMoney(summary.availableBalance, currency)}`,
    `• Total Saved: ${formatMoney(summary.totalSaved, currency)}`,
    `• Total Spent: ${formatMoney(summary.totalSpent, currency)}`,
    `• Cash in Hand (Business): ${formatMoney(summary.cashInHand, currency)}`,
    `• Business Profit & Loss: ${formatMoney(summary.businessProfitLoss, currency)}`,
    ``,
    `Total Records: ${summary.totalCount}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function generateId(prefix = 'tx'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
