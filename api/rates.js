import zlib from 'node:zlib';
import {
  formatPktTimestampISO,
  getTodayPktISO,
  parseSourceDateToISO,
  resolvePreviousWeekdayPktISO,
  toUtcISO,
} from '../scripts/lib/pktDate.mjs';
import {
  createRateRecord,
  createUnavailableRateRecord,
  isValidPositiveNumber,
  isWithinSafetyBounds,
  markRecordStale,
} from '../scripts/lib/rateSchema.mjs';

/**
 * Self-contained Pakistan market rates fetcher & 30-minute server cache.
 *
 * Batch 1 Integrity Guarantees:
 * - Zero hardcoded fallback prices: unavailable sources return null / dataStatus='unavailable'.
 * - Strict source honesty:
 *   * Direct sbp.org.pk -> sourceClassification='official', dataStatus='official'.
 *   * If sbp.org.pk blocks server IPs (Cloudflare 403), clearly separated records are read
 *     from investify.pk JSON-LD and labeled private_mirror / private_aggregator — NEVER direct SBP.
 *   * Open-market selling is NEVER placed inside usdPkr (interbank).
 *   * APGJSA-attributed 24K gold and Karachi Sarafa Board 24K gold are strictly separated
 *     and labeled private_mirror (fetched via investify.pk, NOT direct APGJSA).
 *   * International XAU spot USD/oz is exposed separately and NEVER converted into local Sarafa gold.
 *   * 22K gold is explicitly labeled derived (24K × 22/24).
 * - All Pakistan calendar dates use Asia/Karachi (PKT, UTC+05:00) via scripts/lib/pktDate.mjs.
 */

const CHECK_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes (healthy responses)
const FAILED_RETRY_INTERVAL_MS = 60 * 1000; // 1 minute retry after upstream source failure
const SUCCESS_EDGE_CACHE_SECONDS = 300; // 5 minutes conservative CDN cache for fully fresh responses
const FETCH_TIMEOUT_MS = 10000;
const MAX_PDF_BYTES = 2 * 1024 * 1024;
const MAX_HTML_BYTES = 2000 * 1024;
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const SAFETY_RULES = {
  petrol: { min: 100, max: 700, maxJumpPct: 0.15 },
  diesel: { min: 100, max: 750, maxJumpPct: 0.15 },
  usdPkr: { min: 150, max: 500, maxJumpPct: 0.10 },
  usdPkrOpenMarketBuy: { min: 150, max: 500, maxJumpPct: 0.10 },
  usdPkrOpenMarketSell: { min: 150, max: 500, maxJumpPct: 0.10 },
  gold24kPerTola: { min: 150000, max: 1200000, maxJumpPct: 0.15 },
  gold22kPerTola: { min: 130000, max: 1100000, maxJumpPct: 0.15 },
  goldKarachiBoard24kPerTola: { min: 150000, max: 1200000, maxJumpPct: 0.15 },
  goldWorldSpotUsdPerOz: { min: 1000, max: 10000, maxJumpPct: 0.15 },
};

function createInitialUnavailableState() {
  return {
    petrol: createUnavailableRateRecord({
      unit: 'litre',
      currency: 'PKR',
      rateCategory: 'petrol',
      sourceName: 'OGRA (ogra.org.pk)',
      sourceUrl: 'https://www.ogra.org.pk/price-publications',
      reason: 'Not yet fetched from OGRA',
    }),
    diesel: createUnavailableRateRecord({
      unit: 'litre',
      currency: 'PKR',
      rateCategory: 'diesel',
      sourceName: 'OGRA (ogra.org.pk)',
      sourceUrl: 'https://www.ogra.org.pk/price-publications',
      reason: 'Not yet fetched from OGRA',
    }),
    usdPkr: createUnavailableRateRecord({
      unit: 'PKR',
      currency: 'PKR',
      rateCategory: 'usd_pkr_interbank',
      sourceName: 'State Bank of Pakistan (sbp.org.pk)',
      sourceUrl: 'https://www.sbp.org.pk/ecodata/rates/m2m/m2m-current.asp',
      reason: 'Not yet fetched',
    }),
    usdPkrOpenMarketBuy: createUnavailableRateRecord({
      unit: 'PKR',
      currency: 'PKR',
      rateCategory: 'usd_pkr_open_market_buy',
      sourceName: 'Unavailable',
      reason: 'Not yet fetched',
    }),
    usdPkrOpenMarketSell: createUnavailableRateRecord({
      unit: 'PKR',
      currency: 'PKR',
      rateCategory: 'usd_pkr_open_market_sell',
      sourceName: 'Unavailable',
      reason: 'Not yet fetched',
    }),
    gold24kPerTola: createUnavailableRateRecord({
      unit: 'tola',
      currency: 'PKR',
      rateCategory: 'gold_local_apgjsa_mirror',
      sourceName: 'Unavailable',
      reason: 'Not yet fetched',
    }),
    gold22kPerTola: createUnavailableRateRecord({
      unit: 'tola',
      currency: 'PKR',
      rateCategory: 'gold_local_derived',
      sourceName: 'Unavailable',
      reason: 'Requires verified 24K base rate',
    }),
    goldKarachiBoard24kPerTola: createUnavailableRateRecord({
      unit: 'tola',
      currency: 'PKR',
      rateCategory: 'gold_local_karachi_board_mirror',
      sourceName: 'Unavailable',
      reason: 'Not yet fetched',
    }),
    goldWorldSpotUsdPerOz: createUnavailableRateRecord({
      unit: 'oz',
      currency: 'USD',
      rateCategory: 'gold_international_spot_xau',
      sourceName: 'Unavailable',
      reason: 'Not yet fetched',
    }),
  };
}

// Warm in-memory cache (survives across requests on warm serverless containers only)
const cacheState = {
  lastCheckedAt: 0,
  lastCheckHadFailure: false,
  inFlight: null,
  sources: {},
  rates: createInitialUnavailableState(),
};

function stripHtmlToText(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchBufferWithTimeout(url, maxBytes, timeoutMs = FETCH_TIMEOUT_MS, accept = '*/*') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: accept,
      },
      redirect: 'follow',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const contentLength = Number(res.headers.get('content-length') || 0);
    if (contentLength > maxBytes) {
      throw new Error(`Response exceeds limit (${contentLength} bytes)`);
    }
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > maxBytes) {
      throw new Error(`Body exceeds limit (${arrayBuf.byteLength} bytes)`);
    }
    return Buffer.from(arrayBuf);
  } finally {
    clearTimeout(timer);
  }
}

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
      if (hi - lo > 4096) continue;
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
  const usesNegativeYScale = /0?\.\d+\s+0(?:\.0+)?\s+0(?:\.0+)?\s+-\d/.test(inflatedLatin1);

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

function extractPdfTextFromBuffer(pdfBuffer) {
  if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new Error('Not a valid PDF');
  }
  const objs = parsePdfObjects(pdfBuffer);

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

  if (pages.length === 0) {
    for (const [, obj] of objs) {
      if (!obj.data || /\/Type\s*\/ObjStm\b/.test(obj.dict)) continue;
      const latin1 = obj.data.toString('latin1');
      if (!latin1.includes('BT') || !latin1.includes('ET')) continue;
      const decoded = decodePdfTextStream(latin1, null, fallbackCmap);
      if (decoded) pages.push(decoded);
    }
  }

  return pages.join('\n\n');
}

function pickOgraNumber(text, patterns) {
  for (const re of patterns) {
    const m = re.exec(text);
    if (m && m[1]) {
      const n = Number(m[1].replace(/,/g, ''));
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  return null;
}

const OGRA_MAX_FRESH_DAYS = 14;
const OGRA_MAX_FUTURE_DAYS = 2;

function validateOgraEffectiveDate(effectiveDate, referenceMs) {
  if (!effectiveDate || !/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)) {
    return { valid: false, stale: false, reason: 'missing or malformed effective date in PDF' };
  }
  const refPkt = getTodayPktISO(referenceMs);
  const diffDays = Math.round(
    (Date.parse(`${refPkt}T12:00:00Z`) - Date.parse(`${effectiveDate}T12:00:00Z`)) / 86400000
  );
  if (!Number.isFinite(diffDays)) {
    return { valid: false, stale: false, reason: 'invalid calendar date' };
  }
  if (diffDays < -OGRA_MAX_FUTURE_DAYS) {
    return { valid: false, stale: false, reason: `effective date ${effectiveDate} is unexpectedly in the future` };
  }
  if (diffDays > OGRA_MAX_FRESH_DAYS) {
    return { valid: true, stale: true, reason: `notification effective date ${effectiveDate} is ${diffDays} days old` };
  }
  return { valid: true, stale: false, reason: null };
}

export function parseOgraFuelNotificationText(text, referenceMs = Date.now()) {
  const safeText = typeof text === 'string' ? text : '';
  const rejected = [];
  const extracted = { petrol: null, diesel: null };

  if (!safeText.trim()) {
    return {
      ...extracted,
      rejected: [{ fuel: 'all', reason: 'PDF contained no extractable text' }],
    };
  }

  const extractSection = (headingRe) => {
    const match = headingRe.exec(safeText);
    if (!match) return null;
    const start = match.index;
    const rest = safeText.slice(start + match[0].length);
    const nextHeading =
      /\b(?:PETROL\s*\(MS\)\s*Price|Diesel\s*\(HSD\)\s*Price|High\s+Speed\s+Diesel\s+Price|Hi[\-\s]?Octane|Kerosene|SKO|LPG|CNG)\b/i.exec(
        rest
      );
    return nextHeading ? safeText.slice(start, start + match[0].length + nextHeading.index) : safeText.slice(start);
  };

  const extractFuel = ({ key, label, headingRe, totalPatterns, calcPatterns, roundPatterns }) => {
    const section = extractSection(headingRe);
    if (!section) {
      rejected.push({ fuel: key, reason: `${label} section not found in PDF` });
      return;
    }

    const dateRaw =
      (/Effective\s+(?:Dated\s+)?([A-Za-z]+\s+\d{1,2},?\s*\d{4})/i.exec(section) || [])[1] ||
      (/Price\s+Components\s*\|\s*Unit\s*\|\s*(\d{1,2}[\s\-][A-Za-z]{3,9}[\s\-]\d{2,4})/i.exec(section) || [])[1] ||
      (/(\d{1,2}-[A-Za-z]{3}-\d{2})\b/.exec(section) || [])[1] ||
      null;
    const effectiveDate = dateRaw ? parseSourceDateToISO(dateRaw, referenceMs) : null;
    const dateCheck = validateOgraEffectiveDate(effectiveDate, referenceMs);
    if (!dateCheck.valid) {
      rejected.push({ fuel: key, reason: `${label}: ${dateCheck.reason}` });
      return;
    }

    if (!/\bRS\/LTR\b|\bRs\.?\s*\/\s*L(?:tr|itre)\b/i.test(section)) {
      rejected.push({ fuel: key, reason: `${label}: missing RS/LTR unit verification` });
      return;
    }

    const price = pickOgraNumber(section, totalPatterns);
    if (price === null || !isWithinSafetyBounds(key, price, null, SAFETY_RULES)) {
      rejected.push({ fuel: key, reason: `${label}: final notified price missing or outside safety bounds (${price})` });
      return;
    }

    const calcPrice = calcPatterns ? pickOgraNumber(section, calcPatterns) : null;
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

    extracted[key] = {
      price,
      effectiveDate,
      isStale: dateCheck.stale,
      note: dateCheck.stale
        ? dateCheck.reason
        : formulaVerified
          ? 'Formula cross-checked (calculated + rounding = total)'
          : null,
    };
  };

  extractFuel({
    key: 'petrol',
    label: 'Petrol (MS)',
    headingRe: /PETROL\s*\(MS\)\s*Price/i,
    totalPatterns: [
      /Total\s+Petrol\s+Price\s*\(excl\.?\s*Secondary[^|]{0,30}\|\s*RS\/LTR\s*\|\s*[^|]{0,40}\|\s*(\d{2,3}\.\d{2})/i,
      /Total\s+Petrol\s+Price[\s\S]{0,120}?RS\/LTR[\s\S]{0,40}?(\d{2,3}\.\d{2})/i,
    ],
    calcPatterns: [/Total\s+Calculated\s+Petrol\s+Price[\s\S]{0,80}?(\d{2,3}\.\d{2})/i],
    roundPatterns: [/Rounding-off\s+Adjustment\s*\|\s*RS\/LTR\s*\|\s*[A-Z]\s*\|\s*(-?\d+\.\d{2})/i],
  });

  extractFuel({
    key: 'diesel',
    label: 'Diesel (HSD)',
    headingRe: /Diesel\s*\(HSD\)\s*Price|High\s+Speed\s+Diesel\s*Price/i,
    totalPatterns: [
      /Total\s+Diesel\s+Price\s*\(excl\.?\s*Secondary[^|]{0,30}\|\s*RS\/LTR\s*\|\s*[^|]{0,40}\|\s*(\d{2,3}\.\d{2})/i,
      /Total\s+Diesel\s+Price[\s\S]{0,120}?RS\/LTR[\s\S]{0,40}?(\d{2,3}\.\d{2})/i,
    ],
    calcPatterns: [/Total(?:\s+Total)?\s+Calculated\s+Diesel\s+Price[\s\S]{0,80}?(\d{2,3}\.\d{2})/i],
    roundPatterns: [/Rounding-off\s+Adjustment\s*\|\s*RS\/LTR\s*\|\s*[A-Z]\s*\|\s*(-?\d+\.\d{2})/i],
  });

  return { ...extracted, rejected };
}

export function extractOgraPricesFromPdf(pdfBuffer, referenceMs = Date.now()) {
  const decodedText = extractPdfTextFromBuffer(pdfBuffer);
  return parseOgraFuelNotificationText(decodedText, referenceMs);
}

/**
 * Fetches latest Petrol & Diesel prices directly from OGRA (ogra.org.pk).
 * Independently verifies each fuel from official FlateDecode/ToUnicode PDFs.
 * Never invents missing prices or labels stale notifications as fresh official prices.
 */
async function fetchFromOgra(referenceMs) {
  const listingUrl = 'https://www.ogra.org.pk/price-publications';
  const htmlBuf = await fetchBufferWithTimeout(listingUrl, MAX_HTML_BYTES, FETCH_TIMEOUT_MS, 'text/html');
  const html = htmlBuf.toString('utf8');

  const pdfLinks = [];
  for (const m of html.matchAll(/href="(https:\/\/www\.ogra\.org\.pk\/download\/(\d+)\?lang=en)"/gi)) {
    const pdfUrl = m[1];
    const notificationId = m[2];
    if (!pdfLinks.some((item) => item.pdfUrl === pdfUrl)) {
      pdfLinks.push({ pdfUrl, notificationId });
    }
  }
  if (pdfLinks.length === 0) {
    throw new Error('OGRA PDF link not found on price-publications');
  }

  let petrol = null;
  let diesel = null;
  const rejected = [];

  for (const row of pdfLinks.slice(0, 6)) {
    try {
      const pdfBuf = await fetchBufferWithTimeout(row.pdfUrl, MAX_PDF_BYTES, FETCH_TIMEOUT_MS, 'application/pdf');
      const parsed = extractOgraPricesFromPdf(pdfBuf, referenceMs);

      if (parsed.petrol && !parsed.petrol.isStale) {
        if (!petrol || parsed.petrol.effectiveDate > petrol.effectiveDate) {
          petrol = {
            ...parsed.petrol,
            notificationId: row.notificationId,
            sourceUrl: row.pdfUrl,
            sourceName: 'OGRA (Official Notification PDF)',
            sourceClassification: 'official',
          };
        }
      } else if (parsed.petrol?.isStale) {
        rejected.push(`#${row.notificationId} petrol: stale (${parsed.petrol.effectiveDate})`);
      }

      if (parsed.diesel && !parsed.diesel.isStale) {
        if (!diesel || parsed.diesel.effectiveDate > diesel.effectiveDate) {
          diesel = {
            ...parsed.diesel,
            notificationId: row.notificationId,
            sourceUrl: row.pdfUrl,
            sourceName: 'OGRA (Official Notification PDF)',
            sourceClassification: 'official',
          };
        }
      } else if (parsed.diesel?.isStale) {
        rejected.push(`#${row.notificationId} diesel: stale (${parsed.diesel.effectiveDate})`);
      }

      if (parsed.rejected.length > 0 && (!petrol || !diesel)) {
        for (const r of parsed.rejected) {
          rejected.push(`#${row.notificationId} ${r.fuel}: ${r.reason}`);
        }
      }

      if (petrol && diesel) break;
    } catch (err) {
      rejected.push(`#${row.notificationId}: ${err.message}`);
    }
  }

  if (!petrol && !diesel) {
    throw new Error(`No decodable non-stale OGRA petrol/diesel PDF found (${rejected.join('; ')})`);
  }

  return {
    petrol,
    diesel,
    sourceUrl: petrol?.sourceUrl || diesel?.sourceUrl || listingUrl,
    notificationId: petrol?.notificationId || diesel?.notificationId || null,
    rejected,
  };
}

/**
 * Parses structured JSON-LD ExchangeRateSpecification entries from investify.pk/usd-to-pkr.
 * Strictly separates:
 * - Interbank (SBP-attributed mirror)
 * - Open market buying
 * - Open market selling
 */
function parseInvestifyUsdHtml(html, referenceMs) {
  let interbank = null;
  let openMarketSell = null;
  let openMarketBuy = null;
  let explicitDate = null;
  let fallbackDate = null;

  const ldScripts = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const scriptTag of ldScripts) {
    const body = scriptTag.replace(/^<script[^>]*>/i, '').replace(/<\/script>$/i, '').trim();
    try {
      const json = JSON.parse(body);
      const nodes = Array.isArray(json) ? json : [json];
      for (const node of nodes) {
        if (node?.dateModified && !fallbackDate) {
          fallbackDate = parseSourceDateToISO(String(node.dateModified), referenceMs);
        }
        if (typeof node?.description === 'string') {
          if (!explicitDate) {
            const descDate = /Dollar rate in Pakistan today,\s*([A-Za-z]+\s+\d{1,2},?\s+\d{4})/i.exec(
              node.description
            );
            if (descDate) explicitDate = parseSourceDateToISO(descDate[1], referenceMs);
          }
          const buyMatch = /open\s+market\s+Rs\.?\s*(\d{2,3}(?:\.\d{1,4})?)\s*buying/i.exec(node.description);
          if (buyMatch) openMarketBuy = Number(buyMatch[1]);
          const sellMatch = /Rs\.?\s*(\d{2,3}(?:\.\d{1,4})?)\s*selling/i.exec(node.description);
          if (sellMatch && openMarketSell === null) openMarketSell = Number(sellMatch[1]);
          const ibDescMatch = /interbank\s+Rs\.?\s*(\d{2,3}(?:\.\d{1,4})?)\s*\(SBP\)/i.exec(node.description);
          if (ibDescMatch && interbank === null) interbank = Number(ibDescMatch[1]);
        }
        const entities = Array.isArray(node?.mainEntity) ? node.mainEntity : [];
        for (const ent of entities) {
          if (ent?.['@type'] !== 'ExchangeRateSpecification') continue;
          const name = String(ent.name || '').toLowerCase();
          const price = Number(ent?.currentExchangeRate?.price);
          if (!isValidPositiveNumber(price)) continue;
          if (/interbank/.test(name) && /state bank|sbp/.test(name)) {
            interbank = price;
          } else if (/open\s+market/.test(name) && /selling/.test(name)) {
            openMarketSell = price;
          } else if (/open\s+market/.test(name) && /buying/.test(name)) {
            openMarketBuy = price;
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  return { interbank, openMarketBuy, openMarketSell, effectiveDate: explicitDate || fallbackDate };
}

/**
 * Fetches USD/PKR:
 * 1. Tries direct official sbp.org.pk first.
 * 2. If SBP blocks server IPs (Cloudflare 403), reads strictly separated rates from investify.pk
 *    and labels them private_mirror / private_aggregator — NEVER direct SBP official.
 */
async function fetchFromSbpOrMirror(referenceMs) {
  let sbpDirectError = null;
  try {
    const buf = await fetchBufferWithTimeout(
      'https://www.sbp.org.pk/ecodata/rates/m2m/m2m-current.asp',
      MAX_HTML_BYTES,
      6000,
      'text/html'
    );
    const html = buf.toString('utf8');
    if (/Attention Required!\s*\|\s*Cloudflare/i.test(html)) {
      sbpDirectError = 'Cloudflare challenge on sbp.org.pk';
    } else {
      const m = /USD[\s\S]{0,180}?(\d{3}\.\d{2,4})/i.exec(html);
      const dateMatch = /([A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4})/.exec(html);
      if (m) {
        return {
          mode: 'official_direct',
          sbpDirectError: null,
          interbank: {
            price: Number(m[1]),
            effectiveDate: dateMatch ? parseSourceDateToISO(dateMatch[1], referenceMs) : null,
            sourceName: 'State Bank of Pakistan (sbp.org.pk)',
            sourceUrl: 'https://www.sbp.org.pk/ecodata/rates/m2m/m2m-current.asp',
            sourceClassification: 'official',
            rateCategory: 'usd_pkr_interbank',
          },
          openMarketBuy: null,
          openMarketSell: null,
        };
      }
      sbpDirectError = 'USD/PKR rate row not found on sbp.org.pk';
    }
  } catch (err) {
    sbpDirectError = err?.message || 'sbp.org.pk unreachable';
  }

  // Fallback: private mirror (truthfully attributed to investify.pk, NEVER disguised as direct SBP)
  const mirrorUrl = 'https://investify.pk/usd-to-pkr';
  const buf2 = await fetchBufferWithTimeout(mirrorUrl, MAX_HTML_BYTES, FETCH_TIMEOUT_MS, 'text/html');
  const html2 = buf2.toString('utf8');
  const parsed = parseInvestifyUsdHtml(html2, referenceMs);

  if (
    !isValidPositiveNumber(parsed.interbank) &&
    !isValidPositiveNumber(parsed.openMarketBuy) &&
    !isValidPositiveNumber(parsed.openMarketSell)
  ) {
    throw new Error(`No USD/PKR rates parsed from mirror (direct SBP error: ${sbpDirectError})`);
  }

  return {
    mode: 'private_mirror',
    sbpDirectError,
    interbank: isValidPositiveNumber(parsed.interbank)
      ? {
          price: parsed.interbank,
          effectiveDate: parsed.effectiveDate,
          sourceName: 'Investify (SBP-attributed Interbank Mirror)',
          sourceUrl: mirrorUrl,
          sourceClassification: 'private_mirror',
          rateCategory: 'usd_pkr_interbank_mirror',
          note: `Direct sbp.org.pk unavailable (${sbpDirectError}). Figure attributed to SBP interbank by private mirror investify.pk.`,
        }
      : null,
    openMarketBuy: isValidPositiveNumber(parsed.openMarketBuy)
      ? {
          price: parsed.openMarketBuy,
          effectiveDate: parsed.effectiveDate,
          sourceName: 'Investify (Open Market Buying)',
          sourceUrl: mirrorUrl,
          sourceClassification: 'private_aggregator',
          rateCategory: 'usd_pkr_open_market_buy',
          note: 'Open-market buying reference from private aggregator investify.pk (not SBP interbank).',
        }
      : null,
    openMarketSell: isValidPositiveNumber(parsed.openMarketSell)
      ? {
          price: parsed.openMarketSell,
          effectiveDate: parsed.effectiveDate,
          sourceName: 'Investify (Open Market Selling)',
          sourceUrl: mirrorUrl,
          sourceClassification: 'private_aggregator',
          rateCategory: 'usd_pkr_open_market_sell',
          note: 'Open-market selling reference from private aggregator investify.pk (not SBP interbank).',
        }
      : null,
  };
}

/**
 * Parses distinct gold benchmarks from investify.pk/gold-rate-in-pakistan:
 * - APGJSA-attributed 24K per tola (clearly marked private_mirror — NOT direct APGJSA)
 * - Karachi Sarafa Board 24K per tola (clearly separated!)
 * - International XAU spot USD/oz (clearly separated — NEVER converted into local Sarafa gold)
 */
async function fetchGoldFromMirror(referenceMs) {
  const mirrorUrl = 'https://investify.pk/gold-rate-in-pakistan';
  const buf = await fetchBufferWithTimeout(mirrorUrl, MAX_HTML_BYTES, FETCH_TIMEOUT_MS, 'text/html');
  const html = buf.toString('utf8');
  const text = stripHtmlToText(html);

  const modMatch = /"dateModified":\s*"([^"]+)"/i.exec(html);
  const modifiedRef = modMatch ? modMatch[1] : referenceMs;

  // 1. APGJSA-attributed announced 24K per tola (explicit APGJSA section only)
  let apgjsa24k = null;
  let apgjsaDate = null;
  const apgjsaMatch =
    /All Pakistan Gems and Jewellers Sarafa Association\s*\(APGJSA\)[\s\S]{0,160}?Rs\.?\s*([\d,]+)\s+per\s+tola(?:[\s\S]{0,140}?Announced\s+([A-Za-z]+\s+\d{1,2}(?:,?\s+\d{4})?))?/i.exec(
      text
    );
  if (apgjsaMatch) {
    const val = Number(apgjsaMatch[1].replace(/,/g, ''));
    if (isValidPositiveNumber(val)) apgjsa24k = val;
    if (apgjsaMatch[2]) apgjsaDate = parseSourceDateToISO(apgjsaMatch[2], modifiedRef);
  }

  // 2. Karachi Sarafa Board 24K per tola (explicitly distinct from APGJSA!)
  let karachi24k = null;
  let karachiDate = null;
  const descMatch = /24K\s+Rs\.?\s*([\d,]+)\s+per\s+tola(?:\s*\(([^)]*)\))?/i.exec(html);
  if (descMatch) {
    const val = Number(descMatch[1].replace(/,/g, ''));
    if (isValidPositiveNumber(val)) karachi24k = val;
    const weekdayMatch = /([A-Za-z]+)(?:&#x27;|&#39;|')s\s+(?:closing|announced)\s+rate/i.exec(
      descMatch[2] || ''
    );
    if (weekdayMatch) {
      karachiDate = resolvePreviousWeekdayPktISO(weekdayMatch[1], modifiedRef);
    }
  }
  if (!karachiDate && /Karachi board/i.test(text)) {
    const kbWeekday = /([A-Za-z]+)'s\s+closing\s+rate\s*[·•-]\s*Karachi\s+board/i.exec(text);
    if (kbWeekday) {
      karachiDate = resolvePreviousWeekdayPktISO(kbWeekday[1], modifiedRef);
    }
  }
  if (!karachiDate && karachi24k !== null) {
    karachiDate = parseSourceDateToISO(String(modifiedRef), referenceMs);
  }

  // 3. International XAU spot price in USD per troy ounce (strictly separate from Pakistan Sarafa)
  let worldSpotUsdPerOz = null;
  const spotMatch = /Gold\s+in\s+US\s+dollars\s*\$\s*([\d,]+(?:\.\d{1,2})?)\s*\/\s*oz/i.exec(text);
  if (spotMatch) {
    const val = Number(spotMatch[1].replace(/,/g, ''));
    if (isValidPositiveNumber(val)) worldSpotUsdPerOz = val;
  }

  if (apgjsa24k === null && karachi24k === null && worldSpotUsdPerOz === null) {
    throw new Error('No gold benchmarks parsed from investify.pk');
  }

  return {
    mirrorUrl,
    apgjsa24k: apgjsa24k !== null ? { price: apgjsa24k, effectiveDate: apgjsaDate } : null,
    karachi24k: karachi24k !== null ? { price: karachi24k, effectiveDate: karachiDate } : null,
    worldSpotUsdPerOz:
      worldSpotUsdPerOz !== null
        ? { price: worldSpotUsdPerOz, effectiveDate: getTodayPktISO(modifiedRef) }
        : null,
  };
}

function applySafeRecord(key, candidate, prevRecord, nowMs) {
  const prevPrice = prevRecord?.isAvailable ? prevRecord.price : null;
  if (!candidate || !isWithinSafetyBounds(key, candidate.price, prevPrice, SAFETY_RULES)) {
    return prevRecord?.isAvailable
      ? markRecordStale(prevRecord, 'Candidate rate failed validation bounds; preserving previous record.')
      : prevRecord;
  }

  const nextDate = candidate.effectiveDate || null;
  // Never replace a newer verified date with an older date
  if (prevRecord?.isAvailable && prevRecord.effectiveDate && nextDate && nextDate < prevRecord.effectiveDate) {
    return prevRecord;
  }

  return createRateRecord({
    price: candidate.price,
    unit: candidate.unit,
    currency: candidate.currency ?? 'PKR',
    sourceName: candidate.sourceName,
    sourceUrl: candidate.sourceUrl ?? null,
    sourceClassification: candidate.sourceClassification,
    rateCategory: candidate.rateCategory,
    effectiveDate: nextDate,
    retrievedAt: nowMs,
    verifiedAt: nowMs,
    dataStatus: candidate.dataStatus ?? null,
    notificationId: candidate.notificationId ?? null,
    calculationBasis: candidate.calculationBasis ?? null,
    note: candidate.note ?? null,
    maxFreshDays: candidate.maxFreshDays ?? null,
  });
}

function staleOrUnavailable(prevRecord, unavailableArgs, reason) {
  if (prevRecord?.isAvailable) {
    return markRecordStale(prevRecord, reason);
  }
  return createUnavailableRateRecord({ ...unavailableArgs, reason });
}

export async function refreshOfficialRates(force = false) {
  const now = Date.now();
  const minInterval = cacheState.lastCheckHadFailure ? FAILED_RETRY_INTERVAL_MS : CHECK_INTERVAL_MS;
  if (!force && cacheState.lastCheckedAt > 0 && now - cacheState.lastCheckedAt < minInterval) {
    return buildPublicResponse(cacheState.rates, cacheState.lastCheckedAt, cacheState.sources);
  }

  if (cacheState.inFlight) {
    return cacheState.inFlight;
  }

  cacheState.inFlight = (async () => {
    const checkedAt = Date.now();
    const [ograRes, usdRes, goldRes] = await Promise.allSettled([
      fetchFromOgra(checkedAt),
      fetchFromSbpOrMirror(checkedAt),
      fetchGoldFromMirror(checkedAt),
    ]);

    const prev = cacheState.rates;
    const next = { ...prev };
    const sources = {};

    // 1. OGRA Petrol & Diesel (official PDF — independently validated per fuel)
    if (ograRes.status === 'fulfilled') {
      const ogra = ograRes.value;
      const ograPartial = !ogra.petrol || !ogra.diesel;
      sources.ogra = {
        status: ograPartial ? 'partial' : 'ok',
        classification: 'official',
        sourceUrl: ogra.sourceUrl,
        notificationId: ogra.notificationId,
        ...(ogra.rejected.length > 0 ? { rejected: ogra.rejected } : {}),
      };
      next.petrol = ogra.petrol
        ? applySafeRecord(
            'petrol',
            {
              price: ogra.petrol.price,
              unit: 'litre',
              currency: 'PKR',
              effectiveDate: ogra.petrol.effectiveDate,
              sourceName: ogra.petrol.sourceName,
              sourceUrl: ogra.petrol.sourceUrl,
              sourceClassification: ogra.petrol.sourceClassification,
              rateCategory: 'petrol',
              notificationId: ogra.petrol.notificationId,
              note: ogra.petrol.note,
              maxFreshDays: OGRA_MAX_FRESH_DAYS,
            },
            prev.petrol,
            checkedAt
          )
        : staleOrUnavailable(
            prev.petrol,
            {
              unit: 'litre',
              currency: 'PKR',
              rateCategory: 'petrol',
              sourceName: 'OGRA (ogra.org.pk)',
              sourceUrl: ogra.sourceUrl,
            },
            ogra.rejected.find((r) => /petrol/i.test(r)) || 'Petrol price not found in OGRA PDF'
          );

      next.diesel = ogra.diesel
        ? applySafeRecord(
            'diesel',
            {
              price: ogra.diesel.price,
              unit: 'litre',
              currency: 'PKR',
              effectiveDate: ogra.diesel.effectiveDate,
              sourceName: ogra.diesel.sourceName,
              sourceUrl: ogra.diesel.sourceUrl,
              sourceClassification: ogra.diesel.sourceClassification,
              rateCategory: 'diesel',
              notificationId: ogra.diesel.notificationId,
              note: ogra.diesel.note,
              maxFreshDays: OGRA_MAX_FRESH_DAYS,
            },
            prev.diesel,
            checkedAt
          )
        : staleOrUnavailable(
            prev.diesel,
            {
              unit: 'litre',
              currency: 'PKR',
              rateCategory: 'diesel',
              sourceName: 'OGRA (ogra.org.pk)',
              sourceUrl: ogra.sourceUrl,
            },
            ogra.rejected.find((r) => /diesel/i.test(r)) || 'Diesel price not found in OGRA PDF'
          );
    } else {
      const reason = ograRes.reason?.message || 'OGRA fetch failed';
      sources.ogra = { status: 'failed', classification: 'official', error: reason };
      next.petrol = staleOrUnavailable(
        prev.petrol,
        {
          unit: 'litre',
          currency: 'PKR',
          rateCategory: 'petrol',
          sourceName: 'OGRA (ogra.org.pk)',
          sourceUrl: 'https://www.ogra.org.pk/price-publications',
        },
        reason
      );
      next.diesel = staleOrUnavailable(
        prev.diesel,
        {
          unit: 'litre',
          currency: 'PKR',
          rateCategory: 'diesel',
          sourceName: 'OGRA (ogra.org.pk)',
          sourceUrl: 'https://www.ogra.org.pk/price-publications',
        },
        reason
      );
      console.error('[official-rates] OGRA check failed:', reason);
    }

    // 2. USD/PKR (direct SBP if available; else strictly separated private mirror records)
    if (usdRes.status === 'fulfilled') {
      const usd = usdRes.value;
      sources.usdPkr = {
        status: 'ok',
        mode: usd.mode,
        classification: usd.mode === 'official_direct' ? 'official' : 'private_mirror',
        ...(usd.sbpDirectError ? { directSbpError: usd.sbpDirectError } : {}),
      };

      if (usd.interbank) {
        next.usdPkr = applySafeRecord(
          'usdPkr',
          {
            ...usd.interbank,
            unit: 'PKR',
            currency: 'PKR',
            maxFreshDays: 4,
          },
          prev.usdPkr,
          checkedAt
        );
      } else {
        next.usdPkr = staleOrUnavailable(
          prev.usdPkr,
          {
            unit: 'PKR',
            currency: 'PKR',
            rateCategory: 'usd_pkr_interbank',
            sourceName: 'State Bank of Pakistan (sbp.org.pk)',
            sourceUrl: 'https://www.sbp.org.pk/ecodata/rates/m2m/m2m-current.asp',
          },
          'SBP interbank rate not present in response'
        );
      }

      if (usd.openMarketBuy) {
        next.usdPkrOpenMarketBuy = applySafeRecord(
          'usdPkrOpenMarketBuy',
          {
            ...usd.openMarketBuy,
            unit: 'PKR',
            currency: 'PKR',
            maxFreshDays: 4,
          },
          prev.usdPkrOpenMarketBuy,
          checkedAt
        );
      }
      if (usd.openMarketSell) {
        next.usdPkrOpenMarketSell = applySafeRecord(
          'usdPkrOpenMarketSell',
          {
            ...usd.openMarketSell,
            unit: 'PKR',
            currency: 'PKR',
            maxFreshDays: 4,
          },
          prev.usdPkrOpenMarketSell,
          checkedAt
        );
      }
    } else {
      const reason = usdRes.reason?.message || 'USD/PKR check failed';
      sources.usdPkr = { status: 'failed', classification: 'unavailable', error: reason };
      next.usdPkr = staleOrUnavailable(
        prev.usdPkr,
        {
          unit: 'PKR',
          currency: 'PKR',
          rateCategory: 'usd_pkr_interbank',
          sourceName: 'State Bank of Pakistan (sbp.org.pk)',
          sourceUrl: 'https://www.sbp.org.pk/ecodata/rates/m2m/m2m-current.asp',
        },
        reason
      );
      next.usdPkrOpenMarketBuy = staleOrUnavailable(
        prev.usdPkrOpenMarketBuy,
        { unit: 'PKR', currency: 'PKR', rateCategory: 'usd_pkr_open_market_buy' },
        reason
      );
      next.usdPkrOpenMarketSell = staleOrUnavailable(
        prev.usdPkrOpenMarketSell,
        { unit: 'PKR', currency: 'PKR', rateCategory: 'usd_pkr_open_market_sell' },
        reason
      );
      console.error('[official-rates] USD/PKR check failed:', reason);
    }

    // 3. Gold (strictly separated: APGJSA-attributed mirror, Karachi Board mirror, Intl XAU spot)
    if (goldRes.status === 'fulfilled') {
      const gold = goldRes.value;
      sources.gold = {
        status: 'ok',
        classification: 'private_mirror',
        sourceUrl: gold.mirrorUrl,
        directApgjsaAvailable: false,
      };

      if (gold.apgjsa24k) {
        next.gold24kPerTola = applySafeRecord(
          'gold24kPerTola',
          {
            price: gold.apgjsa24k.price,
            unit: 'tola',
            currency: 'PKR',
            effectiveDate: gold.apgjsa24k.effectiveDate,
            sourceName: 'Investify (APGJSA-attributed Mirror)',
            sourceUrl: gold.mirrorUrl,
            sourceClassification: 'private_mirror',
            rateCategory: 'gold_local_apgjsa_mirror',
            note: 'Read from private mirror investify.pk attributing APGJSA; not fetched from an official APGJSA server.',
            maxFreshDays: 4,
          },
          prev.gold24kPerTola,
          checkedAt
        );
        // Derive 22K strictly from validated 24K base (explicitly marked derived)
        if (next.gold24kPerTola?.isAvailable) {
          const derived22 = Math.round(next.gold24kPerTola.price * (22 / 24));
          next.gold22kPerTola = createRateRecord({
            price: derived22,
            unit: 'tola',
            currency: 'PKR',
            effectiveDate: next.gold24kPerTola.effectiveDate,
            sourceName: 'Derived from APGJSA-attributed Mirror (24K)',
            sourceUrl: gold.mirrorUrl,
            sourceClassification: 'derived',
            rateCategory: 'gold_local_derived',
            dataStatus: next.gold24kPerTola.isStale ? 'stale' : 'derived',
            retrievedAt: checkedAt,
            verifiedAt: checkedAt,
            calculationBasis: '24K APGJSA-attributed × (22 / 24)',
            note: 'Calculated from the 24K rate above; not independently published as a separate 22K bulletin.',
            maxFreshDays: 4,
          });
        }
      } else {
        next.gold24kPerTola = staleOrUnavailable(
          prev.gold24kPerTola,
          {
            unit: 'tola',
            currency: 'PKR',
            rateCategory: 'gold_local_apgjsa_mirror',
            sourceName: 'Investify (APGJSA-attributed Mirror)',
            sourceUrl: gold.mirrorUrl,
          },
          'APGJSA-attributed 24K rate not found on investify.pk'
        );
        next.gold22kPerTola = staleOrUnavailable(
          prev.gold22kPerTola,
          {
            unit: 'tola',
            currency: 'PKR',
            rateCategory: 'gold_local_derived',
          },
          'APGJSA-attributed 24K base unavailable'
        );
      }

      if (gold.karachi24k) {
        next.goldKarachiBoard24kPerTola = applySafeRecord(
          'goldKarachiBoard24kPerTola',
          {
            price: gold.karachi24k.price,
            unit: 'tola',
            currency: 'PKR',
            effectiveDate: gold.karachi24k.effectiveDate,
            sourceName: 'Investify (Karachi Sarafa Board Mirror)',
            sourceUrl: gold.mirrorUrl,
            sourceClassification: 'private_mirror',
            rateCategory: 'gold_local_karachi_board_mirror',
            note: 'Karachi Sarafa Board closing rate via private mirror investify.pk (distinct from APGJSA).',
            maxFreshDays: 4,
          },
          prev.goldKarachiBoard24kPerTola,
          checkedAt
        );
      }

      if (gold.worldSpotUsdPerOz) {
        next.goldWorldSpotUsdPerOz = applySafeRecord(
          'goldWorldSpotUsdPerOz',
          {
            price: gold.worldSpotUsdPerOz.price,
            unit: 'oz',
            currency: 'USD',
            effectiveDate: gold.worldSpotUsdPerOz.effectiveDate,
            sourceName: 'Investify (International XAU Spot Reference)',
            sourceUrl: gold.mirrorUrl,
            sourceClassification: 'international_spot',
            rateCategory: 'gold_international_spot_xau',
            note: 'International XAU spot USD/oz — NOT a Pakistan local Sarafa gold quote.',
            maxFreshDays: 4,
          },
          prev.goldWorldSpotUsdPerOz,
          checkedAt
        );
      }
    } else {
      const reason = goldRes.reason?.message || 'Gold mirror check failed';
      sources.gold = { status: 'failed', classification: 'private_mirror', error: reason };
      next.gold24kPerTola = staleOrUnavailable(
        prev.gold24kPerTola,
        {
          unit: 'tola',
          currency: 'PKR',
          rateCategory: 'gold_local_apgjsa_mirror',
          sourceName: 'Investify (APGJSA-attributed Mirror)',
          sourceUrl: 'https://investify.pk/gold-rate-in-pakistan',
        },
        reason
      );
      next.gold22kPerTola = staleOrUnavailable(
        prev.gold22kPerTola,
        { unit: 'tola', currency: 'PKR', rateCategory: 'gold_local_derived' },
        reason
      );
      next.goldKarachiBoard24kPerTola = staleOrUnavailable(
        prev.goldKarachiBoard24kPerTola,
        {
          unit: 'tola',
          currency: 'PKR',
          rateCategory: 'gold_local_karachi_board_mirror',
          sourceName: 'Investify (Karachi Sarafa Board Mirror)',
          sourceUrl: 'https://investify.pk/gold-rate-in-pakistan',
        },
        reason
      );
      console.error('[official-rates] Gold mirror check failed:', reason);
    }

    cacheState.rates = next;
    cacheState.sources = sources;
    cacheState.lastCheckedAt = checkedAt;
    cacheState.lastCheckHadFailure = hasCoreFailureOrUnavailable({
      petrol: next.petrol,
      diesel: next.diesel,
      usdPkr: next.usdPkr,
      gold24kPerTola: next.gold24kPerTola,
      sources,
    });
    cacheState.inFlight = null;
    return buildPublicResponse(next, checkedAt, sources);
  })().catch((err) => {
    cacheState.inFlight = null;
    console.error('[official-rates] unexpected refresh error:', err?.message || err);
    return buildPublicResponse(cacheState.rates, cacheState.lastCheckedAt || Date.now(), cacheState.sources);
  });

  return cacheState.inFlight;
}

function hasCoreFailureOrUnavailable(payload) {
  const coreRecords = [
    payload?.petrol,
    payload?.diesel,
    payload?.usdPkr,
    payload?.gold24kPerTola,
  ];
  const anyCoreBad = coreRecords.some(
    (rec) => !rec || !rec.isAvailable || rec.dataStatus === 'unavailable' || rec.isStale === true
  );
  const sources = payload?.sources || {};
  const anySourceFailed = ['ogra', 'usdPkr', 'gold'].some(
    (key) => sources[key]?.status === 'failed' || sources[key]?.status === 'partial'
  );
  return anyCoreBad || anySourceFailed;
}

export function getCacheControlForPayload(payload) {
  if (hasCoreFailureOrUnavailable(payload)) {
    return {
      isHealthy: false,
      cacheControl: 'no-store, no-cache, must-revalidate, proxy-revalidate',
      pragma: 'no-cache',
      expires: '0',
    };
  }
  return {
    isHealthy: true,
    cacheControl: `public, max-age=0, s-maxage=${SUCCESS_EDGE_CACHE_SECONDS}, stale-while-revalidate=60`,
    pragma: null,
    expires: null,
  };
}

function buildPublicResponse(rates, checkedAt, sources) {
  return {
    // Existing backward-compatible fields
    checkedAt,
    nextCheckInSeconds: CHECK_INTERVAL_MS / 1000,
    petrol: rates.petrol,
    diesel: rates.diesel,
    usdPkr: rates.usdPkr,
    gold24kPerTola: rates.gold24kPerTola,
    gold22kPerTola: rates.gold22kPerTola,
    // Batch 1 standardized metadata & strictly separated benchmarks
    checkedAtUtc: toUtcISO(checkedAt),
    checkedAtPkt: formatPktTimestampISO(checkedAt),
    checkedDatePKT: getTodayPktISO(checkedAt),
    sources: sources || {},
    usdPkrOpenMarketBuy: rates.usdPkrOpenMarketBuy,
    usdPkrOpenMarketSell: rates.usdPkrOpenMarketSell,
    goldKarachiBoard24kPerTola: rates.goldKarachiBoard24kPerTola,
    goldWorldSpotUsdPerOz: rates.goldWorldSpotUsdPerOz,
  };
}

export default async function handler(req, res) {
  if (req?.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const payload = await refreshOfficialRates(false);
  const policy = getCacheControlForPayload(payload);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', policy.cacheControl);
  if (policy.pragma) res.setHeader('Pragma', policy.pragma);
  if (policy.expires) res.setHeader('Expires', policy.expires);
  return res.status(200).send(JSON.stringify(payload));
}
