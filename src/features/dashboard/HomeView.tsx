import { Coins, DollarSign, Fuel, Info } from 'lucide-react';
import type {
  AppSettings,
  RatesState,
  RouteId,
  UserProfile,
} from '../../core/types/types';
import { getTranslations } from '../../core/config/i18n';
import {
  getAllGoldUnitGrams,
  getCountryConfig,
  getGoldUnitLabel,
} from '../../core/config/countries';
import {
  formatMoney,
  TOLA_TO_GRAMS,
  type LedgerSummary,
} from '../../services/calculations/accounting';
import type { BusinessSummary } from '../../services/calculations/businessAccounting';
import type { SixGoalsBreakdown } from '../../services/calculations/savingsAccounting';
import { formatRelativeTime, getUsdToCurrencyRate } from '../../services/rates/rates';
import { classifySourceName } from '../../services/storage/marketHistory';
import { MAIN_TOOLS_REGISTRY } from '../../core/config/toolsRegistry';
import { BalanceHeroCard, type RateCardItem } from './home/BalanceHeroCard';
import { ToolCardGrid, type ToolCardItem } from './home/ToolCardGrid';
import { PWAInstallButton } from '../../core/components/pwa/PWAInstallButton';

interface HomeViewProps {
  settings: AppSettings;
  profile: UserProfile;
  summary: LedgerSummary;
  businessSummary: BusinessSummary;
  sixGoalsBreakdown: SixGoalsBreakdown;
  sixGoalsTotalSaved: number;
  rates: RatesState;
  isOwner?: boolean;
  onNavigate: (route: RouteId) => void;
  onOpenMenu: () => void;
  onToggleHideBalances: () => void;
  onRefreshRates: () => void;
  onToggleLanguage: () => void;
}

export function HomeView({
  settings,
  summary,
  rates,
  isOwner = false,
  onNavigate,
  onOpenMenu,
  onToggleHideBalances,
  onRefreshRates,
  onToggleLanguage,
}: HomeViewProps) {
  const t = getTranslations(settings.language);
  const countryCfg = getCountryConfig(settings.country);
  const currency = settings.currency;

  // 1. Petrol (Live official OGRA for Pakistan; honest unavailable notice elsewhere)
  const petrolEntry = countryCfg.hasLiveFuelApi ? rates.petrolPkr : null;
  const petrolClass = petrolEntry
    ? classifySourceName(petrolEntry.sourceName, petrolEntry.sourceUrl)
    : 'unavailable';
  const petrolUnit = countryCfg.fuelUnit === 'litre' ? `${currency} / L` : `${currency} / gal`;
  const petrolPriceText = petrolEntry
    ? `PKR ${Number.isInteger(petrolEntry.value) ? petrolEntry.value.toLocaleString('en-PK') : petrolEntry.value.toFixed(2)}`
    : t.unavailable;
  const petrolDateText = petrolEntry
    ? petrolEntry.sourceUpdatedAt || formatRelativeTime(petrolEntry.fetchedAt, settings.language)
    : '';
  const petrolSourceTag = !petrolEntry
    ? ''
    : petrolEntry.isStale
      ? ' · Cached/Stale'
      : petrolClass === 'official'
        ? ' · OGRA'
        : ' · Fuel Ref';
  const petrolTimeText = petrolEntry
    ? `${petrolDateText}${petrolSourceTag}`
    : countryCfg.hasLiveFuelApi
      ? t.unavailable
      : t.noLocalFuelApi;

  // 2. Gold (Local Sarafa 24K per tola for PKR — honest mirror/official tag; never calculated from world spot price)
  const heroGoldUnit = countryCfg.defaultGoldUnit;
  const heroGoldGrams = getAllGoldUnitGrams(heroGoldUnit);
  const goldSubLabel = `${currency} / ${getGoldUnitLabel(heroGoldUnit, settings.language)}`;
  let goldPriceText = t.unavailable;
  let goldTimeText = t.unavailable;

  const sarafa24 = rates.goldSarafa24kPkrPerTola;
  const goldClass =
    currency === 'PKR' && sarafa24 && sarafa24.value > 0
      ? classifySourceName(sarafa24.sourceName, sarafa24.sourceUrl)
      : 'unavailable';
  const goldSourceTag =
    goldClass === 'official'
      ? ' · Sarafa'
      : goldClass === 'private_mirror'
        ? ' · Sarafa Mirror'
        : ' · Gold Ref';
  if (currency === 'PKR' && sarafa24 && sarafa24.value > 0) {
    const perGram = sarafa24.value / TOLA_TO_GRAMS;
    goldPriceText = formatMoney(perGram * heroGoldGrams, currency);
    goldTimeText = sarafa24.sourceUpdatedAt
      ? `${sarafa24.sourceUpdatedAt}${goldSourceTag}`
      : `${formatRelativeTime(sarafa24.fetchedAt, settings.language)}${goldSourceTag}`;
  }

  // 3. Dollar (PKR uses SBP-attributed mirror; other currencies use Mid-Market FX metadata)
  const dollarTarget = currency === 'USD' ? 'PKR' : currency;
  const dollarFx = getUsdToCurrencyRate(rates, dollarTarget);
  const dollarMeta =
    dollarTarget === 'PKR'
      ? rates.usdToPkr
      : (rates.fxMidMarketMeta ?? rates.fxMeta);
  const dollarClass =
    dollarMeta && dollarFx > 0
      ? classifySourceName(dollarMeta.sourceName, dollarMeta.sourceUrl)
      : 'unavailable';
  const dollarSourceTag =
    dollarClass === 'official'
      ? ' · SBP'
      : dollarClass === 'private_mirror'
        ? ' · SBP Mirror'
        : dollarClass === 'mid_market'
          ? ' · Mid-Market FX'
          : ' · FX Ref';
  const dollarPriceText =
    dollarFx > 0 ? `${dollarTarget} ${dollarFx.toFixed(dollarFx >= 100 ? 2 : 4)}` : t.unavailable;
  const dollarTimeText =
    dollarMeta && dollarFx > 0
      ? dollarMeta.sourceUpdatedAt
        ? `${dollarMeta.sourceUpdatedAt}${dollarSourceTag}`
        : `${formatRelativeTime(dollarMeta.fetchedAt, settings.language)}${dollarSourceTag}`
      : t.unavailable;

  const rateCards: RateCardItem[] = [
    {
      id: 'petrol',
      label: t.ratePetrolLabel,
      value: petrolPriceText,
      unit: petrolUnit,
      updatedAt: petrolTimeText,
      isStale: Boolean(petrolEntry?.isStale),
      icon: Fuel,
      onClick: () => onNavigate('petrol'),
    },
    {
      id: 'gold',
      label: t.rateGoldLabel,
      value: goldPriceText,
      unit: goldSubLabel,
      updatedAt: goldTimeText,
      isStale: Boolean(sarafa24?.isStale),
      icon: Coins,
      onClick: () => onNavigate('gold'),
    },
    {
      id: 'dollar',
      label: t.rateDollarLabel,
      value: dollarPriceText,
      unit: `1 USD → ${dollarTarget}`,
      updatedAt: dollarTimeText,
      isStale: Boolean(dollarMeta?.isStale),
      icon: DollarSign,
      onClick: () => onNavigate('dollar'),
    },
  ];

  // Live readout values for the Home tools
  const dieselEntry = countryCfg.hasLiveFuelApi ? rates.dieselPkr : null;
  const dieselCardText = dieselEntry
    ? `PKR ${Number.isInteger(dieselEntry.value) ? dieselEntry.value.toLocaleString('en-PK') : dieselEntry.value.toFixed(2)}`
    : t.unavailable;
  const dieselSubLabel = dieselEntry?.isStale
    ? `Cached/Stale (${dieselEntry.sourceUpdatedAt || 'Prev'})`
    : dieselEntry?.sourceUpdatedAt && dieselEntry.isLive
      ? `${t.toolDieselSub} · ${dieselEntry.sourceUpdatedAt}`
      : t.toolDieselSub;

  const valueByTool: Record<string, string> = {
    daily_rashan: settings.language === 'ur' ? 'کھولیں' : 'Open',
    gold: goldPriceText,
    petrol: petrolPriceText,
    dollar: dollarPriceText,
    diesel: dieselCardText,
    hajj_zakat: settings.language === 'ur' ? '5 اسلامی کیلکولیٹر' : '5 Calculators',
  };

  const titleByTool: Record<string, string> = {
    daily_rashan: settings.language === 'ur' ? 'روزانہ راشن' : 'Daily Rashan',
    gold: t.toolGold,
    petrol: t.toolPetrol,
    dollar: t.toolDollar,
    diesel: t.toolDiesel,
    hajj_zakat: t.toolHajjZakat,
  };

  const subByTool: Record<string, string> = {
    daily_rashan: settings.language === 'ur' ? 'روزمرہ راشن' : 'Daily essentials',
    gold: countryCfg.goldKarats.map((k) => `${k}K`).join(' / '),
    petrol: t.toolPetrolSub,
    dollar: `USD / ${dollarTarget} · ${settings.language === 'ur' ? 'تبادلہ' : 'Exchange'}`,
    diesel: dieselSubLabel,
    hajj_zakat: t.toolHajjZakatSub,
  };

  const toolCards: ToolCardItem[] = MAIN_TOOLS_REGISTRY.filter(
    (entry) =>
      (!entry.pakistanOnly || settings.country === 'PK') &&
      (!entry.ownerOnly || Boolean(isOwner))
  ).map((entry) => ({
    id: entry.id,
    title: titleByTool[entry.id] ?? entry.titleEn,
    subtitle: subByTool[entry.id] ?? entry.subtitleEn,
    value: valueByTool[entry.id] ?? '',
    icon: entry.icon,
    onClick: () => onNavigate(entry.id),
  }));

  const fxNoticeLabel =
    dollarClass === 'official'
      ? 'SBP'
      : dollarClass === 'private_mirror'
        ? 'SBP Mirror'
        : dollarClass === 'mid_market'
          ? 'Mid-Market FX'
          : 'FX Unavailable';
  const goldNoticeLabel =
    goldClass === 'official'
      ? 'APGJSA Sarafa'
      : goldClass === 'private_mirror'
        ? 'Sarafa Mirror'
        : null;
  const fuelNoticeLabel = countryCfg.hasLiveFuelApi
    ? petrolClass === 'official' && !petrolEntry?.isStale
      ? 'OGRA'
      : petrolEntry?.isStale
        ? `Fuel Cached/Stale (${petrolEntry.sourceUpdatedAt || 'Prev'})`
        : petrolEntry
          ? 'Fuel Ref'
          : 'Fuel Unavailable'
    : t.noLocalFuelApi;
  const noticeSegments = [
    `${countryCfg.flag} ${countryCfg.nameEn}`,
    fxNoticeLabel,
    ...(goldNoticeLabel ? [goldNoticeLabel] : []),
    fuelNoticeLabel,
  ];
  const noticeText = noticeSegments.join(' · ');

  return (
    <div className="space-y-3.5 sm:space-y-4">
      <BalanceHeroCard
        brandName="Apna Hisab Plus"
        locationLabel={`${countryCfg.flag} ${settings.city} · ${countryCfg.nameEn}`}
        languageToggleLabel={settings.language.toUpperCase()}
        menuLabel={settings.language === 'ur' ? 'مینو' : 'Menu'}
        balanceLabel={t.availableBalance}
        balanceValue={formatMoney(summary.availableBalance, currency, settings.hideBalances)}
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
        onOpenMenu={onOpenMenu}
      />

      <ToolCardGrid
        heading={t.toolsHeading}
        historyLabel={t.history}
        myMapsLabel={settings.language === 'ur' ? 'میرے نقشے' : 'My Maps'}
        items={toolCards}
        onOpenHistory={() => onNavigate('history')}
        onOpenMyMaps={() => onNavigate('my_maps')}
      />

      <div className="rounded-xl bg-[#E8F5F0] border border-[#D1E7DC] px-3 py-2 flex items-start gap-2 text-[10.5px] text-[#1E7A4C] leading-snug">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>{t.homeTempNotice}</span>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl bg-white border border-[#C4E2D2] p-3 shadow-sm">
        <div className="min-w-0 pr-2">
          <p className="text-xs font-bold text-[#171717] truncate">
            {settings.language === 'ur' ? 'اپنا حساب پلس کو موبائل پر انسٹال کریں' : 'Install Apna Hisab Plus'}
          </p>
          <p className="text-[11px] text-[#777777] truncate mt-0.5">
            {settings.language === 'ur' ? 'آف لائن رسائی اور تیز رفتار تجربہ' : 'Fast offline access & native app experience'}
          </p>
        </div>
        <PWAInstallButton lang={settings.language} />
      </div>
    </div>
  );
}
