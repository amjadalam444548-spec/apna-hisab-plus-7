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
  /** Exact canonical slug matched against `items[].slug` from /api/rates */
  slug: string;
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
 * Server-side Netlify function `/api/rates` fetches:
 *   https://daily-rate-1.netlify.app/api/rates?city=<City>&key=<RATE_API_KEY>
 * and returns `{ city, date, items: [{ slug, name, price, unit }] }`.
 */
export const RASHAN_RATE_SOURCE_URL = 'https://daily-rate-1.netlify.app/api/rates';
export const RASHAN_RATE_PROXY_ENDPOINT = '/api/rates';

export const RASHAN_FAVORITES_STORAGE_KEY = 'apna_hisab_daily_rashan_favorites_v1';
export const RASHAN_CITY_STORAGE_KEY = 'apna_hisab_daily_rashan_city_v1';

/**
 * Canonical Daily Rashan item catalog across the 4 categories.
 * Every item has a unique ID and appears strictly once.
 */
const RAW_RASHAN_ITEMS: RashanItem[] = [
  // Sabzi (Exact 18 unique items matching the Sabzi ke Rates design)
  { id: 'sabzi_aloo', slug: 'aloo', category: 'sabzi', nameEn: 'Aloo', nameUr: 'آلو', unit: 'kg' },
  { id: 'sabzi_pyaz', slug: 'pyaz', category: 'sabzi', nameEn: 'Pyaz', nameUr: 'پیاز', unit: 'kg' },
  { id: 'sabzi_tamatar', slug: 'tamatar', category: 'sabzi', nameEn: 'Tamatar', nameUr: 'ٹماٹر', unit: 'kg' },
  { id: 'sabzi_adrak', slug: 'adrak', category: 'sabzi', nameEn: 'Adrak', nameUr: 'ادرک', unit: 'kg' },
  { id: 'sabzi_lehsan', slug: 'lehsan', category: 'sabzi', nameEn: 'Lehsun', nameUr: 'لہسن', unit: 'kg' },
  { id: 'sabzi_hari_mirch', slug: 'hari-mirch', category: 'sabzi', nameEn: 'Hari Mirch', nameUr: 'ہری مرچ', unit: 'kg' },
  { id: 'sabzi_phool_gobhi', slug: 'phool-gobhi', category: 'sabzi', nameEn: 'Phool Gobhi', nameUr: 'پھول گوبھی', unit: 'kg' },
  { id: 'sabzi_band_gobhi', slug: 'band-gobhi', category: 'sabzi', nameEn: 'Band Gobhi', nameUr: 'بند گوبھی', unit: 'kg' },
  { id: 'sabzi_palak', slug: 'palak', category: 'sabzi', nameEn: 'Palak', nameUr: 'پالک', unit: 'kg' },
  { id: 'sabzi_baingan', slug: 'baingan', category: 'sabzi', nameEn: 'Baingan', nameUr: 'بینگن', unit: 'kg' },
  { id: 'sabzi_kheera', slug: 'kheera', category: 'sabzi', nameEn: 'Kheera', nameUr: 'کھیرا', unit: 'kg' },
  { id: 'sabzi_gajar', slug: 'gajar', category: 'sabzi', nameEn: 'Gajar', nameUr: 'گاجر', unit: 'kg' },
  { id: 'sabzi_matar', slug: 'matar', category: 'sabzi', nameEn: 'Matar', nameUr: 'مٹر', unit: 'kg' },
  { id: 'sabzi_bhindi', slug: 'bhindi', category: 'sabzi', nameEn: 'Bhindi', nameUr: 'بھنڈی', unit: 'kg' },
  { id: 'sabzi_shimla_mirch', slug: 'shimla-mirch', category: 'sabzi', nameEn: 'Shimla Mirch', nameUr: 'شملہ مرچ', unit: 'kg' },
  { id: 'sabzi_mooli', slug: 'mooli', category: 'sabzi', nameEn: 'Mooli', nameUr: 'مولی', unit: 'kg' },
  { id: 'sabzi_lauki', slug: 'lauki', category: 'sabzi', nameEn: 'Lauki', nameUr: 'لوکی', unit: 'kg' },
  { id: 'sabzi_lemon', slug: 'lemon', category: 'sabzi', nameEn: 'Lemon', nameUr: 'لیموں', unit: 'kg' },

  // Phal (Exact 14 unique items matching the Phal ke Rates design)
  { id: 'phal_seb', slug: 'seb', category: 'phal', nameEn: 'Seb', nameUr: 'سیب', unit: 'kg' },
  { id: 'phal_kela', slug: 'kela', category: 'phal', nameEn: 'Kela', nameUr: 'کیلا', unit: 'kg' },
  { id: 'phal_amrood', slug: 'amrood', category: 'phal', nameEn: 'Amrood', nameUr: 'امرود', unit: 'kg' },
  { id: 'phal_anaar', slug: 'anaar', category: 'phal', nameEn: 'Anaar', nameUr: 'انار', unit: 'kg' },
  { id: 'phal_angoor', slug: 'angoor', category: 'phal', nameEn: 'Angoor', nameUr: 'انگور', unit: 'kg' },
  { id: 'phal_papita', slug: 'papita', category: 'phal', nameEn: 'Papita', nameUr: 'پپیتا', unit: 'kg' },
  { id: 'phal_cheeku', slug: 'cheeku', category: 'phal', nameEn: 'Cheeku', nameUr: 'چیکو', unit: 'kg' },
  { id: 'phal_kharbooza', slug: 'kharbooza', category: 'phal', nameEn: 'Kharbooza', nameUr: 'خربوزہ', unit: 'kg' },
  { id: 'phal_tarbooz', slug: 'tarbooz', category: 'phal', nameEn: 'Tarbooz', nameUr: 'تربوز', unit: 'kg' },
  { id: 'phal_aam', slug: 'aam', category: 'phal', nameEn: 'Aam', nameUr: 'آم', unit: 'kg' },
  { id: 'phal_malta', slug: 'malta', category: 'phal', nameEn: 'Malta', nameUr: 'مالٹا', unit: 'kg' },
  { id: 'phal_kinnow', slug: 'kinnow', category: 'phal', nameEn: 'Kinnow', nameUr: 'کینو', unit: 'kg' },
  { id: 'phal_nashpati', slug: 'nashpati', category: 'phal', nameEn: 'Nashpati', nameUr: 'ناشپاتی', unit: 'kg' },
  { id: 'phal_khajoor', slug: 'khajoor', category: 'phal', nameEn: 'Khajoor', nameUr: 'کھجور', unit: 'kg' },

  // Gas Bijli (Exact 9 unique items matching the Gas Bijli ke Rates design)
  { id: 'util_petrol', slug: 'petrol', category: 'gas_bijli', nameEn: 'Petrol', nameUr: 'پیٹرول', unit: 'litre' },
  { id: 'util_diesel', slug: 'diesel', category: 'gas_bijli', nameEn: 'Diesel', nameUr: 'ڈیزل', unit: 'litre' },
  { id: 'util_hi_octane', slug: 'hi-octane', category: 'gas_bijli', nameEn: 'Hi-Octane', nameUr: 'ہائی آکٹین', unit: 'litre' },
  { id: 'util_lpg_kg', slug: 'lpg-per-kg', category: 'gas_bijli', nameEn: 'LPG per kg', nameUr: 'ایل پی جی فی کلو', unit: 'kg' },
  { id: 'util_lpg_cylinder', slug: 'lpg-cylinder', category: 'gas_bijli', nameEn: 'LPG Cylinder', nameUr: 'ایل پی جی سلنڈر', unit: '11.8 kg' },
  { id: 'util_cng', slug: 'cng', category: 'gas_bijli', nameEn: 'CNG', nameUr: 'سی این جی', unit: 'kg' },
  { id: 'util_mitti_ka_tel', slug: 'mitti-ka-tel', category: 'gas_bijli', nameEn: 'Mitti Ka Tel', nameUr: 'مٹی کا تیل', unit: 'litre' },
  { id: 'util_bijli_unit', slug: 'bijli-unit', category: 'gas_bijli', nameEn: 'Bijli Unit', nameUr: 'بجلی یونٹ', unit: 'unit' },
  { id: 'util_sui_gas_unit', slug: 'sui-gas-unit', category: 'gas_bijli', nameEn: 'Sui Gas Unit', nameUr: 'سوئی گیس یونٹ', unit: 'unit' },

  // Rashan (Exact 20 unique items matching the Rashan ke Rates design)
  { id: 'rashan_atta', slug: 'atta', category: 'rashan', nameEn: 'Atta', nameUr: 'آٹا', unit: '10 kg' },
  { id: 'rashan_cheeni', slug: 'cheeni', category: 'rashan', nameEn: 'Cheeni', nameUr: 'چینی', unit: 'kg' },
  { id: 'rashan_ghee', slug: 'ghee', category: 'rashan', nameEn: 'Ghee', nameUr: 'گھی', unit: 'kg' },
  { id: 'rashan_cooking_oil', slug: 'cooking-oil', category: 'rashan', nameEn: 'Cooking Oil', nameUr: 'کوکنگ آئل', unit: 'litre' },
  { id: 'rashan_basmati_chawal', slug: 'basmati-chawal', category: 'rashan', nameEn: 'Basmati Chawal', nameUr: 'باسمتی چاول', unit: 'kg' },
  { id: 'rashan_aam_chawal', slug: 'aam-chawal', category: 'rashan', nameEn: 'Aam Chawal', nameUr: 'عام چاول', unit: 'kg' },
  { id: 'rashan_daal_masoor', slug: 'daal-masoor', category: 'rashan', nameEn: 'Daal Masoor', nameUr: 'دال مسور', unit: 'kg' },
  { id: 'rashan_daal_moong', slug: 'daal-moong', category: 'rashan', nameEn: 'Daal Moong', nameUr: 'دال مونگ', unit: 'kg' },
  { id: 'rashan_daal_mash', slug: 'daal-mash', category: 'rashan', nameEn: 'Daal Mash', nameUr: 'دال ماش', unit: 'kg' },
  { id: 'rashan_daal_chana', slug: 'daal-chana', category: 'rashan', nameEn: 'Daal Chana', nameUr: 'دال چنا', unit: 'kg' },
  { id: 'rashan_besan', slug: 'besan', category: 'rashan', nameEn: 'Besan', nameUr: 'بیسن', unit: 'kg' },
  { id: 'rashan_doodh', slug: 'doodh', category: 'rashan', nameEn: 'Doodh', nameUr: 'دودھ', unit: 'litre' },
  { id: 'rashan_dahi', slug: 'dahi', category: 'rashan', nameEn: 'Dahi', nameUr: 'دہی', unit: 'kg' },
  { id: 'rashan_anda', slug: 'anda', category: 'rashan', nameEn: 'Anda', nameUr: 'انڈے', unit: 'dozen' },
  { id: 'rashan_chicken', slug: 'chicken', category: 'rashan', nameEn: 'Chicken', nameUr: 'مرغی', unit: 'kg' },
  { id: 'rashan_bara_gosht', slug: 'bara-gosht', category: 'rashan', nameEn: 'Bara Gosht', nameUr: 'بڑا گوشت', unit: 'kg' },
  { id: 'rashan_chhota_gosht', slug: 'chhota-gosht', category: 'rashan', nameEn: 'Chhota Gosht', nameUr: 'چھوٹا گوشت', unit: 'kg' },
  { id: 'rashan_chai_patti', slug: 'chai-patti', category: 'rashan', nameEn: 'Chai Patti', nameUr: 'چائے پتی', unit: 'kg' },
  { id: 'rashan_namak', slug: 'namak', category: 'rashan', nameEn: 'Namak', nameUr: 'نمک', unit: 'kg' },
  { id: 'rashan_gur', slug: 'gur', category: 'rashan', nameEn: 'Gur', nameUr: 'گڑ', unit: 'kg' },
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
  httpStatus?: number;
  city: RashanCity;
  date: string | null;
  items: RashanItem[];
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>>;
  message: string | null;
  sourceUrl: string;
}

export interface SlugRateApiItem {
  slug: string;
  name?: string;
  price: number;
  unit?: string;
}

export interface SlugRateApiResponse {
  city?: string;
  date?: string | null;
  items: SlugRateApiItem[];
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

const SLUG_TO_ITEM_ID: Record<string, string> = Object.fromEntries(
  RASHAN_ITEMS.map((item) => [item.slug.toLowerCase(), item.id])
);

const EXCLUDED_SLUGS = new Set([
  'gold',
  'sona',
  'xau',
  'silver',
  'chandi',
  'dollar',
  'usd',
  'usd-pkr',
  'usd-to-pkr',
  'euro',
  'eur',
  'gbp',
  'sar',
  'aed',
  'inr',
  'currency',
  'forex',
  'fx',
]);

/**
 * Matches the `/api/rates` response `{ city, date, items: [{ slug, name, price, unit }] }`
 * strictly by `item.slug` ONLY (never by name or daily/weekly/monthly keys).
 * Updates each matched item's displayed `unit` when provided by the API.
 */
export function normalizeSlugRatesPayload(
  payload: unknown,
  requestedCity: RashanCity
): { city: RashanCity; date: string | null; items: RashanItem[]; ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> } {
  const obj = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
  const rawCity = typeof obj.city === 'string' ? obj.city.trim() : '';
  const matchedCity =
    RASHAN_CITIES.find((c) => c.toLowerCase() === rawCity.toLowerCase()) ?? requestedCity;
  const date = extractEffectiveIsoDate(typeof obj.date === 'string' ? obj.date : undefined);
  const rawItems = Array.isArray(obj.items) ? obj.items : [];

  const itemsById = new Map<string, RashanItem>(RASHAN_ITEMS.map((i) => [i.id, i]));
  const ratesByCity = createEmptyRatesByCity();

  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const rawSlug = typeof rec.slug === 'string' ? rec.slug.trim().toLowerCase() : '';
    if (!rawSlug || EXCLUDED_SLUGS.has(rawSlug)) continue;

    // Strict source rule: match each item to the page by its slug ONLY
    const itemId = SLUG_TO_ITEM_ID[rawSlug];
    if (!itemId) continue;

    const rawPrice = rec.price;
    const numericPrice = typeof rawPrice === 'number' ? rawPrice : Number(rawPrice);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) continue;

    const apiUnit = typeof rec.unit === 'string' && rec.unit.trim() ? rec.unit.trim() : null;
    const existing = itemsById.get(itemId);
    if (existing && apiUnit && apiUnit !== existing.unit) {
      itemsById.set(itemId, { ...existing, unit: apiUnit });
    }

    ratesByCity[matchedCity][itemId] = {
      itemId,
      city: matchedCity,
      price: Math.round(numericPrice * 100) / 100,
      currency: 'PKR',
      date,
      sourceUrl: RASHAN_RATE_SOURCE_URL,
    };
  }

  return {
    city: matchedCity,
    date,
    items: Array.from(itemsById.values()),
    ratesByCity,
  };
}

/**
 * Fetches live city rates from `/api/rates?city=<City>` (no API key in frontend code).
 * Logs and surfaces the real HTTP status and error message on any failure or 401.
 */
export async function fetchDailyRateSourceSnapshot(
  city: RashanCity
): Promise<DailyRateSourceSnapshot> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return {
      status: 'unavailable',
      city,
      date: null,
      items: RASHAN_ITEMS,
      ratesByCity: createEmptyRatesByCity(),
      message: null,
      sourceUrl: RASHAN_RATE_SOURCE_URL,
    };
  }

  const endpoint = `${RASHAN_RATE_PROXY_ENDPOINT}?city=${encodeURIComponent(city)}`;

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });

    const contentType = res.headers.get('content-type') || '';
    const rawText = await res.text();

    if (!contentType.includes('application/json')) {
      const msg = `GET ${endpoint} returned HTTP ${res.status} (${contentType || 'non-JSON'}). Verify Netlify function /api/rates and RATE_API_KEY.`;
      console.error('[DailyRashan]', msg);
      return {
        status: 'unavailable',
        httpStatus: res.status,
        city,
        date: null,
        items: RASHAN_ITEMS,
        ratesByCity: createEmptyRatesByCity(),
        message: msg,
        sourceUrl: RASHAN_RATE_SOURCE_URL,
      };
    }

    let body: Record<string, unknown> = {};
    try {
      body = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      const msg = `GET ${endpoint} returned invalid JSON (HTTP ${res.status}).`;
      console.error('[DailyRashan]', msg);
      return {
        status: 'unavailable',
        httpStatus: res.status,
        city,
        date: null,
        items: RASHAN_ITEMS,
        ratesByCity: createEmptyRatesByCity(),
        message: msg,
        sourceUrl: RASHAN_RATE_SOURCE_URL,
      };
    }

    if (!res.ok || body.ok === false) {
      const detail =
        typeof body.message === 'string' && body.message.trim()
          ? body.message.trim()
          : `HTTP ${res.status}: ${String(body.error || res.statusText || 'Request failed')}`;
      console.error(`[DailyRashan] Failed to load rates for ${city} | status=${res.status} | ${detail}`);
      return {
        status: res.status === 401 || res.status === 503 ? 'auth_required' : 'unavailable',
        httpStatus: res.status,
        city,
        date: null,
        items: RASHAN_ITEMS,
        ratesByCity: createEmptyRatesByCity(),
        message: detail,
        sourceUrl: RASHAN_RATE_SOURCE_URL,
      };
    }

    if (!Array.isArray(body.items)) {
      const msg = `GET ${endpoint} returned HTTP ${res.status} without an "items" array.`;
      console.error('[DailyRashan]', msg);
      return {
        status: 'unavailable',
        httpStatus: res.status,
        city,
        date: null,
        items: RASHAN_ITEMS,
        ratesByCity: createEmptyRatesByCity(),
        message: msg,
        sourceUrl: RASHAN_RATE_SOURCE_URL,
      };
    }

    const normalized = normalizeSlugRatesPayload(body, city);
    return {
      status: 'connected',
      httpStatus: res.status,
      city: normalized.city,
      date: normalized.date,
      items: normalized.items,
      ratesByCity: normalized.ratesByCity,
      message: null,
      sourceUrl: RASHAN_RATE_SOURCE_URL,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    const msg = `Network error loading rates for ${city}: ${errMsg}`;
    console.error('[DailyRashan]', msg);
    return {
      status: 'unavailable',
      city,
      date: null,
      items: RASHAN_ITEMS,
      ratesByCity: createEmptyRatesByCity(),
      message: msg,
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
