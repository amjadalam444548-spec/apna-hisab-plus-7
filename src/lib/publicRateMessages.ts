/**
 * Public-only formatted WhatsApp rate messages for Apna Hisab Plus.
 *
 * PRIVACY GUARANTEE:
 * These formatters intentionally accept ONLY public market-rate state
 * and language/country display preferences.
 * They NEVER accept or read transactions, savings, goals, balances,
 * personal Zakat entries, private profile fields, private business records,
 * or full LocalStorage backups.
 */
import type { AppSettings, Currency, RatesState } from '../types';
import {
  formatMoney,
  TOLA_TO_GRAMS,
  TROY_OUNCE_TO_GRAMS,
} from './accounting';
import { getCountryConfig } from './countries';
import { formatRelativeTime, getUsdToCurrencyRate } from './rates';
import {
  GOLD_NISAB_GRAMS,
  INITIAL_HAJJ_UMRAH_REFS,
  SILVER_NISAB_GRAMS,
} from './islamicCalcs';

export type RateMessageId =
  | 'gold'
  | 'petrol'
  | 'dollar'
  | 'diesel'
  | 'hajj_zakat'
  | 'business_hisab';

export interface PublicRateMessage {
  id: RateMessageId;
  titleEn: string;
  titleUr: string;
  subtitleEn: string;
  subtitleUr: string;
  status: 'live' | 'cached' | 'unavailable';
  message: string;
}

const PUBLIC_FX_CODES: Currency[] = ['PKR', 'SAR', 'AED', 'EUR', 'GBP', 'TRY', 'KWD'];

function formatTimestamp(ts: number | undefined, lang: AppSettings['language']): string {
  if (!ts || !Number.isFinite(ts) || ts <= 0) {
    return lang === 'ur' ? 'دستیاب نہیں' : 'Unavailable';
  }
  const exact = new Date(ts).toLocaleString(lang === 'ur' ? 'ur-PK' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${exact} (${formatRelativeTime(ts, lang)})`;
}

export function buildSixPublicRateMessages(params: {
  rates: RatesState;
  settings: Pick<AppSettings, 'language' | 'country' | 'currency'>;
}): PublicRateMessage[] {
  const { rates, settings } = params;
  const lang = settings.language;
  const isUr = lang === 'ur';
  const countryCfg = getCountryConfig(settings.country);
  const usdToPkr = getUsdToCurrencyRate(rates, 'PKR');
  const fxMeta = rates.fxMeta ?? rates.usdToPkr;

  // 1. GOLD
  const goldEntry = rates.goldSpotUsdPerOz;
  const goldAvailable = Boolean(goldEntry && goldEntry.value > 0 && usdToPkr > 0);
  const goldStale = Boolean(goldEntry?.isStale || fxMeta?.isStale);
  let goldBody: string;
  if (goldAvailable && goldEntry) {
    const pkrPerGram24 = (goldEntry.value / TROY_OUNCE_TO_GRAMS) * usdToPkr;
    const pkrPerTola24 = pkrPerGram24 * TOLA_TO_GRAMS;
    const pkrPer10g24 = pkrPerGram24 * 10;
    const pkrPerTola22 = pkrPerTola24 * (22 / 24);
    const pkrPerTola21 = pkrPerTola24 * (21 / 24);
    const pkrPerTola18 = pkrPerTola24 * (18 / 24);
    const statusLabel = goldStale
      ? isUr
        ? 'محفوظ / کیش ریٹ (تازہ اپڈیٹ نہیں)'
        : 'Cached Rate (Live update unavailable)'
      : isUr
        ? 'لائیو اسپاٹ ریفرنس'
        : 'Live Spot Reference';
    goldBody = [
      'APNA HISAB PLUS',
      isUr ? 'سونے کے موجودہ ریفرنس ریٹس (PKR)' : 'Gold Spot-Derived Reference Rates (PKR)',
      `Status: ${statusLabel}`,
      `24K Per Tola: ${formatMoney(pkrPerTola24, 'PKR')}`,
      `24K Per 10 Gram: ${formatMoney(pkrPer10g24, 'PKR')}`,
      `24K Per 1 Gram: ${formatMoney(pkrPerGram24, 'PKR')}`,
      `22K Per Tola: ${formatMoney(pkrPerTola22, 'PKR')}`,
      `21K Per Tola: ${formatMoney(pkrPerTola21, 'PKR')}`,
      `18K Per Tola: ${formatMoney(pkrPerTola18, 'PKR')}`,
      `Spot XAU/USD: $${goldEntry.value.toFixed(2)} / oz`,
      `Source: ${goldEntry.sourceName} × ${fxMeta?.sourceName ?? 'FX API'}`,
      `Updated: ${formatTimestamp(goldEntry.fetchedAt, lang)}`,
      isUr
        ? 'نوٹ: یہ عالمی اسپاٹ تخمینہ ہے، تصدیق شدہ مقامی صرافہ ریٹ نہیں۔'
        : 'Note: International spot-derived estimate — NOT a verified local Sarafa market quote.',
    ].join('\n');
  } else {
    goldBody = [
      'APNA HISAB PLUS',
      isUr ? 'سونے کے ریفرنس ریٹس' : 'Gold Reference Rates',
      isUr ? 'موجودہ ریٹ دستیاب نہیں ہے۔' : 'Current gold rate is unavailable.',
      `Source: ${goldEntry?.sourceName ?? 'Unavailable'}`,
      `Updated: ${formatTimestamp(goldEntry?.fetchedAt, lang)}`,
    ].join('\n');
  }

  // 2. PETROL
  const petrolEntry = countryCfg.hasLiveFuelApi ? rates.petrolPkr : null;
  const petrolAvailable = Boolean(petrolEntry && petrolEntry.value > 0);
  const petrolStale = Boolean(petrolEntry?.isStale);
  let petrolBody: string;
  if (petrolAvailable && petrolEntry) {
    const statusLabel = petrolStale
      ? isUr
        ? 'محفوظ / کیش ریٹ'
        : 'Cached Rate (Live update unavailable)'
      : isUr
        ? 'لائیو سرکاری ریٹ'
        : 'Live Official Rate';
    petrolBody = [
      'APNA HISAB PLUS',
      isUr ? 'پاکستان پیٹرول کی موجودہ قیمت' : 'Pakistan Petrol Price Reference',
      `Status: ${statusLabel}`,
      `Category: Petrol (MS)`,
      `Price: PKR ${petrolEntry.value.toFixed(2)} / Litre`,
      `Source: ${petrolEntry.sourceName}`,
      `Updated: ${formatTimestamp(petrolEntry.fetchedAt, lang)}`,
      isUr
        ? 'نوٹ: تصدیق کے لیے قریبی پمپ یا سرکاری اعلان دیکھیں۔'
        : 'Note: Verify final pump prices against official notifications.',
    ].join('\n');
  } else {
    petrolBody = [
      'APNA HISAB PLUS',
      isUr ? 'پیٹرول کی قیمت' : 'Petrol Price Reference',
      countryCfg.hasLiveFuelApi
        ? isUr
          ? 'پیٹرول کا موجودہ ریٹ دستیاب نہیں ہے۔'
          : 'Current petrol rate is unavailable.'
        : isUr
          ? `${countryCfg.nameEn} کے لیے مفت سرکاری پیٹرول API دستیاب نہیں ہے۔`
          : `No free official fuel API is available for ${countryCfg.nameEn}.`,
    ].join('\n');
  }

  // 3. DOLLAR / CURRENCY
  const fxAvailable = Boolean(fxMeta && usdToPkr > 0);
  const fxStale = Boolean(fxMeta?.isStale);
  let dollarBody: string;
  if (fxAvailable && fxMeta) {
    const statusLabel = fxStale
      ? isUr
        ? 'محفوظ / کیش ریٹ'
        : 'Cached Rate (Live update unavailable)'
      : isUr
        ? 'لائیو انٹربینک / مڈ مارکیٹ ریفرنس'
        : 'Live Mid-Market Reference';
    const fxLines = PUBLIC_FX_CODES.map((code) => {
      const rate = getUsdToCurrencyRate(rates, code);
      if (rate <= 0) return `1 USD → ${code}: Unavailable`;
      const decimals = code === 'KWD' ? 3 : rate >= 100 ? 2 : 4;
      return `1 USD → ${code}: ${rate.toFixed(decimals)}`;
    });
    dollarBody = [
      'APNA HISAB PLUS',
      isUr ? 'ڈالر اور کرنسی ایکسچینج ریٹس' : 'Dollar & Currency Exchange Rates',
      `Status: ${statusLabel}`,
      ...fxLines,
      `Source: ${fxMeta.sourceName}`,
      `Updated: ${formatTimestamp(fxMeta.fetchedAt, lang)}`,
      isUr
        ? 'نوٹ: مڈ مارکیٹ ریفرنس ریٹس — بینک اور اوپن مارکیٹ ریٹ مختلف ہو سکتے ہیں۔'
        : 'Note: Mid-market reference rates only — bank/open-market rates and fees may differ.',
    ].join('\n');
  } else {
    dollarBody = [
      'APNA HISAB PLUS',
      isUr ? 'ڈالر اور کرنسی ریٹس' : 'Dollar & Currency Exchange Rates',
      isUr ? 'موجودہ کرنسی ریٹس دستیاب نہیں ہیں۔' : 'Current exchange rates are unavailable.',
      `Source: ${fxMeta?.sourceName ?? 'Unavailable'}`,
      `Updated: ${formatTimestamp(fxMeta?.fetchedAt, lang)}`,
    ].join('\n');
  }

  // 4. DIESEL (High Speed Diesel — HSD)
  const dieselEntry = countryCfg.hasLiveFuelApi ? rates.dieselPkr : null;
  const dieselMeta = countryCfg.hasLiveFuelApi ? rates.dieselCheck ?? null : null;
  const dieselAvailable = Boolean(dieselEntry && dieselEntry.value > 0);
  const dieselStale = Boolean(dieselEntry?.isStale || dieselMeta?.discrepancy);
  let dieselBody: string;
  if (dieselAvailable && dieselEntry) {
    const statusLabel = dieselMeta?.discrepancy
      ? isUr
        ? 'آخری تصدیق شدہ ریکارڈ (تصدیق درکار)'
        : 'Last Verified Record (Cross-Check Flagged)'
      : dieselStale
        ? isUr
          ? 'محفوظ / کیش ریٹ'
          : 'Cached Rate (Last Verified)'
        : isUr
          ? 'اوگرا حوالہ (2 ذرائع سے تصدیق شدہ)'
          : 'OGRA Reference (Cross-Checked Mirrors)';
    dieselBody = [
      'APNA HISAB PLUS',
      isUr ? 'پاکستان ڈیزل (HSD) کی قیمت' : 'Pakistan High Speed Diesel (HSD) Price',
      `Status: ${statusLabel}`,
      `Category: High Speed Diesel (HSD)`,
      `Price: PKR ${dieselEntry.value.toFixed(2)} / Litre`,
      `Effective Date: ${dieselEntry.sourceUpdatedAt ?? 'Unavailable'}`,
      `OGRA Notification ID: ${dieselMeta?.ograDownloadId ? `#${dieselMeta.ograDownloadId}` : 'Unavailable'}`,
      ...(dieselMeta?.ograPdfUrl ? [`Official PDF: ${dieselMeta.ograPdfUrl}`] : []),
      `Source: ${dieselEntry.sourceName}`,
      `Last Verified: ${formatTimestamp(dieselMeta?.lastVerifiedAt ?? dieselEntry.fetchedAt, lang)}`,
      isUr
        ? 'نوٹ: یہ ڈیٹا تھرڈ پارٹی مررز (OilPrices.pk اور GitHub) سے لیا گیا ہے، براہِ راست سرکاری API نہیں۔ اصل OGRA PDF سے تصدیق کریں۔'
        : 'Note: Parsed via third-party mirrors (NOT a direct government API). Verify against the official OGRA PDF.',
    ].join('\n');
  } else {
    dieselBody = [
      'APNA HISAB PLUS',
      isUr ? 'ڈیزل (HSD) قیمت' : 'High Speed Diesel (HSD) Price',
      countryCfg.hasLiveFuelApi
        ? isUr
          ? 'ڈیزل کا موجودہ ریٹ دستیاب نہیں ہے۔'
          : 'Current verified diesel rate is unavailable.'
        : isUr
          ? `${countryCfg.nameEn} کے لیے مفت سرکاری ڈیزل API دستیاب نہیں ہے۔`
          : `No free official fuel API is available for ${countryCfg.nameEn}.`,
    ].join('\n');
  }

  // 5. HAJJ WA ZAKAT (Public reference rates only — zero personal Zakat entries)
  const usdToSar = getUsdToCurrencyRate(rates, 'SAR');
  const liveSarToPkr = usdToPkr > 0 && usdToSar > 0 ? usdToPkr / usdToSar : 0;
  const sarToPkrVal = liveSarToPkr > 0 ? liveSarToPkr : INITIAL_HAJJ_UMRAH_REFS.sarToPkrRef;
  const sarIsLive = liveSarToPkr > 0 && !fxMeta?.isStale;
  const hajjBody = [
    'APNA HISAB PLUS',
    isUr ? 'حج، عمرہ اور زکوٰۃ کے عوامی ریفرنس ریٹس' : 'Hajj, Umrah & Zakat Public Reference Rates',
    `Govt Hajj Est.: PKR ${INITIAL_HAJJ_UMRAH_REFS.hajjGovPkr.toLocaleString('en-PK')}`,
    `Private Hajj Est.: PKR ${INITIAL_HAJJ_UMRAH_REFS.hajjPrivatePkr.toLocaleString('en-PK')}`,
    `Umrah 14 Days Est.: PKR ${INITIAL_HAJJ_UMRAH_REFS.umrah14DaysPkr.toLocaleString('en-PK')}`,
    `Umrah 21 Days Est.: PKR ${INITIAL_HAJJ_UMRAH_REFS.umrah21DaysPkr.toLocaleString('en-PK')}`,
    `1 SAR → PKR: ${sarToPkrVal.toFixed(2)} (${sarIsLive ? 'Live FX Ref' : 'Initial/Cached Ref'})`,
    `Gold Nisab Ref: ${GOLD_NISAB_GRAMS} g | Silver Nisab Ref: ${SILVER_NISAB_GRAMS} g`,
    `Updated: ${formatTimestamp(fxMeta?.fetchedAt, lang)}`,
    isUr
      ? 'نوٹ: یہ صرف عوامی معلوماتی تخمینے ہیں۔ فقہی آراء اور سرکاری پیکجز مختلف ہو سکتے ہیں۔'
      : 'Note: Public reference estimates only. Scholarly opinions and official package prices vary.',
  ].join('\n');

  // 6. BUSINESS HISAB (Explicitly public market-rate summary ONLY — zero private ledger data)
  const bizUsd = usdToPkr > 0 ? `PKR ${usdToPkr.toFixed(2)}` : 'Unavailable';
  const bizPetrol = petrolAvailable && petrolEntry ? `PKR ${petrolEntry.value.toFixed(2)} / L` : 'Unavailable';
  const bizGold =
    goldAvailable && goldEntry
      ? formatMoney((goldEntry.value / TROY_OUNCE_TO_GRAMS) * usdToPkr * TOLA_TO_GRAMS, 'PKR')
      : 'Unavailable';
  const bizAnyAvailable = usdToPkr > 0 || petrolAvailable || goldAvailable;
  const bizAnyStale = Boolean(fxMeta?.isStale || petrolStale || goldStale);
  const bizBody = [
    'APNA HISAB PLUS',
    isUr ? 'کاروبار حساب — عوامی مارکیٹ ریٹس خلاصہ' : 'Business Hisab — Public Market Rate Summary',
    `Status: ${bizAnyAvailable ? (bizAnyStale ? 'Cached Public Reference' : 'Live Public Reference') : 'Unavailable'}`,
    `USD → PKR: ${bizUsd}`,
    `Petrol (MS): ${bizPetrol}`,
    `Gold 24K / Tola (Spot Ref): ${bizGold}`,
    `Updated: ${formatTimestamp(Math.max(fxMeta?.fetchedAt ?? 0, goldEntry?.fetchedAt ?? 0, petrolEntry?.fetchedAt ?? 0), lang)}`,
    isUr
      ? 'نوٹ: صرف عوامی ریٹس شیئر کیے گئے ہیں۔ کوئی ذاتی کاروباری ریکارڈ شامل نہیں۔'
      : 'Note: Public market rates only — no private business accounting records are included.',
  ].join('\n');

  return [
    {
      id: 'gold',
      titleEn: 'GOLD',
      titleUr: 'سونا (GOLD)',
      subtitleEn: 'Spot-derived rates & units',
      subtitleUr: 'سونے کے ریفرنس ریٹس',
      status: goldAvailable ? (goldStale ? 'cached' : 'live') : 'unavailable',
      message: goldBody,
    },
    {
      id: 'petrol',
      titleEn: 'PETROL',
      titleUr: 'پیٹرول (PETROL)',
      subtitleEn: 'Official fuel price reference',
      subtitleUr: 'سرکاری پیٹرول قیمت',
      status: petrolAvailable ? (petrolStale ? 'cached' : 'live') : 'unavailable',
      message: petrolBody,
    },
    {
      id: 'dollar',
      titleEn: 'DOLLAR / CURRENCY',
      titleUr: 'ڈالر / کرنسی',
      subtitleEn: 'Mid-market FX exchange rates',
      subtitleUr: 'موجودہ کرنسی ریٹس',
      status: fxAvailable ? (fxStale ? 'cached' : 'live') : 'unavailable',
      message: dollarBody,
    },
    {
      id: 'diesel',
      titleEn: 'DIESEL (HSD)',
      titleUr: 'ڈیزل (HSD)',
      subtitleEn: 'OGRA mirror ref & PDF link',
      subtitleUr: 'اوگرا مرر ریفرنس و PDF لنک',
      status: dieselAvailable ? (dieselStale ? 'cached' : 'live') : 'unavailable',
      message: dieselBody,
    },
    {
      id: 'hajj_zakat',
      titleEn: 'HAJJ WA ZAKAT',
      titleUr: 'حج و زکوٰۃ',
      subtitleEn: 'Public package & Nisab refs',
      subtitleUr: 'عوامی پیکجز اور نصاب ریفرنس',
      status: sarIsLive ? 'live' : 'cached',
      message: hajjBody,
    },
    {
      id: 'business_hisab',
      titleEn: 'BUSINESS HISAB',
      titleUr: 'کاروبار حساب',
      subtitleEn: 'Public market rates only',
      subtitleUr: 'صرف عوامی مارکیٹ ریٹس',
      status: bizAnyAvailable ? (bizAnyStale ? 'cached' : 'live') : 'unavailable',
      message: bizBody,
    },
  ];
}
