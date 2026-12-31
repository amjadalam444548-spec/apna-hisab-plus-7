import { History, MapPin, type LucideIcon } from 'lucide-react';

export interface ToolCardItem {
  id: string;
  title: string;
  subtitle: string;
  value: string;
  icon: LucideIcon;
  /** Optional 0–100 progress value rendered as a quiet bar when applicable */
  progressPercent?: number;
  onClick: () => void;
}

interface ToolCardGridProps {
  heading: string;
  historyLabel: string;
  myMapsLabel: string;
  items: ToolCardItem[];
  onOpenHistory: () => void;
  onOpenMyMaps: () => void;
}

/**
 * Compact mobile-app Main Tools section inside the 430px container.
 * Top right button is strictly "My Maps" (#1E7A4C dark green, white MapPin icon).
 * Add Transaction button is intentionally removed from the Home page top.
 */
export function ToolCardGrid({
  heading,
  historyLabel,
  myMapsLabel,
  items,
  onOpenHistory,
  onOpenMyMaps,
}: ToolCardGridProps) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <h1 className="text-[15px] font-bold text-[#171717] truncate">{heading}</h1>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenHistory}
            className="h-8 px-2.5 rounded-xl bg-white border border-[#E5E7EB] hover:bg-[#E8F5F0] hover:border-[#1E7A4C] text-[#1E7A4C] text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            <span>{historyLabel}</span>
          </button>
          <button
            type="button"
            onClick={onOpenMyMaps}
            className="h-8 px-3 rounded-xl bg-[#1E7A4C] hover:bg-[#17613c] text-white text-xs font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-white shrink-0" />
            <span>{myMapsLabel}</span>
          </button>
        </div>
      </div>

      {/* Compact white tool cards — small circular green icon left, title/subtitle/value right */}
      <div className="grid grid-cols-2 gap-2 items-stretch">
        {items.map((tool) => {
          const Icon = tool.icon;
          const hasProgress =
            typeof tool.progressPercent === 'number' && Number.isFinite(tool.progressPercent);
          const clampedPct = hasProgress
            ? Math.min(100, Math.max(0, Math.round(tool.progressPercent!)))
            : 0;

          return (
            <button
              key={tool.id}
              type="button"
              onClick={tool.onClick}
              className="group bg-white border border-[#E5E7EB] hover:border-[#1E7A4C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E7A4C] rounded-xl p-2 sm:p-2.5 text-start active:scale-[0.99] transition-colors transition-transform flex items-start gap-2 sm:gap-2.5 min-w-0 cursor-pointer"
            >
              <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-[#E8F5F0] text-[#1E7A4C] flex items-center justify-center shrink-0 mt-0.5">
                <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" strokeWidth={2.1} />
              </span>

              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center justify-between gap-1">
                  <h2 className="text-[12px] sm:text-[12.5px] font-bold text-[#171717] leading-tight truncate">
                    {tool.title}
                  </h2>
                  {hasProgress && (
                    <span className="text-[10px] font-bold text-[#1E7A4C] tabular-nums shrink-0">
                      {clampedPct}%
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-[#6B7280] leading-[1.25] line-clamp-2 break-words">
                  {tool.subtitle}
                </p>
                <p className="text-[11px] font-bold text-[#1E7A4C] tabular-nums pt-0.5 truncate">
                  {tool.value}
                </p>
                {hasProgress && (
                  <div
                    className="w-full h-1.5 rounded-full bg-[#E8F5F0] overflow-hidden mt-1"
                    role="progressbar"
                    aria-valuenow={clampedPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={tool.title}
                  >
                    <div
                      className="h-full bg-[#1E7A4C] rounded-full transition-all duration-300"
                      style={{ width: `${clampedPct}%` }}
                    />
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
