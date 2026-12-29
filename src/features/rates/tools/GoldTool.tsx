import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Coins, RefreshCw, Save, Trash2 } from 'lucide-react';
import type {
  AppSettings,
  GoldHistoryItem,
  GoldKarat,
  GoldUnit,
  PriceHistoryRecord,
  RatesState,
} from '../../../core/types/types';
import { getTranslations } from '../../../core/config/i18n';
import {
  formatMoney,
  generateId,
  getTodayISO,
  gramsToTolaMashaRatti,
  karatMultiplier,
  tolaMashaRattiToGrams,
  TOLA_TO_GRAMS,
  TROY_OUNCE_TO_GRAMS,
} from '../../../services/calculations/accounting';
import { getAllGoldUnitGrams, getCountryConfig, getGoldUnitLabel } from '../../../core/config/countries';
import { formatRelativeTime, getUsdToCurrencyRate } from '../../../services/rates/rates';
import {
  computePriceReportStats,
  loadCachedPriceHistory,
  syncGoldHistory30d,
} from '../../../services/storage/marketHistory';
import { formatDateDDMMYYYY } from '../../../services/calculations/savingsAccounting';
import { MarketToolDashboard } from '../market/MarketToolDashboard';

interface GoldToolProps {
  settings: AppSettings;
  rates: RatesState;
  goldHistory: GoldHistoryItem[];
  onBack: () => void;
  onRefreshRates: (force?: boolean) => void;
  onSaveGoldHistory: (item: GoldHistoryItem) => void;
  onDeleteGoldHistory: (id: string) => void;
  onLogGoldTransaction: (defaultType: 'expense' | 'savings' | 'income', category: string) => void;
  onChangeGoldCity: (city: string) => void;
  onChangeGoldUnit?: (unit: GoldUnit) => void;
}

export function GoldTool({
  settings,
  rates,
  goldHistory,
  onBack,
  onRefreshRates,
  onSaveGoldHistory,
  onDeleteGoldHistory,
  onLogGoldTransaction,
  onChangeGoldCity,
  onChangeGoldUnit,
}: GoldToolProps) {
  const t = getTranslations(settings.language);
  const isUr = settings.language === 'ur';
  const countryCfg = getCountryConfig(settings.country);
  const isPK = settings.country === 'PK';
  const currency = settings.currency;
  const assetKey = currency === 'PKR' ? 'gold_pkr_tola' : 'gold_usd_gram';

  const supportedKarats = countryCfg.goldKarats;
  const supportedUnits = countryCfg.goldUnits;
  const hasTmr =
    supportedUnits.includes('tola') &&
    supportedUnits.includes('masha') &&
    supportedUnits.includes('ratti');

  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  const [karat, setKarat] = useState<GoldKarat>(supportedKarats[0] ?? 24);
  const [selectedUnit, setSelectedUnit] = useState<GoldUnit>(
    settings.preferredGoldUnit && supportedUnits.includes(settings.preferredGoldUnit)
      ? settings.preferredGoldUnit
      : countryCfg.defaultGoldUnit
  );
  const [quantityInput, setQuantityInput] = useState('1');
  const [tola, setTola] = useState('1');
  const [masha, setMasha] = useState('0');
  const [ratti, setRatti] = useState('0');

  // Re-align karat & unit automatically when country changes
  useEffect(() => {
    if (!supportedKarats.includes(karat)) {
      setKarat(supportedKarats[0] ?? 24);
    }
    const nextUnit =
      settings.preferredGoldUnit && supportedUnits.includes(settings.preferredGoldUnit)
        ? settings.preferredGoldUnit
        : countryCfg.defaultGoldUnit;
    setSelectedUnit(nextUnit);
  }, [settings.country, settings.preferredGoldUnit, supportedKarats, supportedUnits, countryCfg.defaultGoldUnit, karat]);

  // Historical 30-day state
  const [historyRecords, setHistoryRecords] = useState<PriceHistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  useEffect(() => {
    onRefreshRates(false);
  }, [onRefreshRates]);

  // Strictly official APGJSA announced 24K rate per tola (never calculated from world spot price)
  const sarafa24 = rates.goldSarafa24kPkrPerTola ?? null;
  const sarafa22 = rates.goldSarafa22kPkrPerTola ?? null;
  const fxToCurrency = getUsdToCurrencyRate(rates, currency);
  let rate24kPerGram = 0;
  let sourceLabel = t.unavailable;
  let isStale = false;
  let lastUpdatedText = '';

  if (sarafa24 && sarafa24.value > 0 && currency === 'PKR') {
    rate24kPerGram = sarafa24.value / TOLA_TO_GRAMS;
    sourceLabel = sarafa24.sourceName || 'All Pakistan Gems and Jewellers Sarafa Association';
    isStale = Boolean(sarafa24.isStale);
    lastUpdatedText = sarafa24.sourceUpdatedAt
      ? formatDateDDMMYYYY(sarafa24.sourceUpdatedAt)
      : formatRelativeTime(sarafa24.fetchedAt, settings.language);
  }

  // Hero unit follows country default (PK: Tola; others: country default unit)
  const heroUnit: GoldUnit = countryCfg.defaultGoldUnit;
  const heroUnitGrams = getAllGoldUnitGrams(heroUnit);
  const activeHeroPrice =
    sarafa24 && sarafa24.value > 0 && currency === 'PKR' && heroUnit === 'tola'
      ? sarafa24.value
      : rate24kPerGram * heroUnitGrams;

  const liveUnitPrice24kForHistory =
    currency === 'PKR' && sarafa24 && sarafa24.value > 0 ? sarafa24.value : 0;

  const syncHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const result = await syncGoldHistory30d(
        assetKey,
        liveUnitPrice24kForHistory > 0
          ? {
              value: liveUnitPrice24kForHistory,
              sourceName: 'All Pakistan Gems and Jewellers Sarafa Association',
            }
          : undefined
      );
      setHistoryRecords(result.records);
      setHistoryError(result.error);
    } finally {
      setHistoryLoading(false);
    }
  }, [assetKey, liveUnitPrice24kForHistory]);

  useEffect(() => {
    let active = true;
    loadCachedPriceHistory(assetKey).then((cached) => {
      if (active && cached.length > 0) setHistoryRecords(cached);
    });
    void syncHistory();
    return () => {
      active = false;
    };
  }, [assetKey, syncHistory]);

  const dailyStats = useMemo(() => computePriceReportStats(historyRecords), [historyRecords]);
  const karatRatePerGram = rate24kPerGram * karatMultiplier(karat);

  const useTraditionalTmr = hasTmr && selectedUnit === 'tola';
  const weightGrams = useTraditionalTmr
    ? tolaMashaRattiToGrams(Number(tola), Number(masha), Number(ratti))
    : Math.max(0, Number(quantityInput) || 0) * getAllGoldUnitGrams(selectedUnit);

  const estimatedValue = weightGrams * karatRatePerGram;
  const convertedTraditional = gramsToTolaMashaRatti(weightGrams);

  const handleSelectUnit = (u: GoldUnit) => {
    setSelectedUnit(u);
    onChangeGoldUnit?.(u);
  };

  const handleSaveCalculation = () => {
    if (estimatedValue <= 0 || weightGrams <= 0) return;
    const weightLabel = useTraditionalTmr
      ? `${Number(tola) || 0} ${t.goldTola}, ${Number(masha) || 0} ${t.goldMasha}, ${Number(ratti) || 0} ${t.goldRatti}`
      : `${Number(quantityInput) || 0} ${getGoldUnitLabel(selectedUnit, settings.language)} (${weightGrams.toFixed(2)} g)`;
    onSaveGoldHistory({
      id: generateId('gold'),
      date: getTodayISO(),
      mode,
      karat,
      weightGrams,
      weightLabel,
      ratePerGram: karatRatePerGram,
      estimatedValue,
      currency,
      rateSourceLabel: 'APGJSA Sarafa',
      city: isPK ? settings.goldRateCity : settings.city,
      createdAt: Date.now(),
    });
  };

  const unitCards = useMemo(() => {
    // Always display every unit appropriate to the selected country
    return supportedUnits.map((u) => ({
      unit: u,
      label: getGoldUnitLabel(u, settings.language),
      grams: getAllGoldUnitGrams(u),
      price: karatRatePerGram * getAllGoldUnitGrams(u),
    }));
  }, [supportedUnits, settings.language, karatRatePerGram]);

  return (
    <div className="space-y-4">
      {/* Header */}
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
            <h1 className="text-xl font-bold text-[#171717] truncate">
              {countryCfg.flag} {t.goldTitle}
            </h1>
            <p className="text-xs text-[#777777] truncate">
              {countryCfg.nameEn} · {supportedUnits.map((u) => getGoldUnitLabel(u, settings.language)).join(' / ')}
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
          <span className="hidden sm:inline">{t.refreshRates}</span>
        </button>
      </div>

      <MarketToolDashboard
        icon={Coins}
        lang={settings.language}
        referenceLabel={`24K ${t.toolGold} (${t.liveRateBadge})`}
        currentPriceText={activeHeroPrice > 0 ? formatMoney(activeHeroPrice, currency) : t.unavailable}
        previousPriceText={
          dailyStats.previous
            ? formatMoney(dailyStats.previous.price, currency === 'PKR' ? 'PKR' : 'USD')
            : '—'
        }
        previousDateText={dailyStats.previous ? formatDateDDMMYYYY(dailyStats.previous.date) : null}
        unitLabel={`24K · ${currency} / ${getGoldUnitLabel(heroUnit, settings.language)} (${heroUnitGrams.toFixed(2)}g)`}
        rateTypeBadge={isStale ? t.cachedStaleWarning : t.liveRateBadge}
        sourceName={sourceLabel}
        todayDateText={formatDateDDMMYYYY(getTodayISO())}
        lastUpdatedText={lastUpdatedText}
        isStale={isStale}
        disclaimer={t.goldLocalDisclaimer}
        errorText={null}
        referenceExtra={
          sarafa24 && sarafa24.value > 0 && currency === 'PKR' ? (
            <div className="border-t border-[#E8F5EC] pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#777777] tabular-nums">
              {sarafa22 && sarafa22.value > 0 && (
                <span>
                  22K / Tola: <strong className="text-[#171717]">{formatMoney(sarafa22.value, 'PKR')}</strong>
                </span>
              )}
              {fxToCurrency > 0 && (
                <span>
                  SBP USD/PKR: <strong className="text-[#171717]">{fxToCurrency.toFixed(2)}</strong>
                </span>
              )}
              <span>
                1g 24K:{' '}
                <strong className="text-[#171717]">
                  {rate24kPerGram > 0 ? formatMoney(rate24kPerGram, currency) : '—'}
                </strong>
              </span>
            </div>
          ) : null
        }
        analyticsTitle={currency === 'PKR' ? '24K Gold (PKR / Tola)' : '24K Gold'}
        records={historyRecords}
        historyLoading={historyLoading}
        historyError={historyError}
        formatPrice={(p) => formatMoney(p, currency === 'PKR' ? 'PKR' : 'USD')}
        formatDelta={(d) => formatMoney(Math.abs(d), currency === 'PKR' ? 'PKR' : 'USD')}
        onSyncHistory={() => void syncHistory()}
        calculatorSlot={
          <div className="space-y-4">
            {/* Country-Specific Karats & Weight Unit Rates */}
            <section className="card-surface p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-[#777777] mb-1">{t.goldKarat}</p>
                  <div className="flex items-center flex-wrap gap-1 p-1 bg-[#E8F5EC] rounded-xl">
                    {supportedKarats.map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setKarat(k)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                          karat === k
                            ? 'bg-[#0B7A43] text-white'
                            : 'text-[#0B7A43] hover:bg-white/60'
                        }`}
                      >
                        {k}K
                      </button>
                    ))}
                  </div>
                </div>

                {isPK && (
                  <div>
                    <p className="text-[11px] font-semibold text-[#777777] mb-1">{t.city}</p>
                    <div className="flex items-center gap-1 p-1 bg-[#E8F5EC] rounded-xl">
                      {(['Karachi', 'Lahore'] as const).map((city) => (
                        <button
                          key={city}
                          type="button"
                          onClick={() => onChangeGoldCity(city)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            settings.goldRateCity === city
                              ? 'bg-white text-[#0B7A43] shadow-sm'
                              : 'text-[#777777] hover:text-[#171717]'
                          }`}
                        >
                          {city === 'Karachi' ? (isUr ? 'کراچی' : 'Karachi') : isUr ? 'لاہور' : 'Lahore'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className={`grid gap-2 ${unitCards.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
                {unitCards.map((card) => (
                  <button
                    key={card.unit}
                    type="button"
                    onClick={() => handleSelectUnit(card.unit)}
                    className={`rounded-xl border p-2.5 text-start min-w-0 transition-colors cursor-pointer ${
                      selectedUnit === card.unit
                        ? 'bg-[#E8F5EC] border-[#0B7A43]'
                        : 'bg-[#FFF8F0] border-[#C4E2D2] hover:border-[#0B7A43]'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-[#0B7A43] truncate">
                      {karat}K / {card.label}
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-[#171717] tabular-nums mt-0.5 truncate">
                      {rate24kPerGram > 0 ? formatMoney(card.price, currency) : t.unavailable}
                    </p>
                    <p className="text-[10px] text-[#777777] tabular-nums">{card.grams.toFixed(2)} g</p>
                  </button>
                ))}
              </div>
            </section>

            {/* Existing Gold Buy/Sell Calculator Card */}
            <div className="card-surface p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 bg-[#E8F5EC] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setMode('buy')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      mode === 'buy' ? 'bg-white text-[#0B7A43] shadow-sm' : 'text-[#777777]'
                    }`}
                  >
                    {t.goldBuy}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('sell')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                      mode === 'sell' ? 'bg-white text-[#0B7A43] shadow-sm' : 'text-[#777777]'
                    }`}
                  >
                    {t.goldSell}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-[11px] font-semibold text-[#777777]" htmlFor="gold-unit-select">
                    {t.goldUnitLabel}:
                  </label>
                  <select
                    id="gold-unit-select"
                    value={selectedUnit}
                    onChange={(e) => handleSelectUnit(e.target.value as GoldUnit)}
                    className="min-h-[36px] px-2.5 rounded-xl border border-[#C4E2D2] bg-white text-xs font-bold text-[#0B7A43]"
                  >
                    {supportedUnits.map((u) => (
                      <option key={u} value={u}>
                        {getGoldUnitLabel(u, settings.language)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {useTraditionalTmr ? (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#777777] mb-1">{t.goldTola}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={tola}
                      onChange={(e) => setTola(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B7A43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#777777] mb-1">{t.goldMasha}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={masha}
                      onChange={(e) => setMasha(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B7A43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#777777] mb-1">{t.goldRatti}</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={ratti}
                      onChange={(e) => setRatti(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B7A43]"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-[#777777] mb-1">
                    {getGoldUnitLabel(selectedUnit, settings.language)}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={quantityInput}
                    onChange={(e) => setQuantityInput(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B7A43]"
                  />
                </div>
              )}

              <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#0B7A43]">
                    {t.goldEstimatedValue} · {karat}K · {mode === 'buy' ? t.goldBuy : t.goldSell}
                  </p>
                  <p className="text-xs text-[#777777] tabular-nums mt-0.5">
                    {weightGrams.toFixed(3)} g
                    {supportedUnits.includes('tola') && (
                      <>
                        {' '}
                        ({convertedTraditional.tola} {t.goldTola}, {convertedTraditional.masha} {t.goldMasha},{' '}
                        {convertedTraditional.ratti} {t.goldRatti})
                      </>
                    )}
                  </p>
                </div>
                <p className="text-2xl font-bold text-[#0B7A43] tabular-nums">
                  {rate24kPerGram > 0 ? formatMoney(estimatedValue, currency) : t.unavailable}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveCalculation}
                  disabled={estimatedValue <= 0}
                  className="flex-1 min-w-[160px] min-h-[44px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{t.goldSaveCalculation}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onLogGoldTransaction(
                      mode === 'buy' ? 'savings' : 'income',
                      mode === 'buy' ? 'Gold Savings' : 'Gold Sale'
                    )
                  }
                  className="flex-1 min-w-[160px] min-h-[44px] rounded-xl bg-[#0B7A43] hover:bg-[#086B3C] text-white text-sm font-bold cursor-pointer"
                >
                  {t.addTransaction}
                </button>
              </div>
            </div>
          </div>
        }
        afterHistorySlot={
          <div className="card-surface p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#171717]">{t.goldSavedHistory}</h2>
            {goldHistory.length === 0 ? (
              <p className="text-xs text-[#777777] py-3">{t.noTransactions}</p>
            ) : (
              <div className="divide-y divide-[#E8F5EC]">
                {goldHistory.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#171717]">
                        {item.karat}K · {item.mode === 'buy' ? t.goldBuy : t.goldSell} · {item.weightLabel}
                      </p>
                      <p className="text-xs text-[#777777] mt-0.5 tabular-nums">
                        {formatDateDDMMYYYY(item.date)} · {item.city} · {item.rateSourceLabel}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold text-[#0B7A43] tabular-nums">
                        {formatMoney(item.estimatedValue, item.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteGoldHistory(item.id)}
                        className="min-h-[36px] min-w-[36px] rounded-lg text-[#777777] hover:bg-red-50 hover:text-red-600 flex items-center justify-center cursor-pointer"
                        aria-label={t.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        }
      />
    </div>
  );
}
