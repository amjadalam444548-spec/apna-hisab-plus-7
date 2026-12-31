import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  CircleDollarSign,
  Info,
  Minus,
  Plus,
  RefreshCw,
} from 'lucide-react';
import type { AppSettings, Currency, RatesState } from '../../../core/types/types';
import { formatMoney } from '../../../services/calculations/accounting';
import { formatRelativeTime, getUsdToCurrencyRate } from '../../../services/rates/rates';
import {
  classifySourceName,
  formatPktDateTime,
  getClassificationLabel,
} from '../../../services/storage/marketHistory';

const EXCHANGE_CURRENCIES: { code: Currency; nameEn: string; nameUr: string }[] = [
  { code: 'PKR', nameEn: 'Pakistani Rupee', nameUr: 'پاکستانی روپیہ' },
  { code: 'USD', nameEn: 'US Dollar', nameUr: 'امریکی ڈالر' },
  { code: 'SAR', nameEn: 'Saudi Riyal', nameUr: 'سعودی ریال' },
  { code: 'AED', nameEn: 'UAE Dirham', nameUr: 'اماراتی درہم' },
  { code: 'EUR', nameEn: 'Euro', nameUr: 'یورو' },
  { code: 'GBP', nameEn: 'British Pound', nameUr: 'برطانوی پاؤنڈ' },
  { code: 'TRY', nameEn: 'Turkish Lira', nameUr: 'ترک لیرا' },
  { code: 'KWD', nameEn: 'Kuwaiti Dinar', nameUr: 'کویتی دینار' },
];

interface CurrencyExchangeToolProps {
  settings: AppSettings;
  rates: RatesState;
  onBack: () => void;
  onRefreshRates: (force?: boolean) => void;
  onSwitchToDollar?: () => void;
}

/**
 * Temporary live currency exchange converter (strictly Home read-only calculation).
 * Never saves transactions or affects Goals / financial balances.
 * Uses real API rates via ExchangeRate-API / Fawazahmed0 fallback.
 */
export function CurrencyExchangeTool({
  settings,
  rates,
  onBack,
  onRefreshRates,
  onSwitchToDollar,
}: CurrencyExchangeToolProps) {
  const isUr = settings.language === 'ur';
  const [fromCurrency, setFromCurrency] = useState<Currency>('PKR');
  const [toCurrency, setToCurrency] = useState<Currency>('USD');
  const [amountInput, setAmountInput] = useState('100000');
  const [feeInput, setFeeInput] = useState('0');
  const [noteInput, setNoteInput] = useState('');
  const [mode, setMode] = useState<'convert' | 'reverse'>('convert');
  const [lastCalcSnapshot, setLastCalcSnapshot] = useState<{
    fromAmount: number;
    toAmount: number;
    from: Currency;
    to: Currency;
    pairRate: number;
    feeAmount: number;
    note: string;
    at: number;
  } | null>(null);

  const fxFromUsd = getUsdToCurrencyRate(rates, fromCurrency);
  const fxToUsd = getUsdToCurrencyRate(rates, toCurrency);
  const hasLivePair = fxFromUsd > 0 && fxToUsd > 0;
  // Cross rate: 1 FROM = (fxToUsd / fxFromUsd) TO
  const crossRate = hasLivePair ? fxToUsd / fxFromUsd : 0;
  // Display rate like "1 USD = 276.53 PKR" when converting PKR <-> X or natural direction
  const inverseDisplay = crossRate > 0 && crossRate < 0.1;
  const displayBase = inverseDisplay ? toCurrency : fromCurrency;
  const displayQuote = inverseDisplay ? fromCurrency : toCurrency;
  const displayRate = inverseDisplay ? (crossRate > 0 ? 1 / crossRate : 0) : crossRate;

  const numericAmount = Math.max(0, Number(amountInput) || 0);
  const numericFeePct = Math.min(25, Math.max(0, Number(feeInput) || 0));
  const feeAmount = numericAmount * (numericFeePct / 100);
  const netFromAmount = Math.max(0, numericAmount - feeAmount);
  const convertedAmount = hasLivePair ? netFromAmount * crossRate : 0;

  // Progress relative to a 100,000,000 PKR reference scale or dynamic cap (shows 0.1% at 100k PKR)
  const progressPct = useMemo(() => {
    const pkrRate = getUsdToCurrencyRate(rates, 'PKR');
    const approxPkr =
      fromCurrency === 'PKR'
        ? numericAmount
        : fxFromUsd > 0 && pkrRate > 0
          ? (numericAmount / fxFromUsd) * pkrRate
          : numericAmount;
    if (approxPkr <= 0) return 0;
    return Math.min(100, Math.max(0.1, (approxPkr / 100_000_000) * 100));
  }, [fromCurrency, fxFromUsd, numericAmount, rates]);

  const meta = rates.fxMeta ?? rates.usdToPkr;
  const isStale = Boolean(meta?.isStale);
  const pairInvolvesPkr = fromCurrency === 'PKR' || toCurrency === 'PKR';
  const metaClassLabel = meta
    ? getClassificationLabel(classifySourceName(meta.sourceName, meta.sourceUrl), settings.language)
    : isUr ? 'دستیاب نہیں' : 'Unavailable';
  const usdPkrClassLabel = rates.usdToPkr
    ? getClassificationLabel(classifySourceName(rates.usdToPkr.sourceName, rates.usdToPkr.sourceUrl), settings.language)
    : null;

  const handleReverse = () => {
    setMode('reverse');
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const handleConvertNow = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!hasLivePair || numericAmount <= 0) return;
    setMode('convert');
    setLastCalcSnapshot({
      fromAmount: numericAmount,
      toAmount: convertedAmount,
      from: fromCurrency,
      to: toCurrency,
      pairRate: crossRate,
      feeAmount,
      note: noteInput.trim(),
      at: Date.now(),
    });
  };

  const fmtRate = (val: number) => {
    if (!Number.isFinite(val) || val <= 0) return '—';
    if (val >= 100) return val.toFixed(2);
    if (val >= 1) return val.toFixed(4);
    return val.toFixed(6);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5F0] cursor-pointer shrink-0"
            aria-label={isUr ? 'واپس' : 'Back'}
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-[#171717] truncate">
              {isUr ? 'کرنسی ایکسچینج' : 'CURRENCY EXCHANGE'}
            </h1>
            <p className="text-xs text-[#777777]">
              {isUr ? 'لائیو کرنسی کنورٹر (عارضی حساب)' : 'Live Currency Converter'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onRefreshRates(true)}
          disabled={rates.loading}
          className="min-h-[40px] px-3 rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] text-[#087A43] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${rates.loading ? 'animate-spin' : ''}`} />
          <span>{rates.loading ? (isUr ? 'اپڈیٹ...' : 'Updating...') : (isUr ? 'تازہ کریں' : 'Refresh')}</span>
        </button>
      </div>

      {/* Optional quick switch to USD Dollar History view */}
      {onSwitchToDollar && (
        <div className="flex items-center gap-1 p-1 bg-[#E8F5F0] rounded-xl w-fit">
          <button
            type="button"
            onClick={onSwitchToDollar}
            className="px-3.5 py-1.5 text-xs font-bold rounded-lg text-[#777777] hover:text-[#087A43] cursor-pointer"
          >
            {isUr ? 'ڈالر / USD ٹریکر' : 'Dollar / USD Tracker'}
          </button>
          <span className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-white text-[#087A43] shadow-sm">
            {isUr ? 'کرنسی ایکسچینج (8 کرنسیاں)' : 'Currency Exchange (8)'}
          </span>
        </div>
      )}

      {/* Top Summary Card — Mint #E8F5F0 */}
      <section className="rounded-2xl bg-[#E8F5F0] border border-[#C4E2D2] p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
              <CircleDollarSign className="w-6 h-6" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#087A43]">
                {isUr ? 'کل تبدیل شدہ رقم' : 'Total Converted'}
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#171717] tabular-nums truncate leading-tight">
                {formatMoney(numericAmount, fromCurrency)}
              </p>
            </div>
          </div>
          <div className="text-end shrink-0">
            <p className="text-xs font-medium text-[#777777]">{isUr ? 'پیشرفت' : 'Progress'}</p>
            <p className="text-lg font-extrabold text-[#087A43] tabular-nums">
              {progressPct.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Thin green progress bar */}
        <div className="w-full h-1.5 rounded-full bg-white/80 overflow-hidden">
          <div
            className="h-full bg-[#087A43] rounded-full transition-all duration-300"
            style={{ width: `${Math.min(100, progressPct)}%` }}
          />
        </div>

        {/* Four white information boxes */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="bg-white border border-[#C4E2D2] rounded-xl p-3 min-w-0">
            <p className="text-[11px] font-medium text-[#777777] truncate">
              {isUr ? 'موجودہ رقم' : 'From Amount'}
            </p>
            <p className="text-sm font-bold text-[#171717] tabular-nums mt-0.5 truncate">
              {formatMoney(numericAmount, fromCurrency)}
            </p>
          </div>

          <div className="bg-white border border-[#C4E2D2] rounded-xl p-3 min-w-0">
            <p className="text-[11px] font-medium text-[#777777] truncate">
              {isUr ? 'تبدیل شدہ رقم' : 'To Amount'}
            </p>
            <p className="text-sm font-bold text-[#087A43] tabular-nums mt-0.5 truncate">
              {hasLivePair ? formatMoney(convertedAmount, toCurrency) : (isUr ? 'دستیاب نہیں' : 'Unavailable')}
            </p>
          </div>

          <div className="bg-white border border-[#C4E2D2] rounded-xl p-3 min-w-0">
            <p className="text-[11px] font-medium text-[#777777] truncate">
              {isUr ? 'آج کا ریٹ' : "Today's Rate"}
            </p>
            <p className="text-xs sm:text-sm font-bold text-[#171717] tabular-nums mt-0.5 truncate">
              {hasLivePair ? `1 ${displayBase} = ${fmtRate(displayRate)} ${displayQuote}` : '—'}
            </p>
          </div>

          <div className="bg-white border border-[#C4E2D2] rounded-xl p-3 min-w-0">
            <p className="text-[11px] font-medium text-[#777777] truncate">
              {isUr ? 'فرق / فیس' : 'Difference / Fee'}
            </p>
            <p className="text-sm font-bold text-[#171717] tabular-nums mt-0.5 truncate">
              {formatMoney(feeAmount, fromCurrency)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#087A43]">
          <span className="font-semibold">
            {meta
              ? `${metaClassLabel} · ${meta.sourceName}${isStale ? ' · Cached' : ' · Live'}${pairInvolvesPkr && usdPkrClassLabel && usdPkrClassLabel !== metaClassLabel ? ` (PKR leg: ${usdPkrClassLabel})` : ''}`
              : isUr ? 'API دستیاب نہیں' : 'Rate unavailable'}
          </span>
          {meta && (
            <span className="text-[#777777] tabular-nums">
              {meta.sourceUpdatedAt ? `${isUr ? 'نافذ:' : 'Eff:'} ${meta.sourceUpdatedAt} · ` : ''}
              {formatPktDateTime(meta.fetchedAt, settings.language)} ({formatRelativeTime(meta.fetchedAt, settings.language)})
            </span>
          )}
        </div>
      </section>

      {/* Conversion Form Card */}
      <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#171717]">
              {isUr ? 'کرنسی تبدیل کریں' : 'Convert Currency'}
            </h2>
            <p className="text-xs text-[#777777]">
              {isUr ? 'کرنسی ایکسچینج' : 'Currency Exchange'} ·{' '}
              {hasLivePair
                ? `1 ${displayBase} = ${fmtRate(displayRate)} ${displayQuote}`
                : isUr ? 'لائیو ریٹ لوڈ ہو رہا ہے' : 'Rate unavailable'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('convert')}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 border cursor-pointer ${
                mode === 'convert'
                  ? 'bg-[#087A43] text-white border-[#087A43]'
                  : 'bg-[#E8F5F0] text-[#087A43] border-[#C4E2D2]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isUr ? 'تبدیل' : 'Convert'}</span>
            </button>
            <button
              type="button"
              onClick={handleReverse}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 border cursor-pointer ${
                mode === 'reverse'
                  ? 'bg-[#087A43] text-white border-[#087A43]'
                  : 'bg-white text-[#171717] border-[#C4E2D2] hover:bg-[#FFF8F0]'
              }`}
            >
              <Minus className="w-3.5 h-3.5" />
              <span>{isUr ? 'الٹا کریں' : 'Reverse'}</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleConvertNow} className="space-y-3" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cx-amount" className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? `رقم (${fromCurrency})` : `Amount (${fromCurrency})`}
              </label>
              <input
                id="cx-amount"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>

            <div>
              <label htmlFor="cx-fee" className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'اختیاری فیس / فرق (%)' : 'Optional Fee / Spread (%)'}
              </label>
              <input
                id="cx-fee"
                type="number"
                min="0"
                max="25"
                step="0.1"
                inputMode="decimal"
                value={feeInput}
                onChange={(e) => setFeeInput(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-end">
            <div>
              <label htmlFor="cx-from" className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'کس کرنسی سے' : 'From Currency'}
              </label>
              <select
                id="cx-from"
                value={fromCurrency}
                onChange={(e) => setFromCurrency(e.target.value as Currency)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm font-bold text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              >
                {EXCHANGE_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {isUr ? c.nameUr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleReverse}
              aria-label="Swap currencies"
              className="min-h-[46px] min-w-[46px] rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] text-[#087A43] hover:bg-[#d7eee2] flex items-center justify-center cursor-pointer mx-auto"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <div>
              <label htmlFor="cx-to" className="block text-xs font-semibold text-[#777777] mb-1">
                {isUr ? 'کس کرنسی میں' : 'To Currency'}
              </label>
              <select
                id="cx-to"
                value={toCurrency}
                onChange={(e) => setToCurrency(e.target.value as Currency)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm font-bold text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
              >
                {EXCHANGE_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {isUr ? c.nameUr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="cx-note" className="block text-xs font-semibold text-[#777777] mb-1">
              {isUr ? 'اختیاری نوٹ' : 'Optional Note'}
            </label>
            <input
              id="cx-note"
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={isUr ? 'مثال: سفر کے لیے تخمینہ' : 'e.g. Travel estimate'}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-sm text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
          </div>

          <button
            type="submit"
            disabled={!hasLivePair || numericAmount <= 0}
            className="w-full min-h-[48px] rounded-xl bg-[#FF7A00] hover:bg-[#EA6D00] disabled:opacity-60 text-white text-sm font-extrabold tracking-wide cursor-pointer transition-colors"
          >
            {isUr ? 'ابھی تبدیل کریں' : 'CONVERT NOW'}
          </button>
        </form>

        {lastCalcSnapshot && (
          <div className="rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] p-3.5 space-y-1">
            <p className="text-xs font-bold text-[#087A43]">
              {isUr ? 'تازہ ترین عارضی حساب' : 'Latest Temporary Calculation'}
            </p>
            <p className="text-base font-extrabold text-[#171717] tabular-nums">
              {formatMoney(lastCalcSnapshot.fromAmount, lastCalcSnapshot.from)} →{' '}
              <span className="text-[#087A43]">
                {formatMoney(lastCalcSnapshot.toAmount, lastCalcSnapshot.to)}
              </span>
            </p>
            <p className="text-[11px] text-[#777777] tabular-nums">
              Rate: 1 {lastCalcSnapshot.from} = {fmtRate(lastCalcSnapshot.pairRate)} {lastCalcSnapshot.to}
              {lastCalcSnapshot.feeAmount > 0
                ? ` · Fee: ${formatMoney(lastCalcSnapshot.feeAmount, lastCalcSnapshot.from)}`
                : ''}
              {lastCalcSnapshot.note ? ` · ${lastCalcSnapshot.note}` : ''}
            </p>
          </div>
        )}

        <p className="text-[11px] text-[#777777] flex items-start gap-1.5 leading-snug">
          <Info className="w-3.5 h-3.5 text-[#087A43] shrink-0 mt-0.5" />
          <span>
            {isUr
              ? 'ہوم کیلکولیٹر صرف عارضی حساب کے لیے ہے — یہ بچت اہداف یا بیلنس پر اثر انداز نہیں ہوتا۔ مڈ مارکیٹ اور پرائیویٹ مرر ریٹس ہیں؛ براہِ راست SBP یا اوپن مارکیٹ خرید/فروخت ریٹ مختلف ہو سکتے ہیں۔'
              : 'Temporary Home calculation only — does not save transactions, modify Goals, or change financial balances. Mid-market FX and private mirror references only; not directly verified SBP or open-market buy/sell rates.'}
          </span>
        </p>
      </section>
    </div>
  );
}
