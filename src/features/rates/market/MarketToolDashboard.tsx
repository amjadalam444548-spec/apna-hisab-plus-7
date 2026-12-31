import { type ReactNode, useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  Minus,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react';
import type { Language, PriceHistoryRecord } from '../../../core/types/types';
import {
  buildDailyReportRows,
  computePeriodComparisons,
  computePriceReportStats,
  detectMixedSeries,
  filterRecordsByMarketPeriod,
  getHistorySeriesKey,
  getHistorySeriesLabel,
  getTodayPktISO,
  type MarketPeriod,
  type TrendDirection,
} from '../../../services/storage/marketHistory';
import { formatDateDDMMYYYY } from '../../../services/calculations/savingsAccounting';

interface MarketToolDashboardProps {
  icon: LucideIcon;
  lang: Language;
  /** Section B: Daily Reference */
  referenceLabel: string;
  currentPriceText: string;
  previousPriceText: string;
  previousDateText?: string | null;
  unitLabel: string;
  rateTypeBadge: string;
  sourceName: string;
  classificationLabel?: string;
  effectiveDateText?: string;
  priceTypeLabel?: string;
  lastUpdatedText?: string;
  todayDateText?: string;
  isStale?: boolean;
  disclaimer?: string;
  errorText?: string | null;
  /** Optional extra strip rendered right inside Daily Reference (e.g. OGRA PDF link / formula / karat selector) */
  referenceExtra?: ReactNode;
  /** Section C & E: Historical Data */
  showAnalyticsAndHistory?: boolean;
  analyticsTitle: string;
  /** Optional series switcher / notice slot above analytics chart (e.g. Local Sarafa vs Intl. XAU Spot) */
  seriesControlSlot?: ReactNode;
  seriesDescription?: string;
  records: PriceHistoryRecord[];
  historyLoading: boolean;
  historyError?: string | null;
  formatPrice: (price: number) => string;
  formatDelta: (diff: number) => string;
  onSyncHistory?: () => void;
  incompleteHistoryNote?: string;
  /** Section D: Existing Calculator (formulas strictly untouched) */
  calculatorSlot: ReactNode;
  /** Optional existing sections displayed below Daily Report / History (e.g. saved logs / savings calc) */
  afterHistorySlot?: ReactNode;
}

const PERIOD_TABS: { id: MarketPeriod; en: string; ur: string }[] = [
  { id: 'daily', en: 'Daily', ur: 'روزانہ' },
  { id: 'weekly', en: 'Weekly', ur: 'ہفتہ وار' },
  { id: 'monthly', en: 'Monthly', ur: 'ماہانہ' },
  { id: 'yearly', en: 'Yearly', ur: 'سالانہ' },
];

const DEFAULT_VISIBLE_ROWS = 7;

function trendColors(dir: TrendDirection) {
  if (dir === 'up') {
    return {
      stroke: '#0B7A43',
      badge: 'bg-[#E8F5EC] border-[#C4E2D2] text-[#0B7A43]',
      text: 'text-[#0B7A43]',
      label: 'UP',
    };
  }
  if (dir === 'down') {
    return {
      stroke: '#DC2626',
      badge: 'bg-red-50 border-red-200 text-[#DC2626]',
      text: 'text-[#DC2626]',
      label: 'DOWN',
    };
  }
  return {
    stroke: '#6B7280',
    badge: 'bg-[#F5F5F5] border-[#E5E7EB] text-[#6B7280]',
    text: 'text-[#6B7280]',
    label: dir === 'stable' ? 'STABLE' : '—',
  };
}

function TrendIcon({ dir, className = 'w-4 h-4' }: { dir: TrendDirection; className?: string }) {
  if (dir === 'up') return <ArrowUpRight className={className} strokeWidth={2.5} />;
  if (dir === 'down') return <ArrowDownRight className={className} strokeWidth={2.5} />;
  return <Minus className={className} strokeWidth={2.5} />;
}

/**
 * Unified Market Tool Dashboard used exclusively by Gold, Dollar, Petrol, and Diesel.
 * Exact enforced order:
 *   A. Report Period Tabs (Daily | Weekly | Monthly | Yearly)
 *   B. Daily Reference (today's date, current & previous price, unit, last updated, source)
 *   C. Price Analytics (UP/DOWN/STABLE, diff, %, 4-period comparison, trend-colored line chart)
 *   D. Price Calculator (existing calculator slot — zero formula changes)
 *   E. Daily Report / History (chronological Date | Price | Diff | % | Status + Show More)
 */
export function MarketToolDashboard({
  icon: Icon,
  lang,
  referenceLabel,
  currentPriceText,
  previousPriceText,
  previousDateText,
  unitLabel,
  rateTypeBadge,
  sourceName,
  classificationLabel,
  effectiveDateText,
  priceTypeLabel,
  lastUpdatedText,
  todayDateText,
  isStale,
  disclaimer,
  errorText,
  referenceExtra,
  showAnalyticsAndHistory = true,
  analyticsTitle,
  seriesControlSlot,
  seriesDescription,
  records,
  historyLoading,
  historyError,
  formatPrice,
  formatDelta,
  onSyncHistory,
  incompleteHistoryNote,
  calculatorSlot,
  afterHistorySlot,
}: MarketToolDashboardProps) {
  const isUr = lang === 'ur';
  const rawGradId = useId();
  const gradId = `mkt-grad-${rawGradId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [period, setPeriod] = useState<MarketPeriod>('monthly');
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [showAllRows, setShowAllRows] = useState(false);

  const todayIso = getTodayPktISO();
  const displayToday = todayDateText ?? `${formatDateDDMMYYYY(todayIso)} PKT`;

  const mixedReport = useMemo(() => detectMixedSeries(records), [records]);

  const comparisons = useMemo(
    () => computePeriodComparisons(records, todayIso),
    [records, todayIso]
  );

  const periodRecords = useMemo(
    () => filterRecordsByMarketPeriod(records, period, todayIso),
    [records, period, todayIso]
  );

  const stats = useMemo(() => computePriceReportStats(periodRecords), [periodRecords]);
  const activeComparison = comparisons[period];
  const trendDir: TrendDirection = activeComparison.direction;
  const activePalette = trendColors(trendDir);

  const reportRows = useMemo(
    () => buildDailyReportRows(records, periodRecords),
    [records, periodRecords]
  );
  const visibleRows = showAllRows ? reportRows : reportRows.slice(0, DEFAULT_VISIBLE_ROWS);

  const chart = useMemo(() => {
    const W = 640;
    const H = 220;
    const PAD_L = 64;
    const PAD_R = 16;
    const PAD_T = 18;
    const PAD_B = 34;
    const innerW = W - PAD_L - PAD_R;
    const innerH = H - PAD_T - PAD_B;

    if (periodRecords.length === 0) {
      return { W, H, PAD_L, PAD_R, PAD_T, PAD_B, points: [], linePath: '', areaPath: '', yTicks: [] };
    }

    const prices = periodRecords.map((r) => r.price);
    let minVal = Math.min(...prices);
    let maxVal = Math.max(...prices);
    if (Math.abs(maxVal - minVal) < 0.0001) {
      const pad = Math.max(1, minVal * 0.01);
      minVal -= pad;
      maxVal += pad;
    } else {
      const pad = (maxVal - minVal) * 0.14;
      minVal -= pad;
      maxVal += pad;
    }
    const span = maxVal - minVal;

    const points = periodRecords.map((rec, i) => {
      const x =
        periodRecords.length === 1
          ? PAD_L + innerW / 2
          : PAD_L + (i / (periodRecords.length - 1)) * innerW;
      const y = PAD_T + innerH - ((rec.price - minVal) / span) * innerH;
      const prev = i > 0 ? periodRecords[i - 1] : null;
      const diff = prev ? rec.price - prev.price : 0;
      const pct = prev && prev.price > 0 ? (diff / prev.price) * 100 : 0;
      const dir: TrendDirection =
        !prev || Math.abs(diff) < 0.0001 ? 'stable' : diff > 0 ? 'up' : 'down';
      return { rec, x, y, diff, pct, dir };
    });

    const linePath = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    const areaPath =
      points.length > 1
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(PAD_T + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(PAD_T + innerH).toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.5, 1].map((t) => ({
      val: minVal + t * span,
      y: PAD_T + innerH - t * innerH,
    }));

    return { W, H, PAD_L, PAD_R, PAD_T, PAD_B, points, linePath, areaPath, yTicks };
  }, [periodRecords]);

  const inspected =
    activeIdx !== null && chart.points[activeIdx]
      ? chart.points[activeIdx]
      : chart.points.length > 0
        ? chart.points[chart.points.length - 1]
        : null;

  const xTickIndices = useMemo(() => {
    const n = chart.points.length;
    if (n <= 1) return n === 1 ? [0] : [];
    const maxTicks = 5;
    if (n <= maxTicks) return chart.points.map((_, i) => i);
    const out: number[] = [];
    for (let i = 0; i < maxTicks; i++) {
      out.push(Math.round((i / (maxTicks - 1)) * (n - 1)));
    }
    return Array.from(new Set(out));
  }, [chart.points]);

  const showYearlyLimitedNotice =
    period === 'yearly' && showAnalyticsAndHistory && periodRecords.length > 0 && periodRecords.length < 200;

  return (
    <div className="space-y-4">
      {/* A. REPORT PERIOD TABS */}
      {showAnalyticsAndHistory && (
        <div
          role="tablist"
          aria-label="Report period"
          className="grid grid-cols-4 gap-1 p-1 bg-[#E8F5EC] border border-[#C4E2D2] rounded-2xl"
        >
          {PERIOD_TABS.map((tab) => {
            const active = period === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setPeriod(tab.id);
                  setActiveIdx(null);
                  setShowAllRows(false);
                }}
                className={`min-h-[38px] rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0B7A43] text-white shadow-sm'
                    : 'text-[#0B7A43] hover:bg-white/70'
                }`}
              >
                {isUr ? tab.ur : tab.en}
              </button>
            );
          })}
        </div>
      )}

      {/* B. DAILY REFERENCE */}
      <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B7A43]">
            {isUr ? 'روزانہ ریفرنس' : 'Daily Reference'}
          </p>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#777777] tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-[#0B7A43]" />
            <span>{displayToday}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] flex items-center justify-center text-[#0B7A43] shrink-0">
              <Icon className="w-5 h-5" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#777777]">{referenceLabel}</p>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#0B7A43] tabular-nums leading-tight mt-0.5 truncate">
                {currentPriceText}
              </p>
              <p className="text-xs text-[#777777] mt-0.5">{unitLabel}</p>
            </div>
          </div>

          <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] px-3 py-2 text-start shrink-0">
            <p className="text-[10px] font-semibold text-[#777777]">
              {isUr ? 'سابقہ دستیاب قیمت' : 'Previous Available'}
            </p>
            <p className="text-sm font-bold text-[#171717] tabular-nums mt-0.5 whitespace-nowrap">
              {previousPriceText}
            </p>
            {previousDateText && (
              <p className="text-[10px] text-[#777777] tabular-nums">{previousDateText}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#777777] border-t border-[#E8F5EC] pt-2.5">
          <span className={`font-semibold ${isStale ? 'text-[#F97316]' : 'text-[#0B7A43]'}`}>
            {rateTypeBadge}
          </span>
          {classificationLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#171717]">{classificationLabel}</span>
            </>
          )}
          {priceTypeLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{priceTypeLabel}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{sourceName}</span>
          {effectiveDateText && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {isUr ? 'نافذ تاریخ:' : 'Effective:'} {effectiveDateText}
              </span>
            </>
          )}
          {lastUpdatedText && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {isUr ? 'آخری حصول:' : 'Retrieved:'} {lastUpdatedText}
              </span>
            </>
          )}
        </div>

        {(disclaimer || errorText) && (
          <div className="flex items-start gap-2 text-xs text-[#777777] bg-[#FFF8F0] border border-[#C4E2D2] rounded-xl p-2.5">
            <AlertCircle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              {errorText && <p className="text-[#DC2626] font-semibold">{errorText}</p>}
              {disclaimer && <p>{disclaimer}</p>}
            </div>
          </div>
        )}

        {referenceExtra}
      </section>

      {/* C. PRICE ANALYTICS */}
      {showAnalyticsAndHistory && (
        <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B7A43]">
                {isUr ? 'قیمت کا تجزیہ' : 'Price Analytics'}
              </p>
              <h2 className="text-sm sm:text-base font-bold text-[#171717]">
                {analyticsTitle} · {isUr ? activeComparison.labelUr : activeComparison.labelEn}
              </h2>
              {seriesDescription && (
                <p className="text-[11px] text-[#777777] mt-0.5">{seriesDescription}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-extrabold tabular-nums ${activePalette.badge}`}
              >
                <TrendIcon dir={trendDir} className="w-3.5 h-3.5" />
                <span>{activePalette.label}</span>
              </span>
              {onSyncHistory && (
                <button
                  type="button"
                  onClick={onSyncHistory}
                  disabled={historyLoading}
                  className="min-h-[34px] px-2.5 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] hover:bg-[#d8eedf] text-[#0B7A43] text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${historyLoading ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">{isUr ? 'اپڈیٹ' : 'Sync'}</span>
                </button>
              )}
            </div>
          </div>

          {seriesControlSlot}

          {(mixedReport.isMixed || mixedReport.hasUnclassified) && (
            <div className="flex items-start gap-2 text-xs text-[#92400E] bg-[#FFF8F0] border border-[#F97316]/40 rounded-xl p-2.5">
              <AlertCircle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
              <p>
                {mixedReport.isMixed
                  ? isUr
                    ? `خبردار: اس سیریز میں مختلف ذرائع شامل ہیں (${mixedReport.seriesKeys.map((k) => getHistorySeriesLabel(k, lang)).join('، ')})۔`
                    : `Mixed source types detected in this series (${mixedReport.seriesKeys.map((k) => getHistorySeriesLabel(k, lang)).join(', ')}). Compare trends cautiously.`
                  : isUr
                    ? 'کچھ پرانے محفوظ ریکارڈز کی سرکاری/پرائیویٹ درجہ بندی موجود نہیں ہے۔'
                    : 'Some legacy stored records lack verified source classification and are labeled honestly.'}
              </p>
            </div>
          )}

          {/* Active Period Headline Diff & % */}
          <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-[#777777]">
                {isUr ? `${activeComparison.labelUr} تبدیلی` : `${activeComparison.labelEn} Change`}
              </p>
              <p className={`text-base font-extrabold tabular-nums ${activePalette.text}`}>
                {activeComparison.available && activeComparison.diff !== null
                  ? `${activeComparison.diff > 0 ? '+' : activeComparison.diff < 0 ? '-' : ''}${formatDelta(Math.abs(activeComparison.diff))}`
                  : '—'}
              </p>
            </div>
            <div className="text-end">
              <p className="text-[11px] font-semibold text-[#777777]">
                {isUr ? 'فیصد تبدیلی' : '% Change'}
              </p>
              <p className={`text-base font-extrabold tabular-nums ${activePalette.text}`}>
                {activeComparison.available && activeComparison.pct !== null
                  ? `${activeComparison.pct > 0 ? '+' : ''}${activeComparison.pct.toFixed(2)}%`
                  : '—'}
              </p>
            </div>
          </div>

          {/* Daily / Weekly / Monthly / Yearly Comparisons */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {PERIOD_TABS.map((tab) => {
              const cmp = comparisons[tab.id];
              const pal = trendColors(cmp.direction);
              const isSelected = period === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setPeriod(tab.id);
                    setActiveIdx(null);
                    setShowAllRows(false);
                  }}
                  className={`rounded-xl border p-2.5 text-start transition-colors cursor-pointer min-w-0 ${
                    isSelected
                      ? 'bg-[#E8F5EC] border-[#0B7A43]'
                      : 'bg-white border-[#C4E2D2] hover:bg-[#FFF8F0]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] font-bold text-[#777777] truncate">
                      {isUr ? tab.ur : tab.en}
                    </span>
                    <span className={`text-[9.5px] font-extrabold ${pal.text}`}>
                      {pal.label}
                    </span>
                  </div>
                  <p className={`text-xs font-extrabold tabular-nums mt-1 truncate ${pal.text}`}>
                    {cmp.available && cmp.pct !== null
                      ? `${cmp.pct > 0 ? '+' : ''}${cmp.pct.toFixed(2)}%`
                      : '—'}
                  </p>
                  <p className="text-[10px] text-[#777777] tabular-nums truncate">
                    {cmp.available && cmp.diff !== null
                      ? `${cmp.diff > 0 ? '+' : cmp.diff < 0 ? '-' : ''}${formatDelta(Math.abs(cmp.diff))}`
                      : `${cmp.recordCount} ${isUr ? 'ریکارڈ' : 'rec.'}`}
                  </p>
                </button>
              );
            })}
          </div>

          {(historyError || showYearlyLimitedNotice || (period === 'monthly' && incompleteHistoryNote && periodRecords.length < 20)) && (
            <div className="flex items-start gap-2 text-xs text-[#777777] bg-[#FFF8F0] border border-[#C4E2D2] rounded-xl p-2.5">
              <AlertCircle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                {historyError && <p className="text-[#DC2626] font-semibold">{historyError}</p>}
                {showYearlyLimitedNotice && (
                  <p>
                    {isUr
                      ? `اس وقت صرف ${periodRecords.length} حقیقی ریکارڈ دستیاب ہیں — غائب تاریخوں کے فرضی ریٹس شامل نہیں کیے جاتے۔`
                      : `Showing ${periodRecords.length} real retrieved record${periodRecords.length === 1 ? '' : 's'} for the yearly view. Unavailable earlier dates are never fabricated.`}
                  </p>
                )}
                {!showYearlyLimitedNotice && period === 'monthly' && incompleteHistoryNote && periodRecords.length < 20 && (
                  <p>{incompleteHistoryNote}</p>
                )}
              </div>
            </div>
          )}

          {/* Responsive Trend-Colored Line Chart */}
          {chart.points.length === 0 ? (
            <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-6 text-center space-y-1">
              <p className="text-sm font-semibold text-[#171717]">
                {historyLoading
                  ? isUr
                    ? 'تاریخی قیمتیں لوڈ ہو رہی ہیں...'
                    : 'Loading historical records...'
                  : isUr
                    ? 'اس مدت میں کوئی ریکارڈ دستیاب نہیں'
                    : 'No historical records available for this period'}
              </p>
              <p className="text-xs text-[#777777]">
                {isUr
                  ? 'حقیقی ڈیٹا حاصل کرنے کے لیے اپڈیٹ دبائیں۔'
                  : 'Tap Sync to load available records from the source.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {inspected && (
                <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-[#0B7A43] tabular-nums">
                      {formatDateDDMMYYYY(inspected.rec.date)}
                    </span>
                    <span className="text-[#777777] mx-1.5">·</span>
                    <span className="text-[#525252] text-[11px]">
                      {getHistorySeriesLabel(getHistorySeriesKey(inspected.rec), lang)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-extrabold text-[#171717] tabular-nums">
                      {formatPrice(inspected.rec.price)}
                    </span>
                    <span className={`inline-flex items-center gap-0.5 font-bold tabular-nums ${trendColors(inspected.dir).text}`}>
                      <TrendIcon dir={inspected.dir} className="w-3.5 h-3.5" />
                      {inspected.dir === 'stable'
                        ? '0.00%'
                        : `${inspected.diff > 0 ? '+' : '-'}${formatDelta(Math.abs(inspected.diff))} (${inspected.pct > 0 ? '+' : ''}${inspected.pct.toFixed(2)}%)`}
                    </span>
                  </div>
                </div>
              )}

              <div className="w-full overflow-x-auto no-scrollbar" dir="ltr">
                <svg
                  viewBox={`0 0 ${chart.W} ${chart.H}`}
                  className="w-full min-w-[290px] h-auto select-none"
                  role="img"
                  aria-label={`${analyticsTitle} ${activeComparison.labelEn} trend chart`}
                >
                  <defs>
                    <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor={activePalette.stroke} stopOpacity="0.22" />
                      <stop offset="100%" stopColor={activePalette.stroke} stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {chart.yTicks.map((tick, idx) => (
                    <g key={idx}>
                      <line
                        x1={chart.PAD_L}
                        x2={chart.W - chart.PAD_R}
                        y1={tick.y}
                        y2={tick.y}
                        stroke="#E8F5EC"
                        strokeWidth="1"
                      />
                      <text
                        x={chart.PAD_L - 8}
                        y={tick.y + 4}
                        textAnchor="end"
                        className="fill-[#777777] text-[10px] font-medium"
                      >
                        {tick.val >= 1000
                          ? Math.round(tick.val).toLocaleString('en-US')
                          : tick.val.toFixed(2)}
                      </text>
                    </g>
                  ))}

                  {chart.areaPath && <path d={chart.areaPath} fill={`url(#${gradId})`} />}

                  {chart.linePath && (
                    <path
                      d={chart.linePath}
                      fill="none"
                      stroke={activePalette.stroke}
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {inspected && (
                    <line
                      x1={inspected.x}
                      x2={inspected.x}
                      y1={chart.PAD_T}
                      y2={chart.H - chart.PAD_B}
                      stroke="#C4E2D2"
                      strokeDasharray="3 3"
                      strokeWidth="1.2"
                    />
                  )}

                  {xTickIndices.map((idx) => {
                    const pt = chart.points[idx];
                    if (!pt) return null;
                    return (
                      <text
                        key={idx}
                        x={pt.x}
                        y={chart.H - 12}
                        textAnchor="middle"
                        className="fill-[#777777] text-[10px] font-medium"
                      >
                        {formatDateDDMMYYYY(pt.rec.date).slice(0, 5)}
                      </text>
                    );
                  })}

                  {chart.points.map((pt, idx) => {
                    const isSelected = inspected?.rec.date === pt.rec.date;
                    const dotColor = trendColors(pt.dir).stroke;
                    const colW =
                      chart.points.length <= 1
                        ? 60
                        : Math.max(12, (chart.W - chart.PAD_L - chart.PAD_R) / chart.points.length);
                    return (
                      <g
                        key={pt.rec.id}
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={() => setActiveIdx(idx)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={pt.x - colW / 2}
                          y={chart.PAD_T}
                          width={colW}
                          height={chart.H - chart.PAD_T - chart.PAD_B}
                          fill="transparent"
                        />
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isSelected ? 5.5 : 3}
                          fill={isSelected ? '#FFFFFF' : dotColor}
                          stroke={dotColor}
                          strokeWidth={isSelected ? 2.5 : 0}
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>

              {stats.count > 0 && (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-2">
                    <p className="text-[10px] font-medium text-[#777777]">{isUr ? 'بلند' : 'High'}</p>
                    <p className="text-xs font-bold text-[#0B7A43] tabular-nums truncate">
                      {stats.highest ? formatPrice(stats.highest.price) : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-2">
                    <p className="text-[10px] font-medium text-[#777777]">{isUr ? 'کم' : 'Low'}</p>
                    <p className="text-xs font-bold text-[#DC2626] tabular-nums truncate">
                      {stats.lowest ? formatPrice(stats.lowest.price) : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-2">
                    <p className="text-[10px] font-medium text-[#777777]">{isUr ? 'اوسط' : 'Avg'}</p>
                    <p className="text-xs font-bold text-[#171717] tabular-nums truncate">
                      {stats.average !== null ? formatPrice(stats.average) : '—'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* D. PRICE CALCULATOR (Tool-specific existing calculator, untouched formulas) */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B7A43] px-1">
          {isUr ? 'قیمت کیلکولیٹر' : 'Price Calculator'}
        </p>
        {calculatorSlot}
      </div>

      {/* E. DAILY REPORT / HISTORY */}
      {showAnalyticsAndHistory && (
        <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B7A43]">
                {isUr ? 'روزانہ رپورٹ / ہسٹری' : 'Daily Report / History'}
              </p>
              <p className="text-xs text-[#777777]">
                {reportRows.length} {isUr ? 'دستیاب ریکارڈز' : 'available record(s)'} ·{' '}
                {isUr ? activeComparison.labelUr : activeComparison.labelEn}
              </p>
            </div>
          </div>

          {reportRows.length === 0 ? (
            <p className="text-xs text-[#777777] py-3">
              {isUr ? 'اس مدت میں کوئی تاریخی ریکارڈ دستیاب نہیں۔' : 'No historical records available for this period.'}
            </p>
          ) : (
            <>
              <div className="overflow-x-auto border border-[#C4E2D2] rounded-xl">
                <table className="w-full text-xs">
                  <thead className="bg-[#E8F5EC] text-[#0B7A43]">
                    <tr>
                      <th className="py-2 px-2.5 text-start font-bold whitespace-nowrap">
                        {isUr ? 'تاریخ' : 'Date'}
                      </th>
                      <th className="py-2 px-2.5 text-end font-bold whitespace-nowrap">
                        {isUr ? 'قیمت' : 'Price'}
                      </th>
                      <th className="py-2 px-2.5 text-end font-bold whitespace-nowrap">
                        {isUr ? 'فرق' : 'Diff'}
                      </th>
                      <th className="py-2 px-2.5 text-end font-bold whitespace-nowrap">%</th>
                      <th className="py-2 px-2.5 text-center font-bold whitespace-nowrap">
                        {isUr ? 'رجحان' : 'Trend'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8F5EC] bg-white">
                    {visibleRows.map((row) => {
                      const pal = trendColors(row.diff === null ? 'none' : row.direction);
                      const rowSeriesLabel = getHistorySeriesLabel(getHistorySeriesKey(row.rec), lang);
                      return (
                        <tr key={row.rec.id}>
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <p className="font-semibold text-[#171717] tabular-nums">
                              {formatDateDDMMYYYY(row.rec.date)}
                            </p>
                            <p className="text-[10px] text-[#777777] truncate max-w-[160px]" title={row.rec.sourceName}>
                              {rowSeriesLabel}
                            </p>
                          </td>
                          <td className="py-2 px-2.5 text-end font-bold text-[#171717] tabular-nums whitespace-nowrap">
                            {formatPrice(row.rec.price)}
                          </td>
                          <td className={`py-2 px-2.5 text-end font-semibold tabular-nums whitespace-nowrap ${pal.text}`}>
                            {row.diff === null
                              ? '—'
                              : `${row.diff > 0 ? '+' : row.diff < 0 ? '-' : ''}${formatDelta(Math.abs(row.diff))}`}
                          </td>
                          <td className={`py-2 px-2.5 text-end font-semibold tabular-nums whitespace-nowrap ${pal.text}`}>
                            {row.pct === null
                              ? '—'
                              : `${row.pct > 0 ? '+' : ''}${row.pct.toFixed(2)}%`}
                          </td>
                          <td className="py-2 px-2.5 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${pal.badge}`}
                            >
                              {row.diff !== null && (
                                <TrendIcon dir={row.direction} className="w-3 h-3" />
                              )}
                              <span>{row.diff === null ? '—' : pal.label}</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {reportRows.length > DEFAULT_VISIBLE_ROWS && (
                <button
                  type="button"
                  onClick={() => setShowAllRows((v) => !v)}
                  className="w-full min-h-[40px] rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] hover:bg-[#E8F5EC] text-[#0B7A43] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {showAllRows ? (
                    <>
                      <ChevronUp className="w-4 h-4" />
                      <span>{isUr ? 'کم دکھائیں' : 'Show Less'}</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" />
                      <span>
                        {isUr
                          ? `مزید دکھائیں (${reportRows.length} مکمل ریکارڈز)`
                          : `Show More (${reportRows.length} total)`}
                      </span>
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </section>
      )}

      {afterHistorySlot}
    </div>
  );
}
