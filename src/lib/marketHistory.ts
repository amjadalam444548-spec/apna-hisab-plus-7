import type { PriceAssetKey, PriceHistoryRecord } from '../types';
import { getTodayISO, TOLA_TO_GRAMS, TROY_OUNCE_TO_GRAMS } from './accounting';
import { dbApi } from './db';

export type RangePreset = '7d' | '15d' | '30d' | 'custom';
export type MarketPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type TrendDirection = 'up' | 'down' | 'stable' | 'none';

export interface PeriodComparison {
  period: MarketPeriod;
  labelEn: string;
  labelUr: string;
  available: boolean;
  diff: number | null;
  pct: number | null;
  direction: TrendDirection;
  fromDate: string | null;
  toDate: string | null;
  recordCount: number;
}

export interface DailyReportRow {
  rec: PriceHistoryRecord;
  prevPrice: number | null;
  diff: number | null;
  pct: number | null;
  direction: 'up' | 'down' | 'stable';
}

export interface PriceReportStats {
  count: number;
  latest: PriceHistoryRecord | null;
  previous: PriceHistoryRecord | null;
  dailyDiff: number | null;
  dailyPct: number | null;
  direction: 'up' | 'down' | 'unchanged' | 'none';
  highest: PriceHistoryRecord | null;
  lowest: PriceHistoryRecord | null;
  average: number | null;
  first: PriceHistoryRecord | null;
  last: PriceHistoryRecord | null;
  periodDiff: number | null;
  periodPct: number | null;
}

function addDaysISO(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

export function getLastNDatesISO(days: number, endIso: string = getTodayISO()): string[] {
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    out.push(addDaysISO(endIso, -i));
  }
  return out;
}

/**
 * Compute daily movement + range statistics strictly from actual stored records.
 * Never fabricates missing prices.
 */
export function computePriceReportStats(records: PriceHistoryRecord[]): PriceReportStats {
  const sorted = [...records]
    .filter((r) => Number.isFinite(r.price) && r.price > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (sorted.length === 0) {
    return {
      count: 0,
      latest: null,
      previous: null,
      dailyDiff: null,
      dailyPct: null,
      direction: 'none',
      highest: null,
      lowest: null,
      average: null,
      first: null,
      last: null,
      periodDiff: null,
      periodPct: null,
    };
  }

  const latest = sorted[sorted.length - 1];
  const previous = sorted.length >= 2 ? sorted[sorted.length - 2] : null;

  let dailyDiff: number | null = null;
  let dailyPct: number | null = null;
  let direction: 'up' | 'down' | 'unchanged' | 'none' = 'none';

  if (previous) {
    dailyDiff = latest.price - previous.price;
    dailyPct = previous.price > 0 ? (dailyDiff / previous.price) * 100 : null;
    if (Math.abs(dailyDiff) < 0.0001) direction = 'unchanged';
    else direction = dailyDiff > 0 ? 'up' : 'down';
  }

  let highest = sorted[0];
  let lowest = sorted[0];
  let sum = 0;
  for (const r of sorted) {
    if (r.price > highest.price) highest = r;
    if (r.price < lowest.price) lowest = r;
    sum += r.price;
  }

  const first = sorted[0];
  const last = latest;
  const periodDiff = last.price - first.price;
  const periodPct = first.price > 0 ? (periodDiff / first.price) * 100 : null;

  return {
    count: sorted.length,
    latest,
    previous,
    dailyDiff,
    dailyPct,
    direction,
    highest,
    lowest,
    average: sum / sorted.length,
    first,
    last,
    periodDiff,
    periodPct,
  };
}

export function filterRecordsByRange(
  records: PriceHistoryRecord[],
  preset: RangePreset,
  customStart?: string,
  customEnd?: string,
  todayIso: string = getTodayISO()
): PriceHistoryRecord[] {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  if (preset === 'custom') {
    return sorted.filter((r) => {
      if (customStart && r.date < customStart) return false;
      if (customEnd && r.date > customEnd) return false;
      return true;
    });
  }
  const days = preset === '7d' ? 7 : preset === '15d' ? 15 : 30;
  const startIso = addDaysISO(todayIso, -(days - 1));
  return sorted.filter((r) => r.date >= startIso && r.date <= todayIso);
}

/**
 * Filter real stored market records for Daily / Weekly / Monthly / Yearly dashboard tabs.
 * Never fabricates or interpolates missing dates.
 */
export function filterRecordsByMarketPeriod(
  records: PriceHistoryRecord[],
  period: MarketPeriod,
  todayIso: string = getTodayISO()
): PriceHistoryRecord[] {
  const sorted = [...records]
    .filter((r) => Number.isFinite(r.price) && r.price > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (period === 'daily') {
    return sorted.slice(-2);
  }
  const days = period === 'weekly' ? 7 : period === 'monthly' ? 30 : 365;
  const startIso = addDaysISO(todayIso, -(days - 1));
  return sorted.filter((r) => r.date >= startIso && r.date <= todayIso);
}

function toTrendDirection(diff: number): 'up' | 'down' | 'stable' {
  if (Math.abs(diff) < 0.0001) return 'stable';
  return diff > 0 ? 'up' : 'down';
}

/**
 * Compute real Daily, Weekly, Monthly, and Yearly comparison snapshots
 * strictly from stored historical records.
 */
export function computePeriodComparisons(
  records: PriceHistoryRecord[],
  todayIso: string = getTodayISO()
): Record<MarketPeriod, PeriodComparison> {
  const meta: { period: MarketPeriod; labelEn: string; labelUr: string }[] = [
    { period: 'daily', labelEn: 'Daily', labelUr: 'روزانہ' },
    { period: 'weekly', labelEn: 'Weekly', labelUr: 'ہفتہ وار' },
    { period: 'monthly', labelEn: 'Monthly', labelUr: 'ماہانہ' },
    { period: 'yearly', labelEn: 'Yearly', labelUr: 'سالانہ' },
  ];

  const out = {} as Record<MarketPeriod, PeriodComparison>;
  for (const item of meta) {
    const subset = filterRecordsByMarketPeriod(records, item.period, todayIso);
    if (subset.length < 2) {
      out[item.period] = {
        ...item,
        available: false,
        diff: null,
        pct: null,
        direction: 'none',
        fromDate: subset[0]?.date ?? null,
        toDate: subset[subset.length - 1]?.date ?? null,
        recordCount: subset.length,
      };
      continue;
    }
    const first = subset[0];
    const last = subset[subset.length - 1];
    const diff = last.price - first.price;
    const pct = first.price > 0 ? (diff / first.price) * 100 : null;
    out[item.period] = {
      ...item,
      available: true,
      diff,
      pct,
      direction: toTrendDirection(diff),
      fromDate: first.date,
      toDate: last.date,
      recordCount: subset.length,
    };
  }
  return out;
}

/**
 * Build chronological Daily Report rows (newest first), computing each row's difference,
 * percentage change, and UP / DOWN / STABLE status strictly against the preceding real record.
 */
export function buildDailyReportRows(
  allRecords: PriceHistoryRecord[],
  visibleRecords: PriceHistoryRecord[]
): DailyReportRow[] {
  const fullSorted = [...allRecords]
    .filter((r) => Number.isFinite(r.price) && r.price > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const prevByDate = new Map<string, number | null>();
  for (let i = 0; i < fullSorted.length; i++) {
    prevByDate.set(fullSorted[i].date, i > 0 ? fullSorted[i - 1].price : null);
  }

  return [...visibleRecords]
    .filter((r) => Number.isFinite(r.price) && r.price > 0)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((rec) => {
      const prevPrice = prevByDate.get(rec.date) ?? null;
      if (prevPrice === null) {
        return { rec, prevPrice: null, diff: null, pct: null, direction: 'stable' as const };
      }
      const diff = rec.price - prevPrice;
      const pct = prevPrice > 0 ? (diff / prevPrice) * 100 : null;
      return { rec, prevPrice, diff, pct, direction: toTrendDirection(diff) };
    });
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 7000): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

async function runBatched<T>(items: T[], batchSize: number, fn: (item: T) => Promise<void>) {
  for (let i = 0; i < items.length; i += batchSize) {
    const chunk = items.slice(i, i + batchSize);
    await Promise.allSettled(chunk.map(fn));
  }
}

/**
 * Incrementally backfill up to 30 real historical daily USD/PKR rates from jsDelivr Currency API.
 * Skips dates already present in LocalStorage so repeat visits are instant.
 */
export async function syncUsdPkrHistory30d(
  livePrice?: { value: number; date?: string; sourceName: string }
): Promise<{ records: PriceHistoryRecord[]; error: string | null }> {
  const existing = await dbApi.getPriceHistory('usd_pkr');
  const existingDates = new Set(existing.map((r) => r.date));
  const targetDates = getLastNDatesISO(30);
  const missingDates = targetDates.filter((d) => !existingDates.has(d));
  const fetched: PriceHistoryRecord[] = [];
  let failedCount = 0;

  // Fetch missing dates in small parallel batches
  if (missingDates.length > 0) {
    await runBatched(missingDates, 6, async (dateStr) => {
      try {
        const data = (await fetchJsonWithTimeout(
          `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${dateStr}/v1/currencies/usd.min.json`
        )) as { date?: string; usd?: { pkr?: number } };
        const pkr = Number(data?.usd?.pkr);
        if (Number.isFinite(pkr) && pkr > 0) {
          fetched.push({
            id: `usd_pkr:${dateStr}`,
            asset: 'usd_pkr',
            date: dateStr,
            price: pkr,
            sourceName: 'Fawazahmed0 Currency API (Mid-Market)',
            fetchedAt: Date.now(),
            isLive: true,
          });
        }
      } catch {
        failedCount += 1;
      }
    });
  }

  // Always save today's live snapshot if available
  if (livePrice && Number.isFinite(livePrice.value) && livePrice.value > 0) {
    const todayIso = getTodayISO();
    fetched.push({
      id: `usd_pkr:${todayIso}`,
      asset: 'usd_pkr',
      date: todayIso,
      price: livePrice.value,
      sourceName: livePrice.sourceName,
      fetchedAt: Date.now(),
      isLive: true,
    });
  }

  if (fetched.length > 0) {
    await dbApi.savePriceHistoryBatch(fetched);
  }

  const updated = await dbApi.getPriceHistory('usd_pkr');
  const error =
    fetched.length === 0 && failedCount > 0 && updated.length < 2
      ? 'Could not retrieve historical USD/PKR rates. Previously stored records are preserved.'
      : null;
  return { records: updated, error };
}

/**
 * Incrementally backfill up to 30 real historical daily Gold (XAU) prices from jsDelivr Currency API.
 * Converts troy ounce spot to PKR per Tola and USD per Gram accurately.
 */
export async function syncGoldHistory30d(
  asset: 'gold_pkr_tola' | 'gold_usd_gram',
  livePrice?: { value: number; sourceName: string }
): Promise<{ records: PriceHistoryRecord[]; error: string | null }> {
  const existing = await dbApi.getPriceHistory(asset);
  const existingDates = new Set(existing.map((r) => r.date));
  const targetDates = getLastNDatesISO(30);
  const missingDates = targetDates.filter((d) => !existingDates.has(d));
  const fetched: PriceHistoryRecord[] = [];
  let failedCount = 0;

  if (missingDates.length > 0) {
    await runBatched(missingDates, 6, async (dateStr) => {
      try {
        const data = (await fetchJsonWithTimeout(
          `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${dateStr}/v1/currencies/xau.min.json`
        )) as { date?: string; xau?: { pkr?: number; usd?: number } };
        const val =
          asset === 'gold_pkr_tola'
            ? (Number(data?.xau?.pkr) / TROY_OUNCE_TO_GRAMS) * TOLA_TO_GRAMS
            : Number(data?.xau?.usd) / TROY_OUNCE_TO_GRAMS;
        if (Number.isFinite(val) && val > 0) {
          fetched.push({
            id: `${asset}:${dateStr}`,
            asset,
            date: dateStr,
            price: val,
            sourceName: 'Fawazahmed0 Metals Reference (Intl. Spot XAU)',
            fetchedAt: Date.now(),
            isLive: true,
          });
        }
      } catch {
        failedCount += 1;
      }
    });
  }

  if (livePrice && Number.isFinite(livePrice.value) && livePrice.value > 0) {
    const todayIso = getTodayISO();
    fetched.push({
      id: `${asset}:${todayIso}`,
      asset,
      date: todayIso,
      price: livePrice.value,
      sourceName: livePrice.sourceName,
      fetchedAt: Date.now(),
      isLive: true,
    });
  }

  if (fetched.length > 0) {
    await dbApi.savePriceHistoryBatch(fetched);
  }

  const updated = await dbApi.getPriceHistory(asset);
  const error =
    fetched.length === 0 && failedCount > 0 && updated.length < 2
      ? 'Could not retrieve historical gold spot prices. Previously stored records are preserved.'
      : null;
  return { records: updated, error };
}

interface OgraRow {
  effectiveDate?: string;
  product?: string;
  pricePkr?: number;
  unit?: string;
  source?: string;
  downloadId?: string | number;
}

/**
 * Sync real official Pakistan Petrol (Motor Spirit) price history from OilPrices.pk
 * (OGRA notifications), falling back to the open GitHub dataset mirror.
 * Deduplicates strictly by `effectiveDate` and never invents missing dates.
 */
export async function syncPakistanPetrolHistory(
  livePetrol?: { value: number; effectiveDate?: string; sourceName: string }
): Promise<{ records: PriceHistoryRecord[]; error: string | null }> {
  let rows: OgraRow[] = [];
  let sourceLabel = 'OilPrices.pk (Official OGRA Notification)';
  let fetchError: string | null = null;

  const year = new Date().getFullYear();

  try {
    const primary = await fetchJsonWithTimeout(
      `https://oilprices.pk/api/price-history?product=Petrol&year=${year}&limit=365`
    );
    if (Array.isArray(primary) && primary.length > 0) {
      rows = primary as OgraRow[];
    }
  } catch {
    fetchError = 'Primary OGRA history endpoint unavailable.';
  }

  if (rows.length === 0) {
    try {
      const mirror = await fetchJsonWithTimeout(
        'https://raw.githubusercontent.com/quantanow/pakistan-fuel-prices/main/data/prices.json',
        9000
      );
      if (Array.isArray(mirror)) {
        rows = mirror as OgraRow[];
        sourceLabel = 'Pakistan Fuel Prices Dataset (OGRA Mirror)';
        fetchError = null;
      }
    } catch {
      fetchError = 'Could not retrieve Pakistan petrol history. Previously stored records are preserved.';
    }
  }

  // Deduplicate by effectiveDate (only keep valid Motor Spirit / Petrol litre rows — exclude LPG)
  const byDate = new Map<string, PriceHistoryRecord>();
  for (const row of rows) {
    const product = String(row?.product ?? '').toLowerCase();
    const unit = String(row?.unit ?? '').toLowerCase();
    if (
      product.includes('lpg') ||
      product.includes('petroleum gas') ||
      product.includes('diesel') ||
      product.includes('kerosene')
    ) {
      continue;
    }
    if (unit && unit !== 'litre' && unit !== 'liter') continue;
    if (!product.includes('motor spirit') && !/\bpetrol\b/.test(product)) continue;
    const date = String(row?.effectiveDate ?? '').slice(0, 10);
    const price = Number(row?.pricePkr);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(price) || price <= 0) continue;
    byDate.set(date, {
      id: `petrol_pkr:${date}`,
      asset: 'petrol_pkr',
      date,
      price,
      sourceName: sourceLabel,
      fetchedAt: Date.now(),
      isLive: true,
    });
  }

  // Merge latest live snapshot if present
  if (livePetrol && Number.isFinite(livePetrol.value) && livePetrol.value > 0) {
    const eff =
      livePetrol.effectiveDate && /^\d{4}-\d{2}-\d{2}$/.test(livePetrol.effectiveDate)
        ? livePetrol.effectiveDate
        : getTodayISO();
    byDate.set(eff, {
      id: `petrol_pkr:${eff}`,
      asset: 'petrol_pkr',
      date: eff,
      price: livePetrol.value,
      sourceName: livePetrol.sourceName,
      fetchedAt: Date.now(),
      isLive: true,
    });
  }

  // Keep most recent 90 official entries to support 7/15/30d and custom ranges cleanly
  const toSave = Array.from(byDate.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-90);

  if (toSave.length > 0) {
    await dbApi.savePriceHistoryBatch(toSave);
  }

  const updated = await dbApi.getPriceHistory('petrol_pkr');
  return { records: updated, error: updated.length === 0 ? fetchError : null };
}

function buildDieselRecordsFromRows(
  rows: OgraRow[],
  sourceLabel: string
): Map<string, PriceHistoryRecord> {
  const byDate = new Map<string, PriceHistoryRecord>();
  for (const row of rows) {
    const product = String(row?.product ?? '').toLowerCase();
    const unit = String(row?.unit ?? '').toLowerCase();
    if (
      product.includes('lpg') ||
      product.includes('petroleum gas') ||
      product.includes('kerosene') ||
      product.includes('petrol') ||
      product.includes('motor spirit') ||
      product.includes('light diesel') ||
      product.includes('ldo')
    ) {
      continue;
    }
    if (unit && unit !== 'litre' && unit !== 'liter') continue;
    if (!product.includes('high speed diesel') && !/\bdiesel\b/.test(product)) continue;

    const date = String(row?.effectiveDate ?? '').slice(0, 10);
    const price = Number(row?.pricePkr);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(price) || price <= 0) continue;

    const rawId = row?.downloadId !== undefined && row?.downloadId !== null ? String(row.downloadId).trim() : '';
    const notificationId = /^[A-Za-z0-9_-]{1,24}$/.test(rawId) ? rawId : undefined;
    const sourceUrl = notificationId
      ? `https://www.ogra.org.pk/download/${encodeURIComponent(notificationId)}`
      : undefined;

    byDate.set(date, {
      id: `diesel_pkr:${date}`,
      asset: 'diesel_pkr',
      date,
      price: Number(price.toFixed(2)),
      sourceName: sourceLabel,
      sourceUrl,
      notificationId,
      fetchedAt: Date.now(),
      isLive: true,
    });
  }
  return byDate;
}

/**
 * Sync real official Pakistan High Speed Diesel (HSD) price history from OilPrices.pk
 * cross-checked against the quantanow GitHub mirror.
 * Deduplicates strictly by `effectiveDate`, retains OGRA `downloadId` links,
 * preserves historical records, and never invents missing dates.
 */
export async function syncPakistanDieselHistory(liveDiesel?: {
  value: number;
  effectiveDate?: string;
  sourceName: string;
  notificationId?: string;
  sourceUrl?: string;
}): Promise<{ records: PriceHistoryRecord[]; error: string | null }> {
  const year = new Date().getFullYear();

  const [primaryRes, mirrorRes] = await Promise.allSettled([
    fetchJsonWithTimeout(`https://oilprices.pk/api/price-history?product=Diesel&year=${year}&limit=500`),
    fetchJsonWithTimeout(
      'https://raw.githubusercontent.com/quantanow/pakistan-fuel-prices/main/data/prices.json',
      10000
    ),
  ]);

  let primaryRows: OgraRow[] =
    primaryRes.status === 'fulfilled' && Array.isArray(primaryRes.value)
      ? (primaryRes.value as OgraRow[])
      : [];

  // Fallback to unfiltered latest history if current-year filter returns empty
  if (primaryRows.length === 0) {
    try {
      const broader = await fetchJsonWithTimeout('https://oilprices.pk/api/price-history?product=Diesel&limit=500');
      if (Array.isArray(broader)) primaryRows = broader as OgraRow[];
    } catch {
      // Keep empty primaryRows
    }
  }

  const mirrorRows: OgraRow[] =
    mirrorRes.status === 'fulfilled' && Array.isArray(mirrorRes.value)
      ? (mirrorRes.value as OgraRow[])
      : [];

  const primaryMap = buildDieselRecordsFromRows(primaryRows, 'OilPrices.pk (Parsed OGRA PDF)');
  const mirrorMap = buildDieselRecordsFromRows(mirrorRows, 'quantanow GitHub Mirror (Parsed OGRA PDF)');

  const byDate = new Map<string, PriceHistoryRecord>();

  // Preserve previously cached records first (never silently lose history)
  const existing = await dbApi.getPriceHistory('diesel_pkr');
  for (const rec of existing) {
    byDate.set(rec.date, rec);
  }

  const allDates = new Set<string>([...primaryMap.keys(), ...mirrorMap.keys()]);
  let fetchError: string | null = null;
  if (allDates.size === 0 && existing.length === 0) {
    fetchError = 'Could not retrieve Pakistan diesel history from either mirror. No rates were invented.';
  }

  for (const date of allDates) {
    const p = primaryMap.get(date);
    const m = mirrorMap.get(date);
    if (p && m) {
      if (Math.abs(p.price - m.price) <= 0.01) {
        const notificationId = p.notificationId || m.notificationId;
        byDate.set(date, {
          ...p,
          sourceName: 'OilPrices.pk + GitHub Mirror (Parsed OGRA PDF)',
          notificationId,
          sourceUrl: notificationId
            ? `https://www.ogra.org.pk/download/${encodeURIComponent(notificationId)}`
            : p.sourceUrl ?? m.sourceUrl,
        });
      }
      // If both sources disagree for a date, do not overwrite an existing verified entry silently
    } else if (!byDate.has(date)) {
      const only = p ?? m;
      if (only) byDate.set(date, only);
    }
  }

  if (liveDiesel && Number.isFinite(liveDiesel.value) && liveDiesel.value > 0) {
    const eff =
      liveDiesel.effectiveDate && /^\d{4}-\d{2}-\d{2}$/.test(liveDiesel.effectiveDate)
        ? liveDiesel.effectiveDate
        : '';
    if (eff) {
      byDate.set(eff, {
        id: `diesel_pkr:${eff}`,
        asset: 'diesel_pkr',
        date: eff,
        price: Number(liveDiesel.value.toFixed(2)),
        sourceName: liveDiesel.sourceName,
        notificationId: liveDiesel.notificationId,
        sourceUrl: liveDiesel.sourceUrl,
        fetchedAt: Date.now(),
        isLive: true,
      });
    }
  }

  // Keep up to 120 real official notification records (deduplicated strictly by effectiveDate)
  const toSave = Array.from(byDate.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-120);

  if (toSave.length > 0) {
    await dbApi.savePriceHistoryBatch(toSave);
  }

  const updated = await dbApi.getPriceHistory('diesel_pkr');
  return { records: updated, error: updated.length === 0 ? fetchError : null };
}

export async function loadCachedPriceHistory(asset: PriceAssetKey): Promise<PriceHistoryRecord[]> {
  return dbApi.getPriceHistory(asset);
}
