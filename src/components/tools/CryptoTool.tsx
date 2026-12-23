import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Bitcoin,
  Info,
  RefreshCw,
} from 'lucide-react';
import type { AppSettings } from '../../types';
import {
  convertCryptoAmount,
  CRYPTO_REFRESH_INTERVAL_MS,
  fetchCryptoRates,
  fetchUsdtPkrChart7d,
  loadCachedCryptoChart,
  loadCachedCryptoRates,
  loadCryptoHoldings,
  saveCryptoHoldings,
  type CryptoChartState,
  type CryptoHoldings,
  type CryptoRatesState,
  type CryptoSymbol,
} from '../../lib/crypto';
import { formatRelativeTime } from '../../lib/rates';

interface CryptoToolProps {
  settings: AppSettings;
  onBack: () => void;
}

/**
 * CRYPTO — Live Crypto Rates (Home temporary calculator).
 * Uses CoinGecko Free API with 15-minute caching and offline fallback.
 * Never fabricates live rates or historical chart points.
 */
export function CryptoTool({ settings, onBack }: CryptoToolProps) {
  const isUr = settings.language === 'ur';
  const [cryptoState, setCryptoState] = useState<CryptoRatesState>(() => loadCachedCryptoRates());
  const [chartState, setChartState] = useState<CryptoChartState>(() => loadCachedCryptoChart());
  const [holdings, setHoldings] = useState<CryptoHoldings>(() => loadCryptoHoldings());
  const [editingHoldings, setEditingHoldings] = useState(false);

  // Calculator state
  const [calcAmount, setCalcAmount] = useState('100');
  const [calcFrom, setCalcFrom] = useState<CryptoSymbol>('USDT');
  const [calcTo, setCalcTo] = useState<'PKR' | 'USD'>('PKR');

  const refreshAll = useCallback(async (force = false) => {
    setCryptoState((prev) => ({ ...prev, loading: true }));
    setChartState((prev) => ({ ...prev, loading: true }));
    const [ratesRes, chartRes] = await Promise.all([
      fetchCryptoRates(force),
      fetchUsdtPkrChart7d(force),
    ]);
    setCryptoState(ratesRes);
    setChartState(chartRes);
  }, []);

  useEffect(() => {
    void refreshAll(false);
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshAll(false);
      }
    }, CRYPTO_REFRESH_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [refreshAll]);

  const quotes = cryptoState.quotes;

  const portfolio = useMemo(() => {
    if (!quotes) return { totalPkr: 0, totalUsd: 0, change24h: 0 };
    const btcPkr = holdings.BTC * quotes.BTC.pricePkr;
    const ethPkr = holdings.ETH * quotes.ETH.pricePkr;
    const usdtPkr = holdings.USDT * quotes.USDT.pricePkr;
    const totalPkr = btcPkr + ethPkr + usdtPkr;
    const totalUsd =
      holdings.BTC * quotes.BTC.priceUsd +
      holdings.ETH * quotes.ETH.priceUsd +
      holdings.USDT * quotes.USDT.priceUsd;
    const weightedChange =
      totalPkr > 0
        ? (btcPkr * quotes.BTC.change24hPkr +
            ethPkr * quotes.ETH.change24hPkr +
            usdtPkr * quotes.USDT.change24hPkr) /
          totalPkr
        : quotes.BTC.change24hUsd;
    return { totalPkr, totalUsd, change24h: weightedChange };
  }, [holdings, quotes]);

  const calcResult = useMemo(
    () => convertCryptoAmount(Number(calcAmount) || 0, calcFrom, calcTo, quotes),
    [calcAmount, calcFrom, calcTo, quotes]
  );

  const handleUpdateHolding = (sym: CryptoSymbol, raw: string) => {
    const val = Math.max(0, Number(raw) || 0);
    const next = { ...holdings, [sym]: val };
    setHoldings(next);
    saveCryptoHoldings(next);
  };

  // Responsive SVG chart geometry
  const chartSvg = useMemo(() => {
    const pts = chartState.points;
    if (pts.length < 2) return null;
    const width = 600;
    const height = 180;
    const padX = 12;
    const padY = 18;
    const prices = pts.map((p) => p.pricePkr);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const span = max - min || 1;
    const coords = pts.map((p, idx) => {
      const x = padX + (idx / (pts.length - 1)) * (width - padX * 2);
      const y = height - padY - ((p.pricePkr - min) / span) * (height - padY * 2);
      return { ...p, x, y };
    });
    const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPath = `M ${coords[0].x.toFixed(1)},${height - padY} L ${coords
      .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' L ')} L ${coords[coords.length - 1].x.toFixed(1)},${height - padY} Z`;
    return { width, height, min, max, coords, polyline, areaPath };
  }, [chartState.points]);

  const todayDisplay = new Date().toLocaleDateString(isUr ? 'ur-PK' : 'en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const renderCoinCard = (sym: CryptoSymbol, title: string, extraNote?: string) => {
    const q = quotes?.[sym];
    const change = q ? q.change24hUsd : 0;
    const up = change > 0;
    const down = change < 0;
    return (
      <div key={sym} className="bg-white border border-[#C4E2D2] rounded-2xl p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#171717]">{title}</h3>
            <p className="text-[11px] text-[#777777]">{sym}</p>
          </div>
          {q ? (
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-lg inline-flex items-center gap-0.5 tabular-nums ${
                up
                  ? 'bg-[#E8F5F0] text-[#087A43]'
                  : down
                    ? 'bg-red-50 text-red-600'
                    : 'bg-[#FFF8F0] text-[#777777]'
              }`}
            >
              {up ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : down ? (
                <ArrowDownRight className="w-3.5 h-3.5" />
              ) : null}
              {change > 0 ? '+' : ''}
              {change.toFixed(2)}%
            </span>
          ) : null}
        </div>

        <p className="text-lg font-extrabold text-[#087A43] tabular-nums">
          {q ? `PKR ${q.pricePkr.toLocaleString('en-PK', { maximumFractionDigits: sym === 'USDT' ? 2 : 0 })}` : (isUr ? 'دستیاب نہیں' : 'Unavailable')}
        </p>
        <p className="text-xs font-semibold text-[#777777] tabular-nums">
          {q ? `$${q.priceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: sym === 'USDT' ? 4 : 2 })} USD` : '—'}
        </p>
        {extraNote && <p className="text-[10.5px] text-[#777777] leading-snug">{extraNote}</p>}
      </div>
    );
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
              {isUr ? 'کرپٹو — لائیو ریٹس' : 'CRYPTO — Live Crypto Rates'}
            </h1>
            <p className="text-xs text-[#777777] truncate">
              {todayDisplay}
              {cryptoState.fetchedAt > 0
                ? ` · ${isUr ? 'اپڈیٹ:' : 'Updated:'} ${formatRelativeTime(cryptoState.fetchedAt, settings.language)}`
                : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refreshAll(true)}
          disabled={cryptoState.loading}
          className="min-h-[40px] px-3 rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] text-[#087A43] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${cryptoState.loading ? 'animate-spin' : ''}`} />
          <span>{cryptoState.loading ? (isUr ? 'اپڈیٹ...' : 'Updating...') : (isUr ? 'تازہ کریں' : 'Refresh')}</span>
        </button>
      </div>

      {/* Top Mint Summary Card #E8F5F0 */}
      <section className="rounded-2xl bg-[#E8F5F0] border border-[#C4E2D2] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-white border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
              <Bitcoin className="w-6 h-6" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#087A43]">
                {isUr ? 'کل کرپٹو مالیت' : 'Total Crypto Value'}
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#171717] tabular-nums truncate leading-tight">
                {quotes ? `PKR ${Math.round(portfolio.totalPkr).toLocaleString('en-PK')}` : '—'}
              </p>
            </div>
          </div>

          <div className="text-end shrink-0 space-y-1">
            <span
              className={`text-xs font-bold tabular-nums inline-flex items-center gap-0.5 ${
                portfolio.change24h >= 0 ? 'text-[#087A43]' : 'text-red-600'
              }`}
            >
              {portfolio.change24h >= 0 ? '+' : ''}
              {portfolio.change24h.toFixed(2)}% (24h)
            </span>
            <div>
              <button
                type="button"
                onClick={() => setEditingHoldings((v) => !v)}
                className="text-[11px] font-bold text-[#087A43] underline cursor-pointer"
              >
                {editingHoldings ? (isUr ? 'بند کریں' : 'Done') : (isUr ? 'بیلنس تبدیل' : 'Edit Holdings')}
              </button>
            </div>
          </div>
        </div>

        {/* Thin green progress bar */}
        <div className="w-full h-1.5 rounded-full bg-white/80 overflow-hidden">
          <div
            className="h-full bg-[#087A43] rounded-full transition-all duration-300"
            style={{ width: `${portfolio.totalPkr > 0 ? Math.min(100, Math.max(8, (portfolio.totalUsd / 10000) * 100)) : 4}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(['BTC', 'ETH', 'USDT'] as CryptoSymbol[]).map((sym) => (
            <div key={sym} className="bg-white border border-[#C4E2D2] rounded-xl p-2.5 min-w-0">
              <p className="text-[10.5px] font-semibold text-[#777777]">
                {sym} {isUr ? 'بیلنس' : 'Balance'}
              </p>
              {editingHoldings ? (
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={holdings[sym]}
                  onChange={(e) => handleUpdateHolding(sym, e.target.value)}
                  className="w-full mt-1 px-1.5 py-1 rounded border border-[#C4E2D2] text-xs font-bold tabular-nums"
                />
              ) : (
                <p className="text-xs sm:text-sm font-bold text-[#171717] tabular-nums mt-0.5 truncate">
                  {holdings[sym]}
                </p>
              )}
            </div>
          ))}
        </div>

        <p className="text-[11px] text-[#777777]">
          {cryptoState.sourceName}
          {cryptoState.isStale ? (isUr ? ' · محفوظ شدہ ریٹ' : ' · Cached') : ' · Live'}
        </p>

        {cryptoState.error && (
          <p className="text-xs font-semibold text-[#FF7A00] bg-white border border-[#FF7A00]/30 rounded-xl px-3 py-2">
            {cryptoState.error}
          </p>
        )}
      </section>

      {/* Three Cryptocurrency Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {renderCoinCard('BTC', 'Bitcoin — BTC')}
        {renderCoinCard(
          'USDT',
          'USDT — Tether',
          isUr
            ? 'ذریعہ: CoinGecko مارکیٹ ریفرنس — یہ سرکاری بینک ریٹ یا P2P ریٹ نہیں ہے۔'
            : 'Source: CoinGecko market aggregate estimate — NOT an official bank exchange rate.'
        )}
        {renderCoinCard('ETH', 'Ethereum — ETH')}
      </div>

      {/* Crypto Calculator */}
      <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-3.5">
        <h2 className="text-base font-bold text-[#171717]">
          {isUr ? 'کرپٹو کنورٹر' : 'Convert Crypto'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="crypto-amt" className="block text-xs font-semibold text-[#777777] mb-1">
              {isUr ? 'رقم' : 'Amount'}
            </label>
            <input
              id="crypto-amt"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={calcAmount}
              onChange={(e) => setCalcAmount(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
          </div>
          <div>
            <label htmlFor="crypto-from" className="block text-xs font-semibold text-[#777777] mb-1">
              {isUr ? 'سے' : 'From'}
            </label>
            <select
              id="crypto-from"
              value={calcFrom}
              onChange={(e) => setCalcFrom(e.target.value as CryptoSymbol)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm font-bold bg-white"
            >
              <option value="USDT">USDT</option>
              <option value="BTC">BTC</option>
              <option value="ETH">ETH</option>
            </select>
          </div>
          <div>
            <label htmlFor="crypto-to" className="block text-xs font-semibold text-[#777777] mb-1">
              {isUr ? 'میں' : 'To'}
            </label>
            <select
              id="crypto-to"
              value={calcTo}
              onChange={(e) => setCalcTo(e.target.value as 'PKR' | 'USD')}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm font-bold bg-white"
            >
              <option value="PKR">PKR</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl bg-[#E8F5F0] border border-[#C4E2D2] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#087A43]">
              {isUr ? 'موجودہ شرح' : 'Current Conversion Rate'}
            </p>
            <p className="text-xs text-[#777777] tabular-nums">
              {calcResult.unitRate > 0
                ? `1 ${calcFrom} = ${
                    calcTo === 'PKR'
                      ? `PKR ${calcResult.unitRate.toLocaleString('en-PK', { maximumFractionDigits: 2 })}`
                      : `$${calcResult.unitRate.toLocaleString('en-US', { maximumFractionDigits: 4 })}`
                  }`
                : '—'}
            </p>
          </div>
          <p className="text-2xl font-extrabold text-[#087A43] tabular-nums">
            {quotes
              ? calcTo === 'PKR'
                ? `PKR ${calcResult.result.toLocaleString('en-PK', { maximumFractionDigits: 2 })}`
                : `$${calcResult.result.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : isUr ? 'دستیاب نہیں' : 'Unavailable'}
          </p>
        </div>
      </section>

      {/* 7-Day Line Chart — PKR / USDT */}
      <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#171717]">
              {isUr ? 'گزشتہ 7 دن — PKR / USDT' : 'Last 7 Days — PKR / USDT'}
            </h2>
            <p className="text-[11px] text-[#777777]">
              {chartState.sourceName}
              {chartState.isStale ? ' · Cached' : ''}
            </p>
          </div>
          {chartSvg && (
            <div className="text-[11px] text-[#777777] tabular-nums">
              Low: <strong className="text-[#171717]">{chartSvg.min.toFixed(2)}</strong> · High:{' '}
              <strong className="text-[#087A43]">{chartSvg.max.toFixed(2)}</strong>
            </div>
          )}
        </div>

        {chartSvg ? (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartSvg.width} ${chartSvg.height}`}
              className="w-full h-44 sm:h-52"
              role="img"
              aria-label="Last 7 Days PKR per USDT chart"
            >
              <defs>
                <linearGradient id="usdtChartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#087A43" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#087A43" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path d={chartSvg.areaPath} fill="url(#usdtChartFill)" />
              <polyline
                fill="none"
                stroke="#087A43"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chartSvg.polyline}
              />
              {chartSvg.coords.length > 0 && (
                <>
                  <text x="12" y="12" fontSize="10" fill="#777777">
                    PKR {chartSvg.max.toFixed(2)}
                  </text>
                  <text x="12" y={chartSvg.height - 4} fontSize="10" fill="#777777">
                    {chartSvg.coords[0].dateLabel}
                  </text>
                  <text
                    x={chartSvg.width - 12}
                    y={chartSvg.height - 4}
                    fontSize="10"
                    fill="#777777"
                    textAnchor="end"
                  >
                    {chartSvg.coords[chartSvg.coords.length - 1].dateLabel}
                  </text>
                </>
              )}
            </svg>
          </div>
        ) : (
          <p className="text-xs text-[#777777] py-8 text-center">
            {chartState.loading
              ? isUr ? '7 دن کا تاریخی ڈیٹا لوڈ ہو رہا ہے...' : 'Loading 7-day historical data from CoinGecko...'
              : chartState.error || (isUr ? 'تاریخی چارٹ دستیاب نہیں ہے۔' : 'Historical chart unavailable.')}
          </p>
        )}

        <p className="text-[11px] text-[#777777] flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#087A43] shrink-0 mt-0.5" />
          <span>
            {isUr
              ? 'خودکار اپڈیٹ ہر 15 منٹ بعد ہوتا ہے۔ فرضی قیمتیں یا جعلی تاریخی چارٹ کبھی نہیں دکھائے جاتے۔ ہوم حساب صرف عارضی ہے۔'
              : 'Auto-refreshes every 15 minutes with local caching. No fabricated prices or chart data are ever displayed. Home calculations are temporary.'}
          </span>
        </p>
      </section>
    </div>
  );
}
