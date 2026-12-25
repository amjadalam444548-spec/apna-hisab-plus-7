import type { DieselCheckMeta, Language, RateEntry, RatesState } from '../types';

const CACHE_KEY = 'ahp_rates_cache_v3';
const LAST_FETCH_KEY = 'ahp_rates_last_attempt_v1';
const DIESEL_CACHE_KEY = 'ahp_diesel_cache_v1';

/** Minimum cooldown between non-forced automatic API refreshes (prevents excessive requests). */
export const AUTO_REFRESH_COOLDOWN_MS = 60 * 1000;

/** Scheduled background refresh interval (15 minutes maximum while tab is visible). */
export const SCHEDULED_REFRESH_INTERVAL_MS = 15 * 60 * 1000;

/** Official diesel notification check interval (24 hours). */
export const DIESEL_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

export const DIESEL_MIRROR_DISCLAIMER =
  'Data is parsed through third-party mirrors (OilPrices.pk & quantanow GitHub dataset) referencing official OGRA notifications — NOT a direct Government of Pakistan API. Always verify against the linked OGRA notification PDF.';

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

interface CachedRates {
  usdToPkr: RateEntry<number> | null;
  fxRatesByCode?: Record<string, number>;
  fxMeta?: RateEntry<number> | null;
  goldSpotUsdPerOz: RateEntry<number> | null;
  petrolPkr: RateEntry<number> | null;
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
    petrolPkr: null,
  });
  const diesel = loadCachedDieselState();

  // Never load manual overrides for automatic live API rates
  const cleanUsd = cached.usdToPkr && !cached.usdToPkr.isManual ? cached.usdToPkr : null;
  const cleanGold = cached.goldSpotUsdPerOz && !cached.goldSpotUsdPerOz.isManual ? cached.goldSpotUsdPerOz : null;
  const cleanPetrol = cached.petrolPkr && !cached.petrolPkr.isManual ? cached.petrolPkr : null;
  const cleanFxMeta = cached.fxMeta && !cached.fxMeta.isManual ? cached.fxMeta : cleanUsd;

  return {
    usdToPkr: cleanUsd,
    fxRatesByCode: cached.fxRatesByCode ?? {},
    fxMeta: cleanFxMeta,
    goldSpotUsdPerOz: cleanGold,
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

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal, cache: 'no-store' });
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchWithRetry(url: string, retries = 1, timeoutMs = 8000): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchWithTimeout(url, timeoutMs);
      if (res.ok) return res;
      // Retry only on transient server/rate-limit errors
      if (attempt < retries && (res.status >= 500 || res.status === 429)) {
        await new Promise((r) => window.setTimeout(r, 1200));
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => window.setTimeout(r, 1200));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Network request failed.');
}

const TRACKED_FX_CODES = [
  'USD',
  'PKR',
  'SAR',
  'GBP',
  'INR',
  'AED',
  'TRY',
  'IDR',
  'MYR',
  'BDT',
  'EUR',
  'KWD',
];

async function fetchMultiCurrencyFx(): Promise<{
  usdToPkr: RateEntry<number>;
  fxRatesByCode: Record<string, number>;
}> {
  // Primary free no-key CORS API (returns all tracked currencies in one call)
  try {
    const res = await fetchWithRetry('https://open.er-api.com/v6/latest/USD', 1);
    if (res.ok) {
      const data = await res.json();
      const rawRates = (data?.rates ?? {}) as Record<string, unknown>;
      const fxRatesByCode: Record<string, number> = {};
      for (const code of TRACKED_FX_CODES) {
        const val = Number(rawRates[code]);
        if (Number.isFinite(val) && val > 0) fxRatesByCode[code] = val;
      }
      fxRatesByCode.USD = 1;
      const pkr = fxRatesByCode.PKR;
      if (Number.isFinite(pkr) && pkr > 0) {
        return {
          usdToPkr: {
            value: pkr,
            fetchedAt: Date.now(),
            sourceUpdatedAt: data?.time_last_update_utc,
            sourceName: 'ExchangeRate-API (Interbank / Mid-Market Reference)',
            sourceUrl: 'https://www.exchangerate-api.com',
            isLive: true,
            isManual: false,
            isStale: false,
            disclaimer:
              'Interbank / mid-market reference rate only. Buying & selling open-market counter rates are not available from free public APIs.',
          },
          fxRatesByCode,
        };
      }
    }
  } catch {
    // Fall through to secondary free endpoint
  }

  // Secondary free no-key CORS endpoint (jsDelivr CDN)
  const res2 = await fetchWithRetry(
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json',
    1
  );
  if (!res2.ok) throw new Error('Unable to fetch exchange rates.');
  const data2 = await res2.json();
  const usdObj = (data2?.usd ?? {}) as Record<string, unknown>;
  const fxRatesByCode: Record<string, number> = {};
  for (const code of TRACKED_FX_CODES) {
    const val = Number(usdObj[code.toLowerCase()]);
    if (Number.isFinite(val) && val > 0) fxRatesByCode[code] = val;
  }
  fxRatesByCode.USD = 1;
  const pkr2 = fxRatesByCode.PKR;
  if (!Number.isFinite(pkr2) || pkr2 <= 0) {
    throw new Error('Invalid USD/PKR exchange rate response.');
  }
  return {
    usdToPkr: {
      value: pkr2,
      fetchedAt: Date.now(),
      sourceUpdatedAt: data2?.date,
      sourceName: 'Fawazahmed0 Currency API (Mid-Market Reference)',
      isLive: true,
      isManual: false,
      isStale: false,
      disclaimer:
        'Mid-market reference rate only. Buying & selling open-market counter rates are not available from free public APIs.',
    },
    fxRatesByCode,
  };
}

async function fetchGoldSpotUsdPerOz(): Promise<RateEntry<number>> {
  // Primary free public metal spot endpoint
  try {
    const res = await fetchWithRetry('https://api.gold-api.com/price/XAU', 1);
    if (res.ok) {
      const data = await res.json();
      const price = Number(data?.price);
      if (Number.isFinite(price) && price > 500) {
        return {
          value: price,
          fetchedAt: Date.now(),
          sourceUpdatedAt: data?.updatedAt,
          sourceName: 'Gold-API.com (International Spot XAU/USD)',
          sourceUrl: 'https://gold-api.com',
          isLive: true,
          isManual: false,
          isStale: false,
          disclaimer:
            'International spot-derived estimate — NOT a verified local Sarafa market quote. Local rates may include city premiums and making charges.',
        };
      }
    }
  } catch {
    // Fall through to secondary
  }

  // Secondary: Fawazahmed0 currency-api XAU rate (1 XAU in USD)
  const res2 = await fetchWithRetry(
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/xau.min.json',
    1
  );
  if (!res2.ok) throw new Error('Unable to fetch international gold spot price.');
  const data2 = await res2.json();
  const usdPerOz = Number(data2?.xau?.usd);
  if (!Number.isFinite(usdPerOz) || usdPerOz <= 500) {
    throw new Error('Invalid gold spot price response.');
  }
  return {
    value: usdPerOz,
    fetchedAt: Date.now(),
    sourceUpdatedAt: data2?.date,
    sourceName: 'Fawazahmed0 Metals Reference (XAU/USD)',
    isLive: true,
    isManual: false,
    isStale: false,
    disclaimer:
      'International spot-derived estimate — NOT a verified local Sarafa market quote.',
  };
}

async function fetchPakistanPetrolPkr(): Promise<RateEntry<number>> {
  const parsePayload = (data: {
    effectiveDate?: string;
    products?: { product?: string; pricePkr?: number; unit?: string }[];
  }): RateEntry<number> | null => {
    const products = Array.isArray(data?.products) ? data.products : [];
    const petrol = products.find((p) => {
      const name = String(p?.product ?? '').toLowerCase();
      const unit = String(p?.unit ?? '').toLowerCase();
      if (
        name.includes('lpg') ||
        name.includes('petroleum gas') ||
        name.includes('diesel') ||
        name.includes('kerosene')
      ) {
        return false;
      }
      if (unit && unit !== 'litre' && unit !== 'liter') return false;
      return name.includes('motor spirit') || /\bpetrol\b/.test(name);
    });
    const price = Number(petrol?.pricePkr);
    if (!Number.isFinite(price) || price <= 0) return null;
    return {
      value: price,
      fetchedAt: Date.now(),
      sourceUpdatedAt: data?.effectiveDate,
      sourceName: 'OilPrices.pk (Official OGRA Notification)',
      sourceUrl: 'https://oilprices.pk',
      isLive: true,
      isManual: false,
      isStale: false,
      disclaimer:
        'Official OGRA notified Pakistan reference price per litre. Updates only when government notifications are issued.',
    };
  };

  try {
    const res = await fetchWithRetry('https://oilprices.pk/api/latest', 1);
    if (res.ok) {
      const parsed = parsePayload(await res.json());
      if (parsed) return parsed;
    }
  } catch {
    // Fall through to GitHub raw dataset mirror
  }

  const res2 = await fetchWithRetry(
    'https://raw.githubusercontent.com/quantanow/pakistan-fuel-prices/main/data/latest.json',
    1
  );
  if (!res2.ok) throw new Error('Unable to fetch official Pakistan petrol price.');
  const parsed2 = parsePayload(await res2.json());
  if (!parsed2) throw new Error('Invalid Pakistan petrol price response.');
  return {
    ...parsed2,
    sourceName: 'Pakistan Fuel Prices Dataset (OGRA Mirror)',
  };
}

function extractLatestDieselFromRows(
  rows: unknown,
  sourceLabel: string
): DieselMirrorQuote | null {
  if (!Array.isArray(rows)) return null;
  let best: DieselMirrorQuote | null = null;
  for (const raw of rows) {
    if (!raw || typeof raw !== 'object') continue;
    const row = raw as {
      effectiveDate?: unknown;
      product?: unknown;
      pricePkr?: unknown;
      unit?: unknown;
      downloadId?: unknown;
    };
    const name = String(row.product ?? '').toLowerCase();
    const unit = String(row.unit ?? '').toLowerCase();
    if (
      name.includes('lpg') ||
      name.includes('petroleum gas') ||
      name.includes('kerosene') ||
      name.includes('petrol') ||
      name.includes('motor spirit') ||
      name.includes('light diesel') ||
      name.includes('ldo')
    ) {
      continue;
    }
    if (unit && unit !== 'litre' && unit !== 'liter') continue;
    if (!name.includes('high speed diesel') && !/\bdiesel\b/.test(name)) continue;

    const effectiveDate = String(row.effectiveDate ?? '').slice(0, 10);
    const pricePkr = Number(row.pricePkr);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)) continue;
    if (!Number.isFinite(pricePkr) || pricePkr <= 0) continue;
    const downloadIdRaw = row.downloadId !== undefined && row.downloadId !== null ? String(row.downloadId).trim() : '';
    const downloadId = /^[A-Za-z0-9_-]{1,24}$/.test(downloadIdRaw) ? downloadIdRaw : undefined;

    if (!best || effectiveDate > best.effectiveDate) {
      best = {
        effectiveDate,
        pricePkr: Number(pricePkr.toFixed(2)),
        downloadId,
        sourceLabel,
      };
    }
  }
  return best;
}

/**
 * Pure cross-check resolver for Option A Diesel integration:
 * - Updates only when a newer valid effectiveDate is verified (or matches current date).
 * - Flags discrepancies and preserves the last verified record instead of silently accepting unverified data.
 * - Preserves the last verified record if both sources fail.
 */
export function resolveDieselCrossCheck(params: {
  primary: DieselMirrorQuote | null;
  mirror: DieselMirrorQuote | null;
  existingEntry: RateEntry<number> | null;
  existingMeta: DieselCheckMeta | null;
  now?: number;
}): DieselCacheState & { error: string | null } {
  const { primary, mirror, existingEntry, existingMeta } = params;
  const now = params.now ?? Date.now();
  const prevDate = existingEntry?.sourceUpdatedAt?.slice(0, 10) ?? '';
  const fmtQuote = (q: DieselMirrorQuote) =>
    `PKR ${q.pricePkr.toFixed(2)} (eff. ${q.effectiveDate}${q.downloadId ? `, OGRA #${q.downloadId}` : ''})`;

  // Case 1: Both sources failed -> preserve last verified record and show last verification time
  if (!primary && !mirror) {
    return {
      entry: existingEntry ? { ...existingEntry, isStale: true } : null,
      meta: {
        lastVerifiedAt: existingMeta?.lastVerifiedAt ?? existingEntry?.fetchedAt ?? 0,
        lastAttemptAt: now,
        lastAttemptFailed: true,
        discrepancy: existingEntry
          ? 'Both third-party mirrors are currently unreachable. Preserving the last verified diesel record.'
          : 'Both third-party mirrors are currently unreachable. No verified diesel price is available yet.',
        ograDownloadId: existingMeta?.ograDownloadId,
        ograPdfUrl: existingMeta?.ograPdfUrl,
        mirrorMatched: existingMeta?.mirrorMatched,
        primarySummary: existingMeta?.primarySummary,
        mirrorSummary: existingMeta?.mirrorSummary,
      },
      error: 'Diesel rate check failed — preserving last verified record.',
    };
  }

  // Case 2: Both sources responded -> cross-check strictly on effectiveDate & pricePkr
  if (primary && mirror) {
    const datesMatch = primary.effectiveDate === mirror.effectiveDate;
    const pricesMatch = Math.abs(primary.pricePkr - mirror.pricePkr) <= 0.01;

    if (!datesMatch || !pricesMatch) {
      return {
        entry: existingEntry ? { ...existingEntry, isStale: true } : null,
        meta: {
          lastVerifiedAt: existingMeta?.lastVerifiedAt ?? existingEntry?.fetchedAt ?? 0,
          lastAttemptAt: now,
          lastAttemptFailed: false,
          discrepancy: `Source discrepancy detected — OilPrices.pk reports ${fmtQuote(primary)}, while GitHub mirror reports ${fmtQuote(mirror)}. Unverified price was not applied.`,
          ograDownloadId: existingMeta?.ograDownloadId,
          ograPdfUrl: existingMeta?.ograPdfUrl,
          mirrorMatched: false,
          primarySummary: fmtQuote(primary),
          mirrorSummary: fmtQuote(mirror),
        },
        error: 'Diesel source discrepancy detected — last verified price preserved.',
      };
    }

    const downloadId = primary.downloadId || mirror.downloadId || existingMeta?.ograDownloadId;
    const pdfUrl = getOgraPdfUrl(downloadId) ?? undefined;

    // Only replace stored record when effectiveDate is newer (or equal to keep verified metadata current)
    if (existingEntry && prevDate && primary.effectiveDate < prevDate) {
      return {
        entry: { ...existingEntry, isStale: false },
        meta: {
          lastVerifiedAt: now,
          lastAttemptAt: now,
          lastAttemptFailed: false,
          discrepancy: null,
          ograDownloadId: existingMeta?.ograDownloadId ?? downloadId,
          ograPdfUrl: existingMeta?.ograPdfUrl ?? pdfUrl,
          mirrorMatched: true,
          primarySummary: fmtQuote(primary),
          mirrorSummary: fmtQuote(mirror),
        },
        error: null,
      };
    }

    const verifiedEntry: RateEntry<number> = {
      value: primary.pricePkr,
      fetchedAt: now,
      sourceUpdatedAt: primary.effectiveDate,
      sourceName: 'OilPrices.pk + GitHub Mirror (Parsed OGRA PDF)',
      sourceUrl: pdfUrl ?? 'https://www.ogra.org.pk/',
      isLive: true,
      isManual: false,
      isStale: false,
      disclaimer: DIESEL_MIRROR_DISCLAIMER,
    };

    return {
      entry: verifiedEntry,
      meta: {
        lastVerifiedAt: now,
        lastAttemptAt: now,
        lastAttemptFailed: false,
        discrepancy: null,
        ograDownloadId: downloadId,
        ograPdfUrl: pdfUrl,
        mirrorMatched: true,
        primarySummary: fmtQuote(primary),
        mirrorSummary: fmtQuote(mirror),
      },
      error: null,
    };
  }

  // Case 3: Only one mirror responded
  const single = (primary ?? mirror)!;
  const singleName = primary ? 'OilPrices.pk' : 'quantanow GitHub Mirror';
  const missingName = primary ? 'quantanow GitHub Mirror' : 'OilPrices.pk';

  if (existingEntry) {
    const matchesExisting =
      prevDate === single.effectiveDate && Math.abs(existingEntry.value - single.pricePkr) <= 0.01;
    const downloadId = matchesExisting
      ? single.downloadId || existingMeta?.ograDownloadId
      : existingMeta?.ograDownloadId;
    const pdfUrl = getOgraPdfUrl(downloadId) ?? existingMeta?.ograPdfUrl;

    return {
      entry: { ...existingEntry, isStale: !matchesExisting },
      meta: {
        lastVerifiedAt: matchesExisting
          ? now
          : existingMeta?.lastVerifiedAt ?? existingEntry.fetchedAt ?? 0,
        lastAttemptAt: now,
        lastAttemptFailed: false,
        discrepancy: matchesExisting
          ? `${missingName} was unavailable for cross-check; ${singleName} matches the last verified record.`
          : `Only ${singleName} responded (${fmtQuote(single)}) and differs from the last verified record. ${missingName} is unreachable for cross-check — preserving the last verified price.`,
        ograDownloadId: downloadId,
        ograPdfUrl: pdfUrl,
        mirrorMatched: false,
        primarySummary: primary ? fmtQuote(primary) : 'Unavailable',
        mirrorSummary: mirror ? fmtQuote(mirror) : 'Unavailable',
      },
      error: matchesExisting
        ? null
        : 'Diesel update awaiting second mirror cross-check — last verified price preserved.',
    };
  }

  // No previously verified record exists yet — show single-mirror figure transparently flagged
  const downloadId = single.downloadId;
  const pdfUrl = getOgraPdfUrl(downloadId) ?? undefined;
  return {
    entry: {
      value: single.pricePkr,
      fetchedAt: now,
      sourceUpdatedAt: single.effectiveDate,
      sourceName: `${singleName} (Single Mirror — Cross-Check Pending)`,
      sourceUrl: pdfUrl ?? 'https://www.ogra.org.pk/',
      isLive: true,
      isManual: false,
      isStale: true,
      disclaimer: DIESEL_MIRROR_DISCLAIMER,
    },
    meta: {
      lastVerifiedAt: now,
      lastAttemptAt: now,
      lastAttemptFailed: false,
      discrepancy: `${missingName} was unavailable for cross-check. Verify this price directly against the linked OGRA notification PDF.`,
      ograDownloadId: downloadId,
      ograPdfUrl: pdfUrl,
      mirrorMatched: false,
      primarySummary: primary ? fmtQuote(primary) : 'Unavailable',
      mirrorSummary: mirror ? fmtQuote(mirror) : 'Unavailable',
    },
    error: null,
  };
}

export async function fetchPakistanDieselPkr(
  existingEntry: RateEntry<number> | null = null,
  existingMeta: DieselCheckMeta | null = null
): Promise<DieselCacheState & { error: string | null }> {
  const [primaryRes, mirrorRes] = await Promise.allSettled([
    (async () => {
      const res = await fetchWithRetry(
        'https://oilprices.pk/api/price-history?product=Diesel&limit=500',
        1
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return extractLatestDieselFromRows(await res.json(), 'OilPrices.pk');
    })(),
    (async () => {
      const res = await fetchWithRetry(
        'https://raw.githubusercontent.com/quantanow/pakistan-fuel-prices/main/data/prices.json',
        1,
        10000
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return extractLatestDieselFromRows(await res.json(), 'quantanow GitHub Mirror');
    })(),
  ]);

  const primary = primaryRes.status === 'fulfilled' ? primaryRes.value : null;
  const mirror = mirrorRes.status === 'fulfilled' ? mirrorRes.value : null;

  const resolved = resolveDieselCrossCheck({
    primary,
    mirror,
    existingEntry,
    existingMeta,
  });

  writeJson(DIESEL_CACHE_KEY, {
    entry: resolved.entry,
    meta: resolved.meta,
  });

  return resolved;
}

export async function refreshLiveRates(
  current: RatesState,
  options?: { forceDiesel?: boolean }
): Promise<RatesState> {
  setLastAttemptTime(Date.now());

  const cached = readJson<CachedRates>(CACHE_KEY, {
    usdToPkr: current.usdToPkr,
    fxRatesByCode: current.fxRatesByCode,
    fxMeta: current.fxMeta,
    goldSpotUsdPerOz: current.goldSpotUsdPerOz,
    petrolPkr: current.petrolPkr,
  });
  const cachedDiesel = loadCachedDieselState();

  const errors: string[] = [];
  let usdToPkr = current.usdToPkr && !current.usdToPkr.isManual ? current.usdToPkr : null;
  let fxRatesByCode: Record<string, number> = { ...(current.fxRatesByCode ?? {}) };
  let fxMeta = current.fxMeta && !current.fxMeta.isManual ? current.fxMeta : usdToPkr;
  let goldSpotUsdPerOz =
    current.goldSpotUsdPerOz && !current.goldSpotUsdPerOz.isManual ? current.goldSpotUsdPerOz : null;
  let petrolPkr = current.petrolPkr && !current.petrolPkr.isManual ? current.petrolPkr : null;
  let dieselPkr =
    current.dieselPkr && !current.dieselPkr.isManual ? current.dieselPkr : cachedDiesel.entry;
  let dieselCheck = current.dieselCheck ?? cachedDiesel.meta;

  const doDieselCheck = Boolean(
    options?.forceDiesel || shouldCheckDieselRate(dieselCheck, Boolean(dieselPkr))
  );

  const [fxResult, goldResult, petrolResult, dieselResult] = await Promise.allSettled([
    fetchMultiCurrencyFx(),
    fetchGoldSpotUsdPerOz(),
    fetchPakistanPetrolPkr(),
    doDieselCheck ? fetchPakistanDieselPkr(dieselPkr, dieselCheck) : Promise.resolve(null),
  ]);

  if (fxResult.status === 'fulfilled') {
    usdToPkr = fxResult.value.usdToPkr;
    fxRatesByCode = fxResult.value.fxRatesByCode;
    fxMeta = fxResult.value.usdToPkr;
    cached.usdToPkr = usdToPkr;
    cached.fxRatesByCode = fxRatesByCode;
    cached.fxMeta = fxMeta;
  } else {
    if (usdToPkr) usdToPkr = { ...usdToPkr, isStale: true };
    if (fxMeta) fxMeta = { ...fxMeta, isStale: true };
    errors.push('Exchange rate refresh failed — showing last cached rate.');
  }

  if (goldResult.status === 'fulfilled') {
    goldSpotUsdPerOz = goldResult.value;
    cached.goldSpotUsdPerOz = goldSpotUsdPerOz;
  } else {
    if (goldSpotUsdPerOz) {
      goldSpotUsdPerOz = { ...goldSpotUsdPerOz, isStale: true };
    }
    errors.push('Gold spot price refresh failed — showing last cached rate.');
  }

  if (petrolResult.status === 'fulfilled') {
    petrolPkr = petrolResult.value;
    cached.petrolPkr = petrolPkr;
  } else {
    if (petrolPkr) {
      petrolPkr = { ...petrolPkr, isStale: true };
    }
    errors.push('Pakistan petrol price refresh failed — showing last cached rate.');
  }

  if (dieselResult.status === 'fulfilled' && dieselResult.value) {
    dieselPkr = dieselResult.value.entry;
    dieselCheck = dieselResult.value.meta;
    if (dieselResult.value.error) {
      errors.push(dieselResult.value.error);
    }
  } else if (dieselResult.status === 'rejected') {
    if (dieselPkr) dieselPkr = { ...dieselPkr, isStale: true };
    errors.push('Diesel rate check failed — preserving last verified record.');
  }

  writeJson(CACHE_KEY, cached);

  return {
    ...current,
    usdToPkr,
    fxRatesByCode,
    fxMeta,
    goldSpotUsdPerOz,
    petrolPkr,
    dieselPkr,
    dieselCheck,
    manualGold24kPerTolaPkr: null,
    manualGold24kPerGramUsd: null,
    manualPetrolByCity: {},
    loading: false,
    error: errors.length > 0 ? errors.join(' ') : null,
  };
}

export function getUsdToCurrencyRate(rates: RatesState, currency: string): number {
  if (currency === 'USD') return 1;
  const fromMap = rates.fxRatesByCode?.[currency];
  if (typeof fromMap === 'number' && Number.isFinite(fromMap) && fromMap > 0) return fromMap;
  if (currency === 'PKR' && rates.usdToPkr?.value) return rates.usdToPkr.value;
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
