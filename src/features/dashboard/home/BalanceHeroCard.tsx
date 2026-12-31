import { useEffect, useState } from 'react';
import {
  Home,
  Menu,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react';
import { ApnaHisabLogo } from '../../../core/components/ApnaHisabLogo';

export interface RateCardItem {
  id: 'petrol' | 'gold' | 'dollar';
  label: string;
  value: string;
  unit: string;
  updatedAt: string;
  isStale?: boolean;
  icon: LucideIcon;
  onClick: () => void;
}

interface BalanceHeroCardProps {
  brandName: string;
  locationLabel: string;
  languageToggleLabel: string;
  menuLabel?: string;
  balanceLabel: string;
  balanceValue: string;
  totalSavedLabel?: string;
  totalSavedValue?: string;
  hideBalances: boolean;
  hideBalanceLabel: string;
  showBalanceLabel: string;
  homeLabel: string;
  refreshLabel: string;
  loadingLabel: string;
  isRefreshing: boolean;
  rateCards: RateCardItem[];
  noticeText: string;
  onToggleLanguage: () => void;
  onToggleHideBalances: () => void;
  onGoHome: () => void;
  onRefreshRates: () => void;
  onOpenMenu: () => void;
}

/**
 * Format a Date object using the device's local date and time as:
 *   "DD-MM-YYYY | HH:MM AM/PM"  (e.g. "27-12-2026 | 04:09 AM")
 */
export function formatLocalDateTime(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours24 = date.getHours();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = String(hours24 % 12 || 12).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}-${month}-${year} | ${hours12}:${minutes} ${period}`;
}

/**
 * Pure presentation layer for the green top header & live Date/Time bar.
 * Contains no accounting calculations or API fetching logic.
 */
export function BalanceHeroCard({
  brandName,
  locationLabel,
  languageToggleLabel,
  menuLabel = 'Menu',
  homeLabel,
  refreshLabel,
  loadingLabel,
  isRefreshing,
  rateCards,
  noticeText,
  onToggleLanguage,
  onGoHome,
  onRefreshRates,
  onOpenMenu,
}: BalanceHeroCardProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="bg-[#1E7A4C] text-white rounded-b-[20px] px-3.5 pt-3 pb-3.5 -mx-3">
      {/* Compact Header Row: Left Logo & App Name | Right Controls + Three-Line Menu */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ApnaHisabLogo size={32} inverted />
          <div className="min-w-0">
            <p className="text-[13px] font-bold tracking-tight text-white truncate leading-tight">
              {brandName}
            </p>
            <p className="text-[10px] text-[#E8F5F0] truncate leading-tight">{locationLabel}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onRefreshRates}
            disabled={isRefreshing}
            className="w-8 h-8 rounded-lg bg-white/15 border border-white/20 hover:bg-white/25 text-white inline-flex items-center justify-center disabled:opacity-60 transition-colors cursor-pointer"
            aria-label={refreshLabel}
            title={isRefreshing ? loadingLabel : refreshLabel}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            className="h-8 px-1.5 rounded-lg bg-white/15 border border-white/20 hover:bg-white/25 text-[10.5px] font-bold text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            {languageToggleLabel}
          </button>

          <button
            type="button"
            onClick={onOpenMenu}
            className="w-8 h-8 rounded-lg bg-white/15 border border-white/20 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
            aria-label={menuLabel}
            title={menuLabel}
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Date & Time row: Live device local Date & Time (left) + prominent orange Home button (right) */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <time
            dateTime={now.toISOString()}
            dir="ltr"
            className="inline-block text-[13.5px] sm:text-base font-extrabold tracking-tight text-white tabular-nums leading-tight whitespace-nowrap"
          >
            {formatLocalDateTime(now)}
          </time>
        </div>

        <button
          type="button"
          onClick={onGoHome}
          className="h-9 px-3 rounded-xl bg-[#FF7A00] hover:bg-[#e56d00] active:scale-[0.98] text-xs font-bold text-white inline-flex items-center gap-1.5 transition-colors transition-transform whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>{homeLabel}</span>
        </button>
      </div>

      {/* Three compact white market rate cards in one row */}
      <div className="grid grid-cols-3 gap-2 mt-3 items-stretch">
        {rateCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              className="rounded-xl bg-white border border-[#E5E7EB] hover:border-[#1E7A4C] p-2 text-start transition-colors cursor-pointer flex flex-col justify-between min-w-0 h-full"
            >
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#E8F5F0] text-[#1E7A4C] flex items-center justify-center shrink-0">
                  <Icon className="w-3 h-3" strokeWidth={2.2} />
                </span>
                <span className="text-[10.5px] font-bold text-[#171717] truncate">
                  {card.label}
                </span>
              </div>
              <p className="text-[11px] font-extrabold text-[#1E7A4C] tabular-nums mt-1.5 truncate leading-tight">
                {card.value}
              </p>
              <p className="text-[9px] text-[#6B7280] truncate leading-tight mt-0.5">
                {card.unit}
              </p>
              {card.updatedAt && (
                <p
                  className={`text-[8.5px] truncate leading-tight mt-0.5 tabular-nums ${
                    card.isStale ? 'font-semibold text-[#B45309]' : 'text-[#6B7280]'
                  }`}
                  title={card.updatedAt}
                >
                  {card.updatedAt}
                </p>
              )}
            </button>
          );
        })}
      </div>

      <p className="text-[9.5px] text-[#E8F5F0]/90 mt-2 leading-snug truncate">{noticeText}</p>
    </section>
  );
}
