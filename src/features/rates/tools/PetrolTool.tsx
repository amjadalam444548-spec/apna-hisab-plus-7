import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, ExternalLink, FileText, Fuel, RefreshCw, Save, Trash2 } from 'lucide-react';
import type { AppSettings, FuelLog, PriceHistoryRecord, RatesState } from '../../../core/types/types';
import { getTranslations } from '../../../core/config/i18n';
import { getCountryConfig } from '../../../core/config/countries';
import { formatMoney, generateId, getTodayISO } from '../../../services/calculations/accounting';
import { formatRelativeTime, getOgraPdfUrl } from '../../../services/rates/rates';
import {
  classifySourceName,
  computePriceReportStats,
  formatPktDateTime,
  getClassificationLabel,
  getTodayPktISO,
  loadCachedPriceHistory,
  syncPakistanPetrolHistory,
} from '../../../services/storage/marketHistory';
import { formatDateDDMMYYYY } from '../../../services/calculations/savingsAccounting';
import { MarketToolDashboard } from '../market/MarketToolDashboard';

interface PetrolToolProps {
  settings: AppSettings;
  rates: RatesState;
  fuelLogs: FuelLog[];
  onBack: () => void;
  onRefreshRates: (force?: boolean) => void;
  onSaveFuelLog: (log: FuelLog, alsoAddExpense: boolean) => void;
  onDeleteFuelLog: (id: string) => void;
}

export function PetrolTool({
  settings,
  rates,
  fuelLogs,
  onBack,
  onRefreshRates,
  onSaveFuelLog,
  onDeleteFuelLog,
}: PetrolToolProps) {
  const t = getTranslations(settings.language);
  const isUr = settings.language === 'ur';
  const countryCfg = getCountryConfig(settings.country);
  const isPK = countryCfg.hasLiveFuelApi;
  const unit: 'litre' | 'gallon' = countryCfg.fuelUnit;
  const unitLabel = unit === 'litre' ? t.petrolLitres : t.petrolGallons;

  // Strictly live API-based official OGRA rate for Pakistan (no manual daily entry)
  const liveOgra = isPK ? rates.petrolPkr : null;
  const pricePerUnit = liveOgra?.value ?? 0;

  const [calcMode, setCalcMode] = useState<'units' | 'amount'>('units');
  const [unitsInput, setUnitsInput] = useState('1');
  const [amountInput, setAmountInput] = useState('2000');
  const [notes, setNotes] = useState('');
  const [logToLedger, setLogToLedger] = useState(true);

  // Historical OGRA petrol records
  const [historyRecords, setHistoryRecords] = useState<PriceHistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Automatic refresh when opening the tool (respects cooldown guard)
  useEffect(() => {
    if (isPK) onRefreshRates(false);
  }, [isPK, onRefreshRates]);

  const syncHistory = useCallback(async () => {
    if (!isPK) return;
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const result = await syncPakistanPetrolHistory(
        liveOgra
          ? {
              value: liveOgra.value,
              effectiveDate: liveOgra.sourceUpdatedAt,
              sourceName: liveOgra.sourceName,
              sourceUrl: liveOgra.sourceUrl,
            }
          : undefined
      );
      setHistoryRecords(result.records);
      setHistoryError(result.error);
    } finally {
      setHistoryLoading(false);
    }
  }, [isPK, liveOgra]);

  useEffect(() => {
    if (!isPK) return;
    let active = true;
    loadCachedPriceHistory('petrol_pkr').then((cached) => {
      if (active && cached.length > 0) setHistoryRecords(cached);
    });
    void syncHistory();
    return () => {
      active = false;
    };
  }, [isPK, syncHistory]);

  const dailyStats = useMemo(() => computePriceReportStats(historyRecords), [historyRecords]);
  const petrolClass = liveOgra
    ? classifySourceName(liveOgra.sourceName, liveOgra.sourceUrl)
    : 'unavailable';
  const petrolClassLabel = getClassificationLabel(petrolClass, settings.language);
  const petrolIsVerifiedOfficial = petrolClass === 'official' && Boolean(liveOgra && !liveOgra.isStale);

  // Fuel savings estimator
  const [monthlyTrips, setMonthlyTrips] = useState('20');
  const [distancePerTrip, setDistancePerTrip] = useState('15');
  const [mileage, setMileage] = useState(isPK ? '35' : '28');
  const [targetImprovementPct, setTargetImprovementPct] = useState('15');

  const computedUnits =
    calcMode === 'amount'
      ? pricePerUnit > 0
        ? Math.max(0, (Number(amountInput) || 0) / pricePerUnit)
        : 0
      : Math.max(0, Number(unitsInput) || 0);

  const computedCost =
    calcMode === 'amount'
      ? Math.max(0, Number(amountInput) || 0)
      : computedUnits * pricePerUnit;

  const handleLogFillup = () => {
    if (pricePerUnit <= 0 || computedCost <= 0 || computedUnits <= 0) return;
    onSaveFuelLog(
      {
        id: generateId('fuel'),
        date: getTodayISO(),
        city: settings.city,
        country: settings.country,
        pricePerUnit,
        unit,
        units: Number(computedUnits.toFixed(2)),
        totalCost: Number(computedCost.toFixed(2)),
        currency: settings.currency,
        notes: notes.trim() || undefined,
        createdAt: Date.now(),
      },
      logToLedger
    );
    setNotes('');
  };

  const totalDistance = Math.max(0, Number(monthlyTrips) || 0) * Math.max(0, Number(distancePerTrip) || 0);
  const safeMileage = Math.max(0.1, Number(mileage) || 1);
  const baselineCost = (totalDistance / safeMileage) * pricePerUnit;
  const pct = Math.min(90, Math.max(0, Number(targetImprovementPct) || 0)) / 100;
  const monthlySavings = baselineCost * pct;

  const totalLoggedSpend = fuelLogs
    .filter((f) => f.currency === settings.currency)
    .reduce((sum, f) => sum + f.totalCost, 0);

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
            <h1 className="text-xl font-bold text-[#171717] truncate">{t.petrolTitle}</h1>
            <p className="text-xs text-[#777777] truncate">
              {countryCfg.flag} {settings.city} · {countryCfg.nameEn}
            </p>
          </div>
        </div>
        {isPK && (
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
        )}
      </div>

      <MarketToolDashboard
        icon={Fuel}
        lang={settings.language}
        referenceLabel={isPK ? t.petrolPricePerLitre : `${countryCfg.nameEn} — ${t.petrolTitle}`}
        currentPriceText={pricePerUnit > 0 ? formatMoney(pricePerUnit, settings.currency) : t.unavailable}
        previousPriceText={
          isPK && dailyStats.previous ? `PKR ${dailyStats.previous.price.toFixed(2)}` : '—'
        }
        previousDateText={dailyStats.previous ? formatDateDDMMYYYY(dailyStats.previous.date) : null}
        unitLabel={isPK ? 'Motor Spirit (Petrol) · PKR / Litre' : `${settings.currency} / ${unitLabel}`}
        rateTypeBadge={
          !isPK
            ? t.noLocalFuelApi
            : !liveOgra || pricePerUnit <= 0
              ? t.unavailable
              : liveOgra.isStale
                ? t.cachedStaleWarning
                : petrolIsVerifiedOfficial
                  ? 'Official OGRA Rate'
                  : petrolClassLabel
        }
        classificationLabel={isPK ? petrolClassLabel : undefined}
        sourceName={
          liveOgra?.sourceName || (isPK ? 'Unavailable (No verified OGRA notification)' : t.noLocalFuelApi)
        }
        effectiveDateText={
          isPK && liveOgra
            ? liveOgra.sourceUpdatedAt
              ? formatDateDDMMYYYY(liveOgra.sourceUpdatedAt)
              : isUr ? 'نامعلوم' : 'Not provided'
            : undefined
        }
        todayDateText={`${formatDateDDMMYYYY(getTodayPktISO())} PKT`}
        lastUpdatedText={
          liveOgra
            ? `${formatPktDateTime(liveOgra.fetchedAt, settings.language)} (${formatRelativeTime(liveOgra.fetchedAt, settings.language)})`
            : undefined
        }
        isStale={Boolean(liveOgra?.isStale)}
        disclaimer={
          isPK && liveOgra && !petrolIsVerifiedOfficial
            ? isUr
              ? 'نوٹ: یہ ریٹ براہِ راست تصدیق شدہ OGRA PDF نہیں ہے — پرائیویٹ مرر یا پرانا ریکارڈ ہے۔'
              : 'Not directly verified from a current official OGRA PDF — verify against ogra.org.pk notifications.'
            : t.petrolNoApiNote
        }
        errorText={isPK && rates.error?.includes('petrol') ? rates.error : null}
        referenceExtra={
          isPK && liveOgra ? (
            <div className="border-t border-[#E8F5EC] pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#777777] tabular-nums">
              <span>
                {isUr ? 'نافذ تاریخ:' : 'Effective Date:'}{' '}
                <strong className="text-[#171717]">
                  {liveOgra.sourceUpdatedAt ? formatDateDDMMYYYY(liveOgra.sourceUpdatedAt) : '—'}
                </strong>
              </span>
              {(() => {
                const notifId =
                  liveOgra.notificationId ||
                  [...historyRecords].reverse().find((r) => r.notificationId)?.notificationId;
                const pdfUrl = getOgraPdfUrl(notifId) || liveOgra.sourceUrl;
                return (
                  <div className="flex flex-wrap items-center gap-2">
                    {notifId && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0B7A43]">
                        <FileText className="w-3.5 h-3.5" />
                        OGRA #{notifId}
                      </span>
                    )}
                    {pdfUrl && (
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#0B7A43] font-semibold underline hover:text-[#086B3C]"
                      >
                        <span>OGRA PDF</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <span>
                      {isUr ? 'ریکارڈ:' : 'Records:'}{' '}
                      <strong className="text-[#171717]">{historyRecords.length}</strong>
                    </span>
                  </div>
                );
              })()}
            </div>
          ) : !isPK ? (
            <div className="flex items-start gap-2.5 rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3 text-xs text-[#777777]">
              <AlertCircle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
              <p>{t.petrolNoApiNote}</p>
            </div>
          ) : null
        }
        showAnalyticsAndHistory={isPK}
        analyticsTitle={
          petrolIsVerifiedOfficial
            ? isUr ? 'پاکستان پیٹرول (سرکاری OGRA)' : 'Pakistan Petrol (Official OGRA)'
            : isUr ? `پاکستان پیٹرول (${petrolClassLabel})` : `Pakistan Petrol (${petrolClassLabel})`
        }
        records={historyRecords}
        historyLoading={historyLoading}
        historyError={historyError}
        formatPrice={(p) => `PKR ${p.toFixed(2)}`}
        formatDelta={(d) => `PKR ${Math.abs(d).toFixed(2)}`}
        onSyncHistory={() => void syncHistory()}
        incompleteHistoryNote={
          isUr
            ? `OGRA صرف قیمت تبدیلی/نوٹیفکیشن کی تاریخیں جاری کرتا ہے — اس مدت میں ${historyRecords.length} حقیقی ریکارڈ موجود ہیں (غائب دنوں کے فرضی ریٹ نہیں بنائے جاتے)۔`
            : 'OGRA publishes official notifications only when rates update — showing retrieved notification dates without inventing missing days.'
        }
        calculatorSlot={
          <div className="card-surface p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#E8F5EC] rounded-xl w-fit">
                <button
                  type="button"
                  onClick={() => setCalcMode('units')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                    calcMode === 'units' ? 'bg-white text-[#0B7A43] shadow-sm' : 'text-[#777777]'
                  }`}
                >
                  {t.petrolCalcByLitres}
                </button>
                <button
                  type="button"
                  onClick={() => setCalcMode('amount')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                    calcMode === 'amount' ? 'bg-white text-[#0B7A43] shadow-sm' : 'text-[#777777]'
                  }`}
                >
                  {t.petrolCalcByAmount}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {[1, 5, 10].map((qty) => {
                  const active = calcMode === 'units' && Number(unitsInput) === qty;
                  return (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => {
                        setCalcMode('units');
                        setUnitsInput(String(qty));
                      }}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0B7A43] text-white border-[#0B7A43]'
                          : 'bg-[#E8F5EC] text-[#0B7A43] border-[#C4E2D2] hover:bg-[#d8eedf]'
                      }`}
                    >
                      {qty} {isPK ? (isUr ? 'لیٹر' : 'L') : 'gal'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {calcMode === 'units' ? (
                <div>
                  <label className="block text-xs font-semibold text-[#777777] mb-1">
                    {isUr ? `مقدار (${unitLabel})` : `Custom Quantity (${unitLabel})`}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={unitsInput}
                    onChange={(e) => setUnitsInput(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B7A43]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-[#777777] mb-1">
                    {t.amount} ({settings.currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B7A43]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">{t.notes}</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isUr ? 'مثال: بائیک فل ٹینک' : 'e.g. Bike full tank'}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#C4E2D2] text-sm focus:outline-none focus:ring-2 focus:ring-[#0B7A43]"
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-4 grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0B7A43]">{unitLabel}</p>
                <p className="text-xl font-bold text-[#171717] tabular-nums mt-0.5">
                  {pricePerUnit > 0 ? `${computedUnits.toFixed(2)} ${isPK ? 'L' : 'gal'}` : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#0B7A43]">{t.petrolTotalCost}</p>
                <p className="text-xl font-bold text-[#0B7A43] tabular-nums mt-0.5">
                  {pricePerUnit > 0 ? formatMoney(computedCost, settings.currency) : '—'}
                </p>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#171717] cursor-pointer">
              <input
                type="checkbox"
                checked={logToLedger}
                onChange={(e) => setLogToLedger(e.target.checked)}
                className="w-4 h-4 accent-[#0B7A43]"
              />
              <span>
                {isUr
                  ? 'اسے کل اخراجات (اکاؤنٹ ہسٹری) میں بھی شامل کریں'
                  : 'Also add as an expense in main account history'}
              </span>
            </label>

            <button
              type="button"
              onClick={handleLogFillup}
              disabled={pricePerUnit <= 0 || computedCost <= 0}
              className="w-full min-h-[46px] rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-50 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{t.petrolLogFillup}</span>
            </button>
          </div>
        }
        afterHistorySlot={
          <div className="space-y-4">
            {/* Fuel Savings Calculator */}
            <div className="card-surface p-4 sm:p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#171717]">{t.petrolSavingsCalc}</h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-[#777777] mb-1">
                    {isUr ? 'ماہانہ سفر (چکر)' : 'Monthly trips'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={monthlyTrips}
                    onChange={(e) => setMonthlyTrips(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#C4E2D2] text-sm font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#777777] mb-1">
                    {isUr
                      ? isPK ? 'فاصلہ فی چکر (کلومیٹر)' : 'فاصلہ فی چکر (میل)'
                      : isPK ? 'Distance/trip (km)' : 'Distance/trip (mi)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={distancePerTrip}
                    onChange={(e) => setDistancePerTrip(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#C4E2D2] text-sm font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#777777] mb-1">
                    {isPK ? 'Mileage (km/L)' : 'Mileage (MPG)'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#C4E2D2] text-sm font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#777777] mb-1">
                    {isUr ? 'بچت ہدف (%)' : 'Fuel cut goal (%)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    value={targetImprovementPct}
                    onChange={(e) => setTargetImprovementPct(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#C4E2D2] text-sm font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#777777] tabular-nums">
                  {t.petrolMonthlyBudget}:{' '}
                  <strong className="text-[#171717]">
                    {pricePerUnit > 0 ? formatMoney(baselineCost, settings.currency) : '—'}
                  </strong>
                </span>
                <span className="text-[#0B7A43] font-bold tabular-nums">
                  {isUr ? 'ممکنہ ماہانہ بچت:' : 'Estimated Monthly Savings:'}{' '}
                  {pricePerUnit > 0 ? formatMoney(monthlySavings, settings.currency) : '—'}
                </span>
              </div>
            </div>

            {/* Fuel History */}
            <div className="card-surface p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#171717]">{t.petrolFuelHistory}</h2>
                <span className="text-xs font-semibold text-[#0B7A43] tabular-nums">
                  {formatMoney(totalLoggedSpend, settings.currency)}
                </span>
              </div>
              {fuelLogs.length === 0 ? (
                <p className="text-xs text-[#777777] py-3">
                  {isUr ? 'ابھی پیٹرول کا کوئی ریکارڈ نہیں۔' : 'No fuel fill-ups logged yet.'}
                </p>
              ) : (
                <div className="divide-y divide-[#E8F5EC]">
                  {fuelLogs.map((log) => (
                    <div key={log.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#171717]">
                          {log.units} {log.unit === 'litre' ? 'L' : 'gal'} · {log.city}
                        </p>
                        <p className="text-xs text-[#777777] tabular-nums">
                          {formatDateDDMMYYYY(log.date)} · {formatMoney(log.pricePerUnit, log.currency)}/{log.unit === 'litre' ? 'L' : 'gal'}
                          {log.notes ? ` · ${log.notes}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-bold text-[#171717] tabular-nums">
                          {formatMoney(log.totalCost, log.currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteFuelLog(log.id)}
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
          </div>
        }
      />
    </div>
  );
}
