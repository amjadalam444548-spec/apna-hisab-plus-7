import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  ChevronDown,
  HelpCircle,
  Info,
  Landmark,
  LayoutDashboard,
  Settings,
  TrendingUp,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import type {
  AppSettings,
  RouteId,
  SavingsGoal,
} from '../../types/types';
import { NAVIGATION_FOLDERS } from '../../config/navigation';
import { getRoutePath } from '../../config/seoRoutes';
import { ApnaHisabLogo } from '../ApnaHisabLogo';

interface FileFolderMenuProps {
  open: boolean;
  activeRoute: RouteId;
  activeGoalId?: string | null;
  settings: AppSettings;
  goals: SavingsGoal[];
  focusProfileToken: number;
  isOwner?: boolean;
  onClose: () => void;
  onNavigate: (route: RouteId, goalId?: string) => void;
  onReplayOnboarding?: () => void;
}

interface TopLevelNavItem {
  id: string;
  route: RouteId;
  labelEn: string;
  labelUr: string;
  icon: LucideIcon;
  matches: (route: RouteId) => boolean;
}

const RATES_ROUTES = new Set<RouteId>([
  'rates_folder',
  'gold',
  'dollar',
  'petrol',
  'diesel',
  'daily_rashan',
  'currency_exchange',
]);

const HAJJ_ROUTES = new Set<RouteId>([
  'hajj_umrah_folder',
  'hajj',
  'hajj_zakat',
]);

const MONEY_MANAGEMENT_ROUTES = new Set<RouteId>([
  'home_hisab',
  'saving_folder',
  'savings',
  'education',
  'map',
  'goal_detail',
  'my_maps',
]);

const BUSINESS_FOLDER = NAVIGATION_FOLDERS.find((folder) => folder.id === 'business');

const TOP_LEVEL_ITEMS: TopLevelNavItem[] = [
  {
    id: 'dashboard',
    route: 'home',
    labelEn: 'Dashboard',
    labelUr: 'ڈیش بورڈ',
    icon: LayoutDashboard,
    matches: (route) => route === 'home',
  },
  {
    id: 'rates_services',
    route: 'rates_folder',
    labelEn: 'Rates & Services',
    labelUr: 'ریٹس اور سروسز',
    icon: TrendingUp,
    matches: (route) => RATES_ROUTES.has(route),
  },
  {
    id: 'hajj_umrah',
    route: 'hajj_umrah_folder',
    labelEn: 'Hajj and Umrah',
    labelUr: 'حج اور عمرہ',
    icon: Landmark,
    matches: (route) => HAJJ_ROUTES.has(route),
  },
  {
    id: 'money_management',
    route: 'home_hisab',
    labelEn: 'Money Management',
    labelUr: 'مالی انتظام',
    icon: Wallet,
    matches: (route) => MONEY_MANAGEMENT_ROUTES.has(route),
  },
  {
    id: 'reports_account',
    route: 'insights',
    labelEn: 'Reports & Account',
    labelUr: 'رپورٹس اور اکاؤنٹ',
    icon: BarChart3,
    matches: (route) =>
      route === 'history' ||
      route === 'insights' ||
      route.startsWith('insights_'),
  },
  {
    id: 'profile_settings',
    route: 'profile',
    labelEn: 'Profile & Settings',
    labelUr: 'پروفائل اور ترتیبات',
    icon: Settings,
    matches: (route) =>
      route === 'profile' ||
      (route.startsWith('profile_') &&
        route !== 'profile_contact' &&
        route !== 'profile_about'),
  },
  {
    id: 'help_support',
    route: 'profile_contact',
    labelEn: 'Help & Support',
    labelUr: 'مدد اور سپورٹ',
    icon: HelpCircle,
    matches: (route) => route === 'profile_contact',
  },
  {
    id: 'about',
    route: 'profile_about',
    labelEn: 'About Apna Hisab Plus',
    labelUr: 'اپنا حساب پلس کے بارے میں',
    icon: Info,
    matches: (route) => route === 'profile_about',
  },
];

export function FileFolderMenu({
  open,
  activeRoute,
  settings,
  focusProfileToken,
  isOwner = false,
  onClose,
  onNavigate,
}: FileFolderMenuProps) {
  const isUr = settings.language === 'ur';
  const profileLinkRef = useRef<HTMLAnchorElement>(null);
  const isBusinessRoute = activeRoute === 'business' || activeRoute.startsWith('business_');
  const [businessExpanded, setBusinessExpanded] = useState<boolean>(isBusinessRoute);

  useEffect(() => {
    if (isBusinessRoute) {
      setBusinessExpanded(true);
    }
  }, [isBusinessRoute]);

  const visibleBusinessItems = (BUSINESS_FOLDER?.children ?? []).filter(
    (item) =>
      (!item.pakistanOnly || settings.country === 'PK') &&
      (!item.ownerOnly || Boolean(isOwner))
  );

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Prevent background scroll while drawer is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Scroll Profile & Settings into view when opened via focusProfileToken
  useEffect(() => {
    if (!open || focusProfileToken === 0) return;
    const timer = window.setTimeout(() => {
      profileLinkRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, focusProfileToken]);

  if (!open) return null;

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    route: RouteId
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(route);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={isUr ? 'مینو' : 'Navigation menu'}
      onClick={onClose}
    >
      <aside
        className="w-full max-w-[340px] sm:max-w-[360px] h-full bg-[#FFF8F0] flex flex-col shadow-2xl border-s border-[#E6DFD2]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Brand Header */}
        <div className="bg-[#0B7A43] text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <ApnaHisabLogo size={36} inverted />
            <div className="min-w-0">
              <p className="text-[15px] font-extrabold tracking-tight leading-tight truncate">
                Apna Hisab Plus
              </p>
              <p className="text-[11px] text-[#E6F4EC] leading-tight truncate mt-0.5">
                {isUr ? 'اپنا پیسہ، اپنی بچت' : 'Navigation Menu'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isUr ? 'مینو بند کریں' : 'Close menu'}
            className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 hover:bg-white/25 active:scale-[0.97] text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Navigation Menu Items + Restored Business Hisab Folder */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-3.5">
          <nav aria-label={isUr ? 'مرکزی مینو' : 'Main menu'}>
            <ul className="space-y-1.5">
              {TOP_LEVEL_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.matches(activeRoute);
                const label = isUr ? item.labelUr : item.labelEn;

                return (
                  <li key={item.id} className="space-y-1.5">
                    <a
                      ref={item.id === 'profile_settings' ? profileLinkRef : undefined}
                      href={getRoutePath(item.route)}
                      onClick={(e) => handleLinkClick(e, item.route)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`group flex items-center gap-3 min-h-[48px] px-3.5 py-2.5 rounded-xl border transition-colors ${
                        isActive
                          ? 'bg-[#E6F4EC] border-[#0B7A43]/25 text-[#0B7A43] font-bold shadow-[0_1px_2px_rgba(11,122,67,0.08)]'
                          : 'bg-white/90 border-[#ECE3D4] text-[#171717] hover:bg-white hover:border-[#0B7A43]/30 font-semibold'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isActive
                            ? 'bg-[#0B7A43] text-white'
                            : 'bg-[#FFF3E6] text-[#F97316] group-hover:bg-[#E6F4EC] group-hover:text-[#0B7A43]'
                        }`}
                      >
                        <Icon className="w-[18px] h-[18px]" strokeWidth={2.1} />
                      </span>
                      <span className="truncate flex-1 text-[14px] leading-snug text-start">
                        {label}
                      </span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full bg-[#0B7A43] shrink-0"
                        />
                      )}
                    </a>

                    {item.id === 'money_management' && visibleBusinessItems.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() => setBusinessExpanded((prev) => !prev)}
                          aria-expanded={businessExpanded}
                          aria-controls="business-hisab-submenu"
                          className={`group w-full flex items-center gap-3 min-h-[48px] px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                            isBusinessRoute
                              ? 'bg-[#E6F4EC] border-[#0B7A43]/25 text-[#0B7A43] font-bold shadow-[0_1px_2px_rgba(11,122,67,0.08)]'
                              : 'bg-white/90 border-[#ECE3D4] text-[#171717] hover:bg-white hover:border-[#0B7A43]/30 font-semibold'
                          }`}
                        >
                          <span
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                              isBusinessRoute
                                ? 'bg-[#0B7A43] text-white'
                                : 'bg-[#FFF3E6] text-[#F97316] group-hover:bg-[#E6F4EC] group-hover:text-[#0B7A43]'
                            }`}
                          >
                            <Briefcase className="w-[18px] h-[18px]" strokeWidth={2.1} />
                          </span>
                          <span className="truncate flex-1 text-[14px] leading-snug text-start">
                            {isUr ? 'بزنس حساب' : 'Business Hisab'}
                          </span>
                          <ChevronDown
                            aria-hidden="true"
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                              businessExpanded ? 'rotate-180' : ''
                            } ${isBusinessRoute ? 'text-[#0B7A43]' : 'text-[#6B7280]'}`}
                          />
                        </button>

                        {businessExpanded && (
                          <ul
                            id="business-hisab-submenu"
                            className="mt-1.5 ms-4 ps-3 border-s-2 border-[#0B7A43]/20 space-y-1"
                          >
                            {visibleBusinessItems.map((child) => {
                              const ChildIcon = child.icon;
                              const childActive = activeRoute === child.route;
                              return (
                                <li key={child.route}>
                                  <a
                                    href={getRoutePath(child.route)}
                                    onClick={(e) => handleLinkClick(e, child.route)}
                                    aria-current={childActive ? 'page' : undefined}
                                    className={`group flex items-center gap-2.5 min-h-[42px] px-3 py-2 rounded-xl border transition-colors ${
                                      childActive
                                        ? 'bg-[#E6F4EC] border-[#0B7A43]/25 text-[#0B7A43] font-bold shadow-[0_1px_2px_rgba(11,122,67,0.06)]'
                                        : 'bg-white/80 border-[#ECE3D4] text-[#171717] hover:bg-white hover:border-[#0B7A43]/30 font-medium'
                                    }`}
                                  >
                                    <span
                                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                        childActive
                                          ? 'bg-[#0B7A43] text-white'
                                          : 'bg-[#FFF3E6] text-[#F97316] group-hover:bg-[#E6F4EC] group-hover:text-[#0B7A43]'
                                      }`}
                                    >
                                      <ChildIcon className="w-4 h-4" strokeWidth={2.1} />
                                    </span>
                                    <span className="truncate flex-1 text-[13px] leading-snug text-start">
                                      {isUr ? child.labelUr : child.labelEn}
                                    </span>
                                  </a>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* Prominent Bottom Action: View All Reports */}
        <div className="shrink-0 p-3.5 pt-3 border-t border-[#E6DFD2] bg-white/85">
          <a
            href={getRoutePath('insights')}
            onClick={(e) => handleLinkClick(e, 'insights')}
            className="flex items-center gap-3 w-full px-4 py-3.5 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.99] text-white shadow-[0_6px_16px_-6px_rgba(249,115,22,0.55)] transition-all"
          >
            <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5 text-white" strokeWidth={2.2} />
            </span>
            <span className="min-w-0 flex-1 text-start">
              <span className="block text-[14.5px] font-extrabold leading-tight truncate">
                {isUr ? 'تمام رپورٹس دیکھیں' : 'View All Reports'}
              </span>
              <span className="block text-[11.5px] font-medium text-white/90 leading-tight truncate mt-0.5">
                {isUr
                  ? 'رپورٹس، جائزہ اور تجزیہ'
                  : 'Reports, Insights & Analytics'}
              </span>
            </span>
          </a>
        </div>
      </aside>
    </div>
  );
}
