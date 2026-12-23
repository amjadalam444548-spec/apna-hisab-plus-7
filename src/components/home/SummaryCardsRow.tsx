export interface SummaryCardItem {
  id: string;
  label: string;
  value: string;
  emphasize?: boolean;
  onClick?: () => void;
}

interface SummaryCardsRowProps {
  items: SummaryCardItem[];
}

/**
 * Pure presentation layer for the three small financial summary cards:
 * Total Saved | Total Spent | Cash in Hand.
 */
export function SummaryCardsRow({ items }: SummaryCardsRowProps) {
  return (
    <section aria-label="Financial summary" className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
      {items.map((item) => {
        const className =
          'bg-white border border-[#C4E2D2] rounded-xl p-3 sm:p-4 min-w-0 text-start transition-colors';
        const content = (
          <>
            <p className="text-[11px] sm:text-xs font-medium text-[#777777] truncate">
              {item.label}
            </p>
            <p
              className={`text-sm sm:text-lg font-bold tabular-nums mt-1 truncate ${
                item.emphasize ? 'text-[#087A43]' : 'text-[#171717]'
              }`}
            >
              {item.value}
            </p>
          </>
        );

        if (item.onClick) {
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`${className} hover:border-[#087A43] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087A43]`}
            >
              {content}
            </button>
          );
        }

        return (
          <div key={item.id} className={className}>
            {content}
          </div>
        );
      })}
    </section>
  );
}
