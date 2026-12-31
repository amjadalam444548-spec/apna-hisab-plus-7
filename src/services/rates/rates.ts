import type { DieselCheckMeta, Language, RateEntry, RatesState } from '../../core/types/types';
import { loadRatesJson } from './ratesJson';

const CACHE_KEY = 'ahp_rates_cache_v4';
const LAST_FETCH_KEY = 'ahp_rates_last_attempt_v2';
const DIESEL_CACHE_KEY = 'ahp_diesel_cache_v2';

const PKT_TIMEZONE = 'Asia/Karachi';
const SUPPORTED_FX_CODES = ['SAR', 'AED', 'EUR', 'GBP', 'TRY', 'KWD'] as const;

/** Minimum cooldown between non-forced automatic background checks. */
export const AUTO_REFRESH_COOLDOWN_MS = 5 * 60 * 1000;

/** Silent automatic background check interval (30 minutes). */
export const SCHEDULED_REFRESH_INTERVAL_MS = 30 * 60 * 1000;

/** Diesel check interval aligned with the 30-minute official check cycle. */
export const DIESEL_CHECK_INTERVAL_MS = 30 * 60 * 1000;

export const DIESEL_MIRROR_DISCLAIMER =
  'Official notification rates published by the Oil and Gas Regulatory Authority (OGRA — ogra.org.pk) when sourced from an OGRA PDF; fallback sources are labeled separately. Verify against the linked document.';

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

type SourceClassification =
  | 'official'
  | 'private_mirror'
  | 'private_aggregator'
  | 'international_spot'
  | 'derived'
  | 'estimate'
  | 'unavailable';

type DataStatus = 'official' | 'private' | 'estimated' | 'derived' | 'stale' | 'unavailable';

interface OfficialRatePayloadRecord {
  price?: number | null;
  value?: number | null;
  unit?: string;
  currency?: string;
  effectiveDate?: string | null;
  verifiedAt?: number | null;
  retrievedAt?: string | null;
  pktDate?: string | null;
  sourceName?: string;
  sourceUrl?: string | null;
  sourceClassification?: SourceClassification;
  rateCategory?: string;
  dataStatus?: DataStatus;
  isOfficial?: boolean;
  isPrivate?: boolean;
  isEstimated?: boolean;
  isDerived?: boolean;
  isAvailable?: boolean;
  isStale?: boolean;
  notificationId?: string;
  calculationBasis?: string;
  note?: string;
  unavailableReason?: string;
}

type EnrichedRateEntry = RateEntry<number> & {
  dataStatus?: DataStatus;
  notificationId?: string;
  unavailableReason?: string;
};

interface OfficialRatesApiResponse {
  checkedAt?: number;
  checkedAtUtc?: string;
  checkedAtPkt?: string;
  checkedDatePKT?: string;
  nextCheckInSeconds?: number;
  petrol?: OfficialRatePayloadRecord | null;
  diesel?: OfficialRatePayloadRecord | null;
  usdPkr?: OfficialRatePayloadRecord | null;
  usdPkrOpenMarketBuy?: OfficialRatePayloadRecord | null;
  usdPkrOpenMarketSell?: OfficialRatePayloadRecord | null;
  gold24kPerTola?: OfficialRatePayloadRecord | null;
  gold22kPerTola?: OfficialRatePayloadRecord | null;
  goldKarachiBoard24kPerTola?: OfficialRatePayloadRecord | null;
  goldWorldSpotUsdPerOz?: OfficialRatePayloadRecord | null;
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
  petrol: { min: 100, max: 700, maxJumpPct: 0.15, maxFreshDays: 21 },
  diesel: { min: 100, max: 750, maxJumpPct: 0.15, maxFreshDays: 21 },
  usdPkr: { min: 150, max: 500, maxJumpPct: 0.10, maxFreshDays: 4 },
  gold24kPerTola: { min: 150000, max: 1200000, maxJumpPct: 0.15, maxFreshDays: 4 },
  gold22kPerTola: { min: 130000, max: 1100000, maxJumpPct: 0.15, maxFreshDays: 4 },
} as const;

function getPktDateISO(input: number | string | Date = Date.now()): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  const parts: Record<string, string> = {};
  for (const token of new Intl.DateTimeFormat('en-US', {
    timeZone: PKT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)) {
    if (token.type !== 'literal') parts[token.type] = token.value;
  }
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function getPktAgeDays(isoDate: string | undefined): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const todayPkt = getPktDateISO(Date.now());
  if (!todayPkt) return null;
  const [y1, m1, d1] = isoDate.split('-').map(Number);
  const [y2, m2, d2] = todayPkt.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

function inferFuelSourceFromUrl(sourceUrl: string | null | undefined): {
  sourceName: string;
  disclaimer: string;
  isOfficialOgra: boolean;
  ograDownloadId?: string;
} {
  const cleanUrl = String(sourceUrl || '');
  if (/ogra\.org\.pk/i.test(cleanUrl)) {
    const idMatch = /\/download\/([A-Za-z0-9_-]+)/i.exec(cleanUrl);
    return {
      sourceName: 'OGRA (ogra.org.pk)',
      disclaimer:
        'Official notification rate published by the Oil and Gas Regulatory Authority (OGRA — ogra.org.pk). Verify against the linked PDF when needed.',
      isOfficialOgra: true,
      ograDownloadId: idMatch?.[1],
    };
  }
  if (/psopk\.com/i.test(cleanUrl)) {
    return {
      sourceName: 'Pakistan State Oil (PSO — psopk.com)',
      disclaimer:
        'OMC retail reference from Pakistan State Oil (fallback when OGRA PDF is unavailable). City/pump prices may vary.',
      isOfficialOgra: false,
    };
  }
  if (/pbs\.gov\.pk/i.test(cleanUrl)) {
    return {
      sourceName: 'Pakistan Bureau of Statistics (PBS SPI — Weekly Average)',
      disclaimer:
        'Weekly surveyed national average from PBS SPI (fallback when OGRA PDF is unavailable). Not a daily notified rate.',
      isOfficialOgra: false,
    };
  }
  return {
    sourceName: 'Unverified Fuel Source',
    disclaimer: 'Source URL did not match OGRA, PSO, or PBS. Treat as unverified.',
    isOfficialOgra: false,
  };
}

function buildHonestDisclaimer(
  kind: 'usdPkr' | 'gold24kPerTola' | 'petrol' | 'diesel',
  incoming: OfficialRatePayloadRecord | null | undefined,
  fallbackDisclaimer: string
): string {
  if (incoming?.note) return incoming.note;
  if (kind === 'usdPkr') {
    if (incoming?.sourceClassification === 'official') {
      return 'Official State Bank of Pakistan (SBP) Mark-to-Market USD/PKR reference rate.';
    }
    if (incoming?.sourceClassification === 'private_mirror') {
      return 'SBP-attributed interbank reference read via private mirror (direct sbp.org.pk unavailable). Not an open-market cash rate.';
    }
    return 'Private market reference rate — verify against SBP or authorized dealers.';
  }
  if (kind === 'gold24kPerTola') {
    if (incoming?.sourceClassification === 'official') {
      return 'Official announced APGJSA 24K gold rate per tola. Local making charges may vary.';
    }
    return 'APGJSA-attributed 24K gold rate read via private mirror (investify.pk) — not fetched directly from an official APGJSA server. Local making charges may vary.';
  }
  return fallbackDisclaimer;
}

export function isSafeClientRate(
  key: keyof typeof CLIENT_SAFETY_RULES,
  nextPrice: number,
  prevPrice?: number | null
): boolean {
  const rule = CLIENT_SAFETY_RULES[key];
  if (typeof nextPrice !== 'number' || !Number.isFinite(nextPrice) || nextPrice <= 0) return false;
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

  const fxMap: Record<string, number> = { USD: 1 };
  for (const code of SUPPORTED_FX_CODES) {
    const val = cached.fxRatesByCode?.[code];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      fxMap[code] = val;
    }
  }
  if (cleanUsd && cleanUsd.value > 0) {
    fxMap.PKR = cleanUsd.value;
  }

  return {
    usdToPkr: cleanUsd,
    fxRatesByCode: fxMap,
    fxMeta: cleanFxMeta,
    goldSpotUsdPerOz: null, // Never compute local PKR gold from world spot price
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

/**
 * Fetches live international mid-market FX cross rates strictly for SAR, AED, EUR, GBP, TRY, KWD.
 * NEVER overwrites usdToPkr (which tracks SBP/interbank mirror separately).
 */
async function fetchMidMarketFxCrossRates(): Promise<{
  rates: Partial<Record<(typeof SUPPORTED_FX_CODES)[number], number>>;
  sourceName: string;
  sourceUrl: string;
  date: string | null;
} | null> {
  // Primary: jsDelivr @fawazahmed0/currency-api (free, CORS-friendly, no API key)
  try {
    const url =
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json';
    const res = await fetchWithTimeout(url, 8000);
    if (res.ok) {
      const json = (await res.json()) as { date?: string; usd?: Record<string, number> };
      const usdMap = json?.usd;
      if (usdMap && typeof usdMap === 'object') {
        const out: Partial<Record<(typeof SUPPORTED_FX_CODES)[number], number>> = {};
        for (const code of SUPPORTED_FX_CODES) {
          const v = Number(usdMap[code.toLowerCase()]);
          if (Number.isFinite(v) && v > 0) out[code] = v;
        }
        if (Object.keys(out).length > 0) {
          return {
            rates: out,
            sourceName: 'Fawazahmed0 Currency API (Mid-Market)',
            sourceUrl: url,
            date: typeof json.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(json.date) ? json.date.slice(0, 10) : null,
          };
        }
      }
    }
  } catch {
    // Fall through to open.er-api.com
  }

  // Fallback: ExchangeRate-API open endpoint (free, no API key)
  try {
    const url = 'https://open.er-api.com/v6/latest/USD';
    const res = await fetchWithTimeout(url, 8000);
    if (res.ok) {
      const json = (await res.json()) as {
        result?: string;
        time_last_update_utc?: string;
        rates?: Record<string, number>;
      };
      if (json?.result === 'success' && json.rates && typeof json.rates === 'object') {
        const out: Partial<Record<(typeof SUPPORTED_FX_CODES)[number], number>> = {};
        for (const code of SUPPORTED_FX_CODES) {
          const v = Number(json.rates[code]);
          if (Number.isFinite(v) && v > 0) out[code] = v;
        }
        if (Object.keys(out).length > 0) {
          const parsedDate = json.time_last_update_utc ? getPktDateISO(json.time_last_update_utc) : null;
          return {
            rates: out,
            sourceName: 'ExchangeRate-API (Mid-Market)',
            sourceUrl: url,
            date: parsedDate || null,
          };
        }
      }
    }
  } catch {
    // Leave cross rates unavailable honestly when both APIs fail
  }

  return null;
}

function buildVerifiedEntry(
  key: keyof typeof CLIENT_SAFETY_RULES,
  incoming: OfficialRatePayloadRecord | null | undefined,
  prev: RateEntry<number> | null | undefined,
  fallbackSourceName: string,
  disclaimer: string,
  fallbackTimestamp: number
): EnrichedRateEntry | null {
  // Explicitly unavailable record: mark previous cache stale (for offline resilience) or stay null
  if (incoming?.isAvailable === false || incoming?.dataStatus === 'unavailable') {
    if (!prev) return null;
    const stalePrev: EnrichedRateEntry = {
      ...prev,
      isStale: true,
      isLive: false,
      dataStatus: 'stale',
      ...(incoming?.unavailableReason ? { unavailableReason: incoming.unavailableReason } : {}),
    };
    return stalePrev;
  }

  const rawPrice = incoming?.price ?? incoming?.value;
  const price = typeof rawPrice === 'number' ? rawPrice : Number(rawPrice);
  if (!isSafeClientRate(key, price, prev?.value)) {
    if (!prev) return null;
    const stalePrev: EnrichedRateEntry = {
      ...prev,
      isStale: true,
      isLive: false,
      dataStatus: 'stale',
      ...(incoming?.unavailableReason ? { unavailableReason: incoming.unavailableReason } : {}),
    };
    return stalePrev;
  }

  const incomingDate =
    typeof incoming?.effectiveDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(incoming.effectiveDate)
      ? incoming.effectiveDate.slice(0, 10)
      : undefined;
  const prevDate = prev?.sourceUpdatedAt?.slice(0, 10);

  // Never roll back from a newer verified date to an older date
  if (prevDate && incomingDate && incomingDate < prevDate) {
    return (prev as EnrichedRateEntry) ?? null;
  }

  const effectiveDate = incomingDate ?? prevDate;
  const ageDays = getPktAgeDays(effectiveDate);
  const isStale = Boolean(
    incoming?.isStale ||
      incoming?.dataStatus === 'stale' ||
      (ageDays !== null && ageDays > CLIENT_SAFETY_RULES[key].maxFreshDays)
  );
  const isOfficial = incoming?.sourceClassification === 'official' || incoming?.isOfficial === true;
  const derivedStatus: DataStatus = isStale
    ? 'stale'
    : incoming?.dataStatus
      ? incoming.dataStatus
      : isOfficial
        ? 'official'
        : 'private';

  const verifiedMs =
    typeof incoming?.verifiedAt === 'number' && Number.isFinite(incoming.verifiedAt)
      ? incoming.verifiedAt
      : typeof incoming?.retrievedAt === 'string' && !Number.isNaN(Date.parse(incoming.retrievedAt))
        ? Date.parse(incoming.retrievedAt)
        : fallbackTimestamp;

  const entry: EnrichedRateEntry = {
    value: price,
    fetchedAt: verifiedMs,
    sourceUpdatedAt: effectiveDate,
    sourceName: incoming?.sourceName || fallbackSourceName,
    sourceUrl: incoming?.sourceUrl ?? undefined,
    isLive: isOfficial && !isStale,
    isManual: false,
    isStale,
    disclaimer,
    dataStatus: derivedStatus,
    ...(incoming?.notificationId ? { notificationId: incoming.notificationId } : {}),
    ...(isStale && incoming?.unavailableReason
      ? { unavailableReason: incoming.unavailableReason }
      : {}),
  };
  return entry;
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
  const fxRatesByCode: Record<string, number> = { USD: 1 };
  for (const code of SUPPORTED_FX_CODES) {
    const prevVal = current.fxRatesByCode?.[code] ?? cached.fxRatesByCode?.[code];
    if (typeof prevVal === 'number' && Number.isFinite(prevVal) && prevVal > 0) {
      fxRatesByCode[code] = prevVal;
    }
  }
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
    const [apiRes, jsonPayload, midMarketFx] = await Promise.all([
      fetchWithTimeout('/api/rates', 10000).catch(() => null),
      loadRatesJson(true),
      fetchMidMarketFxCrossRates().catch(() => null),
    ]);

    const jsonUpdatedMs =
      jsonPayload?.updatedAt && !Number.isNaN(Date.parse(jsonPayload.updatedAt))
        ? Date.parse(jsonPayload.updatedAt)
        : now;

    // 1. Petrol & Diesel — strictly from public/rates.json with real source detection, metadata, and timestamp
    const jsonPetrol = jsonPayload?.gasBijli?.petrol;
    if (jsonPetrol) {
      const petrolSrc = inferFuelSourceFromUrl(jsonPetrol.sourceUrl);
      const nextPetrol = buildVerifiedEntry(
        'petrol',
        {
          price: jsonPetrol.rate,
          unit: jsonPetrol.unit || 'litre',
          effectiveDate: jsonPetrol.date ?? null,
          verifiedAt: jsonUpdatedMs,
          sourceName: jsonPetrol.sourceName || petrolSrc.sourceName,
          sourceUrl: jsonPetrol.sourceUrl ?? null,
          sourceClassification:
            jsonPetrol.sourceClassification ??
            (petrolSrc.isOfficialOgra ? 'official' : 'private_aggregator'),
          isOfficial:
            typeof jsonPetrol.isOfficial === 'boolean'
              ? jsonPetrol.isOfficial
              : petrolSrc.isOfficialOgra,
          isStale: jsonPetrol.isStale,
          dataStatus: jsonPetrol.dataStatus,
          notificationId: jsonPetrol.notificationId ?? petrolSrc.ograDownloadId,
          unavailableReason: jsonPetrol.unavailableReason,
          isAvailable:
            jsonPetrol.dataStatus === 'unavailable'
              ? false
              : typeof jsonPetrol.rate === 'number' && jsonPetrol.rate > 0,
        },
        petrolPkr,
        jsonPetrol.sourceName || petrolSrc.sourceName,
        petrolSrc.disclaimer,
        jsonUpdatedMs
      );
      if (nextPetrol) petrolPkr = nextPetrol;
    }

    const jsonDiesel = jsonPayload?.gasBijli?.diesel;
    if (jsonDiesel) {
      const dieselSrc = inferFuelSourceFromUrl(jsonDiesel.sourceUrl);
      const nextDiesel = buildVerifiedEntry(
        'diesel',
        {
          price: jsonDiesel.rate,
          unit: jsonDiesel.unit || 'litre',
          effectiveDate: jsonDiesel.date ?? null,
          verifiedAt: jsonUpdatedMs,
          sourceName: jsonDiesel.sourceName || dieselSrc.sourceName,
          sourceUrl: jsonDiesel.sourceUrl ?? null,
          sourceClassification:
            jsonDiesel.sourceClassification ??
            (dieselSrc.isOfficialOgra ? 'official' : 'private_aggregator'),
          isOfficial:
            typeof jsonDiesel.isOfficial === 'boolean'
              ? jsonDiesel.isOfficial
              : dieselSrc.isOfficialOgra,
          isStale: jsonDiesel.isStale,
          dataStatus: jsonDiesel.dataStatus,
          notificationId: jsonDiesel.notificationId ?? dieselSrc.ograDownloadId,
          unavailableReason: jsonDiesel.unavailableReason,
          isAvailable:
            jsonDiesel.dataStatus === 'unavailable'
              ? false
              : typeof jsonDiesel.rate === 'number' && jsonDiesel.rate > 0,
        },
        dieselPkr,
        jsonDiesel.sourceName || dieselSrc.sourceName,
        dieselSrc.disclaimer,
        jsonUpdatedMs
      );
      if (nextDiesel) {
        dieselPkr = nextDiesel;
        dieselCheck = {
          lastVerifiedAt: nextDiesel.fetchedAt || jsonUpdatedMs,
          lastAttemptAt: now,
          lastAttemptFailed: Boolean(
            jsonDiesel.dataStatus === 'unavailable' || jsonDiesel.unavailableReason
          ),
          // Preserve existing discrepancy info rather than resetting unconditionally
          discrepancy:
            jsonDiesel.dataStatus === 'unavailable' && jsonDiesel.unavailableReason
              ? jsonDiesel.unavailableReason
              : dieselCheck?.discrepancy ?? null,
          ograDownloadId:
            jsonDiesel.notificationId ?? dieselSrc.ograDownloadId ?? dieselCheck?.ograDownloadId,
          ograPdfUrl: jsonDiesel.sourceUrl || dieselCheck?.ograPdfUrl,
          // Never claim mirror cross-check matched when no independent second mirror ran
          mirrorMatched: dieselCheck?.mirrorMatched,
        };
        writeJson(DIESEL_CACHE_KEY, { entry: dieselPkr, meta: dieselCheck });
      }
    }

    // 2. Live international mid-market cross rates (SAR, AED, EUR, GBP, TRY, KWD only)
    //    NEVER overwrites usdToPkr (SBP/interbank mirror stays strictly separated!)
    if (midMarketFx) {
      for (const code of SUPPORTED_FX_CODES) {
        const rateVal = midMarketFx.rates[code];
        if (typeof rateVal === 'number' && Number.isFinite(rateVal) && rateVal > 0) {
          fxRatesByCode[code] = rateVal;
        }
      }
    }

    // 3. USD/PKR & Gold from /api/rates — preserve honest server attribution (no forced SBP/APGJSA labels)
    if (apiRes && apiRes.ok && (apiRes.headers.get('content-type') || '').includes('application/json')) {
      const payload = (await apiRes.json()) as OfficialRatesApiResponse;
      const apiCheckedMs =
        typeof payload.checkedAt === 'number' && Number.isFinite(payload.checkedAt)
          ? payload.checkedAt
          : now;

      const nextUsd = buildVerifiedEntry(
        'usdPkr',
        payload.usdPkr,
        usdToPkr,
        payload.usdPkr?.sourceName || 'Unavailable',
        buildHonestDisclaimer('usdPkr', payload.usdPkr, 'Reference exchange rate — verify with SBP.'),
        apiCheckedMs
      );
      if (nextUsd) {
        usdToPkr = nextUsd;
        fxMeta = nextUsd;
      }

      // Gold — 24K base from /api/rates with honest attribution; 22K strictly derived (22/24)
      goldSarafa24kPkrPerTola = buildVerifiedEntry(
        'gold24kPerTola',
        payload.gold24kPerTola,
        goldSarafa24kPkrPerTola,
        payload.gold24kPerTola?.sourceName || 'Unavailable',
        buildHonestDisclaimer(
          'gold24kPerTola',
          payload.gold24kPerTola,
          '24K local gold rate via mirror — not directly from an official APGJSA server.'
        ),
        apiCheckedMs
      );

      if (goldSarafa24kPkrPerTola && goldSarafa24kPkrPerTola.value > 0) {
        const derived22k = Math.round(goldSarafa24kPkrPerTola.value * (22 / 24));
        goldSarafa22kPkrPerTola = {
          ...goldSarafa24kPkrPerTola,
          value: derived22k,
          isLive: false,
          disclaimer:
            payload.gold22kPerTola?.note ||
            'Derived from 24K gold rate (22 / 24) — not separately published.',
        };
      } else {
        goldSarafa22kPkrPerTola = null;
      }
    }
  } catch {
    // Offline/transient failure: keep last cached values marked stale with their original dates
    if (usdToPkr) usdToPkr = { ...usdToPkr, isStale: true, isLive: false };
    if (fxMeta) fxMeta = { ...fxMeta, isStale: true, isLive: false };
    if (goldSarafa24kPkrPerTola) {
      goldSarafa24kPkrPerTola = { ...goldSarafa24kPkrPerTola, isStale: true, isLive: false };
    }
    if (goldSarafa22kPkrPerTola) {
      goldSarafa22kPkrPerTola = { ...goldSarafa22kPkrPerTola, isStale: true, isLive: false };
    }
    if (petrolPkr) petrolPkr = { ...petrolPkr, isStale: true, isLive: false };
    if (dieselPkr) dieselPkr = { ...dieselPkr, isStale: true, isLive: false };
  }

  // Only populate PKR in fxRatesByCode from the separate USD/PKR interbank/mirror entry
  if (usdToPkr && usdToPkr.value > 0) {
    fxRatesByCode.PKR = usdToPkr.value;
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
    error: null,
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
    timeZone: PKT_TIMEZONE,
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isDifferentCalendarDay(timestamp: number): boolean {
  if (!timestamp) return true;
  const a = getPktDateISO(timestamp);
  const b = getPktDateISO(Date.now());
  if (!a || !b) return true;
  return a !== b;
}
