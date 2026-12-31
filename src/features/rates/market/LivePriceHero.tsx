import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  type LucideIcon,
} from 'lucide-react';
import type { Language } from '../../../core/types/types';

interface LivePriceHeroProps {
  icon: LucideIcon;
  label: string;
  priceText: string;
  unitLabel: string;
  rateTypeBadge: string;
  sourceName: string;
  classificationLabel?: string;
  effectiveDateText?: string;
  priceTypeLabel?: string;
  lastUpdatedText?: string;
  disclaimer?: string;
  isStale?: boolean;
  isManual?: boolean;
  dailyDiffText?: string | null;
  dailyPctText?: string | null;
  direction: 'up' | 'down' | 'unchanged' | 'none';
  previousDateText?: string | null;
  todayDateText?: string;
  errorText?: string | null;
  lang: Language;
}

/**
 * Unified top live market price card shared across Gold, Petrol, Diesel, and Dollar.
 * Shows today's date, current price, unit, last updated time, source/rate type, and daily movement.
 */
export function LivePriceHero({
  icon: Icon,
  label,
  priceText,
  unitLabel,
  rateTypeBadge,
  sourceName,
  classificationLabel,
  effectiveDateText,
  priceTypeLabel,
  lastUpdatedText,
  disclaimer,
  isStale,
  isManual,
  dailyDiffText,
  dailyPctText,
  direction,
  previousDateText,
  todayDateText,
  errorText,
  lang,
}: LivePriceHeroProps) {
  const isUr = lang === 'ur';

  const movementClasses =
    direction === 'up'
      ? 'bg-[#E8F5EC] border-[#C4E2D2] text-[#087A43]'
      : direction === 'down'
        ? 'bg-[#FFF8F0] border-[#F97316]/40 text-[#EA580C]'
        : 'bg-[#FFF8F0] border-[#C4E2D2] text-[#777777]';

  const MovementIcon =
    direction === 'up'
      ? ArrowUpRight
      : direction === 'down'
        ? ArrowDownRight
        : Minus;

  return (
    <section className="bg-white border border-[#C4E2D2] rounded-2xl p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#E8F5EC] border border-[#C4E2D2] flex items-center justify-center text-[#087A43] shrink-0">
            <Icon className="w-5 h-5" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#777777]">
              {label}
              {todayDateText ? ` · ${todayDateText}` : ''}
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-[#087A43] tabular-nums leading-tight mt-0.5 truncate">
              {priceText}
            </p>
            <p className="text-xs text-[#777777] mt-0.5">{unitLabel}</p>
          </div>
        </div>

        {/* Daily Price Movement */}
        {direction !== 'none' && dailyDiffText && (
          <div
            className={`rounded-xl border px-3 py-2 flex items-center gap-2 shrink-0 ${movementClasses}`}
          >
            <MovementIcon className="w-5 h-5 shrink-0" strokeWidth={2.5} />
            <div className="text-start leading-tight">
              <p className="text-xs font-bold tabular-nums whitespace-nowrap">
                {dailyDiffText}
                {dailyPctText ? ` (${dailyPctText})` : ''}
              </p>
              <p className="text-[10px] opacity-85 mt-0.5 whitespace-nowrap">
                {previousDateText
                  ? isUr
                    ? `بمقابلہ ${previousDateText}`
                    : `vs ${previousDateText}`
                  : isUr
                    ? 'گزشتہ دن کے مقابلے میں'
                    : 'vs previous day'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Quiet unboxed metadata line: Classification · Rate type · Source · Effective date · Last retrieved */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#777777] border-t border-[#E8F5EC] pt-2.5">
        <span className={`font-semibold ${isManual ? 'text-[#F97316]' : isStale ? 'text-[#EA580C]' : 'text-[#087A43]'}`}>
          {rateTypeBadge}
        </span>
        {classificationLabel && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#171717]">{classificationLabel}</span>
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
              {isUr ? 'نافذ:' : 'Effective:'} {effectiveDateText}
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
            {errorText && <p className="text-[#EA580C] font-semibold">{errorText}</p>}
            {disclaimer && <p>{disclaimer}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
