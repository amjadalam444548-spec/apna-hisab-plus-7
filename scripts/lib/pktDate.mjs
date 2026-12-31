/**
 * Reusable Pakistan Standard Time (PKT, Asia/Karachi, UTC+05:00) date utilities.
 * Zero external dependencies. Safe for Node.js, Vercel serverless, and scripts.
 *
 * Rules:
 * - Always compute Pakistan calendar dates using Asia/Karachi (never UTC date).
 * - Never manufacture "today" when an original source date is missing or invalid.
 */

export const PKT_TIMEZONE = 'Asia/Karachi';
export const PKT_UTC_OFFSET = '+05:00';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const MONTH_MAP = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

const WEEKDAY_MAP = {
  sunday: 0, sun: 0,
  monday: 1, mon: 1,
  tuesday: 2, tue: 2, tues: 2,
  wednesday: 3, wed: 3,
  thursday: 4, thu: 4, thur: 4, thurs: 4,
  friday: 5, fri: 5,
  saturday: 6, sat: 6,
};

const PKT_PARTS_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: PKT_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  weekday: 'long',
  hour12: false,
});

function toValidDate(input = Date.now()) {
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null;
    const d = new Date(input);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return null;
    // Bare YYYY-MM-DD represents a calendar day in PKT noon (avoids UTC shift across midnight)
    const bare = ISO_DATE_RE.exec(trimmed);
    if (bare) {
      const d = new Date(`${trimmed}T12:00:00${PKT_UTC_OFFSET}`);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(trimmed);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function isValidCalendarDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

function formatYmd(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Returns structured date/time components for a given instant in Asia/Karachi.
 */
export function getPktDateParts(input = Date.now()) {
  const date = toValidDate(input);
  if (!date) return null;
  const parts = {};
  for (const token of PKT_PARTS_FORMATTER.formatToParts(date)) {
    if (token.type !== 'literal') parts[token.type] = token.value;
  }
  const hourRaw = Number(parts.hour);
  // Some ICU builds emit "24" for midnight under hour12: false
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const minute = Number(parts.minute);
  const second = Number(parts.second);
  const weekday = String(parts.weekday || '').toLowerCase();
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    weekday,
    weekdayIndex: WEEKDAY_MAP[weekday] ?? -1,
    isoDate: formatYmd(year, month, day),
  };
}

/**
 * Returns the current Pakistan Standard Time (Asia/Karachi) calendar date as YYYY-MM-DD.
 */
export function getTodayPktISO(input = Date.now()) {
  const parts = getPktDateParts(input);
  return parts ? parts.isoDate : null;
}

/**
 * Converts an instant to an explicit ISO-8601 timestamp with PKT +05:00 offset.
 */
export function formatPktTimestampISO(input = Date.now()) {
  const parts = getPktDateParts(input);
  if (!parts) return null;
  const hh = String(parts.hour).padStart(2, '0');
  const mm = String(parts.minute).padStart(2, '0');
  const ss = String(parts.second).padStart(2, '0');
  return `${parts.isoDate}T${hh}:${mm}:${ss}${PKT_UTC_OFFSET}`;
}

/**
 * Converts an instant to UTC ISO-8601 string, or null if invalid.
 */
export function toUtcISO(input = Date.now()) {
  const date = toValidDate(input);
  return date ? date.toISOString() : null;
}

/**
 * Returns a human-readable PKT timestamp string (e.g. "31 Dec 2026, 03:22 PKT").
 */
export function formatPktDisplay(input) {
  const date = toValidDate(input);
  if (!date) return null;
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: PKT_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return `${formatted} PKT`;
}

/**
 * Parses common source date strings into strict ISO YYYY-MM-DD.
 * Returns null if unparseable — NEVER invents today's date.
 *
 * Supports:
 * - "2026-12-30" or ISO timestamp ("2026-12-30T22:00:00Z" -> converted to PKT calendar day!)
 * - "December 30, 2026" / "Dec 30 2026"
 * - "30 December 2026" / "30 Dec, 2026"
 * - "30-12-2026" / "30/12/2026" / "30.12.2026" (day-first Pakistan standard)
 * - "December 30" (month + day without year; infers year relative to reference PKT instant)
 */
export function parseSourceDateToISO(raw, referenceInput = Date.now()) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 1. Full ISO timestamp with time/zone -> convert to PKT calendar date accurately
  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
    return getTodayPktISO(trimmed);
  }

  // 2. Leading YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    return isValidCalendarDate(y, m, d) ? formatYmd(y, m, d) : null;
  }

  // 3. DD-MM-YYYY / DD/MM/YYYY / DD.MM.YYYY
  const dmyMatch = /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/.exec(trimmed);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    const y = Number(dmyMatch[3]);
    return isValidCalendarDate(y, m, d) ? formatYmd(y, m, d) : null;
  }

  // 4. "Month DD, YYYY"
  const mdyMatch = /\b([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})\b/.exec(trimmed);
  if (mdyMatch) {
    const m = MONTH_MAP[mdyMatch[1].toLowerCase()];
    const d = Number(mdyMatch[2]);
    const y = Number(mdyMatch[3]);
    return m && isValidCalendarDate(y, m, d) ? formatYmd(y, m, d) : null;
  }

  // 5. "DD Month YYYY"
  const dNamedMatch = /\b(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})\b/.exec(trimmed);
  if (dNamedMatch) {
    const d = Number(dNamedMatch[1]);
    const m = MONTH_MAP[dNamedMatch[2].toLowerCase()];
    const y = Number(dNamedMatch[3]);
    return m && isValidCalendarDate(y, m, d) ? formatYmd(y, m, d) : null;
  }

  // 6. "Month DD" (no year — e.g. "Announced December 30"), anchored in PKT with Dec/Jan rollover
  const mdNoYear = /\b([A-Za-z]{3,9})\s+(\d{1,2})\b/.exec(trimmed);
  if (mdNoYear) {
    const m = MONTH_MAP[mdNoYear[1].toLowerCase()];
    const d = Number(mdNoYear[2]);
    const refParts = getPktDateParts(referenceInput);
    if (m && refParts && d >= 1 && d <= 31) {
      let y = refParts.year;
      // Handle year rollover (e.g. "December 30" read on January 2 PKT -> previous year)
      if (m > refParts.month + 1) {
        y -= 1;
      }
      return isValidCalendarDate(y, m, d) ? formatYmd(y, m, d) : null;
    }
  }

  return null;
}

/**
 * Resolves the most recent occurrence of a weekday name (e.g. "Wednesday")
 * strictly on the Pakistan Standard Time (Asia/Karachi) calendar.
 * Returns null if weekday name or reference instant is invalid.
 */
export function resolvePreviousWeekdayPktISO(dayName, referenceInput = Date.now()) {
  const targetIdx = WEEKDAY_MAP[String(dayName || '').trim().toLowerCase()];
  if (targetIdx === undefined) return null;
  const refParts = getPktDateParts(referenceInput);
  if (!refParts || refParts.weekdayIndex < 0) return null;

  const diffDays = (refParts.weekdayIndex - targetIdx + 7) % 7;
  // Operate strictly on calendar day integer using UTC noon of the PKT calendar date
  const anchor = new Date(Date.UTC(refParts.year, refParts.month - 1, refParts.day, 12, 0, 0));
  anchor.setUTCDate(anchor.getUTCDate() - diffDays);
  return formatYmd(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, anchor.getUTCDate());
}

/**
 * Returns integer calendar days elapsed from isoDate until referenceInput in PKT.
 * Positive = isoDate is in the past; 0 = same PKT day; null = invalid date.
 */
export function diffCalendarDaysPkt(isoDate, referenceInput = Date.now()) {
  if (typeof isoDate !== 'string') return null;
  const match = ISO_DATE_RE.exec(isoDate.trim().slice(0, 10));
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (!isValidCalendarDate(y, m, d)) return null;

  const refParts = getPktDateParts(referenceInput);
  if (!refParts) return null;

  const startUtc = Date.UTC(y, m - 1, d);
  const endUtc = Date.UTC(refParts.year, refParts.month - 1, refParts.day);
  return Math.round((endUtc - startUtc) / 86_400_000);
}

/**
 * True when two timestamps fall on different Asia/Karachi calendar dates.
 */
export function isDifferentPktCalendarDay(timestamp, referenceTimestamp = Date.now()) {
  const a = getTodayPktISO(timestamp);
  const b = getTodayPktISO(referenceTimestamp);
  if (!a || !b) return true;
  return a !== b;
}
