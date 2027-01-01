#!/usr/bin/env node
/**
 * Automated Official Pakistan Rates Fetcher for Apna Hisab Plus.
 * Uses ONLY official Pakistan government sources — zero private mirrors, zero fake/guessed numbers.
 *
 * Official Sources:
 * 1. OGRA (ogra.org.pk/price-publications): Petrol, Diesel (and Hi-Octane/Kerosene/LPG if present in PDF)
 * 2. PBS Weekly Sensitive Price Indicator Excel Annex (pbs.gov.pk -> latest Annex_*.xlsx):
 *    City-by-city official retail prices for all 8 cities (Karachi, Lahore, Islamabad, Rawalpindi,
 *    Faisalabad, Multan, Peshawar, Quetta) covering Rashan, core Sabzi, LPG, CNG (per kg), Sui Gas.
 * 3. AMIS Punjab (http://www.amis.pk/ — HTTP only, proper browser headers):
 *    Daily mandi prices per 100 kg (converted to per kg) for Punjab cities (Lahore, Faisalabad,
 *    Rawalpindi, Multan) covering additional Sabzi, Phal, and Besan not in PBS SPI.
 * 4. FESCO / DISCO Uniform GOP Residential Tariff (https://fesco.com.pk/tariff):
 *    Official GOP applicable uniform electricity variable rate (201-300 Units Un-Protected slab)
 *    used when NEPRA blocks automated requests (Cloudflare 403).
 * 5. MoRA (https://mora.gov.pk/): weekly Hajj check; preserves previous year's rate when unchanged.
 *
 * Safety rule: if any official site fails, times out, blocks, or returns an abnormal jump,
 * the previous verified rate and its original date are preserved untouched.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { ocrKarachiSheet } from './karachi-ocr.mjs';
import {
  diffCalendarDaysPkt,
  getTodayPktISO,
  parseSourceDateToISO,
} from './lib/pktDate.mjs';
import {
  createRateRecord,
  createUnavailableRateRecord,
  validateRateRecord,
} from './lib/rateSchema.mjs';

const RATES_JSON_PATH = path.resolve(process.cwd(), 'public', 'rates.json');
const FETCH_TIMEOUT_MS = 15000;
const AMIS_TIMEOUT_MS = 10000;
const AMIS_CONCURRENCY = 6;
const MAX_PDF_BYTES = 5 * 1024 * 1024;
const MAX_XLSX_BYTES = 5 * 1024 * 1024;
const MAX_HTML_BYTES = 3 * 1024 * 1024;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Gujranwala',
  'Sialkot',
  'Sargodha',
  'Bahawalpur',
  'Hyderabad',
  'Sukkur',
  'Larkana',
  'Bannu',
  'Khuzdar',
];

const PUNJAB_CITIES = ['Lahore', 'Faisalabad', 'Rawalpindi', 'Multan'];

const SAFETY_BOUNDS = {
  petrol: { min: 100, max: 700, maxJumpPct: 0.15 },
  diesel: { min: 100, max: 750, maxJumpPct: 0.15 },
  'hi-octane': { min: 120, max: 800, maxJumpPct: 0.15 },
  'mitti-ka-tel': { min: 80, max: 500, maxJumpPct: 0.2 },
  'lpg-per-kg': { min: 100, max: 700, maxJumpPct: 0.25 },
  'lpg-cylinder': { min: 1200, max: 8500, maxJumpPct: 0.25 },
  cng: { min: 80, max: 500, maxJumpPct: 0.25 },
  'bijli-unit': { min: 5, max: 150, maxJumpPct: 0.35 },
  'sui-gas-unit': { min: 10, max: 5000, maxJumpPct: 0.35 },
  sabzi: { min: 10, max: 3000, maxJumpPct: 0.6 },
  phal: { min: 20, max: 4000, maxJumpPct: 0.6 },
  rashan: { min: 20, max: 10000, maxJumpPct: 0.4 },
};

const SABZI_SLUGS = new Set([
  'aloo', 'pyaz', 'tamatar', 'adrak', 'lehsan', 'hari-mirch',
  'phool-gobhi', 'band-gobhi', 'palak', 'baingan', 'kheera', 'gajar',
  'matar', 'bhindi', 'shimla-mirch', 'mooli', 'lauki', 'lemon',
]);

const PHAL_SLUGS = new Set([
  'seb', 'kela', 'amrood', 'anaar', 'angoor', 'papita', 'cheeku',
  'kharbooza', 'tarbooz', 'aam', 'malta', 'kinnow', 'nashpati', 'khajoor',
]);

const MONTH_MAP = {
  january: '01', jan: '01',
  february: '02', feb: '02',
  march: '03', mar: '03',
  april: '04', apr: '04',
  may: '05',
  june: '06', jun: '06',
  july: '07', jul: '07',
  august: '08', aug: '08',
  september: '09', sep: '09', sept: '09',
  october: '10', oct: '10',
  november: '11', nov: '11',
  december: '12', dec: '12',
};

function getTodayPKT() {
  return getTodayPktISO();
}

function buildBrowserHeaders(referer, accept = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8') {
  const headers = {
    'User-Agent': BROWSER_UA,
    Accept: accept,
    'Accept-Language': 'en-PK,en-US;q=0.9,en;q=0.8',
  };
  if (referer) headers.Referer = referer;
  return headers;
}

function parseDateToISO(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();

  // Handle DD.MM.YYYY / DD/MM/YYYY / DD-MM-YYYY first (Pakistan standard)
  const dmyMatch = /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/.exec(trimmed);
  if (dmyMatch) {
    const dd = Number(dmyMatch[1]);
    const mm = Number(dmyMatch[2]);
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      return `${dmyMatch[3]}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    }
  }

  // Handle DD-Mon-YY (e.g. 31-Dec-26 in OGRA notification tables)
  const dMonShortMatch = /(\d{1,2})[\s\-]([A-Za-z]{3,9})[\s\-](\d{2})\b/.exec(trimmed);
  if (dMonShortMatch) {
    const mm = MONTH_MAP[dMonShortMatch[2].toLowerCase()];
    const dd = Number(dMonShortMatch[1]);
    if (mm && dd >= 1 && dd <= 31) {
      const year = 2000 + Number(dMonShortMatch[3]);
      return `${year}-${mm}-${String(dd).padStart(2, '0')}`;
    }
  }

  return parseSourceDateToISO(trimmed);
}

function getCategoryRuleKey(slug) {
  if (SAFETY_BOUNDS[slug]) return slug;
  if (SABZI_SLUGS.has(slug)) return 'sabzi';
  if (PHAL_SLUGS.has(slug)) return 'phal';
  return 'rashan';
}

function isSafePrice(ruleKey, nextPrice, prevPrice) {
  const bounds = SAFETY_BOUNDS[ruleKey];
  if (!bounds) return typeof nextPrice === 'number' && Number.isFinite(nextPrice) && nextPrice > 0;
  if (typeof nextPrice !== 'number' || !Number.isFinite(nextPrice)) return false;
  if (nextPrice < bounds.min || nextPrice > bounds.max) return false;
  if (typeof prevPrice === 'number' && Number.isFinite(prevPrice) && prevPrice > 0) {
    if (Math.abs(nextPrice - prevPrice) / prevPrice > bounds.maxJumpPct) return false;
  }
  return true;
}

function getUrlHostname(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    return new URL(raw.trim()).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * Safely migrates a legacy pre-Batch-2 Sui Gas entry from unit "unit" to "MMBTU"
 * ONLY when its existing source evidence is PBS Weekly SPI (pbs.gov.pk) and rate is positive.
 * Never alters rate, previousRate, changeAmount, or effective date.
 */
export function migrateLegacySuiGasUnit(entry) {
  if (!entry || typeof entry !== 'object') return { entry, migrated: false };
  const host = getUrlHostname(entry.sourceUrl);
  const isPbsEvidence = host === 'pbs.gov.pk' || Boolean(host && host.endsWith('.pbs.gov.pk'));
  const hasValidRate = typeof entry.rate === 'number' && Number.isFinite(entry.rate) && entry.rate > 0;
  if (entry.unit === 'unit' && isPbsEvidence && hasValidRate) {
    return {
      entry: { ...entry, unit: 'MMBTU' },
      migrated: true,
    };
  }
  return { entry, migrated: false };
}

/**
 * Normalizes PBS-sourced CNG cadence from legacy "daily" to "weekly"
 * because PBS SPI publishes weekly (Annex_*.xlsx).
 */
export function normalizeLegacyCngCadence(entry) {
  if (!entry || typeof entry !== 'object') return { entry, updated: false };
  const host = getUrlHostname(entry.sourceUrl);
  const isPbsEvidence = host === 'pbs.gov.pk' || Boolean(host && host.endsWith('.pbs.gov.pk'));
  if (entry.cadence !== 'weekly' && isPbsEvidence) {
    return {
      entry: { ...entry, cadence: 'weekly' },
      updated: true,
    };
  }
  return { entry, updated: false };
}

export function updateItemRecord(
  prev,
  nextPrice,
  nextDate,
  sourceUrl,
  ruleKey,
  cadence,
  outOfSeason,
  meta = null,
  onWarning = null
) {
  const prevObj = prev && typeof prev === 'object' ? prev : {};
  const base = {
    ...prevObj,
    rate: prevObj.rate ?? null,
    previousRate: prevObj.previousRate ?? null,
    changeAmount: prevObj.changeAmount ?? 0,
    unit: prevObj.unit ?? 'kg',
    date: prevObj.date ?? null,
    cadence: cadence ?? prevObj.cadence ?? 'daily',
    outOfSeason: typeof outOfSeason === 'boolean' ? outOfSeason : Boolean(prevObj.outOfSeason),
    sourceUrl: prevObj.sourceUrl ?? sourceUrl ?? null,
  };

  const hasValidPrevRate =
    typeof base.rate === 'number' && Number.isFinite(base.rate) && base.rate > 0;

  if (typeof nextPrice !== 'number' || !Number.isFinite(nextPrice) || nextPrice <= 0) {
    // Preserve last verified rate and its original effective date — never overwrite with empty/invalid value
    if (meta && typeof meta === 'object') {
      return {
        ...base,
        isStale: hasValidPrevRate ? true : false,
        dataStatus: meta.dataStatus ?? (hasValidPrevRate ? 'stale' : 'unavailable'),
        isOfficial: hasValidPrevRate ? base.isOfficial : false,
        ...(meta.sourceClassification ? { sourceClassification: meta.sourceClassification } : {}),
        ...(typeof meta.isOfficial === 'boolean' ? { isOfficial: meta.isOfficial } : {}),
        ...(meta.unavailableReason ? { unavailableReason: meta.unavailableReason } : {}),
      };
    }
    return hasValidPrevRate
      ? { ...base, isStale: true, dataStatus: 'stale' }
      : { ...base, isStale: false, dataStatus: 'unavailable', isOfficial: false };
  }

  const rounded = Math.round(nextPrice * 100) / 100;
  const prevHostForGuard = getUrlHostname(prevObj.sourceUrl);
  const nextHostForGuard = getUrlHostname(sourceUrl || base.sourceUrl);
  const isSameSourceHost = Boolean(
    !prevHostForGuard || !nextHostForGuard || prevHostForGuard === nextHostForGuard
  );
  const isPbsHost = Boolean(
    nextHostForGuard && (nextHostForGuard === 'pbs.gov.pk' || nextHostForGuard.endsWith('.pbs.gov.pk'))
  );
  // Always enforce absolute [min, max] bounds; only enforce relative jump % when comparing the same source host
  const priceCheckPrev = isSameSourceHost ? base.rate : null;
  if (!isSafePrice(ruleKey, rounded, priceCheckPrev)) {
    const bounds = SAFETY_BOUNDS[ruleKey];
    const reason =
      priceCheckPrev !== null && hasValidPrevRate && bounds && rounded >= bounds.min && rounded <= bounds.max
        ? `Rejected abnormal price jump for ${ruleKey}: ${base.rate} -> ${rounded} (max ${(bounds.maxJumpPct * 100).toFixed(0)}%)`
        : `Rejected out-of-bounds price for ${ruleKey}: ${rounded}`;
    onWarning?.(reason);
    return base;
  }

  const cleanNextDate =
    typeof nextDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(nextDate.trim())
      ? nextDate.trim()
      : null;

  // Never pair a changed price with an old date or invent today's date when source omits effective date
  if (!cleanNextDate && hasValidPrevRate && rounded !== base.rate) {
    onWarning?.(`Rejected price update (${base.rate} -> ${rounded}) for ${ruleKey}: source omitted valid effective date`);
    return base;
  }

  const effectiveDate = cleanNextDate || base.date || null;
  if (!effectiveDate) {
    onWarning?.(`Skipped price update (${rounded}) for ${ruleKey}: missing effective date`);
    return base;
  }
  // Reject older dates on the same source host; allow upgrading a non-PBS slot back to an official PBS release preserving PBS's true date
  if (base.date && effectiveDate < base.date && (isSameSourceHost || !isPbsHost)) {
    onWarning?.(`Rejected older effective date for ${ruleKey}: incoming ${effectiveDate} < existing ${base.date}`);
    return base;
  }

  const extra =
    meta && typeof meta === 'object'
      ? Object.fromEntries(Object.entries(meta).filter(([, v]) => v !== undefined))
      : {};

  const nextSourceUrl = sourceUrl || base.sourceUrl;
  const prevHost = getUrlHostname(prevObj.sourceUrl);
  const nextHost = getUrlHostname(nextSourceUrl);
  const prevUnit = prevObj.unit ?? base.unit ?? 'kg';
  const nextUnit = extra.unit ?? base.unit ?? 'kg';
  const prevCadence = prevObj.cadence ?? null;
  const nextCadence = cadence ?? prevCadence ?? null;
  const prevPriceType = prevObj.priceType ?? null;
  const nextPriceType = extra.priceType ?? null;

  const sameHost = Boolean(prevHost && nextHost && prevHost === nextHost);
  const sameUnit = prevUnit === nextUnit;
  const sameCadence = !prevCadence || !nextCadence || prevCadence === nextCadence;
  const samePriceType = !prevPriceType || !nextPriceType || prevPriceType === nextPriceType;
  const comparableBasis = hasValidPrevRate && sameHost && sameUnit && sameCadence && samePriceType;
  const advancingDate = Boolean(prevObj.date && effectiveDate && effectiveDate > prevObj.date);

  const incomingIsStale = extra.isStale === true || extra.dataStatus === 'stale';
  const nextIsOfficial =
    typeof extra.isOfficial === 'boolean'
      ? extra.isOfficial
      : extra.sourceClassification
        ? extra.sourceClassification === 'official'
        : base.isOfficial;
  const nextIsDerived =
    typeof extra.isDerived === 'boolean'
      ? extra.isDerived
      : extra.sourceClassification
        ? extra.sourceClassification === 'derived'
        : base.isDerived;

  let nextDataStatus = extra.dataStatus;
  if (!nextDataStatus || nextDataStatus === 'unavailable') {
    if (incomingIsStale) nextDataStatus = 'stale';
    else if (nextIsDerived) nextDataStatus = 'derived';
    else if (nextIsOfficial) nextDataStatus = 'official';
    else if (base.dataStatus && base.dataStatus !== 'stale' && base.dataStatus !== 'unavailable') {
      nextDataStatus = base.dataStatus;
    } else {
      nextDataStatus = 'private';
    }
  }

  let nextPreviousRate = null;
  let nextChangeAmount = 0;
  if (comparableBasis) {
    if (advancingDate && rounded !== base.rate) {
      // Strictly same source host, unit, cadence, and priceType across advancing dates
      nextPreviousRate = base.rate;
      nextChangeAmount = Math.round((rounded - base.rate) * 100) / 100;
    } else if (rounded === base.rate && (!advancingDate || prevObj.date === effectiveDate)) {
      // Unchanged re-run on same source/unit/cadence/priceType keeps valid same-source delta
      nextPreviousRate = prevObj.previousRate ?? null;
      nextChangeAmount =
        typeof prevObj.changeAmount === 'number' && Number.isFinite(prevObj.changeAmount)
          ? prevObj.changeAmount
          : 0;
    }
  }

  const merged = {
    ...base,
    ...extra,
    rate: rounded,
    date: effectiveDate,
    cadence: nextCadence ?? base.cadence,
    outOfSeason: false,
    sourceUrl: nextSourceUrl,
    isStale: incomingIsStale,
    dataStatus: nextDataStatus,
    previousRate: nextPreviousRate,
    changeAmount: nextChangeAmount,
  };

  // Clear obsolete unavailableReason on successful fresh recovery unless explicitly supplied
  if (!incomingIsStale && extra.unavailableReason === undefined) {
    delete merged.unavailableReason;
  }

  // Drop stale notificationId only if source URL changed and incoming record supplied no notificationId
  if (
    extra.notificationId === undefined &&
    base.sourceUrl &&
    nextSourceUrl &&
    nextSourceUrl !== base.sourceUrl
  ) {
    delete merged.notificationId;
  }

  return merged;
}

export async function fetchBuffer(url, opts = {}) {
  const {
    maxBytes = MAX_HTML_BYTES,
    accept = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    referer,
    timeoutMs = FETCH_TIMEOUT_MS,
    maxRetries = 2,
    retryBaseDelayMs = 400,
    fetchImpl = fetch,
  } = opts;

  let lastErr = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, {
        method: 'GET',
        signal: controller.signal,
        headers: buildBrowserHeaders(referer, accept),
        redirect: 'follow',
      });
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status} from ${url}`);
        // Retry only HTTP 5xx server errors; never retry permanent HTTP 4xx failures
        err.retryable = res.status >= 500 && res.status <= 599;
        throw err;
      }
      const contentLength = Number(res.headers.get('content-length') || 0);
      if (contentLength > maxBytes) {
        const err = new Error(`Response too large: ${contentLength}`);
        err.retryable = false;
        throw err;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.byteLength > maxBytes) {
        const err = new Error(`Body too large: ${buf.byteLength}`);
        err.retryable = false;
        throw err;
      }
      return buf;
    } catch (err) {
      lastErr = err;
      const isPermanent = err && err.retryable === false;
      const isTransientStatus = Boolean(err && err.retryable === true);
      const isTransientNetwork = Boolean(
        err &&
          (err.name === 'AbortError' ||
            err.name === 'TimeoutError' ||
            err.name === 'TypeError' ||
            /timeout|aborted|ECONNRESET|ETIMEDOUT|EAI_AGAIN|fetch failed/i.test(String(err.message || '')))
      );
      if (isPermanent || attempt >= maxRetries || (!isTransientStatus && !isTransientNetwork)) {
        throw err;
      }
      const delayMs = retryBaseDelayMs * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr || new Error(`Failed to fetch ${url}`);
}

function cleanHtmlText(str) {
  return str
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;?/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickNumber(text, patterns) {
  for (const re of patterns) {
    const m = re.exec(text);
    if (m && m[1]) {
      const n = Number(m[1].replace(/,/g, ''));
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/*  Zero-dependency PDF text extractor (ToUnicode CMaps + ObjStm + Layout)    */
/* -------------------------------------------------------------------------- */

function unescapePdfLiteral(str) {
  return str
    .replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)))
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\b/g, '\b')
    .replace(/\\f/g, '\f')
    .replace(/\\\r?\n/g, '')
    .replace(/\\([()\\])/g, '$1');
}

function parsePdfObjects(pdfBuffer) {
  const latin1 = pdfBuffer.toString('latin1');
  const objs = new Map();
  const objRe = /(\d+)\s+(\d+)\s+obj\b/g;
  let m;

  while ((m = objRe.exec(latin1)) !== null) {
    const id = Number(m[1]);
    const bodyStart = m.index + m[0].length;
    const endObj = latin1.indexOf('endobj', bodyStart);
    if (endObj === -1) continue;
    const rawBody = latin1.slice(bodyStart, endObj);

    const streamMarker = /\bstream(?:\r\n|\n|\r)/.exec(rawBody);
    const dictOpenIdx = rawBody.indexOf('<<');
    if (streamMarker && dictOpenIdx !== -1 && dictOpenIdx < streamMarker.index) {
      const dict = rawBody.slice(0, streamMarker.index);
      const dataStart = bodyStart + streamMarker.index + streamMarker[0].length;
      const endStRel = rawBody.lastIndexOf('endstream');
      if (endStRel !== -1 && bodyStart + endStRel >= dataStart) {
        let dataEnd = bodyStart + endStRel;
        while (dataEnd > dataStart && (pdfBuffer[dataEnd - 1] === 10 || pdfBuffer[dataEnd - 1] === 13)) {
          dataEnd--;
        }
        let data = pdfBuffer.subarray(dataStart, dataEnd);
        if (/\/FlateDecode\b/.test(dict)) {
          try {
            data = zlib.inflateSync(data);
          } catch {
            // Try raw deflate fallback for non-standard zlib headers
            try {
              data = zlib.inflateRawSync(data);
            } catch {
              // Keep raw bytes if stream cannot be inflated
            }
          }
        }
        objs.set(id, { dict, data });
        continue;
      }
    }

    objs.set(id, { dict: rawBody, data: null });
  }

  // Expand PDF 1.5+ compressed Object Streams (/Type /ObjStm)
  for (const [, obj] of [...objs.entries()]) {
    if (!/\/Type\s*\/ObjStm\b/.test(obj.dict) || !obj.data) continue;
    const firstMatch = /\/First\s+(\d+)/.exec(obj.dict);
    const nMatch = /\/N\s+(\d+)/.exec(obj.dict);
    if (!firstMatch || !nMatch) continue;
    const first = Number(firstMatch[1]);
    const count = Number(nMatch[1]);
    const decoded = obj.data.toString('latin1');
    const headerNums = decoded.slice(0, first).trim().split(/\s+/).map(Number);
    const body = decoded.slice(first);
    for (let i = 0; i < count; i++) {
      const subId = headerNums[i * 2];
      const relOffset = headerNums[i * 2 + 1];
      const nextOffset = i + 1 < count ? headerNums[(i + 1) * 2 + 1] : body.length;
      if (!Number.isFinite(subId) || !Number.isFinite(relOffset) || !Number.isFinite(nextOffset)) continue;
      if (!objs.has(subId)) {
        objs.set(subId, { dict: body.slice(relOffset, nextOffset), data: null });
      }
    }
  }

  return objs;
}

function decodeUtf16Hex(hex) {
  const clean = hex.replace(/\s+/g, '');
  if (clean.length === 2) return String.fromCharCode(parseInt(clean, 16));
  let out = '';
  for (let i = 0; i + 3 < clean.length; i += 4) {
    out += String.fromCharCode(parseInt(clean.slice(i, i + 4), 16));
  }
  return out;
}

function parseToUnicodeCMap(cmapText) {
  const map = new Map();
  let codeHexLen = 4;

  const csMatch = /begincodespacerange([\s\S]*?)endcodespacerange/.exec(cmapText);
  if (csMatch) {
    const pair = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/.exec(csMatch[1]);
    if (pair) codeHexLen = pair[1].length;
  }

  for (const bm of cmapText.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const pm of bm[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
      const src = pm[1].toUpperCase();
      codeHexLen = src.length;
      map.set(src, decodeUtf16Hex(pm[2]));
    }
  }

  for (const bm of cmapText.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const rm of bm[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:<([0-9A-Fa-f]+)>|\[([^\]]+)\])/g)) {
      const lo = parseInt(rm[1], 16);
      const hi = parseInt(rm[2], 16);
      const width = rm[1].length;
      codeHexLen = width;
      if (hi - lo > 4096) continue; // guard against malformed huge ranges
      if (rm[3]) {
        const dstStart = parseInt(rm[3], 16);
        for (let c = lo; c <= hi; c++) {
          map.set(c.toString(16).toUpperCase().padStart(width, '0'), String.fromCodePoint(dstStart + (c - lo)));
        }
      } else if (rm[4]) {
        const arr = [...rm[4].matchAll(/<([0-9A-Fa-f]+)>/g)].map((x) => x[1]);
        for (let i = 0; i < arr.length && lo + i <= hi; i++) {
          map.set((lo + i).toString(16).toUpperCase().padStart(width, '0'), decodeUtf16Hex(arr[i]));
        }
      }
    }
  }

  return { map, codeHexLen };
}

function decodeHexStringWithCMap(hex, cmapInfo) {
  const clean = hex.replace(/\s+/g, '').toUpperCase();
  if (!clean) return '';
  if (!cmapInfo || cmapInfo.map.size === 0) {
    let out = '';
    for (let i = 0; i + 1 < clean.length; i += 2) {
      const code = parseInt(clean.slice(i, i + 2), 16);
      if (code >= 32 && code <= 126) out += String.fromCharCode(code);
    }
    return out;
  }
  const step = cmapInfo.codeHexLen || 4;
  let out = '';
  for (let i = 0; i + step - 1 < clean.length; i += step) {
    const k = clean.slice(i, i + step);
    const mapped = cmapInfo.map.get(k);
    if (mapped !== undefined) out += mapped;
  }
  return out;
}

function decodePdfTextStream(inflatedLatin1, localFonts = null, fallbackCmap = null) {
  const positioned = [];
  const sequential = [];
  let curCmap = fallbackCmap;
  let hasTm = false;
  let usesNegativeYScale = /0?\.\d+\s+0(?:\.0+)?\s+0(?:\.0+)?\s+-\d/.test(inflatedLatin1);

  const blocks = inflatedLatin1.split(/\bBT\b/);
  for (let b = 1; b < blocks.length; b++) {
    const blk = blocks[b].split(/\bET\b/)[0];
    let text = '';
    let tx = 0;
    let ty = 0;
    let blockHasTm = false;
    let seqLine = '';

    const tokRe =
      /\/([A-Za-z0-9_.\-]+)\s+[\d.]+\s+Tf|(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+Tm|(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(?:Td|TD)|<([0-9A-Fa-f\s]+)>|\(([^()\\]*(?:\\.[^()\\]*)*)\)|\bT\*|(-?\d+(?:\.\d+)?)\s*(?=[<(])/g;
    let t;
    while ((t = tokRe.exec(blk)) !== null) {
      if (t[1]) {
        curCmap = localFonts?.get(t[1]) || curCmap;
      } else if (t[6] !== undefined) {
        hasTm = true;
        blockHasTm = true;
        tx = Number(t[6]);
        ty = Number(t[7]);
      } else if (t[8] !== undefined && t[9] !== undefined) {
        const dx = Number(t[8]);
        const dy = Number(t[9]);
        if (Math.abs(dy) > 3) {
          const cleanSeq = seqLine.replace(/\s+/g, ' ').trim();
          if (cleanSeq) sequential.push(cleanSeq);
          seqLine = '';
        } else if (dx > 18 && seqLine && !seqLine.endsWith(' ')) {
          seqLine += ' ';
        }
      } else if (t[10] !== undefined) {
        const s = decodeHexStringWithCMap(t[10], curCmap);
        text += s;
        seqLine += s;
      } else if (t[11] !== undefined) {
        const s = unescapePdfLiteral(t[11]);
        text += s;
        seqLine += s;
      } else if (t[0] === 'T*') {
        const cleanSeq = seqLine.replace(/\s+/g, ' ').trim();
        if (cleanSeq) sequential.push(cleanSeq);
        seqLine = '';
      } else if (t[12] !== undefined && Number(t[12]) < -120) {
        text += ' ';
        seqLine += ' ';
      }
    }

    const cleanBlock = text.replace(/\s+/g, ' ').trim();
    if (blockHasTm && cleanBlock) {
      positioned.push({ x: tx, y: ty, text: cleanBlock });
    }
    const cleanSeq = seqLine.replace(/\s+/g, ' ').trim();
    if (cleanSeq) sequential.push(cleanSeq);
  }

  if (hasTm && positioned.length >= 3) {
    const rows = [];
    for (const item of positioned) {
      let row = rows.find((r) => Math.abs(r.y - item.y) <= 3);
      if (!row) {
        row = { y: item.y, cells: [] };
        rows.push(row);
      }
      row.cells.push(item);
    }
    rows.sort((a, b) => (usesNegativeYScale ? a.y - b.y : b.y - a.y));
    return rows
      .map((r) =>
        r.cells
          .sort((a, b) => a.x - b.x)
          .map((c) => c.text)
          .join(' | ')
      )
      .join('\n');
  }

  return sequential.join('\n');
}

export function extractPdfPagesFromBuffer(pdfBuffer) {
  if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new Error('Invalid PDF header');
  }
  const objs = parsePdfObjects(pdfBuffer);

  // 1. Collect Font objId -> parsed ToUnicode CMap
  const fontCmaps = new Map();
  for (const [id, obj] of objs) {
    const tuMatch = /\/ToUnicode\s+(\d+)\s+\d+\s+R/.exec(obj.dict);
    if (!tuMatch) continue;
    const cmapObj = objs.get(Number(tuMatch[1]));
    if (cmapObj?.data) {
      const parsed = parseToUnicodeCMap(cmapObj.data.toString('latin1'));
      if (parsed.map.size > 0) fontCmaps.set(id, parsed);
    }
  }

  // 2. Collect Resource dicts (/Font << /F1 11 0 R ... >>)
  const parseInlineFontMap = (dictText) => {
    const fm = /\/Font\s*<<([\s\S]*?)>>/.exec(dictText);
    if (!fm) return null;
    const map = new Map();
    for (const ref of fm[1].matchAll(/\/([A-Za-z0-9_.\-]+)\s+(\d+)\s+\d+\s+R/g)) {
      const cm = fontCmaps.get(Number(ref[2]));
      if (cm) map.set(ref[1], cm);
    }
    return map.size ? map : null;
  };

  const resourceFontMaps = new Map();
  for (const [id, obj] of objs) {
    const localMap = parseInlineFontMap(obj.dict);
    if (localMap) resourceFontMaps.set(id, localMap);
  }

  const fallbackCmap = fontCmaps.size === 1 ? [...fontCmaps.values()][0] : null;
  const pages = [];

  // 3. Extract each /Type /Page object in document order
  const pageObjs = [...objs.entries()]
    .filter(([, obj]) => /\/Type\s*\/Page\b(?!s)/.test(obj.dict))
    .sort(([a], [b]) => a - b);

  for (const [, pageObj] of pageObjs) {
    let localFonts = parseInlineFontMap(pageObj.dict);
    if (!localFonts) {
      const resRef = /\/Resources\s+(\d+)\s+\d+\s+R/.exec(pageObj.dict);
      if (resRef) localFonts = resourceFontMaps.get(Number(resRef[1])) || null;
    }

    const arrMatch = /\/Contents\s*\[([^\]]+)\]/.exec(pageObj.dict);
    const singleMatch = /\/Contents\s*(\d+)\s+\d+\s+R/.exec(pageObj.dict);
    const contentIds = arrMatch
      ? [...arrMatch[1].matchAll(/(\d+)\s+\d+\s+R/g)].map((x) => Number(x[1]))
      : singleMatch
        ? [Number(singleMatch[1])]
        : [];

    const chunks = [];
    for (const cid of contentIds) {
      const st = objs.get(cid);
      if (!st?.data) continue;
      const decoded = decodePdfTextStream(st.data.toString('latin1'), localFonts, fallbackCmap);
      if (decoded) chunks.push(decoded);
    }
    if (chunks.length) pages.push(chunks.join('\n'));
  }

  // Fallback scan if /Page references could not be resolved
  if (pages.length === 0) {
    for (const [, obj] of objs) {
      if (!obj.data || /\/Type\s*\/ObjStm\b/.test(obj.dict)) continue;
      const latin1 = obj.data.toString('latin1');
      if (!latin1.includes('BT') || !latin1.includes('ET')) continue;
      const decoded = decodePdfTextStream(latin1, null, fallbackCmap);
      if (decoded) pages.push(decoded);
    }
  }

  return pages;
}

export function extractAllTextFromPdf(pdfBuffer) {
  return extractPdfPagesFromBuffer(pdfBuffer).join('\n\n');
}

/* -------------------------------------------------------------------------- */
/*  Zero-dependency XLSX unzip & XML parser (PBS Weekly SPI Annex)            */
/* -------------------------------------------------------------------------- */

function unzipXlsx(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) throw new Error('Invalid XLSX/ZIP archive (EOCD not found)');

  const cdOffset = buf.readUInt32LE(eocd + 16);
  const cdEntries = buf.readUInt16LE(eocd + 10);
  let pos = cdOffset;
  const files = {};

  for (let i = 0; i < cdEntries; i++) {
    if (pos + 46 > buf.length || buf.readUInt32LE(pos) !== 0x02014b50) break;
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const lhOffset = buf.readUInt32LE(pos + 42);
    const name = buf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    const lhNameLen = buf.readUInt16LE(lhOffset + 26);
    const lhExtraLen = buf.readUInt16LE(lhOffset + 28);
    const dataStart = lhOffset + 30 + lhNameLen + lhExtraLen;
    const comp = buf.subarray(dataStart, dataStart + compSize);
    files[name] = method === 8 ? zlib.inflateRawSync(comp) : comp;
    pos += 46 + nameLen + extraLen + commentLen;
  }

  return files;
}

function colLettersToIndex(col) {
  let idx = 0;
  for (let i = 0; i < col.length; i++) {
    idx = idx * 26 + (col.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function indexToColLetters(idx) {
  let n = idx + 1;
  let col = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col;
}

function parseSharedStrings(xml) {
  const out = [];
  for (const m of xml.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
    const text = [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join('');
    out.push(
      text
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#xA;/g, ' ')
    );
  }
  return out;
}

function parseWorksheetRows(xml, shared) {
  const rows = [];
  for (const rm of xml.matchAll(/<row[^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
    const rnum = Number(rm[1]);
    const cells = {};
    // Handles both self-closing empty cells (<c r="E3" s="31"/>) and value cells (<c ...><v>...</v></c>)
    for (const cm of rm[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cm[1];
      const inner = cm[2] || '';
      const rMatch = /\br="([A-Z]+)\d+"/.exec(attrs);
      if (!rMatch) continue;
      const vm = /<v>([\s\S]*?)<\/v>/.exec(inner);
      if (!vm) continue;
      const tMatch = /\bt="([^"]+)"/.exec(attrs);
      let val = vm[1];
      if (tMatch && tMatch[1] === 's') {
        val = shared[Number(val)] ?? val;
      }
      cells[rMatch[1]] = val;
    }
    rows.push({ rnum, cells });
  }
  return rows;
}

function toPosNum(val) {
  if (val === undefined || val === null) return null;
  const cleaned = String(val).replace(/,/g, '').trim();
  if (!cleaned || /^n\.?a\.?$/i.test(cleaned) || cleaned === '-') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/* -------------------------------------------------------------------------- */
/*  1. OGRA Official Fuel Notifications (ogra.org.pk ONLY)                    */
/* -------------------------------------------------------------------------- */

const OGRA_MAX_STALE_DAYS = 14;
const OGRA_MAX_FUTURE_DAYS = 2;

function extractNotificationIdFromUrl(url) {
  const m = /\/download\/(\d+)/i.exec(String(url || ''));
  return m ? m[1] : null;
}

function isValidOgraEffectiveDate(isoDate, referencePktIso = getTodayPKT()) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return { valid: false, stale: false, reason: 'missing or malformed effective date' };
  }
  const diffDays = diffCalendarDaysPkt(isoDate, `${referencePktIso}T12:00:00+05:00`);
  if (diffDays === null) {
    return { valid: false, stale: false, reason: 'invalid calendar date' };
  }
  if (diffDays < -OGRA_MAX_FUTURE_DAYS) {
    return { valid: false, stale: false, reason: `effective date ${isoDate} is unexpectedly in the future` };
  }
  if (diffDays > OGRA_MAX_STALE_DAYS) {
    return { valid: true, stale: true, reason: `notification effective date ${isoDate} is ${diffDays} days old` };
  }
  return { valid: true, stale: false, reason: null };
}

/**
 * Parses and strictly verifies OGRA fuel notification text extracted from a PDF.
 * Separates Petrol (MS) and High Speed Diesel (HSD) strictly from Hi-Octane, Kerosene, CNG, and LPG.
 * Never invents missing dates or prices.
 */
export function parseOgraFuelNotification(text, meta = {}) {
  const sourceUrl = meta.sourceUrl || null;
  const notificationId = meta.notificationId || extractNotificationIdFromUrl(sourceUrl);
  const referencePktIso = meta.referencePktIso || getTodayPKT();
  const safeText = typeof text === 'string' ? text : '';
  const rejected = [];
  const verified = {};

  if (!safeText.trim()) {
    return {
      notificationId,
      sourceUrl,
      items: {},
      rejected: [{ fuel: 'all', reason: 'PDF contained no extractable text' }],
    };
  }

  // Split text per fuel section so Petrol numbers never bleed into Diesel and vice versa
  const extractSection = (headingRe) => {
    const match = headingRe.exec(safeText);
    if (!match) return null;
    const start = match.index;
    const rest = safeText.slice(start + match[0].length);
    const nextHeading = /\b(?:PETROL\s*\(MS\)\s*Price|Diesel\s*\(HSD\)\s*Price|High\s+Speed\s+Diesel\s+Price|Hi[\-\s]?Octane|Kerosene|SKO|LPG|CNG)\b/i.exec(rest);
    return nextHeading ? safeText.slice(start, start + match[0].length + nextHeading.index) : safeText.slice(start);
  };

  const extractFuelFromSection = ({ key, label, headingRe, totalPatterns, calcPatterns, roundPatterns }) => {
    const section = extractSection(headingRe);
    if (!section) {
      rejected.push({ fuel: key, reason: `${label} section not found in PDF` });
      return;
    }

    // Require explicit PDF-internal effective date (never silently trust listing HTML)
    const dateRaw =
      (/Effective\s+(?:Dated\s+)?([A-Za-z]+\s+\d{1,2},?\s*\d{4})/i.exec(section) || [])[1] ||
      (/Price\s+Components\s*\|\s*Unit\s*\|\s*(\d{1,2}[\s\-][A-Za-z]{3,9}[\s\-]\d{2,4})/i.exec(section) || [])[1] ||
      (/(\d{1,2}-[A-Za-z]{3}-\d{2})\b/.exec(section) || [])[1] ||
      null;
    const effectiveDate = dateRaw ? parseDateToISO(dateRaw) : null;
    const dateCheck = isValidOgraEffectiveDate(effectiveDate, referencePktIso);
    if (!dateCheck.valid) {
      rejected.push({ fuel: key, reason: `${label}: ${dateCheck.reason}` });
      return;
    }

    // Verify RS/LTR unit explicitly appears on the sheet/total row
    if (!/\bRS\/LTR\b|\bRs\.?\s*\/\s*L(?:tr|itre)\b/i.test(section)) {
      rejected.push({ fuel: key, reason: `${label}: missing RS/LTR unit verification` });
      return;
    }

    const price = pickNumber(section, totalPatterns);
    if (price === null || !isSafePrice(key, price, null)) {
      rejected.push({ fuel: key, reason: `${label}: final notified price missing or outside safety bounds (${price})` });
      return;
    }

    // Optional arithmetic cross-check: Total Calculated + Rounding-off Adjustment ≈ Total Price
    const calcPrice = calcPatterns ? pickNumber(section, calcPatterns) : null;
    const roundMatch = roundPatterns ? roundPatterns.map((re) => re.exec(section)).find(Boolean) : null;
    const rounding = roundMatch ? Number(roundMatch[1].replace(/,/g, '')) : null;
    let formulaVerified = null;
    if (calcPrice !== null && Number.isFinite(rounding)) {
      const expected = Math.round((calcPrice + rounding) * 100) / 100;
      formulaVerified = Math.abs(expected - price) <= 0.05;
      if (!formulaVerified) {
        rejected.push({
          fuel: key,
          reason: `${label}: formula mismatch (calculated ${calcPrice} + rounding ${rounding} = ${expected} != ${price})`,
        });
        return;
      }
    }

    verified[key] = createRateRecord({
      price,
      unit: 'litre',
      currency: 'PKR',
      sourceName: 'OGRA (Official Notification PDF)',
      sourceUrl,
      sourceClassification: 'official',
      rateCategory: key,
      effectiveDate,
      notificationId,
      dataStatus: dateCheck.stale ? 'stale' : 'official',
      note: dateCheck.stale ? dateCheck.reason : formulaVerified ? 'Formula cross-checked (calculated + rounding = total)' : null,
      maxFreshDays: OGRA_MAX_STALE_DAYS,
    });
  };

  extractFuelFromSection({
    key: 'petrol',
    label: 'Petrol (MS)',
    headingRe: /PETROL\s*\(MS\)\s*Price/i,
    totalPatterns: [
      /Total\s+Petrol\s+Price\s*\(excl\.?\s*Secondary[^|]{0,30}\|\s*RS\/LTR\s*\|\s*[^|]{0,40}\|\s*(\d{2,3}\.\d{2})/i,
      /Total\s+Petrol\s+Price[\s\S]{0,120}?RS\/LTR[\s\S]{0,40}?(\d{2,3}\.\d{2})/i,
    ],
    calcPatterns: [
      /Total\s+Calculated\s+Petrol\s+Price[\s\S]{0,80}?(\d{2,3}\.\d{2})/i,
    ],
    roundPatterns: [
      /Rounding-off\s+Adjustment\s*\|\s*RS\/LTR\s*\|\s*[A-Z]\s*\|\s*(-?\d+\.\d{2})/i,
    ],
  });

  extractFuelFromSection({
    key: 'diesel',
    label: 'Diesel (HSD)',
    headingRe: /Diesel\s*\(HSD\)\s*Price|High\s+Speed\s+Diesel\s*Price/i,
    totalPatterns: [
      /Total\s+Diesel\s+Price\s*\(excl\.?\s*Secondary[^|]{0,30}\|\s*RS\/LTR\s*\|\s*[^|]{0,40}\|\s*(\d{2,3}\.\d{2})/i,
      /Total\s+Diesel\s+Price[\s\S]{0,120}?RS\/LTR[\s\S]{0,40}?(\d{2,3}\.\d{2})/i,
    ],
    calcPatterns: [
      /Total(?:\s+Total)?\s+Calculated\s+Diesel\s+Price[\s\S]{0,80}?(\d{2,3}\.\d{2})/i,
    ],
    roundPatterns: [
      /Rounding-off\s+Adjustment\s*\|\s*RS\/LTR\s*\|\s*[A-Z]\s*\|\s*(-?\d+\.\d{2})/i,
    ],
  });

  // LPG official OGRA notification check (kept strictly distinct from Petrol/Diesel)
  if (/\bLPG\b/i.test(safeText) && !/PETROL\s*\(MS\)/i.test(safeText)) {
    const lpgDateRaw =
      (/Effective\s+(?:Dated\s+)?([A-Za-z]+\s+\d{1,2},?\s*\d{4})/i.exec(safeText) || [])[1] ||
      (/(\d{1,2}-[A-Za-z]{3}-\d{2,4})\b/.exec(safeText) || [])[1] ||
      null;
    const lpgDate = lpgDateRaw ? parseDateToISO(lpgDateRaw) : null;
    const lpgDateCheck = isValidOgraEffectiveDate(lpgDate, referencePktIso);
    if (lpgDateCheck.valid) {
      const lpgKg = pickNumber(safeText, [
        /Consumer\s+Price[^\d]{0,60}Rs\.?\s*(\d{2,3}\.\d{2})\s*\/\s*kg/i,
        /Maximum\s+Consumer\s+Price[^\d]{0,80}(\d{2,3}\.\d{2})/i,
      ]);
      if (lpgKg && isSafePrice('lpg-per-kg', lpgKg, null)) {
        verified['lpg-per-kg'] = createRateRecord({
          price: lpgKg,
          unit: 'kg',
          currency: 'PKR',
          sourceName: 'OGRA (Official LPG Notification PDF)',
          sourceUrl,
          sourceClassification: 'official',
          rateCategory: 'lpg-per-kg',
          effectiveDate: lpgDate,
          notificationId,
          dataStatus: lpgDateCheck.stale ? 'stale' : 'official',
        });
        verified['lpg-cylinder'] = createRateRecord({
          price: Math.round(lpgKg * 11.8 * 100) / 100,
          unit: '11.8 kg',
          currency: 'PKR',
          sourceName: 'Derived from OGRA LPG Notification (× 11.8 kg)',
          sourceUrl,
          sourceClassification: 'derived',
          rateCategory: 'lpg-cylinder',
          effectiveDate: lpgDate,
          notificationId,
          calculationBasis: 'OGRA LPG per kg × 11.8 kg domestic cylinder',
          dataStatus: lpgDateCheck.stale ? 'stale' : 'derived',
        });
      }
    }
  }

  return { notificationId, sourceUrl, items: verified, rejected };
}

export function extractOgraFuelFromPdfBuffer(pdfBuffer, meta = {}) {
  const text = extractAllTextFromPdf(pdfBuffer);
  return parseOgraFuelNotification(text, meta);
}

async function fetchOgraFuelAndLpg() {
  const results = {};
  const rejectedLog = [];
  const listingUrl = 'https://www.ogra.org.pk/price-publications';
  const html = (
    await fetchBuffer(listingUrl, {
      maxBytes: MAX_HTML_BYTES,
      accept: 'text/html',
      referer: 'https://www.ogra.org.pk/',
    })
  ).toString('utf8');

  const pdfLinks = [];
  const linkRe = /href="(https:\/\/www\.ogra\.org\.pk\/download\/\d+\?lang=en)"/gi;
  let m;
  while ((m = linkRe.exec(html)) !== null) {
    if (!pdfLinks.includes(m[1])) pdfLinks.push(m[1]);
  }

  for (const pdfUrl of pdfLinks.slice(0, 6)) {
    const notificationId = extractNotificationIdFromUrl(pdfUrl);
    try {
      const pdfBuf = await fetchBuffer(pdfUrl, {
        maxBytes: MAX_PDF_BYTES,
        accept: 'application/pdf',
        referer: listingUrl,
      });
      const parsed = extractOgraFuelFromPdfBuffer(pdfBuf, { sourceUrl: pdfUrl, notificationId });
      for (const [slug, rec] of Object.entries(parsed.items)) {
        // Prefer the newest verified non-stale official record; never overwrite with older date
        if (!results[slug] || (rec.effectiveDate && (!results[slug].date || rec.effectiveDate > results[slug].date))) {
          // Reject stale records from replacing missing current rates
          if (rec.isStale) {
            rejectedLog.push({
              notificationId,
              fuel: slug,
              reason: `stale notification (${rec.effectiveDate})`,
            });
            continue;
          }
          results[slug] = {
            price: rec.price,
            date: rec.effectiveDate,
            sourceUrl: pdfUrl,
            notificationId,
            sourceClassification: rec.sourceClassification,
            dataStatus: rec.dataStatus,
            isOfficial: rec.isOfficial,
            isDerived: rec.isDerived,
            note: rec.note || null,
          };
        }
      }
      if (parsed.rejected.length > 0 && (!results.petrol || !results.diesel)) {
        rejectedLog.push({ notificationId, details: parsed.rejected });
      }
      if (results.petrol && results.diesel) break;
    } catch (err) {
      rejectedLog.push({ notificationId, error: err.message });
      console.warn(`[ogra] skipped ${pdfUrl}: ${err.message}`);
    }
  }

  return {
    sourceUrl: listingUrl,
    pdfCount: pdfLinks.length,
    items: results,
    rejectedLog,
  };
}

/* -------------------------------------------------------------------------- */
/*  2. PBS Weekly Sensitive Price Indicator (SPI) Excel Annex                 */
/* -------------------------------------------------------------------------- */

export const PBS_ITEM_RULES = [
  // Rashan (verified against PBS Weekly SPI Annex item units)
  { slug: 'atta', match: (d) => /^wheat flour bag$/i.test(d), factor: 0.5, sourcePack: '20 kg bag', targetUnit: '10 kg' },
  { slug: 'basmati-chawal', match: (d) => /rice basmati broken/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'aam-chawal', match: (d) => /rice irri-?6\/9/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'bara-gosht', match: (d) => /^beef with bone/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'chhota-gosht', match: (d) => /^mutton\b/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'chicken', match: (d) => /chicken farm broiler/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'doodh', match: (d) => /^milk fresh/i.test(d), factor: 1, sourcePack: '1 litre', targetUnit: 'litre' },
  { slug: 'dahi', match: (d) => /^curd\s*\(dahi\)/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'anda', match: (d) => /^eggs hen/i.test(d), factor: 1, sourcePack: '1 dozen', targetUnit: 'dozen' },
  { slug: 'cooking-oil', match: (d) => /cooking oil dalda.*5\s*litre/i.test(d), factor: 0.2, sourcePack: '5 litre tin', targetUnit: 'litre' },
  { slug: 'ghee', match: (d) => /vegetable ghee dalda.*1\s*kg pouch/i.test(d), factor: 1, sourcePack: '1 kg pouch', targetUnit: 'kg' },
  { slug: 'daal-masoor', match: (d) => /^pulse masoor/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'daal-moong', match: (d) => /^pulse moong/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'daal-mash', match: (d) => /^pulse mash/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'daal-chana', match: (d) => /^pulse gram/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'cheeni', match: (d) => /^sugar refined/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'gur', match: (d) => /^gur\b/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'namak', match: (d) => /salt powdered.*800\s*gm/i.test(d), factor: 1 / 0.8, sourcePack: '800 gm packet', targetUnit: 'kg' },
  { slug: 'chai-patti', match: (d) => /tea lipton.*190\s*gm/i.test(d), factor: 1 / 0.19, sourcePack: '190 gm packet', targetUnit: 'kg' },
  // Core Sabzi (official consumer retail prices across all 8 cities)
  { slug: 'aloo', match: (d) => /^potatoes$/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'pyaz', match: (d) => /^onions$/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'tamatar', match: (d) => /^tomatoes$/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  { slug: 'lehsan', match: (d) => /^garlic\s*\(lehsun\)$/i.test(d), factor: 1, sourcePack: '1 kg', targetUnit: 'kg' },
  // Phal (official per-dozen rate — card unit is dozen, zero conversion guessing)
  { slug: 'kela', match: (d) => /^bananas\s*\(kela\)/i.test(d), factor: 1, sourcePack: '1 dozen', targetUnit: 'dozen' },
];

const PBS_CITY_HEADER_MAP = {
  karachi: 'Karachi',
  lahore: 'Lahore',
  islamabad: 'Islamabad',
  rawalpindi: 'Rawalpindi',
  faisalabad: 'Faisalabad',
  multan: 'Multan',
  peshawar: 'Peshawar',
  quetta: 'Quetta',
  gujranwala: 'Gujranwala',
  sialkot: 'Sialkot',
  sargodha: 'Sargodha',
  bahawalpur: 'Bahawalpur',
  hyderabad: 'Hyderabad',
  sukkur: 'Sukkur',
  larkana: 'Larkana',
  bannu: 'Bannu',
  khuzdar: 'Khuzdar',
};

async function fetchPbsSpiXlsx() {
  const homeUrl = 'https://www.pbs.gov.pk/';
  const homeHtml = (
    await fetchBuffer(homeUrl, { maxBytes: MAX_HTML_BYTES, accept: 'text/html' })
  ).toString('utf8');

  const spiMatch = /https?:\/\/www\.pbs\.gov\.pk\/weekly-sensitive-price-indicator-spi-for-the-week-ended-on-[^"'\s>]+/i.exec(homeHtml);
  if (!spiMatch) throw new Error('Latest SPI report link not found on pbs.gov.pk homepage');
  const spiPageUrl = spiMatch[0];

  const spiHtml = (
    await fetchBuffer(spiPageUrl, { maxBytes: MAX_HTML_BYTES, accept: 'text/html', referer: homeUrl })
  ).toString('utf8');

  const xlsxMatch = /https?:\/\/www\.pbs\.gov\.pk\/[^"'\s>]*Annex_[\d.]+\.xlsx/i.exec(spiHtml);
  if (!xlsxMatch) throw new Error(`Annex_*.xlsx link not found on ${spiPageUrl}`);
  const xlsxUrl = xlsxMatch[0];

  const dateFromFile = /Annex_(\d{1,2}\.\d{1,2}\.\d{4})\.xlsx/i.exec(xlsxUrl);
  const reportDate =
    (dateFromFile && parseDateToISO(dateFromFile[1])) ||
    parseDateToISO(spiPageUrl) ||
    null;

  const buf = await fetchBuffer(xlsxUrl, {
    maxBytes: MAX_XLSX_BYTES,
    accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,*/*',
    referer: spiPageUrl,
  });

  const files = unzipXlsx(buf);
  if (!files['xl/sharedStrings.xml'] || !files['xl/worksheets/sheet1.xml']) {
    throw new Error('Unexpected XLSX structure in PBS Annex');
  }

  const shared = parseSharedStrings(files['xl/sharedStrings.xml'].toString('utf8'));
  const s1Rows = parseWorksheetRows(files['xl/worksheets/sheet1.xml'].toString('utf8'), shared);

  const byCity = {};
  for (const c of CITIES) byCity[c] = {};
  const utilities = {};

  // Dynamically locate city AVG columns in each horizontal block of Appendix-A
  let activeCityAvgCols = {}; // { Lahore: 'Q', ... }
  let natAvgCol = null;

  for (const row of s1Rows) {
    const cells = row.cells;
    const cellA = String(cells.A || '').trim();

    if (/^SL\.?$/i.test(cellA)) {
      activeCityAvgCols = {};
      natAvgCol = null;
      for (const [col, rawLabel] of Object.entries(cells)) {
        const label = String(rawLabel || '').toLowerCase();
        if (!label) continue;
        const avgCol = indexToColLetters(colLettersToIndex(col) + 1);
        for (const [needle, cityName] of Object.entries(PBS_CITY_HEADER_MAP)) {
          if (label.includes(needle)) {
            activeCityAvgCols[cityName] = avgCol;
          }
        }
        if (label.includes('national average')) {
          natAvgCol = avgCol;
        }
      }
      continue;
    }

    // Data row: numeric serial number + description
    if (!/^\d+$/.test(cellA) || !cells.B) continue;
    const desc = String(cells.B).trim();

    // Consumer food & rashan items
    const rule = PBS_ITEM_RULES.find((r) => r.match(desc));
    if (rule) {
      for (const [cityName, avgCol] of Object.entries(activeCityAvgCols)) {
        const rawVal = toPosNum(cells[avgCol]);
        if (rawVal !== null) {
          byCity[cityName][rule.slug] = {
            price: Math.round(rawVal * rule.factor * 100) / 100,
            date: reportDate,
            sourceUrl: xlsxUrl,
          };
        }
      }
      continue;
    }

    // Utilities & fuel national average (use Block 3 where National Average column exists)
    if (natAvgCol) {
      const natVal = toPosNum(cells[natAvgCol]);
      if (natVal !== null) {
        if (/^gas charges for q1/i.test(desc)) {
          utilities['sui-gas-unit'] = {
            price: Math.round(natVal * 100) / 100,
            date: reportDate,
            sourceUrl: xlsxUrl,
            sourceClassification: 'official',
            dataStatus: 'official',
            isOfficial: true,
            unit: 'MMBTU',
            note: 'PBS SPI Q1 gas charges per MMBTU',
          };
        } else if (/^petrol super/i.test(desc)) {
          // Recorded strictly for reference — NEVER substituted for official OGRA notification
          utilities._petrolPbsSurvey = {
            price: Math.round(natVal * 100) / 100,
            date: reportDate,
            sourceUrl: xlsxUrl,
            sourceName: 'PBS Weekly SPI Retail Survey',
            sourceClassification: 'official',
            dataStatus: 'official',
            isOfficial: true,
            note: 'PBS weekly retail survey average (not OGRA notified rate)',
          };
        } else if (/^hi-?speed diesel/i.test(desc)) {
          // Recorded strictly for reference — NEVER substituted for official OGRA notification
          utilities._dieselPbsSurvey = {
            price: Math.round(natVal * 100) / 100,
            date: reportDate,
            sourceUrl: xlsxUrl,
            sourceName: 'PBS Weekly SPI Retail Survey',
            sourceClassification: 'official',
            dataStatus: 'official',
            isOfficial: true,
            note: 'PBS weekly retail survey average (not OGRA notified rate)',
          };
        } else if (/^lpg\s+11\.67\s*kg\s*cylinder/i.test(desc)) {
          const perKg = Math.round((natVal / 11.67) * 100) / 100;
          utilities['lpg-per-kg'] = {
            price: perKg,
            date: reportDate,
            sourceUrl: xlsxUrl,
            sourceClassification: 'derived',
            dataStatus: 'derived',
            isOfficial: false,
            isDerived: true,
            surveyPackSize: '11.67 kg cylinder',
            note: 'Derived from PBS 11.67 kg survey cylinder (÷11.67); not OGRA notified LPG price',
          };
          utilities['lpg-cylinder'] = {
            price: Math.round(perKg * 11.8 * 100) / 100, // Explicit 11.8 kg domestic equivalent
            date: reportDate,
            sourceUrl: xlsxUrl,
            sourceClassification: 'derived',
            dataStatus: 'derived',
            isOfficial: false,
            isDerived: true,
            surveyPackSize: '11.67 kg cylinder',
            packSize: '11.8 kg',
            note: 'Derived from PBS 11.67 kg survey cylinder converted to 11.8 kg equivalent; not OGRA notified LPG price',
          };
        }
      }
    }
  }

  // Appendix-B Section C: CNG official price per kg (for Sindh/KP/Balochistan where sold per kg)
  if (files['xl/worksheets/sheet2.xml']) {
    const s2Rows = parseWorksheetRows(files['xl/worksheets/sheet2.xml'].toString('utf8'), shared);
    let inCngSection = false;
    let avgPerKgCol = null;
    for (const row of s2Rows) {
      const cellA = String(row.cells.A || '').trim();
      if (/prices of cng/i.test(cellA)) {
        inCngSection = true;
        continue;
      }
      if (inCngSection && /^No\.?$/i.test(cellA)) {
        for (const [col, val] of Object.entries(row.cells)) {
          if (/avg\.?\s*price\s*per\s*kg/i.test(String(val || ''))) {
            avgPerKgCol = col;
          }
        }
        continue;
      }
      if (inCngSection && /^cng$/i.test(String(row.cells.B || '').trim()) && avgPerKgCol) {
        const cngPerKg = toPosNum(row.cells[avgPerKgCol]);
        if (cngPerKg !== null) {
          utilities.cng = {
            price: Math.round(cngPerKg * 100) / 100,
            date: reportDate,
            sourceUrl: xlsxUrl,
          };
        }
        break;
      }
    }
  }

  return { spiPageUrl, xlsxUrl, reportDate, byCity, utilities };
}

/* -------------------------------------------------------------------------- */
/*  3. AMIS Punjab Daily Mandi Rates (http://www.amis.pk/ — HTTP ONLY)        */
/* -------------------------------------------------------------------------- */

// Official AMIS Punjab commodities with explicit exact conversion factors:
// - default factor 0.01: Rs per 100 kg -> Rs per kg
// - factor 1: Rs per dozen -> Rs per dozen (Banana)
// - factor 0.12: Rs per 100 pieces -> Rs per dozen (Kinnow / Orange / Musambi exact math: * 12 / 100)
const AMIS_COMMODITY_RULES = [
  // Sabzi (18)
  { slug: 'aloo', patterns: [/^potato fresh$/i, /^potato store$/i] },
  { slug: 'pyaz', patterns: [/^onion$/i] },
  { slug: 'tamatar', patterns: [/^tomato$/i] },
  { slug: 'adrak', patterns: [/^ginger\s*\(thai\)$/i, /^ginger\s*\(china\)$/i] },
  { slug: 'lehsan', patterns: [/^garlic\s*\(local\)$/i, /^garlic\s*\(china\)$/i] },
  { slug: 'hari-mirch', patterns: [/^green chilli$/i] },
  { slug: 'phool-gobhi', patterns: [/^cauliflower$/i] },
  { slug: 'band-gobhi', patterns: [/^cabbage$/i] },
  { slug: 'palak', patterns: [/^spinach$/i] },
  { slug: 'baingan', patterns: [/^brinjal$/i] },
  { slug: 'kheera', patterns: [/^cucumber\s*\(kheera\)$/i] },
  { slug: 'gajar', patterns: [/^carrot$/i] },
  { slug: 'matar', patterns: [/^peas$/i] },
  { slug: 'bhindi', patterns: [/^lady finger/i] },
  { slug: 'shimla-mirch', patterns: [/^capsicum/i] },
  { slug: 'mooli', patterns: [/^radish$/i] },
  { slug: 'lauki', patterns: [/^bottle gourd/i] },
  { slug: 'lemon', patterns: [/^lemon\s*\(desi\)$/i, /^lemon\s*\(china\)$/i, /^lemon\s*\(other\)$/i] },
  // Phal (14)
  { slug: 'seb', patterns: [/^apple\s*\(golden\)$/i, /^apple\s*\(ammre\)$/i, /^apple kala kullu\s*\(madani\)$/i, /^apple kala kullu\s*\(pahari\)$/i] },
  { slug: 'kela', patterns: [/^banana\s*\(dozen\)$/i], factor: 1, minRaw: 40 },
  { slug: 'amrood', patterns: [/^guava$/i] },
  { slug: 'anaar', patterns: [/^pomegranate\s*\(kandhari\)$/i, /^pomegranate desi$/i, /^pomegranate\s*\(badana\)$/i] },
  { slug: 'angoor', patterns: [/^grapes gola$/i, /^grapes sundekhani$/i, /^grapes\s*\(other\)$/i] },
  { slug: 'papita', patterns: [/^papaya/i] },
  { slug: 'kharbooza', patterns: [/^melon$/i, /^sweet musk melon$/i] },
  { slug: 'tarbooz', patterns: [/^watermelon$/i] },
  { slug: 'aam', patterns: [/^mango\s*\(chounsa\)$/i, /^mango\s*\(sindhri\)$/i, /^mango desi$/i] },
  { slug: 'malta', patterns: [/^orange\s*\(100\s*pcs\)$/i, /^musambi\s*\(100\s*pcs\)$/i], factor: 0.12, minRaw: 300 },
  { slug: 'kinnow', patterns: [/^kinnow\s*\(100\s*pcs\)$/i], factor: 0.12, minRaw: 300 },
  { slug: 'nashpati', patterns: [/^pear$/i] },
  { slug: 'khajoor', patterns: [/^dates\s*\(aseel\)$/i, /^dates\s*\(irani\)$/i] },
  // Rashan item PBS SPI does not publish
  { slug: 'besan', patterns: [/^gram flour/i] },
];

function parseAmisHomeTable(html, sourceUrl) {
  const byCity = {};
  for (const c of PUNJAB_CITIES) byCity[c] = {};

  const dateMatch = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/.exec(html);
  const pageDate = (dateMatch && parseDateToISO(dateMatch[1])) || null;
  // AMIS homepage displays M/D/YYYY (e.g. 12/29/2026); handle US date format safely
  let normalizedDate = pageDate;
  if (dateMatch) {
    const parts = dateMatch[1].split(/[\/\-]/);
    if (parts.length === 3 && Number(parts[0]) <= 12 && Number(parts[1]) > 12) {
      normalizedDate = `${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
    }
  }

  let cityCols = null; // e.g. [{ idx: 1, city: 'Lahore' }, ...]
  for (const m of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => cleanHtmlText(c[1]));
    if (cells.length < 4) continue;

    if (/^crop\s*name$/i.test(cells[0])) {
      cityCols = [];
      for (let i = 1; i < cells.length; i++) {
        const hit = PUNJAB_CITIES.find((c) => c.toLowerCase() === cells[i].toLowerCase());
        if (hit) cityCols.push({ idx: i, city: hit });
      }
      continue;
    }

    if (!cityCols || cityCols.length === 0) continue;
    const cropName = cells[0].trim();
    const rule = AMIS_COMMODITY_RULES.find((r) => r.patterns.some((re) => re.test(cropName)));
    if (!rule) continue;

    for (const { idx, city } of cityCols) {
      const factor = rule.factor ?? 0.01;
      const minRaw = rule.minRaw ?? 200;
      const rawVal = toPosNum(cells[idx]);
      if (rawVal !== null && rawVal >= minRaw) {
        const converted = Math.round(rawVal * factor * 100) / 100;
        if (!byCity[city][rule.slug]) {
          byCity[city][rule.slug] = {
            price: converted,
            date: normalizedDate,
            sourceUrl,
            priceType: 'wholesale_mandi',
            sourceClassification: 'official',
          };
        }
      }
    }
  }

  return { date: normalizedDate, byCity };
}

function parseAmisCommodityPage(html, sourceUrl, factor = 0.01, minRaw = 200) {
  const datedMatch = /Dated:\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i.exec(html);
  const pageDate = (datedMatch && parseDateToISO(datedMatch[1])) || null;
  const cityPrices = {};

  for (const m of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => cleanHtmlText(c[1]));
    if (cells.length < 5) continue;
    const first = cells[0].replace(/^\d+\s*/, '').trim();
    const city = PUNJAB_CITIES.find((c) => c.toLowerCase() === first.toLowerCase());
    if (!city) continue;

    // Columns: [City, Graph, Min, Max, FQP, Quantity]
    const min = toPosNum(cells[2]);
    const max = toPosNum(cells[3]);
    const fqp = toPosNum(cells[4]);
    const rawVal = fqp ?? (min && max ? (min + max) / 2 : min ?? max);
    if (rawVal !== null && rawVal >= minRaw) {
      cityPrices[city] = {
        price: Math.round(rawVal * factor * 100) / 100,
        date: pageDate,
        sourceUrl,
      };
    }
  }

  return { date: pageDate, cityPrices };
}

// Target Punjab cities whose AMIS city-wise sheet (searchType=1) may lag behind
// the homepage/searchType=0 default "today" table.
const AMIS_TARGET_CITY_IDS = {
  Faisalabad: '2',
  Rawalpindi: '6',
  Multan: '7',
};

const AMIS_SABZI_SLUGS = new Set([
  'aloo', 'pyaz', 'tamatar', 'adrak', 'lehsan', 'hari-mirch',
  'phool-gobhi', 'band-gobhi', 'palak', 'baingan', 'kheera', 'gajar',
  'matar', 'bhindi', 'shimla-mirch', 'mooli', 'lauki', 'lemon',
]);
const AMIS_PHAL_SLUGS = new Set([
  'seb', 'kela', 'amrood', 'anaar', 'angoor', 'papita', 'cheeku',
  'kharbooza', 'tarbooz', 'aam', 'malta', 'kinnow', 'nashpati', 'khajoor',
]);

function isoToAmisUsDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${m[2]}/${m[3]}/${m[1]}` : null;
}

function parseAmisCityPage(html, sourceUrl) {
  const datedMatch = /Dated:\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i.exec(html);
  const pageDate = (datedMatch && parseDateToISO(datedMatch[1])) || null;
  const bestBySlug = {};

  for (const m of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => cleanHtmlText(c[1]));
    if (cells.length < 5) continue;
    const mName = /^\d+\s+(.+)$/.exec(cells[0]);
    if (!mName) continue;
    const cropName = mName[1].trim();

    // Find matching rule + exact pattern priority index so preferred varieties win
    let matchedRule = null;
    let priorityIdx = Infinity;
    for (const rule of AMIS_COMMODITY_RULES) {
      const idx = rule.patterns.findIndex((re) => re.test(cropName));
      if (idx !== -1) {
        matchedRule = rule;
        priorityIdx = idx;
        break;
      }
    }
    if (!matchedRule) continue;

    const factor = matchedRule.factor ?? 0.01;
    const minRaw = matchedRule.minRaw ?? 200;
    const min = toPosNum(cells[2]);
    const max = toPosNum(cells[3]);
    const fqp = toPosNum(cells[4]);
    const rawVal = fqp ?? (min && max ? (min + max) / 2 : min ?? max);
    if (rawVal === null || rawVal < minRaw) continue;

    const prev = bestBySlug[matchedRule.slug];
    if (!prev || priorityIdx < prev.priorityIdx) {
      bestBySlug[matchedRule.slug] = {
        priorityIdx,
        price: Math.round(rawVal * factor * 100) / 100,
        date: pageDate,
        sourceUrl,
      };
    }
  }

  const items = {};
  for (const [slug, v] of Object.entries(bestBySlug)) {
    items[slug] = { price: v.price, date: v.date, sourceUrl: v.sourceUrl };
  }
  return { date: pageDate, items };
}

async function fetchAmisCitySheetsForTargets(byCity) {
  const cityStatus = {};

  for (const [city, cityId] of Object.entries(AMIS_TARGET_CITY_IDS)) {
    const url = `http://www.amis.pk/ViewPrices.aspx?searchType=1&commodityId=${cityId}`;
    try {
      const todayHtml = (
        await fetchBuffer(url, {
          maxBytes: MAX_HTML_BYTES,
          accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          referer: 'http://www.amis.pk/BrowsePrices.aspx?searchType=1',
          timeoutMs: AMIS_TIMEOUT_MS,
        })
      ).toString('utf8');

      let parsed = parseAmisCityPage(todayHtml, url);
      let todayPublished = Object.keys(parsed.items).length > 0;

      // If AMIS has not published today's sheet for this city yet, step back up to 3 days
      // via fast ASP.NET date POST (RatesNotAvailable.aspx can take >60s to respond).
      if (!todayPublished) {
        const form = new URLSearchParams();
        for (const hm of todayHtml.matchAll(/<input[^>]*type=["']hidden["'][^>]*name=["']([^"']+)["'][^>]*value=["']([^"']*)["']/gi)) {
          form.set(hm[1], hm[2]);
        }
        const baseDate = new Date(`${parsed.date}T12:00:00Z`);
        for (let daysBack = 1; daysBack <= 3; daysBack++) {
          const d = new Date(baseDate.getTime() - daysBack * 86400_000);
          const candidateIso = d.toISOString().slice(0, 10);
          const usDate = isoToAmisUsDate(candidateIso);
          if (!usDate) continue;
          const postForm = new URLSearchParams(form);
          postForm.set('ctl00$cphPage$DateTextBox', usDate);
          postForm.set('ctl00$cphPage$ReminderButton', 'Show prices');
          const res = await fetch(url, {
            method: 'POST',
            headers: {
              ...buildBrowserHeaders(url, 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'),
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: postForm.toString(),
            signal: AbortSignal.timeout(AMIS_TIMEOUT_MS),
          });
          if (res.ok) {
            const postHtml = await res.text();
            const postParsed = parseAmisCityPage(postHtml, url);
            if (Object.keys(postParsed.items).length > 0) {
              parsed = postParsed;
              break;
            }
          }
        }
      }

      if (!byCity[city]) byCity[city] = {};
      for (const [slug, hit] of Object.entries(parsed.items)) {
        if (!byCity[city][slug]) {
          byCity[city][slug] = hit;
        }
      }

      const sabziLive = Object.keys(parsed.items).filter((s) => AMIS_SABZI_SLUGS.has(s)).length;
      const phalLive = Object.keys(parsed.items).filter((s) => AMIS_PHAL_SLUGS.has(s)).length;
      cityStatus[city] = {
        url,
        date: parsed.date,
        todayPublished,
        sabzi: sabziLive,
        phal: phalLive,
        total: Object.keys(parsed.items).length,
      };
    } catch (err) {
      cityStatus[city] = { url, error: err.message, sabzi: 0, phal: 0, total: 0 };
    }
  }

  return cityStatus;
}

async function runWithConcurrency(items, concurrency, fn) {
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

async function fetchPunjabAmisRates() {
  const homeUrl = 'http://www.amis.pk/';
  const homeHtml = (
    await fetchBuffer(homeUrl, {
      maxBytes: MAX_HTML_BYTES,
      accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      referer: homeUrl,
      timeoutMs: AMIS_TIMEOUT_MS,
    })
  ).toString('utf8');

  const homeParsed = parseAmisHomeTable(homeHtml, homeUrl);
  const byCity = homeParsed.byCity;
  let fetchedCommodities = 0;
  let populatedCommodities = 0;

  // Fetch BrowsePrices.aspx?searchType=0 to locate every per-100-kg commodity page
  const browseUrl = 'http://www.amis.pk/BrowsePrices.aspx?searchType=0';
  const browseHtml = (
    await fetchBuffer(browseUrl, {
      maxBytes: MAX_HTML_BYTES,
      accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      referer: homeUrl,
      timeoutMs: AMIS_TIMEOUT_MS,
    })
  ).toString('utf8');

  const links = [];
  for (const m of browseHtml.matchAll(/href=["'](ViewPrices\.aspx\?searchType=0&(?:amp;)?commodityId=(\d+))["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const name = cleanHtmlText(m[3]);
    if (!name) continue;
    links.push({
      id: m[2],
      name,
      url: `http://www.amis.pk/${m[1].replace(/&amp;/g, '&')}`,
    });
  }

  // Group matching AMIS variety URLs per slug in priority order
  const varietiesBySlug = [];
  for (const rule of AMIS_COMMODITY_RULES) {
    const matched = [];
    for (const pattern of rule.patterns) {
      const hit = links.find((l) => pattern.test(l.name) && !matched.some((x) => x.id === l.id));
      if (hit) matched.push(hit);
    }
    if (matched.length > 0) {
      varietiesBySlug.push({
        slug: rule.slug,
        factor: rule.factor ?? 0.01,
        minRaw: rule.minRaw ?? 200,
        varieties: matched,
      });
    }
  }

  let populatedSlugs = 0;
  await runWithConcurrency(varietiesBySlug, AMIS_CONCURRENCY, async ({ slug, factor, minRaw, varieties }) => {
    let anyCity = false;
    for (const v of varieties) {
      const allFilled = PUNJAB_CITIES.every((c) => Boolean(byCity[c][slug]));
      if (allFilled) break;
      try {
        const html = (
          await fetchBuffer(v.url, {
            maxBytes: MAX_HTML_BYTES,
            accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            referer: browseUrl,
            timeoutMs: AMIS_TIMEOUT_MS,
          })
        ).toString('utf8');
        fetchedCommodities++;
        const parsed = parseAmisCommodityPage(html, v.url, factor, minRaw);
        for (const [city, hit] of Object.entries(parsed.cityPrices)) {
          if (!byCity[city][slug]) {
            byCity[city][slug] = hit;
            anyCity = true;
          }
        }
      } catch (err) {
        console.warn(`[amis:${slug}:${v.id}] skipped: ${err.message}`);
      }
    }
    if (anyCity) populatedSlugs++;
  });
  populatedCommodities = populatedSlugs;
  const targets = varietiesBySlug;

  // Supplement Faisalabad, Rawalpindi, and Multan via official AMIS city-wise sheets
  // (searchType=1). Does not touch Lahore, Karachi, or any other city.
  const targetCityStatus = await fetchAmisCitySheetsForTargets(byCity);

  const itemCount = Object.values(byCity).reduce((acc, m) => acc + Object.keys(m).length, 0);
  return {
    homeUrl,
    date: homeParsed.date,
    targetCount: targets.length,
    fetchedCommodities,
    populatedCommodities,
    totalCityEntries: itemCount,
    targetCityStatus,
    byCity,
  };
}

/* -------------------------------------------------------------------------- */
/*  4. Official DISCO Electricity Tariff (FESCO GOP Uniform Residential Rate) */
/* -------------------------------------------------------------------------- */

async function fetchDiscoBijliTariff() {
  const url = 'https://fesco.com.pk/tariff';
  const html = (
    await fetchBuffer(url, {
      maxBytes: MAX_HTML_BYTES,
      accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      referer: 'https://fesco.com.pk/',
    })
  ).toString('utf8');

  // Parse GOP applicable uniform residential variable rate from the 201-300 Units Un-Protected slab
  for (const m of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => cleanHtmlText(c[1]));
    const joined = cells.join(' ');
    if (/201\s*[-–]\s*300\s*Units/i.test(joined) && cells.length >= 4) {
      const numericCells = cells
        .slice(2)
        .map((c) => toPosNum(c))
        .filter((n) => n !== null && n >= 5 && n <= 120);
      if (numericCells.length > 0) {
        // Last numeric column is "GOP applicable Variable Charges Rs/kWh"
        const gopRate = numericCells[numericCells.length - 1];
        const dateMatch = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4})/i.exec(html);
        const date = (dateMatch && parseDateToISO(dateMatch[1])) || null;
        return {
          sourceUrl: url,
          slab: '201-300 Units (Un-Protected, GOP Uniform Tariff)',
          price: Math.round(gopRate * 100) / 100,
          date,
        };
      }
    }
  }

  throw new Error('Could not locate 201-300 Units GOP uniform tariff row on fesco.com.pk/tariff');
}

/* -------------------------------------------------------------------------- */
/*  4b. Official PSO Fuel Prices (Hi-Octane / Octane+ Euro 5 & SKO Kerosene)  */
/* -------------------------------------------------------------------------- */

const PSO_FUEL_PRICES_URL = 'https://psopk.com/en/fuels/fuel-prices';

async function fetchPsoFuelPrices() {
  const html = (
    await fetchBuffer(PSO_FUEL_PRICES_URL, {
      maxBytes: MAX_HTML_BYTES,
      accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      referer: 'https://psopk.com/en',
    })
  ).toString('utf8');

  const items = {};
  const text = cleanHtmlText(html);

  // Extract official effective date (e.g. "Effective from: Dec 08, 2026")
  const effMatch = /Effective\s+from\s*:\s*([A-Za-z]+\s+\d{1,2},?\s+\d{4}|\d{1,2}\s+[A-Za-z]+,?\s+\d{4}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4})/i.exec(text);
  const effectiveDate = (effMatch && parseDateToISO(effMatch[1])) || null;

  // Extract Octane+ Euro 5 (Hi-Octane) from PSO price_uc5 switcher or first fptitle fallback
  let hiOctanePrice = null;
  const switcherMatch = /class="[^"]*price_uc5[^"]*"[^>]*data-id="(\d+(?:\.\d+)?)"/i.exec(html);
  if (switcherMatch) {
    hiOctanePrice = toPosNum(switcherMatch[1]);
  }
  if (!hiOctanePrice) {
    const fptitleMatch = /<p\s+class="[^"]*fptitle[^"]*"[^>]*>\s*Rs\.?\s*(\d+(?:\.\d+)?)\s*\/?\s*Ltr/i.exec(html);
    if (fptitleMatch) {
      hiOctanePrice = toPosNum(fptitleMatch[1]);
    }
  }
  if (hiOctanePrice && hiOctanePrice >= 120 && hiOctanePrice <= 800) {
    items['hi-octane'] = {
      price: Math.round(hiOctanePrice * 100) / 100,
      date: effectiveDate,
      sourceUrl: PSO_FUEL_PRICES_URL,
    };
  }

  // Extract SKO (Superior Kerosene Oil / Mitti Ka Tel)
  const skoMatch = /\bSKO\b[\s\S]{0,160}?Rs\.?\s*(\d+(?:\.\d+)?)\s*\/?\s*Ltr/i.exec(html);
  if (skoMatch) {
    const skoPrice = toPosNum(skoMatch[1]);
    if (skoPrice && skoPrice >= 80 && skoPrice <= 500) {
      items['mitti-ka-tel'] = {
        price: Math.round(skoPrice * 100) / 100,
        date: effectiveDate,
        sourceUrl: PSO_FUEL_PRICES_URL,
      };
    }
  }

  // Fallback Petrol & Diesel from PSO only if OGRA fails
  const petrolMatch = /Premier\s+Euro\s*5[\s\S]{0,200}?Rs\.?\s*(\d+(?:\.\d+)?)\s*\/?\s*Ltr/i.exec(html);
  if (petrolMatch) {
    const p = toPosNum(petrolMatch[1]);
    if (p && p >= 100 && p <= 700) {
      items._petrolFallback = {
        price: Math.round(p * 100) / 100,
        date: effectiveDate,
        sourceUrl: PSO_FUEL_PRICES_URL,
      };
    }
  }
  const dieselMatch = /Hi-?Cetane\s+Diesel(?:\s+Euro\s*5)?[\s\S]{0,200}?Rs\.?\s*(\d+(?:\.\d+)?)\s*\/?\s*Ltr/i.exec(html);
  if (dieselMatch) {
    const d = toPosNum(dieselMatch[1]);
    if (d && d >= 100 && d <= 750) {
      items._dieselFallback = {
        price: Math.round(d * 100) / 100,
        date: effectiveDate,
        sourceUrl: PSO_FUEL_PRICES_URL,
      };
    }
  }

  return { sourceUrl: PSO_FUEL_PRICES_URL, effectiveDate, items };
}

const DOZEN_UNIT_SLUGS = new Set(['kela', 'malta', 'kinnow']);
const OUT_OF_SEASON_PHAL_SLUGS = new Set(['papita', 'cheeku', 'tarbooz', 'aam']);

/* -------------------------------------------------------------------------- */
/*  4c. Official Commissioner Karachi Division Daily Fruit & Veg Rate Lists   */
/*      Bureau of Supply & Prices / Market Committee (ckcmsgov.com portal on  */
/*      https://commissionerkarachi.gos.pk/price-list)                        */
/*      Column used: Bachat Bazaar (بچت بازار بھاؤ), Grade 1 (درجہ اول).      */
/* -------------------------------------------------------------------------- */

const CK_PRICE_LIST_URL = 'https://commissionerkarachi.gos.pk/price-list';

// Verified verbatim from the official 28 December 2026 Commissioner Karachi Division
// scanned sheets (Mandi × 1.15 rounded down = Bachat Bazaar rate column verified).
const CK_VERIFIED_SNAPSHOT = {
  date: '2026-12-28',
  vegUrl:
    'https://commissionerkarachi.gos.pk/storage/price-lists/1zWE1FxFIyYHRb6Pt6QHT71HAFI6AiDoxJsmrKh8.jpg',
  fruitUrl:
    'https://commissionerkarachi.gos.pk/storage/price-lists/OGtduUcXzgPg5XMeq6PXx8pdQoMHcDlVmksLLnHT.jpg',
  sabzi: {
    aloo: 34, // آلو درجہ اول
    pyaz: 69, // پیاز بڑی درجہ اول
    tamatar: 57, // ٹماٹر درجہ اول
    adrak: 315, // ادرک بغیر دھلی اول (چائنہ)
    lehsan: 261, // لہسن ثابت دیسی درجہ اول
    'hari-mirch': 92, // مرچ
    'phool-gobhi': 115, // پھول گوبھی درجہ اول
    'band-gobhi': 57, // بند گوبھی درجہ اول
    palak: 34, // پالک
    baingan: 69, // بینگن گول
    kheera: 69, // کھیرا درجہ اول
    gajar: 57, // گاجر
    matar: 195, // مٹر کلاسک
    bhindi: 184, // بھنڈی سلطان آباد درجہ اول
    'shimla-mirch': 80, // شملہ مرچ درجہ اول
    mooli: 46, // مولی
    lauki: 92, // لوکی گول
    lemon: 210, // لیمو درجہ اول
  },
  phal: {
    seb: 217, // سیب کلو درجہ اول
    kela: 102, // کیلا درجہ اول فی درجن
    amrood: 135, // امرود لاڑکانہ (regular امرود listed 0)
    anaar: 770, // انار قندھاری اول
    angoor: 414, // انگور سندر خانی
    papita: 146, // پپیتا درجہ اول
    cheeku: 148, // چیکو درجہ اول
    kharbooza: 129, // خربوزہ درجہ اول
    tarbooz: 138, // تربوز گول
    // aam: 0 on official sheet (all mango varieties are 0 — out of season)
    malta: 156, // موسمی درجہ اول فی درجن
    kinnow: 238, // کینو درجہ اول فی درجن
    nashpati: 563, // ناشپاتی
    khajoor: 667, // کھجور ایرانی مضافاتی اول
  },
};

function parseCkRowDate(text) {
  // Handle standard DD/MM/YYYY as well as official typo like "Vegetable 2812/2026"
  const std = /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/.exec(text);
  if (std) {
    const dd = std[1].padStart(2, '0');
    const mm = std[2].padStart(2, '0');
    if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
      return `${std[3]}-${mm}-${dd}`;
    }
  }
  const compact = /(\d{2})(\d{2})\/(\d{4})/.exec(text);
  if (compact) {
    const dd = compact[1];
    const mm = compact[2];
    if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
      return `${compact[3]}-${mm}-${dd}`;
    }
  }
  return null;
}

async function fetchCommissionerKarachiLists(prevKarachiSabzi = {}, prevKarachiPhal = {}) {
  const forceOcr = process.argv.includes('--force-ck-ocr');
  let liveVeg = null;
  let liveFruit = null;
  let liveFetchError = null;

  try {
    const html = (
      await fetchBuffer(CK_PRICE_LIST_URL, {
        maxBytes: MAX_HTML_BYTES,
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        referer: 'https://commissionerkarachi.gos.pk/',
      })
    ).toString('utf8');

    for (const m of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const rowHtml = m[1];
      const text = cleanHtmlText(rowHtml);
      const urlMatch = /https:\/\/commissionerkarachi\.gos\.pk\/storage\/[^\s"'<>]+\.(?:jpe?g|png|webp|pdf)/i.exec(
        rowHtml
      );
      if (!urlMatch) continue;
      const date = parseCkRowDate(text);
      if (!date) continue; // Never fabricate or substitute a date for an undated portal row
      if (/\bVegetable\b/i.test(text)) {
        if (!liveVeg || !liveVeg.date || date > liveVeg.date) {
          liveVeg = { date, url: urlMatch[0] };
        }
      } else if (/\bFruit\b/i.test(text)) {
        if (!liveFruit || !liveFruit.date || date > liveFruit.date) {
          liveFruit = { date, url: urlMatch[0] };
        }
      }
    }
  } catch (err) {
    liveFetchError = err.message;
  }

  const prevSabziRates = Object.fromEntries(
    Object.entries(prevKarachiSabzi).map(([k, v]) => [k, v?.rate ?? null])
  );
  const prevPhalRates = Object.fromEntries(
    Object.entries(prevKarachiPhal).map(([k, v]) => [k, v?.rate ?? null])
  );
  const prevVegDate = Object.values(prevKarachiSabzi)
    .map((v) => v?.date)
    .filter(Boolean)
    .sort()
    .pop() || CK_VERIFIED_SNAPSHOT.date;
  const prevFruitDate = Object.values(prevKarachiPhal)
    .map((v) => v?.date)
    .filter(Boolean)
    .sort()
    .pop() || CK_VERIFIED_SNAPSHOT.date;

  const bySlug = {};
  const ocrReport = { veg: null, fruit: null };
  const isJpg = (url) => /\.jpe?g(?:\?|$)/i.test(url || '');

  // Run OCR automatically when a newer dated official JPG sheet is published (or --force-ck-ocr)
  const shouldOcrVeg = Boolean(liveVeg?.date && isJpg(liveVeg.url) && (forceOcr || liveVeg.date > prevVegDate));
  const shouldOcrFruit = Boolean(liveFruit?.date && isJpg(liveFruit.url) && (forceOcr || liveFruit.date > prevFruitDate));

  if (shouldOcrVeg) {
    try {
      const vegBuf = await fetchBuffer(liveVeg.url, {
        maxBytes: 8 * 1024 * 1024,
        accept: 'image/jpeg,image/*,*/*;q=0.8',
        referer: CK_PRICE_LIST_URL,
      });
      const res = await ocrKarachiSheet(vegBuf, 'veg', prevSabziRates, {
        sourceUrl: liveVeg.url,
        publicationDate: liveVeg.date,
      });
      for (const [slug, item] of Object.entries(res.accepted)) {
        bySlug[slug] = {
          price: item.price,
          date: liveVeg.date,
          sourceUrl: liveVeg.url,
          priceType: 'bachat_bazaar_retail',
          wholesalePrice: item.wholesalePrice ?? null,
          ocrConfidence: item.confidence,
          sourceClassification: 'official',
          dataStatus: 'official',
          isOfficial: true,
        };
      }
      ocrReport.veg = {
        date: liveVeg.date,
        sourceUrl: liveVeg.url,
        accepted: Object.keys(res.accepted).length,
        rejected: res.rejected,
        avgConfidence: res.stats?.avgConfidence ?? null,
      };
    } catch (err) {
      ocrReport.veg = { date: liveVeg.date, sourceUrl: liveVeg.url, error: err.message };
    }
  }

  if (shouldOcrFruit) {
    try {
      const fruitBuf = await fetchBuffer(liveFruit.url, {
        maxBytes: 8 * 1024 * 1024,
        accept: 'image/jpeg,image/*,*/*;q=0.8',
        referer: CK_PRICE_LIST_URL,
      });
      const res = await ocrKarachiSheet(fruitBuf, 'fruit', prevPhalRates, {
        sourceUrl: liveFruit.url,
        publicationDate: liveFruit.date,
      });
      for (const [slug, item] of Object.entries(res.accepted)) {
        bySlug[slug] = {
          price: item.price,
          date: liveFruit.date,
          sourceUrl: liveFruit.url,
          priceType: 'bachat_bazaar_retail',
          wholesalePrice: item.wholesalePrice ?? null,
          ocrConfidence: item.confidence,
          sourceClassification: 'official',
          dataStatus: 'official',
          isOfficial: true,
        };
      }
      ocrReport.fruit = {
        date: liveFruit.date,
        sourceUrl: liveFruit.url,
        accepted: Object.keys(res.accepted).length,
        rejected: res.rejected,
        avgConfidence: res.stats?.avgConfidence ?? null,
      };
    } catch (err) {
      ocrReport.fruit = { date: liveFruit.date, sourceUrl: liveFruit.url, error: err.message };
    }
  }

  // Track slugs explicitly rejected by OCR so callers never substitute PBS/snapshot rates labeled as CK
  const rejectedSlugs = new Set([
    ...((ocrReport.veg?.rejected || []).map((r) => r.slug)),
    ...((ocrReport.fruit?.rejected || []).map((r) => r.slug)),
  ]);

  // Fallback verified snapshot ONLY for initial bootstrap (no saved rate AND not rejected by OCR)
  if (!shouldOcrVeg) {
    for (const [slug, price] of Object.entries(CK_VERIFIED_SNAPSHOT.sabzi)) {
      if (!(typeof prevSabziRates[slug] === 'number' && prevSabziRates[slug] > 0)) {
        bySlug[slug] = {
          price,
          date: CK_VERIFIED_SNAPSHOT.date,
          sourceUrl: CK_VERIFIED_SNAPSHOT.vegUrl,
          priceType: 'bachat_bazaar_retail',
          sourceClassification: 'official',
          dataStatus: 'stale',
          isOfficial: true,
          note: 'Bootstrap from archived 2026-12-28 Commissioner Karachi sheet',
        };
      }
    }
  }
  if (!shouldOcrFruit) {
    for (const [slug, price] of Object.entries(CK_VERIFIED_SNAPSHOT.phal)) {
      if (!(typeof prevPhalRates[slug] === 'number' && prevPhalRates[slug] > 0)) {
        bySlug[slug] = {
          price,
          date: CK_VERIFIED_SNAPSHOT.date,
          sourceUrl: CK_VERIFIED_SNAPSHOT.fruitUrl,
          priceType: 'bachat_bazaar_retail',
          sourceClassification: 'official',
          dataStatus: 'stale',
          isOfficial: true,
          note: 'Bootstrap from archived 2026-12-28 Commissioner Karachi sheet',
        };
      }
    }
  }

  return {
    portalUrl: CK_PRICE_LIST_URL,
    date: liveVeg?.date || liveFruit?.date || CK_VERIFIED_SNAPSHOT.date,
    liveVeg,
    liveFruit,
    ocrReport,
    rejectedSlugs: [...rejectedSlugs],
    liveFetchError,
    bySlug,
  };
}

/* -------------------------------------------------------------------------- */
/*  4b. Official KP Agriculture Extension Market Rates — Peshawar Only          */
/*      Source: https://zarat.kp.gov.pk/districts/view_district/1             */
/* -------------------------------------------------------------------------- */

const ZARAT_PESHAWAR_RULES = [
  // Sabzi (18)
  { slug: 'aloo', patterns: [/^potato\s*\(red\)$/i, /^potato\s*\(white\)$/i, /^potato(?:es)?$/i] },
  { slug: 'pyaz', patterns: [/^onion$/i] },
  { slug: 'tamatar', patterns: [/^tomato$/i] },
  { slug: 'adrak', patterns: [/^ginger/i] },
  { slug: 'lehsan', patterns: [/^garlic/i] },
  { slug: 'hari-mirch', patterns: [/^chilli(?:es)?$/i, /^green\s*chilli/i] },
  { slug: 'phool-gobhi', patterns: [/^cauliflower$/i] },
  { slug: 'band-gobhi', patterns: [/^cabbage$/i] },
  { slug: 'palak', patterns: [/^spinach$/i] },
  { slug: 'baingan', patterns: [/^brinjal$/i] },
  { slug: 'kheera', patterns: [/^cucumber$/i] },
  { slug: 'gajar', patterns: [/^carrot$/i] },
  { slug: 'matar', patterns: [/^peas?$/i] },
  { slug: 'bhindi', patterns: [/^lady\s*finger/i, /^okra$/i] },
  { slug: 'shimla-mirch', patterns: [/^capsicum$/i] },
  { slug: 'mooli', patterns: [/^radd?ish$/i] },
  { slug: 'lauki', patterns: [/^bottle\s*gourd$/i] },
  { slug: 'lemon', patterns: [/^lemon$/i] },
  // Phal (kg fruits only; dozen fruits never guessed from kg)
  { slug: 'seb', patterns: [/^apple/i] },
  { slug: 'amrood', patterns: [/^guava$/i] },
  { slug: 'anaar', patterns: [/^pomegranate/i] },
  { slug: 'angoor', patterns: [/^grapes/i] },
  { slug: 'papita', patterns: [/^papaya/i] },
  { slug: 'cheeku', patterns: [/^ch[ei]+k[ou]+$/i] },
  { slug: 'kharbooza', patterns: [/^melon$/i, /^musk\s*melon$/i] },
  { slug: 'tarbooz', patterns: [/^watermelon$/i] },
  { slug: 'aam', patterns: [/^mango/i] },
  { slug: 'nashpati', patterns: [/^pear$/i] },
  { slug: 'khajoor', patterns: [/^dates/i] },
];

async function fetchPeshawarZaratRates() {
  const url = 'https://zarat.kp.gov.pk/districts/view_district/1';
  const html = (
    await fetchBuffer(url, {
      maxBytes: MAX_HTML_BYTES,
      accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      referer: 'https://zarat.kp.gov.pk/',
    })
  ).toString('utf8');

  const sectionIdx = html.indexOf('District Market Rates');
  if (sectionIdx === -1) {
    throw new Error('District Market Rates table not found');
  }
  const sectionHtml = html.slice(sectionIdx, sectionIdx + 8000);
  const dateMatch = /(\d{1,2}-\d{1,2}-\d{4})/.exec(sectionHtml);
  const listDate = dateMatch ? parseDateToISO(dateMatch[1]) : null;
  if (!listDate) {
    throw new Error('Missing date in Peshawar District Market Rates table');
  }

  // Enforce 3-day freshness window so stale tables never overwrite newer rates
  const ageMs = Date.parse(`${getTodayPKT()}T12:00:00Z`) - Date.parse(`${listDate}T12:00:00Z`);
  if (ageMs > 3 * 86400_000) {
    return { url, date: listDate, stale: true, bySlug: {} };
  }

  const bestBySlug = {};
  for (const m of sectionHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => cleanHtmlText(c[1]));
    if (cells.length < 4) continue;
    const itemName = cells[1].trim();
    const retailNum = toPosNum(cells[2].replace(/Rs\.?/i, '')) ?? toPosNum(cells[3].replace(/Rs\.?/i, ''));
    if (retailNum === null) continue;

    for (const rule of ZARAT_PESHAWAR_RULES) {
      const pIdx = rule.patterns.findIndex((re) => re.test(itemName));
      if (pIdx !== -1) {
        const prev = bestBySlug[rule.slug];
        if (!prev || pIdx < prev.priorityIdx) {
          bestBySlug[rule.slug] = {
            priorityIdx: pIdx,
            price: retailNum,
            date: listDate,
            sourceUrl: url,
          };
        }
        break;
      }
    }
  }

  const bySlug = {};
  for (const [slug, v] of Object.entries(bestBySlug)) {
    bySlug[slug] = { price: v.price, date: v.date, sourceUrl: v.sourceUrl };
  }
  return { url, date: listDate, stale: false, bySlug };
}

/* -------------------------------------------------------------------------- */
/*  5. Official Hajj Cost & Dates from mora.gov.pk (checked once per week)    */
/* -------------------------------------------------------------------------- */

async function fetchHajjFromMora(prevHajj) {
  const lastChecked = prevHajj?.lastCheckedAt ? Date.parse(prevHajj.lastCheckedAt) : 0;
  const forceWeekly = process.argv.includes('--force-hajj');
  if (!forceWeekly && lastChecked > 0 && Date.now() - lastChecked < WEEK_MS) {
    return { hajj: prevHajj, status: 'cached (checked within last 7 days)' };
  }

  const nowIso = new Date().toISOString();
  try {
    const url = 'https://mora.gov.pk/';
    const html = (
      await fetchBuffer(url, {
        maxBytes: MAX_HTML_BYTES,
        accept: 'text/html',
        referer: url,
      })
    ).toString('utf8');
    const text = cleanHtmlText(html);

    const costMatch = /(?:Hajj\s+(?:Package|Dues|Cost)[^0-9]{0,60}|Rs\.?\s*)(1[.,]?\d{3}[.,]?\d{3}|\d{7})/i.exec(text);
    const parsedCost = costMatch ? Number(costMatch[1].replace(/[.,]/g, '')) : null;
    const validCost = parsedCost && parsedCost >= 700000 && parsedCost <= 2500000 ? parsedCost : null;

    const yearMatch = /Hajj\s+(202\d)/i.exec(text);
    const applyMatch = /last\s+date\s+(?:to\s+apply|for\s+submission)[^A-Za-z0-9]{0,20}([A-Za-z0-9,\s\-]{6,25})/i.exec(text);
    const ballotMatch = /ballot(?:ing)?\s+date[^A-Za-z0-9]{0,20}([A-Za-z0-9,\s\-]{6,25})/i.exec(text);

    if (validCost) {
      return {
        hajj: {
          totalCostPkr: validCost,
          year: yearMatch ? Number(yearMatch[1]) : prevHajj?.year ?? new Date().getUTCFullYear(),
          lastDateToApply: applyMatch ? applyMatch[1].trim() : prevHajj?.lastDateToApply ?? null,
          ballotingDate: ballotMatch ? ballotMatch[1].trim() : prevHajj?.ballotingDate ?? null,
          date: getTodayPKT(),
          isPreviousYear: false,
          sourceUrl: url,
          lastCheckedAt: nowIso,
        },
        status: `OK (Rs ${validCost.toLocaleString('en-PK')})`,
      };
    }
    return {
      hajj: { ...prevHajj, isPreviousYear: true, lastCheckedAt: nowIso },
      status: 'OK (no new Hajj cost announcement found; preserved previous year)',
    };
  } catch (err) {
    return {
      hajj: { ...prevHajj, isPreviousYear: true, lastCheckedAt: nowIso },
      status: `FAILED (${err.message})`,
    };
  }
}

/* -------------------------------------------------------------------------- */
/*  Main runner                                                               */
/* -------------------------------------------------------------------------- */

async function main() {
  const raw = await fs.readFile(RATES_JSON_PATH, 'utf8');
  const data = JSON.parse(raw);
  const previousSnapshot = JSON.stringify({
    gasBijli: data.gasBijli,
    cities: data.cities,
    hajj: data.hajj,
    umrah: data.umrah,
  });

  const report = {};
  const updateWarnings = [];

  const [ograRes, psoRes, pbsRes, amisRes, ckRes, fescoRes, zaratRes] = await Promise.allSettled([
    fetchOgraFuelAndLpg(),
    fetchPsoFuelPrices(),
    fetchPbsSpiXlsx(),
    fetchPunjabAmisRates(),
    fetchCommissionerKarachiLists(data.cities?.Karachi?.sabzi, data.cities?.Karachi?.phal),
    fetchDiscoBijliTariff(),
    fetchPeshawarZaratRates(),
  ]);

  // Report source outcomes
  const ograData = ograRes.status === 'fulfilled' ? ograRes.value : null;
  report.OGRA = ograData
    ? `OK (${Object.keys(ograData.items).join(', ') || 'no matching items'})`
    : `FAILED (${ograRes.reason?.message || 'unknown error'})`;

  const psoData = psoRes.status === 'fulfilled' ? psoRes.value : null;
  const psoKeys = psoData
    ? Object.keys(psoData.items).filter((k) => !k.startsWith('_'))
    : [];
  report.PSO_Fuels = psoData
    ? `OK (${psoKeys.map((k) => `${k}: Rs ${psoData.items[k].price}`).join(', ') || 'no matching items'}, effective ${psoData.effectiveDate})`
    : `FAILED (${psoRes.reason?.message || 'unknown error'})`;

  const pbsData = pbsRes.status === 'fulfilled' ? pbsRes.value : null;
  report.PBS_SPI = pbsData
    ? `OK (${pbsData.xlsxUrl}, date ${pbsData.reportDate})`
    : `FAILED (${pbsRes.reason?.message || 'unknown error'})`;

  const amisData = amisRes.status === 'fulfilled' ? amisRes.value : null;
  const amisTargetSummary = amisData?.targetCityStatus
    ? Object.entries(amisData.targetCityStatus)
        .map(([c, s]) =>
          s.error
            ? `${c}:err`
            : `${c}:${s.sabzi}S/${s.phal}P@${s.date}${s.todayPublished ? '(today)' : '(latest)'}`
        )
        .join(', ')
    : '';
  report.AMIS_Punjab = amisData
    ? `OK (date ${amisData.date}, ${amisData.populatedCommodities}/${amisData.targetCount} extra commodities with live city rates, ${amisData.totalCityEntries} total city entries${amisTargetSummary ? ` | ${amisTargetSummary}` : ''})`
    : `FAILED (${amisRes.reason?.message || 'unknown error'})`;

  const ckData = ckRes.status === 'fulfilled' ? ckRes.value : null;
  if (ckData) {
    const parts = [];
    if (ckData.liveFetchError) {
      parts.push(`live portal unreachable (${ckData.liveFetchError}); preserved verified rates`);
    } else {
      parts.push(`portal veg: ${ckData.liveVeg?.date || 'n/a'}, fruit: ${ckData.liveFruit?.date || 'n/a'}`);
    }
    if (ckData.ocrReport?.veg) {
      const v = ckData.ocrReport.veg;
      parts.push(
        v.error
          ? `veg OCR FAILED (${v.error})`
          : `veg OCR ${v.accepted}/18 accepted${v.rejected.length ? ` (rejected: ${v.rejected.map((r) => r.slug).join(', ')})` : ''}`
      );
    }
    if (ckData.ocrReport?.fruit) {
      const f = ckData.ocrReport.fruit;
      parts.push(
        f.error
          ? `fruit OCR FAILED (${f.error})`
          : `fruit OCR ${f.accepted}/14 accepted${f.rejected.length ? ` (rejected: ${f.rejected.map((r) => r.slug).join(', ')})` : ''}`
      );
    }
    report.Commissioner_Karachi = `OK (Bazaar Grade-1, ${parts.join(' | ')})`;
  } else {
    report.Commissioner_Karachi = `FAILED (${ckRes.reason?.message || 'unknown error'})`;
  }

  const fescoData = fescoRes.status === 'fulfilled' ? fescoRes.value : null;
  report.DISCO_FESCO_Bijli = fescoData
    ? `OK (Rs ${fescoData.price}/kWh — ${fescoData.slab})`
    : `FAILED (${fescoRes.reason?.message || 'unknown error'})`;

  const zaratData = zaratRes.status === 'fulfilled' ? zaratRes.value : null;
  report.KP_Zarat_Peshawar = zaratData
    ? zaratData.stale
      ? `STALE (date ${zaratData.date} > 3 days; skipped)`
      : `OK (date ${zaratData.date}, ${Object.keys(zaratData.bySlug).length} items)`
    : `FAILED (${zaratRes.reason?.message || 'unknown error'})`;

  // Merge Gas & Bijli strictly without silent substitution:
  // - Petrol & Diesel: official OGRA notification PDF ONLY (never silently substituted with PBS survey or PSO)
  // - Hi-Octane & Mitti Ka Tel: official PSO published price (strictly separate from Petrol/Diesel)
  // - CNG: official PBS per-kg survey price
  // - LPG per kg & 11.8 kg cylinder: OGRA if present, otherwise PBS 11.67 kg survey-derived (explicitly flagged derived)
  // - Sui Gas: PBS Q1 MMBTU
  // - Bijli: FESCO/DISCO GOP uniform residential tariff
  const fuelUpdates = {};
  if (pbsData?.utilities) {
    if (pbsData.utilities['lpg-per-kg']) fuelUpdates['lpg-per-kg'] = pbsData.utilities['lpg-per-kg'];
    if (pbsData.utilities['lpg-cylinder']) fuelUpdates['lpg-cylinder'] = pbsData.utilities['lpg-cylinder'];
    if (pbsData.utilities.cng) fuelUpdates.cng = { ...pbsData.utilities.cng, sourceClassification: 'official', dataStatus: 'official', isOfficial: true };
    if (pbsData.utilities['sui-gas-unit']) fuelUpdates['sui-gas-unit'] = pbsData.utilities['sui-gas-unit'];
  }
  if (psoData?.items) {
    if (psoData.items['hi-octane']) fuelUpdates['hi-octane'] = { ...psoData.items['hi-octane'], sourceClassification: 'official', dataStatus: 'official', isOfficial: true };
    if (psoData.items['mitti-ka-tel']) fuelUpdates['mitti-ka-tel'] = { ...psoData.items['mitti-ka-tel'], sourceClassification: 'official', dataStatus: 'official', isOfficial: true };
  }
  if (ograData?.items) {
    for (const [k, v] of Object.entries(ograData.items)) {
      fuelUpdates[k] = v; // OGRA always authoritative for notified Petrol/Diesel/LPG
    }
  }
  if (fescoData) {
    fuelUpdates['bijli-unit'] = {
      price: fescoData.price,
      date: fescoData.date,
      sourceUrl: fescoData.sourceUrl,
      sourceClassification: 'official',
      dataStatus: 'official',
      isOfficial: true,
    };
  }

  for (const [slug, prevEntry] of Object.entries(data.gasBijli || {})) {
    const incoming = fuelUpdates[slug];
    const targetCadence =
      slug.startsWith('lpg') || slug === 'bijli-unit' || slug === 'sui-gas-unit'
        ? 'monthly'
        : slug === 'cng'
          ? 'weekly'
          : 'daily';
    if (incoming) {
      data.gasBijli[slug] = updateItemRecord(
        prevEntry,
        incoming.price,
        incoming.date,
        incoming.sourceUrl,
        getCategoryRuleKey(slug),
        targetCadence,
        false,
        {
          sourceClassification: incoming.sourceClassification,
          dataStatus: incoming.dataStatus,
          isOfficial: incoming.isOfficial,
          isDerived: incoming.isDerived,
          notificationId: incoming.notificationId,
          surveyPackSize: incoming.surveyPackSize,
          packSize: incoming.packSize,
          note: incoming.note,
        },
        (msg) => updateWarnings.push(`gasBijli.${slug}: ${msg}`)
      );
      if (slug === 'sui-gas-unit') {
        data.gasBijli[slug].unit = 'MMBTU';
      }
    } else if (slug === 'petrol' || slug === 'diesel') {
      // Preserve last verified rate marked stale (or unavailable if none) — never substitute silently
      const unavailRec = createUnavailableRateRecord({
        unit: prevEntry?.unit || 'litre',
        currency: 'PKR',
        rateCategory: slug,
        sourceName: 'OGRA',
        reason: `OGRA notification extraction unavailable for ${slug}`,
      });
      validateRateRecord(unavailRec);
      data.gasBijli[slug] =
        typeof prevEntry?.rate === 'number' && prevEntry.rate > 0
          ? { ...prevEntry, dataStatus: 'stale', isStale: true, unavailableReason: unavailRec.unavailableReason }
          : { ...prevEntry, rate: null, dataStatus: 'unavailable', isOfficial: false, isStale: false, unavailableReason: unavailRec.unavailableReason };
    }
  }

  // Safely migrate legacy pre-Batch-2 metadata even when PBS_SPI is temporarily unavailable
  if (data.gasBijli?.['sui-gas-unit']) {
    const { entry, migrated } = migrateLegacySuiGasUnit(data.gasBijli['sui-gas-unit']);
    if (migrated) {
      data.gasBijli['sui-gas-unit'] = entry;
      updateWarnings.push('gasBijli.sui-gas-unit: migrated legacy unit "unit" -> "MMBTU" from existing pbs.gov.pk evidence');
    }
  }
  if (data.gasBijli?.cng) {
    const { entry, updated } = normalizeLegacyCngCadence(data.gasBijli.cng);
    if (updated) {
      data.gasBijli.cng = entry;
      updateWarnings.push('gasBijli.cng: normalized cadence "daily" -> "weekly" to match weekly PBS SPI source');
    }
  }

  // Merge Sabzi (18), Phal (14), Rashan (20) per city
  // Karachi Sabzi & Phal: official Commissioner Karachi Division daily Bazaar Grade-1 list first, PBS fallback.
  // Karachi Rashan: PBS official retail rate.
  // Lahore & Punjab cities: PBS + AMIS Punjab daily mandi.
  // All other cities: PBS official retail rate.
  for (const city of CITIES) {
    const pbsCity = pbsData?.byCity?.[city] || {};
    if (!data.cities[city]) {
      // Initialize newly added PBS cities cleanly without fabricating prices
      if (Object.keys(pbsCity).length === 0) continue;
      data.cities[city] = { sabzi: {}, phal: {}, rashan: {} };
      for (const rule of PBS_ITEM_RULES) {
        const section = SABZI_SLUGS.has(rule.slug)
          ? 'sabzi'
          : PHAL_SLUGS.has(rule.slug)
            ? 'phal'
            : 'rashan';
        data.cities[city][section][rule.slug] = {
          rate: null,
          previousRate: null,
          changeAmount: 0,
          unit: rule.targetUnit,
          date: null,
          cadence: 'weekly',
          outOfSeason: false,
          sourceUrl: null,
        };
      }
    }
    const amisCity = amisData?.byCity?.[city] || {};
    const ckCity = city === 'Karachi' && ckData?.bySlug ? ckData.bySlug : {};
    const zaratCity = city === 'Peshawar' && zaratData?.bySlug ? zaratData.bySlug : {};

    for (const section of ['sabzi', 'phal', 'rashan']) {
      const bucket = data.cities[city][section];
      if (!bucket) continue;
      for (const [slug, prevEntry] of Object.entries(bucket)) {
        const ckHit = (section === 'sabzi' || section === 'phal') ? ckCity[slug] : null;
        const zaratHit = (section === 'sabzi' || section === 'phal') ? zaratCity[slug] : null;
        const pbsHit = pbsCity[slug];
        const ckRejected =
          city === 'Karachi' &&
          (section === 'sabzi' || section === 'phal') &&
          Boolean(ckData?.rejectedSlugs?.includes(slug));
        // Official PBS Weekly SPI prices always take priority and must never be overwritten by non-PBS sources
        const hit = pbsHit || ckHit || zaratHit || amisCity[slug];
        const nextUnit = DOZEN_UNIT_SLUGS.has(slug) ? 'dozen' : prevEntry?.unit ?? 'kg';
        const unitChanged = prevEntry?.unit && prevEntry.unit !== nextUnit;
        const baseEntry = unitChanged
          ? {
              ...prevEntry,
              unit: nextUnit,
              // Reset old kg rate when switching to official dozen unit so we never display mismatched units
              rate: null,
              previousRate: null,
              changeAmount: 0,
              date: null,
            }
          : { ...prevEntry, unit: nextUnit };

        if (hit && !(city === 'Karachi' && ckRejected && !pbsHit)) {
          const hitMeta =
            hit === pbsHit
              ? {
                  sourceName: 'PBS Weekly SPI Retail Survey',
                  sourceClassification: 'official',
                  dataStatus: 'official',
                  isOfficial: true,
                  priceType: 'retail_survey',
                }
              : hit === ckHit
                ? {
                    sourceName: 'Commissioner Karachi Division (Bachat Bazaar OCR)',
                    priceType: ckHit.priceType,
                    wholesalePrice: ckHit.wholesalePrice,
                    ocrConfidence: ckHit.ocrConfidence,
                    sourceClassification: ckHit.sourceClassification,
                    dataStatus: ckHit.dataStatus,
                    isOfficial: ckHit.isOfficial,
                    note: ckHit.note,
                  }
                : hit === amisCity[slug]
                  ? {
                      sourceName: 'AMIS Punjab (Wholesale Mandi)',
                      sourceClassification: 'official',
                      dataStatus: 'official',
                      isOfficial: true,
                      priceType: 'wholesale_mandi',
                    }
                  : {
                      sourceName: 'KP Zarat (District Market Rates)',
                      sourceClassification: 'official',
                      dataStatus: 'official',
                      isOfficial: true,
                    };
          bucket[slug] = updateItemRecord(
            baseEntry,
            hit.price,
            hit.date,
            hit.sourceUrl,
            getCategoryRuleKey(slug),
            hit === pbsHit ? 'weekly' : 'daily',
            false,
            hitMeta,
            (msg) => updateWarnings.push(`cities.${city}.${section}.${slug}: ${msg}`)
          );
        } else if (OUT_OF_SEASON_PHAL_SLUGS.has(slug) && !(typeof baseEntry.rate === 'number' && baseEntry.rate > 0)) {
          bucket[slug] = { ...baseEntry, outOfSeason: true };
        } else if (ckRejected) {
          // Never invent a value or masquerade a fallback as Commissioner Karachi when OCR verification failed
          const hasPrev = typeof baseEntry.rate === 'number' && baseEntry.rate > 0;
          bucket[slug] = {
            ...baseEntry,
            dataStatus: hasPrev ? 'stale' : 'unavailable',
            isStale: hasPrev,
            unavailableReason: 'Karachi Commissioner OCR rejected item (low confidence or validation mismatch)',
          };
        } else {
          bucket[slug] = baseEntry;
        }
      }
    }
  }

  // Hajj (weekly check on mora.gov.pk)
  const hajjRes = await fetchHajjFromMora(data.hajj);
  data.hajj = hajjRes.hajj;
  report.MoRA_Hajj = hajjRes.status;

  // Track per-source status & preserve lastSuccessAt when a source fails
  const runIso = new Date().toISOString();
  const prevSourceStatus = data.sourceStatus && typeof data.sourceStatus === 'object' ? data.sourceStatus : {};
  const nextSourceStatus = { ...prevSourceStatus };
  const recordSourceMeta = (key, ok, latestDate = null) => {
    const prev = prevSourceStatus[key] && typeof prevSourceStatus[key] === 'object' ? prevSourceStatus[key] : {};
    nextSourceStatus[key] = {
      status: report[key] || (ok ? 'OK' : 'FAILED'),
      lastSuccessAt: ok ? runIso : prev.lastSuccessAt ?? null,
      latestDate: ok && latestDate ? latestDate : prev.latestDate ?? null,
    };
  };
  recordSourceMeta('PBS_SPI', Boolean(pbsData), pbsData?.reportDate ?? null);
  recordSourceMeta('OGRA', Boolean(ograData && Object.keys(ograData.items).length > 0), ograData?.items?.petrol?.date ?? ograData?.items?.diesel?.date ?? null);
  recordSourceMeta('PSO_Fuels', Boolean(psoData), psoData?.effectiveDate ?? null);
  recordSourceMeta('AMIS_Punjab', Boolean(amisData), amisData?.date ?? null);
  recordSourceMeta('Commissioner_Karachi', Boolean(ckData && !ckData.liveFetchError), ckData?.liveVeg?.date ?? ckData?.liveFruit?.date ?? null);
  recordSourceMeta('DISCO_FESCO_Bijli', Boolean(fescoData), fescoData?.date ?? null);
  recordSourceMeta('KP_Zarat_Peshawar', Boolean(zaratData && !zaratData.stale), zaratData?.date ?? null);
  data.sourceStatus = nextSourceStatus;

  // Only advance global updatedAt / updatedDatePKT when actual rate data changed;
  // failed or unchanged runs must never falsely imply newly updated prices.
  const currentSnapshot = JSON.stringify({
    gasBijli: data.gasBijli,
    cities: data.cities,
    hajj: data.hajj,
    umrah: data.umrah,
  });
  if (currentSnapshot !== previousSnapshot) {
    data.updatedAt = runIso;
    data.updatedDatePKT = getTodayPKT();
  }

  await fs.writeFile(RATES_JSON_PATH, `${JSON.stringify(data, null, 2)}\n`, 'utf8');

  // Compute real coverage counts
  const gasValid = Object.values(data.gasBijli || {}).filter((e) => e && typeof e.rate === 'number' && e.rate > 0).length;
  const gasTotal = Object.keys(data.gasBijli || {}).length;

  console.log('\n=== OFFICIAL SOURCE STATUS ===');
  for (const [k, v] of Object.entries(report)) {
    console.log(`  ${k}: ${v}`);
  }
  if (updateWarnings.length > 0) {
    console.log(`\n=== UPDATE WARNINGS (${updateWarnings.length}) ===`);
    for (const w of updateWarnings) {
      console.warn(`  [warn] ${w}`);
    }
  }
  console.log(`\n=== COVERAGE SUMMARY (${data.updatedDatePKT}) ===`);
  console.log(`  Gas Bijli: ${gasValid}/${gasTotal}`);
  for (const city of CITIES) {
    const c = data.cities[city];
    const sabziValid = Object.values(c.sabzi || {}).filter((e) => typeof e.rate === 'number' && e.rate > 0).length;
    const phalValid = Object.values(c.phal || {}).filter((e) => typeof e.rate === 'number' && e.rate > 0).length;
    const rashanValid = Object.values(c.rashan || {}).filter((e) => typeof e.rate === 'number' && e.rate > 0).length;
    console.log(`  ${city.padEnd(11)} -> Sabzi: ${sabziValid}/18 | Phal: ${phalValid}/14 | Rashan: ${rashanValid}/20`);
  }
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  main().catch((err) => {
    console.error('[fetch-rates] Fatal error:', err);
    process.exit(1);
  });
}
