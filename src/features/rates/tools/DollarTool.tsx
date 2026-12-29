import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, DollarSign, RefreshCw } from 'lucide-react';
import type { AppSettings, Currency, PriceHistoryRecord, RatesState } from '../../../core/types/types';
import { getTranslations } from '../../../core/config/i18n';
import { formatMoney, getTodayISO } from '../../../services/calculations/accounting';
import { CURRENCY_LIST } from '../../../core/config/countries';
import { formatRelativeTime, getUsdToCurrencyRate } from '../../../services/rates/rates';
import {
  computePriceReportStats,
  loadCachedPriceHistory,
  syncUsdPkrHistory30d,
} from '../../../services/storage/marketHistory';
import { formatDateDDMMYYYY } from '../../../services/calculations/savingsAccounting';
import { MarketToolDashboard } from '../market/MarketToolDashboard';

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
  const defaultTarget: Currency = settings.currency === 'USD' ? 'PKR' : settings.currency;
  const [targetCurrency, setTargetCurrency] = useState<Currency>(defaultTarget);
  const [direction, setDirection] = useState<'USD_TO_LOCAL' | 'LOCAL_TO_USD'>('USD_TO_LOCAL');
  const [amount, setAmount] = useState('100');

  useEffect(() => {
    setTargetCurrency(settings.currency === 'USD' ? 'PKR' : settings.currency);
  }, [settings.currency]);

  // Historical 30-day FX state (verified live for USD/PKR)
  const [historyRecords, setHistoryRecords] = useState<PriceHistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  useEffect(() => {
    onRefreshRates(false);
  }, [onRefreshRates]);

  const meta = rates.fxMeta ?? rates.usdToPkr;
  const fxRate = getUsdToCurrencyRate(rates, targetCurrency);

  const syncHistory = useCallback(async () => {
    if (targetCurrency !== 'PKR') return;
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const entry = rates.usdToPkr;
      const result = await syncUsdPkrHistory30d(
        entry && !entry.isStale
          ? {
              value: entry.value,
              date: entry.sourceUpdatedAt,
              sourceName: entry.sourceName,
            }
          : undefined
      );
      setHistoryRecords(result.records);
      setHistoryError(result.error);
    } finally {
      setHistoryLoading(false);
    }
  }, [rates.usdToPkr, targetCurrency]);

  useEffect(() => {
    if (targetCurrency !== 'PKR') return;
    let active = true;
    loadCachedPriceHistory('usd_pkr').then((cached) => {
      if (active && cached.length > 0) setHistoryRecords(cached);
    });
    void syncHistory();
    return () => {
      active = false;
    };
  }, [syncHistory, targetCurrency]);

  const dailyStats = useMemo(() => computePriceReportStats(historyRecords), [historyRecords]);

  const numericAmount = Math.max(0, Number(amount) || 0);
  const converted =
    fxRate > 0
      ? direction === 'USD_TO_LOCAL'
        ? numericAmount * fxRate
        : numericAmount / fxRate
      : 0;

  const quickAmounts =
    direction === 'USD_TO_LOCAL' ? [10, 50, 100, 500, 1000] : [1000, 5000, 10000, 50000];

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
            <p className="text-xs text-[#777777]">USD ↔ {targetCurrency} · State Bank of Pakistan (SBP)</p>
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
            {settings.language === 'ur' ? 'ڈالر / USD ٹریکر' : 'Dollar / USD Tracker'}
          </div>
          <button
            type="button"
            onClick={onSwitchToExchange}
            className="min-h-[38px] rounded-lg text-[#087A43] hover:bg-white/70 text-xs font-bold transition-colors cursor-pointer"
          >
            {settings.language === 'ur' ? 'کرنسی ایکسچینج (8)' : 'Currency Exchange (8)'}
          </button>
        </div>
      )}

      <MarketToolDashboard
        icon={DollarSign}
        lang={settings.language}
        referenceLabel={`1 USD → ${targetCurrency}`}
        currentPriceText={fxRate > 0 ? `${targetCurrency} ${fxRate.toFixed(fxRate >= 100 ? 2 : 4)}` : t.unavailable}
        previousPriceText={
          targetCurrency === 'PKR' && dailyStats.previous
            ? `PKR ${dailyStats.previous.price.toFixed(2)}`
            : '—'
        }
        previousDateText={
          targetCurrency === 'PKR' && dailyStats.previous
            ? formatDateDDMMYYYY(dailyStats.previous.date)
            : null
        }
        unitLabel={`1 USD → ${targetCurrency}`}
        rateTypeBadge={meta?.isStale ? t.cachedStaleWarning : t.liveRateBadge}
        sourceName={meta?.sourceName ?? t.unavailable}
        todayDateText={formatDateDDMMYYYY(getTodayISO())}
        lastUpdatedText={meta ? formatRelativeTime(meta.fetchedAt, settings.language) : undefined}
        isStale={Boolean(meta?.isStale)}
        disclaimer={meta?.disclaimer || 'Mid-market reference rate only.'}
        errorText={rates.error?.includes('Exchange') ? rates.error : null}
        referenceExtra={
          <div className="border-t border-[#E8F5EC] pt-2.5 grid grid-cols-3 gap-2">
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
        }
        showAnalyticsAndHistory={targetCurrency === 'PKR'}
        analyticsTitle="USD / PKR (State Bank of Pakistan)"
        records={historyRecords}
        historyLoading={historyLoading}
        historyError={historyError}
        formatPrice={(p) => `PKR ${p.toFixed(2)}`}
        formatDelta={(d) => `PKR ${Math.abs(d).toFixed(2)}`}
        onSyncHistory={() => void syncHistory()}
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
