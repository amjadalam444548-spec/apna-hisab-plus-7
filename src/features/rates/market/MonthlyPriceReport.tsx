import { useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Minus,
  RefreshCw,
} from 'lucide-react';
import type { Language, PriceHistoryRecord } from '../../../core/types/types';
import {
  addDaysISO,
  computePriceReportStats,
  detectMixedSeries,
  filterRecordsByRange,
  getHistorySeriesKey,
  getHistorySeriesLabel,
  getTodayPktISO,
  type RangePreset,
} from '../../../services/storage/marketHistory';
import { formatDateDDMMYYYY } from '../../../services/calculations/savingsAccounting';

interface MonthlyPriceReportProps {
  title: string;
  records: PriceHistoryRecord[];
  loading: boolean;
  error?: string | null;
  lang: Language;
  formatPrice: (price: number) => string;
  formatDelta: (diff: number) => string;
  unitLabel: string;
  onSyncHistory: () => void;
  /** Expected days in a complete 30-day report (e.g., 28 for daily FX/Gold, or note for fortnightly OGRA) */
  expectedMinFor30d?: number;
  incompleteNote?: string;
}

/**
 * Reusable Monthly Price Report section with date range filters (7d/15d/30d/Custom),
 * interactive dependency-free SVG line chart, summary statistics, and daily history table.
 */
export function MonthlyPriceReport({
  title,
  records,
  loading,
  error,
  lang,
  formatPrice,
  formatDelta,
  unitLabel,
  onSyncHistory,
  expectedMinFor30d = 26,
  incompleteNote,
}: MonthlyPriceReportProps) {
  const isUr = lang === 'ur';
  const rawGradId = useId();
  const gradId = `grad-${rawGradId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const todayPktIso = getTodayPktISO();
  const [preset, setPreset] = useState<RangePreset>('30d');
  const [customStart, setCustomStart] = useState(() => addDaysISO(todayPktIso, -29));
  const [customEnd, setCustomEnd] = useState(() => todayPktIso);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [showAllRows, setShowAllRows] = useState(false);

  const filtered = useMemo(
    () => filterRecordsByRange(records, preset, customStart, customEnd, todayPktIso),
    [records, preset, customStart, customEnd, todayPktIso]
  );

  const mixedReport = useMemo(() => detectMixedSeries(filtered), [filtered]);
  const stats = useMemo(() => computePriceReportStats(filtered), [filtered]);

  const isIncomplete30d = preset === '30d' && filtered.length < expectedMinFor30d;

  // Build SVG coordinate geometry
  const chart = useMemo(() => {
    const W = 640;
    const H = 220;
    const PAD_L = 62;
    const PAD_R = 16;
    const PAD_T = 18;
    const PAD_B = 34;
    const innerW = W - PAD_L - PAD_R;
    const innerH = H - PAD_T - PAD_B;

    if (filtered.length === 0) {
      return { W, H, PAD_L, PAD_R, PAD_T, PAD_B, points: [], linePath: '', areaPath: '', yTicks: [] };
    }

    const prices = filtered.map((r) => r.price);
    let minVal = Math.min(...prices);
    let maxVal = Math.max(...prices);
    if (Math.abs(maxVal - minVal) < 0.0001) {
      const pad = Math.max(1, minVal * 0.01);
      minVal -= pad;
      maxVal += pad;
    } else {
      const pad = (maxVal - minVal) * 0.12;
      minVal -= pad;
      maxVal += pad;
    }
    const span = maxVal - minVal;

    const points = filtered.map((rec, i) => {
      const x =
        filtered.length === 1
          ? PAD_L + innerW / 2
          : PAD_L + (i / (filtered.length - 1)) * innerW;
      const y = PAD_T + innerH - ((rec.price - minVal) / span) * innerH;
      const prev = i > 0 ? filtered[i - 1] : null;
      const diff = prev ? rec.price - prev.price : 0;
      const pct = prev && prev.price > 0 ? (diff / prev.price) * 100 : 0;
      const dir: 'up' | 'down' | 'unchanged' =
        !prev || Math.abs(diff) < 0.0001 ? 'unchanged' : diff > 0 ? 'up' : 'down';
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
  }, [filtered]);

  const inspected =
    activeIdx !== null && chart.points[activeIdx]
      ? chart.points[activeIdx]
      : chart.points.length > 0
        ? chart.points[chart.points.length - 1]
        : null;

  // X-axis label indices (up to 5 clean ticks)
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

  const tableRows = useMemo(() => {
    const withChanges = chart.points.map((p) => p);
    return [...withChanges].reverse();
  }, [chart.points]);
  const visibleRows = showAllRows ? tableRows : tableRows.slice(0, 7);

  const periodDir =
    stats.periodDiff === null
      ? 'none'
      : Math.abs(stats.periodDiff) < 0.0001
        ? 'unchanged'
        : stats.periodDiff > 0
          ? 'up'
          : 'down';

  return (
    <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-4">
      {/* Header + Sync button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#087A43]">
            {isUr ? 'ماہانہ قیمت رپورٹ' : 'Monthly Price Report'}
          </h2>
          <p className="text-xs text-[#777777]">
            {title} · {unitLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={onSyncHistory}
          disabled={loading}
          className="min-h-[38px] px-3 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] hover:bg-[#d8eedf] text-[#087A43] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? (isUr ? 'اپڈیٹ ہو رہا ہے...' : 'Syncing...') : isUr ? 'ہسٹری اپڈیٹ' : 'Sync History'}</span>
        </button>
      </div>

      {/* Date Range Filter Tabs */}
      <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#E8F5EC] rounded-xl">
        {(
          [
            { id: '7d', en: '7 Days', ur: '7 دن' },
            { id: '15d', en: '15 Days', ur: '15 دن' },
            { id: '30d', en: '30 Days', ur: '30 دن' },
            { id: 'custom', en: 'Custom', ur: 'مخصوص' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setPreset(tab.id);
              setActiveIdx(null);
            }}
            className={`min-h-[36px] rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              preset === tab.id
                ? 'bg-white text-[#087A43] shadow-sm'
                : 'text-[#777777] hover:text-[#171717]'
            }`}
          >
            {isUr ? tab.ur : tab.en}
          </button>
        ))}
      </div>

      {preset === 'custom' && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#777777] mb-1">
              {isUr ? 'شروع تاریخ' : 'From Date'}
            </label>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#777777] mb-1">
              {isUr ? 'آخری تاریخ' : 'To Date'}
            </label>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-xl border border-[#C4E2D2] bg-white text-xs font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#087A43]"
            />
          </div>
        </div>
      )}

      {/* Honest Data Completeness / Mixed Series / Error Notice */}
      {(error || isIncomplete30d || mixedReport.isMixed || mixedReport.hasUnclassified) && (
        <div className="flex items-start gap-2 text-xs text-[#777777] bg-[#FFF8F0] border border-[#C4E2D2] rounded-xl p-2.5">
          <AlertCircle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            {error && <p className="text-[#EA580C] font-semibold">{error}</p>}
            {mixedReport.isMixed && (
              <p className="text-[#92400E] font-medium">
                {isUr
                  ? `مختلف ذرائع شامل ہیں (${mixedReport.seriesKeys.map((k) => getHistorySeriesLabel(k, lang)).join('، ')})۔`
                  : `Mixed source types detected (${mixedReport.seriesKeys.map((k) => getHistorySeriesLabel(k, lang)).join(', ')}).`}
              </p>
            )}
            {!mixedReport.isMixed && mixedReport.hasUnclassified && (
              <p>
                {isUr
                  ? 'کچھ پرانے ریکارڈز کی درجہ بندی دستیاب نہیں ہے۔'
                  : 'Some legacy records lack verified source classification.'}
              </p>
            )}
            {isIncomplete30d && (
              <p>
                {incompleteNote ||
                  (isUr
                    ? `اس مدت میں ${filtered.length} حقیقی ریکارڈ دستیاب ہیں (نامکمل 30 روزہ ہسٹری)۔ غائب تاریخوں کے فرضی ریٹ شامل نہیں کیے جاتے۔`
                    : `Showing ${filtered.length} real retrieved record${filtered.length === 1 ? '' : 's'} — incomplete 30-day history. Missing dates are never fabricated.`)}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Interactive Chart */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-8 text-center space-y-1">
          <p className="text-sm font-semibold text-[#171717]">
            {loading
              ? isUr ? 'تاریخی قیمتیں لوڈ ہو رہی ہیں...' : 'Loading historical prices...'
              : isUr ? 'اس مدت کے لیے کوئی محفوظ ریکارڈ موجود نہیں' : 'No historical records available for this range'}
          </p>
          <p className="text-xs text-[#777777]">
            {isUr
              ? 'حقیقی ڈیٹا حاصل کرنے کے لیے "ہسٹری اپڈیٹ" دبائیں۔'
              : 'Tap "Sync History" to retrieve real historical records from the API.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Active / Inspected Date Readout */}
          {inspected && (
            <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-[#087A43] tabular-nums">
                  {formatDateDDMMYYYY(inspected.rec.date)}
                </span>
                <span className="text-[#777777] mx-1.5">·</span>
                <span className="text-[#525252] font-medium">
                  {getHistorySeriesLabel(getHistorySeriesKey(inspected.rec), lang)}
                </span>
                <span className="text-[#777777] mx-1.5">·</span>
                <span className="text-[#777777]">{inspected.rec.sourceName}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-extrabold text-[#171717] tabular-nums">
                  {formatPrice(inspected.rec.price)}
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 font-bold tabular-nums ${
                    inspected.dir === 'up'
                      ? 'text-[#087A43]'
                      : inspected.dir === 'down'
                        ? 'text-[#EA580C]'
                        : 'text-[#777777]'
                  }`}
                >
                  {inspected.dir === 'up' ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : inspected.dir === 'down' ? (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  ) : (
                    <Minus className="w-3.5 h-3.5" />
                  )}
                  {inspected.dir === 'unchanged'
                    ? '0.00%'
                    : `${inspected.diff > 0 ? '+' : ''}${formatDelta(inspected.diff)} (${inspected.pct > 0 ? '+' : ''}${inspected.pct.toFixed(2)}%)`}
                </span>
              </div>
            </div>
          )}

          {/* Responsive SVG Line Chart */}
          <div className="w-full overflow-x-auto no-scrollbar" dir="ltr">
            <svg
              viewBox={`0 0 ${chart.W} ${chart.H}`}
              className="w-full min-w-[300px] h-auto select-none"
              role="img"
              aria-label={title}
            >
              <defs>
                <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#087A43" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#087A43" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Y-axis gridlines & labels */}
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

              {/* Area fill */}
              {chart.areaPath && (
                <path
                  d={chart.areaPath}
                  fill={`url(#${gradId})`}
                />
              )}

              {/* Line stroke */}
              {chart.linePath && (
                <path
                  d={chart.linePath}
                  fill="none"
                  stroke="#087A43"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Vertical crosshair on inspected point */}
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

              {/* X-axis tick labels */}
              {xTickIndices.map((idx) => {
                const pt = chart.points[idx];
                if (!pt) return null;
                const dmy = formatDateDDMMYYYY(pt.rec.date).slice(0, 5);
                return (
                  <text
                    key={idx}
                    x={pt.x}
                    y={chart.H - 12}
                    textAnchor="middle"
                    className="fill-[#777777] text-[10px] font-medium"
                  >
                    {dmy}
                  </text>
                );
              })}

              {/* Interactive points & wide hit columns */}
              {chart.points.map((pt, idx) => {
                const isSelected = inspected?.rec.date === pt.rec.date;
                const dotColor =
                  pt.dir === 'up'
                    ? '#087A43'
                    : pt.dir === 'down'
                      ? '#EA580C'
                      : '#777777';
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
          <p className="text-[11px] text-[#777777] text-center">
            {isUr
              ? 'تفصیل دیکھنے کے لیے کسی بھی تاریخ پر ٹیپ یا ہوور کریں'
              : 'Tap or hover any point on the chart to inspect that date'}
          </p>
        </div>
      )}

      {/* Summary Statistics Grid */}
      {stats.count > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3">
            <p className="text-[11px] font-medium text-[#777777]">
              {isUr ? 'زیادہ سے زیادہ قیمت' : 'Highest Price'}
            </p>
            <p className="text-sm font-bold text-[#087A43] tabular-nums mt-0.5 truncate">
              {stats.highest ? formatPrice(stats.highest.price) : '—'}
            </p>
            {stats.highest && (
              <p className="text-[10px] text-[#777777] tabular-nums">
                {formatDateDDMMYYYY(stats.highest.date)}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3">
            <p className="text-[11px] font-medium text-[#777777]">
              {isUr ? 'کم سے کم قیمت' : 'Lowest Price'}
            </p>
            <p className="text-sm font-bold text-[#EA580C] tabular-nums mt-0.5 truncate">
              {stats.lowest ? formatPrice(stats.lowest.price) : '—'}
            </p>
            {stats.lowest && (
              <p className="text-[10px] text-[#777777] tabular-nums">
                {formatDateDDMMYYYY(stats.lowest.date)}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] p-3">
            <p className="text-[11px] font-medium text-[#777777]">
              {isUr ? 'اوسط قیمت' : 'Average Price'}
            </p>
            <p className="text-sm font-bold text-[#171717] tabular-nums mt-0.5 truncate">
              {stats.average !== null ? formatPrice(stats.average) : '—'}
            </p>
            <p className="text-[10px] text-[#777777] tabular-nums">
              {stats.count} {isUr ? 'ریکارڈز' : 'records'}
            </p>
          </div>

          <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-3">
            <p className="text-[11px] font-medium text-[#087A43]">
              {isUr ? 'پہلی دستیاب قیمت' : 'First Available'}
            </p>
            <p className="text-sm font-bold text-[#171717] tabular-nums mt-0.5 truncate">
              {stats.first ? formatPrice(stats.first.price) : '—'}
            </p>
            {stats.first && (
              <p className="text-[10px] text-[#777777] tabular-nums">
                {formatDateDDMMYYYY(stats.first.date)}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-3">
            <p className="text-[11px] font-medium text-[#087A43]">
              {isUr ? 'آخری دستیاب قیمت' : 'Last Available'}
            </p>
            <p className="text-sm font-bold text-[#171717] tabular-nums mt-0.5 truncate">
              {stats.last ? formatPrice(stats.last.price) : '—'}
            </p>
            {stats.last && (
              <p className="text-[10px] text-[#777777] tabular-nums">
                {formatDateDDMMYYYY(stats.last.date)}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] p-3">
            <p className="text-[11px] font-medium text-[#087A43]">
              {isUr ? 'مدت تبدیلی (%)' : 'Period Change'}
            </p>
            <p
              className={`text-sm font-bold tabular-nums mt-0.5 inline-flex items-center gap-1 ${
                periodDir === 'up'
                  ? 'text-[#087A43]'
                  : periodDir === 'down'
                    ? 'text-[#EA580C]'
                    : 'text-[#777777]'
              }`}
            >
              {periodDir === 'up' ? (
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              ) : periodDir === 'down' ? (
                <ArrowDownRight className="w-4 h-4 shrink-0" />
              ) : (
                <Minus className="w-4 h-4 shrink-0" />
              )}
              <span>
                {stats.periodPct !== null
                  ? `${stats.periodPct > 0 ? '+' : ''}${stats.periodPct.toFixed(2)}%`
                  : '0.00%'}
              </span>
            </p>
            {stats.periodDiff !== null && (
              <p className="text-[10px] text-[#777777] tabular-nums truncate">
                {stats.periodDiff > 0 ? '+' : ''}
                {formatDelta(stats.periodDiff)}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Daily Records Table (newest first) */}
      {tableRows.length > 0 && (
        <div className="space-y-2 pt-1">
          <h3 className="text-xs font-bold text-[#777777]">
            {isUr ? 'روزانہ قیمتوں کا ریکارڈ' : 'Daily Price Log'}
          </h3>
          <div className="divide-y divide-[#E8F5EC] border border-[#C4E2D2] rounded-xl overflow-hidden">
            {visibleRows.map((row) => (
              <div
                key={row.rec.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs bg-white"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-[#171717] tabular-nums block">
                    {formatDateDDMMYYYY(row.rec.date)}
                  </span>
                  <span className="text-[10px] text-[#777777] block truncate" title={row.rec.sourceName}>
                    {getHistorySeriesLabel(getHistorySeriesKey(row.rec), lang)}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-bold text-[#171717] tabular-nums">
                    {formatPrice(row.rec.price)}
                  </span>
                  <span
                    className={`min-w-[74px] text-end font-bold tabular-nums ${
                      row.dir === 'up'
                        ? 'text-[#087A43]'
                        : row.dir === 'down'
                          ? 'text-[#EA580C]'
                          : 'text-[#777777]'
                    }`}
                  >
                    {row.dir === 'unchanged'
                      ? '0.00%'
                      : `${row.pct > 0 ? '+' : ''}${row.pct.toFixed(2)}%`}
                  </span>
                </div>
              </div>
            ))}
          </div>
          {tableRows.length > 7 && (
            <button
              type="button"
              onClick={() => setShowAllRows((v) => !v)}
              className="w-full min-h-[38px] rounded-xl bg-[#FFF8F0] border border-[#C4E2D2] text-[#087A43] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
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
                      ? `تمام ${tableRows.length} ریکارڈ دکھائیں`
                      : `Show All ${tableRows.length} Records`}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
