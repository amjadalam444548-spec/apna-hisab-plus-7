import type { Language, RateEntry, RatesState } from '../types';

const CACHE_KEY = 'ahp_rates_cache_v3';
const LAST_FETCH_KEY = 'ahp_rates_last_attempt_v1';

/** Minimum cooldown between non-forced automatic API refreshes (prevents excessive requests). */
export const AUTO_REFRESH_COOLDOWN_MS = 60 * 1000;

/** Scheduled background refresh interval (15 minutes maximum while tab is visible). */
export const SCHEDULED_REFRESH_INTERVAL_MS = 15 * 60 * 1000;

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

export function loadInitialRatesState(): RatesState {
  const cached = readJson<CachedRates>(CACHE_KEY, {
    usdToPkr: null,
    fxRatesByCode: {},
    fxMeta: null,
    goldSpotUsdPerOz: null,
    petrolPkr: null,
  });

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

export async function refreshLiveRates(current: RatesState): Promise<RatesState> {
  setLastAttemptTime(Date.now());

  const cached = readJson<CachedRates>(CACHE_KEY, {
    usdToPkr: current.usdToPkr,
    fxRatesByCode: current.fxRatesByCode,
    fxMeta: current.fxMeta,
    goldSpotUsdPerOz: current.goldSpotUsdPerOz,
    petrolPkr: current.petrolPkr,
  });

  const errors: string[] = [];
  let usdToPkr = current.usdToPkr && !current.usdToPkr.isManual ? current.usdToPkr : null;
  let fxRatesByCode: Record<string, number> = { ...(current.fxRatesByCode ?? {}) };
  let fxMeta = current.fxMeta && !current.fxMeta.isManual ? current.fxMeta : usdToPkr;
  let goldSpotUsdPerOz =
    current.goldSpotUsdPerOz && !current.goldSpotUsdPerOz.isManual ? current.goldSpotUsdPerOz : null;
  let petrolPkr = current.petrolPkr && !current.petrolPkr.isManual ? current.petrolPkr : null;

  const [fxResult, goldResult, petrolResult] = await Promise.allSettled([
    fetchMultiCurrencyFx(),
    fetchGoldSpotUsdPerOz(),
    fetchPakistanPetrolPkr(),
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

  writeJson(CACHE_KEY, cached);

  return {
    ...current,
    usdToPkr,
    fxRatesByCode,
    fxMeta,
    goldSpotUsdPerOz,
    petrolPkr,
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
