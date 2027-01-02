import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Coins, RefreshCw, Save, Trash2 } from 'lucide-react';
import type {
  AppSettings,
  GoldHistoryItem,
  GoldKarat,
  GoldUnit,
  RatesState,
} from '../../../core/types/types';
import { getTranslations } from '../../../core/config/i18n';
import {
  formatMoney,
  generateId,
  gramsToTolaMashaRatti,
  karatMultiplier,
  tolaMashaRattiToGrams,
  TOLA_TO_GRAMS,
  TROY_OUNCE_TO_GRAMS,
} from '../../../services/calculations/accounting';
import { getAllGoldUnitGrams, getCountryConfig, getGoldUnitLabel } from '../../../core/config/countries';
import { formatRelativeTime, getUsdToCurrencyRate } from '../../../services/rates/rates';
import {
  classifySourceName,
  computePriceReportStats,
  formatPktDateTime,
  getClassificationLabel,
  getTodayPktISO,
  loadCachedPriceHistory,
  loadPartitionedGoldHistory,
  syncGoldHistory30d,
  type PartitionedGoldHistory,
} from '../../../services/storage/marketHistory';
import { formatDateDDMMYYYY } from '../../../services/calculations/savingsAccounting';
import { MarketToolDashboard } from '../market/MarketToolDashboard';

type GoldChartSeriesTab = 'spot_xau' | 'local_sarafa' | 'karachi_board';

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
  const [chartTab, setChartTab] = useState<GoldChartSeriesTab>('spot_xau');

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

  // Separated gold history buckets (never mix local Sarafa mirror with international XAU spot)
  const [goldSeries, setGoldSeries] = useState<PartitionedGoldHistory>({
    localSarafaMirror: [],
    localKarachiBoard: [],
    internationalXauSpot: [],
    derivedKarat: [],
    unclassified: [],
  });
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  useEffect(() => {
    onRefreshRates(false);
  }, [onRefreshRates]);

  const sarafa24 = rates.goldSarafa24kPkrPerTola ?? null;
  const sarafa22 = rates.goldSarafa22kPkrPerTola ?? null;
  const karachiBoard24 = rates.goldKarachiBoard24kPerTola ?? null;
  const worldSpotXau = rates.goldSpotUsdPerOz ?? null;
  const fxToCurrency = getUsdToCurrencyRate(rates, currency);
  const usdEntry = rates.usdToPkr ?? null;
  const usdClassLabel = usdEntry
    ? getClassificationLabel(classifySourceName(usdEntry.sourceName, usdEntry.sourceUrl), settings.language)
    : t.unavailable;

  const isPkr = currency === 'PKR';
  const hasPkrSarafa = Boolean(isPkr && sarafa24 && sarafa24.value > 0);
  const hasIntlSpot = Boolean(!isPkr && worldSpotXau && worldSpotXau.value > 0 && fxToCurrency > 0);

  let rate24kPerGram = 0;
  let sourceLabel = t.unavailable;
  let isStale = false;
  let effectiveDateText: string | undefined;
  let retrievedText: string | undefined;
  const goldClass = hasPkrSarafa && sarafa24
    ? classifySourceName(sarafa24.sourceName, sarafa24.sourceUrl)
    : hasIntlSpot && worldSpotXau
      ? worldSpotXau.sourceClassification === 'international_spot'
        ? 'international_spot'
        : classifySourceName(worldSpotXau.sourceName, worldSpotXau.sourceUrl)
      : 'unavailable';
  const goldClassLabel = getClassificationLabel(goldClass, settings.language);

  if (hasPkrSarafa && sarafa24) {
    rate24kPerGram = sarafa24.value / TOLA_TO_GRAMS;
    sourceLabel = sarafa24.sourceName || 'Sarafa / Bullion Mirror (Unverified Source)';
    isStale = Boolean(sarafa24.isStale);
    effectiveDateText = sarafa24.sourceUpdatedAt
      ? formatDateDDMMYYYY(sarafa24.sourceUpdatedAt)
      : isUr ? 'نامعلوم' : 'Not provided';
    retrievedText = `${formatPktDateTime(sarafa24.fetchedAt, settings.language)} (${formatRelativeTime(sarafa24.fetchedAt, settings.language)})`;
  } else if (hasIntlSpot && worldSpotXau) {
    rate24kPerGram = (worldSpotXau.value / TROY_OUNCE_TO_GRAMS) * fxToCurrency;
    const fxSourceSuffix =
      currency !== 'USD' && rates.fxMidMarketMeta?.sourceName
        ? ` + ${rates.fxMidMarketMeta.sourceName}`
        : '';
    sourceLabel = `${worldSpotXau.sourceName || 'Intl. Spot XAU (USD/oz)'}${fxSourceSuffix}`;
    isStale = Boolean(
      worldSpotXau.isStale || (currency !== 'USD' && rates.fxMidMarketMeta?.isStale)
    );
    effectiveDateText = worldSpotXau.sourceUpdatedAt
      ? formatDateDDMMYYYY(worldSpotXau.sourceUpdatedAt)
      : isUr ? 'نامعلوم' : 'Not provided';
    retrievedText = `${formatPktDateTime(worldSpotXau.fetchedAt, settings.language)} (${formatRelativeTime(worldSpotXau.fetchedAt, settings.language)})`;
  }

  // Hero unit follows country default (PK: Tola; others: country default unit)
  const heroUnit: GoldUnit = countryCfg.defaultGoldUnit;
  const heroUnitGrams = getAllGoldUnitGrams(heroUnit);
  const activeHeroPrice =
    hasPkrSarafa && sarafa24 && heroUnit === 'tola'
      ? sarafa24.value
      : rate24kPerGram * heroUnitGrams;

  const liveUnitPrice24kForHistory =
    currency === 'PKR' && sarafa24 && sarafa24.value > 0 ? sarafa24.value : 0;

  const syncHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const extraGoldSnapshots =
        currency === 'PKR' && karachiBoard24 && karachiBoard24.value > 0
          ? [
              {
                value: karachiBoard24.value,
                date: karachiBoard24.sourceUpdatedAt,
                sourceName: karachiBoard24.sourceName || 'Karachi Sarafa Board (Mirror)',
                sourceUrl: karachiBoard24.sourceUrl,
              },
            ]
          : [];
      const result = await syncGoldHistory30d(
        assetKey,
        liveUnitPrice24kForHistory > 0 && sarafa24
          ? {
              value: liveUnitPrice24kForHistory,
              date: sarafa24.sourceUpdatedAt,
              sourceName: sarafa24.sourceName || 'Sarafa / APGJSA-attributed Mirror',
              sourceUrl: sarafa24.sourceUrl,
            }
          : undefined,
        extraGoldSnapshots
      );
      setGoldSeries(result.goldSeries);
      setHistoryError(result.error);
    } finally {
      setHistoryLoading(false);
    }
  }, [assetKey, currency, karachiBoard24, liveUnitPrice24kForHistory, sarafa24]);

  useEffect(() => {
    let active = true;
    loadCachedPriceHistory(assetKey).then((cached) => {
      if (active) {
        setGoldSeries(loadPartitionedGoldHistory(assetKey, cached));
      }
    });
    void syncHistory();
    return () => {
      active = false;
    };
  }, [assetKey, syncHistory]);

  // Previous available price for Daily Reference MUST come from the same local Sarafa category (never XAU spot!)
  const localStats = useMemo(
    () => computePriceReportStats(goldSeries.localSarafaMirror),
    [goldSeries.localSarafaMirror]
  );

  const activeChartRecords = useMemo(() => {
    if (currency !== 'PKR') return goldSeries.internationalXauSpot;
    if (chartTab === 'local_sarafa') return goldSeries.localSarafaMirror;
    if (chartTab === 'karachi_board') return goldSeries.localKarachiBoard;
    return goldSeries.internationalXauSpot;
  }, [chartTab, currency, goldSeries]);

  const activeChartTitle = useMemo(() => {
    if (currency !== 'PKR') {
      return isUr ? 'عالمی اسپاٹ گولڈ (XAU · USD/گرام)' : 'International Gold Spot (XAU · USD/g)';
    }
    if (chartTab === 'local_sarafa') {
      return isUr ? 'پاکستان مقامی صرافہ / APGJSA مرر' : 'PK Local Sarafa / APGJSA Mirror (24K / Tola)';
    }
    if (chartTab === 'karachi_board') {
      return isUr ? 'کراچی صرافہ بورڈ (24K / تولہ)' : 'Karachi Sarafa Board (24K / Tola)';
    }
    return isUr
      ? 'عالمی اسپاٹ XAU (مقامی صرافہ نہیں)'
      : 'Intl. Spot XAU (PKR / Tola equiv. — NOT Local Sarafa)';
  }, [chartTab, currency, isUr]);

  const activeSeriesDescription = useMemo(() => {
    if (chartTab === 'spot_xau' || currency !== 'PKR') {
      return isUr
        ? 'یہ عالمی XAU اسپاٹ ریفرنس سیریز ہے — پاکستان کی مقامی صرافہ مارکیٹ کے نرخ الگ ہوتے ہیں۔'
        : 'International XAU spot reference converted via FX — separate from Pakistan local Sarafa announced rates.';
    }
    if (chartTab === 'karachi_board') {
      return isUr
        ? 'کراچی صرافہ بورڈ کی الگ ہسٹری۔ اگر دستیاب نہ ہو تو فرضی ڈیٹا نہیں دکھایا جاتا۔'
        : 'Separate Karachi Sarafa Board history. Missing historical records are never fabricated.';
    }
    return isUr
      ? 'پرائیویٹ مرر سے حاصل کردہ مقامی صرافہ / APGJSA سے منسوب تاریخ۔'
      : 'Local Sarafa / APGJSA-attributed mirror snapshots (not directly verified official APGJSA archive).';
  }, [chartTab, currency, isUr]);

  const karatRatePerGram = rate24kPerGram * karatMultiplier(karat);
  const isSelectedKaratDerived =
    karat !== 24 && !(isPkr && karat === 22 && sarafa22 && sarafa22.value > 0);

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
      date: getTodayPktISO(),
      mode,
      karat,
      weightGrams,
      weightLabel,
      ratePerGram: karatRatePerGram,
      estimatedValue,
      currency,
      rateSourceLabel: isPkr
        ? sarafa24?.sourceName
          ? `${sarafa24.sourceName} (${goldClassLabel}${isSelectedKaratDerived ? ', Derived' : ''})`
          : 'Sarafa Mirror'
        : `${sourceLabel} (${goldClassLabel}${isSelectedKaratDerived ? ', Derived' : ''})`,
      city: isPK ? settings.goldRateCity : settings.city,
      createdAt: Date.now(),
    });
  };

  const unitCards = useMemo(() => {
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
              {countryCfg.nameEn} · {goldClassLabel} · {supportedUnits.map((u) => getGoldUnitLabel(u, settings.language)).join(' / ')}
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
        referenceLabel={`24K ${t.toolGold} (${currency === 'PKR' ? 'Local Sarafa' : 'Intl. Reference'})`}
        currentPriceText={activeHeroPrice > 0 ? formatMoney(activeHeroPrice, currency) : t.unavailable}
        previousPriceText={
          currency === 'PKR' && localStats.previous
            ? formatMoney(localStats.previous.price, 'PKR')
            : '—'
        }
        previousDateText={
          currency === 'PKR' && localStats.previous
            ? formatDateDDMMYYYY(localStats.previous.date)
            : null
        }
        unitLabel={`24K · ${currency} / ${getGoldUnitLabel(heroUnit, settings.language)} (${heroUnitGrams.toFixed(2)}g)`}
        rateTypeBadge={
          activeHeroPrice <= 0
            ? t.unavailable
            : isStale
              ? t.cachedStaleWarning
              : goldClass === 'official'
                ? 'Official'
                : t.liveRateBadge
        }
        classificationLabel={goldClassLabel}
        sourceName={sourceLabel}
        effectiveDateText={effectiveDateText}
        todayDateText={`${formatDateDDMMYYYY(getTodayPktISO())} PKT`}
        lastUpdatedText={retrievedText}
        isStale={isStale}
        disclaimer={
          goldClass === 'private_mirror'
            ? isUr
              ? 'نوٹ: یہ ریٹ پرائیویٹ مرر سے حاصل ہوا ہے، براہِ راست سرکاری APGJSA اعلان نہیں۔ 22K/21K/18K کی قدریں 24K سے محسوب کی گئی ہیں (جہاں الگ رپورٹ نہ ہو)۔'
              : 'Third-party mirror source — not a directly verified official APGJSA publication. 22K/21K/18K values are derived from 24K unless separately reported.'
            : t.goldLocalDisclaimer
        }
        errorText={null}
        referenceExtra={
          (sarafa24 && sarafa24.value > 0 && currency === 'PKR') || (worldSpotXau && worldSpotXau.value > 0) ? (
            <div className="border-t border-[#E8F5EC] pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#777777] tabular-nums">
              {sarafa24 && sarafa24.value > 0 && currency === 'PKR' && (
                <>
                  <span>
                    22K / Tola ({sarafa22 && sarafa22.value > 0 ? 'Reported' : 'Derived'}):{' '}
                    <strong className="text-[#171717]">
                      {formatMoney(
                        sarafa22 && sarafa22.value > 0 ? sarafa22.value : sarafa24.value * (22 / 24),
                        'PKR'
                      )}
                    </strong>
                  </span>
                  {karachiBoard24 && karachiBoard24.value > 0 && (
                    <span>
                      Karachi Board 24K:{' '}
                      <strong className="text-[#0B7A43]">
                        {formatMoney(karachiBoard24.value, 'PKR')}
                      </strong>
                    </span>
                  )}
                  {fxToCurrency > 0 && (
                    <span>
                      USD/PKR ({usdClassLabel}): <strong className="text-[#171717]">{fxToCurrency.toFixed(2)}</strong>
                    </span>
                  )}
                  <span>
                    1g 24K (Derived):{' '}
                    <strong className="text-[#171717]">
                      {rate24kPerGram > 0 ? formatMoney(rate24kPerGram, currency) : '—'}
                    </strong>
                  </span>
                </>
              )}
              {worldSpotXau && worldSpotXau.value > 0 && (
                <>
                  <span>
                    Intl. XAU Spot (USD/oz):{' '}
                    <strong className="text-[#171717]">
                      ${worldSpotXau.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </strong>
                  </span>
                  {!isPkr && currency !== 'USD' && fxToCurrency > 0 && (
                    <span>
                      USD/{currency}: <strong className="text-[#171717]">{fxToCurrency.toFixed(4)}</strong>
                    </span>
                  )}
                  {!isPkr && rate24kPerGram > 0 && (
                    <span>
                      1g 24K (Derived):{' '}
                      <strong className="text-[#171717]">{formatMoney(rate24kPerGram, currency)}</strong>
                    </span>
                  )}
                </>
              )}
            </div>
          ) : null
        }
        analyticsTitle={activeChartTitle}
        seriesDescription={activeSeriesDescription}
        seriesControlSlot={
          currency === 'PKR' ? (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#E8F5EC] rounded-xl text-[11px]">
                <button
                  type="button"
                  onClick={() => setChartTab('spot_xau')}
                  className={`py-1.5 px-2 rounded-lg font-bold transition-colors cursor-pointer truncate ${
                    chartTab === 'spot_xau' ? 'bg-white text-[#0B7A43] shadow-sm' : 'text-[#525252]'
                  }`}
                >
                  {isUr ? 'عالمی XAU اسپاٹ' : 'Intl. XAU Spot'}
                </button>
                <button
                  type="button"
                  onClick={() => setChartTab('local_sarafa')}
                  className={`py-1.5 px-2 rounded-lg font-bold transition-colors cursor-pointer truncate ${
                    chartTab === 'local_sarafa' ? 'bg-white text-[#0B7A43] shadow-sm' : 'text-[#525252]'
                  }`}
                >
                  {isUr ? 'صرافہ مرر' : 'PK Sarafa Mirror'}
                </button>
                <button
                  type="button"
                  onClick={() => setChartTab('karachi_board')}
                  className={`py-1.5 px-2 rounded-lg font-bold transition-colors cursor-pointer truncate ${
                    chartTab === 'karachi_board' ? 'bg-white text-[#0B7A43] shadow-sm' : 'text-[#525252]'
                  }`}
                >
                  {isUr ? 'کراچی بورڈ' : 'Karachi Board'}
                </button>
              </div>
              {goldSeries.unclassified.length > 0 && (
                <p className="text-[10.5px] text-[#92400E] px-1">
                  {isUr
                    ? `${goldSeries.unclassified.length} پرانے غیر درجہ بند ریکارڈز محفوظ ہیں اور اس چارٹ میں شامل نہیں کیے گئے۔`
                    : `${goldSeries.unclassified.length} legacy unclassified record(s) are preserved in storage and excluded from separated charts.`}
                </p>
              )}
            </div>
          ) : null
        }
        records={activeChartRecords}
        historyLoading={historyLoading}
        historyError={historyError}
        formatPrice={(p) => formatMoney(p, currency === 'PKR' ? 'PKR' : 'USD')}
        formatDelta={(d) => formatMoney(Math.abs(d), currency === 'PKR' ? 'PKR' : 'USD')}
        onSyncHistory={() => void syncHistory()}
        incompleteHistoryNote={
          chartTab !== 'spot_xau'
            ? isUr
              ? 'مقامی صرافہ / کراچی بورڈ کی ماضی کی مکمل سیریز کسی تصدیق شدہ مفت API پر دستیاب نہیں — صرف حقیقی محفوظ ریکارڈز دکھائے جاتے ہیں۔'
              : 'Historical Pakistan local Sarafa / Karachi Board archives are not provided by a verified free API — only real collected snapshots are shown.'
            : undefined
        }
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
                    <p className="text-[11px] font-semibold text-[#777777] mb-1">
                      {isUr ? 'محفوظ ریکارڈ کا شہر' : 'Saved Log City Label'}
                    </p>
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
                    <p className="text-[10px] text-[#777777] mt-1">
                      {isUr
                        ? 'صرف محفوظ حساب کے لیے — لائیو سونا ریٹ قومی مرر کے مطابق ہے۔'
                        : 'Tags saved history only — live rate follows national Sarafa mirror.'}
                    </p>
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
                    <p className="text-[10px] text-[#777777] tabular-nums">
                      {card.grams.toFixed(2)} g
                      {(isSelectedKaratDerived || (isPK && card.unit === 'gram')) && (
                        <span className="ms-1 text-[#C25E00] font-medium">
                          ({isUr ? 'مشتق' : 'Derived'})
                        </span>
                      )}
                    </p>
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
