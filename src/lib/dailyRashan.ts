import type { RatesState } from '../types';

export const RASHAN_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
] as const;

export type RashanCity = (typeof RASHAN_CITIES)[number];

export type RashanCategoryId = 'sabzi' | 'phal' | 'gas_bijli' | 'rashan';

export interface RashanItem {
  id: string;
  category: RashanCategoryId;
  nameEn: string;
  nameUr: string;
  unit: string;
}

export const RASHAN_CITY_PROVINCE: Record<RashanCity, string> = {
  Karachi: 'Sindh',
  Lahore: 'Punjab',
  Islamabad: 'ICT',
  Rawalpindi: 'Punjab',
  Faisalabad: 'Punjab',
  Multan: 'Punjab',
  Peshawar: 'Khyber Pakhtunkhwa',
  Quetta: 'Balochistan',
};

export type RashanCadence = 'daily' | 'weekly' | 'monthly';

export interface RashanRateRecord {
  itemId: string;
  city: RashanCity;
  price: number | null;
  /** Optional previous verified rate to show a real change badge when available */
  previousPrice?: number | null;
  currency: 'PKR';
  /** ISO YYYY-MM-DD or null when rate is unavailable — NEVER substitute today's date */
  date: string | null;
  /** Frequency published by daily-rate-1.netlify.app */
  cadence?: RashanCadence;
  sourceUrl?: string;
}

/**
 * Connected owner Rate System source URL.
 * All three endpoints (/api/daily, /api/weekly, /api/monthly) on daily-rate-1.netlify.app
 * are fetched strictly server-side by `/api/rates` (`RATE_API_KEY`) and NEVER embedded in client code.
 */
export const RASHAN_RATE_SOURCE_URL = 'https://daily-rate-1.netlify.app';
export const RASHAN_RATE_PROXY_ENDPOINT = '/api/rates';

export const RASHAN_FAVORITES_STORAGE_KEY = 'apna_hisab_daily_rashan_favorites_v1';
export const RASHAN_CITY_STORAGE_KEY = 'apna_hisab_daily_rashan_city_v1';

/**
 * Canonical Daily Rashan item catalog across the 4 categories.
 * Every item has a unique ID and appears strictly once.
 */
const RAW_RASHAN_ITEMS: RashanItem[] = [
  // Sabzi (Exact 18 unique items matching the Sabzi ke Rates design)
  { id: 'sabzi_aloo', category: 'sabzi', nameEn: 'Aloo', nameUr: 'آلو', unit: 'kg' },
  { id: 'sabzi_pyaz', category: 'sabzi', nameEn: 'Pyaz', nameUr: 'پیاز', unit: 'kg' },
  { id: 'sabzi_tamatar', category: 'sabzi', nameEn: 'Tamatar', nameUr: 'ٹماٹر', unit: 'kg' },
  { id: 'sabzi_adrak', category: 'sabzi', nameEn: 'Adrak', nameUr: 'ادرک', unit: 'kg' },
  { id: 'sabzi_lehsan', category: 'sabzi', nameEn: 'Lehsun', nameUr: 'لہسن', unit: 'kg' },
  { id: 'sabzi_hari_mirch', category: 'sabzi', nameEn: 'Hari Mirch', nameUr: 'ہری مرچ', unit: 'kg' },
  { id: 'sabzi_phool_gobhi', category: 'sabzi', nameEn: 'Phool Gobhi', nameUr: 'پھول گوبھی', unit: 'kg' },
  { id: 'sabzi_band_gobhi', category: 'sabzi', nameEn: 'Band Gobhi', nameUr: 'بند گوبھی', unit: 'kg' },
  { id: 'sabzi_palak', category: 'sabzi', nameEn: 'Palak', nameUr: 'پالک', unit: 'kg' },
  { id: 'sabzi_baingan', category: 'sabzi', nameEn: 'Baingan', nameUr: 'بینگن', unit: 'kg' },
  { id: 'sabzi_kheera', category: 'sabzi', nameEn: 'Kheera', nameUr: 'کھیرا', unit: 'kg' },
  { id: 'sabzi_gajar', category: 'sabzi', nameEn: 'Gajar', nameUr: 'گاجر', unit: 'kg' },
  { id: 'sabzi_matar', category: 'sabzi', nameEn: 'Matar', nameUr: 'مٹر', unit: 'kg' },
  { id: 'sabzi_bhindi', category: 'sabzi', nameEn: 'Bhindi', nameUr: 'بھنڈی', unit: 'kg' },
  { id: 'sabzi_shimla_mirch', category: 'sabzi', nameEn: 'Shimla Mirch', nameUr: 'شملہ مرچ', unit: 'kg' },
  { id: 'sabzi_mooli', category: 'sabzi', nameEn: 'Mooli', nameUr: 'مولی', unit: 'kg' },
  { id: 'sabzi_lauki', category: 'sabzi', nameEn: 'Lauki', nameUr: 'لوکی', unit: 'kg' },
  { id: 'sabzi_lemon', category: 'sabzi', nameEn: 'Lemon', nameUr: 'لیموں', unit: 'kg' },

  // Phal (Exact 14 unique items matching the Phal ke Rates design)
  { id: 'phal_seb', category: 'phal', nameEn: 'Seb', nameUr: 'سیب', unit: 'kg' },
  { id: 'phal_kela', category: 'phal', nameEn: 'Kela', nameUr: 'کیلا', unit: 'kg' },
  { id: 'phal_amrood', category: 'phal', nameEn: 'Amrood', nameUr: 'امرود', unit: 'kg' },
  { id: 'phal_anaar', category: 'phal', nameEn: 'Anaar', nameUr: 'انار', unit: 'kg' },
  { id: 'phal_angoor', category: 'phal', nameEn: 'Angoor', nameUr: 'انگور', unit: 'kg' },
  { id: 'phal_papita', category: 'phal', nameEn: 'Papita', nameUr: 'پپیتا', unit: 'kg' },
  { id: 'phal_cheeku', category: 'phal', nameEn: 'Cheeku', nameUr: 'چیکو', unit: 'kg' },
  { id: 'phal_kharbooza', category: 'phal', nameEn: 'Kharbooza', nameUr: 'خربوزہ', unit: 'kg' },
  { id: 'phal_tarbooz', category: 'phal', nameEn: 'Tarbooz', nameUr: 'تربوز', unit: 'kg' },
  { id: 'phal_aam', category: 'phal', nameEn: 'Aam', nameUr: 'آم', unit: 'kg' },
  { id: 'phal_malta', category: 'phal', nameEn: 'Malta', nameUr: 'مالٹا', unit: 'kg' },
  { id: 'phal_kinnow', category: 'phal', nameEn: 'Kinnow', nameUr: 'کینو', unit: 'kg' },
  { id: 'phal_nashpati', category: 'phal', nameEn: 'Nashpati', nameUr: 'ناشپاتی', unit: 'kg' },
  { id: 'phal_khajoor', category: 'phal', nameEn: 'Khajoor', nameUr: 'کھجور', unit: 'kg' },

  // Gas Bijli (Exact 9 unique items matching the Gas Bijli ke Rates design)
  { id: 'util_petrol', category: 'gas_bijli', nameEn: 'Petrol', nameUr: 'پیٹرول', unit: 'litre' },
  { id: 'util_diesel', category: 'gas_bijli', nameEn: 'Diesel', nameUr: 'ڈیزل', unit: 'litre' },
  { id: 'util_hi_octane', category: 'gas_bijli', nameEn: 'Hi-Octane', nameUr: 'ہائی آکٹین', unit: 'litre' },
  { id: 'util_lpg_kg', category: 'gas_bijli', nameEn: 'LPG per kg', nameUr: 'ایل پی جی فی کلو', unit: 'kg' },
  { id: 'util_lpg_cylinder', category: 'gas_bijli', nameEn: 'LPG Cylinder', nameUr: 'ایل پی جی سلنڈر', unit: '11.8 kg' },
  { id: 'util_cng', category: 'gas_bijli', nameEn: 'CNG', nameUr: 'سی این جی', unit: 'kg' },
  { id: 'util_mitti_ka_tel', category: 'gas_bijli', nameEn: 'Mitti Ka Tel', nameUr: 'مٹی کا تیل', unit: 'litre' },
  { id: 'util_bijli_unit', category: 'gas_bijli', nameEn: 'Bijli Unit', nameUr: 'بجلی یونٹ', unit: 'unit' },
  { id: 'util_sui_gas_unit', category: 'gas_bijli', nameEn: 'Sui Gas Unit', nameUr: 'سوئی گیس یونٹ', unit: 'unit' },

  // Rashan (Exact 20 unique items matching the Rashan ke Rates design)
  { id: 'rashan_atta', category: 'rashan', nameEn: 'Atta', nameUr: 'آٹا', unit: '10 kg' },
  { id: 'rashan_cheeni', category: 'rashan', nameEn: 'Cheeni', nameUr: 'چینی', unit: 'kg' },
  { id: 'rashan_ghee', category: 'rashan', nameEn: 'Ghee', nameUr: 'گھی', unit: 'kg' },
  { id: 'rashan_cooking_oil', category: 'rashan', nameEn: 'Cooking Oil', nameUr: 'کوکنگ آئل', unit: 'litre' },
  { id: 'rashan_basmati_chawal', category: 'rashan', nameEn: 'Basmati Chawal', nameUr: 'باسمتی چاول', unit: 'kg' },
  { id: 'rashan_aam_chawal', category: 'rashan', nameEn: 'Aam Chawal', nameUr: 'عام چاول', unit: 'kg' },
  { id: 'rashan_daal_masoor', category: 'rashan', nameEn: 'Daal Masoor', nameUr: 'دال مسور', unit: 'kg' },
  { id: 'rashan_daal_moong', category: 'rashan', nameEn: 'Daal Moong', nameUr: 'دال مونگ', unit: 'kg' },
  { id: 'rashan_daal_mash', category: 'rashan', nameEn: 'Daal Mash', nameUr: 'دال ماش', unit: 'kg' },
  { id: 'rashan_daal_chana', category: 'rashan', nameEn: 'Daal Chana', nameUr: 'دال چنا', unit: 'kg' },
  { id: 'rashan_besan', category: 'rashan', nameEn: 'Besan', nameUr: 'بیسن', unit: 'kg' },
  { id: 'rashan_doodh', category: 'rashan', nameEn: 'Doodh', nameUr: 'دودھ', unit: 'litre' },
  { id: 'rashan_dahi', category: 'rashan', nameEn: 'Dahi', nameUr: 'دہی', unit: 'kg' },
  { id: 'rashan_anda', category: 'rashan', nameEn: 'Anda', nameUr: 'انڈے', unit: 'dozen' },
  { id: 'rashan_chicken', category: 'rashan', nameEn: 'Chicken', nameUr: 'مرغی', unit: 'kg' },
  { id: 'rashan_bara_gosht', category: 'rashan', nameEn: 'Bara Gosht', nameUr: 'بڑا گوشت', unit: 'kg' },
  { id: 'rashan_chhota_gosht', category: 'rashan', nameEn: 'Chhota Gosht', nameUr: 'چھوٹا گوشت', unit: 'kg' },
  { id: 'rashan_chai_patti', category: 'rashan', nameEn: 'Chai Patti', nameUr: 'چائے پتی', unit: 'kg' },
  { id: 'rashan_namak', category: 'rashan', nameEn: 'Namak', nameUr: 'نمک', unit: 'kg' },
  { id: 'rashan_gur', category: 'rashan', nameEn: 'Gur', nameUr: 'گڑ', unit: 'kg' },
];

/**
 * Guarantees every item appears strictly once by both unique ID and normalized English name.
 */
export function deduplicateRashanItems(items: RashanItem[]): RashanItem[] {
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const unique: RashanItem[] = [];

  for (const item of items) {
    const idKey = item.id.trim().toLowerCase();
    const nameKey = item.nameEn.trim().toLowerCase();
    if (!idKey || seenIds.has(idKey) || seenNames.has(nameKey)) continue;
    seenIds.add(idKey);
    seenNames.add(nameKey);
    unique.push(item);
  }

  return unique;
}

export const RASHAN_ITEMS: RashanItem[] = deduplicateRashanItems(RAW_RASHAN_ITEMS);

/**
 * Verified city-specific rates map.
 * Intentionally empty while no external source URL has been provided.
 */
export const RASHAN_RATES_BY_CITY: Record<RashanCity, Record<string, RashanRateRecord>> = {
  Karachi: {},
  Lahore: {},
  Islamabad: {},
  Rawalpindi: {},
  Faisalabad: {},
  Multan: {},
  Peshawar: {},
  Quetta: {},
};

export interface ResolvedRashanRate {
  available: boolean;
  priceText: string;
  dateText: string;
  cadence: RashanCadence | null;
  deltaAmount: number | null;
  deltaDirection: 'up' | 'down' | 'flat' | null;
}

export function formatCadenceLabel(cadence: RashanCadence | null | undefined): string | null {
  if (cadence === 'daily') return 'Daily';
  if (cadence === 'weekly') return 'Weekly';
  if (cadence === 'monthly') return 'Monthly';
  return null;
}

export function formatRashanDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate.trim() || '—';
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function extractEffectiveIsoDate(sourceUpdatedAt: string | undefined): string | null {
  if (!sourceUpdatedAt) return null;
  const trimmed = sourceUpdatedAt.trim();
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  return match ? match[1] : null;
}

/**
 * Builds the Gas Bijli rates map from the app's existing live OGRA Petrol & Diesel feeds.
 * Strictly populates only `util_petrol` and `util_diesel` when a verified live value (> 0)
 * exists, preserving its real effective date (`sourceUpdatedAt` or null — never today's date).
 * All other 7 Gas Bijli items stay absent so they honestly show "Not Available".
 */
export function buildGasBijliRatesFromLive(
  rates?: RatesState | null
): Record<RashanCity, Record<string, RashanRateRecord>> {
  const result: Record<RashanCity, Record<string, RashanRateRecord>> = {
    Karachi: {},
    Lahore: {},
    Islamabad: {},
    Rawalpindi: {},
    Faisalabad: {},
    Multan: {},
    Peshawar: {},
    Quetta: {},
  };

  if (!rates) return result;

  const petrolEntry = rates.petrolPkr;
  const dieselEntry = rates.dieselPkr;
  const hasValidPetrol =
    Boolean(petrolEntry) &&
    typeof petrolEntry!.value === 'number' &&
    Number.isFinite(petrolEntry!.value) &&
    petrolEntry!.value > 0 &&
    !petrolEntry!.isStale;
  const hasValidDiesel =
    Boolean(dieselEntry) &&
    typeof dieselEntry!.value === 'number' &&
    Number.isFinite(dieselEntry!.value) &&
    dieselEntry!.value > 0 &&
    !dieselEntry!.isStale;

  if (!hasValidPetrol && !hasValidDiesel) return result;

  for (const city of RASHAN_CITIES) {
    if (hasValidPetrol && petrolEntry) {
      result[city].util_petrol = {
        itemId: 'util_petrol',
        city,
        price: Math.round(petrolEntry.value * 100) / 100,
        currency: 'PKR',
        date: extractEffectiveIsoDate(petrolEntry.sourceUpdatedAt),
        sourceUrl: petrolEntry.sourceUrl,
      };
    }
    if (hasValidDiesel && dieselEntry) {
      result[city].util_diesel = {
        itemId: 'util_diesel',
        city,
        price: Math.round(dieselEntry.value * 100) / 100,
        currency: 'PKR',
        date: extractEffectiveIsoDate(dieselEntry.sourceUpdatedAt),
        sourceUrl: dieselEntry.sourceUrl,
      };
    }
  }

  return result;
}

/**
 * Resolves the rate, date, and optional previous-price delta for a given item and city.
 * Strictly returns "Not Available" whenever no verified rate exists — never fabricates data.
 */
export function resolveRashanRate(
  itemId: string,
  city: RashanCity,
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> = RASHAN_RATES_BY_CITY
): ResolvedRashanRate {
  const record = ratesByCity[city]?.[itemId];
  if (
    !record ||
    typeof record.price !== 'number' ||
    !Number.isFinite(record.price) ||
    record.price <= 0
  ) {
    return {
      available: false,
      priceText: 'Not Available',
      dateText: '—',
      cadence: null,
      deltaAmount: null,
      deltaDirection: null,
    };
  }

  let deltaAmount: number | null = null;
  let deltaDirection: 'up' | 'down' | 'flat' | null = null;
  if (
    typeof record.previousPrice === 'number' &&
    Number.isFinite(record.previousPrice) &&
    record.previousPrice > 0
  ) {
    const diff = Math.round((record.price - record.previousPrice) * 100) / 100;
    deltaAmount = Math.abs(diff);
    deltaDirection = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
  }

  return {
    available: true,
    priceText: `PKR ${Number.isInteger(record.price) ? record.price.toLocaleString('en-PK') : record.price.toFixed(2)}`,
    dateText: formatRashanDate(record.date),
    cadence: record.cadence ?? null,
    deltaAmount,
    deltaDirection,
  };
}

export type DailyRateSourceStatus = 'connected' | 'auth_required' | 'unavailable';

export interface DailyRateSourceSnapshot {
  status: DailyRateSourceStatus;
  items: RashanItem[];
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>>;
  message: string | null;
  sourceUrl: string;
}

function createEmptyRatesByCity(): Record<RashanCity, Record<string, RashanRateRecord>> {
  return {
    Karachi: {},
    Lahore: {},
    Islamabad: {},
    Rawalpindi: {},
    Faisalabad: {},
    Multan: {},
    Peshawar: {},
    Quetta: {},
  };
}

function normalizeLookupKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const KNOWN_ITEM_ALIAS_MAP: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const item of RASHAN_ITEMS) {
    const idKey = normalizeLookupKey(item.id);
    const enKey = normalizeLookupKey(item.nameEn);
    const urKey = item.nameUr.trim().toLowerCase();
    if (idKey) map[idKey] = item.id;
    if (enKey) map[enKey] = item.id;
    if (urKey) map[urKey] = item.id;
  }
  // Common English/Urdu aliases returned by Pakistani market-rate APIs
  const extraAliases: Record<string, string> = {
    potato: 'sabzi_aloo',
    potatoes: 'sabzi_aloo',
    onion: 'sabzi_pyaz',
    onions: 'sabzi_pyaz',
    tomato: 'sabzi_tamatar',
    tomatoes: 'sabzi_tamatar',
    ginger: 'sabzi_adrak',
    garlic: 'sabzi_lehsan',
    'green chilli': 'sabzi_hari_mirch',
    'green chili': 'sabzi_hari_mirch',
    cauliflower: 'sabzi_phool_gobhi',
    cabbage: 'sabzi_band_gobhi',
    spinach: 'sabzi_palak',
    eggplant: 'sabzi_baingan',
    brinjal: 'sabzi_baingan',
    cucumber: 'sabzi_kheera',
    carrot: 'sabzi_gajar',
    peas: 'sabzi_matar',
    okra: 'sabzi_bhindi',
    ladyfinger: 'sabzi_bhindi',
    capsicum: 'sabzi_shimla_mirch',
    radish: 'sabzi_mooli',
    'bottle gourd': 'sabzi_lauki',
    lemon: 'sabzi_lemon',
    apple: 'phal_seb',
    banana: 'phal_kela',
    guava: 'phal_amrood',
    pomegranate: 'phal_anaar',
    grapes: 'phal_angoor',
    papaya: 'phal_papita',
    melon: 'phal_kharbooza',
    watermelon: 'phal_tarbooz',
    mango: 'phal_aam',
    orange: 'phal_malta',
    pear: 'phal_nashpati',
    dates: 'phal_khajoor',
    petrol: 'util_petrol',
    'motor spirit': 'util_petrol',
    diesel: 'util_diesel',
    hsd: 'util_diesel',
    'high speed diesel': 'util_diesel',
    'hi octane': 'util_hi_octane',
    electricity: 'util_bijli_unit',
    'electricity unit': 'util_bijli_unit',
    bijli: 'util_bijli_unit',
    'sui gas': 'util_sui_gas_unit',
    'natural gas': 'util_sui_gas_unit',
    kerosene: 'util_mitti_ka_tel',
    lpg: 'util_lpg_kg',
    'wheat flour': 'rashan_atta',
    flour: 'rashan_atta',
    sugar: 'rashan_cheeni',
    'cooking oil': 'rashan_cooking_oil',
    oil: 'rashan_cooking_oil',
    milk: 'rashan_doodh',
    'fresh milk': 'rashan_doodh',
    yogurt: 'rashan_dahi',
    eggs: 'rashan_anda',
    egg: 'rashan_anda',
    beef: 'rashan_bara_gosht',
    mutton: 'rashan_chhota_gosht',
    tea: 'rashan_chai_patti',
    salt: 'rashan_namak',
    jaggery: 'rashan_gur',
  };
  for (const [k, v] of Object.entries(extraAliases)) {
    map[normalizeLookupKey(k)] = v;
  }
  return map;
})();

function inferCategory(name: string, rawCategory?: string): RashanCategoryId {
  const hay = normalizeLookupKey(`${rawCategory ?? ''} ${name}`);
  if (/(sabzi|vegetable|veg|aloo|pyaz|tamatar|mirch|gobhi|palak|kheera|gajar|matar|bhindi)/.test(hay)) {
    return 'sabzi';
  }
  if (/(phal|fruit|seb|kela|aam|anaar|angoor|amrood|tarbooz|malta|kinnow|khajoor)/.test(hay)) {
    return 'phal';
  }
  if (/(fuel|petrol|diesel|hsd|octane|lpg|cng|gas|bijli|electric|utility|kerosene|mitti)/.test(hay)) {
    return 'gas_bijli';
  }
  return 'rashan';
}

function matchCityList(rawCity: unknown): RashanCity[] {
  if (typeof rawCity !== 'string' || !rawCity.trim()) return [...RASHAN_CITIES];
  const needle = normalizeLookupKey(rawCity);
  if (needle === 'all' || needle === 'pakistan' || needle === 'national') {
    return [...RASHAN_CITIES];
  }
  const exact = RASHAN_CITIES.find((c) => normalizeLookupKey(c) === needle);
  return exact ? [exact] : [];
}

function extractEntries(payload: unknown): Record<string, unknown>[] {
  if (!payload || typeof payload !== 'object') return [];
  if (Array.isArray(payload)) {
    return payload.filter((v): v is Record<string, unknown> => Boolean(v && typeof v === 'object'));
  }
  const obj = payload as Record<string, unknown>;
  const candidates = [obj.items, obj.rates, obj.data, obj.records, obj.entries, obj.results];
  for (const c of candidates) {
    if (Array.isArray(c)) {
      return c.filter((v): v is Record<string, unknown> => Boolean(v && typeof v === 'object'));
    }
    if (c && typeof c === 'object') {
      const nested = extractEntries(c);
      if (nested.length > 0) return nested;
    }
  }
  return [];
}

/**
 * Normalizes raw daily/weekly/monthly JSON payloads returned by `daily-rate-1.netlify.app`
 * without losing any item or fabricating any missing rate or date.
 */
export function normalizeDailyRatePayload(raw: {
  daily?: unknown;
  weekly?: unknown;
  monthly?: unknown;
}): { items: RashanItem[]; ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> } {
  const itemsById = new Map<string, RashanItem>(RASHAN_ITEMS.map((i) => [i.id, i]));
  const ratesByCity = createEmptyRatesByCity();

  const buckets: { cadence: RashanCadence; payload: unknown }[] = [
    { cadence: 'daily', payload: raw.daily },
    { cadence: 'weekly', payload: raw.weekly },
    { cadence: 'monthly', payload: raw.monthly },
  ];

  for (const bucket of buckets) {
    const entries = extractEntries(bucket.payload);
    const parentObj =
      bucket.payload && typeof bucket.payload === 'object' && !Array.isArray(bucket.payload)
        ? (bucket.payload as Record<string, unknown>)
        : {};
    const parentDate = extractEffectiveIsoDate(
      typeof parentObj.effectiveDate === 'string'
        ? parentObj.effectiveDate
        : typeof parentObj.updatedAt === 'string'
          ? parentObj.updatedAt
          : typeof parentObj.date === 'string'
            ? parentObj.date
            : undefined
    );

    for (const entry of entries) {
      const rawName = String(
        entry.nameEn ?? entry.name ?? entry.item ?? entry.commodity ?? entry.label ?? entry.title ?? ''
      ).trim();
      if (!rawName) continue;

      const rawCategory = typeof entry.category === 'string' ? entry.category : undefined;
      // Strict source rule: NEVER pull Gold or Dollar / FX rates from daily-rate-1.netlify.app
      // (Gold comes strictly from Intl. Spot; Dollar comes strictly from Mid-Market FX).
      const excludedCheck = normalizeLookupKey(`${rawCategory ?? ''} ${rawName}`);
      if (/\b(gold|sona|xau|silver|chandi|dollar|usd|euro|eur|gbp|sar|aed|inr|currency|forex|fx)\b/.test(excludedCheck)) {
        continue;
      }

      const rawId = typeof entry.id === 'string' ? entry.id : typeof entry.itemId === 'string' ? entry.itemId : '';
      const idLookup = normalizeLookupKey(rawId);
      const nameLookup = normalizeLookupKey(rawName);
      const urLookup = rawName.trim().toLowerCase();
      const mappedId =
        (idLookup ? KNOWN_ITEM_ALIAS_MAP[idLookup] : undefined) ??
        (nameLookup ? KNOWN_ITEM_ALIAS_MAP[nameLookup] : undefined) ??
        (urLookup ? KNOWN_ITEM_ALIAS_MAP[urLookup] : undefined);

      const itemId =
        mappedId ??
        `src_${bucket.cadence}_${normalizeLookupKey(rawName).replace(/\s+/g, '_')}`;

      const unit = String(entry.unit ?? entry.per ?? 'unit').trim() || 'unit';
      if (!itemsById.has(itemId)) {
        itemsById.set(itemId, {
          id: itemId,
          category: inferCategory(rawName, typeof entry.category === 'string' ? entry.category : undefined),
          nameEn: rawName,
          nameUr: typeof entry.nameUr === 'string' && entry.nameUr.trim() ? entry.nameUr.trim() : rawName,
          unit,
        });
      }

      const rawPrice = entry.price ?? entry.rate ?? entry.value ?? entry.amount;
      const numericPrice = typeof rawPrice === 'number' ? rawPrice : Number(rawPrice);
      const validPrice = Number.isFinite(numericPrice) && numericPrice > 0 ? Math.round(numericPrice * 100) / 100 : null;
      const rawPrev = entry.previousPrice ?? entry.prevRate ?? entry.previous;
      const numericPrev = typeof rawPrev === 'number' ? rawPrev : Number(rawPrev);
      const validPrev = Number.isFinite(numericPrev) && numericPrev > 0 ? Math.round(numericPrev * 100) / 100 : null;

      const rawDate =
        typeof entry.effectiveDate === 'string'
          ? entry.effectiveDate
          : typeof entry.effective_date === 'string'
            ? entry.effective_date
            : typeof entry.rateDate === 'string'
              ? entry.rateDate
              : typeof entry.rate_date === 'string'
                ? entry.rate_date
                : typeof entry.date === 'string'
                  ? entry.date
                  : typeof entry.updatedAt === 'string'
                    ? entry.updatedAt
                    : typeof entry.sourceUpdatedAt === 'string'
                      ? entry.sourceUpdatedAt
                      : undefined;
      const effectiveDate = extractEffectiveIsoDate(rawDate) ?? parentDate;

      if (validPrice === null) continue;
      const cities = matchCityList(entry.city ?? parentObj.city);
      for (const city of cities) {
        ratesByCity[city][itemId] = {
          itemId,
          city,
          price: validPrice,
          previousPrice: validPrev,
          currency: 'PKR',
          date: effectiveDate,
          cadence: bucket.cadence,
          sourceUrl: RASHAN_RATE_SOURCE_URL,
        };
      }
    }
  }

  return {
    items: deduplicateRashanItems(Array.from(itemsById.values())),
    ratesByCity,
  };
}

/**
 * Merges two city-indexed rate maps, giving precedence to `primary` over `fallback`.
 */
export function mergeRatesByCity(
  primary: Record<RashanCity, Record<string, RashanRateRecord>>,
  fallback: Record<RashanCity, Record<string, RashanRateRecord>>
): Record<RashanCity, Record<string, RashanRateRecord>> {
  const merged = createEmptyRatesByCity();
  for (const city of RASHAN_CITIES) {
    merged[city] = {
      ...(fallback[city] ?? {}),
      ...(primary[city] ?? {}),
    };
  }
  return merged;
}

/**
 * Fetches live daily, weekly, and monthly rates from `daily-rate-1.netlify.app` through
 * the server-side proxy (`/api/rates`) so API keys never touch the browser.
 * Never fabricates rates if the proxy returns 401/503 or is unreachable.
 */
export async function fetchDailyRateSourceSnapshot(): Promise<DailyRateSourceSnapshot> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return {
      status: 'unavailable',
      items: RASHAN_ITEMS,
      ratesByCity: createEmptyRatesByCity(),
      message: null,
      sourceUrl: RASHAN_RATE_SOURCE_URL,
    };
  }

  try {
    const res = await fetch(RASHAN_RATE_PROXY_ENDPOINT, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        status: 'auth_required',
        items: RASHAN_ITEMS,
        ratesByCity: createEmptyRatesByCity(),
        message: 'Set RATE_API_KEY in Netlify environment variables to load rates from /api/rates.',
        sourceUrl: RASHAN_RATE_SOURCE_URL,
      };
    }

    const body = (await res.json()) as Record<string, unknown>;
    if (res.status === 401 || res.status === 503 || body.error === 'api_key_missing' || body.error === 'unauthorized') {
      return {
        status: 'auth_required',
        items: RASHAN_ITEMS,
        ratesByCity: createEmptyRatesByCity(),
        message:
          typeof body.message === 'string'
            ? body.message
            : 'Set RATE_API_KEY in Netlify environment variables to load rates from /api/rates.',
        sourceUrl: RASHAN_RATE_SOURCE_URL,
      };
    }

    if (!res.ok || body.ok === false) {
      return {
        status: 'unavailable',
        items: RASHAN_ITEMS,
        ratesByCity: createEmptyRatesByCity(),
        message: 'Could not reach daily-rate-1.netlify.app right now.',
        sourceUrl: RASHAN_RATE_SOURCE_URL,
      };
    }

    const normalized = normalizeDailyRatePayload({
      daily: body.daily,
      weekly: body.weekly,
      monthly: body.monthly,
    });

    return {
      status: 'connected',
      items: normalized.items,
      ratesByCity: normalized.ratesByCity,
      message: null,
      sourceUrl: RASHAN_RATE_SOURCE_URL,
    };
  } catch {
    return {
      status: 'unavailable',
      items: RASHAN_ITEMS,
      ratesByCity: createEmptyRatesByCity(),
      message: 'Offline or unable to reach daily-rate-1.netlify.app right now.',
      sourceUrl: RASHAN_RATE_SOURCE_URL,
    };
  }
}

/**
 * Shared formatter for WhatsApp / native sharing of daily category rates with apnahisabplus.com.
 */
function buildCategoryShareText(
  heading: string,
  city: RashanCity,
  items: RashanItem[],
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> = RASHAN_RATES_BY_CITY
): string {
  const province = RASHAN_CITY_PROVINCE[city];
  const uniqueItems = deduplicateRashanItems(items);
  const lines = uniqueItems.map((item) => {
    const r = resolveRashanRate(item.id, city, ratesByCity);
    const delta =
      r.available && r.deltaAmount !== null && r.deltaDirection
        ? r.deltaDirection === 'up'
          ? ` (↑ Rs ${r.deltaAmount})`
          : r.deltaDirection === 'down'
            ? ` (↓ Rs ${r.deltaAmount})`
            : ' (- Rs 0)'
        : '';
    const cadenceLabel = formatCadenceLabel(r.cadence);
    const dateTag = cadenceLabel ? `${r.dateText} · ${cadenceLabel}` : r.dateText;
    return r.available
      ? `• ${item.nameEn}: ${r.priceText} / ${item.unit}${delta} [${dateTag}]`
      : `• ${item.nameEn}: Not Available`;
  });

  return [
    `${heading} — ${city}, ${province}`,
    'Apna Hisab Plus (Daily Rashan)',
    '',
    ...lines,
    '',
    'Check live rates: https://apnahisabplus.com',
  ].join('\n');
}

/**
 * Formats today's Sabzi rates message for WhatsApp / native sharing with apnahisabplus.com.
 */
export function buildSabziShareText(
  city: RashanCity,
  items: RashanItem[] = RASHAN_ITEMS.filter((i) => i.category === 'sabzi'),
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> = RASHAN_RATES_BY_CITY
): string {
  return buildCategoryShareText('Sabzi ke Rates', city, items, ratesByCity);
}

/**
 * Formats today's Phal (fruit) rates message for WhatsApp / native sharing with apnahisabplus.com.
 */
export function buildPhalShareText(
  city: RashanCity,
  items: RashanItem[] = RASHAN_ITEMS.filter((i) => i.category === 'phal'),
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> = RASHAN_RATES_BY_CITY
): string {
  return buildCategoryShareText('Phal ke Rates', city, items, ratesByCity);
}

/**
 * Formats Gas Bijli (petrol, diesel, gas, LPG, bijli) rates for WhatsApp / native sharing with apnahisabplus.com.
 */
export function buildGasBijliShareText(
  city: RashanCity,
  items: RashanItem[] = RASHAN_ITEMS.filter((i) => i.category === 'gas_bijli'),
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> = RASHAN_RATES_BY_CITY
): string {
  return buildCategoryShareText('Gas Bijli ke Rates', city, items, ratesByCity);
}

export function loadSavedRashanCity(): RashanCity {
  try {
    const raw = window.localStorage.getItem(RASHAN_CITY_STORAGE_KEY);
    if (raw && (RASHAN_CITIES as readonly string[]).includes(raw)) {
      return raw as RashanCity;
    }
  } catch {
    // ignore storage errors
  }
  return 'Karachi';
}

export function saveRashanCity(city: RashanCity): void {
  try {
    window.localStorage.setItem(RASHAN_CITY_STORAGE_KEY, city);
  } catch {
    // ignore storage errors
  }
}

export function loadRashanFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(RASHAN_FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((v): v is string => typeof v === 'string')));
  } catch {
    return [];
  }
}

export function saveRashanFavorites(ids: string[]): void {
  try {
    window.localStorage.setItem(RASHAN_FAVORITES_STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore storage errors
  }
}
