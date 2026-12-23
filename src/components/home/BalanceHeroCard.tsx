import { useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Home,
  Info,
  Mail,
  RefreshCw,
  Shield,
  User,
  type LucideIcon,
} from 'lucide-react';
import type { ProfileSubPage } from '../../types';
import { ApnaHisabLogo } from '../ApnaHisabLogo';

export interface RateCardItem {
  id: 'petrol' | 'gold' | 'dollar';
  label: string;
  value: string;
  unit: string;
  updatedAt: string;
  icon: LucideIcon;
  onClick: () => void;
}

interface BalanceHeroCardProps {
  brandName: string;
  locationLabel: string;
  languageToggleLabel: string;
  profileLabel: string;
  profileAvatarUrl?: string;
  profileName?: string;
  profileTitle: string;
  aboutLabel: string;
  privacyLabel: string;
  contactLabel: string;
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
  onOpenProfileSection: (section: ProfileSubPage) => void;
}

/**
 * Pure presentation layer for the green top header & Available Balance section.
 * Contains no accounting calculations or API fetching logic.
 */
export function BalanceHeroCard({
  brandName,
  locationLabel,
  languageToggleLabel,
  profileLabel,
  profileAvatarUrl,
  profileName,
  profileTitle,
  aboutLabel,
  privacyLabel,
  contactLabel,
  balanceLabel,
  balanceValue,
  totalSavedLabel,
  totalSavedValue,
  hideBalances,
  hideBalanceLabel,
  showBalanceLabel,
  homeLabel,
  refreshLabel,
  loadingLabel,
  isRefreshing,
  rateCards,
  noticeText,
  onToggleLanguage,
  onToggleHideBalances,
  onGoHome,
  onRefreshRates,
  onOpenProfileSection,
}: BalanceHeroCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  return (
    <section className="bg-[#1E7A4C] text-white rounded-b-[20px] px-3.5 pt-3 pb-3.5 -mx-3">
      {/* Compact Header Row: Left Logo & App Name | Right Total PKR Box + Controls */}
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
          {totalSavedValue && (
            <div className="px-2 py-1 rounded-lg bg-white/15 border border-white/20 text-end leading-tight max-w-[106px]">
              <p className="text-[8.5px] font-medium text-[#E8F5F0] truncate">
                {totalSavedLabel || 'Total'}
              </p>
              <p className="text-[10.5px] font-extrabold text-white tabular-nums truncate">
                {totalSavedValue}
              </p>
            </div>
          )}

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

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="w-8 h-8 rounded-lg bg-white/15 border border-white/20 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={profileLabel}
            >
              {profileAvatarUrl ? (
                <img
                  src={profileAvatarUrl}
                  alt={profileName || 'Profile'}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <User className="w-3.5 h-3.5" />
              )}
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute end-0 mt-1.5 w-48 rounded-xl bg-white border border-[#E5E7EB] shadow-lg overflow-hidden z-50 text-[#171717]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenProfileSection('about');
                  }}
                  className="w-full min-h-[40px] px-3.5 flex items-center gap-2 text-xs font-semibold hover:bg-[#E8F5F0] transition-colors cursor-pointer text-start"
                >
                  <Info className="w-3.5 h-3.5 text-[#1E7A4C]" />
                  <span>{aboutLabel}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenProfileSection('privacy');
                  }}
                  className="w-full min-h-[40px] px-3.5 flex items-center gap-2 text-xs font-semibold hover:bg-[#E8F5F0] border-t border-[#F5F5F5] transition-colors cursor-pointer text-start"
                >
                  <Shield className="w-3.5 h-3.5 text-[#1E7A4C]" />
                  <span>{privacyLabel}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenProfileSection('contact');
                  }}
                  className="w-full min-h-[40px] px-3.5 flex items-center gap-2 text-xs font-semibold hover:bg-[#E8F5F0] border-t border-[#F5F5F5] transition-colors cursor-pointer text-start"
                >
                  <Mail className="w-3.5 h-3.5 text-[#1E7A4C]" />
                  <span>{contactLabel}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenProfileSection('main');
                  }}
                  className="w-full min-h-[40px] px-3.5 flex items-center gap-2 text-xs font-semibold text-[#6B7280] hover:bg-[#F5F5F5] border-t border-[#F5F5F5] transition-colors cursor-pointer text-start"
                >
                  <User className="w-3.5 h-3.5 text-[#1E7A4C]" />
                  <span>{profileTitle}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Balance row: Available Balance (left) + prominent orange Home button (right) */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-semibold text-[#E8F5F0] leading-none">
            {balanceLabel}
          </p>
          <div className="flex items-center gap-1.5 mt-1 min-w-0">
            <p className="text-xl font-extrabold tracking-tight text-white tabular-nums leading-tight truncate">
              {balanceValue}
            </p>
            <button
              type="button"
              onClick={onToggleHideBalances}
              className="w-7 h-7 rounded-lg bg-white/15 border border-white/20 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
              aria-label={hideBalances ? showBalanceLabel : hideBalanceLabel}
              title={hideBalances ? showBalanceLabel : hideBalanceLabel}
            >
              {hideBalances ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
          </div>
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
            </button>
          );
        })}
      </div>

      <p className="text-[9.5px] text-[#E8F5F0]/90 mt-2 leading-snug truncate">{noticeText}</p>
    </section>
  );
}
