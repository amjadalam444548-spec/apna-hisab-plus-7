import type { PriceAssetKey, PriceHistoryRecord } from '../../core/types/types';
import { TOLA_TO_GRAMS, TROY_OUNCE_TO_GRAMS } from '../calculations/accounting';
import { dbApi } from './db';

export type RangePreset = '7d' | '15d' | '30d' | 'custom';
export type MarketPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type TrendDirection = 'up' | 'down' | 'stable' | 'none';

export type SourceClassification =
  | 'official'
  | 'private_mirror'
  | 'international_spot'
  | 'mid_market'
  | 'open_market_buy'
  | 'open_market_sell'
  | 'derived'
  | 'estimate'
  | 'unclassified'
  | 'unavailable';

export type GoldSeriesType =
  | 'local_sarafa_mirror'
  | 'local_karachi_board'
  | 'international_xau_spot'
  | 'derived_karat'
  | 'unclassified';

export type CurrencySeriesType =
  | 'sbp_interbank_mirror'
  | 'open_market_buy'
  | 'open_market_sell'
  | 'international_mid_market'
  | 'unclassified';

export interface PartitionedGoldHistory {
  localSarafaMirror: PriceHistoryRecord[];
  localKarachiBoard: PriceHistoryRecord[];
  internationalXauSpot: PriceHistoryRecord[];
  derivedKarat: PriceHistoryRecord[];
  unclassified: PriceHistoryRecord[];
}

export interface PartitionedCurrencyHistory {
  sbpInterbankMirror: PriceHistoryRecord[];
  openMarketBuy: PriceHistoryRecord[];
  openMarketSell: PriceHistoryRecord[];
  internationalMidMarket: PriceHistoryRecord[];
  unclassified: PriceHistoryRecord[];
}

export interface MixedSeriesReport {
  isMixed: boolean;
  seriesKeys: string[];
  hasUnclassified: boolean;
}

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

export const PKT_TIME_ZONE = 'Asia/Karachi';

const SEPARATED_GOLD_LOCAL_KEY = 'ahp_hist_gold_local_pkr_tola_v1';
const SEPARATED_GOLD_BOARD_KEY = 'ahp_hist_gold_karachi_board_v1';
const SEPARATED_USD_INTERBANK_KEY = 'ahp_hist_usd_interbank_mirror_v1';
const SEPARATED_USD_OPEN_BUY_KEY = 'ahp_hist_usd_open_buy_v1';
const SEPARATED_USD_OPEN_SELL_KEY = 'ahp_hist_usd_open_sell_v1';

/**
 * Returns the current calendar date in Pakistan Standard Time (Asia/Karachi, UTC+5)
 * as YYYY-MM-DD, independent of the visitor's browser timezone.
 */
export function getTodayPktISO(input: Date | number = Date.now()): string {
  const dt = input instanceof Date ? input : new Date(input);
  if (!Number.isFinite(dt.getTime())) {
    return getTodayPktISO(Date.now());
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PKT_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dt);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  if (year && month && day) return `${year}-${month}-${day}`;
  // Safe UTC+5 fallback if formatToParts is unexpectedly unavailable
  const shifted = new Date(dt.getTime() + 5 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

/**
 * Validates and extracts a strict YYYY-MM-DD ISO date prefix.
 * Returns null if missing or malformed — never substitutes today's date.
 */
export function extractValidIsoDate(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw.trim());
  if (!match) return null;
  const iso = match[1];
  const [y, m, d] = iso.split('-').map(Number);
  const check = new Date(Date.UTC(y, m - 1, d));
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() + 1 !== m ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return iso;
}

/**
 * Formats an epoch timestamp strictly in Pakistan Standard Time (Asia/Karachi)
 * with explicit PKT label.
 */
export function formatPktDateTime(
  ts: number | null | undefined,
  lang: string = 'en'
): string {
  if (!ts || !Number.isFinite(ts) || ts <= 0) {
    return lang === 'ur' ? 'دستیاب نہیں' : 'Unavailable';
  }
  const locale = lang === 'ur' ? 'ur-PK' : 'en-GB';
  const formatted = new Intl.DateTimeFormat(locale, {
    timeZone: PKT_TIME_ZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
  return `${formatted} PKT`;
}

export function addDaysISO(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

export function getLastNDatesISO(days: number, endIso: string = getTodayPktISO()): string[] {
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    out.push(addDaysISO(endIso, -i));
  }
  return out;
}

/**
 * Classifies a rate/history source honestly from its sourceName and optional sourceUrl.
 * Never classifies a private mirror or aggregator as an official government source.
 */
export function classifySourceName(
  sourceName?: string | null,
  sourceUrl?: string | null
): SourceClassification {
  const name = String(sourceName ?? '').trim();
  const url = String(sourceUrl ?? '').trim();

  if (!name && !url) return 'unclassified';
  if (/^unavailable$/i.test(name)) return 'unavailable';

  // Explicit non-official indicators always take precedence over official body names in attribution text
  if (/mirror|investify|oilprices\.pk|hamariweb|gold\.pk|github/i.test(name)) {
    return 'private_mirror';
  }
  if (/open[\s-]?market.*buy|buy.*open[\s-]?market/i.test(name)) {
    return 'open_market_buy';
  }
  if (/open[\s-]?market.*sell|sell.*open[\s-]?market/i.test(name)) {
    return 'open_market_sell';
  }
  if (/xau|intl\.?\s*spot|international\s*spot|world\s*spot/i.test(name)) {
    return 'international_spot';
  }
  if (/fawazahmed0|exchangerate-api|open\.er-api|mid[\s-]?market/i.test(name)) {
    return 'mid_market';
  }
  if (/derived|calculated|converted|11\.67\s*kg/i.test(name)) {
    return 'derived';
  }
  if (/estimate|reference\s*only/i.test(name)) {
    return 'estimate';
  }

  // Official domains check
  if (url) {
    try {
      const host = new URL(url).hostname.toLowerCase();
      if (
        host === 'ogra.org.pk' ||
        host.endsWith('.ogra.org.pk') ||
        host === 'pbs.gov.pk' ||
        host.endsWith('.pbs.gov.pk') ||
        host === 'sbp.org.pk' ||
        host.endsWith('.sbp.org.pk') ||
        host === 'commissionerkarachi.gos.pk' ||
        host === 'zarat.kp.gov.pk'
      ) {
        return 'official';
      }
      if (host.includes('investify') || host.includes('oilprices.pk') || host.includes('gold.pk')) {
        return 'private_mirror';
      }
    } catch {
      // ignore invalid URL
    }
  }

  if (/\bdirect\b.*\bogra\b|\bofficial\s+ogra\b|\bogra\s*\(ogra\.org\.pk\)|\bparsed\s+ogra\s+pdf\b/i.test(name)) {
    return 'official';
  }
  if (/\bdirect\b.*\bsbp\b|\bsbp\s*\(sbp\.org\.pk\)/i.test(name)) {
    return 'official';
  }

  return 'unclassified';
}

export function getClassificationLabel(cls: SourceClassification, lang: string = 'en'): string {
  const isUr = lang === 'ur';
  switch (cls) {
    case 'official':
      return isUr ? 'سرکاری (تصدیق شدہ)' : 'Official';
    case 'private_mirror':
      return isUr ? 'پرائیویٹ مرر' : 'Private Mirror';
    case 'international_spot':
      return isUr ? 'عالمی اسپاٹ (XAU)' : 'Intl. Spot (XAU)';
    case 'mid_market':
      return isUr ? 'انٹرنیشنل مڈ مارکیٹ' : 'Mid-Market FX';
    case 'open_market_buy':
      return isUr ? 'اوپن مارکیٹ خرید' : 'Open-Market Buy';
    case 'open_market_sell':
      return isUr ? 'اوپن مارکیٹ فروخت' : 'Open-Market Sell';
    case 'derived':
      return isUr ? 'محسوب شدہ (Derived)' : 'Derived';
    case 'estimate':
      return isUr ? 'تخمینہ' : 'Estimate';
    case 'unavailable':
      return isUr ? 'دستیاب نہیں' : 'Unavailable';
    case 'unclassified':
    default:
      return isUr ? 'غیر درجہ بند / پرانا ریکارڈ' : 'Unclassified / Legacy';
  }
}

export function classifyGoldHistoryRecord(
  rec: Pick<PriceHistoryRecord, 'sourceName' | 'sourceUrl'>
): GoldSeriesType {
  const name = String(rec.sourceName ?? '').trim();
  if (/xau|intl\.?\s*spot|international\s*spot|world\s*spot|fawazahmed0/i.test(name)) {
    return 'international_xau_spot';
  }
  if (/derived|22k\s*derived|21k\s*derived|18k\s*derived/i.test(name)) {
    return 'derived_karat';
  }
  if (/karachi\s*(sarafa\s*)?board|karachi\s*bullion/i.test(name)) {
    return 'local_karachi_board';
  }
  if (/apgjsa|sarafa|investify|gold\.pk|hamariweb/i.test(name)) {
    return 'local_sarafa_mirror';
  }
  return 'unclassified';
}

export function classifyCurrencyHistoryRecord(
  rec: Pick<PriceHistoryRecord, 'sourceName' | 'sourceUrl'>
): CurrencySeriesType {
  const name = String(rec.sourceName ?? '').trim();
  if (/open[\s-]?market.*buy|buy.*open[\s-]?market/i.test(name)) {
    return 'open_market_buy';
  }
  if (/open[\s-]?market.*sell|sell.*open[\s-]?market/i.test(name)) {
    return 'open_market_sell';
  }
  if (/fawazahmed0|exchangerate-api|open\.er-api|mid[\s-]?market/i.test(name)) {
    return 'international_mid_market';
  }
  if (/sbp|interbank|investify/i.test(name)) {
    return 'sbp_interbank_mirror';
  }
  return 'unclassified';
}

export function getHistorySeriesKey(rec: PriceHistoryRecord): string {
  if (rec.asset === 'gold_pkr_tola' || rec.asset === 'gold_usd_gram') {
    return classifyGoldHistoryRecord(rec);
  }
  if (rec.asset === 'usd_pkr') {
    return classifyCurrencyHistoryRecord(rec);
  }
  return classifySourceName(rec.sourceName, rec.sourceUrl);
}

export function getHistorySeriesLabel(seriesKey: string, lang: string = 'en'): string {
  const isUr = lang === 'ur';
  switch (seriesKey) {
    case 'local_sarafa_mirror':
      return isUr ? 'پاکستان صرافہ / APGJSA مرر' : 'PK Sarafa / APGJSA Mirror';
    case 'local_karachi_board':
      return isUr ? 'کراچی صرافہ بورڈ' : 'Karachi Sarafa Board';
    case 'international_xau_spot':
      return isUr ? 'عالمی اسپاٹ XAU' : 'Intl. Spot XAU';
    case 'derived_karat':
      return isUr ? 'محسوب شدہ کیرٹ (24K سے)' : 'Derived Karat (from 24K)';
    case 'sbp_interbank_mirror':
      return isUr ? 'SBP انٹربینک مرر' : 'SBP Interbank Mirror';
    case 'open_market_buy':
      return isUr ? 'اوپن مارکیٹ خرید' : 'Open-Market Buy';
    case 'open_market_sell':
      return isUr ? 'اوپن مارکیٹ فروخت' : 'Open-Market Sell';
    case 'international_mid_market':
      return isUr ? 'انٹرنیشنل مڈ مارکیٹ FX' : 'Intl. Mid-Market FX';
    default:
      return getClassificationLabel(seriesKey as SourceClassification, lang);
  }
}

export function detectMixedSeries(records: PriceHistoryRecord[]): MixedSeriesReport {
  const keys = new Set<string>();
  let hasUnclassified = false;
  for (const r of records) {
    if (!Number.isFinite(r.price) || r.price <= 0) continue;
    const key = getHistorySeriesKey(r);
    keys.add(key);
    if (key === 'unclassified') hasUnclassified = true;
  }
  const seriesKeys = Array.from(keys);
  return {
    isMixed: seriesKeys.length > 1,
    seriesKeys,
    hasUnclassified,
  };
}

function sortValidByDate(records: PriceHistoryRecord[]): PriceHistoryRecord[] {
  const byDate = new Map<string, PriceHistoryRecord>();
  for (const r of records) {
    const validDate = extractValidIsoDate(r.date);
    if (!validDate || !Number.isFinite(r.price) || r.price <= 0) continue;
    const existing = byDate.get(validDate);
    if (!existing || (r.fetchedAt ?? 0) >= (existing.fetchedAt ?? 0)) {
      byDate.set(validDate, { ...r, date: validDate });
    }
  }
  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

function readSeparatedSeries(storageKey: string): PriceHistoryRecord[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortValidByDate(parsed as PriceHistoryRecord[]);
  } catch {
    return [];
  }
}

function writeSeparatedSeries(storageKey: string, records: PriceHistoryRecord[], maxCount = 120): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const deduped = sortValidByDate(records).slice(-maxCount);
    window.localStorage.setItem(storageKey, JSON.stringify(deduped));
  } catch {
    // ignore storage quota errors
  }
}

function upsertSeparatedRecord(
  storageKey: string,
  record: PriceHistoryRecord,
  maxCount = 120
): PriceHistoryRecord[] {
  const current = readSeparatedSeries(storageKey);
  const next = sortValidByDate([...current, record]).slice(-maxCount);
  writeSeparatedSeries(storageKey, next, maxCount);
  return next;
}

/**
 * Separates gold history records into distinct, non-mixed series.
 * Preserves legacy unclassified records without deleting or relabeling them.
 */
export function partitionGoldHistory(
  legacyRecords: PriceHistoryRecord[],
  extraLocalSarafa: PriceHistoryRecord[] = [],
  extraKarachiBoard: PriceHistoryRecord[] = []
): PartitionedGoldHistory {
  const localSarafaMirror: PriceHistoryRecord[] = [...extraLocalSarafa];
  const localKarachiBoard: PriceHistoryRecord[] = [...extraKarachiBoard];
  const internationalXauSpot: PriceHistoryRecord[] = [];
  const derivedKarat: PriceHistoryRecord[] = [];
  const unclassified: PriceHistoryRecord[] = [];

  for (const r of legacyRecords) {
    if (!Number.isFinite(r.price) || r.price <= 0) continue;
    const type = classifyGoldHistoryRecord(r);
    if (type === 'local_sarafa_mirror') localSarafaMirror.push(r);
    else if (type === 'local_karachi_board') localKarachiBoard.push(r);
    else if (type === 'international_xau_spot') internationalXauSpot.push(r);
    else if (type === 'derived_karat') derivedKarat.push(r);
    else unclassified.push(r);
  }

  return {
    localSarafaMirror: sortValidByDate(localSarafaMirror),
    localKarachiBoard: sortValidByDate(localKarachiBoard),
    internationalXauSpot: sortValidByDate(internationalXauSpot),
    derivedKarat: sortValidByDate(derivedKarat),
    unclassified: sortValidByDate(unclassified),
  };
}

/**
 * Separates USD/PKR history records into distinct, non-mixed series:
 * SBP-attributed interbank mirror vs open-market buy vs open-market sell vs intl mid-market FX.
 */
export function partitionCurrencyHistory(
  legacyRecords: PriceHistoryRecord[],
  extras: {
    sbpInterbankMirror?: PriceHistoryRecord[];
    openMarketBuy?: PriceHistoryRecord[];
    openMarketSell?: PriceHistoryRecord[];
  } = {}
): PartitionedCurrencyHistory {
  const sbpInterbankMirror: PriceHistoryRecord[] = [...(extras.sbpInterbankMirror ?? [])];
  const openMarketBuy: PriceHistoryRecord[] = [...(extras.openMarketBuy ?? [])];
  const openMarketSell: PriceHistoryRecord[] = [...(extras.openMarketSell ?? [])];
  const internationalMidMarket: PriceHistoryRecord[] = [];
  const unclassified: PriceHistoryRecord[] = [];

  for (const r of legacyRecords) {
    if (!Number.isFinite(r.price) || r.price <= 0) continue;
    const type = classifyCurrencyHistoryRecord(r);
    if (type === 'sbp_interbank_mirror') sbpInterbankMirror.push(r);
    else if (type === 'open_market_buy') openMarketBuy.push(r);
    else if (type === 'open_market_sell') openMarketSell.push(r);
    else if (type === 'international_mid_market') internationalMidMarket.push(r);
    else unclassified.push(r);
  }

  return {
    sbpInterbankMirror: sortValidByDate(sbpInterbankMirror),
    openMarketBuy: sortValidByDate(openMarketBuy),
    openMarketSell: sortValidByDate(openMarketSell),
    internationalMidMarket: sortValidByDate(internationalMidMarket),
    unclassified: sortValidByDate(unclassified),
  };
}

export function loadPartitionedGoldHistory(asset: 'gold_pkr_tola' | 'gold_usd_gram', legacyRecords: PriceHistoryRecord[]): PartitionedGoldHistory {
  if (asset === 'gold_pkr_tola') {
    return partitionGoldHistory(
      legacyRecords,
      readSeparatedSeries(SEPARATED_GOLD_LOCAL_KEY),
      readSeparatedSeries(SEPARATED_GOLD_BOARD_KEY)
    );
  }
  return partitionGoldHistory(legacyRecords);
}

export function loadPartitionedCurrencyHistory(legacyRecords: PriceHistoryRecord[]): PartitionedCurrencyHistory {
  return partitionCurrencyHistory(legacyRecords, {
    sbpInterbankMirror: readSeparatedSeries(SEPARATED_USD_INTERBANK_KEY),
    openMarketBuy: readSeparatedSeries(SEPARATED_USD_OPEN_BUY_KEY),
    openMarketSell: readSeparatedSeries(SEPARATED_USD_OPEN_SELL_KEY),
  });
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
  todayIso: string = getTodayPktISO()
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
 * Filter real stored market records for Daily / Weekly / Monthly / Yearly dashboard tabs
 * using PKT (Asia/Karachi) date windows. Never fabricates or interpolates missing dates.
 */
export function filterRecordsByMarketPeriod(
  records: PriceHistoryRecord[],
  period: MarketPeriod,
  todayIso: string = getTodayPktISO()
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
  todayIso: string = getTodayPktISO()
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

class HttpFetchError extends Error {
  status: number;
  constructor(status: number) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

const CDN_MISSING_DATES_KEY = 'ahp_cdn_missing_dates_v1';
const CDN_MISSING_TTL_MS = 24 * 60 * 60 * 1000;

function readKnownMissingCdnDates(): Record<string, number> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(CDN_MISSING_DATES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    if (!parsed || typeof parsed !== 'object') return {};
    const cutoff = Date.now() - CDN_MISSING_TTL_MS;
    const pruned: Record<string, number> = {};
    for (const [k, ts] of Object.entries(parsed)) {
      if (typeof ts === 'number' && ts > cutoff) pruned[k] = ts;
    }
    return pruned;
  } catch {
    return {};
  }
}

function markMissingCdnDate(cacheKey: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const map = readKnownMissingCdnDates();
    map[cacheKey] = Date.now();
    // Cap storage footprint to latest 120 missing keys
    const entries = Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 120);
    window.localStorage.setItem(CDN_MISSING_DATES_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore storage errors
  }
}

function getUpperBoundCdnDate(latestPublishedDate: string | null): string {
  const todayUtc = new Date().toISOString().slice(0, 10);
  if (latestPublishedDate && latestPublishedDate <= todayUtc) {
    return latestPublishedDate;
  }
  return latestPublishedDate ?? todayUtc;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 7000): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new HttpFetchError(res.status);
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

export interface LivePriceSnapshotInput {
  value: number;
  date?: string;
  sourceName: string;
  sourceUrl?: string;
}

/**
 * Incrementally backfill up to 30 real historical daily INTERNATIONAL MID-MARKET USD/PKR rates
 * from jsDelivr Currency API, bounded by @latest published date to avoid future-date 404 requests.
 */
export async function syncUsdPkrHistory30d(
  livePrice?: LivePriceSnapshotInput,
  extraSnapshots: LivePriceSnapshotInput[] = []
): Promise<{
  records: PriceHistoryRecord[];
  currencySeries: PartitionedCurrencyHistory;
  error: string | null;
}> {
  const existing = await dbApi.getPriceHistory('usd_pkr');
  const existingMidDates = new Set(
    existing
      .filter((r) => classifyCurrencyHistoryRecord(r) === 'international_mid_market')
      .map((r) => r.date)
  );
  const fetchedMidMarket: PriceHistoryRecord[] = [];
  let failedCount = 0;
  let latestPublishedDate: string | null = null;

  // Step 1: Query @latest first so we know the exact latest published CDN date
  try {
    const latestData = (await fetchJsonWithTimeout(
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json'
    )) as { date?: string; usd?: { pkr?: number } };
    latestPublishedDate = extractValidIsoDate(latestData?.date);
    const latestPkr = Number(latestData?.usd?.pkr);
    if (latestPublishedDate && Number.isFinite(latestPkr) && latestPkr > 0 && !existingMidDates.has(latestPublishedDate)) {
      fetchedMidMarket.push({
        id: `usd_pkr:${latestPublishedDate}`,
        asset: 'usd_pkr',
        date: latestPublishedDate,
        price: latestPkr,
        sourceName: 'Fawazahmed0 Currency API (Intl. Mid-Market FX)',
        sourceUrl: `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${latestPublishedDate}/v1/currencies/usd.min.json`,
        fetchedAt: Date.now(),
        isLive: true,
      });
      existingMidDates.add(latestPublishedDate);
    }
  } catch {
    failedCount += 1;
  }

  // Step 2: Backfill up to 30 published historical dates up to upperBoundDate (never unpublished future PKT dates)
  const missingCdnCache = readKnownMissingCdnDates();
  const upperBoundDate = getUpperBoundCdnDate(latestPublishedDate);
  const targetDates = getLastNDatesISO(30, upperBoundDate);
  const missingDates = targetDates.filter(
    (d) => !existingMidDates.has(d) && !missingCdnCache[`usd:${d}`]
  );

  if (missingDates.length > 0) {
    await runBatched(missingDates, 6, async (dateStr) => {
      try {
        const data = (await fetchJsonWithTimeout(
          `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${dateStr}/v1/currencies/usd.min.json`
        )) as { date?: string; usd?: { pkr?: number } };
        const pkr = Number(data?.usd?.pkr);
        const effDate = extractValidIsoDate(data?.date) ?? dateStr;
        if (Number.isFinite(pkr) && pkr > 0) {
          fetchedMidMarket.push({
            id: `usd_pkr:${effDate}`,
            asset: 'usd_pkr',
            date: effDate,
            price: pkr,
            sourceName: 'Fawazahmed0 Currency API (Intl. Mid-Market FX)',
            sourceUrl: `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${effDate}/v1/currencies/usd.min.json`,
            fetchedAt: Date.now(),
            isLive: true,
          });
        }
      } catch (err) {
        if (err instanceof HttpFetchError && err.status === 404) {
          markMissingCdnDate(`usd:${dateStr}`);
        } else {
          failedCount += 1;
        }
      }
    });
  }

  const existingByDate = new Map(existing.map((r) => [r.date, r]));
  const safeMidToSave = fetchedMidMarket.filter((rec) => {
    const prev = existingByDate.get(rec.date);
    if (!prev) return true;
    return classifyCurrencyHistoryRecord(prev) === 'international_mid_market';
  });

  if (safeMidToSave.length > 0) {
    await dbApi.savePriceHistoryBatch(safeMidToSave);
  }

  const snapshotsToRoute: LivePriceSnapshotInput[] = [
    ...(livePrice ? [livePrice] : []),
    ...extraSnapshots,
  ];
  for (const snap of snapshotsToRoute) {
    if (!snap || !Number.isFinite(snap.value) || snap.value <= 0) continue;
    const effDate = extractValidIsoDate(snap.date);
    if (!effDate) continue;
    const cls = classifyCurrencyHistoryRecord({
      sourceName: snap.sourceName,
      sourceUrl: snap.sourceUrl,
    });
    const rec: PriceHistoryRecord = {
      id: `usd_pkr:${cls}:${effDate}`,
      asset: 'usd_pkr',
      date: effDate,
      price: snap.value,
      sourceName: snap.sourceName,
      sourceUrl: snap.sourceUrl,
      fetchedAt: Date.now(),
      isLive: true,
    };
    if (cls === 'sbp_interbank_mirror') {
      upsertSeparatedRecord(SEPARATED_USD_INTERBANK_KEY, rec);
    } else if (cls === 'open_market_buy') {
      upsertSeparatedRecord(SEPARATED_USD_OPEN_BUY_KEY, rec);
    } else if (cls === 'open_market_sell') {
      upsertSeparatedRecord(SEPARATED_USD_OPEN_SELL_KEY, rec);
    } else if (cls === 'international_mid_market') {
      const prev = existingByDate.get(effDate);
      if (!prev || classifyCurrencyHistoryRecord(prev) === 'international_mid_market') {
        await dbApi.savePriceHistoryBatch([{ ...rec, id: `usd_pkr:${effDate}` }]);
      }
    }
  }

  const updated = await dbApi.getPriceHistory('usd_pkr');
  const currencySeries = loadPartitionedCurrencyHistory(updated);
  const error =
    fetchedMidMarket.length === 0 && failedCount > 0 && currencySeries.internationalMidMarket.length < 2
      ? 'Could not retrieve historical mid-market USD/PKR rates. Previously stored records are preserved.'
      : null;

  return {
    records: currencySeries.internationalMidMarket,
    currencySeries,
    error,
  };
}

/**
 * Incrementally backfill up to 30 real historical daily INTERNATIONAL Gold (XAU) spot prices
 * from jsDelivr Currency API, bounded by @latest published date to avoid future-date 404 requests.
 */
export async function syncGoldHistory30d(
  asset: 'gold_pkr_tola' | 'gold_usd_gram',
  livePrice?: LivePriceSnapshotInput,
  extraSnapshots: LivePriceSnapshotInput[] = []
): Promise<{
  records: PriceHistoryRecord[];
  goldSeries: PartitionedGoldHistory;
  error: string | null;
}> {
  const existing = await dbApi.getPriceHistory(asset);
  const existingSpotDates = new Set(
    existing
      .filter((r) => classifyGoldHistoryRecord(r) === 'international_xau_spot')
      .map((r) => r.date)
  );
  const fetchedSpot: PriceHistoryRecord[] = [];
  let failedCount = 0;
  let latestPublishedDate: string | null = null;

  // Step 1: Query @latest first so we only request published CDN dates
  try {
    const latestData = (await fetchJsonWithTimeout(
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/xau.min.json'
    )) as { date?: string; xau?: { pkr?: number; usd?: number } };
    latestPublishedDate = extractValidIsoDate(latestData?.date);
    const latestVal =
      asset === 'gold_pkr_tola'
        ? (Number(latestData?.xau?.pkr) / TROY_OUNCE_TO_GRAMS) * TOLA_TO_GRAMS
        : Number(latestData?.xau?.usd) / TROY_OUNCE_TO_GRAMS;
    if (latestPublishedDate && Number.isFinite(latestVal) && latestVal > 0 && !existingSpotDates.has(latestPublishedDate)) {
      fetchedSpot.push({
        id: `${asset}:${latestPublishedDate}`,
        asset,
        date: latestPublishedDate,
        price: latestVal,
        sourceName: 'Fawazahmed0 Metals Reference (Intl. Spot XAU)',
        sourceUrl: `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${latestPublishedDate}/v1/currencies/xau.min.json`,
        fetchedAt: Date.now(),
        isLive: true,
      });
      existingSpotDates.add(latestPublishedDate);
    }
  } catch {
    failedCount += 1;
  }

  // Step 2: Backfill remaining historical dates up to upperBoundDate, skipping confirmed HTTP 404 tags
  const missingCdnCache = readKnownMissingCdnDates();
  const upperBoundDate = getUpperBoundCdnDate(latestPublishedDate);
  const targetDates = getLastNDatesISO(30, upperBoundDate);
  const missingDates = targetDates.filter(
    (d) => !existingSpotDates.has(d) && !missingCdnCache[`xau:${d}`]
  );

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
        const effDate = extractValidIsoDate(data?.date) ?? dateStr;
        if (Number.isFinite(val) && val > 0) {
          fetchedSpot.push({
            id: `${asset}:${effDate}`,
            asset,
            date: effDate,
            price: val,
            sourceName: 'Fawazahmed0 Metals Reference (Intl. Spot XAU)',
            sourceUrl: `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${effDate}/v1/currencies/xau.min.json`,
            fetchedAt: Date.now(),
            isLive: true,
          });
        }
      } catch (err) {
        if (err instanceof HttpFetchError && err.status === 404) {
          markMissingCdnDate(`xau:${dateStr}`);
        } else {
          failedCount += 1;
        }
      }
    });
  }

  const existingByDate = new Map(existing.map((r) => [r.date, r]));
  const safeSpotToSave = fetchedSpot.filter((rec) => {
    const prev = existingByDate.get(rec.date);
    if (!prev) return true;
    return classifyGoldHistoryRecord(prev) === 'international_xau_spot';
  });

  if (safeSpotToSave.length > 0) {
    await dbApi.savePriceHistoryBatch(safeSpotToSave);
  }

  const snapshotsToRoute: LivePriceSnapshotInput[] = [
    ...(livePrice ? [livePrice] : []),
    ...extraSnapshots,
  ];
  for (const snap of snapshotsToRoute) {
    if (!snap || !Number.isFinite(snap.value) || snap.value <= 0) continue;
    const effDate = extractValidIsoDate(snap.date);
    if (!effDate) continue;
    const cls = classifyGoldHistoryRecord({
      sourceName: snap.sourceName,
      sourceUrl: snap.sourceUrl,
    });
    const rec: PriceHistoryRecord = {
      id: `${asset}:${cls}:${effDate}`,
      asset,
      date: effDate,
      price: snap.value,
      sourceName: snap.sourceName,
      sourceUrl: snap.sourceUrl,
      fetchedAt: Date.now(),
      isLive: true,
    };
    if (asset === 'gold_pkr_tola' && cls === 'local_sarafa_mirror') {
      upsertSeparatedRecord(SEPARATED_GOLD_LOCAL_KEY, rec);
    } else if (asset === 'gold_pkr_tola' && cls === 'local_karachi_board') {
      upsertSeparatedRecord(SEPARATED_GOLD_BOARD_KEY, rec);
    } else if (cls === 'international_xau_spot') {
      const prev = existingByDate.get(effDate);
      if (!prev || classifyGoldHistoryRecord(prev) === 'international_xau_spot') {
        await dbApi.savePriceHistoryBatch([{ ...rec, id: `${asset}:${effDate}` }]);
      }
    }
  }

  const updated = await dbApi.getPriceHistory(asset);
  const goldSeries = loadPartitionedGoldHistory(asset, updated);
  const error =
    fetchedSpot.length === 0 && failedCount > 0 && goldSeries.internationalXauSpot.length < 2
      ? 'Could not retrieve historical international XAU spot prices. Previously stored records are preserved.'
      : null;

  return {
    records: goldSeries.internationalXauSpot,
    goldSeries,
    error,
  };
}

/**
 * Records Pakistan Petrol (Motor Spirit) price history strictly using verified
 * effectiveDate values — never substitutes today's date when effectiveDate is missing.
 */
export async function syncPakistanPetrolHistory(
  livePetrol?: { value: number; effectiveDate?: string; sourceName: string; sourceUrl?: string }
): Promise<{ records: PriceHistoryRecord[]; error: string | null }> {
  const byDate = new Map<string, PriceHistoryRecord>();
  const existing = await dbApi.getPriceHistory('petrol_pkr');
  for (const rec of existing) {
    byDate.set(rec.date, rec);
  }

  if (livePetrol && Number.isFinite(livePetrol.value) && livePetrol.value > 0) {
    const eff = extractValidIsoDate(livePetrol.effectiveDate);
    if (eff) {
      byDate.set(eff, {
        id: `petrol_pkr:${eff}`,
        asset: 'petrol_pkr',
        date: eff,
        price: Number(livePetrol.value.toFixed(2)),
        sourceName: livePetrol.sourceName,
        sourceUrl: livePetrol.sourceUrl,
        fetchedAt: Date.now(),
        isLive: true,
      });
    }
  }

  const toSave = Array.from(byDate.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-90);

  if (toSave.length > 0) {
    await dbApi.savePriceHistoryBatch(toSave);
  }

  const updated = await dbApi.getPriceHistory('petrol_pkr');
  return { records: updated, error: null };
}

/**
 * Records Pakistan High Speed Diesel (HSD) price history strictly using verified
 * effectiveDate values — never substitutes today's date when effectiveDate is missing.
 */
export async function syncPakistanDieselHistory(liveDiesel?: {
  value: number;
  effectiveDate?: string;
  sourceName: string;
  notificationId?: string;
  sourceUrl?: string;
}): Promise<{ records: PriceHistoryRecord[]; error: string | null }> {
  const byDate = new Map<string, PriceHistoryRecord>();
  const existing = await dbApi.getPriceHistory('diesel_pkr');
  for (const rec of existing) {
    byDate.set(rec.date, rec);
  }

  if (liveDiesel && Number.isFinite(liveDiesel.value) && liveDiesel.value > 0) {
    const eff = extractValidIsoDate(liveDiesel.effectiveDate);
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

  const toSave = Array.from(byDate.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-120);

  if (toSave.length > 0) {
    await dbApi.savePriceHistoryBatch(toSave);
  }

  const updated = await dbApi.getPriceHistory('diesel_pkr');
  return { records: updated, error: null };
}

export async function loadCachedPriceHistory(asset: PriceAssetKey): Promise<PriceHistoryRecord[]> {
  return dbApi.getPriceHistory(asset);
}
