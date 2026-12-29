import type { Country, Currency, GoldKarat, GoldUnit, Language } from '../types/types';

export interface CountryConfig {
  code: Country;
  nameEn: string;
  nativeName: string;
  flag: string;
  defaultCurrency: Currency;
  suggestedLanguage: Language;
  locale: string;
  fuelUnit: 'litre' | 'gallon';
  hasLiveFuelApi: boolean;
  defaultGoldUnit: GoldUnit;
  goldUnits: GoldUnit[];
  goldKarats: GoldKarat[];
  defaultCity: string;
}

export const COUNTRY_CONFIGS: Record<Country, CountryConfig> = {
  PK: {
    code: 'PK',
    nameEn: 'Pakistan',
    nativeName: 'پاکستان',
    flag: '🇵🇰',
    defaultCurrency: 'PKR',
    suggestedLanguage: 'ur',
    locale: 'en-PK',
    fuelUnit: 'litre',
    hasLiveFuelApi: true,
    defaultGoldUnit: 'tola',
    goldUnits: ['tola', 'masha', 'ratti', '10g', 'gram'],
    goldKarats: [24, 22, 21, 18],
    defaultCity: 'Karachi',
  },
  US: {
    code: 'US',
    nameEn: 'United States',
    nativeName: 'United States',
    flag: '🇺🇸',
    defaultCurrency: 'USD',
    suggestedLanguage: 'en',
    locale: 'en-US',
    fuelUnit: 'gallon',
    hasLiveFuelApi: false,
    defaultGoldUnit: 'gram',
    goldUnits: ['gram', 'troy_oz'],
    goldKarats: [24, 22, 18, 14],
    defaultCity: 'New York',
  },
  SA: {
    code: 'SA',
    nameEn: 'Saudi Arabia',
    nativeName: 'المملكة العربية السعودية',
    flag: '🇸🇦',
    defaultCurrency: 'SAR',
    suggestedLanguage: 'ar',
    locale: 'en-SA',
    fuelUnit: 'litre',
    hasLiveFuelApi: false,
    defaultGoldUnit: 'gram',
    goldUnits: ['gram', '10g', 'tola'],
    goldKarats: [24, 22, 21, 18],
    defaultCity: 'Riyadh',
  },
  GB: {
    code: 'GB',
    nameEn: 'United Kingdom',
    nativeName: 'United Kingdom',
    flag: '🇬🇧',
    defaultCurrency: 'GBP',
    suggestedLanguage: 'en',
    locale: 'en-GB',
    fuelUnit: 'litre',
    hasLiveFuelApi: false,
    defaultGoldUnit: 'gram',
    goldUnits: ['gram', 'troy_oz'],
    goldKarats: [24, 22, 18, 9],
    defaultCity: 'London',
  },
  IN: {
    code: 'IN',
    nameEn: 'India',
    nativeName: 'भारत',
    flag: '🇮🇳',
    defaultCurrency: 'INR',
    suggestedLanguage: 'hi',
    locale: 'en-IN',
    fuelUnit: 'litre',
    hasLiveFuelApi: false,
    defaultGoldUnit: 'gram',
    goldUnits: ['gram', '10g', 'tola'],
    goldKarats: [24, 22, 18],
    defaultCity: 'Mumbai',
  },
  AE: {
    code: 'AE',
    nameEn: 'United Arab Emirates',
    nativeName: 'الإمارات العربية المتحدة',
    flag: '🇦🇪',
    defaultCurrency: 'AED',
    suggestedLanguage: 'ar',
    locale: 'en-AE',
    fuelUnit: 'litre',
    hasLiveFuelApi: false,
    defaultGoldUnit: 'gram',
    goldUnits: ['gram', '10g', 'tola'],
    goldKarats: [24, 22, 21, 18],
    defaultCity: 'Dubai',
  },
  TR: {
    code: 'TR',
    nameEn: 'Turkey',
    nativeName: 'Türkiye',
    flag: '🇹🇷',
    defaultCurrency: 'TRY',
    suggestedLanguage: 'tr',
    locale: 'tr-TR',
    fuelUnit: 'litre',
    hasLiveFuelApi: false,
    defaultGoldUnit: 'gram',
    goldUnits: ['gram', '10g', 'troy_oz'],
    goldKarats: [24, 22, 18, 14],
    defaultCity: 'Istanbul',
  },
  ID: {
    code: 'ID',
    nameEn: 'Indonesia',
    nativeName: 'Indonesia',
    flag: '🇮🇩',
    defaultCurrency: 'IDR',
    suggestedLanguage: 'id',
    locale: 'id-ID',
    fuelUnit: 'litre',
    hasLiveFuelApi: false,
    defaultGoldUnit: 'gram',
    goldUnits: ['gram', '10g', 'troy_oz'],
    goldKarats: [24, 22, 18],
    defaultCity: 'Jakarta',
  },
  MY: {
    code: 'MY',
    nameEn: 'Malaysia',
    nativeName: 'Malaysia',
    flag: '🇲🇾',
    defaultCurrency: 'MYR',
    suggestedLanguage: 'ms',
    locale: 'ms-MY',
    fuelUnit: 'litre',
    hasLiveFuelApi: false,
    defaultGoldUnit: 'gram',
    goldUnits: ['gram', '10g', 'troy_oz'],
    goldKarats: [24, 22, 18],
    defaultCity: 'Kuala Lumpur',
  },
  BD: {
    code: 'BD',
    nameEn: 'Bangladesh',
    nativeName: 'বাংলাদেশ',
    flag: '🇧🇩',
    defaultCurrency: 'BDT',
    suggestedLanguage: 'bn',
    locale: 'en-BD',
    fuelUnit: 'litre',
    hasLiveFuelApi: false,
    defaultGoldUnit: 'tola',
    goldUnits: ['tola', '10g', 'gram'],
    goldKarats: [24, 22, 21, 18],
    defaultCity: 'Dhaka',
  },
  FR: {
    code: 'FR',
    nameEn: 'France',
    nativeName: 'France',
    flag: '🇫🇷',
    defaultCurrency: 'EUR',
    suggestedLanguage: 'fr',
    locale: 'fr-FR',
    fuelUnit: 'litre',
    hasLiveFuelApi: false,
    defaultGoldUnit: 'gram',
    goldUnits: ['gram', 'troy_oz'],
    goldKarats: [24, 18, 14, 9],
    defaultCity: 'Paris',
  },
  ES: {
    code: 'ES',
    nameEn: 'Spain',
    nativeName: 'España',
    flag: '🇪🇸',
    defaultCurrency: 'EUR',
    suggestedLanguage: 'es',
    locale: 'es-ES',
    fuelUnit: 'litre',
    hasLiveFuelApi: false,
    defaultGoldUnit: 'gram',
    goldUnits: ['gram', 'troy_oz'],
    goldKarats: [24, 18, 14, 9],
    defaultCity: 'Madrid',
  },
};

export const COUNTRY_LIST: CountryConfig[] = Object.values(COUNTRY_CONFIGS);

export const CURRENCY_LIST: { code: Currency; symbol: string; name: string; decimals: number }[] = [
  { code: 'PKR', symbol: 'PKR', name: 'Pakistani Rupee', decimals: 0 },
  { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2 },
  { code: 'SAR', symbol: 'SAR', name: 'Saudi Riyal', decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', decimals: 2 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', decimals: 2 },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham', decimals: 2 },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira', decimals: 2 },
  { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah', decimals: 0 },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', decimals: 2 },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', decimals: 0 },
  { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2 },
  { code: 'KWD', symbol: 'KWD', name: 'Kuwaiti Dinar', decimals: 3 },
];

export const CURRENCY_META: Record<Currency, { code: Currency; symbol: string; name: string; decimals: number }> =
  CURRENCY_LIST.reduce(
    (acc, item) => {
      acc[item.code] = item;
      return acc;
    },
    {} as Record<Currency, { code: Currency; symbol: string; name: string; decimals: number }>
  );

const SUPPORTED_COUNTRY_CODES = new Set<string>(Object.keys(COUNTRY_CONFIGS));
const SUPPORTED_LANG_CODES = new Set<Language>(['ur', 'en', 'ar', 'hi', 'bn', 'tr', 'id', 'ms', 'fr', 'es']);

export function normalizeCountryCode(code?: string | null): Country {
  const upper = String(code ?? '').trim().toUpperCase();
  if (SUPPORTED_COUNTRY_CODES.has(upper)) return upper as Country;
  return 'PK';
}

export function isSupportedCountry(code?: string | null): code is Country {
  return SUPPORTED_COUNTRY_CODES.has(String(code ?? '').trim().toUpperCase());
}

/**
 * Independent browser language detection.
 * NEVER uses country to force language. Falls back cleanly to 'en'.
 */
export function detectBrowserLanguage(preferredLocales?: readonly string[]): Language {
  const rawList =
    preferredLocales ??
    (typeof navigator !== 'undefined'
      ? navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : []);

  for (const raw of rawList) {
    const primary = String(raw || '').trim().toLowerCase().split(/[-_]/)[0];
    if (SUPPORTED_LANG_CODES.has(primary as Language)) {
      return primary as Language;
    }
  }
  return 'en';
}

const IP_CACHE_KEY = 'ahp_ip_country_v1';

interface CachedIpGeo {
  country: Country;
  city?: string;
  detectedAt: number;
}

export async function detectCountryByIp(): Promise<{ country: Country; city?: string } | null> {
  // Check 24-hour local cache first
  try {
    const raw = localStorage.getItem(IP_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CachedIpGeo;
      if (parsed?.country && isSupportedCountry(parsed.country) && Date.now() - parsed.detectedAt < 24 * 60 * 60 * 1000) {
        return { country: parsed.country, city: parsed.city };
      }
    }
  } catch {
    // Ignore storage issues
  }

  const fetchJson = async (url: string): Promise<Record<string, unknown> | null> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      return (await res.json()) as Record<string, unknown>;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  };

  // Primary free no-key IP geolocation endpoint (no GPS permission required)
  const primary = await fetchJson('https://ipwho.is/');
  if (primary && primary.success !== false && typeof primary.country_code === 'string') {
    const code = primary.country_code.toUpperCase();
    const city = typeof primary.city === 'string' && primary.city.trim() ? primary.city.trim() : undefined;
    if (isSupportedCountry(code)) {
      try {
        localStorage.setItem(IP_CACHE_KEY, JSON.stringify({ country: code, city, detectedAt: Date.now() }));
      } catch {
        // Ignore storage issues
      }
      return { country: code, city };
    }
    return { country: 'US', city };
  }

  // Fallback free no-key endpoint
  const fallback = await fetchJson('https://get.geojs.io/v1/ip/country.json');
  if (fallback && typeof fallback.country === 'string') {
    const code = fallback.country.toUpperCase();
    const mapped: Country = isSupportedCountry(code) ? code : 'US';
    try {
      localStorage.setItem(IP_CACHE_KEY, JSON.stringify({ country: mapped, detectedAt: Date.now() }));
    } catch {
      // Ignore storage issues
    }
    return { country: mapped };
  }

  return null;
}

export function getCountryConfig(country: Country): CountryConfig {
  return COUNTRY_CONFIGS[country] ?? COUNTRY_CONFIGS.PK;
}

export function getAllGoldUnitGrams(unit: GoldUnit): number {
  switch (unit) {
    case 'tola':
      return 11.6638038;
    case 'masha':
      return 11.6638038 / 12;
    case 'ratti':
      return 11.6638038 / 96;
    case '10g':
      return 10;
    case 'troy_oz':
      return 31.1034768;
    case 'gram':
    default:
      return 1;
  }
}

export function getGoldUnitLabel(unit: GoldUnit, lang: Language): string {
  const labels: Record<GoldUnit, Record<Language, string>> = {
    tola: {
      en: 'Tola',
      ur: 'تولہ',
      ar: 'تولة',
      hi: 'तोला',
      bn: 'তোলা',
      tr: 'Tola',
      id: 'Tola',
      ms: 'Tola',
      fr: 'Tola',
      es: 'Tola',
    },
    masha: {
      en: 'Masha',
      ur: 'ماشہ',
      ar: 'ماشا',
      hi: 'माशा',
      bn: 'মাশা',
      tr: 'Masha',
      id: 'Masha',
      ms: 'Masha',
      fr: 'Masha',
      es: 'Masha',
    },
    ratti: {
      en: 'Ratti',
      ur: 'رتی',
      ar: 'راتي',
      hi: 'रत्ती',
      bn: 'রতি',
      tr: 'Ratti',
      id: 'Ratti',
      ms: 'Ratti',
      fr: 'Ratti',
      es: 'Ratti',
    },
    '10g': {
      en: '10 Grams',
      ur: '10 گرام',
      ar: '10 جرام',
      hi: '10 ग्राम',
      bn: '১০ গ্রাম',
      tr: '10 Gram',
      id: '10 Gram',
      ms: '10 Gram',
      fr: '10 Grammes',
      es: '10 Gramos',
    },
    gram: {
      en: 'Gram',
      ur: 'گرام',
      ar: 'جرام',
      hi: 'ग्राम',
      bn: 'গ্রাম',
      tr: 'Gram',
      id: 'Gram',
      ms: 'Gram',
      fr: 'Gramme',
      es: 'Gramo',
    },
    troy_oz: {
      en: 'Troy Ounce',
      ur: 'ٹرائے اونس',
      ar: 'أونصة تروي',
      hi: 'ट्रॉय औंस',
      bn: 'ট্রয় আউন্স',
      tr: 'Troy Ons',
      id: 'Troy Ounce',
      ms: 'Troy Ounce',
      fr: 'Once troy',
      es: 'Onza troy',
    },
  };
  return labels[unit]?.[lang] ?? labels[unit].en;
}
