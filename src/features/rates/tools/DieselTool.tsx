import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  RefreshCw,
  Save,
  Trash2,
  Truck,
} from 'lucide-react';
import type { AppSettings, FuelLog, PriceHistoryRecord, RatesState } from '../../../core/types/types';
import { getTranslations } from '../../../core/config/i18n';
import { getCountryConfig } from '../../../core/config/countries';
import { formatMoney, generateId, getTodayISO } from '../../../services/calculations/accounting';
import {
  DIESEL_MIRROR_DISCLAIMER,
  formatRelativeTime,
  getOgraPdfUrl,
} from '../../../services/rates/rates';
import {
  classifySourceName,
  computePriceReportStats,
  formatPktDateTime,
  getClassificationLabel,
  getTodayPktISO,
  loadCachedPriceHistory,
  syncPakistanDieselHistory,
} from '../../../services/storage/marketHistory';
import { formatDateDDMMYYYY } from '../../../services/calculations/savingsAccounting';
import { MarketToolDashboard } from '../market/MarketToolDashboard';

interface DieselToolProps {
  settings: AppSettings;
  rates: RatesState;
  fuelLogs: FuelLog[];
  onBack: () => void;
  onRefreshRates: (force?: boolean, options?: { forceDiesel?: boolean }) => void;
  onSaveFuelLog: (log: FuelLog, alsoAddExpense: boolean) => void;
  onDeleteFuelLog: (id: string) => void;
}

/**
 * Diesel Price Tracker (High Speed Diesel — HSD).
 * Layout strictly follows:
 *   1. Daily Reference (today's date, HSD price, effective date, OGRA ID + PDF link, disclaimer)
 *   2. Price Analytics (MonthlyPriceReport: movement, %, chart, historical records)
 *   3. Price Calculator (litres/amount toggle, quick presets, optional fuel log saving)
 */
export function DieselTool({
  settings,
  rates,
  fuelLogs,
  onBack,
  onRefreshRates,
  onSaveFuelLog,
  onDeleteFuelLog,
}: DieselToolProps) {
  const t = getTranslations(settings.language);
  const isUr = settings.language === 'ur';
  const countryCfg = getCountryConfig(settings.country);
  const isPK = countryCfg.hasLiveFuelApi;
  const unit: 'litre' | 'gallon' = countryCfg.fuelUnit;
  const unitLabel = unit === 'litre' ? t.petrolLitres : t.petrolGallons;

  const dieselEntry = isPK ? rates.dieselPkr : null;
  const dieselMeta = isPK ? rates.dieselCheck ?? null : null;
  const pricePerUnit = dieselEntry?.value ?? 0;

  const [calcMode, setCalcMode] = useState<'units' | 'amount'>('units');
  const [unitsInput, setUnitsInput] = useState('1');
  const [amountInput, setAmountInput] = useState('3000');
  const [notes, setNotes] = useState('');
  const [logToLedger, setLogToLedger] = useState(true);

  const [historyRecords, setHistoryRecords] = useState<PriceHistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Trigger a 24h-throttled check when opening the Diesel tool
  useEffect(() => {
    if (isPK) onRefreshRates(false);
  }, [isPK, onRefreshRates]);

  const syncHistory = useCallback(async () => {
    if (!isPK) return;
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const result = await syncPakistanDieselHistory(
        dieselEntry
          ? {
              value: dieselEntry.value,
              effectiveDate: dieselEntry.sourceUpdatedAt,
              sourceName: dieselEntry.sourceName,
              notificationId: dieselMeta?.ograDownloadId,
              sourceUrl: dieselMeta?.ograPdfUrl,
            }
          : undefined
      );
      setHistoryRecords(result.records);
      setHistoryError(result.error);
    } finally {
      setHistoryLoading(false);
    }
  }, [isPK, dieselEntry, dieselMeta?.ograDownloadId, dieselMeta?.ograPdfUrl]);

  useEffect(() => {
    if (!isPK) return;
    let active = true;
    loadCachedPriceHistory('diesel_pkr').then((cached) => {
      if (active && cached.length > 0) setHistoryRecords(cached);
    });
    void syncHistory();
    return () => {
      active = false;
    };
  }, [isPK, syncHistory]);

  const dailyStats = useMemo(() => computePriceReportStats(historyRecords), [historyRecords]);

  // Prefer verified notification ID from cross-check meta, or fallback to latest history record
  const latestRecordWithId = useMemo(
    () => [...historyRecords].reverse().find((r) => r.notificationId),
    [historyRecords]
  );
  const ograDownloadId = dieselMeta?.ograDownloadId || latestRecordWithId?.notificationId;
  const ograPdfUrl =
    dieselMeta?.ograPdfUrl || getOgraPdfUrl(ograDownloadId) || latestRecordWithId?.sourceUrl || null;

  const dieselLogs = useMemo(
    () => fuelLogs.filter((f) => (f.notes ?? '').toLowerCase().includes('diesel')),
    [fuelLogs]
  );
  const totalDieselLogged = dieselLogs
    .filter((f) => f.currency === settings.currency)
    .reduce((sum, f) => sum + f.totalCost, 0);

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
    const rawNote = notes.trim();
    const taggedNote = rawNote
      ? rawNote.toLowerCase().includes('diesel')
        ? rawNote
        : `Diesel — ${rawNote}`
      : 'Diesel fill-up';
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
        notes: taggedNote,
        createdAt: Date.now(),
      },
      logToLedger
    );
    setNotes('');
  };

  const todayFormatted = `${formatDateDDMMYYYY(getTodayPktISO())} PKT`;
  const lastVerifiedTs = dieselMeta?.lastVerifiedAt ?? dieselEntry?.fetchedAt;
  const lastVerifiedText = lastVerifiedTs
    ? `${formatPktDateTime(lastVerifiedTs, settings.language)} (${formatRelativeTime(lastVerifiedTs, settings.language)})`
    : undefined;

  const dieselClass = dieselEntry
    ? classifySourceName(dieselEntry.sourceName, dieselEntry.sourceUrl ?? ograPdfUrl)
    : 'unavailable';
  const dieselClassLabel = getClassificationLabel(dieselClass, settings.language);
  const dieselIsVerifiedOfficial =
    dieselClass === 'official' &&
    Boolean(ograPdfUrl && /ogra\.org\.pk/i.test(ograPdfUrl)) &&
    !dieselEntry?.isStale &&
    !dieselMeta?.discrepancy;

  const badgeText = !isPK
    ? t.noLocalFuelApi
    : !dieselEntry || pricePerUnit <= 0
      ? t.unavailable
      : dieselMeta?.discrepancy
        ? dieselMeta.mirrorMatched === false
          ? isUr
            ? 'ذرائع میں تضاد / تصدیق درکار'
            : 'Cross-Check Flagged'
          : t.cachedStaleWarning
        : dieselEntry.isStale
          ? t.cachedStaleWarning
          : dieselIsVerifiedOfficial
            ? isUr
              ? 'سرکاری OGRA PDF ریٹ'
              : 'Official OGRA PDF'
            : dieselClassLabel;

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
              {isUr ? 'ڈیزل پرائس ٹریکر' : 'Diesel Price Tracker'}
            </h1>
            <p className="text-xs text-[#777777] truncate">
              {countryCfg.flag} {settings.city} · High Speed Diesel (HSD)
            </p>
          </div>
        </div>
        {isPK && (
          <button
            type="button"
            onClick={() => {
              onRefreshRates(true, { forceDiesel: true });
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
        icon={Truck}
        lang={settings.language}
        referenceLabel={isPK ? 'High Speed Diesel (HSD)' : `${countryCfg.nameEn} — Diesel`}
        currentPriceText={pricePerUnit > 0 ? formatMoney(pricePerUnit, settings.currency) : t.unavailable}
        previousPriceText={
          isPK && dailyStats.previous ? `PKR ${dailyStats.previous.price.toFixed(2)}` : '—'
        }
        previousDateText={dailyStats.previous ? formatDateDDMMYYYY(dailyStats.previous.date) : null}
        unitLabel={isPK ? 'High Speed Diesel (HSD) · PKR / Litre' : `${settings.currency} / ${unitLabel}`}
        rateTypeBadge={badgeText}
        classificationLabel={isPK ? dieselClassLabel : undefined}
        sourceName={
          dieselEntry?.sourceName ||
          (isPK ? 'Unavailable (No verified OGRA notification)' : t.noLocalFuelApi)
        }
        effectiveDateText={
          isPK && dieselEntry
            ? dieselEntry.sourceUpdatedAt
              ? formatDateDDMMYYYY(dieselEntry.sourceUpdatedAt)
              : isUr ? 'نامعلوم' : 'Not provided'
            : undefined
        }
        todayDateText={todayFormatted}
        lastUpdatedText={lastVerifiedText}
        isStale={Boolean(dieselEntry?.isStale || dieselMeta?.discrepancy)}
        disclaimer={isPK ? DIESEL_MIRROR_DISCLAIMER : t.petrolNoApiNote}
        errorText={isPK && rates.error?.includes('Diesel') ? rates.error : null}
        referenceExtra={
          isPK ? (
            <div className="border-t border-[#E8F5EC] pt-2.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[#777777] tabular-nums">
                <span>
                  {isUr ? 'نافذ تاریخ:' : 'Effective Date:'}{' '}
                  <strong className="text-[#171717]">
                    {dieselEntry?.sourceUpdatedAt ? formatDateDDMMYYYY(dieselEntry.sourceUpdatedAt) : '—'}
                  </strong>
                </span>
                <span>
                  {isUr ? 'اوگرا نوٹیفکیشن:' : 'OGRA ID:'}{' '}
                  <strong className="text-[#171717]">{ograDownloadId ? `#${ograDownloadId}` : '—'}</strong>
                </span>
                <span>
                  {isUr ? 'آخری تصدیق:' : 'Last Verified:'}{' '}
                  <strong className="text-[#171717]">{lastVerifiedText || '—'}</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                  {dieselIsVerifiedOfficial ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0B7A43]" />
                      <span className="text-[#0B7A43]">
                        {isUr
                          ? 'سرکاری OGRA (ogra.org.pk) نوٹیفکیشن PDF سے تصدیق شدہ'
                          : 'Verified from official OGRA (ogra.org.pk) notification PDF'}
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-[#F97316]" />
                      <span className="text-[#EA580C]">
                        {isUr
                          ? `${dieselClassLabel} — اصل OGRA PDF سے تصدیق کریں`
                          : `${dieselClassLabel} — verify against official OGRA PDF`}
                      </span>
                    </>
                  )}
                </span>

                {ograPdfUrl && (
                  <a
                    href={ograPdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B7A43] hover:underline"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{isUr ? 'اصل OGRA PDF دیکھیں' : 'Official OGRA PDF'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {dieselMeta?.discrepancy && (
                <div className="rounded-lg bg-[#FFF8F0] border border-[#F97316]/40 px-3 py-2 flex items-start gap-2 text-[11px] text-[#EA580C]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{dieselMeta.discrepancy}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3 text-xs text-[#777777]">
              <AlertCircle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
              <p>{t.petrolNoApiNote}</p>
            </div>
          )
        }
        showAnalyticsAndHistory={isPK}
        analyticsTitle={
          isUr
            ? 'پاکستان ہائی اسپیڈ ڈیزل (OGRA سرکاری ریکارڈ)'
            : 'Pakistan High Speed Diesel (Official OGRA Records)'
        }
        records={historyRecords}
        historyLoading={historyLoading}
        historyError={historyError}
        formatPrice={(p) => `PKR ${p.toFixed(2)}`}
        formatDelta={(d) => `PKR ${Math.abs(d).toFixed(2)}`}
        onSyncHistory={() => void syncHistory()}
        incompleteHistoryNote={
          isUr
            ? `OGRA صرف نوٹیفکیشن کی تاریخوں پر قیمت جاری کرتا ہے — اس مدت میں ${historyRecords.length} حقیقی ریکارڈ موجود ہیں (فرضی دن شامل نہیں کیے جاتے)۔`
            : 'OGRA publishes notifications only when fuel prices change — showing retrieved official notification dates without inventing missing days.'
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
                  placeholder={isUr ? 'مثال: جنریٹر / گاڑی ڈیزل' : 'e.g. Truck / generator fill'}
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
              <span>{isUr ? 'ڈیزل لاگ محفوظ کریں' : 'Save Diesel Fill-up'}</span>
            </button>
          </div>
        }
        afterHistorySlot={
          <div className="card-surface p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#171717]">
                {isUr ? 'ڈیزل ریکارڈ ہسٹری' : 'Diesel Fill-up History'}
              </h2>
              <span className="text-xs font-semibold text-[#0B7A43] tabular-nums">
                {formatMoney(totalDieselLogged, settings.currency)}
              </span>
            </div>
            {dieselLogs.length === 0 ? (
              <p className="text-xs text-[#777777] py-3">
                {isUr ? 'ابھی ڈیزل کا کوئی ریکارڈ نہیں۔' : 'No diesel fill-ups logged yet.'}
              </p>
            ) : (
              <div className="divide-y divide-[#E8F5EC]">
                {dieselLogs.map((log) => (
                  <div key={log.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#171717]">
                        {log.units} {log.unit === 'litre' ? 'L' : 'gal'} · {log.city}
                      </p>
                      <p className="text-xs text-[#777777] tabular-nums">
                        {formatDateDDMMYYYY(log.date)} · {formatMoney(log.pricePerUnit, log.currency)}/
                        {log.unit === 'litre' ? 'L' : 'gal'}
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
        }
      />
    </div>
  );
}
