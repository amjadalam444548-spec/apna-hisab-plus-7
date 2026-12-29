import type { DieselCheckMeta, Language, RateEntry, RatesState } from '../../core/types/types';
import { loadRatesJson } from './ratesJson';

const CACHE_KEY = 'ahp_rates_cache_v4';
const LAST_FETCH_KEY = 'ahp_rates_last_attempt_v2';
const DIESEL_CACHE_KEY = 'ahp_diesel_cache_v2';

/** Minimum cooldown between non-forced automatic background checks. */
export const AUTO_REFRESH_COOLDOWN_MS = 5 * 60 * 1000;

/** Silent automatic background check interval (30 minutes). */
export const SCHEDULED_REFRESH_INTERVAL_MS = 30 * 60 * 1000;

/** Diesel check interval aligned with the 30-minute official check cycle. */
export const DIESEL_CHECK_INTERVAL_MS = 30 * 60 * 1000;

export const DIESEL_MIRROR_DISCLAIMER =
  'Official notification rates published by the Oil and Gas Regulatory Authority (OGRA — ogra.org.pk). Verify against the linked OGRA notification PDF when needed.';

export interface DieselMirrorQuote {
  effectiveDate: string; // YYYY-MM-DD
  pricePkr: number;
  downloadId?: string;
  sourceLabel: string;
}

export interface DieselCacheState {
  entry: RateEntry<number> | null;
  meta: DieselCheckMeta | null;
}

interface OfficialRatePayloadRecord {
  price?: number;
  unit?: string;
  effectiveDate?: string | null;
  verifiedAt?: number;
  sourceName?: string;
  sourceUrl?: string;
  notificationId?: string;
}

interface OfficialRatesApiResponse {
  checkedAt?: number;
  nextCheckInSeconds?: number;
  petrol?: OfficialRatePayloadRecord | null;
  diesel?: OfficialRatePayloadRecord | null;
  usdPkr?: OfficialRatePayloadRecord | null;
  gold24kPerTola?: OfficialRatePayloadRecord | null;
  gold22kPerTola?: OfficialRatePayloadRecord | null;
}

interface CachedRates {
  usdToPkr: RateEntry<number> | null;
  fxRatesByCode?: Record<string, number>;
  fxMeta?: RateEntry<number> | null;
  goldSpotUsdPerOz: RateEntry<number> | null;
  goldSarafa24kPkrPerTola?: RateEntry<number> | null;
  goldSarafa22kPkrPerTola?: RateEntry<number> | null;
  petrolPkr: RateEntry<number> | null;
}

// Client-side anomaly safety bounds (mirrors server checks)
const CLIENT_SAFETY_RULES = {
  petrol: { min: 100, max: 700, maxJumpPct: 0.15 },
  diesel: { min: 100, max: 750, maxJumpPct: 0.15 },
  usdPkr: { min: 150, max: 500, maxJumpPct: 0.10 },
  gold24kPerTola: { min: 150000, max: 1200000, maxJumpPct: 0.15 },
  gold22kPerTola: { min: 130000, max: 1100000, maxJumpPct: 0.15 },
} as const;

export function isSafeClientRate(
  key: keyof typeof CLIENT_SAFETY_RULES,
  nextPrice: number,
  prevPrice?: number | null
): boolean {
  const rule = CLIENT_SAFETY_RULES[key];
  if (typeof nextPrice !== 'number' || !Number.isFinite(nextPrice)) return false;
  if (nextPrice < rule.min || nextPrice > rule.max) return false;
  if (typeof prevPrice === 'number' && Number.isFinite(prevPrice) && prevPrice > 0) {
    if (Math.abs(nextPrice - prevPrice) / prevPrice > rule.maxJumpPct) return false;
  }
  return true;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function getLastAttemptTime(): number {
  try {
    const raw = localStorage.getItem(LAST_FETCH_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : 0;
  } catch {
    return 0;
  }
}

function setLastAttemptTime(ts: number): void {
  try {
    localStorage.setItem(LAST_FETCH_KEY, String(ts));
  } catch {
    // Ignore storage errors
  }
}

export function shouldAutoRefreshRates(cooldownMs = AUTO_REFRESH_COOLDOWN_MS): boolean {
  const last = getLastAttemptTime();
  if (!last) return true;
  return Date.now() - last >= cooldownMs;
}

export function getOgraPdfUrl(downloadId?: string): string | null {
  const clean = String(downloadId ?? '').trim();
  if (!/^[A-Za-z0-9_-]{1,24}$/.test(clean)) return null;
  return `https://www.ogra.org.pk/download/${encodeURIComponent(clean)}`;
}

export function loadCachedDieselState(): DieselCacheState {
  const cached = readJson<Partial<DieselCacheState>>(DIESEL_CACHE_KEY, {});
  const entry = cached.entry && !cached.entry.isManual ? cached.entry : null;
  const meta = cached.meta ?? null;
  return { entry, meta };
}

export function shouldCheckDieselRate(
  meta?: DieselCheckMeta | null,
  hasEntry?: boolean,
  intervalMs = DIESEL_CHECK_INTERVAL_MS
): boolean {
  if (!hasEntry) return true;
  const last = Math.max(meta?.lastAttemptAt ?? 0, meta?.lastVerifiedAt ?? 0);
  if (!last) return true;
  return Date.now() - last >= intervalMs;
}

export function loadInitialRatesState(): RatesState {
  const cached = readJson<CachedRates>(CACHE_KEY, {
    usdToPkr: null,
    fxRatesByCode: {},
    fxMeta: null,
    goldSpotUsdPerOz: null,
    goldSarafa24kPkrPerTola: null,
    goldSarafa22kPkrPerTola: null,
    petrolPkr: null,
  });
  const diesel = loadCachedDieselState();

  const cleanUsd = cached.usdToPkr && !cached.usdToPkr.isManual ? cached.usdToPkr : null;
  const cleanSarafa24 =
    cached.goldSarafa24kPkrPerTola && !cached.goldSarafa24kPkrPerTola.isManual
      ? cached.goldSarafa24kPkrPerTola
      : null;
  const cleanSarafa22 =
    cached.goldSarafa22kPkrPerTola && !cached.goldSarafa22kPkrPerTola.isManual
      ? cached.goldSarafa22kPkrPerTola
      : null;
  const cleanPetrol = cached.petrolPkr && !cached.petrolPkr.isManual ? cached.petrolPkr : null;
  const cleanFxMeta = cached.fxMeta && !cached.fxMeta.isManual ? cached.fxMeta : cleanUsd;

  const fxMap: Record<string, number> = { ...(cached.fxRatesByCode ?? {}), USD: 1 };
  if (cleanUsd && cleanUsd.value > 0) {
    fxMap.PKR = cleanUsd.value;
  }

  return {
    usdToPkr: cleanUsd,
    fxRatesByCode: fxMap,
    fxMeta: cleanFxMeta,
    goldSpotUsdPerOz: null, // Never compute PKR gold from world spot price
    goldSarafa24kPkrPerTola: cleanSarafa24,
    goldSarafa22kPkrPerTola: cleanSarafa22,
    petrolPkr: cleanPetrol,
    dieselPkr: diesel.entry,
    dieselCheck: diesel.meta,
    manualGold24kPerTolaPkr: null,
    manualGold24kPerGramUsd: null,
    manualPetrolByCity: {},
    loading: false,
    error: null,
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
  } finally {
    window.clearTimeout(timer);
  }
}

function buildVerifiedEntry(
  key: keyof typeof CLIENT_SAFETY_RULES,
  incoming: OfficialRatePayloadRecord | null | undefined,
  prev: RateEntry<number> | null | undefined,
  fallbackSourceName: string,
  disclaimer: string,
  now: number
): RateEntry<number> | null {
  const price = typeof incoming?.price === 'number' ? incoming.price : Number(incoming?.price);
  if (!isSafeClientRate(key, price, prev?.value)) {
    return prev ?? null;
  }
  const incomingDate =
    typeof incoming?.effectiveDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(incoming.effectiveDate)
      ? incoming.effectiveDate.slice(0, 10)
      : prev?.sourceUpdatedAt?.slice(0, 10);
  const prevDate = prev?.sourceUpdatedAt?.slice(0, 10);
  // Never roll back from a newer verified date to an older date
  if (prevDate && incomingDate && incomingDate < prevDate) {
    return prev ?? null;
  }
  return {
    value: price,
    fetchedAt:
      typeof incoming?.verifiedAt === 'number' && Number.isFinite(incoming.verifiedAt)
        ? incoming.verifiedAt
        : now,
    sourceUpdatedAt: incomingDate,
    sourceName: incoming?.sourceName || fallbackSourceName,
    sourceUrl: incoming?.sourceUrl,
    isLive: true,
    isManual: false,
    isStale: false,
    disclaimer,
  };
}

export async function refreshLiveRates(
  current: RatesState,
  _options?: { forceDiesel?: boolean }
): Promise<RatesState> {
  const now = Date.now();
  setLastAttemptTime(now);

  const cached = readJson<CachedRates>(CACHE_KEY, {
    usdToPkr: current.usdToPkr,
    fxRatesByCode: current.fxRatesByCode,
    fxMeta: current.fxMeta,
    goldSpotUsdPerOz: null,
    goldSarafa24kPkrPerTola: current.goldSarafa24kPkrPerTola ?? null,
    goldSarafa22kPkrPerTola: current.goldSarafa22kPkrPerTola ?? null,
    petrolPkr: current.petrolPkr,
  });
  const cachedDiesel = loadCachedDieselState();

  let usdToPkr = current.usdToPkr && !current.usdToPkr.isManual ? current.usdToPkr : cached.usdToPkr;
  let fxRatesByCode: Record<string, number> = { ...(current.fxRatesByCode ?? cached.fxRatesByCode ?? {}), USD: 1 };
  let fxMeta = current.fxMeta && !current.fxMeta.isManual ? current.fxMeta : usdToPkr;
  let goldSarafa24kPkrPerTola =
    current.goldSarafa24kPkrPerTola && !current.goldSarafa24kPkrPerTola.isManual
      ? current.goldSarafa24kPkrPerTola
      : cached.goldSarafa24kPkrPerTola ?? null;
  let goldSarafa22kPkrPerTola =
    current.goldSarafa22kPkrPerTola && !current.goldSarafa22kPkrPerTola.isManual
      ? current.goldSarafa22kPkrPerTola
      : cached.goldSarafa22kPkrPerTola ?? null;
  let petrolPkr = current.petrolPkr && !current.petrolPkr.isManual ? current.petrolPkr : cached.petrolPkr;
  let dieselPkr =
    current.dieselPkr && !current.dieselPkr.isManual ? current.dieselPkr : cachedDiesel.entry;
  let dieselCheck = current.dieselCheck ?? cachedDiesel.meta;

  try {
    const [apiRes, jsonPayload] = await Promise.all([
      fetchWithTimeout('/api/rates', 10000).catch(() => null),
      loadRatesJson(true),
    ]);

    // 1. Petrol & Diesel — read strictly from public/rates.json (updated 3x daily by GitHub Actions from OGRA)
    if (jsonPayload?.gasBijli?.petrol?.rate) {
      petrolPkr = buildVerifiedEntry(
        'petrol',
        {
          price: jsonPayload.gasBijli.petrol.rate,
          unit: jsonPayload.gasBijli.petrol.unit || 'litre',
          effectiveDate: jsonPayload.gasBijli.petrol.date,
          verifiedAt: now,
          sourceName: 'OGRA (ogra.org.pk)',
          sourceUrl: jsonPayload.gasBijli.petrol.sourceUrl || 'https://www.ogra.org.pk/price-publications',
        },
        petrolPkr,
        'OGRA (ogra.org.pk)',
        'Official OGRA notified Pakistan ex-depot petrol price per litre.',
        now
      );
    }

    if (jsonPayload?.gasBijli?.diesel?.rate) {
      const nextDiesel = buildVerifiedEntry(
        'diesel',
        {
          price: jsonPayload.gasBijli.diesel.rate,
          unit: jsonPayload.gasBijli.diesel.unit || 'litre',
          effectiveDate: jsonPayload.gasBijli.diesel.date,
          verifiedAt: now,
          sourceName: 'OGRA (ogra.org.pk)',
          sourceUrl: jsonPayload.gasBijli.diesel.sourceUrl || 'https://www.ogra.org.pk/price-publications',
        },
        dieselPkr,
        'OGRA (ogra.org.pk)',
        DIESEL_MIRROR_DISCLAIMER,
        now
      );
      if (nextDiesel) {
        dieselPkr = nextDiesel;
        const pdfUrl = jsonPayload.gasBijli.diesel.sourceUrl || dieselCheck?.ograPdfUrl;
        dieselCheck = {
          lastVerifiedAt: nextDiesel.fetchedAt || now,
          lastAttemptAt: now,
          lastAttemptFailed: false,
          discrepancy: null,
          ograDownloadId: dieselCheck?.ograDownloadId,
          ograPdfUrl: pdfUrl,
          mirrorMatched: true,
        };
        writeJson(DIESEL_CACHE_KEY, { entry: dieselPkr, meta: dieselCheck });
      }
    }

    // 2. Dollar & Gold (24K ONLY from existing /api/rates — calculate 22K, 21K, 18K from 24K)
    if (apiRes && apiRes.ok && (apiRes.headers.get('content-type') || '').includes('application/json')) {
      const payload = (await apiRes.json()) as OfficialRatesApiResponse;

      // Dollar (USD/PKR) — existing API untouched
      const nextUsd = buildVerifiedEntry(
        'usdPkr',
        payload.usdPkr,
        usdToPkr,
        'State Bank of Pakistan (sbp.org.pk)',
        'Official State Bank of Pakistan (SBP) Mark-to-Market USD/PKR reference rate.',
        now
      );
      if (nextUsd) {
        usdToPkr = nextUsd;
        fxMeta = nextUsd;
        fxRatesByCode.PKR = nextUsd.value;
      }

      // Gold — ONLY 24K comes from API; derive 22K directly from 24K (22/24)
      goldSarafa24kPkrPerTola = buildVerifiedEntry(
        'gold24kPerTola',
        payload.gold24kPerTola,
        goldSarafa24kPkrPerTola,
        'All Pakistan Gems and Jewellers Sarafa Association',
        'Announced rate by the All Pakistan Gems and Jewellers Sarafa Association (APGJSA). Local making charges may vary.',
        now
      );
      if (goldSarafa24kPkrPerTola && goldSarafa24kPkrPerTola.value > 0) {
        const derived22k = Math.round(goldSarafa24kPkrPerTola.value * (22 / 24));
        goldSarafa22kPkrPerTola = {
          ...goldSarafa24kPkrPerTola,
          value: derived22k,
          disclaimer: 'Calculated from official 24K Gold rate (22 / 24).',
        };
      }
    }
  } catch {
    // Silent safety fallback: preserve last verified official rates with their original dates & times
  }

  writeJson(CACHE_KEY, {
    usdToPkr,
    fxRatesByCode,
    fxMeta,
    goldSpotUsdPerOz: null,
    goldSarafa24kPkrPerTola,
    goldSarafa22kPkrPerTola,
    petrolPkr,
  });

  return {
    ...current,
    usdToPkr,
    fxRatesByCode,
    fxMeta,
    goldSpotUsdPerOz: null,
    goldSarafa24kPkrPerTola,
    goldSarafa22kPkrPerTola,
    petrolPkr,
    dieselPkr,
    dieselCheck,
    manualGold24kPerTolaPkr: null,
    manualGold24kPerGramUsd: null,
    manualPetrolByCity: {},
    loading: false,
    error: null, // Never display hidden checking errors to customers
  };
}

export function getUsdToCurrencyRate(rates: RatesState, currency: string): number {
  if (currency === 'USD') return 1;
  if (currency === 'PKR' && rates.usdToPkr?.value) return rates.usdToPkr.value;
  const fromMap = rates.fxRatesByCode?.[currency];
  if (typeof fromMap === 'number' && Number.isFinite(fromMap) && fromMap > 0) return fromMap;
  return 0;
}

const LOCALE_BY_LANG: Record<Language, string> = {
  ur: 'ur-PK',
  en: 'en-US',
  ar: 'ar-SA',
  hi: 'hi-IN',
  bn: 'bn-BD',
  tr: 'tr-TR',
  id: 'id-ID',
  ms: 'ms-MY',
  fr: 'fr-FR',
  es: 'es-ES',
};

export function formatRelativeTime(timestamp: number, lang: Language): string {
  if (!timestamp) return lang === 'ur' ? 'معلوم نہیں' : 'Unknown';
  const d = new Date(timestamp);
  return d.toLocaleString(LOCALE_BY_LANG[lang] ?? 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isDifferentCalendarDay(timestamp: number): boolean {
  if (!timestamp) return true;
  const a = new Date(timestamp);
  const b = new Date();
  return (
    a.getFullYear() !== b.getFullYear() ||
    a.getMonth() !== b.getMonth() ||
    a.getDate() !== b.getDate()
  );
}
