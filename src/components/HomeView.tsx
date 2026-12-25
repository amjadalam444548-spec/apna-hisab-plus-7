import { Briefcase, Coins, DollarSign, Fuel, Info, Target, Wallet } from 'lucide-react';
import type {
  AppSettings,
  ProfileSubPage,
  RatesState,
  RouteId,
  UserProfile,
} from '../types';
import { getTranslations } from '../lib/i18n';
import {
  getAllGoldUnitGrams,
  getCountryConfig,
  getGoldUnitLabel,
} from '../lib/countries';
import {
  formatMoney,
  TROY_OUNCE_TO_GRAMS,
  type LedgerSummary,
} from '../lib/accounting';
import type { BusinessSummary } from '../lib/businessAccounting';
import { SIX_PRIMARY_GOAL_IDS, type SixGoalsBreakdown } from '../lib/savingsAccounting';
import { formatRelativeTime, getUsdToCurrencyRate } from '../lib/rates';
import { MAIN_TOOLS_REGISTRY } from '../config/toolsRegistry';
import { BalanceHeroCard, type RateCardItem } from './home/BalanceHeroCard';
import { ToolCardGrid, type ToolCardItem } from './home/ToolCardGrid';

interface HomeViewProps {
  settings: AppSettings;
  profile: UserProfile;
  summary: LedgerSummary;
  businessSummary: BusinessSummary;
  sixGoalsBreakdown: SixGoalsBreakdown;
  sixGoalsTotalSaved: number;
  rates: RatesState;
  onNavigate: (route: RouteId) => void;
  onOpenProfileSection: (section: ProfileSubPage) => void;
  onToggleHideBalances: () => void;
  onRefreshRates: () => void;
  onToggleLanguage: () => void;
}

export function HomeView({
  settings,
  profile,
  summary,
  businessSummary,
  sixGoalsBreakdown,
  sixGoalsTotalSaved,
  rates,
  onNavigate,
  onOpenProfileSection,
  onToggleHideBalances,
  onRefreshRates,
  onToggleLanguage,
}: HomeViewProps) {
  const isUr = settings.language === 'ur';
  const t = getTranslations(settings.language);
  const countryCfg = getCountryConfig(settings.country);
  const currency = settings.currency;
  const fxToCurrency = getUsdToCurrencyRate(rates, currency);

  // 1. Petrol (Live official OGRA for Pakistan; honest unavailable notice elsewhere)
  const petrolEntry = countryCfg.hasLiveFuelApi ? rates.petrolPkr : null;
  const petrolUnit = countryCfg.fuelUnit === 'litre' ? `${currency} / L` : `${currency} / gal`;
  const petrolPriceText = petrolEntry
    ? `PKR ${Number.isInteger(petrolEntry.value) ? petrolEntry.value.toLocaleString('en-PK') : petrolEntry.value.toFixed(2)}`
    : t.unavailable;
  const petrolTimeText = petrolEntry
    ? `${formatRelativeTime(petrolEntry.fetchedAt, settings.language)}${petrolEntry.isStale ? ' · Cached' : ' · OGRA'}`
    : countryCfg.hasLiveFuelApi
      ? t.unavailable
      : t.noLocalFuelApi;

  // 2. Gold (Spot XAU/USD × USD/local currency × country default weight unit)
  const heroGoldUnit = countryCfg.defaultGoldUnit;
  const heroGoldGrams = getAllGoldUnitGrams(heroGoldUnit);
  const goldSubLabel = `${currency} / ${getGoldUnitLabel(heroGoldUnit, settings.language)}`;
  let goldPriceText = t.unavailable;
  let goldTimeText = t.unavailable;

  if (rates.goldSpotUsdPerOz && fxToCurrency > 0) {
    const perGram = (rates.goldSpotUsdPerOz.value / TROY_OUNCE_TO_GRAMS) * fxToCurrency;
    goldPriceText = formatMoney(perGram * heroGoldGrams, currency);
    const stale = Boolean(rates.goldSpotUsdPerOz.isStale || (currency !== 'USD' && rates.fxMeta?.isStale));
    goldTimeText = `${formatRelativeTime(rates.goldSpotUsdPerOz.fetchedAt, settings.language)}${stale ? ' · Cached' : ' · Spot'}`;
  }

  // 3. Dollar (USD → selected currency; if USD selected, show USD → PKR)
  const dollarTarget = currency === 'USD' ? 'PKR' : currency;
  const dollarFx = getUsdToCurrencyRate(rates, dollarTarget);
  const dollarMeta = rates.fxMeta ?? rates.usdToPkr;
  const dollarPriceText =
    dollarFx > 0 ? `${dollarTarget} ${dollarFx.toFixed(dollarFx >= 100 ? 2 : 4)}` : t.unavailable;
  const dollarTimeText = dollarMeta
    ? `${formatRelativeTime(dollarMeta.fetchedAt, settings.language)}${dollarMeta.isStale ? ' · Cached' : ' · Mid-Mkt'}`
    : t.unavailable;

  const rateCards: RateCardItem[] = [
    {
      id: 'petrol',
      label: t.ratePetrolLabel,
      value: petrolPriceText,
      unit: petrolUnit,
      updatedAt: petrolTimeText,
      icon: Fuel,
      onClick: () => onNavigate('petrol'),
    },
    {
      id: 'gold',
      label: t.rateGoldLabel,
      value: goldPriceText,
      unit: goldSubLabel,
      updatedAt: goldTimeText,
      icon: Coins,
      onClick: () => onNavigate('gold'),
    },
    {
      id: 'dollar',
      label: t.rateDollarLabel,
      value: dollarPriceText,
      unit: `1 USD → ${dollarTarget}`,
      updatedAt: dollarTimeText,
      icon: DollarSign,
      onClick: () => onNavigate('dollar'),
    },
  ];

  // Live/temporary readout values for the 6 Home tools (no Goals savings progress bars here)
  const dieselEntry = countryCfg.hasLiveFuelApi ? rates.dieselPkr : null;
  const dieselCardText = dieselEntry
    ? `PKR ${Number.isInteger(dieselEntry.value) ? dieselEntry.value.toLocaleString('en-PK') : dieselEntry.value.toFixed(2)}`
    : t.unavailable;

  const valueByTool: Record<string, string> = {
    gold: goldPriceText,
    petrol: petrolPriceText,
    dollar: dollarPriceText,
    diesel: dieselCardText,
    hajj_zakat: settings.language === 'ur' ? '5 اسلامی کیلکولیٹر' : '5 Calculators',
    business: formatMoney(summary.cashInHand, currency, settings.hideBalances),
  };

  const titleByTool: Record<string, string> = {
    gold: t.toolGold,
    petrol: t.toolPetrol,
    dollar: t.toolDollar,
    diesel: t.toolDiesel,
    hajj_zakat: t.toolHajjZakat,
    business: settings.language === 'ur' ? 'کاروبار حساب' : 'Business Hisab',
  };

  const subByTool: Record<string, string> = {
    gold: countryCfg.goldKarats.map((k) => `${k}K`).join(' / '),
    petrol: t.toolPetrolSub,
    dollar: `USD / ${dollarTarget} · ${settings.language === 'ur' ? 'تبادلہ' : 'Exchange'}`,
    diesel: t.toolDieselSub,
    hajj_zakat: t.toolHajjZakatSub,
    business: settings.language === 'ur' ? 'روزانہ حساب و نفع نقصان' : 'Daily Hisab & P&L',
  };

  const toolCards: ToolCardItem[] = MAIN_TOOLS_REGISTRY.map((entry) => ({
    id: entry.id,
    title: titleByTool[entry.id] ?? entry.titleEn,
    subtitle: subByTool[entry.id] ?? entry.subtitleEn,
    value: valueByTool[entry.id] ?? '',
    icon: entry.icon,
    onClick: () => onNavigate(entry.id),
  }));

  const hasStaleOrError =
    Boolean(rates.error) ||
    Boolean(rates.fxMeta?.isStale) ||
    Boolean(rates.goldSpotUsdPerOz?.isStale) ||
    Boolean(countryCfg.hasLiveFuelApi && (rates.petrolPkr?.isStale || rates.dieselPkr?.isStale || rates.dieselCheck?.discrepancy));

  const noticeText = hasStaleOrError
    ? t.cachedStaleWarning
    : `${countryCfg.flag} ${countryCfg.nameEn} · FX: Mid-Market · Gold: Intl. Spot Ref. · ${
        countryCfg.hasLiveFuelApi ? 'Fuel: OGRA Mirrors' : t.noLocalFuelApi
      }`;

  return (
    <div className="space-y-3.5 sm:space-y-4">
      <BalanceHeroCard
        brandName="Apna Hisab Plus"
        locationLabel={`${countryCfg.flag} ${settings.city} · ${countryCfg.nameEn}`}
        languageToggleLabel={settings.language.toUpperCase()}
        profileLabel={t.navProfile}
        profileAvatarUrl={profile.avatarDataUrl}
        profileName={profile.name}
        profileTitle={t.profileTitle}
        aboutLabel={t.aboutUs}
        privacyLabel={t.privacyPolicy}
        contactLabel={t.contactUs}
        balanceLabel={t.availableBalance}
        balanceValue={formatMoney(summary.availableBalance, currency, settings.hideBalances)}
        totalSavedLabel={t.sixGoalsTotalLabel}
        totalSavedValue={formatMoney(sixGoalsTotalSaved, currency, settings.hideBalances)}
        hideBalances={settings.hideBalances}
        hideBalanceLabel={t.hideBalances}
        showBalanceLabel={t.showBalances}
        homeLabel={t.navHome}
        refreshLabel={t.refreshRates}
        loadingLabel={t.loading}
        isRefreshing={rates.loading}
        rateCards={rateCards}
        noticeText={noticeText}
        onToggleLanguage={onToggleLanguage}
        onToggleHideBalances={onToggleHideBalances}
        onGoHome={() => onNavigate('home_hisab')}
        onRefreshRates={onRefreshRates}
        onOpenProfileSection={onOpenProfileSection}
      />

      <ToolCardGrid
        heading={t.toolsHeading}
        historyLabel={t.history}
        myMapsLabel={settings.language === 'ur' ? 'میرے نقشے' : 'My Maps'}
        items={toolCards}
        onOpenHistory={() => onNavigate('history')}
        onOpenMyMaps={() => onNavigate('my_maps')}
      />

      {/* PKR Summary Overview: Strictly separated Business, Goals & Combined Overview */}
      {(() => {
        const hide = settings.hideBalances;
        const bizIsLoss = businessSummary.netProfit < 0;
        const goalsCount = SIX_PRIMARY_GOAL_IDS.length;
        const goalsRemaining = Math.max(0, sixGoalsBreakdown.totalTarget - sixGoalsBreakdown.totalSaved);
        const goalsProgress = sixGoalsBreakdown.overallProgressPercent;

        return (
          <section
            aria-label={isUr ? `${currency} مالی خلاصہ` : `${currency} Summary Overview`}
            className="rounded-2xl bg-white border border-[#E5E7EB] p-3 sm:p-3.5 space-y-2.5 shadow-[0_2px_10px_rgba(11,122,67,0.05)]"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[12.5px] font-bold text-[#171717] tracking-tight">
                {isUr ? `${currency} مالی خلاصہ` : `${currency} Summary Overview`}
              </h2>
              <span className="text-[9.5px] font-semibold text-[#0B7A43] bg-[#E8F5F0] px-2 py-0.5 rounded-full">
                {isUr ? 'الگ الگ کھاتے' : 'Separate Ledgers'}
              </span>
            </div>

            {/* A. Business Summary */}
            <div className="rounded-xl bg-[#FFF8F0] border border-[#F3E2CC] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('business')}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#171717] hover:text-[#0B7A43] transition-colors"
                >
                  <Briefcase className="w-3.5 h-3.5 text-[#F97316]" />
                  <span>{isUr ? 'کاروبار خلاصہ' : 'Business Summary'}</span>
                </button>
                <span
                  className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-full ${
                    bizIsLoss
                      ? 'bg-[#FEE2E2] text-[#DC2626]'
                      : 'bg-[#E8F5F0] text-[#0B7A43]'
                  }`}
                >
                  {bizIsLoss
                    ? isUr
                      ? 'نقصان'
                      : 'Loss'
                    : businessSummary.netProfit > 0
                      ? isUr
                        ? 'نفع'
                        : 'Profit'
                      : isUr
                        ? 'برابر'
                        : 'Break-even'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className="rounded-lg bg-white border border-[#F0E6D8] px-2 py-1.5 min-w-0">
                  <div className="text-[9.5px] text-[#6B7280] leading-tight">
                    {isUr ? 'کل کاروباری آمدنی' : 'Total Income'}
                  </div>
                  <div className="text-[11.5px] font-bold text-[#0B7A43] tabular-nums truncate mt-0.5">
                    {formatMoney(businessSummary.totalIncome, currency, hide)}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-[#F0E6D8] px-2 py-1.5 min-w-0">
                  <div className="text-[9.5px] text-[#6B7280] leading-tight">
                    {isUr ? 'کل کاروباری اخراجات' : 'Total Expenses'}
                  </div>
                  <div className="text-[11.5px] font-bold text-[#DC2626] tabular-nums truncate mt-0.5">
                    {formatMoney(businessSummary.totalExpenses, currency, hide)}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-[#F0E6D8] px-2 py-1.5 min-w-0">
                  <div className="text-[9.5px] text-[#6B7280] leading-tight">
                    {isUr ? 'نفع / نقصان' : 'Profit / Loss'}
                  </div>
                  <div
                    className={`text-[11.5px] font-bold tabular-nums truncate mt-0.5 ${
                      bizIsLoss ? 'text-[#DC2626]' : 'text-[#0B7A43]'
                    }`}
                  >
                    {hide
                      ? formatMoney(businessSummary.netProfit, currency, true)
                      : `${businessSummary.netProfit > 0 ? '+' : ''}${formatMoney(businessSummary.netProfit, currency, false)}`}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-[#F0E6D8] px-2 py-1.5 min-w-0">
                  <div className="text-[9.5px] text-[#6B7280] leading-tight">
                    {isUr ? 'موجودہ کاروباری بیلنس' : 'Business Balance'}
                  </div>
                  <div className="text-[11.5px] font-bold text-[#171717] tabular-nums truncate mt-0.5">
                    {formatMoney(businessSummary.currentBalance, currency, hide)}
                  </div>
                </div>
              </div>
            </div>

            {/* B. Goals Summary */}
            <div className="rounded-xl bg-[#F4FBF7] border border-[#D1E7DC] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('map')}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#171717] hover:text-[#0B7A43] transition-colors"
                >
                  <Target className="w-3.5 h-3.5 text-[#0B7A43]" />
                  <span>{isUr ? 'اہداف خلاصہ' : 'Goals Summary'}</span>
                </button>
                <span className="text-[9.5px] font-bold text-[#0B7A43] tabular-nums">
                  {goalsCount} {isUr ? 'اہداف' : 'Goals'} · {goalsProgress}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <div className="rounded-lg bg-white border border-[#DCEEE5] px-2 py-1.5 min-w-0">
                  <div className="text-[9.5px] text-[#6B7280] leading-tight">
                    {isUr ? 'کل ہدف' : 'Total Target'}
                  </div>
                  <div className="text-[10.5px] font-bold text-[#171717] tabular-nums truncate mt-0.5">
                    {formatMoney(sixGoalsBreakdown.totalTarget, currency, hide)}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-[#DCEEE5] px-2 py-1.5 min-w-0">
                  <div className="text-[9.5px] text-[#6B7280] leading-tight">
                    {isUr ? 'جمع شدہ' : 'Saved'}
                  </div>
                  <div className="text-[10.5px] font-bold text-[#0B7A43] tabular-nums truncate mt-0.5">
                    {formatMoney(sixGoalsBreakdown.totalSaved, currency, hide)}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-[#DCEEE5] px-2 py-1.5 min-w-0">
                  <div className="text-[9.5px] text-[#6B7280] leading-tight">
                    {isUr ? 'باقی رقم' : 'Remaining'}
                  </div>
                  <div className="text-[10.5px] font-bold text-[#F97316] tabular-nums truncate mt-0.5">
                    {formatMoney(goalsRemaining, currency, hide)}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[9.5px] text-[#4B5563]">
                  <span>{isUr ? 'ہدف کی تکمیل' : 'Goal Completion Progress'}</span>
                  <span className="font-bold text-[#0B7A43] tabular-nums">{goalsProgress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#DCEEE5] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0B7A43] transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, goalsProgress))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* C. Combined Overview (No Double Counting) */}
            <div className="rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#171717]">
                <Wallet className="w-3.5 h-3.5 text-[#0B7A43]" />
                <span>{isUr ? 'مشترکہ جائزہ' : 'Combined Overview'}</span>
              </div>

              <div className="divide-y divide-[#ECECEC] text-[11px]">
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="text-[#4B5563]">
                    {isUr ? 'دستیاب بیلنس (ذاتی)' : 'Available Balance (Personal)'}
                  </span>
                  <span className="font-bold text-[#171717] tabular-nums">
                    {formatMoney(summary.availableBalance, currency, hide)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="text-[#4B5563]">
                    {isUr ? 'کاروباری بیلنس (الگ کھاتہ)' : 'Business Balance (Independent)'}
                  </span>
                  <span className="font-bold text-[#F97316] tabular-nums">
                    {formatMoney(businessSummary.currentBalance, currency, hide)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="text-[#4B5563]">
                    {isUr ? 'اہداف بچت (6 الگ کھاتے)' : 'Goal Savings (6 Goals, Independent)'}
                  </span>
                  <span className="font-bold text-[#0B7A43] tabular-nums">
                    {formatMoney(sixGoalsBreakdown.totalSaved, currency, hide)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1.5 pb-0.5">
                  <span className="font-semibold text-[#171717]">
                    {isUr ? 'کل بچت (اہداف + مثبت نفع)' : 'Total Saved (Goals + Positive Profit)'}
                  </span>
                  <span className="font-extrabold text-[#0B7A43] tabular-nums">
                    {formatMoney(sixGoalsTotalSaved, currency, hide)}
                  </span>
                </div>
              </div>

              <p className="text-[9.5px] text-[#6B7280] leading-snug pt-0.5">
                {isUr
                  ? 'کاروباری بیلنس اور اہداف بچت کو آپس میں نقد رقم کے طور پر جمع نہیں کیا جاتا۔ کاروباری نقصان صرف کاروباری کھاتے میں رہتا ہے اور اہداف یا بچت سے نہیں کٹتا۔'
                  : 'Business Balance and Goal Savings are kept separate and are not summed as cash assets. Business losses stay inside the Business account only and never deduct from Goals or Savings.'}
              </p>
            </div>
          </section>
        );
      })()}

      <div className="rounded-xl bg-[#E8F5F0] border border-[#D1E7DC] px-3 py-2 flex items-start gap-2 text-[10.5px] text-[#1E7A4C] leading-snug">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>{t.homeTempNotice}</span>
      </div>
    </div>
  );
}
