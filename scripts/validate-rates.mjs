#!/usr/bin/env node
/**
 * Comprehensive rate data validator, diff checker, and safe atomic promoter
 * for Apna Hisab Plus (Phase 1, Batch 4).
 *
 * Zero external dependencies. Reuses Batch 1 PKT date and rate schema helpers.
 *
 * Guarantees:
 * - Never guesses or silently "fixes" suspicious prices.
 * - Rejects unavailable rates represented as 0, negative/impossible prices, invalid units,
 *   invalid PKT dates, missing source URLs, and private mirrors marked official.
 * - Enforces gold local vs international separation, currency interbank vs open-market
 *   separation, wholesale/retail consistency, commodity pack sizes, petrol/diesel
 *   notification consistency, LPG PBS-derived vs OGRA-notified distinction, and Sui Gas MMBTU.
 * - Distinguishes partial source failure from total source failure using fetch logs.
 * - Prevents timestamp-only commits and preserves last valid production data on any error.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  diffCalendarDaysPkt,
  getTodayPktISO,
  PKT_TIMEZONE,
} from './lib/pktDate.mjs';
import {
  DATA_STATUSES,
  isValidPositiveNumber,
  SOURCE_CLASSIFICATIONS,
  validateRateRecord,
} from './lib/rateSchema.mjs';

export const EXPECTED_CITIES = Object.freeze([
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
]);

export const REQUIRED_GAS_BIJLI_SLUGS = Object.freeze([
  'petrol',
  'diesel',
  'hi-octane',
  'lpg-per-kg',
  'lpg-cylinder',
  'cng',
  'mitti-ka-tel',
  'bijli-unit',
  'sui-gas-unit',
]);

export const EXPECTED_GAS_BIJLI_UNITS = Object.freeze({
  petrol: 'litre',
  diesel: 'litre',
  'hi-octane': 'litre',
  'mitti-ka-tel': 'litre',
  'lpg-per-kg': 'kg',
  'lpg-cylinder': '11.8 kg',
  cng: 'kg',
  'bijli-unit': 'unit',
  'sui-gas-unit': 'MMBTU',
});

export const EXPECTED_COMMODITY_UNITS = Object.freeze({
  kela: 'dozen',
  malta: 'dozen',
  kinnow: 'dozen',
  anda: 'dozen',
  atta: '10 kg',
  'cooking-oil': 'litre',
  doodh: 'litre',
});

export const PRICE_BOUNDS = Object.freeze({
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
  hajj: { min: 300000, max: 5000000, maxJumpPct: 0.6 },
  umrah: { min: 50000, max: 2000000, maxJumpPct: 0.6 },
  gold_pkr_tola: { min: 100000, max: 1500000, maxJumpPct: 0.15 },
  gold_usd_oz: { min: 1000, max: 10000, maxJumpPct: 0.15 },
  usd_pkr: { min: 150, max: 600, maxJumpPct: 0.15 },
});

const OFFICIAL_HOSTS = new Set([
  'ogra.org.pk',
  'pbs.gov.pk',
  'sbp.org.pk',
  'psopk.com',
  'fesco.com.pk',
  'nepra.org.pk',
  'commissionerkarachi.gos.pk',
  'amis.pk',
  'zarat.kp.gov.pk',
  'mora.gov.pk',
]);

const PRIVATE_MIRROR_HOST_PATTERNS = [
  /investify/i,
  /oilprices\.pk/i,
  /gold\.pk/i,
  /hamariweb/i,
  /forex\.pk/i,
  /urdupoint/i,
  /fawazahmed0/i,
  /currency-api/i,
  /exchangerate-api/i,
  /open\.er-api/i,
  /github/i,
  /jsdelivr/i,
];

const CORE_FETCH_SOURCES = Object.freeze([
  'OGRA',
  'PSO_Fuels',
  'PBS_SPI',
  'AMIS_Punjab',
  'Commissioner_Karachi',
  'DISCO_FESCO_Bijli',
  'KP_Zarat_Peshawar',
]);

const STALE_THRESHOLDS_DAYS = Object.freeze({
  daily: 3,
  weekly: 14,
  monthly: 45,
  fuel: 20,
});

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

const TIMESTAMP_ONLY_FIELDS = new Set([
  'updatedAt',
  'updatedDatePKT',
  'lastCheckedAt',
  'verifiedAt',
  'retrievedAt',
  'freshnessDays',
]);

export function isValidIsoCalendarDate(raw) {
  if (typeof raw !== 'string' || !ISO_DATE_RE.test(raw.trim())) return false;
  const trimmed = raw.trim();
  const [y, m, d] = trimmed.split('-').map(Number);
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseHttpUrlHost(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function isOfficialHost(host) {
  if (!host) return false;
  if (OFFICIAL_HOSTS.has(host)) return true;
  for (const allowed of OFFICIAL_HOSTS) {
    if (host.endsWith(`.${allowed}`)) return true;
  }
  return false;
}

export function isPrivateMirrorHostOrName(sourceUrl, sourceName) {
  const host = parseHttpUrlHost(sourceUrl) || '';
  const name = String(sourceName || '');
  return (
    PRIVATE_MIRROR_HOST_PATTERNS.some((re) => re.test(host)) ||
    /mirror|investify|oilprices\.pk|gold\.pk|hamariweb|forex\.pk|fawazahmed0|exchangerate-api|open\.er-api/i.test(name)
  );
}

function getOgraNotificationId(url) {
  if (typeof url !== 'string') return null;
  const m = /ogra\.org\.pk\/download\/(\d+)/i.exec(url);
  return m ? m[1] : null;
}

function checkBounds(label, value, rule, prevValue, errors, warnings) {
  if (!isValidPositiveNumber(value)) return;
  if (value < rule.min || value > rule.max) {
    errors.push(`${label}: price ${value} is outside plausible bounds [${rule.min}, ${rule.max}]`);
    return;
  }
  if (isValidPositiveNumber(prevValue)) {
    const pct = Math.abs(value - prevValue) / prevValue;
    if (pct > rule.maxJumpPct) {
      warnings.push(
        `${label}: large price jump ${(pct * 100).toFixed(1)}% (${prevValue} -> ${value}, threshold ${(rule.maxJumpPct * 100).toFixed(0)}%)`
      );
    }
  }
}

function validateProvenanceFlags(label, entry, errors) {
  const host = parseHttpUrlHost(entry.sourceUrl);
  const hasExplicitCls = entry.sourceClassification !== undefined;
  const hasExplicitStatus = entry.dataStatus !== undefined;

  if (hasExplicitCls && !SOURCE_CLASSIFICATIONS.includes(entry.sourceClassification)) {
    errors.push(`${label}: invalid sourceClassification "${String(entry.sourceClassification)}"`);
  }
  if (hasExplicitStatus && !DATA_STATUSES.includes(entry.dataStatus)) {
    errors.push(`${label}: invalid dataStatus "${String(entry.dataStatus)}"`);
  }
  if (entry.isOfficial === true && hasExplicitCls && entry.sourceClassification !== 'official') {
    errors.push(`${label}: isOfficial=true conflicts with sourceClassification="${entry.sourceClassification}"`);
  }

  const claimsOfficial =
    entry.sourceClassification === 'official' ||
    entry.isOfficial === true ||
    entry.dataStatus === 'official';

  if (claimsOfficial) {
    if (isPrivateMirrorHostOrName(entry.sourceUrl, entry.sourceName)) {
      errors.push(
        `${label}: private mirror/aggregator ("${entry.sourceName || host}") cannot be marked official`
      );
    } else if (entry.sourceUrl && !isOfficialHost(host)) {
      errors.push(`${label}: non-official host "${host}" cannot be marked official`);
    }
  }
}

function validateGasBijliEntry(slug, entry, prevEntry, ctx) {
  const { errors, warnings, referenceNow, strictUnits } = ctx;
  const label = `gasBijli.${slug}`;

  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    errors.push(`${label}: entry must be an object`);
    return;
  }

  const expectedUnit = EXPECTED_GAS_BIJLI_UNITS[slug];
  if (expectedUnit) {
    if (entry.unit !== expectedUnit) {
      const msg = `${label}: invalid unit "${String(entry.unit)}" (expected "${expectedUnit}")`;
      if (slug === 'sui-gas-unit' && !strictUnits && entry.unit === 'unit') {
        warnings.push(`${msg} [legacy pre-Batch-2 unit]`);
      } else {
        errors.push(msg);
      }
    }
  } else if (typeof entry.unit !== 'string' || !entry.unit.trim()) {
    errors.push(`${label}: missing unit`);
  }

  validateProvenanceFlags(label, entry, errors);

  const isUnavailable =
    entry.rate === null ||
    entry.rate === undefined ||
    entry.dataStatus === 'unavailable' ||
    entry.sourceClassification === 'unavailable';

  if (entry.rate === 0) {
    errors.push(`${label}: unavailable/empty rate must be null, never 0`);
    return;
  }

  if (typeof entry.rate === 'number') {
    if (!Number.isFinite(entry.rate)) {
      errors.push(`${label}: rate must be a finite number (got ${String(entry.rate)})`);
      return;
    }
    if (entry.rate < 0) {
      errors.push(`${label}: negative rate ${entry.rate} is invalid`);
      return;
    }
  } else if (entry.rate !== null && entry.rate !== undefined) {
    errors.push(`${label}: invalid non-numeric rate "${String(entry.rate)}"`);
    return;
  }

  if (isUnavailable) {
    if (entry.rate !== null && entry.rate !== undefined) {
      errors.push(`${label}: unavailable entry must have null rate (got ${entry.rate})`);
    }
    if (entry.isOfficial === true) {
      errors.push(`${label}: unavailable entry cannot have isOfficial=true`);
    }
    warnings.push(`${label}: unavailable (${entry.unavailableReason || 'no current value'})`);
    return;
  }

  // Available positive rate checks
  checkBounds(label, entry.rate, PRICE_BOUNDS[slug], prevEntry?.rate, errors, warnings);

  // Effective date check
  if (!isValidIsoCalendarDate(entry.date)) {
    errors.push(`${label}: missing or invalid PKT effective date "${String(entry.date)}"`);
  } else {
    const ageDays = diffCalendarDaysPkt(entry.date, referenceNow);
    if (ageDays !== null && ageDays < -1) {
      errors.push(`${label}: effective date ${entry.date} is in the future (${ageDays}d vs PKT today)`);
    } else {
      const maxFresh =
        slug === 'petrol' || slug === 'diesel'
          ? STALE_THRESHOLDS_DAYS.fuel
          : STALE_THRESHOLDS_DAYS[entry.cadence] ?? STALE_THRESHOLDS_DAYS.monthly;
      if (ageDays !== null && ageDays > maxFresh) {
        warnings.push(`${label}: stale rate effective ${entry.date} (${ageDays}d old > ${maxFresh}d threshold)`);
      }
    }
  }

  // Source URL check
  const host = parseHttpUrlHost(entry.sourceUrl);
  if (!host) {
    errors.push(`${label}: missing or invalid sourceUrl "${String(entry.sourceUrl)}"`);
  }

  // Petrol & Diesel must originate from OGRA (never silently substituted with PSO/PBS/mirrors)
  if ((slug === 'petrol' || slug === 'diesel') && host) {
    if (host !== 'ogra.org.pk' && !host.endsWith('.ogra.org.pk')) {
      errors.push(`${label}: expected official ogra.org.pk sourceUrl, got "${host}"`);
    }
  }

  // LPG survey-derived vs OGRA-notified distinction
  if (slug === 'lpg-per-kg' || slug === 'lpg-cylinder') {
    const fromPbs = host && (host === 'pbs.gov.pk' || host.endsWith('.pbs.gov.pk'));
    const fromOgra = host && (host === 'ogra.org.pk' || host.endsWith('.ogra.org.pk'));
    if (fromPbs) {
      if (entry.notificationId) {
        errors.push(`${label}: PBS survey-derived LPG must not carry an OGRA notificationId`);
      }
      if (entry.sourceClassification === 'official' || entry.isOfficial === true) {
        errors.push(`${label}: PBS 11.67 kg survey-derived LPG must be classified as derived, not official`);
      }
      if (slug === 'lpg-cylinder' && entry.packSize && entry.packSize !== '11.8 kg') {
        errors.push(`${label}: invalid packSize "${entry.packSize}" (expected "11.8 kg")`);
      }
      if (entry.surveyPackSize && !/11\.67/i.test(String(entry.surveyPackSize))) {
        errors.push(`${label}: unexpected PBS surveyPackSize "${entry.surveyPackSize}" (expected 11.67 kg cylinder)`);
      }
      if (entry.sourceClassification === undefined && entry.isDerived === undefined) {
        warnings.push(`${label}: legacy PBS-derived LPG entry missing explicit sourceClassification="derived" / isDerived=true`);
      }
    } else if (!fromOgra && host) {
      warnings.push(`${label}: unexpected LPG source host "${host}"`);
    }
  }

  // Sui Gas must have unit MMBTU (already enforced above) and not be confused with LPG/electricity
  if (slug === 'sui-gas-unit' && host && host === 'ogra.org.pk') {
    warnings.push(`${label}: verify Sui Gas source host "${host}" (expected PBS SPI MMBTU)`);
  }
}

function validateCommodityEntry(label, section, slug, entry, prevEntry, ctx) {
  const { errors, warnings, referenceNow } = ctx;

  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    errors.push(`${label}: entry must be an object`);
    return;
  }

  const expectedUnit = EXPECTED_COMMODITY_UNITS[slug] || 'kg';
  if (entry.unit !== expectedUnit) {
    errors.push(`${label}: invalid unit/pack size "${String(entry.unit)}" (expected "${expectedUnit}")`);
  }

  validateProvenanceFlags(label, entry, errors);

  // Wholesale / retail mixing check against source host
  const host = parseHttpUrlHost(entry.sourceUrl);
  if (entry.priceType) {
    const validPriceTypes = new Set([
      'wholesale_mandi',
      'retail_survey',
      'bachat_bazaar_retail',
      'retail',
      'wholesale',
    ]);
    if (!validPriceTypes.has(entry.priceType)) {
      errors.push(`${label}: invalid priceType "${String(entry.priceType)}"`);
    }
    if (host && host.endsWith('amis.pk') && /retail/i.test(entry.priceType)) {
      errors.push(`${label}: AMIS Punjab mandi price cannot be labeled retail ("${entry.priceType}")`);
    }
    if (host && host.endsWith('pbs.gov.pk') && /wholesale/i.test(entry.priceType)) {
      errors.push(`${label}: PBS SPI retail survey price cannot be labeled wholesale ("${entry.priceType}")`);
    }
    if (host && host.endsWith('commissionerkarachi.gos.pk') && entry.priceType === 'wholesale_mandi') {
      errors.push(`${label}: Commissioner Karachi Bazaar Grade-1 list must not be labeled wholesale_mandi`);
    }
  }

  if (entry.rate === 0) {
    errors.push(`${label}: unavailable rate must be null, never 0`);
    return;
  }

  if (typeof entry.rate === 'number') {
    if (!Number.isFinite(entry.rate)) {
      errors.push(`${label}: rate must be a finite number (got ${String(entry.rate)})`);
      return;
    }
    if (entry.rate < 0) {
      errors.push(`${label}: negative rate ${entry.rate} is invalid`);
      return;
    }
  } else if (entry.rate !== null && entry.rate !== undefined) {
    errors.push(`${label}: invalid non-numeric rate "${String(entry.rate)}"`);
    return;
  }

  if (entry.rate === null || entry.rate === undefined) {
    if (entry.isOfficial === true) {
      errors.push(`${label}: unavailable entry cannot have isOfficial=true`);
    }
    return;
  }

  checkBounds(label, entry.rate, PRICE_BOUNDS[section], prevEntry?.rate, errors, warnings);

  if (!isValidIsoCalendarDate(entry.date)) {
    errors.push(`${label}: missing or invalid PKT effective date "${String(entry.date)}"`);
  } else {
    const ageDays = diffCalendarDaysPkt(entry.date, referenceNow);
    if (ageDays !== null && ageDays < -1) {
      errors.push(`${label}: effective date ${entry.date} is in the future (${ageDays}d vs PKT today)`);
    } else {
      const maxFresh = STALE_THRESHOLDS_DAYS[entry.cadence] ?? STALE_THRESHOLDS_DAYS.weekly;
      if (ageDays !== null && ageDays > maxFresh) {
        warnings.push(`${label}: stale rate effective ${entry.date} (${ageDays}d old > ${maxFresh}d threshold)`);
      }
    }
  }

  if (!host) {
    errors.push(`${label}: missing or invalid sourceUrl "${String(entry.sourceUrl)}"`);
  }

  // Comparison integrity: previousRate & changeAmount must align arithmetically and not cross incompatible bases
  if (
    typeof entry.previousRate === 'number' &&
    Number.isFinite(entry.previousRate) &&
    entry.previousRate > 0 &&
    typeof entry.changeAmount === 'number' &&
    Number.isFinite(entry.changeAmount)
  ) {
    const expectedDelta = Math.round((entry.rate - entry.previousRate) * 100) / 100;
    if (Math.abs(expectedDelta - entry.changeAmount) > 0.05) {
      errors.push(
        `${label}: inconsistent delta math (rate ${entry.rate} - previousRate ${entry.previousRate} = ${expectedDelta}, got changeAmount ${entry.changeAmount})`
      );
    }
  } else if (
    typeof entry.changeAmount === 'number' &&
    entry.changeAmount !== 0 &&
    (entry.previousRate === null || entry.previousRate === undefined)
  ) {
    errors.push(`${label}: non-zero changeAmount (${entry.changeAmount}) without previousRate`);
  }

  if (prevEntry && typeof prevEntry === 'object' && typeof entry.previousRate === 'number' && entry.previousRate > 0) {
    const prevHost = parseHttpUrlHost(prevEntry.sourceUrl);
    const samePreviousBasis =
      (!prevHost || !host || prevHost === host) &&
      (!prevEntry.unit || prevEntry.unit === entry.unit) &&
      (!prevEntry.cadence || !entry.cadence || prevEntry.cadence === entry.cadence) &&
      (!prevEntry.priceType || !entry.priceType || prevEntry.priceType === entry.priceType);
    if (!samePreviousBasis && entry.previousRate === prevEntry.rate) {
      errors.push(
        `${label}: cross-source/cross-cadence comparison rejected (${prevHost || 'unknown'}/${prevEntry.cadence || 'unknown'} vs ${host || 'unknown'}/${entry.cadence || 'unknown'})`
      );
    }
  }
}

/**
 * Validates the complete public/rates.json payload.
 */
export function validateRatesJson(data, options = {}) {
  const {
    previousData = null,
    referenceNow = Date.now(),
    strictUnits = true,
  } = options;

  const errors = [];
  const warnings = [];
  const ctx = { errors, warnings, referenceNow, strictUnits };

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {
      valid: false,
      errors: ['Root rates payload must be a JSON object'],
      warnings,
      stats: { gasValid: 0, gasTotal: 0, cityItemsValid: 0, cityItemsTotal: 0, zeroCount: 0 },
    };
  }

  if (data.schemaVersion !== 1) {
    errors.push(`Invalid or missing schemaVersion "${String(data.schemaVersion)}" (expected 1)`);
  }

  if (typeof data.updatedAt !== 'string' || !ISO_TS_RE.test(data.updatedAt) || Number.isNaN(Date.parse(data.updatedAt))) {
    errors.push(`Invalid or missing updatedAt ISO timestamp "${String(data.updatedAt)}"`);
  }

  if (!isValidIsoCalendarDate(data.updatedDatePKT)) {
    errors.push(`Invalid or missing updatedDatePKT "${String(data.updatedDatePKT)}" (expected YYYY-MM-DD in ${PKT_TIMEZONE})`);
  } else if (typeof data.updatedAt === 'string' && !Number.isNaN(Date.parse(data.updatedAt))) {
    const expectedPkt = getTodayPktISO(Date.parse(data.updatedAt));
    if (expectedPkt && data.updatedDatePKT !== expectedPkt) {
      errors.push(
        `updatedDatePKT "${data.updatedDatePKT}" does not match PKT date "${expectedPkt}" of updatedAt "${data.updatedAt}"`
      );
    }
  }

  // Validate gasBijli
  let gasValid = 0;
  let gasTotal = 0;
  if (!data.gasBijli || typeof data.gasBijli !== 'object' || Array.isArray(data.gasBijli)) {
    errors.push('Missing required "gasBijli" object');
  } else {
    for (const slug of REQUIRED_GAS_BIJLI_SLUGS) {
      if (!Object.prototype.hasOwnProperty.call(data.gasBijli, slug)) {
        errors.push(`gasBijli.${slug}: required fuel/utility key is missing`);
      }
    }
    for (const [slug, entry] of Object.entries(data.gasBijli)) {
      gasTotal += 1;
      validateGasBijliEntry(slug, entry, previousData?.gasBijli?.[slug] ?? null, ctx);
      if (isValidPositiveNumber(entry?.rate)) gasValid += 1;
    }

    // Petrol & Diesel notification consistency
    const petrol = data.gasBijli.petrol;
    const diesel = data.gasBijli.diesel;
    if (petrol && diesel && isValidPositiveNumber(petrol.rate) && isValidPositiveNumber(diesel.rate)) {
      const pNotif = petrol.notificationId || getOgraNotificationId(petrol.sourceUrl);
      const dNotif = diesel.notificationId || getOgraNotificationId(diesel.sourceUrl);
      if (pNotif && dNotif && pNotif !== dNotif) {
        errors.push(
          `gasBijli petrol/diesel OGRA notification mismatch (petrol #${pNotif} vs diesel #${dNotif})`
        );
      }
      if (petrol.date && diesel.date && petrol.date !== diesel.date) {
        warnings.push(
          `gasBijli petrol (${petrol.date}) and diesel (${diesel.date}) carry different effective dates`
        );
      }
    }

    // LPG consistency (11.8 kg cylinder vs per-kg rate)
    const lpgKg = data.gasBijli['lpg-per-kg'];
    const lpgCyl = data.gasBijli['lpg-cylinder'];
    if (lpgKg && lpgCyl && isValidPositiveNumber(lpgKg.rate) && isValidPositiveNumber(lpgCyl.rate)) {
      const expectedCyl = lpgKg.rate * 11.8;
      const diffPct = Math.abs(lpgCyl.rate - expectedCyl) / expectedCyl;
      if (diffPct > 0.05) {
        warnings.push(
          `gasBijli LPG cylinder (${lpgCyl.rate}) differs ${(diffPct * 100).toFixed(1)}% from 11.8 x lpg-per-kg (${expectedCyl.toFixed(2)})`
        );
      }
    }
  }

  // Validate cities
  let cityItemsValid = 0;
  let cityItemsTotal = 0;
  if (!data.cities || typeof data.cities !== 'object' || Array.isArray(data.cities)) {
    errors.push('Missing required "cities" object');
  } else {
    for (const city of EXPECTED_CITIES) {
      const cityObj = data.cities[city];
      if (!cityObj || typeof cityObj !== 'object') {
        errors.push(`cities.${city}: required city object is missing`);
        continue;
      }
      for (const section of ['sabzi', 'phal', 'rashan']) {
        const bucket = cityObj[section];
        if (!bucket || typeof bucket !== 'object') {
          errors.push(`cities.${city}.${section}: required section is missing`);
          continue;
        }
        for (const [slug, entry] of Object.entries(bucket)) {
          cityItemsTotal += 1;
          validateCommodityEntry(
            `cities.${city}.${section}.${slug}`,
            section,
            slug,
            entry,
            previousData?.cities?.[city]?.[section]?.[slug] ?? null,
            ctx
          );
          if (isValidPositiveNumber(entry?.rate)) cityItemsValid += 1;
        }
      }
    }
  }

  // Validate hajj & umrah metadata if present
  if (data.hajj && typeof data.hajj === 'object') {
    if (data.hajj.totalCostPkr === 0) {
      errors.push('hajj.totalCostPkr: unavailable cost must be null, never 0');
    } else if (data.hajj.totalCostPkr !== null && data.hajj.totalCostPkr !== undefined) {
      checkBounds('hajj.totalCostPkr', data.hajj.totalCostPkr, PRICE_BOUNDS.hajj, previousData?.hajj?.totalCostPkr, errors, warnings);
    }
    if (data.hajj.date && !isValidIsoCalendarDate(data.hajj.date)) {
      errors.push(`hajj.date: invalid date "${String(data.hajj.date)}"`);
    }
    if (data.hajj.isPreviousYear) {
      warnings.push(`hajj: displaying previous-year (${data.hajj.year ?? 'unknown'}) reference cost`);
    }
  }

  if (data.umrah && typeof data.umrah === 'object') {
    if (data.umrah.startingPackagePkr === 0) {
      errors.push('umrah.startingPackagePkr: unavailable estimate must be null, never 0');
    } else if (data.umrah.startingPackagePkr !== null && data.umrah.startingPackagePkr !== undefined) {
      checkBounds('umrah.startingPackagePkr', data.umrah.startingPackagePkr, PRICE_BOUNDS.umrah, previousData?.umrah?.startingPackagePkr, errors, warnings);
    }
    if (data.umrah.date && !isValidIsoCalendarDate(data.umrah.date)) {
      errors.push(`umrah.date: invalid date "${String(data.umrah.date)}"`);
    }
  }

  // Reject totally empty dataset
  if (gasValid === 0 && cityItemsValid === 0) {
    errors.push('Generated rates payload contains zero valid positive rates across gasBijli and cities');
  }

  // Validate optional standardized Batch 1 rate records if bundled in payload
  if (data.gold || data.currency || data.standardizedRates) {
    const apiResult = validateApiRatesPayload(data.standardizedRates || data, { referenceNow });
    errors.push(...apiResult.errors);
    warnings.push(...apiResult.warnings);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    stats: {
      gasValid,
      gasTotal,
      cityItemsValid,
      cityItemsTotal,
    },
  };
}

/**
 * Validates standardized Batch 1 rate records (e.g., api/rates.js output),
 * enforcing gold local vs international separation and currency interbank vs open-market separation.
 */
export function validateApiRatesPayload(payload, options = {}) {
  const errors = [];
  const warnings = [];
  const { referenceNow = Date.now() } = options;

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, errors: ['API rates payload must be an object'], warnings };
  }

  const recordKeys = [
    'petrol',
    'diesel',
    'usdPkr',
    'usdPkrOpenMarketBuy',
    'usdPkrOpenMarketSell',
    'gold24kPerTola',
    'gold22kPerTola',
    'goldKarachiBoard24kPerTola',
    'goldWorldSpotUsdPerOz',
  ];

  for (const key of recordKeys) {
    const rec = payload[key];
    if (!rec) continue;
    const label = `api.${key}`;
    const res = validateRateRecord(rec);
    if (!res.valid) {
      for (const e of res.errors) errors.push(`${label}: ${e}`);
    }
    validateProvenanceFlags(label, rec, errors);

    if (rec.isAvailable && isValidPositiveNumber(rec.price)) {
      if (key === 'petrol') checkBounds(label, rec.price, PRICE_BOUNDS.petrol, null, errors, warnings);
      if (key === 'diesel') checkBounds(label, rec.price, PRICE_BOUNDS.diesel, null, errors, warnings);
      if (key === 'usdPkr' || key === 'usdPkrOpenMarketBuy' || key === 'usdPkrOpenMarketSell') {
        checkBounds(label, rec.price, PRICE_BOUNDS.usd_pkr, null, errors, warnings);
      }
      if (key === 'gold24kPerTola' || key === 'gold22kPerTola' || key === 'goldKarachiBoard24kPerTola') {
        checkBounds(label, rec.price, PRICE_BOUNDS.gold_pkr_tola, null, errors, warnings);
      }
      if (key === 'goldWorldSpotUsdPerOz') {
        checkBounds(label, rec.price, PRICE_BOUNDS.gold_usd_oz, null, errors, warnings);
      }
      if (rec.effectiveDate && isValidIsoCalendarDate(rec.effectiveDate)) {
        const ageDays = diffCalendarDaysPkt(rec.effectiveDate, referenceNow);
        if (ageDays !== null && ageDays < -1) {
          errors.push(`${label}: effectiveDate ${rec.effectiveDate} is in the future`);
        }
      }
    }
  }

  // Gold local vs international XAU separation
  for (const localKey of ['gold24kPerTola', 'gold22kPerTola', 'goldKarachiBoard24kPerTola']) {
    const rec = payload[localKey];
    if (!rec || !rec.isAvailable) continue;
    if (
      rec.rateCategory === 'gold_international_spot_xau' ||
      rec.sourceClassification === 'international_spot' ||
      /xau|world\s*spot|international\s*spot/i.test(String(rec.sourceName || ''))
    ) {
      errors.push(`${localKey}: international XAU spot data must not be placed in a Pakistan local gold slot`);
    }
    if (rec.currency !== 'PKR') {
      errors.push(`${localKey}: local Pakistan gold record must use currency "PKR" (got "${rec.currency}")`);
    }
  }

  const spot = payload.goldWorldSpotUsdPerOz;
  if (spot && spot.isAvailable) {
    if (spot.currency !== 'USD') {
      errors.push(`goldWorldSpotUsdPerOz: XAU spot record must use currency "USD" (got "${spot.currency}")`);
    }
    if (/apgjsa|sarafa/i.test(String(spot.sourceName || ''))) {
      errors.push('goldWorldSpotUsdPerOz: local Sarafa/APGJSA data must not be placed in the international XAU spot slot');
    }
  }

  // Currency interbank vs open-market separation
  const interbank = payload.usdPkr;
  if (interbank && interbank.isAvailable) {
    if (
      interbank.rateCategory === 'usd_pkr_open_market_buy' ||
      interbank.rateCategory === 'usd_pkr_open_market_sell' ||
      /open[\s-]?market/i.test(String(interbank.sourceName || ''))
    ) {
      errors.push('usdPkr: open-market rate must not be mixed into the interbank USD/PKR slot');
    }
  }
  const omBuy = payload.usdPkrOpenMarketBuy;
  const omSell = payload.usdPkrOpenMarketSell;
  if (omBuy?.isAvailable && /interbank/i.test(String(omBuy.sourceName || ''))) {
    errors.push('usdPkrOpenMarketBuy: interbank rate must not be placed in the open-market buy slot');
  }
  if (omSell?.isAvailable && /interbank/i.test(String(omSell.sourceName || ''))) {
    errors.push('usdPkrOpenMarketSell: interbank rate must not be placed in the open-market sell slot');
  }
  if (omBuy?.isAvailable && omSell?.isAvailable && omSell.price < omBuy.price) {
    errors.push(`open-market sell (${omSell.price}) cannot be lower than open-market buy (${omBuy.price})`);
  }

  return { valid: errors.length === 0, errors, warnings };
}

function stripVolatileTimestamps(value) {
  if (Array.isArray(value)) return value.map(stripVolatileTimestamps);
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const key of Object.keys(value).sort()) {
    if (TIMESTAMP_ONLY_FIELDS.has(key)) continue;
    out[key] = stripVolatileTimestamps(value[key]);
  }
  return out;
}

/**
 * Compares previous vs candidate public/rates.json ignoring volatile timestamps.
 * Also flags any previously valid positive rate that would be erased to null/missing.
 */
export function computeMeaningfulDiff(previousData, candidateData) {
  if (!previousData || typeof previousData !== 'object') {
    return {
      hasMeaningfulChanges: true,
      changedKeys: ['<initial>'],
      wipedValidKeys: [],
      wipedValidCount: 0,
      timestampOnly: false,
    };
  }

  const changedKeys = [];
  const wipedValidKeys = [];

  const compareEntry = (label, prevEntry, nextEntry) => {
    const prevNorm = JSON.stringify(stripVolatileTimestamps(prevEntry ?? null));
    const nextNorm = JSON.stringify(stripVolatileTimestamps(nextEntry ?? null));
    if (prevNorm !== nextNorm) {
      changedKeys.push(label);
    }
    if (isValidPositiveNumber(prevEntry?.rate) && !isValidPositiveNumber(nextEntry?.rate)) {
      wipedValidKeys.push(label);
    }
  };

  const gasKeys = new Set([
    ...Object.keys(previousData.gasBijli || {}),
    ...Object.keys(candidateData?.gasBijli || {}),
  ]);
  for (const slug of gasKeys) {
    compareEntry(`gasBijli.${slug}`, previousData.gasBijli?.[slug], candidateData?.gasBijli?.[slug]);
  }

  const cityKeys = new Set([
    ...Object.keys(previousData.cities || {}),
    ...Object.keys(candidateData?.cities || {}),
  ]);
  for (const city of cityKeys) {
    for (const section of ['sabzi', 'phal', 'rashan']) {
      const prevBucket = previousData.cities?.[city]?.[section] || {};
      const nextBucket = candidateData?.cities?.[city]?.[section] || {};
      const itemKeys = new Set([...Object.keys(prevBucket), ...Object.keys(nextBucket)]);
      for (const slug of itemKeys) {
        compareEntry(`cities.${city}.${section}.${slug}`, prevBucket[slug], nextBucket[slug]);
      }
    }
  }

  if (
    JSON.stringify(stripVolatileTimestamps(previousData.hajj ?? null)) !==
    JSON.stringify(stripVolatileTimestamps(candidateData?.hajj ?? null))
  ) {
    changedKeys.push('hajj');
  }
  if (
    JSON.stringify(stripVolatileTimestamps(previousData.umrah ?? null)) !==
    JSON.stringify(stripVolatileTimestamps(candidateData?.umrah ?? null))
  ) {
    changedKeys.push('umrah');
  }

  const timestampsChanged =
    previousData.updatedAt !== candidateData?.updatedAt ||
    previousData.updatedDatePKT !== candidateData?.updatedDatePKT;

  return {
    hasMeaningfulChanges: changedKeys.length > 0,
    changedKeys,
    wipedValidKeys,
    wipedValidCount: wipedValidKeys.length,
    timestampOnly: changedKeys.length === 0 && timestampsChanged,
  };
}

/**
 * Parses scripts/fetch-rates.mjs stdout summary to distinguish ok / partial / total_failure.
 */
export function parseFetchLogStatus(logText) {
  if (!logText || typeof logText !== 'string') {
    return { status: 'unknown', totalCore: 0, okCore: 0, failedCore: 0, staleCore: 0, ocrIssues: [], sources: {} };
  }

  const sources = {};
  const lines = logText.split(/\r?\n/);
  let inSection = false;
  for (const line of lines) {
    if (line.includes('=== OFFICIAL SOURCE STATUS ===')) {
      inSection = true;
      continue;
    }
    if (inSection && line.startsWith('===')) break;
    if (inSection) {
      const m = /^\s*([A-Za-z0-9_]+):\s*(.+)$/.exec(line);
      if (m) sources[m[1]] = m[2].trim();
    }
  }

  let okCore = 0;
  let failedCore = 0;
  let staleCore = 0;
  const ocrIssues = [];

  for (const name of CORE_FETCH_SOURCES) {
    const val = sources[name];
    if (!val) continue;
    if (/^FAILED\b/i.test(val)) {
      failedCore += 1;
    } else if (/^STALE\b/i.test(val)) {
      staleCore += 1;
    } else if (/^OK\b/i.test(val)) {
      okCore += 1;
      if (name === 'Commissioner_Karachi' && (/live portal unreachable/i.test(val) || /OCR FAILED/i.test(val))) {
        ocrIssues.push(val);
      }
    }
  }

  const totalCore = okCore + failedCore + staleCore;
  let status = 'unknown';
  if (totalCore > 0) {
    if (okCore === 0 && failedCore > 0) {
      status = 'total_failure';
    } else if (failedCore > 0 || staleCore > 0 || ocrIssues.length > 0) {
      status = 'partial';
    } else {
      status = 'ok';
    }
  }

  return { status, totalCore, okCore, failedCore, staleCore, ocrIssues, sources };
}

export function formatMarkdownSummary({ validation, diff, fetchStatus, promoted, blockedReason }) {
  const lines = [];
  const headline = blockedReason
    ? `❌ FAILED — ${blockedReason}`
    : fetchStatus.status === 'partial'
      ? `⚠️ PARTIAL — Validated with degraded sources (${fetchStatus.failedCore} failed, ${fetchStatus.staleCore} stale)`
      : promoted
        ? '✅ SUCCESS — Validated and promoted updated rates'
        : diff?.timestampOnly
          ? 'ℹ️ SKIPPED — Timestamp-only change; no commit needed'
          : '✅ VALID — No meaningful rate changes';

  lines.push(`## Apna Hisab Plus Rate Update Summary`);
  lines.push('');
  lines.push(`**Status:** ${headline}`);
  lines.push('');

  if (validation?.stats) {
    const s = validation.stats;
    lines.push(`- **Gas & Bijli coverage:** ${s.gasValid}/${s.gasTotal}`);
    lines.push(`- **City commodity coverage:** ${s.cityItemsValid}/${s.cityItemsTotal}`);
    lines.push(`- **Validation errors:** ${validation.errors.length}`);
    lines.push(`- **Validation warnings:** ${validation.warnings.length}`);
  }

  if (diff) {
    lines.push(`- **Meaningful changes:** ${diff.changedKeys.length}`);
    lines.push(`- **Wiped valid items:** ${diff.wipedValidCount}`);
    lines.push(`- **Timestamp-only update:** ${diff.timestampOnly ? 'Yes (skipped)' : 'No'}`);
    lines.push(`- **Promoted to production:** ${promoted ? 'Yes' : 'No'}`);
  }

  if (fetchStatus && Object.keys(fetchStatus.sources || {}).length > 0) {
    lines.push('');
    lines.push('### Source Fetch Status');
    for (const [k, v] of Object.entries(fetchStatus.sources)) {
      lines.push(`- **${k}:** ${v}`);
    }
  }

  if (validation?.errors?.length) {
    lines.push('');
    lines.push('### Validation Errors');
    for (const err of validation.errors.slice(0, 30)) {
      lines.push(`- ${err}`);
    }
    if (validation.errors.length > 30) {
      lines.push(`- ...and ${validation.errors.length - 30} more errors`);
    }
  }

  if (validation?.warnings?.length) {
    lines.push('');
    lines.push('### Validation Warnings');
    for (const warn of validation.warnings.slice(0, 25)) {
      lines.push(`- ${warn}`);
    }
    if (validation.warnings.length > 25) {
      lines.push(`- ...and ${validation.warnings.length - 25} more warnings`);
    }
  }

  return `${lines.join('\n')}\n`;
}

function parseArgs(argv) {
  const opts = {
    candidate: path.resolve(process.cwd(), 'public', 'rates.json'),
    previous: null,
    fetchLog: null,
    summaryOut: null,
    diffOut: null,
    promoteTo: null,
    allowLegacy: false,
    allowWipe: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--candidate' && argv[i + 1]) opts.candidate = path.resolve(argv[++i]);
    else if (arg === '--previous' && argv[i + 1]) opts.previous = path.resolve(argv[++i]);
    else if (arg === '--fetch-log' && argv[i + 1]) opts.fetchLog = path.resolve(argv[++i]);
    else if (arg === '--summary-out' && argv[i + 1]) opts.summaryOut = path.resolve(argv[++i]);
    else if (arg === '--diff-out' && argv[i + 1]) opts.diffOut = path.resolve(argv[++i]);
    else if (arg === '--promote-to' && argv[i + 1]) opts.promoteTo = path.resolve(argv[++i]);
    else if (arg === '--allow-legacy') opts.allowLegacy = true;
    else if (arg === '--allow-wipe') opts.allowWipe = true;
  }
  return opts;
}

async function readJsonSafe(filePath) {
  const raw = await fs.readFile(filePath, 'utf8');
  if (!raw.trim()) {
    throw new Error(`File is empty: ${filePath}`);
  }
  return JSON.parse(raw);
}

async function atomicPromote(srcPath, destPath) {
  const tmpDest = `${destPath}.tmp-${process.pid}`;
  const content = await fs.readFile(srcPath);
  await fs.writeFile(tmpDest, content);
  await fs.rename(tmpDest, destPath);
}

async function runCli() {
  const opts = parseArgs(process.argv.slice(2));
  let previousData = null;
  let candidateData = null;
  let fetchStatus = { status: 'unknown', totalCore: 0, okCore: 0, failedCore: 0, staleCore: 0, ocrIssues: [], sources: {} };
  let validation = { valid: false, errors: [], warnings: [], stats: null };
  let diff = null;
  let promoted = false;
  let blockedReason = null;

  if (opts.previous) {
    try {
      previousData = await readJsonSafe(opts.previous);
    } catch (err) {
      blockedReason = `Failed to read previous valid rates (${err.message})`;
    }
  }

  let logReadWarning = null;
  if (opts.fetchLog) {
    try {
      const logText = await fs.readFile(opts.fetchLog, 'utf8');
      fetchStatus = parseFetchLogStatus(logText);
    } catch (err) {
      fetchStatus = { status: 'unknown', totalCore: 0, okCore: 0, failedCore: 0, staleCore: 0, ocrIssues: [], sources: {} };
      logReadWarning = `Could not read fetch log: ${err.message}`;
    }
  }

  try {
    candidateData = await readJsonSafe(opts.candidate);
  } catch (err) {
    validation = {
      valid: false,
      errors: [`Candidate rates file is invalid or empty: ${err.message}`],
      warnings: logReadWarning ? [logReadWarning] : [],
      stats: { gasValid: 0, gasTotal: 0, cityItemsValid: 0, cityItemsTotal: 0 },
    };
    blockedReason = blockedReason || 'Invalid or empty generated rates file';
  }

  if (candidateData) {
    validation = validateRatesJson(candidateData, {
      previousData,
      strictUnits: !opts.allowLegacy,
    });
    if (logReadWarning) validation.warnings.push(logReadWarning);
    if (previousData) {
      diff = computeMeaningfulDiff(previousData, candidateData);
    }
  }

  if (!blockedReason && fetchStatus.status === 'total_failure') {
    blockedReason = 'All core external rate sources failed';
  }
  if (!blockedReason && !validation.valid) {
    blockedReason = `Validation failed with ${validation.errors.length} error(s)`;
  }
  if (!blockedReason && diff && diff.wipedValidCount > 0 && !opts.allowWipe) {
    blockedReason = `Candidate would erase ${diff.wipedValidCount} previously valid rate(s)`;
    validation.errors.push(
      `Refusing to overwrite previously valid rates with null/missing: ${diff.wipedValidKeys.slice(0, 15).join(', ')}`
    );
    validation.valid = false;
  }

  if (!blockedReason && opts.promoteTo && diff?.hasMeaningfulChanges) {
    await atomicPromote(opts.candidate, opts.promoteTo);
    promoted = true;
  } else if (!blockedReason && opts.promoteTo && !previousData) {
    await atomicPromote(opts.candidate, opts.promoteTo);
    promoted = true;
  }

  const summaryMd = formatMarkdownSummary({ validation, diff, fetchStatus, promoted, blockedReason });
  if (opts.summaryOut) {
    await fs.writeFile(opts.summaryOut, summaryMd, 'utf8');
  }
  if (opts.diffOut) {
    await fs.writeFile(
      opts.diffOut,
      `${JSON.stringify({ valid: validation.valid, fetchStatus: fetchStatus.status, promoted, blockedReason, diff }, null, 2)}\n`,
      'utf8'
    );
  }

  console.log(summaryMd);

  if (blockedReason) {
    console.error(`[validate-rates] BLOCKED: ${blockedReason}`);
    process.exit(1);
  }
  if (fetchStatus.status === 'partial') {
    console.warn(`[validate-rates] PARTIAL_FAILURE: ${fetchStatus.failedCore} failed, ${fetchStatus.staleCore} stale, ${fetchStatus.ocrIssues.length} OCR issue(s)`);
  }
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  runCli().catch((err) => {
    console.error('[validate-rates] Fatal error:', err);
    process.exit(1);
  });
}
