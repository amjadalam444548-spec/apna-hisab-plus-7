#!/usr/bin/env node
/**
 * Automated Official Pakistan Rates Fetcher for Apna Hisab Plus.
 * Runs in GitHub Actions 3 times daily (6 AM, 10 AM, 2 PM PKT) — zero API keys, zero external paid proxies.
 *
 * Updates public/rates.json with:
 * - Fuel & Utilities (OGRA, NEPRA, SNGPL/SSGC): Petrol, Diesel, Hi-Octane, Mitti Ka Tel, LPG per kg, LPG Cylinder, CNG, Bijli Unit, Sui Gas Unit
 * - Sabzi (18), Phal (14), Rashan (20) across the exact 8 cities in Apna Hisab Plus (AMIS Punjab, PBS, ICT/provincial sources)
 * - Hajj (mora.gov.pk, checked once a week; falls back to previous year's rate with its year)
 * - Umrah starting package (preserved with date & disclaimer; never overwritten by unverified scrapers)
 *
 * Safety rule: if any official site fails, times out, or returns an abnormal jump,
 * the previous verified rate and its original date are preserved untouched.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const RATES_JSON_PATH = path.resolve(process.cwd(), 'public', 'rates.json');
const FETCH_TIMEOUT_MS = 15000;
const MAX_PDF_BYTES = 4 * 1024 * 1024;
const MAX_HTML_BYTES = 3 * 1024 * 1024;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export const CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
];

const AMIS_CITY_IDS = {
  Lahore: '1',
  Rawalpindi: '10',
  Faisalabad: '4',
  Multan: '5',
};

const SAFETY_BOUNDS = {
  petrol: { min: 100, max: 700, maxJumpPct: 0.15 },
  diesel: { min: 100, max: 750, maxJumpPct: 0.15 },
  'hi-octane': { min: 120, max: 800, maxJumpPct: 0.15 },
  'mitti-ka-tel': { min: 80, max: 500, maxJumpPct: 0.2 },
  'lpg-per-kg': { min: 100, max: 600, maxJumpPct: 0.25 },
  'lpg-cylinder': { min: 1200, max: 7500, maxJumpPct: 0.25 },
  cng: { min: 80, max: 450, maxJumpPct: 0.25 },
  'bijli-unit': { min: 5, max: 150, maxJumpPct: 0.35 },
  'sui-gas-unit': { min: 10, max: 5000, maxJumpPct: 0.35 },
  sabzi: { min: 10, max: 3000, maxJumpPct: 0.6 },
  phal: { min: 20, max: 4000, maxJumpPct: 0.6 },
  rashan: { min: 20, max: 10000, maxJumpPct: 0.4 },
};

// Match aliases from official AMIS / PBS tables to Apna Hisab Plus slugs
const ITEM_MATCH_RULES = {
  // Sabzi (18)
  aloo: ['potato', 'aloo'],
  pyaz: ['onion', 'pyaz'],
  tamatar: ['tomato', 'tamatar'],
  adrak: ['ginger', 'adrak'],
  lehsan: ['garlic', 'lehsan'],
  'hari-mirch': ['green chilli', 'green chili', 'hari mirch', 'chillies green'],
  'phool-gobhi': ['cauliflower', 'phool gobhi', 'gobi'],
  'band-gobhi': ['cabbage', 'band gobhi'],
  palak: ['spinach', 'palak'],
  baingan: ['brinjal', 'eggplant', 'baingan'],
  kheera: ['cucumber', 'kheera'],
  gajar: ['carrot', 'gajar'],
  matar: ['peas', 'matar'],
  bhindi: ['lady finger', 'okra', 'bhindi'],
  'shimla-mirch': ['capsicum', 'shimla mirch', 'bell pepper'],
  mooli: ['radish', 'mooli', 'turnip'],
  lauki: ['bottle gourd', 'lauki', 'loki', 'ghia kaddu', 'kaddu'],
  lemon: ['lemon', 'lemu', 'nimbu'],
  // Phal (14)
  seb: ['apple', 'saib', 'seb'],
  kela: ['banana', 'kela'],
  amrood: ['guava', 'amrood'],
  anaar: ['pomegranate', 'anaar', 'anar'],
  angoor: ['grapes', 'grape', 'angoor'],
  papita: ['papaya', 'papita'],
  cheeku: ['cheeku', 'chikoo', 'sapodilla'],
  kharbooza: ['melon', 'kharbooza', 'kharbuza'],
  tarbooz: ['watermelon', 'tarbooz'],
  aam: ['mango', 'aam'],
  malta: ['malta', 'orange', 'musambi'],
  kinnow: ['kinnow', 'kino', 'mandarin'],
  nashpati: ['pear', 'nashpati'],
  khajoor: ['dates', 'date', 'khajoor'],
  // Rashan (20)
  atta: ['wheat flour', 'atta', 'aata'],
  cheeni: ['sugar', 'cheeni'],
  ghee: ['vegetable ghee', 'banaspati ghee', 'ghee'],
  'cooking-oil': ['cooking oil'],
  'basmati-chawal': ['rice basmati', 'basmati rice', 'basmati'],
  'aam-chawal': ['rice irri', 'irri-6', 'irri 6', 'aam chawal'],
  'daal-masoor': ['pulse masoor', 'dal masoor', 'daal masoor', 'masoor'],
  'daal-moong': ['pulse moong', 'dal moong', 'daal moong', 'moong'],
  'daal-mash': ['pulse mash', 'dal mash', 'daal mash', 'mash'],
  'daal-chana': ['pulse gram', 'gram pulse', 'chana dal', 'daal chana'],
  besan: ['besan', 'gram flour'],
  doodh: ['milk fresh', 'fresh milk', 'doodh'],
  dahi: ['curd', 'yogurt', 'dahi'],
  anda: ['eggs', 'egg farm', 'anda'],
  chicken: ['chicken farm', 'chicken live', 'chicken meat', 'chicken'],
  'bara-gosht': ['beef', 'bara gosht'],
  'chhota-gosht': ['mutton', 'chota gosht', 'chhota gosht'],
  'chai-patti': ['tea lipton', 'tea packet', 'chai patti', 'black tea'],
  namak: ['salt powdered', 'salt', 'namak'],
  gur: ['gur', 'jaggery'],
};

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
  const pkt = new Date(Date.now() + 5 * 60 * 60 * 1000);
  return pkt.toISOString().slice(0, 10);
}

function parseEnglishDateToISO(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const isoMatch = /(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  const dmyMatch = /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/.exec(trimmed);
  if (dmyMatch) {
    const dd = dmyMatch[1].padStart(2, '0');
    const mm = dmyMatch[2].padStart(2, '0');
    return `${dmyMatch[3]}-${mm}-${dd}`;
  }

  const namedMatch = /([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/.exec(trimmed);
  if (namedMatch) {
    const mm = MONTH_MAP[namedMatch[1].toLowerCase()];
    if (mm) return `${namedMatch[3]}-${mm}-${namedMatch[2].padStart(2, '0')}`;
  }

  const dNamedMatch = /(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})/.exec(trimmed);
  if (dNamedMatch) {
    const mm = MONTH_MAP[dNamedMatch[2].toLowerCase()];
    if (mm) return `${dNamedMatch[3]}-${mm}-${dNamedMatch[1].padStart(2, '0')}`;
  }

  return null;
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

function updateItemRecord(prev, nextPrice, nextDate, sourceUrl, ruleKey, cadence, outOfSeason) {
  const base = {
    rate: prev?.rate ?? null,
    previousRate: prev?.previousRate ?? null,
    changeAmount: prev?.changeAmount ?? 0,
    unit: prev?.unit ?? 'kg',
    date: prev?.date ?? null,
    cadence: cadence ?? prev?.cadence ?? 'daily',
    outOfSeason: typeof outOfSeason === 'boolean' ? outOfSeason : Boolean(prev?.outOfSeason),
    sourceUrl: prev?.sourceUrl ?? sourceUrl ?? null,
  };

  if (typeof nextPrice !== 'number' || !Number.isFinite(nextPrice) || nextPrice <= 0) {
    // Keep existing verified rate with its original date — never overwrite with empty/wrong value
    return base;
  }

  const rounded = Math.round(nextPrice * 100) / 100;
  if (!isSafePrice(ruleKey, rounded, base.rate)) {
    return base;
  }

  const effectiveDate = nextDate || base.date || getTodayPKT();
  if (base.date && effectiveDate < base.date) {
    // Never roll back to an older date
    return base;
  }

  if (base.rate !== null && rounded !== base.rate) {
    return {
      ...base,
      previousRate: base.rate,
      rate: rounded,
      changeAmount: Math.round((rounded - base.rate) * 100) / 100,
      date: effectiveDate,
      outOfSeason: false,
      sourceUrl: sourceUrl || base.sourceUrl,
    };
  }

  return {
    ...base,
    rate: rounded,
    date: effectiveDate,
    outOfSeason: false,
    sourceUrl: sourceUrl || base.sourceUrl,
  };
}

async function fetchBuffer(url, maxBytes = MAX_HTML_BYTES, accept = '*/*') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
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
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
    const contentLength = Number(res.headers.get('content-length') || 0);
    if (contentLength > maxBytes) throw new Error(`Response too large: ${contentLength}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength > maxBytes) throw new Error(`Body too large: ${buf.byteLength}`);
    return buf;
  } finally {
    clearTimeout(timer);
  }
}

function decodePdfTextStream(inflatedLatin1) {
  const out = [];
  const blocks = inflatedLatin1.split(/BT[\r\n\s]/);
  for (let b = 1; b < blocks.length; b++) {
    const blk = blocks[b].split(/[\r\n\s]ET/)[0];
    let line = '';
    const tok = /\(([^()\\]*(?:\\.[^()\\]*)*)\)|(-?\d+(?:\.\d+)?)\s*/g;
    let t;
    while ((t = tok.exec(blk)) !== null) {
      if (t[1] !== undefined) {
        line += t[1].replace(/\\([()\\])/g, '$1');
      } else if (t[2] !== undefined && Number(t[2]) < -120) {
        line += ' ';
      }
    }
    const clean = line.replace(/\s+/g, ' ').trim();
    if (clean) out.push(clean);
  }
  return out.join('\n');
}

function extractAllTextFromPdf(pdfBuffer) {
  if (pdfBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new Error('Invalid PDF header');
  }
  const latin1 = pdfBuffer.toString('latin1');
  const re = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  const chunks = [];
  let match;
  while ((match = re.exec(latin1)) !== null) {
    const start = match.index + match[0].indexOf('\n') + 1;
    const end = match.index + match[0].lastIndexOf('endstream');
    let slice = pdfBuffer.subarray(start, end);
    while (slice.length && (slice[slice.length - 1] === 10 || slice[slice.length - 1] === 13)) {
      slice = slice.subarray(0, slice.length - 1);
    }
    try {
      const inflated = zlib.inflateSync(slice).toString('latin1');
      const decoded = decodePdfTextStream(inflated);
      if (decoded) chunks.push(decoded);
    } catch {
      // skip non-flate streams
    }
  }
  return chunks.join('\n');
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

/**
 * 1. Official OGRA Fuel & LPG Notifications (ogra.org.pk ONLY)
 */
async function fetchOgraFuelAndLpg() {
  const results = {};
  const listingUrl = 'https://www.ogra.org.pk/price-publications';
  const html = (await fetchBuffer(listingUrl, MAX_HTML_BYTES, 'text/html')).toString('utf8');

  // Find latest petroleum PDF link (Petrol, Diesel, Hi-Octane, Mitti Ka Tel)
  const pdfLinks = [];
  const linkRe = /href="(https:\/\/www\.ogra\.org\.pk\/download\/\d+\?lang=en)"/gi;
  let m;
  while ((m = linkRe.exec(html)) !== null) {
    if (!pdfLinks.includes(m[1])) pdfLinks.push(m[1]);
  }

  for (const pdfUrl of pdfLinks.slice(0, 6)) {
    try {
      const pdfBuf = await fetchBuffer(pdfUrl, MAX_PDF_BYTES, 'application/pdf');
      const text = extractAllTextFromPdf(pdfBuf);
      const effectiveDate =
        parseEnglishDateToISO((/Effective\s+(?:Dated\s+)?([A-Za-z]+\s+\d{1,2},?\s+\d{4})/i.exec(text) || [])[1]) ||
        parseEnglishDateToISO((/Effective\s+Dated\s+([A-Za-z]+\s+\d{1,2},?\s+\d{4})/i.exec(html) || [])[1]);

      if (!results.petrol) {
        const petrol = pickNumber(text, [
          /Total\s+Petrol\s+Price[^\d]{0,80}(\d{2,3}\.\d{2})/i,
          /MS\s*\(Petrol\)[^\d]{0,80}(\d{2,3}\.\d{2})/i,
        ]);
        if (petrol) results.petrol = { price: petrol, date: effectiveDate, sourceUrl: pdfUrl };
      }
      if (!results.diesel) {
        const diesel = pickNumber(text, [
          /Total\s+Diesel\s+Price[^\d]{0,80}(\d{2,3}\.\d{2})/i,
          /High\s+Speed\s+Diesel[^\d]{0,80}(\d{2,3}\.\d{2})/i,
        ]);
        if (diesel) results.diesel = { price: diesel, date: effectiveDate, sourceUrl: pdfUrl };
      }
      if (!results['hi-octane']) {
        const hobc = pickNumber(text, [
          /Hi[\-\s]?Octane[^\d]{0,80}(\d{2,3}\.\d{2})/i,
          /HOBC[^\d]{0,80}(\d{2,3}\.\d{2})/i,
        ]);
        if (hobc) results['hi-octane'] = { price: hobc, date: effectiveDate, sourceUrl: pdfUrl };
      }
      if (!results['mitti-ka-tel']) {
        const kero = pickNumber(text, [
          /Kerosene(?:\s+Oil)?[^\d]{0,80}(\d{2,3}\.\d{2})/i,
          /\bSKO\b[^\d]{0,80}(\d{2,3}\.\d{2})/i,
        ]);
        if (kero) results['mitti-ka-tel'] = { price: kero, date: effectiveDate, sourceUrl: pdfUrl };
      }
      if (!results['lpg-per-kg']) {
        const lpgKg = pickNumber(text, [
          /Consumer\s+Price[^\d]{0,60}Rs\.?\s*(\d{2,3}\.\d{2})\s*\/\s*kg/i,
          /Maximum\s+Consumer\s+Price[^\d]{0,80}(\d{2,3}\.\d{2})/i,
        ]);
        if (lpgKg) {
          results['lpg-per-kg'] = { price: lpgKg, date: effectiveDate, sourceUrl: pdfUrl };
          results['lpg-cylinder'] = {
            price: Math.round(lpgKg * 11.8 * 100) / 100,
            date: effectiveDate,
            sourceUrl: pdfUrl,
          };
        }
      }
      if (!results['lpg-cylinder']) {
        const lpgCyl = pickNumber(text, [
          /11\.8\s*kg[^\d]{0,60}([\d,]+\.\d{2})/i,
          /Domestic\s+Cylinder[^\d]{0,60}([\d,]+\.\d{2})/i,
        ]);
        if (lpgCyl) {
          results['lpg-cylinder'] = { price: lpgCyl, date: effectiveDate, sourceUrl: pdfUrl };
          if (!results['lpg-per-kg']) {
            results['lpg-per-kg'] = {
              price: Math.round((lpgCyl / 11.8) * 100) / 100,
              date: effectiveDate,
              sourceUrl: pdfUrl,
            };
          }
        }
      }
    } catch (err) {
      console.warn(`[ogra] skipped ${pdfUrl}: ${err.message}`);
    }
  }

  return results;
}

/**
 * 2. Official CNG, Bijli (NEPRA), and Sui Gas (OGRA) tariff checks
 */
async function fetchOfficialUtilities() {
  const results = {};

  // CNG from OGRA
  try {
    const url = 'https://www.ogra.org.pk/cng-prices';
    const html = (await fetchBuffer(url, MAX_HTML_BYTES, 'text/html')).toString('utf8');
    const cng = pickNumber(html, [/(\d{2,3}\.\d{2})\s*(?:PKR|Rs\.?)\s*\/\s*kg/i, /Region[\s\S]{0,120}?(\d{3}\.\d{2})/i]);
    if (cng) results.cng = { price: cng, date: getTodayPKT(), sourceUrl: url };
  } catch (err) {
    console.warn(`[cng] skipped: ${err.message}`);
  }

  // Electricity (Bijli Unit) from NEPRA
  try {
    const url = 'https://nepra.org.pk/tariff/Distribution.php';
    const html = (await fetchBuffer(url, MAX_HTML_BYTES, 'text/html')).toString('utf8');
    const bijli = pickNumber(html, [/Rs\.?\s*(\d{2}\.\d{2})\s*\/\s*kWh/i, /(\d{2}\.\d{2})\s*kWh/i]);
    if (bijli) results['bijli-unit'] = { price: bijli, date: getTodayPKT(), sourceUrl: url };
  } catch (err) {
    console.warn(`[nepra] skipped: ${err.message}`);
  }

  // Sui Gas Unit from OGRA gas notifications
  try {
    const url = 'https://www.ogra.org.pk/gas-price-notifications';
    const html = (await fetchBuffer(url, MAX_HTML_BYTES, 'text/html')).toString('utf8');
    const gas = pickNumber(html, [/MMBTU[\s\S]{0,60}?Rs\.?\s*([\d,]+(?:\.\d{2})?)/i]);
    if (gas) results['sui-gas-unit'] = { price: gas, date: getTodayPKT(), sourceUrl: url };
  } catch (err) {
    console.warn(`[sui-gas] skipped: ${err.message}`);
  }

  return results;
}

/**
 * 3. Parse HTML price table rows and map items to our exact slugs
 */
function extractItemsFromHtmlTable(html, sourceUrl) {
  const found = {};
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rowMatch;

  while ((rowMatch = rowRe.exec(html)) !== null) {
    const cells = [...rowMatch[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
      c[1].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim()
    );
    if (cells.length < 2) continue;
    const label = cells.slice(0, 2).join(' ').toLowerCase();

    for (const [slug, keywords] of Object.entries(ITEM_MATCH_RULES)) {
      if (found[slug]) continue;
      if (!keywords.some((kw) => label.includes(kw))) continue;

      // Pick the last numeric price cell in the row (retail/current rate)
      let price = null;
      for (let i = cells.length - 1; i >= 1; i--) {
        const cleaned = cells[i].replace(/,/g, '').replace(/Rs\.?/gi, '').trim();
        const numMatch = /^(\d{1,5}(?:\.\d{1,2})?)$/.exec(cleaned);
        if (numMatch) {
          const val = Number(numMatch[1]);
          if (Number.isFinite(val) && val > 0) {
            price = val;
            break;
          }
        }
      }
      if (price !== null) {
        found[slug] = { price, sourceUrl };
      }
    }
  }
  return found;
}

async function fetchPunjabAmisRates() {
  const byCity = {};
  for (const [city, cityId] of Object.entries(AMIS_CITY_IDS)) {
    try {
      const url = `https://www.amis.pk/ViewPrices.aspx?searchType=1&cityId=${cityId}`;
      const html = (await fetchBuffer(url, MAX_HTML_BYTES, 'text/html')).toString('utf8');
      const items = extractItemsFromHtmlTable(html, url);
      const dateMatch = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/.exec(html);
      const date = dateMatch ? parseEnglishDateToISO(dateMatch[1]) : getTodayPKT();
      byCity[city] = { date, items };
    } catch (err) {
      console.warn(`[amis:${city}] skipped: ${err.message}`);
    }
  }
  return byCity;
}

/**
 * 4. Official Pakistan Bureau of Statistics (PBS) SPI weekly prices (all cities fallback)
 */
async function fetchPbsSpiRates() {
  const url = 'https://www.pbs.gov.pk/content/sensitive-price-indicator-spi';
  const html = (await fetchBuffer(url, MAX_HTML_BYTES, 'text/html')).toString('utf8');
  const date = parseEnglishDateToISO(html) || getTodayPKT();
  const items = extractItemsFromHtmlTable(html, url);
  return { date, items };
}

/**
 * 5. Official Hajj Cost & Dates from mora.gov.pk (checked once per week)
 */
async function fetchHajjFromMora(prevHajj) {
  const lastChecked = prevHajj?.lastCheckedAt ? Date.parse(prevHajj.lastCheckedAt) : 0;
  const forceWeekly = process.argv.includes('--force-hajj');
  if (!forceWeekly && lastChecked > 0 && Date.now() - lastChecked < WEEK_MS) {
    return prevHajj;
  }

  const nowIso = new Date().toISOString();
  try {
    const url = 'https://mora.gov.pk/';
    const html = (await fetchBuffer(url, MAX_HTML_BYTES, 'text/html')).toString('utf8');
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

    const costMatch = /(?:Hajj\s+(?:Package|Dues|Cost)[^0-9]{0,60}|Rs\.?\s*)(1[.,]?\d{3}[.,]?\d{3}|\d{7})/i.exec(text);
    const parsedCost = costMatch ? Number(costMatch[1].replace(/[.,]/g, '')) : null;
    const validCost = parsedCost && parsedCost >= 700000 && parsedCost <= 2500000 ? parsedCost : null;

    const yearMatch = /Hajj\s+(202\d)/i.exec(text);
    const applyMatch = /last\s+date\s+(?:to\s+apply|for\s+submission)[^A-Za-z0-9]{0,20}([A-Za-z0-9,\s\-]{6,25})/i.exec(text);
    const ballotMatch = /ballot(?:ing)?\s+date[^A-Za-z0-9]{0,20}([A-Za-z0-9,\s\-]{6,25})/i.exec(text);

    if (validCost) {
      return {
        totalCostPkr: validCost,
        year: yearMatch ? Number(yearMatch[1]) : prevHajj?.year ?? new Date().getUTCFullYear(),
        lastDateToApply: applyMatch ? applyMatch[1].trim() : prevHajj?.lastDateToApply ?? null,
        ballotingDate: ballotMatch ? ballotMatch[1].trim() : prevHajj?.ballotingDate ?? null,
        date: getTodayPKT(),
        isPreviousYear: false,
        sourceUrl: url,
        lastCheckedAt: nowIso,
      };
    }
  } catch (err) {
    console.warn(`[mora] skipped: ${err.message}`);
  }

  // No new announcement found -> keep last year's rate with its year
  return {
    ...prevHajj,
    isPreviousYear: true,
    lastCheckedAt: nowIso,
  };
}

function getCategoryRuleKey(slug) {
  if (SAFETY_BOUNDS[slug]) return slug;
  const sabzi = ['aloo','pyaz','tamatar','adrak','lehsan','hari-mirch','phool-gobhi','band-gobhi','palak','baingan','kheera','gajar','matar','bhindi','shimla-mirch','mooli','lauki','lemon'];
  const phal = ['seb','kela','amrood','anaar','angoor','papita','cheeku','kharbooza','tarbooz','aam','malta','kinnow','nashpati','khajoor'];
  if (sabzi.includes(slug)) return 'sabzi';
  if (phal.includes(slug)) return 'phal';
  return 'rashan';
}

async function main() {
  const raw = await fs.readFile(RATES_JSON_PATH, 'utf8');
  const data = JSON.parse(raw);

  // 1 & 2. Fuel & Utilities
  const [ograRes, utilRes, amisRes, pbsRes] = await Promise.allSettled([
    fetchOgraFuelAndLpg(),
    fetchOfficialUtilities(),
    fetchPunjabAmisRates(),
    fetchPbsSpiRates(),
  ]);

  const fuelUpdates = {
    ...(ograRes.status === 'fulfilled' ? ograRes.value : {}),
    ...(utilRes.status === 'fulfilled' ? utilRes.value : {}),
  };

  for (const [slug, prevEntry] of Object.entries(data.gasBijli || {})) {
    const incoming = fuelUpdates[slug];
    if (incoming) {
      data.gasBijli[slug] = updateItemRecord(
        prevEntry,
        incoming.price,
        incoming.date,
        incoming.sourceUrl,
        getCategoryRuleKey(slug),
        slug.startsWith('lpg') || slug === 'bijli-unit' || slug === 'sui-gas-unit' ? 'monthly' : 'daily'
      );
    }
  }

  // 3 & 4. Sabzi (18), Phal (14), Rashan (20) per city
  const amisByCity = amisRes.status === 'fulfilled' ? amisRes.value : {};
  const pbsFallback = pbsRes.status === 'fulfilled' ? pbsRes.value : { date: getTodayPKT(), items: {} };

  for (const city of CITIES) {
    if (!data.cities[city]) continue;
    const cityAmis = amisByCity[city];

    for (const section of ['sabzi', 'phal', 'rashan']) {
      const bucket = data.cities[city][section];
      if (!bucket) continue;
      for (const [slug, prevEntry] of Object.entries(bucket)) {
        const hit = cityAmis?.items?.[slug] || pbsFallback?.items?.[slug];
        if (hit) {
          const hitDate = cityAmis?.items?.[slug] ? cityAmis.date : pbsFallback.date;
          bucket[slug] = updateItemRecord(
            prevEntry,
            hit.price,
            hitDate,
            hit.sourceUrl,
            getCategoryRuleKey(slug),
            section === 'rashan' ? 'weekly' : 'daily'
          );
        }
      }
    }
  }

  // 5. Hajj (weekly check on mora.gov.pk)
  data.hajj = await fetchHajjFromMora(data.hajj);

  // 6. Umrah starting package is preserved untouched (no official govt rate)
  data.updatedAt = new Date().toISOString();
  data.updatedDatePKT = getTodayPKT();

  await fs.writeFile(RATES_JSON_PATH, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  console.log(`[fetch-rates] Updated public/rates.json (${data.updatedDatePKT})`);
}

main().catch((err) => {
  console.error('[fetch-rates] Fatal error:', err);
  process.exit(1);
});
