import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, DollarSign, RefreshCw } from 'lucide-react';
import type { AppSettings, Currency, RatesState } from '../../../core/types/types';
import { getTranslations } from '../../../core/config/i18n';
import { formatMoney } from '../../../services/calculations/accounting';
import { CURRENCY_LIST } from '../../../core/config/countries';
import { formatRelativeTime, getUsdToCurrencyRate } from '../../../services/rates/rates';
import {
  classifySourceName,
  computePriceReportStats,
  formatPktDateTime,
  getClassificationLabel,
  getTodayPktISO,
  loadCachedPriceHistory,
  loadPartitionedCurrencyHistory,
  syncUsdPkrHistory30d,
  type PartitionedCurrencyHistory,
} from '../../../services/storage/marketHistory';
import { formatDateDDMMYYYY } from '../../../services/calculations/savingsAccounting';
import { MarketToolDashboard } from '../market/MarketToolDashboard';

type CurrencyChartTab = 'mid_market' | 'interbank_mirror' | 'open_buy' | 'open_sell';

interface DollarToolProps {
  settings: AppSettings;
  rates: RatesState;
  onBack: () => void;
  onRefreshRates: (force?: boolean) => void;
  onAddExchangeTransaction: () => void;
  onSwitchToExchange?: () => void;
}

export function DollarTool({
  settings,
  rates,
  onBack,
  onRefreshRates,
  onAddExchangeTransaction,
  onSwitchToExchange,
}: DollarToolProps) {
  const t = getTranslations(settings.language);
  const isUr = settings.language === 'ur';
  const defaultTarget: Currency = settings.currency === 'USD' ? 'PKR' : settings.currency;
  const [targetCurrency, setTargetCurrency] = useState<Currency>(defaultTarget);
  const [direction, setDirection] = useState<'USD_TO_LOCAL' | 'LOCAL_TO_USD'>('USD_TO_LOCAL');
  const [amount, setAmount] = useState('100');
  const [chartTab, setChartTab] = useState<CurrencyChartTab>('mid_market');

  useEffect(() => {
    setTargetCurrency(settings.currency === 'USD' ? 'PKR' : settings.currency);
  }, [settings.currency]);

  // Separated USD/PKR history buckets — never mix mid-market FX, interbank mirror, and open-market buy/sell
  const [currencySeries, setCurrencySeries] = useState<PartitionedCurrencyHistory>({
    sbpInterbankMirror: [],
    openMarketBuy: [],
    openMarketSell: [],
    internationalMidMarket: [],
    unclassified: [],
  });
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  useEffect(() => {
    onRefreshRates(false);
  }, [onRefreshRates]);

  const usdEntry = targetCurrency === 'PKR' ? rates.usdToPkr : null;
  const openBuy = targetCurrency === 'PKR' ? (rates.usdOpenMarketBuy ?? null) : null;
  const openSell = targetCurrency === 'PKR' ? (rates.usdOpenMarketSell ?? null) : null;
  const meta =
    targetCurrency === 'PKR'
      ? (rates.usdToPkr ?? rates.fxMeta)
      : (rates.fxMidMarketMeta ?? rates.fxMeta);
  const fxRate = getUsdToCurrencyRate(rates, targetCurrency);
  const rateClass =
    meta && fxRate > 0 ? classifySourceName(meta.sourceName, meta.sourceUrl) : 'unavailable';
  const rateClassLabel = getClassificationLabel(rateClass, settings.language);

  const syncHistory = useCallback(async () => {
    if (targetCurrency !== 'PKR') return;
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const entry = rates.usdToPkr;
      const openExtras = [
        ...(openBuy && openBuy.value > 0
          ? [
              {
                value: openBuy.value,
                date: openBuy.sourceUpdatedAt,
                sourceName: openBuy.sourceName || 'Open-Market Buy',
                sourceUrl: openBuy.sourceUrl,
              },
            ]
          : []),
        ...(openSell && openSell.value > 0
          ? [
              {
                value: openSell.value,
                date: openSell.sourceUpdatedAt,
                sourceName: openSell.sourceName || 'Open-Market Sell',
                sourceUrl: openSell.sourceUrl,
              },
            ]
          : []),
      ];
      const result = await syncUsdPkrHistory30d(
        entry && !entry.isStale
          ? {
              value: entry.value,
              date: entry.sourceUpdatedAt,
              sourceName: entry.sourceName,
              sourceUrl: entry.sourceUrl,
            }
          : undefined,
        openExtras
      );
      setCurrencySeries(result.currencySeries);
      setHistoryError(result.error);
    } finally {
      setHistoryLoading(false);
    }
  }, [openBuy, openSell, rates.usdToPkr, targetCurrency]);

  useEffect(() => {
    if (targetCurrency !== 'PKR') return;
    let active = true;
    loadCachedPriceHistory('usd_pkr').then((cached) => {
      if (active) setCurrencySeries(loadPartitionedCurrencyHistory(cached));
    });
    void syncHistory();
    return () => {
      active = false;
    };
  }, [syncHistory, targetCurrency]);

  // Previous available price must come strictly from the matching SBP-mirror series (never mixed with mid-market)
  const interbankStats = useMemo(
    () => computePriceReportStats(currencySeries.sbpInterbankMirror),
    [currencySeries.sbpInterbankMirror]
  );

  const activeChartRecords = useMemo(() => {
    if (chartTab === 'interbank_mirror') return currencySeries.sbpInterbankMirror;
    if (chartTab === 'open_buy') return currencySeries.openMarketBuy;
    if (chartTab === 'open_sell') return currencySeries.openMarketSell;
    return currencySeries.internationalMidMarket;
  }, [chartTab, currencySeries]);

  const activeChartTitle = useMemo(() => {
    if (chartTab === 'interbank_mirror') {
      return isUr ? 'USD / PKR (SBP انٹربینک مرر)' : 'USD / PKR (SBP Interbank Mirror)';
    }
    if (chartTab === 'open_buy') {
      return isUr ? 'USD / PKR (اوپن مارکیٹ خرید)' : 'USD / PKR (Open-Market Buy)';
    }
    if (chartTab === 'open_sell') {
      return isUr ? 'USD / PKR (اوپن مارکیٹ فروخت)' : 'USD / PKR (Open-Market Sell)';
    }
    return isUr
      ? 'USD / PKR (انٹرنیشنل مڈ مارکیٹ FX)'
      : 'USD / PKR (Intl. Mid-Market FX)';
  }, [chartTab, isUr]);

  const activeSeriesDescription = useMemo(() => {
    if (chartTab === 'mid_market') {
      return isUr
        ? 'یہ بین الاقوامی مڈ مارکیٹ FX ریفرنس سیریز ہے — SBP انٹربینک یا اوپن مارکیٹ ریٹ نہیں۔'
        : 'International mid-market FX reference series — separate from SBP interbank and open-market buy/sell rates.';
    }
    if (chartTab === 'interbank_mirror') {
      return isUr
        ? 'پرائیویٹ مرر سے حاصل کردہ SBP سے منسوب انٹربینک تاریخ (براہِ راست SBP آرکائیو نہیں)۔'
        : 'SBP-attributed interbank mirror snapshots (not directly verified official SBP archive).';
    }
    return isUr
      ? 'اوپن مارکیٹ خرید اور فروخت کے نرخ الگ الگ رکھے جاتے ہیں — غائب ہسٹری فرضی طور پر نہیں بنائی جاتی۔'
      : 'Open-market buy and sell rates are tracked separately. Missing history is shown as unavailable.';
  }, [chartTab, isUr]);

  const numericAmount = Math.max(0, Number(amount) || 0);
  const converted =
    fxRate > 0
      ? direction === 'USD_TO_LOCAL'
        ? numericAmount * fxRate
        : numericAmount / fxRate
      : 0;

  const quickAmounts =
    direction === 'USD_TO_LOCAL' ? [10, 50, 100, 500, 1000] : [1000, 5000, 10000, 50000];

  const effectiveDateText =
    meta?.sourceUpdatedAt
      ? formatDateDDMMYYYY(meta.sourceUpdatedAt)
      : isUr ? 'نامعلوم' : 'Not provided';
  const retrievedText = meta
    ? `${formatPktDateTime(meta.fetchedAt, settings.language)} (${formatRelativeTime(meta.fetchedAt, settings.language)})`
    : undefined;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] hover:bg-[#E8F5EC] cursor-pointer shrink-0"
            aria-label={t.back}
          >
            <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#171717] truncate">{t.dollarTitle}</h1>
            <p className="text-xs text-[#777777] truncate">
              USD ↔ {targetCurrency} · {rateClassLabel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onRefreshRates(true);
            void syncHistory();
          }}
          disabled={rates.loading || historyLoading}
          className="min-h-[40px] px-3 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] text-[#087A43] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${rates.loading || historyLoading ? 'animate-spin' : ''}`} />
          <span>{rates.loading || historyLoading ? t.loading : t.refreshRates}</span>
        </button>
      </div>

      {onSwitchToExchange && (
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#E8F5F0] border border-[#C4E2D2] rounded-xl">
          <div className="min-h-[38px] rounded-lg bg-[#087A43] text-white text-xs font-bold flex items-center justify-center">
            {isUr ? 'ڈالر / USD ٹریکر' : 'Dollar / USD Tracker'}
          </div>
          <button
            type="button"
            onClick={onSwitchToExchange}
            className="min-h-[38px] rounded-lg text-[#087A43] hover:bg-white/70 text-xs font-bold transition-colors cursor-pointer"
          >
            {isUr ? 'کرنسی ایکسچینج (8)' : 'Currency Exchange (8)'}
          </button>
        </div>
      )}

      <MarketToolDashboard
        icon={DollarSign}
        lang={settings.language}
        referenceLabel={`1 USD → ${targetCurrency}`}
        currentPriceText={fxRate > 0 ? `${targetCurrency} ${fxRate.toFixed(fxRate >= 100 ? 2 : 4)}` : t.unavailable}
        previousPriceText={
          targetCurrency === 'PKR' && interbankStats.previous
            ? `PKR ${interbankStats.previous.price.toFixed(2)}`
            : '—'
        }
        previousDateText={
          targetCurrency === 'PKR' && interbankStats.previous
            ? formatDateDDMMYYYY(interbankStats.previous.date)
            : null
        }
        unitLabel={`1 USD → ${targetCurrency}`}
        rateTypeBadge={
          fxRate <= 0
            ? t.unavailable
            : meta?.isStale
              ? t.cachedStaleWarning
              : rateClass === 'official'
                ? 'Official'
                : t.liveRateBadge
        }
        classificationLabel={rateClassLabel}
        sourceName={meta?.sourceName ?? t.unavailable}
        effectiveDateText={usdEntry || meta ? effectiveDateText : undefined}
        todayDateText={`${formatDateDDMMYYYY(getTodayPktISO())} PKT`}
        lastUpdatedText={retrievedText}
        isStale={Boolean(meta?.isStale)}
        disclaimer={
          meta?.disclaimer ||
          (rateClass === 'private_mirror'
            ? isUr
              ? 'پرائیویٹ مرر ریفرنس ہے — براہِ راست SBP سرکاری ڈیٹا نہیں، اور بینک/اوپن مارکیٹ خرید و فروخت ریٹ مختلف ہوتے ہیں۔'
              : 'Private mirror reference — not directly verified official SBP data. Bank and open-market buy/sell rates differ.'
            : 'Mid-market reference rate only.')
        }
        errorText={rates.error?.includes('Exchange') ? rates.error : null}
        referenceExtra={
          <div className="border-t border-[#E8F5EC] pt-2.5 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-2 min-w-0">
                <p className="text-[10px] font-semibold text-[#777777] truncate">1 USD → {targetCurrency}</p>
                <p className="text-xs font-bold text-[#0B7A43] tabular-nums mt-0.5 truncate">
                  {fxRate > 0 ? fxRate.toFixed(fxRate >= 100 ? 2 : 4) : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-2 min-w-0">
                <p className="text-[10px] font-semibold text-[#777777] truncate">1 {targetCurrency} → USD</p>
                <p className="text-xs font-bold text-[#171717] tabular-nums mt-0.5 truncate">
                  {fxRate > 0 ? `$${(1 / fxRate).toFixed(5)}` : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-2 min-w-0">
                <label htmlFor="target-currency" className="block text-[10px] font-semibold text-[#777777] truncate">
                  {t.currency}
                </label>
                <select
                  id="target-currency"
                  value={targetCurrency}
                  onChange={(e) => setTargetCurrency(e.target.value as Currency)}
                  className="w-full text-xs font-bold text-[#0B7A43] bg-transparent focus:outline-none mt-0.5"
                >
                  {CURRENCY_LIST.filter((c) => c.code !== 'USD').map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {targetCurrency === 'PKR' && ((openBuy && openBuy.value > 0) || (openSell && openSell.value > 0)) && (
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#E8F5EC]/70 border border-[#C4E2D2] p-2 min-w-0">
                  <p className="text-[10px] font-semibold text-[#525252] truncate">
                    {isUr ? 'اوپن مارکیٹ خرید' : 'Open-Market Buy (Private Aggregator)'}
                  </p>
                  <p className="text-xs font-bold text-[#0B7A43] tabular-nums mt-0.5">
                    {openBuy && openBuy.value > 0 ? `PKR ${openBuy.value.toFixed(2)}` : t.unavailable}
                  </p>
                </div>
                <div className="rounded-xl bg-[#E8F5EC]/70 border border-[#C4E2D2] p-2 min-w-0">
                  <p className="text-[10px] font-semibold text-[#525252] truncate">
                    {isUr ? 'اوپن مارکیٹ فروخت' : 'Open-Market Sell (Private Aggregator)'}
                  </p>
                  <p className="text-xs font-bold text-[#171717] tabular-nums mt-0.5">
                    {openSell && openSell.value > 0 ? `PKR ${openSell.value.toFixed(2)}` : t.unavailable}
                  </p>
                </div>
              </div>
            )}
          </div>
        }
        showAnalyticsAndHistory={targetCurrency === 'PKR'}
        analyticsTitle={activeChartTitle}
        seriesDescription={activeSeriesDescription}
        seriesControlSlot={
          <div className="space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[#E8F5EC] rounded-xl text-[11px]">
              {(
                [
                  { id: 'mid_market', en: 'Mid-Market FX', ur: 'مڈ مارکیٹ FX' },
                  { id: 'interbank_mirror', en: 'SBP Mirror', ur: 'SBP مرر' },
                  { id: 'open_buy', en: 'Open Buy', ur: 'اوپن خرید' },
                  { id: 'open_sell', en: 'Open Sell', ur: 'اوپن فروخت' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartTab(tab.id)}
                  className={`py-1.5 px-2 rounded-lg font-bold transition-colors cursor-pointer truncate ${
                    chartTab === tab.id ? 'bg-white text-[#0B7A43] shadow-sm' : 'text-[#525252]'
                  }`}
                >
                  {isUr ? tab.ur : tab.en}
                </button>
              ))}
            </div>
            {currencySeries.unclassified.length > 0 && (
              <p className="text-[10.5px] text-[#92400E] px-1">
                {isUr
                  ? `${currencySeries.unclassified.length} پرانے غیر درجہ بند ریکارڈز محفوظ ہیں اور اس چارٹ سے الگ رکھے گئے ہیں۔`
                  : `${currencySeries.unclassified.length} legacy unclassified record(s) are preserved in storage and excluded from separated charts.`}
              </p>
            )}
          </div>
        }
        records={activeChartRecords}
        historyLoading={historyLoading}
        historyError={historyError}
        formatPrice={(p) => `PKR ${p.toFixed(2)}`}
        formatDelta={(d) => `PKR ${Math.abs(d).toFixed(2)}`}
        onSyncHistory={() => void syncHistory()}
        incompleteHistoryNote={
          chartTab !== 'mid_market'
            ? isUr
              ? 'اس زمرے کی تاریخی سیریز کسی مفت تصدیق شدہ API سے دستیاب نہیں — غائب تاریخوں کے فرضی ریٹ نہیں بنائے جاتے۔'
              : 'Historical records for this currency category are not available from a verified free source — missing history is never fabricated.'
            : undefined
        }
        calculatorSlot={
          <div className="card-surface p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#E8F5EC] rounded-xl">
                <button
                  type="button"
                  onClick={() => setDirection('USD_TO_LOCAL')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                    direction === 'USD_TO_LOCAL' ? 'bg-white text-[#0B7A43] shadow-sm' : 'text-[#777777]'
                  }`}
                >
                  USD → {targetCurrency}
                </button>
                <button
                  type="button"
                  onClick={() => setDirection('LOCAL_TO_USD')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                    direction === 'LOCAL_TO_USD' ? 'bg-white text-[#0B7A43] shadow-sm' : 'text-[#777777]'
                  }`}
                >
                  {targetCurrency} → USD
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDirection((d) => (d === 'USD_TO_LOCAL' ? 'LOCAL_TO_USD' : 'USD_TO_LOCAL'))
                }
                className="min-h-[38px] min-w-[38px] rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] text-[#0B7A43] flex items-center justify-center cursor-pointer"
                aria-label="Swap currencies"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#777777] mb-1">
                {t.dollarEnterAmount} ({direction === 'USD_TO_LOCAL' ? 'USD' : targetCurrency})
              </label>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-xl border border-[#C4E2D2] text-lg font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B7A43]"
              />
              <div className="flex flex-wrap gap-2 mt-2.5">
                {quickAmounts.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setAmount(String(q))}
                    className="px-3 py-1.5 rounded-lg bg-[#E8F5EC] hover:bg-[#d8eedf] text-[#0B7A43] text-xs font-semibold tabular-nums cursor-pointer"
                  >
                    {q.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#0B7A43]">{t.dollarConverted}</p>
                <p className="text-xs text-[#777777] tabular-nums mt-0.5">
                  {direction === 'USD_TO_LOCAL'
                    ? `${formatMoney(numericAmount, 'USD')} → ${targetCurrency}`
                    : `${formatMoney(numericAmount, targetCurrency)} → USD`}
                </p>
              </div>
              <p className="text-2xl font-bold text-[#0B7A43] tabular-nums">
                {fxRate > 0
                  ? formatMoney(converted, direction === 'USD_TO_LOCAL' ? targetCurrency : 'USD')
                  : t.unavailable}
              </p>
            </div>

            <button
              type="button"
              onClick={onAddExchangeTransaction}
              className="w-full min-h-[46px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-bold text-sm cursor-pointer"
            >
              {t.addTransaction}
            </button>
          </div>
        }
      />
    </div>
  );
}
