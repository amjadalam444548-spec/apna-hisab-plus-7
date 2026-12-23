import { useEffect, useState } from 'react';
import { Coins, DollarSign, Fuel, Info } from 'lucide-react';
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
import { formatRelativeTime, getUsdToCurrencyRate } from '../lib/rates';
import { loadCachedCryptoRates } from '../lib/crypto';
import { MAIN_TOOLS_REGISTRY } from '../config/toolsRegistry';
import { BalanceHeroCard, type RateCardItem } from './home/BalanceHeroCard';
import { ToolCardGrid, type ToolCardItem } from './home/ToolCardGrid';

interface HomeViewProps {
  settings: AppSettings;
  profile: UserProfile;
  summary: LedgerSummary;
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
  sixGoalsTotalSaved,
  rates,
  onNavigate,
  onOpenProfileSection,
  onToggleHideBalances,
  onRefreshRates,
  onToggleLanguage,
}: HomeViewProps) {
  const t = getTranslations(settings.language);
  const countryCfg = getCountryConfig(settings.country);
  const currency = settings.currency;
  const fxToCurrency = getUsdToCurrencyRate(rates, currency);
  const [cachedUsdtPkr, setCachedUsdtPkr] = useState<number | null>(null);

  useEffect(() => {
    const cached = loadCachedCryptoRates();
    if (cached.quotes?.USDT?.pricePkr) {
      setCachedUsdtPkr(cached.quotes.USDT.pricePkr);
    }
  }, [rates.fxMeta?.fetchedAt]);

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
  const cryptoCardText =
    cachedUsdtPkr && cachedUsdtPkr > 0
      ? `USDT ${cachedUsdtPkr.toFixed(2)} PKR`
      : settings.language === 'ur'
        ? 'لائیو ریٹس دیکھیں'
        : 'Open live rates';

  const valueByTool: Record<string, string> = {
    gold: goldPriceText,
    petrol: petrolPriceText,
    dollar: dollarPriceText,
    crypto: cryptoCardText,
    hajj_zakat: settings.language === 'ur' ? '5 اسلامی کیلکولیٹر' : '5 Calculators',
    business: formatMoney(summary.cashInHand, currency, settings.hideBalances),
  };

  const titleByTool: Record<string, string> = {
    gold: t.toolGold,
    petrol: t.toolPetrol,
    dollar: t.toolDollar,
    crypto: t.toolCrypto,
    hajj_zakat: t.toolHajjZakat,
    business: settings.language === 'ur' ? 'کاروبار حساب' : 'Business Hisab',
  };

  const subByTool: Record<string, string> = {
    gold: countryCfg.goldKarats.map((k) => `${k}K`).join(' / '),
    petrol: t.toolPetrolSub,
    dollar: `USD / ${dollarTarget} · ${settings.language === 'ur' ? 'تبادلہ' : 'Exchange'}`,
    crypto: t.toolCryptoSub,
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
    Boolean(countryCfg.hasLiveFuelApi && rates.petrolPkr?.isStale);

  const noticeText = hasStaleOrError
    ? t.cachedStaleWarning
    : `${countryCfg.flag} ${countryCfg.nameEn} · FX: Mid-Market · Gold: Intl. Spot Ref. · ${
        countryCfg.hasLiveFuelApi ? 'Petrol: Official OGRA' : t.noLocalFuelApi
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

      <div className="rounded-xl bg-[#E8F5F0] border border-[#D1E7DC] px-3 py-2 flex items-start gap-2 text-[10.5px] text-[#1E7A4C] leading-snug">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>{t.homeTempNotice}</span>
      </div>
    </div>
  );
}
