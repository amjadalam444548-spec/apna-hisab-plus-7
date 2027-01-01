import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  setDoc,
  type DocumentData,
  type QuerySnapshot,
} from 'firebase/firestore';
import {
  createEmptyRatesByCity,
  RASHAN_CITIES,
  RASHAN_ITEMS,
  type RashanCity,
  type RashanItem,
  type RashanRateRecord,
} from './dailyRashan';

// Existing Firebase configuration for project "apnahisabplus"
const firebaseConfig = {
  apiKey: 'AIzaSyB9zy49SQxwPNoIIw-vL_PeZCS3TgLhDHk',
  authDomain: 'apnahisabplus.firebaseapp.com',
  projectId: 'apnahisabplus',
  storageBucket: 'apnahisabplus.firebasestorage.app',
  messagingSenderId: '988434222667',
  appId: '1:988434222667:web:3dde988ffe58cfbbf987ce',
};

export const OWNER_EMAILS = [
  'amjidattari565@gmail.com',
  'amjadalam444548@gmail.com',
] as const;

export const OWNER_EMAIL = OWNER_EMAILS[0];
const OWNER_EMAIL_SET = new Set<string>(OWNER_EMAILS);

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Persist verified Firebase Auth sessions across page refreshes on mobile browsers
void setPersistence(auth, browserLocalPersistence).catch(() => undefined);

export function isVerifiedOwnerUser(user: User | null | undefined): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return OWNER_EMAIL_SET.has(user.email.trim().toLowerCase());
}

export function subscribeToOwnerAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInOwnerWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await setPersistence(auth, browserLocalPersistence).catch(() => undefined);
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutOwner(): Promise<void> {
  await signOut(auth);
}

enum OperationType {
  GET = 'get',
  LIST = 'list',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
}

function logFirestoreError(error: unknown, operationType: OperationType, path: string | null): void {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
}

export interface FirestoreRateDoc {
  item?: unknown;
  city?: unknown;
  price?: unknown;
  unit?: unknown;
  date?: unknown;
}

const RATES_COLLECTION = 'rates';
const RATES_QUERY_LIMIT = 1000;
const NATIONAL_CITY_ALIASES = new Set(['all', 'pakistan', 'national', 'nationwide', 'pk']);

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

const ITEM_LOOKUP = new Map<string, RashanItem>();
for (const item of RASHAN_ITEMS) {
  ITEM_LOOKUP.set(normalizeKey(item.id), item);
  ITEM_LOOKUP.set(normalizeKey(item.slug), item);
  ITEM_LOOKUP.set(normalizeKey(item.nameEn), item);
  ITEM_LOOKUP.set(item.nameUr.trim().toLowerCase(), item);
}

const ITEM_ALIASES: Record<string, string> = {
  suigas: 'util_sui_gas_unit',
  bijli: 'util_bijli_unit',
  lpg: 'util_lpg_kg',
  lpgkg: 'util_lpg_kg',
  lpgcyl: 'util_lpg_cylinder',
  kerosene: 'util_mitti_ka_tel',
  potato: 'sabzi_aloo',
  onion: 'sabzi_pyaz',
  tomato: 'sabzi_tamatar',
  ginger: 'sabzi_adrak',
  garlic: 'sabzi_lehsan',
  apple: 'phal_seb',
  banana: 'phal_kela',
  sugar: 'rashan_cheeni',
  flour: 'rashan_atta',
  milk: 'rashan_doodh',
  eggs: 'rashan_anda',
  oil: 'rashan_cooking_oil',
  salt: 'rashan_namak',
  tea: 'rashan_chai_patti',
  beef: 'rashan_bara_gosht',
  mutton: 'rashan_chhota_gosht',
};

function matchRashanItem(rawItem: unknown): RashanItem | null {
  if (typeof rawItem !== 'string') return null;
  const trimmed = rawItem.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const byUr = ITEM_LOOKUP.get(lower);
  if (byUr) return byUr;

  const key = normalizeKey(trimmed);
  const direct = ITEM_LOOKUP.get(key);
  if (direct) return direct;

  const aliasId = ITEM_ALIASES[key];
  if (aliasId) {
    return RASHAN_ITEMS.find((item) => item.id === aliasId) ?? null;
  }
  return null;
}

function matchRashanCities(rawCity: unknown): RashanCity[] {
  if (typeof rawCity !== 'string') return [];
  const cityKey = rawCity.trim().toLowerCase();
  if (!cityKey) return [];

  if (NATIONAL_CITY_ALIASES.has(cityKey)) {
    return [...RASHAN_CITIES];
  }
  const exact = RASHAN_CITIES.find((c) => c.toLowerCase() === cityKey);
  return exact ? [exact] : [];
}

function parsePrice(rawPrice: unknown): number | null {
  if (typeof rawPrice === 'number') {
    return Number.isFinite(rawPrice) && rawPrice > 0 ? Math.round(rawPrice * 100) / 100 : null;
  }
  if (typeof rawPrice === 'string') {
    const cleaned = rawPrice.replace(/[^0-9.-]/g, '').trim();
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : null;
  }
  return null;
}

function toIsoDateFromDateObj(d: Date): string | null {
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseRateDate(rawDate: unknown): string | null {
  if (!rawDate) return null;

  if (rawDate instanceof Date) {
    return toIsoDateFromDateObj(rawDate);
  }
  if (typeof rawDate === 'object' && rawDate !== null && 'toDate' in rawDate) {
    const maybeToDate = (rawDate as { toDate?: unknown }).toDate;
    if (typeof maybeToDate === 'function') {
      const converted = maybeToDate.call(rawDate);
      if (converted instanceof Date) {
        return toIsoDateFromDateObj(converted);
      }
    }
  }
  if (typeof rawDate === 'string') {
    const trimmed = rawDate.trim();
    if (!trimmed) return null;
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    const dmyMatch = /^(\d{2})[-/](\d{2})[-/](\d{4})$/.exec(trimmed);
    if (dmyMatch) return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
    return trimmed;
  }
  return null;
}

function isNewerOrEqualDate(candidate: string | null, existing: string | null): boolean {
  if (!existing) return true;
  if (!candidate) return false;
  const cIso = /^\d{4}-\d{2}-\d{2}$/.test(candidate);
  const eIso = /^\d{4}-\d{2}-\d{2}$/.test(existing);
  if (cIso && eIso) return candidate >= existing;
  return true;
}

function normalizeFirestoreDoc(raw: Record<string, unknown> | undefined): FirestoreRateDoc | null {
  if (!raw || typeof raw !== 'object') return null;
  const normalized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    const cleanKey = key.trim().toLowerCase();
    if (!cleanKey) continue;
    if (!(cleanKey in normalized) || normalized[cleanKey] === undefined || normalized[cleanKey] === null) {
      normalized[cleanKey] = value;
    }
  }
  return normalized as FirestoreRateDoc;
}

export type FirestoreRatesStatus =
  | 'loading'
  | 'server_valid'
  | 'server_empty'
  | 'cached'
  | 'offline_empty'
  | 'error';

export interface FirestoreSnapshotMetadata {
  fromCache: boolean;
  hasPendingWrites: boolean;
  empty: boolean;
  size: number;
}

export interface FirestoreRatesResult {
  status: FirestoreRatesStatus;
  rates: Record<RashanCity, Record<string, RashanRateRecord>> | null;
  metadata: FirestoreSnapshotMetadata | null;
  error?: unknown;
}

/**
 * Matches only the known untouched Firestore synthetic test record (rates/rates: Karachi potato 999 on 2026-12-31)
 * so it stays preserved in Firestore while never appearing as a genuine public market price.
 */
export function isKnownSyntheticTestRate(rec: RashanRateRecord): boolean {
  return (
    rec.sourceName === 'Firebase Firestore' &&
    rec.itemId === 'sabzi_aloo' &&
    rec.city === 'Karachi' &&
    rec.price === 999 &&
    rec.date === '2026-12-31'
  );
}

function parseRatesSnapshot(
  querySnapshot: QuerySnapshot<DocumentData>
): Record<RashanCity, Record<string, RashanRateRecord>> | null {
  if (querySnapshot.empty) {
    return null;
  }

  const ratesByCity = createEmptyRatesByCity();

  let loadedCount = 0;
  querySnapshot.forEach((docSnap) => {
    const data = normalizeFirestoreDoc(docSnap.data() as Record<string, unknown>);
    if (!data) return;

    const matchedItem = matchRashanItem(data.item);
    if (!matchedItem) return;

    const matchedCities = matchRashanCities(data.city);
    if (matchedCities.length === 0) return;

    const priceNum = parsePrice(data.price);
    if (priceNum === null) return;

    const dateStr = parseRateDate(data.date);
    const unitStr = typeof data.unit === 'string' && data.unit.trim() ? data.unit.trim() : undefined;

    for (const city of matchedCities) {
      const candidate: RashanRateRecord = {
        itemId: matchedItem.id,
        city,
        price: priceNum,
        ...(unitStr ? { unit: unitStr } : {}),
        currency: 'PKR',
        date: dateStr,
        sourceName: 'Firebase Firestore',
        isAvailable: true,
        isStale: false,
      };
      if (isKnownSyntheticTestRate(candidate)) {
        continue;
      }
      const existing = ratesByCity[city][matchedItem.id];
      if (existing && !isNewerOrEqualDate(dateStr, existing.date)) {
        continue;
      }
      ratesByCity[city][matchedItem.id] = candidate;
      loadedCount++;
    }
  });

  if (loadedCount === 0) return null;
  return ratesByCity;
}

function buildSnapshotResult(querySnapshot: QuerySnapshot<DocumentData>): FirestoreRatesResult {
  const metadata: FirestoreSnapshotMetadata = {
    fromCache: querySnapshot.metadata.fromCache,
    hasPendingWrites: querySnapshot.metadata.hasPendingWrites,
    empty: querySnapshot.empty,
    size: querySnapshot.size,
  };
  const rates = parseRatesSnapshot(querySnapshot);
  const status: FirestoreRatesStatus = metadata.fromCache
    ? rates
      ? 'cached'
      : 'offline_empty'
    : rates
      ? 'server_valid'
      : 'server_empty';
  return { status, rates, metadata };
}

/**
 * Reads public prices from Firestore collection "rates" with explicit snapshot status & metadata.
 * Preserves error status instead of converting failures into empty success states.
 */
export async function fetchFirestoreRatesStatus(): Promise<FirestoreRatesResult> {
  try {
    const q = query(collection(db, RATES_COLLECTION), limit(RATES_QUERY_LIMIT));
    const querySnapshot = await getDocs(q);
    return buildSnapshotResult(querySnapshot);
  } catch (err) {
    logFirestoreError(err, OperationType.LIST, RATES_COLLECTION);
    return {
      status: 'error',
      rates: null,
      metadata: null,
      error: err,
    };
  }
}

/**
 * Reads public prices from Firestore collection "rates" (fields: item, city, price, unit, date).
 * Normalizes trailing/leading whitespace in field names and values.
 * Returns null if empty, unreachable, or denied so callers safely fall back to rates.json.
 */
export async function fetchFirestoreRates(): Promise<
  Record<RashanCity, Record<string, RashanRateRecord>> | null
> {
  const result = await fetchFirestoreRatesStatus();
  return result.rates;
}

/**
 * Subscribes to live updates from Firestore collection "rates" using onSnapshot with metadata changes.
 * Distinguishes cached data, empty offline cache, confirmed server data, empty server data, and errors.
 */
export function subscribeToFirestoreRates(
  onResult: (result: FirestoreRatesResult) => void,
  onError?: (error: unknown) => void
): () => void {
  const q = query(collection(db, RATES_COLLECTION), limit(RATES_QUERY_LIMIT));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (querySnapshot) => {
      onResult(buildSnapshotResult(querySnapshot));
    },
    (err) => {
      logFirestoreError(err, OperationType.LIST, RATES_COLLECTION);
      onResult({
        status: 'error',
        rates: null,
        metadata: null,
        error: err,
      });
      onError?.(err);
    }
  );
}

export interface SaveFirestoreRateInput {
  item: string;
  city: string;
  price: number;
  unit: string;
  date: string;
}

function toDocIdSegment(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

/**
 * Writes a validated rate document to Firestore collection "rates".
 * Strictly restricted to the verified Owner session (enforced client-side AND by firestore.rules).
 */
export async function saveFirestoreRate(input: SaveFirestoreRateInput): Promise<string> {
  if (!isVerifiedOwnerUser(auth.currentUser)) {
    throw new Error('Unauthorized: only the verified owner can publish rates to Firestore.');
  }

  const item = input.item.trim();
  const city = input.city.trim();
  const unit = input.unit.trim();
  const date = input.date.trim();
  const price = Number(input.price);

  if (!item || item.length > 100) {
    throw new Error('Invalid item name (must be 1-100 characters).');
  }
  if (!city || city.length > 60) {
    throw new Error('Invalid city name (must be 1-60 characters).');
  }
  if (!unit || unit.length > 40) {
    throw new Error('Invalid unit (must be 1-40 characters).');
  }
  if (!Number.isFinite(price) || price <= 0 || price > 10000000) {
    throw new Error('Invalid price (must be a positive number up to 10,000,000).');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Invalid date (expected YYYY-MM-DD).');
  }

  const citySlug = toDocIdSegment(city);
  const itemSlug = toDocIdSegment(item);
  if (!citySlug || !itemSlug) {
    throw new Error('Could not build a valid Firestore document ID from city and item.');
  }

  const docId = `${citySlug}_${itemSlug}`;
  const path = `${RATES_COLLECTION}/${docId}`;
  try {
    await setDoc(doc(db, RATES_COLLECTION, docId), {
      item,
      city,
      price: Math.round(price * 100) / 100,
      unit,
      date,
    });
    return docId;
  } catch (err) {
    logFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}
