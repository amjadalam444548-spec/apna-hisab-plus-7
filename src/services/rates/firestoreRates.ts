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
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
} from 'firebase/firestore';
import {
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

export const OWNER_EMAIL = 'amjidattari565@gmail.com';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Persist verified Firebase Auth sessions across page refreshes on mobile browsers
void setPersistence(auth, browserLocalPersistence).catch(() => undefined);

export function isVerifiedOwnerUser(user: User | null | undefined): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return user.email.trim().toLowerCase() === OWNER_EMAIL;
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

let connectionChecked = false;
async function testConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore appears offline. Please check your Firebase configuration.');
    }
  }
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

/**
 * Reads owner-only prices from Firestore collection "rates" (fields: item, city, price, unit, date).
 * Only executes when the verified Owner is authenticated via Firebase Auth.
 * Returns null if unauthenticated, empty, unreachable, or denied so callers safely fall back.
 */
export async function fetchFirestoreRates(): Promise<
  Record<RashanCity, Record<string, RashanRateRecord>> | null
> {
  if (!isVerifiedOwnerUser(auth.currentUser)) {
    return null;
  }
  void testConnection();
  try {
    const q = query(collection(db, RATES_COLLECTION), limit(RATES_QUERY_LIMIT));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      return null;
    }

    const ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> = {
      Karachi: {},
      Lahore: {},
      Islamabad: {},
      Rawalpindi: {},
      Faisalabad: {},
      Multan: {},
      Peshawar: {},
      Quetta: {},
    };

    let loadedCount = 0;
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data() as FirestoreRateDoc;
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
        const existing = ratesByCity[city][matchedItem.id];
        if (existing && !isNewerOrEqualDate(dateStr, existing.date)) {
          continue;
        }
        ratesByCity[city][matchedItem.id] = {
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
        loadedCount++;
      }
    });

    if (loadedCount === 0) return null;
    return ratesByCity;
  } catch (err) {
    logFirestoreError(err, OperationType.LIST, RATES_COLLECTION);
    return null;
  }
}
