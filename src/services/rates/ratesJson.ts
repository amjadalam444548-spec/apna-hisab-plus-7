import {
  RASHAN_CITIES,
  RASHAN_ITEMS,
  type RashanCadence,
  type RashanCity,
  type RashanDataStatus,
  type RashanRateRecord,
  type RashanSourceClassification,
} from './dailyRashan';

export interface RatesJsonItem {
  rate: number | null;
  previousRate: number | null;
  changeAmount: number;
  unit: string;
  date: string | null;
  cadence?: RashanCadence;
  outOfSeason?: boolean;
  sourceUrl?: string | null;
  sourceClassification?: RashanSourceClassification;
  dataStatus?: RashanDataStatus;
  isOfficial?: boolean;
  isDerived?: boolean;
  isStale?: boolean;
  sourceName?: string;
  priceType?: 'bachat_bazaar_retail' | 'wholesale_mandi' | 'retail_survey';
  wholesalePrice?: number | null;
  ocrConfidence?: number;
  notificationId?: string;
  surveyPackSize?: string;
  packSize?: string;
  note?: string;
  unavailableReason?: string;
}

export type HydratedRashanRateRecord = RashanRateRecord & {
  notificationId?: string;
};

export interface HajjRatesInfo {
  totalCostPkr: number;
  year: number;
  lastDateToApply: string | null;
  ballotingDate: string | null;
  date: string | null;
  isPreviousYear?: boolean;
  sourceUrl?: string;
  lastCheckedAt?: string | null;
}

export interface UmrahRatesInfo {
  startingPackagePkr: number;
  durationDays: number;
  date: string;
  noteEn: string;
  noteUr: string;
}

export interface RatesJsonPayload {
  schemaVersion: number;
  updatedAt: string;
  updatedDatePKT: string;
  nearestCityMap?: Record<string, RashanCity>;
  gasBijli: Record<string, RatesJsonItem>;
  cities: Record<
    RashanCity,
    {
      sabzi: Record<string, RatesJsonItem>;
      phal: Record<string, RatesJsonItem>;
      rashan: Record<string, RatesJsonItem>;
    }
  >;
  hajj: HajjRatesInfo;
  umrah: UmrahRatesInfo;
}

const RATES_JSON_CACHE_KEY = 'ahp_rates_json_cache_v1';
let memoryCache: RatesJsonPayload | null = null;

function readCachedJson(): RatesJsonPayload | null {
  if (memoryCache) return memoryCache;
  try {
    const raw = window.localStorage.getItem(RATES_JSON_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RatesJsonPayload;
    if (parsed && parsed.gasBijli && parsed.cities) {
      memoryCache = parsed;
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCachedJson(payload: RatesJsonPayload): void {
  memoryCache = payload;
  try {
    window.localStorage.setItem(RATES_JSON_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function getCachedRatesJson(): RatesJsonPayload | null {
  return readCachedJson();
}

/**
 * Loads /rates.json (updated 3x daily by GitHub Actions).
 * On network error or offline, returns the last cached copy so old verified rates stay visible with their date.
 */
export async function loadRatesJson(forceNetwork = false): Promise<RatesJsonPayload | null> {
  if (!forceNetwork && memoryCache) {
    // Refresh in background after initial read
    void fetch('/rates.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: RatesJsonPayload | null) => {
        if (data && data.gasBijli && data.cities) {
          writeCachedJson(data);
        }
      })
      .catch(() => undefined);
    return memoryCache;
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    const res = await fetch('/rates.json', {
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    window.clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as RatesJsonPayload;
      if (data && data.gasBijli && data.cities) {
        writeCachedJson(data);
        return data;
      }
    }
  } catch {
    // Offline or transient error -> fall back to cached rates.json
  }

  return readCachedJson();
}

/**
 * Resolves any city name to one of the 8 existing major cities in Apna Hisab Plus.
 * Small cities automatically map to their nearest big city.
 */
export function resolveNearestCity(
  cityName: string | undefined,
  nearestCityMap?: Record<string, RashanCity>
): RashanCity {
  if (!cityName) return 'Karachi';
  const trimmed = cityName.trim();
  const exact = RASHAN_CITIES.find((c) => c.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;
  if (nearestCityMap) {
    const key = Object.keys(nearestCityMap).find(
      (k) => k.toLowerCase() === trimmed.replace(/\s+/g, '').toLowerCase()
    );
    if (key) return nearestCityMap[key];
  }
  return 'Lahore';
}

const SLUG_TO_ITEM_ID: Record<string, string> = Object.fromEntries(
  RASHAN_ITEMS.map((item) => [item.slug, item.id])
);

const VALID_PRICE_TYPES = new Set(['bachat_bazaar_retail', 'wholesale_mandi', 'retail_survey']);

/**
 * Maps a single RatesJsonItem into a RashanRateRecord while forwarding only
 * provenance metadata actually present in the JSON payload.
 * Never invents missing metadata or infers official status without evidence.
 */
function mapJsonItemToRashanRecord(
  itemId: string,
  city: RashanCity,
  entry: RatesJsonItem,
  defaultCadence: RashanCadence
): HydratedRashanRateRecord {
  const price = typeof entry.rate === 'number' && Number.isFinite(entry.rate) ? entry.rate : null;
  const record: HydratedRashanRateRecord = {
    itemId,
    city,
    price,
    previousPrice:
      typeof entry.previousRate === 'number' && Number.isFinite(entry.previousRate)
        ? entry.previousRate
        : null,
    changeAmount: typeof entry.changeAmount === 'number' ? entry.changeAmount : 0,
    currency: 'PKR',
    date: entry.date ?? null,
    cadence: entry.cadence ?? defaultCadence,
    outOfSeason: Boolean(entry.outOfSeason),
    sourceUrl: entry.sourceUrl ?? undefined,
  };

  if (typeof entry.sourceName === 'string' && entry.sourceName.trim()) {
    record.sourceName = entry.sourceName;
  }
  if (entry.sourceClassification !== undefined) {
    record.sourceClassification = entry.sourceClassification;
  }
  if (entry.dataStatus !== undefined) {
    record.dataStatus = entry.dataStatus;
  }
  if (typeof entry.isOfficial === 'boolean') {
    record.isOfficial = entry.isOfficial;
  }
  if (typeof entry.isDerived === 'boolean') {
    record.isDerived = entry.isDerived;
  }
  if (typeof entry.isStale === 'boolean') {
    record.isStale = entry.isStale;
  }
  if (entry.priceType && VALID_PRICE_TYPES.has(entry.priceType)) {
    record.priceType = entry.priceType;
  }
  if (
    entry.wholesalePrice === null ||
    (typeof entry.wholesalePrice === 'number' && Number.isFinite(entry.wholesalePrice))
  ) {
    record.wholesalePrice = entry.wholesalePrice;
  }
  if (typeof entry.ocrConfidence === 'number' && Number.isFinite(entry.ocrConfidence)) {
    record.ocrConfidence = entry.ocrConfidence;
  }
  if (typeof entry.notificationId === 'string' && entry.notificationId.trim()) {
    record.notificationId = entry.notificationId;
  }
  if (typeof entry.surveyPackSize === 'string' && entry.surveyPackSize.trim()) {
    record.surveyPackSize = entry.surveyPackSize;
  }
  if (typeof entry.packSize === 'string' && entry.packSize.trim()) {
    record.packSize = entry.packSize;
  }
  if (typeof entry.note === 'string' && entry.note.trim()) {
    record.note = entry.note;
  }
  if (typeof entry.unavailableReason === 'string' && entry.unavailableReason.trim()) {
    record.unavailableReason = entry.unavailableReason;
  }
  if (price === null && record.dataStatus === 'unavailable') {
    record.isAvailable = false;
  }

  return record;
}

/**
 * Maps public/rates.json into the exact city-keyed structure used by Sabzi, Phal, Rashan, and Gas Bijli views.
 */
export function buildRatesByCityFromJson(
  payload: RatesJsonPayload | null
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
  if (!payload) return result;

  for (const city of RASHAN_CITIES) {
    // 1. Gas Bijli (shared national official/reference rates)
    for (const [slug, entry] of Object.entries(payload.gasBijli || {})) {
      const itemId = SLUG_TO_ITEM_ID[slug];
      if (!itemId || !entry) continue;
      result[city][itemId] = mapJsonItemToRashanRecord(
        itemId,
        city,
        entry,
        slug === 'cng' ? 'weekly' : 'daily'
      );
    }

    // 2. City-specific Sabzi (18), Phal (14), Rashan (20)
    const cityBucket = payload.cities?.[city];
    if (!cityBucket) continue;
    for (const section of ['sabzi', 'phal', 'rashan'] as const) {
      const map = cityBucket[section] || {};
      for (const [slug, entry] of Object.entries(map)) {
        const itemId = SLUG_TO_ITEM_ID[slug];
        if (!itemId || !entry) continue;
        result[city][itemId] = mapJsonItemToRashanRecord(
          itemId,
          city,
          entry,
          section === 'rashan' ? 'weekly' : 'daily'
        );
      }
    }
  }

  return result;
}
