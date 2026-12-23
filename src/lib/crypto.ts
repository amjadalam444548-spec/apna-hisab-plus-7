/**
 * CoinGecko Free API client with localStorage caching, 15-minute refresh interval,
 * offline fallback, and zero fabricated live prices or historical chart values.
 */

export const CRYPTO_REFRESH_INTERVAL_MS = 15 * 60 * 1000;
export const CRYPTO_COOLDOWN_MS = 60 * 1000;

const CRYPTO_CACHE_KEY = 'ahp_crypto_rates_cache_v1';
const CRYPTO_CHART_CACHE_KEY = 'ahp_crypto_usdt_pkr_7d_v1';
const CRYPTO_LAST_ATTEMPT_KEY = 'ahp_crypto_last_attempt_v1';
const CRYPTO_HOLDINGS_KEY = 'ahp_crypto_holdings_v1';

export type CryptoSymbol = 'BTC' | 'ETH' | 'USDT';

export interface CryptoQuote {
  symbol: CryptoSymbol;
  id: 'bitcoin' | 'ethereum' | 'tether';
  name: string;
  priceUsd: number;
  pricePkr: number;
  change24hUsd: number;
  change24hPkr: number;
}

export interface CryptoRatesState {
  quotes: Record<CryptoSymbol, CryptoQuote> | null;
  fetchedAt: number;
  sourceName: string;
  isStale: boolean;
  error: string | null;
  loading: boolean;
}

export interface CryptoChartPoint {
  timestamp: number;
  dateLabel: string;
  pricePkr: number;
}

export interface CryptoChartState {
  points: CryptoChartPoint[];
  fetchedAt: number;
  sourceName: string;
  isStale: boolean;
  error: string | null;
  loading: boolean;
}

export interface CryptoHoldings {
  BTC: number;
  ETH: number;
  USDT: number;
}

export const DEFAULT_HOLDINGS: CryptoHoldings = {
  BTC: 0,
  ETH: 0,
  USDT: 0,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export function loadCryptoHoldings(): CryptoHoldings {
  const raw = readStorage<Partial<CryptoHoldings>>(CRYPTO_HOLDINGS_KEY, DEFAULT_HOLDINGS);
  return {
    BTC: Number.isFinite(Number(raw.BTC)) && Number(raw.BTC) >= 0 ? Number(raw.BTC) : 0,
    ETH: Number.isFinite(Number(raw.ETH)) && Number(raw.ETH) >= 0 ? Number(raw.ETH) : 0,
    USDT: Number.isFinite(Number(raw.USDT)) && Number(raw.USDT) >= 0 ? Number(raw.USDT) : 0,
  };
}

export function saveCryptoHoldings(holdings: CryptoHoldings): void {
  writeStorage(CRYPTO_HOLDINGS_KEY, {
    BTC: Math.max(0, Number(holdings.BTC) || 0),
    ETH: Math.max(0, Number(holdings.ETH) || 0),
    USDT: Math.max(0, Number(holdings.USDT) || 0),
  });
}

export function loadCachedCryptoRates(): CryptoRatesState {
  const cached = readStorage<{
    quotes?: Record<CryptoSymbol, CryptoQuote>;
    fetchedAt?: number;
    sourceName?: string;
  }>(CRYPTO_CACHE_KEY, {});
  return {
    quotes: cached.quotes ?? null,
    fetchedAt: cached.fetchedAt ?? 0,
    sourceName: cached.sourceName ?? 'CoinGecko Free API (Market Aggregate)',
    isStale: cached.fetchedAt ? Date.now() - cached.fetchedAt > CRYPTO_REFRESH_INTERVAL_MS : false,
    error: null,
    loading: false,
  };
}

export function loadCachedCryptoChart(): CryptoChartState {
  const cached = readStorage<{
    points?: CryptoChartPoint[];
    fetchedAt?: number;
    sourceName?: string;
  }>(CRYPTO_CHART_CACHE_KEY, {});
  return {
    points: Array.isArray(cached.points) ? cached.points : [],
    fetchedAt: cached.fetchedAt ?? 0,
    sourceName: cached.sourceName ?? 'CoinGecko Free API (7D Historical)',
    isStale: cached.fetchedAt ? Date.now() - cached.fetchedAt > CRYPTO_REFRESH_INTERVAL_MS : false,
    error: null,
    loading: false,
  };
}

export function shouldRefreshCrypto(force = false): boolean {
  if (force) return true;
  try {
    if (typeof localStorage === 'undefined') return true;
    const last = Number(localStorage.getItem(CRYPTO_LAST_ATTEMPT_KEY) ?? 0);
    if (!Number.isFinite(last) || last <= 0) return true;
    return Date.now() - last >= CRYPTO_REFRESH_INTERVAL_MS;
  } catch {
    return true;
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<unknown> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export async function fetchCryptoRates(force = false): Promise<CryptoRatesState> {
  const cached = loadCachedCryptoRates();
  if (!shouldRefreshCrypto(force) && cached.quotes) {
    return { ...cached, loading: false };
  }

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CRYPTO_LAST_ATTEMPT_KEY, String(Date.now()));
    }
  } catch {
    // Ignore
  }

  try {
    const data = (await fetchJsonWithTimeout(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=usd,pkr&include_24hr_change=true'
    )) as Record<
      string,
      { usd?: number; pkr?: number; usd_24h_change?: number; pkr_24h_change?: number }
    >;

    const btc = data?.bitcoin;
    const eth = data?.ethereum;
    const usdt = data?.tether;

    if (
      !btc || !eth || !usdt ||
      !Number.isFinite(Number(btc.usd)) || !Number.isFinite(Number(btc.pkr)) ||
      !Number.isFinite(Number(eth.usd)) || !Number.isFinite(Number(eth.pkr)) ||
      !Number.isFinite(Number(usdt.usd)) || !Number.isFinite(Number(usdt.pkr))
    ) {
      throw new Error('Incomplete CoinGecko response.');
    }

    const quotes: Record<CryptoSymbol, CryptoQuote> = {
      BTC: {
        symbol: 'BTC',
        id: 'bitcoin',
        name: 'Bitcoin',
        priceUsd: Number(btc.usd),
        pricePkr: Number(btc.pkr),
        change24hUsd: Number(btc.usd_24h_change) || 0,
        change24hPkr: Number(btc.pkr_24h_change) || 0,
      },
      ETH: {
        symbol: 'ETH',
        id: 'ethereum',
        name: 'Ethereum',
        priceUsd: Number(eth.usd),
        pricePkr: Number(eth.pkr),
        change24hUsd: Number(eth.usd_24h_change) || 0,
        change24hPkr: Number(eth.pkr_24h_change) || 0,
      },
      USDT: {
        symbol: 'USDT',
        id: 'tether',
        name: 'Tether',
        priceUsd: Number(usdt.usd),
        pricePkr: Number(usdt.pkr),
        change24hUsd: Number(usdt.usd_24h_change) || 0,
        change24hPkr: Number(usdt.pkr_24h_change) || 0,
      },
    };

    const fetchedAt = Date.now();
    const sourceName = 'CoinGecko Free API (Market Aggregate Estimate)';
    writeStorage(CRYPTO_CACHE_KEY, { quotes, fetchedAt, sourceName });
    return {
      quotes,
      fetchedAt,
      sourceName,
      isStale: false,
      error: null,
      loading: false,
    };
  } catch {
    return {
      ...cached,
      isStale: Boolean(cached.quotes),
      error: cached.quotes
        ? 'Live crypto API unavailable — showing last saved rate.'
        : 'Unable to fetch live crypto prices from CoinGecko right now.',
      loading: false,
    };
  }
}

export async function fetchUsdtPkrChart7d(force = false): Promise<CryptoChartState> {
  const cached = loadCachedCryptoChart();
  if (!force && cached.points.length > 0 && Date.now() - cached.fetchedAt < CRYPTO_REFRESH_INTERVAL_MS) {
    return { ...cached, loading: false };
  }

  try {
    const data = (await fetchJsonWithTimeout(
      'https://api.coingecko.com/api/v3/coins/tether/market_chart?vs_currency=pkr&days=7'
    )) as { prices?: Array<[number, number]> };

    const rawPrices = Array.isArray(data?.prices) ? data.prices : [];
    if (rawPrices.length < 2) {
      throw new Error('Insufficient 7-day chart points.');
    }

    // Downsample cleanly to ~28 evenly spaced points (approx 4 per day) for readable chart
    const step = Math.max(1, Math.floor(rawPrices.length / 28));
    const points: CryptoChartPoint[] = [];
    for (let i = 0; i < rawPrices.length; i += step) {
      const [ts, val] = rawPrices[i];
      if (!Number.isFinite(ts) || !Number.isFinite(val) || val <= 0) continue;
      const d = new Date(ts);
      points.push({
        timestamp: ts,
        dateLabel: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        pricePkr: val,
      });
    }
    const last = rawPrices[rawPrices.length - 1];
    if (last && points[points.length - 1]?.timestamp !== last[0] && Number.isFinite(last[1])) {
      points.push({
        timestamp: last[0],
        dateLabel: new Date(last[0]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        pricePkr: last[1],
      });
    }

    const fetchedAt = Date.now();
    const sourceName = 'CoinGecko Free API (7-Day Market History)';
    writeStorage(CRYPTO_CHART_CACHE_KEY, { points, fetchedAt, sourceName });
    return {
      points,
      fetchedAt,
      sourceName,
      isStale: false,
      error: null,
      loading: false,
    };
  } catch {
    return {
      ...cached,
      isStale: cached.points.length > 0,
      error:
        cached.points.length > 0
          ? 'Live chart refresh failed — showing last cached 7-day history.'
          : 'Unable to load 7-day historical PKR/USDT chart from CoinGecko.',
      loading: false,
    };
  }
}

export function convertCryptoAmount(
  amount: number,
  from: CryptoSymbol,
  to: 'PKR' | 'USD',
  quotes: Record<CryptoSymbol, CryptoQuote> | null
): { result: number; unitRate: number } {
  const safeAmt = Number.isFinite(amount) && amount > 0 ? amount : 0;
  const quote = quotes?.[from];
  if (!quote) return { result: 0, unitRate: 0 };
  const unitRate = to === 'PKR' ? quote.pricePkr : quote.priceUsd;
  return {
    result: safeAmt * unitRate,
    unitRate,
  };
}
