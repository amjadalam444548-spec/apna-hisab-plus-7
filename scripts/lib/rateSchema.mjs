/**
 * Common backward-compatible rate schema and integrity validators for Apna Hisab Plus.
 * Zero external dependencies.
 *
 * Guarantees:
 * - Never presents a private aggregator, mirror, derived, or spot rate as official.
 * - Never converts unavailable data into zero.
 * - Preserves existing API fields (price, unit, effectiveDate, verifiedAt, sourceName, sourceUrl)
 *   while adding explicit provenance, classification, Pakistan local date, and data status fields.
 */

import { diffCalendarDaysPkt, getTodayPktISO, toUtcISO } from './pktDate.mjs';

export const SOURCE_CLASSIFICATIONS = Object.freeze([
  'official',
  'private_mirror',
  'private_aggregator',
  'international_spot',
  'derived',
  'estimate',
  'unavailable',
]);

export const DATA_STATUSES = Object.freeze([
  'official',
  'private',
  'estimated',
  'derived',
  'stale',
  'unavailable',
]);

export const RATE_CATEGORIES = Object.freeze([
  'petrol',
  'diesel',
  'usd_pkr_interbank',
  'usd_pkr_interbank_mirror',
  'usd_pkr_open_market_buy',
  'usd_pkr_open_market_sell',
  'fx_mid_market',
  'gold_local_apgjsa',
  'gold_local_apgjsa_mirror',
  'gold_local_karachi_board_mirror',
  'gold_local_derived',
  'gold_international_spot_xau',
]);

export function isValidPositiveNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/**
 * Checks price against absolute safety bounds and maximum single-update jump percentage.
 */
export function isWithinSafetyBounds(key, nextPrice, prevPrice, boundsMap) {
  const rule = boundsMap?.[key];
  if (!rule || !isValidPositiveNumber(nextPrice)) return false;
  if (nextPrice < rule.min || nextPrice > rule.max) return false;
  if (isValidPositiveNumber(prevPrice)) {
    const pctChange = Math.abs(nextPrice - prevPrice) / prevPrice;
    if (pctChange > rule.maxJumpPct) return false;
  }
  return true;
}

/**
 * Creates a standardized, honest unavailable rate record.
 * Never substitutes 0 or today's date.
 */
export function createUnavailableRateRecord({
  unit,
  currency = 'PKR',
  rateCategory,
  sourceName = 'Unavailable',
  sourceUrl = null,
  reason = 'Source unavailable',
  retrievedAt = null,
}) {
  const retrievedAtUtc = retrievedAt ? toUtcISO(retrievedAt) : null;
  const pktDate = retrievedAt ? getTodayPktISO(retrievedAt) : null;
  return {
    // Legacy backward-compatible fields
    price: null,
    unit,
    effectiveDate: null,
    verifiedAt: null,
    sourceName,
    sourceUrl,
    // Standardized Batch 1 provenance fields
    value: null,
    currency,
    sourceClassification: 'unavailable',
    rateCategory,
    retrievedAt: retrievedAtUtc,
    pktDate,
    dataStatus: 'unavailable',
    isOfficial: false,
    isPrivate: false,
    isEstimated: false,
    isDerived: false,
    isAvailable: false,
    isStale: false,
    freshnessDays: null,
    unavailableReason: reason,
  };
}

/**
 * Creates a standardized verified/mirror/derived/estimated rate record.
 * Enforces strict attribution honesty: only sourceClassification === 'official' sets isOfficial=true.
 */
export function createRateRecord({
  price,
  unit,
  currency = 'PKR',
  sourceName,
  sourceUrl = null,
  sourceClassification,
  rateCategory,
  effectiveDate = null,
  retrievedAt = Date.now(),
  verifiedAt = null,
  dataStatus = null,
  notificationId = null,
  calculationBasis = null,
  note = null,
  maxFreshDays = null,
}) {
  if (!isValidPositiveNumber(price)) {
    return createUnavailableRateRecord({
      unit,
      currency,
      rateCategory,
      sourceName: sourceName || 'Unavailable',
      sourceUrl,
      reason: 'Missing or invalid numeric value',
      retrievedAt,
    });
  }

  const normalizedClassification = SOURCE_CLASSIFICATIONS.includes(sourceClassification)
    ? sourceClassification
    : 'private_aggregator';

  const isOfficial = normalizedClassification === 'official';
  const isPrivate =
    normalizedClassification === 'private_mirror' ||
    normalizedClassification === 'private_aggregator' ||
    normalizedClassification === 'international_spot';
  const isEstimated = normalizedClassification === 'estimate';
  const isDerived = normalizedClassification === 'derived';

  const retrievedMs =
    typeof retrievedAt === 'number' && Number.isFinite(retrievedAt)
      ? retrievedAt
      : typeof retrievedAt === 'string' && !Number.isNaN(Date.parse(retrievedAt))
        ? Date.parse(retrievedAt)
        : Date.now();
  const verifiedMs =
    typeof verifiedAt === 'number' && Number.isFinite(verifiedAt) ? verifiedAt : retrievedMs;

  const cleanEffectiveDate =
    typeof effectiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(effectiveDate.trim())
      ? effectiveDate.trim()
      : null;

  const freshnessDays = cleanEffectiveDate ? diffCalendarDaysPkt(cleanEffectiveDate, retrievedMs) : null;
  const isStale =
    dataStatus === 'stale' ||
    (typeof maxFreshDays === 'number' &&
      freshnessDays !== null &&
      freshnessDays > maxFreshDays);

  let derivedStatus = dataStatus;
  if (!derivedStatus || !DATA_STATUSES.includes(derivedStatus)) {
    if (isStale) derivedStatus = 'stale';
    else if (isOfficial) derivedStatus = 'official';
    else if (isDerived) derivedStatus = 'derived';
    else if (isEstimated) derivedStatus = 'estimated';
    else derivedStatus = 'private';
  }

  return {
    // Legacy backward-compatible fields
    price,
    unit,
    effectiveDate: cleanEffectiveDate,
    verifiedAt: verifiedMs,
    sourceName,
    sourceUrl,
    ...(notificationId ? { notificationId: String(notificationId) } : {}),
    // Standardized Batch 1 provenance fields
    value: price,
    currency,
    sourceClassification: normalizedClassification,
    rateCategory,
    retrievedAt: toUtcISO(retrievedMs),
    pktDate: getTodayPktISO(retrievedMs),
    dataStatus: derivedStatus,
    isOfficial,
    isPrivate,
    isEstimated,
    isDerived,
    isAvailable: true,
    isStale,
    freshnessDays,
    ...(calculationBasis ? { calculationBasis } : {}),
    ...(note ? { note } : {}),
  };
}

/**
 * Returns a copy of an existing valid record marked stale when a refresh attempt fails,
 * preserving its ORIGINAL effectiveDate, verifiedAt, retrievedAt, and source attribution.
 */
export function markRecordStale(record, reason) {
  if (!record || !record.isAvailable || !isValidPositiveNumber(record.price)) {
    return record;
  }
  return {
    ...record,
    dataStatus: 'stale',
    isStale: true,
    ...(reason ? { note: reason } : {}),
  };
}

/**
 * Validates that a rate record satisfies attribution honesty and structural integrity.
 */
export function validateRateRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Record is not an object'] };
  }
  if (!SOURCE_CLASSIFICATIONS.includes(record.sourceClassification)) {
    errors.push(`Invalid sourceClassification: ${String(record.sourceClassification)}`);
  }
  if (!DATA_STATUSES.includes(record.dataStatus)) {
    errors.push(`Invalid dataStatus: ${String(record.dataStatus)}`);
  }
  if (record.isAvailable) {
    if (!isValidPositiveNumber(record.price) || record.value !== record.price) {
      errors.push('Available record must have matching positive finite price and value');
    }
    if (record.dataStatus === 'unavailable' || record.sourceClassification === 'unavailable') {
      errors.push('Available record cannot carry unavailable status or classification');
    }
  } else {
    if (record.price !== null || record.value !== null) {
      errors.push('Unavailable record must use null price and value (never 0)');
    }
    if (record.isOfficial) {
      errors.push('Unavailable record cannot have isOfficial=true');
    }
  }
  if (record.isOfficial && record.sourceClassification !== 'official') {
    errors.push('Only official sourceClassification may set isOfficial=true');
  }
  if (
    record.effectiveDate !== null &&
    !(typeof record.effectiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.effectiveDate))
  ) {
    errors.push(`Invalid effectiveDate format: ${String(record.effectiveDate)}`);
  }
  if (
    record.pktDate !== null &&
    !(typeof record.pktDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.pktDate))
  ) {
    errors.push(`Invalid pktDate format: ${String(record.pktDate)}`);
  }
  return { valid: errors.length === 0, errors };
}
