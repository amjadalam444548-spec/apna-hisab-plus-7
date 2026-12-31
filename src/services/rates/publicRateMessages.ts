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
import type { AppSettings, Currency, RatesState } from '../../core/types/types';
import {
  formatMoney,
  TOLA_TO_GRAMS,
} from '../calculations/accounting';
import { getCountryConfig } from '../../core/config/countries';
import { formatRelativeTime, getUsdToCurrencyRate } from './rates';
import {
  classifySourceName,
  extractValidIsoDate,
  formatPktDateTime,
  getClassificationLabel,
} from '../storage/marketHistory';
import {
  GOLD_NISAB_GRAMS,
  INITIAL_HAJJ_UMRAH_REFS,
  SILVER_NISAB_GRAMS,
} from '../calculations/islamicCalcs';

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
  return `${formatPktDateTime(ts, lang)} (${formatRelativeTime(ts, lang)})`;
}

function formatEffectiveDate(raw: string | undefined, lang: AppSettings['language']): string {
  const iso = extractValidIsoDate(raw);
  if (!iso) return lang === 'ur' ? 'تاریخ دستیاب نہیں' : 'Not provided by source';
  const [y, m, d] = iso.split('-');
  return `${d}-${m}-${y}`;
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
  const usdEntry = rates.usdToPkr ?? null;
  const fxMeta = rates.fxMeta ?? rates.usdToPkr;

  // 1. GOLD (honestly distinguish direct official vs private mirror vs derived karats)
  const goldEntry = rates.goldSarafa24kPkrPerTola ?? null;
  const gold22Entry = rates.goldSarafa22kPkrPerTola ?? null;
  const goldAvailable = Boolean(goldEntry && goldEntry.value > 0);
  const goldStale = Boolean(goldEntry?.isStale);
  const goldClass = goldAvailable && goldEntry
    ? classifySourceName(goldEntry.sourceName, goldEntry.sourceUrl)
    : 'unavailable';
  const goldClassLabel = getClassificationLabel(goldClass, lang);
  const goldIsOfficial = goldClass === 'official' && !goldStale;

  let goldBody: string;
  if (goldAvailable && goldEntry) {
    const pkrPerTola24 = goldEntry.value;
    const pkrPerGram24 = pkrPerTola24 / TOLA_TO_GRAMS;
    const pkrPer10g24 = pkrPerGram24 * 10;
    const hasReported22k = Boolean(gold22Entry && gold22Entry.value > 0);
    const pkrPerTola22 = hasReported22k && gold22Entry ? gold22Entry.value : pkrPerTola24 * (22 / 24);
    const pkrPerTola21 = pkrPerTola24 * (21 / 24);
    const pkrPerTola18 = pkrPerTola24 * (18 / 24);
    const statusLabel = goldStale
      ? isUr
        ? `محفوظ / کیش (${goldClassLabel})`
        : `Cached / Stale (${goldClassLabel})`
      : goldIsOfficial
        ? isUr
          ? 'سرکاری تصدیق شدہ ریٹ'
          : 'Official Verified Rate'
        : isUr
          ? `${goldClassLabel} ریفرنس`
          : `${goldClassLabel} Reference`;
    goldBody = [
      'APNA HISAB PLUS',
      isUr
        ? 'پاکستان مقامی سونا (صرافہ / APGJSA سے منسوب)'
        : 'Pakistan Local Gold Rates (Sarafa / APGJSA-attributed)',
      `Classification: ${goldClassLabel}`,
      `Status: ${statusLabel}`,
      `24K Per Tola: ${formatMoney(pkrPerTola24, 'PKR')}`,
      `24K Per 10 Gram (Derived from Tola): ${formatMoney(pkrPer10g24, 'PKR')}`,
      `24K Per 1 Gram (Derived from Tola): ${formatMoney(pkrPerGram24, 'PKR')}`,
      `22K Per Tola (${hasReported22k ? 'Reported' : 'Derived from 24K'}): ${formatMoney(pkrPerTola22, 'PKR')}`,
      `21K Per Tola (Derived from 24K): ${formatMoney(pkrPerTola21, 'PKR')}`,
      `18K Per Tola (Derived from 24K): ${formatMoney(pkrPerTola18, 'PKR')}`,
      `Effective Date: ${formatEffectiveDate(goldEntry.sourceUpdatedAt, lang)}`,
      `Retrieved: ${formatTimestamp(goldEntry.fetchedAt, lang)}`,
      `Source: ${goldEntry.sourceName || 'Unspecified source'}`,
      isUr
        ? 'نوٹ: جب ماخذ پرائیویٹ مرر ہو تو یہ براہِ راست سرکاری APGJSA تصدیق شدہ ریٹ نہیں ہے۔ زیورات کی مزدوری الگ ہو سکتی ہے۔'
        : 'Note: Third-party mirrors are not directly verified official APGJSA publications. Local making charges may apply.',
    ].join('\n');
  } else {
    goldBody = [
      'APNA HISAB PLUS',
      isUr ? 'سونے کے ریٹس' : 'Pakistan Gold Rates',
      'Status: Unavailable',
      isUr ? 'موجودہ مقامی سونے کا ریٹ دستیاب نہیں ہے۔' : 'Current local gold rate is unavailable.',
    ].join('\n');
  }

  // 2. PETROL
  const petrolEntry = countryCfg.hasLiveFuelApi ? rates.petrolPkr : null;
  const petrolAvailable = Boolean(petrolEntry && petrolEntry.value > 0);
  const petrolStale = Boolean(petrolEntry?.isStale);
  const petrolClass = petrolAvailable && petrolEntry
    ? classifySourceName(petrolEntry.sourceName, petrolEntry.sourceUrl)
    : 'unavailable';
  const petrolClassLabel = getClassificationLabel(petrolClass, lang);
  const petrolIsOfficial = petrolClass === 'official' && !petrolStale;

  let petrolBody: string;
  if (petrolAvailable && petrolEntry) {
    const statusLabel = petrolStale
      ? isUr
        ? `محفوظ / پرانا ریٹ (${petrolClassLabel})`
        : `Cached / Stale (${petrolClassLabel})`
      : petrolIsOfficial
        ? isUr
          ? 'سرکاری OGRA نوٹیفکیشن ریٹ'
          : 'Official OGRA Notified Rate'
        : isUr
          ? `${petrolClassLabel} ریفرنس`
          : `${petrolClassLabel} Reference`;
    petrolBody = [
      'APNA HISAB PLUS',
      isUr ? 'پاکستان پیٹرول کی قیمت' : 'Pakistan Petrol Price Reference',
      `Classification: ${petrolClassLabel}`,
      `Status: ${statusLabel}`,
      `Category: Petrol (Motor Spirit)`,
      `Price: PKR ${petrolEntry.value.toFixed(2)} / Litre`,
      `Effective Date: ${formatEffectiveDate(petrolEntry.sourceUpdatedAt, lang)}`,
      `Source: ${petrolEntry.sourceName || 'Unspecified source'}`,
      `Retrieved: ${formatTimestamp(petrolEntry.fetchedAt, lang)}`,
      isUr
        ? 'نوٹ: تصدیق کے لیے اصل سرکاری OGRA نوٹیفکیشن یا قریبی پمپ دیکھیں۔'
        : 'Note: Verify final pump prices against official OGRA notifications.',
    ].join('\n');
  } else {
    petrolBody = [
      'APNA HISAB PLUS',
      isUr ? 'پیٹرول کی قیمت' : 'Petrol Price Reference',
      'Status: Unavailable',
      countryCfg.hasLiveFuelApi
        ? isUr
          ? 'پیٹرول کا موجودہ تصدیق شدہ ریٹ دستیاب نہیں ہے۔'
          : 'Current verified petrol rate is unavailable.'
        : isUr
          ? `${countryCfg.nameEn} کے لیے مفت سرکاری پیٹرول API دستیاب نہیں ہے۔`
          : `No free official fuel API is available for ${countryCfg.nameEn}.`,
    ].join('\n');
  }

  // 3. DOLLAR / CURRENCY (separate USD/PKR source vs intl mid-market FX)
  const fxAvailable = Boolean(fxMeta && usdToPkr > 0);
  const fxStale = Boolean(fxMeta?.isStale);
  const usdSourceName = usdEntry?.sourceName || fxMeta?.sourceName || 'Unavailable';
  const usdClass = usdEntry && usdEntry.value > 0
    ? classifySourceName(usdEntry.sourceName, usdEntry.sourceUrl)
    : fxAvailable && fxMeta
      ? classifySourceName(fxMeta.sourceName, fxMeta.sourceUrl)
      : 'unavailable';
  const usdClassLabel = getClassificationLabel(usdClass, lang);
  const fxMetaClass = fxAvailable && fxMeta
    ? classifySourceName(fxMeta.sourceName, fxMeta.sourceUrl)
    : 'unavailable';
  const fxMetaClassLabel = getClassificationLabel(fxMetaClass, lang);

  let dollarBody: string;
  if (fxAvailable && fxMeta) {
    const statusLabel = fxStale
      ? isUr
        ? `محفوظ / کیش (${usdClassLabel})`
        : `Cached / Stale (${usdClassLabel})`
      : isUr
        ? `${usdClassLabel} ریفرنس`
        : `${usdClassLabel} Reference`;
    const fxLines = PUBLIC_FX_CODES.map((code) => {
      const rate = getUsdToCurrencyRate(rates, code);
      if (rate <= 0) return `1 USD → ${code}: Unavailable`;
      const decimals = code === 'KWD' ? 3 : rate >= 100 ? 2 : 4;
      const tag = code === 'PKR' ? ` (${usdClassLabel})` : ` (${fxMetaClassLabel})`;
      return `1 USD → ${code}: ${rate.toFixed(decimals)}${tag}`;
    });
    dollarBody = [
      'APNA HISAB PLUS',
      isUr ? 'ڈالر اور کرنسی ایکسچینج ریٹس' : 'Dollar & Currency Exchange Rates',
      `Classification: ${usdClassLabel}`,
      `Status: ${statusLabel}`,
      ...fxLines,
      `USD/PKR Source: ${usdSourceName}`,
      `USD/PKR Effective Date: ${formatEffectiveDate(usdEntry?.sourceUpdatedAt ?? fxMeta.sourceUpdatedAt, lang)}`,
      ...(fxMeta.sourceName && fxMeta.sourceName !== usdSourceName
        ? [`Other FX Source: ${fxMeta.sourceName} (${fxMetaClassLabel})`]
        : []),
      `Retrieved: ${formatTimestamp(fxMeta.fetchedAt, lang)}`,
      isUr
        ? 'نوٹ: پرائیویٹ مرر یا مڈ مارکیٹ ریفرنس ریٹس ہیں — براہِ راست SBP سرکاری ڈیٹا نہیں، اور بینک/اوپن مارکیٹ ریٹ مختلف ہو سکتے ہیں۔'
        : 'Note: Private mirror and mid-market references are not directly verified SBP publications. Bank and open-market buy/sell rates differ.',
    ].join('\n');
  } else {
    dollarBody = [
      'APNA HISAB PLUS',
      isUr ? 'ڈالر اور کرنسی ریٹس' : 'Dollar & Currency Exchange Rates',
      'Status: Unavailable',
      isUr ? 'موجودہ کرنسی ریٹس دستیاب نہیں ہیں۔' : 'Current exchange rates are unavailable.',
      `Source: ${fxMeta?.sourceName ?? 'Unavailable'}`,
      `Retrieved: ${formatTimestamp(fxMeta?.fetchedAt, lang)}`,
    ].join('\n');
  }

  // 4. DIESEL (High Speed Diesel — HSD)
  const dieselEntry = countryCfg.hasLiveFuelApi ? rates.dieselPkr : null;
  const dieselMeta = countryCfg.hasLiveFuelApi ? rates.dieselCheck ?? null : null;
  const dieselAvailable = Boolean(dieselEntry && dieselEntry.value > 0);
  const dieselStale = Boolean(dieselEntry?.isStale || dieselMeta?.discrepancy);
  const dieselClass = dieselAvailable && dieselEntry
    ? classifySourceName(dieselEntry.sourceName, dieselEntry.sourceUrl ?? dieselMeta?.ograPdfUrl)
    : 'unavailable';
  const dieselClassLabel = getClassificationLabel(dieselClass, lang);
  const dieselIsDirectOfficial =
    dieselClass === 'official' &&
    Boolean(dieselMeta?.ograPdfUrl && /ogra\.org\.pk/i.test(dieselMeta.ograPdfUrl)) &&
    !dieselStale;

  let dieselBody: string;
  if (dieselAvailable && dieselEntry) {
    const statusLabel = dieselMeta?.discrepancy
      ? isUr
        ? 'ذرائع میں تضاد / تصدیق درکار'
        : 'Cross-Check Flagged (Verification Needed)'
      : dieselStale
        ? isUr
          ? `محفوظ / پرانا ریکارڈ (${dieselClassLabel})`
          : `Cached / Stale (${dieselClassLabel})`
        : dieselIsDirectOfficial
          ? isUr
            ? 'سرکاری OGRA نوٹیفکیشن PDF ریٹ'
            : 'Official OGRA PDF Notified Rate'
          : isUr
            ? `${dieselClassLabel} ریفرنس`
            : `${dieselClassLabel} Reference`;
    dieselBody = [
      'APNA HISAB PLUS',
      isUr ? 'پاکستان ڈیزل (HSD) کی قیمت' : 'Pakistan High Speed Diesel (HSD) Price',
      `Classification: ${dieselClassLabel}`,
      `Status: ${statusLabel}`,
      `Category: High Speed Diesel (HSD)`,
      `Price: PKR ${dieselEntry.value.toFixed(2)} / Litre`,
      `Effective Date: ${formatEffectiveDate(dieselEntry.sourceUpdatedAt, lang)}`,
      `OGRA Notification ID: ${dieselMeta?.ograDownloadId ? `#${dieselMeta.ograDownloadId}` : 'Unavailable'}`,
      ...(dieselMeta?.ograPdfUrl ? [`OGRA PDF: ${dieselMeta.ograPdfUrl}`] : []),
      `Source: ${dieselEntry.sourceName || 'Unspecified source'}`,
      `Retrieved: ${formatTimestamp(dieselMeta?.lastVerifiedAt ?? dieselEntry.fetchedAt, lang)}`,
      ...(dieselMeta?.discrepancy ? [`Flag: ${dieselMeta.discrepancy}`] : []),
      isUr
        ? dieselIsDirectOfficial
          ? 'نوٹ: سرکاری اوگرا نوٹیفکیشن PDF سے حاصل کردہ۔'
          : 'نوٹ: یہ آخری دستیاب یا مرر ریفرنس ہے — تصدیق کے لیے اصل OGRA PDF دیکھیں۔'
        : dieselIsDirectOfficial
          ? 'Note: Verified from official OGRA notification PDF.'
          : 'Note: Third-party mirror or last cached reference — verify against the official OGRA PDF.',
    ].join('\n');
  } else {
    dieselBody = [
      'APNA HISAB PLUS',
      isUr ? 'ڈیزل (HSD) قیمت' : 'High Speed Diesel (HSD) Price',
      'Status: Unavailable',
      countryCfg.hasLiveFuelApi
        ? isUr
          ? 'ڈیزل کا موجودہ تصدیق شدہ ریٹ دستیاب نہیں ہے۔'
          : 'Current verified diesel rate is unavailable.'
        : isUr
          ? `${countryCfg.nameEn} کے لیے مفت سرکاری ڈیزل API دستیاب نہیں ہے۔`
          : `No free official fuel API is available for ${countryCfg.nameEn}.`,
    ].join('\n');
  }

  // 5. HAJJ WA ZAKAT (Public reference estimates only — zero personal Zakat entries)
  const usdToSar = getUsdToCurrencyRate(rates, 'SAR');
  const liveSarToPkr = usdToPkr > 0 && usdToSar > 0 ? usdToPkr / usdToSar : 0;
  const sarToPkrVal = liveSarToPkr > 0 ? liveSarToPkr : INITIAL_HAJJ_UMRAH_REFS.sarToPkrRef;
  const sarIsLive = liveSarToPkr > 0 && !fxMeta?.isStale;
  const hajjBody = [
    'APNA HISAB PLUS',
    isUr ? 'حج، عمرہ اور زکوٰۃ کے عوامی ریفرنس ریٹس' : 'Hajj, Umrah & Zakat Public Reference Rates',
    'Classification: Estimate / Public Reference',
    `Govt Hajj Est.: PKR ${INITIAL_HAJJ_UMRAH_REFS.hajjGovPkr.toLocaleString('en-PK')}`,
    `Private Hajj Est.: PKR ${INITIAL_HAJJ_UMRAH_REFS.hajjPrivatePkr.toLocaleString('en-PK')}`,
    `Umrah 14 Days Est.: PKR ${INITIAL_HAJJ_UMRAH_REFS.umrah14DaysPkr.toLocaleString('en-PK')}`,
    `Umrah 21 Days Est.: PKR ${INITIAL_HAJJ_UMRAH_REFS.umrah21DaysPkr.toLocaleString('en-PK')}`,
    `1 SAR → PKR: ${sarToPkrVal.toFixed(2)} (${sarIsLive ? `Derived · ${fxMetaClassLabel}` : 'Initial / Cached Estimate'})`,
    `Gold Nisab Ref: ${GOLD_NISAB_GRAMS} g | Silver Nisab Ref: ${SILVER_NISAB_GRAMS} g`,
    `Retrieved: ${formatTimestamp(fxMeta?.fetchedAt, lang)}`,
    isUr
      ? 'نوٹ: یہ صرف عوامی معلوماتی تخمینے ہیں۔ فقہی آراء اور سرکاری پیکجز مختلف ہو سکتے ہیں۔'
      : 'Note: Public reference estimates only. Scholarly opinions and official package prices vary.',
  ].join('\n');

  // 6. BUSINESS HISAB (Explicitly public market-rate summary ONLY — zero private ledger data)
  const bizUsd = usdToPkr > 0 ? `PKR ${usdToPkr.toFixed(2)} (${usdClassLabel})` : 'Unavailable';
  const bizPetrol =
    petrolAvailable && petrolEntry
      ? `PKR ${petrolEntry.value.toFixed(2)} / L (${petrolClassLabel})`
      : 'Unavailable';
  const bizGold =
    goldAvailable && goldEntry
      ? `${formatMoney(goldEntry.value, 'PKR')} (${goldClassLabel})`
      : 'Unavailable';
  const bizAnyAvailable = usdToPkr > 0 || petrolAvailable || goldAvailable;
  const bizAnyStale = Boolean(fxMeta?.isStale || petrolStale || goldStale);
  const bizAllOfficial =
    bizAnyAvailable &&
    (!goldAvailable || goldIsOfficial) &&
    (!petrolAvailable || petrolIsOfficial) &&
    (!fxAvailable || (usdClass === 'official' && !fxStale));

  const bizBody = [
    'APNA HISAB PLUS',
    isUr ? 'کاروبار حساب — عوامی مارکیٹ ریٹس خلاصہ' : 'Business Hisab — Public Market Rate Summary',
    `Status: ${
      !bizAnyAvailable
        ? 'Unavailable'
        : bizAnyStale
          ? 'Mixed / Cached Market References'
          : bizAllOfficial
            ? 'Official Verified Rates'
            : 'Public Market References (Mixed Sources)'
    }`,
    `USD → PKR: ${bizUsd}`,
    `Petrol: ${bizPetrol}`,
    `Gold 24K / Tola: ${bizGold}`,
    `Retrieved: ${formatTimestamp(Math.max(fxMeta?.fetchedAt ?? 0, goldEntry?.fetchedAt ?? 0, petrolEntry?.fetchedAt ?? 0), lang)}`,
    isUr
      ? 'نوٹ: صرف عوامی ریٹس شیئر کیے گئے ہیں۔ کوئی ذاتی کاروباری ریکارڈ شامل نہیں۔'
      : 'Note: Public market rates only — no private business accounting records are included.',
  ].join('\n');

  return [
    {
      id: 'gold',
      titleEn: 'GOLD',
      titleUr: 'سونا (GOLD)',
      subtitleEn: goldAvailable ? `${goldClassLabel} local rates` : 'Rate unavailable',
      subtitleUr: goldAvailable ? `${goldClassLabel} مقامی ریٹس` : 'ریٹ دستیاب نہیں',
      status: goldAvailable ? (goldStale ? 'cached' : 'live') : 'unavailable',
      message: goldBody,
    },
    {
      id: 'petrol',
      titleEn: 'PETROL',
      titleUr: 'پیٹرول (PETROL)',
      subtitleEn: petrolAvailable ? `${petrolClassLabel} petrol rate` : 'Rate unavailable',
      subtitleUr: petrolAvailable ? `${petrolClassLabel} پیٹرول قیمت` : 'ریٹ دستیاب نہیں',
      status: petrolAvailable ? (petrolStale ? 'cached' : 'live') : 'unavailable',
      message: petrolBody,
    },
    {
      id: 'dollar',
      titleEn: 'DOLLAR / CURRENCY',
      titleUr: 'ڈالر / کرنسی',
      subtitleEn: fxAvailable ? `${usdClassLabel} FX rates` : 'Rate unavailable',
      subtitleUr: fxAvailable ? `${usdClassLabel} ایکسچینج ریٹس` : 'ریٹ دستیاب نہیں',
      status: fxAvailable ? (fxStale ? 'cached' : 'live') : 'unavailable',
      message: dollarBody,
    },
    {
      id: 'diesel',
      titleEn: 'DIESEL (HSD)',
      titleUr: 'ڈیزل (HSD)',
      subtitleEn: dieselAvailable ? `${dieselClassLabel} HSD rate` : 'Rate unavailable',
      subtitleUr: dieselAvailable ? `${dieselClassLabel} ڈیزل قیمت` : 'ریٹ دستیاب نہیں',
      status: dieselAvailable ? (dieselStale ? 'cached' : 'live') : 'unavailable',
      message: dieselBody,
    },
    {
      id: 'hajj_zakat',
      titleEn: 'HAJJ WA ZAKAT',
      titleUr: 'حج و زکوٰۃ',
      subtitleEn: 'Estimate & Nisab refs',
      subtitleUr: 'تخمینہ اور نصاب ریفرنس',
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
