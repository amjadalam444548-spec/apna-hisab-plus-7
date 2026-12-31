import type { RatesState } from '../../core/types/types';

export const RASHAN_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
] as const;

export type RashanCity = (typeof RASHAN_CITIES)[number];

export type RashanCategoryId = 'sabzi' | 'phal' | 'gas_bijli' | 'rashan';

export type RashanUnitKind =
  | 'per_kg'
  | 'per_dozen'
  | 'per_litre'
  | 'per_pack'
  | 'per_unit'
  | 'per_mmbtu';

export type RashanSourceClassification =
  | 'official'
  | 'private_mirror'
  | 'private_aggregator'
  | 'international_spot'
  | 'derived'
  | 'estimate'
  | 'unavailable';

export type RashanDataStatus =
  | 'official'
  | 'private'
  | 'estimated'
  | 'derived'
  | 'stale'
  | 'unavailable';

export interface RashanItem {
  id: string;
  slug: string;
  category: RashanCategoryId;
  nameEn: string;
  nameUr: string;
  unit: string;
  unitKind?: RashanUnitKind;
  packSize?: string;
  surveyPackSize?: string;
  conversionNote?: string;
}

export const RASHAN_CITY_PROVINCE: Record<RashanCity, string> = {
  Karachi: 'Sindh',
  Lahore: 'Punjab',
  Islamabad: 'ICT',
  Rawalpindi: 'Punjab',
  Faisalabad: 'Punjab',
  Multan: 'Punjab',
  Peshawar: 'Khyber Pakhtunkhwa',
  Quetta: 'Balochistan',
};

export type RashanCadence = 'daily' | 'weekly' | 'monthly';

export interface RashanRateRecord {
  itemId: string;
  city: RashanCity;
  price: number | null;
  unit?: string;
  previousPrice?: number | null;
  changeAmount?: number;
  currency: 'PKR';
  /** ISO YYYY-MM-DD or null when rate is unavailable — never substitute today's date */
  date: string | null;
  cadence?: RashanCadence;
  outOfSeason?: boolean;
  sourceUrl?: string;
  sourceName?: string;
  sourceClassification?: RashanSourceClassification;
  dataStatus?: RashanDataStatus;
  isOfficial?: boolean;
  isDerived?: boolean;
  isAvailable?: boolean;
  isStale?: boolean;
  priceType?: 'bachat_bazaar_retail' | 'wholesale_mandi' | 'retail_survey';
  wholesalePrice?: number | null;
  ocrConfidence?: number;
  notificationId?: string;
  packSize?: string;
  surveyPackSize?: string;
  note?: string;
  unavailableReason?: string;
}

export const RASHAN_FAVORITES_STORAGE_KEY = 'apna_hisab_daily_rashan_favorites_v1';
export const RASHAN_CITY_STORAGE_KEY = 'apna_hisab_daily_rashan_city_v1';

const RAW_RASHAN_ITEMS: RashanItem[] = [
  // Sabzi (18 unique items)
  { id: 'sabzi_aloo', slug: 'aloo', category: 'sabzi', nameEn: 'Aloo', nameUr: 'آلو', unit: 'kg' },
  { id: 'sabzi_pyaz', slug: 'pyaz', category: 'sabzi', nameEn: 'Pyaz', nameUr: 'پیاز', unit: 'kg' },
  { id: 'sabzi_tamatar', slug: 'tamatar', category: 'sabzi', nameEn: 'Tamatar', nameUr: 'ٹماٹر', unit: 'kg' },
  { id: 'sabzi_adrak', slug: 'adrak', category: 'sabzi', nameEn: 'Adrak', nameUr: 'ادرک', unit: 'kg' },
  { id: 'sabzi_lehsan', slug: 'lehsan', category: 'sabzi', nameEn: 'Lehsun', nameUr: 'لہسن', unit: 'kg' },
  { id: 'sabzi_hari_mirch', slug: 'hari-mirch', category: 'sabzi', nameEn: 'Hari Mirch', nameUr: 'ہری مرچ', unit: 'kg' },
  { id: 'sabzi_phool_gobhi', slug: 'phool-gobhi', category: 'sabzi', nameEn: 'Phool Gobhi', nameUr: 'پھول گوبھی', unit: 'kg' },
  { id: 'sabzi_band_gobhi', slug: 'band-gobhi', category: 'sabzi', nameEn: 'Band Gobhi', nameUr: 'بند گوبھی', unit: 'kg' },
  { id: 'sabzi_palak', slug: 'palak', category: 'sabzi', nameEn: 'Palak', nameUr: 'پالک', unit: 'kg' },
  { id: 'sabzi_baingan', slug: 'baingan', category: 'sabzi', nameEn: 'Baingan', nameUr: 'بینگن', unit: 'kg' },
  { id: 'sabzi_kheera', slug: 'kheera', category: 'sabzi', nameEn: 'Kheera', nameUr: 'کھیرا', unit: 'kg' },
  { id: 'sabzi_gajar', slug: 'gajar', category: 'sabzi', nameEn: 'Gajar', nameUr: 'گاجر', unit: 'kg' },
  { id: 'sabzi_matar', slug: 'matar', category: 'sabzi', nameEn: 'Matar', nameUr: 'مٹر', unit: 'kg' },
  { id: 'sabzi_bhindi', slug: 'bhindi', category: 'sabzi', nameEn: 'Bhindi', nameUr: 'بھنڈی', unit: 'kg' },
  { id: 'sabzi_shimla_mirch', slug: 'shimla-mirch', category: 'sabzi', nameEn: 'Shimla Mirch', nameUr: 'شملہ مرچ', unit: 'kg' },
  { id: 'sabzi_mooli', slug: 'mooli', category: 'sabzi', nameEn: 'Mooli', nameUr: 'مولی', unit: 'kg' },
  { id: 'sabzi_lauki', slug: 'lauki', category: 'sabzi', nameEn: 'Lauki', nameUr: 'لوکی', unit: 'kg' },
  { id: 'sabzi_lemon', slug: 'lemon', category: 'sabzi', nameEn: 'Lemon', nameUr: 'لیموں', unit: 'kg' },

  // Phal (14 unique items)
  { id: 'phal_seb', slug: 'seb', category: 'phal', nameEn: 'Seb', nameUr: 'سیب', unit: 'kg' },
  { id: 'phal_kela', slug: 'kela', category: 'phal', nameEn: 'Kela', nameUr: 'کیلا', unit: 'dozen' },
  { id: 'phal_amrood', slug: 'amrood', category: 'phal', nameEn: 'Amrood', nameUr: 'امرود', unit: 'kg' },
  { id: 'phal_anaar', slug: 'anaar', category: 'phal', nameEn: 'Anaar', nameUr: 'انار', unit: 'kg' },
  { id: 'phal_angoor', slug: 'angoor', category: 'phal', nameEn: 'Angoor', nameUr: 'انگور', unit: 'kg' },
  { id: 'phal_papita', slug: 'papita', category: 'phal', nameEn: 'Papita', nameUr: 'پپیتا', unit: 'kg' },
  { id: 'phal_cheeku', slug: 'cheeku', category: 'phal', nameEn: 'Cheeku', nameUr: 'چیکو', unit: 'kg' },
  { id: 'phal_kharbooza', slug: 'kharbooza', category: 'phal', nameEn: 'Kharbooza', nameUr: 'خربوزہ', unit: 'kg' },
  { id: 'phal_tarbooz', slug: 'tarbooz', category: 'phal', nameEn: 'Tarbooz', nameUr: 'تربوز', unit: 'kg' },
  { id: 'phal_aam', slug: 'aam', category: 'phal', nameEn: 'Aam', nameUr: 'آم', unit: 'kg' },
  { id: 'phal_malta', slug: 'malta', category: 'phal', nameEn: 'Malta', nameUr: 'مالٹا', unit: 'dozen' },
  { id: 'phal_kinnow', slug: 'kinnow', category: 'phal', nameEn: 'Kinnow', nameUr: 'کینو', unit: 'dozen' },
  { id: 'phal_nashpati', slug: 'nashpati', category: 'phal', nameEn: 'Nashpati', nameUr: 'ناشپاتی', unit: 'kg' },
  { id: 'phal_khajoor', slug: 'khajoor', category: 'phal', nameEn: 'Khajoor', nameUr: 'کھجور', unit: 'kg' },

  // Gas Bijli (9 unique items — Petrol & Diesel come strictly from verified OGRA notifications)
  { id: 'util_petrol', slug: 'petrol', category: 'gas_bijli', nameEn: 'Petrol', nameUr: 'پیٹرول', unit: 'litre', unitKind: 'per_litre' },
  { id: 'util_diesel', slug: 'diesel', category: 'gas_bijli', nameEn: 'Diesel', nameUr: 'ڈیزل', unit: 'litre', unitKind: 'per_litre' },
  { id: 'util_hi_octane', slug: 'hi-octane', category: 'gas_bijli', nameEn: 'Hi-Octane', nameUr: 'ہائی آکٹین', unit: 'litre', unitKind: 'per_litre' },
  {
    id: 'util_lpg_kg',
    slug: 'lpg-per-kg',
    category: 'gas_bijli',
    nameEn: 'LPG per kg',
    nameUr: 'ایل پی جی فی کلو',
    unit: 'kg',
    unitKind: 'per_kg',
    surveyPackSize: '11.67 kg cylinder',
    conversionNote: 'When sourced from PBS SPI, derived from 11.67 kg survey cylinder (÷11.67), not OGRA notified LPG rate.',
  },
  {
    id: 'util_lpg_cylinder',
    slug: 'lpg-cylinder',
    category: 'gas_bijli',
    nameEn: 'LPG Cylinder',
    nameUr: 'ایل پی جی سلنڈر',
    unit: '11.8 kg',
    unitKind: 'per_pack',
    packSize: '11.8 kg',
    surveyPackSize: '11.67 kg cylinder',
    conversionNote: 'Domestic 11.8 kg equivalent. When sourced from PBS SPI (11.67 kg survey cylinder), derived via per-kg rate — not OGRA notified LPG price.',
  },
  { id: 'util_cng', slug: 'cng', category: 'gas_bijli', nameEn: 'CNG', nameUr: 'سی این جی', unit: 'kg', unitKind: 'per_kg' },
  { id: 'util_mitti_ka_tel', slug: 'mitti-ka-tel', category: 'gas_bijli', nameEn: 'Mitti Ka Tel', nameUr: 'مٹی کا تیل', unit: 'litre', unitKind: 'per_litre' },
  { id: 'util_bijli_unit', slug: 'bijli-unit', category: 'gas_bijli', nameEn: 'Bijli Unit', nameUr: 'بجلی یونٹ', unit: 'unit', unitKind: 'per_unit', conversionNote: 'GOP uniform residential variable charge per kWh (unit).' },
  { id: 'util_sui_gas_unit', slug: 'sui-gas-unit', category: 'gas_bijli', nameEn: 'Sui Gas Unit', nameUr: 'سوئی گیس یونٹ', unit: 'MMBTU', unitKind: 'per_mmbtu', conversionNote: 'PBS Weekly SPI Q1 gas charges per MMBTU.' },

  // Rashan (20 unique items)
  {
    id: 'rashan_atta',
    slug: 'atta',
    category: 'rashan',
    nameEn: 'Atta',
    nameUr: 'آٹا',
    unit: '10 kg',
    unitKind: 'per_pack',
    packSize: '10 kg',
    surveyPackSize: '20 kg bag',
    conversionNote: 'PBS surveys 20 kg Wheat Flour Bag; halved (×0.5) to 10 kg.',
  },
  { id: 'rashan_cheeni', slug: 'cheeni', category: 'rashan', nameEn: 'Cheeni', nameUr: 'چینی', unit: 'kg', unitKind: 'per_kg' },
  { id: 'rashan_ghee', slug: 'ghee', category: 'rashan', nameEn: 'Ghee', nameUr: 'گھی', unit: 'kg', unitKind: 'per_kg', surveyPackSize: '1 kg pouch' },
  {
    id: 'rashan_cooking_oil',
    slug: 'cooking-oil',
    category: 'rashan',
    nameEn: 'Cooking Oil',
    nameUr: 'کوکنگ آئل',
    unit: 'litre',
    unitKind: 'per_litre',
    surveyPackSize: '5 litre tin',
    conversionNote: 'PBS surveys 5 litre tin; converted (×0.2) to 1 litre.',
  },
  { id: 'rashan_basmati_chawal', slug: 'basmati-chawal', category: 'rashan', nameEn: 'Basmati Chawal', nameUr: 'باسمتی چاول', unit: 'kg', unitKind: 'per_kg' },
  { id: 'rashan_aam_chawal', slug: 'aam-chawal', category: 'rashan', nameEn: 'Aam Chawal', nameUr: 'عام چاول', unit: 'kg', unitKind: 'per_kg' },
  { id: 'rashan_daal_masoor', slug: 'daal-masoor', category: 'rashan', nameEn: 'Daal Masoor', nameUr: 'دال مسور', unit: 'kg', unitKind: 'per_kg' },
  { id: 'rashan_daal_moong', slug: 'daal-moong', category: 'rashan', nameEn: 'Daal Moong', nameUr: 'دال مونگ', unit: 'kg', unitKind: 'per_kg' },
  { id: 'rashan_daal_mash', slug: 'daal-mash', category: 'rashan', nameEn: 'Daal Mash', nameUr: 'دال ماش', unit: 'kg', unitKind: 'per_kg' },
  { id: 'rashan_daal_chana', slug: 'daal-chana', category: 'rashan', nameEn: 'Daal Chana', nameUr: 'دال چنا', unit: 'kg', unitKind: 'per_kg' },
  { id: 'rashan_besan', slug: 'besan', category: 'rashan', nameEn: 'Besan', nameUr: 'بیسن', unit: 'kg', unitKind: 'per_kg' },
  { id: 'rashan_doodh', slug: 'doodh', category: 'rashan', nameEn: 'Doodh', nameUr: 'دودھ', unit: 'litre', unitKind: 'per_litre' },
  { id: 'rashan_dahi', slug: 'dahi', category: 'rashan', nameEn: 'Dahi', nameUr: 'دہی', unit: 'kg', unitKind: 'per_kg' },
  { id: 'rashan_anda', slug: 'anda', category: 'rashan', nameEn: 'Anda', nameUr: 'انڈے', unit: 'dozen', unitKind: 'per_dozen' },
  { id: 'rashan_chicken', slug: 'chicken', category: 'rashan', nameEn: 'Chicken', nameUr: 'مرغی', unit: 'kg', unitKind: 'per_kg' },
  { id: 'rashan_bara_gosht', slug: 'bara-gosht', category: 'rashan', nameEn: 'Bara Gosht', nameUr: 'بڑا گوشت', unit: 'kg', unitKind: 'per_kg' },
  { id: 'rashan_chhota_gosht', slug: 'chhota-gosht', category: 'rashan', nameEn: 'Chhota Gosht', nameUr: 'چھوٹا گوشت', unit: 'kg', unitKind: 'per_kg' },
  {
    id: 'rashan_chai_patti',
    slug: 'chai-patti',
    category: 'rashan',
    nameEn: 'Chai Patti',
    nameUr: 'چائے پتی',
    unit: 'kg',
    unitKind: 'per_kg',
    surveyPackSize: '190 gm packet',
    conversionNote: 'PBS surveys 190 gm packet; scaled (÷0.19) to 1 kg.',
  },
  {
    id: 'rashan_namak',
    slug: 'namak',
    category: 'rashan',
    nameEn: 'Namak',
    nameUr: 'نمک',
    unit: 'kg',
    unitKind: 'per_kg',
    surveyPackSize: '800 gm packet',
    conversionNote: 'PBS surveys 800 gm packet; scaled (÷0.8) to 1 kg.',
  },
  { id: 'rashan_gur', slug: 'gur', category: 'rashan', nameEn: 'Gur', nameUr: 'گڑ', unit: 'kg', unitKind: 'per_kg' },
];

export function deduplicateRashanItems(items: RashanItem[]): RashanItem[] {
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const unique: RashanItem[] = [];

  for (const item of items) {
    const idKey = item.id.trim().toLowerCase();
    const nameKey = item.nameEn.trim().toLowerCase();
    if (!idKey || seenIds.has(idKey) || seenNames.has(nameKey)) continue;
    seenIds.add(idKey);
    seenNames.add(nameKey);
    unique.push(item);
  }

  return unique;
}

export const RASHAN_ITEMS: RashanItem[] = deduplicateRashanItems(RAW_RASHAN_ITEMS);

export const RASHAN_RATES_BY_CITY: Record<RashanCity, Record<string, RashanRateRecord>> = {
  Karachi: {},
  Lahore: {},
  Islamabad: {},
  Rawalpindi: {},
  Faisalabad: {},
  Multan: {},
  Peshawar: {},
  Quetta: {},
};

export interface ResolvedRashanRate {
  available: boolean;
  outOfSeason?: boolean;
  priceText: string;
  dateText: string;
  cadence: RashanCadence | null;
  deltaAmount: number | null;
  deltaDirection: 'up' | 'down' | 'flat' | null;
}

export function formatCadenceLabel(cadence: RashanCadence | null | undefined): string | null {
  if (cadence === 'daily') return 'Daily';
  if (cadence === 'weekly') return 'Weekly';
  if (cadence === 'monthly') return 'Monthly';
  return null;
}

export function formatRashanDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate.trim() || '—';
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function extractEffectiveIsoDate(sourceUpdatedAt: string | undefined): string | null {
  if (!sourceUpdatedAt) return null;
  const trimmed = sourceUpdatedAt.trim();
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  return match ? match[1] : null;
}

/**
 * Populates Petrol and Diesel inside Gas Bijli strictly from verified OGRA rates.
 * All other items remain absent ("Not Available") unless an official source is available.
 */
export function buildOfficialGasBijliRates(
  rates?: RatesState | null
): Record<RashanCity, Record<string, RashanRateRecord>> {
  const result: Record<RashanCity, Record<string, RashanRateRecord>> = {
    Karachi: {},
    Lahore: {},
    Islamabad: {},
    Rawalpindi: {},
    Faisalabad: {},
    Multan: {},
    Peshawar: {},
    Quetta: {},
  };

  if (!rates) return result;

  const petrolEntry = rates.petrolPkr;
  const dieselEntry = rates.dieselPkr;
  const hasValidPetrol =
    Boolean(petrolEntry) &&
    typeof petrolEntry!.value === 'number' &&
    Number.isFinite(petrolEntry!.value) &&
    petrolEntry!.value > 0;
  const hasValidDiesel =
    Boolean(dieselEntry) &&
    typeof dieselEntry!.value === 'number' &&
    Number.isFinite(dieselEntry!.value) &&
    dieselEntry!.value > 0;

  if (!hasValidPetrol && !hasValidDiesel) return result;

  for (const city of RASHAN_CITIES) {
    if (hasValidPetrol && petrolEntry) {
      const isStale = Boolean(petrolEntry.isStale);
      const isOfficialUrl =
        typeof petrolEntry.sourceUrl === 'string' && /ogra\.org\.pk/i.test(petrolEntry.sourceUrl);
      const sourceClassification: RashanSourceClassification = isOfficialUrl
        ? 'official'
        : 'private_aggregator';
      result[city].util_petrol = {
        itemId: 'util_petrol',
        city,
        price: Math.round(petrolEntry.value * 100) / 100,
        currency: 'PKR',
        date: extractEffectiveIsoDate(petrolEntry.sourceUpdatedAt),
        cadence: 'daily',
        sourceUrl: petrolEntry.sourceUrl,
        sourceName: petrolEntry.sourceName,
        notificationId: petrolEntry.notificationId,
        sourceClassification,
        dataStatus: isStale ? 'stale' : isOfficialUrl ? 'official' : 'private',
        isOfficial: isOfficialUrl,
        isAvailable: true,
        isStale,
      };
    }
    if (hasValidDiesel && dieselEntry) {
      const isStale = Boolean(dieselEntry.isStale);
      const isOfficialUrl =
        typeof dieselEntry.sourceUrl === 'string' && /ogra\.org\.pk/i.test(dieselEntry.sourceUrl);
      const sourceClassification: RashanSourceClassification = isOfficialUrl
        ? 'official'
        : 'private_aggregator';
      result[city].util_diesel = {
        itemId: 'util_diesel',
        city,
        price: Math.round(dieselEntry.value * 100) / 100,
        currency: 'PKR',
        date: extractEffectiveIsoDate(dieselEntry.sourceUpdatedAt),
        cadence: 'daily',
        sourceUrl: dieselEntry.sourceUrl,
        sourceName: dieselEntry.sourceName,
        notificationId: dieselEntry.notificationId,
        sourceClassification,
        dataStatus: isStale ? 'stale' : isOfficialUrl ? 'official' : 'private',
        isOfficial: isOfficialUrl,
        isAvailable: true,
        isStale,
      };
    }
  }

  return result;
}

/**
 * Converts a RashanRateRecord + item definition into a Batch 1 common-rate-schema compatible object
 * without modifying any existing consumer shape.
 */
export function toStandardizedRashanRecord(
  item: RashanItem,
  record?: RashanRateRecord | null
) {
  const isAvailable = Boolean(
    record &&
      typeof record.price === 'number' &&
      Number.isFinite(record.price) &&
      record.price > 0 &&
      !record.outOfSeason
  );
  if (!isAvailable || !record || record.price === null) {
    return {
      price: null,
      value: null,
      unit: item.unit,
      currency: 'PKR' as const,
      effectiveDate: record?.date ?? null,
      sourceName: record?.sourceName || 'Unavailable',
      sourceUrl: record?.sourceUrl ?? null,
      sourceClassification: 'unavailable' as RashanSourceClassification,
      dataStatus: 'unavailable' as RashanDataStatus,
      rateCategory: item.slug,
      isOfficial: false,
      isDerived: false,
      isAvailable: false,
      isStale: false,
      unavailableReason:
        record?.unavailableReason ||
        (record?.outOfSeason ? 'Out of season' : 'Source unavailable'),
    };
  }

  const classification: RashanSourceClassification =
    record.sourceClassification ?? (record.isOfficial ? 'official' : 'private_aggregator');
  const isOfficial = classification === 'official';
  const dataStatus: RashanDataStatus =
    record.dataStatus ?? (record.isStale ? 'stale' : isOfficial ? 'official' : record.isDerived ? 'derived' : 'private');

  return {
    price: record.price,
    value: record.price,
    unit: item.unit,
    currency: 'PKR' as const,
    effectiveDate: record.date ?? null,
    sourceName: record.sourceName || 'Unspecified source',
    sourceUrl: record.sourceUrl ?? null,
    sourceClassification: classification,
    dataStatus,
    rateCategory: item.slug,
    isOfficial,
    isDerived: Boolean(record.isDerived || classification === 'derived'),
    isAvailable: true,
    isStale: Boolean(record.isStale || dataStatus === 'stale'),
    ...(record.packSize || item.packSize ? { packSize: record.packSize || item.packSize } : {}),
    ...(record.surveyPackSize || item.surveyPackSize
      ? { surveyPackSize: record.surveyPackSize || item.surveyPackSize }
      : {}),
    ...(record.note || item.conversionNote ? { note: record.note || item.conversionNote } : {}),
  };
}

const OUT_OF_SEASON_PHAL_IDS = new Set([
  'phal_papita',
  'phal_cheeku',
  'phal_tarbooz',
  'phal_aam',
]);

export function resolveRashanRate(
  itemId: string,
  city: RashanCity,
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> = RASHAN_RATES_BY_CITY
): ResolvedRashanRate {
  const record = ratesByCity[city]?.[itemId];
  if (
    !record ||
    typeof record.price !== 'number' ||
    !Number.isFinite(record.price) ||
    record.price <= 0 ||
    record.outOfSeason
  ) {
    const outOfSeason =
      Boolean(record?.outOfSeason) ||
      OUT_OF_SEASON_PHAL_IDS.has(itemId);
    return {
      available: false,
      outOfSeason,
      priceText: outOfSeason ? 'Mausam Nahi Hai' : 'Not Available',
      dateText: formatRashanDate(record?.date),
      cadence: record?.cadence ?? null,
      deltaAmount: null,
      deltaDirection: null,
    };
  }

  let deltaAmount: number | null = null;
  let deltaDirection: 'up' | 'down' | 'flat' | null = null;
  const hasValidPrevious =
    typeof record.previousPrice === 'number' &&
    Number.isFinite(record.previousPrice) &&
    record.previousPrice > 0;
  if (
    hasValidPrevious &&
    typeof record.changeAmount === 'number' &&
    Number.isFinite(record.changeAmount)
  ) {
    const diff = Math.round(record.changeAmount * 100) / 100;
    deltaAmount = Math.abs(diff);
    deltaDirection = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
  } else if (hasValidPrevious) {
    const diff = Math.round((record.price - record.previousPrice!) * 100) / 100;
    deltaAmount = Math.abs(diff);
    deltaDirection = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
  }

  return {
    available: true,
    outOfSeason: false,
    priceText: `PKR ${Number.isInteger(record.price) ? record.price.toLocaleString('en-PK') : record.price.toFixed(2)}`,
    dateText: formatRashanDate(record.date),
    cadence: record.cadence ?? null,
    deltaAmount,
    deltaDirection,
  };
}

function buildCategoryShareText(
  heading: string,
  city: RashanCity,
  items: RashanItem[],
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> = RASHAN_RATES_BY_CITY,
  scopeLabel?: string
): string {
  const province = RASHAN_CITY_PROVINCE[city];
  const headerLocation = scopeLabel ?? `${city}, ${province}`;
  const uniqueItems = deduplicateRashanItems(items);
  const lines = uniqueItems.map((item) => {
    const r = resolveRashanRate(item.id, city, ratesByCity);
    const delta =
      r.available && r.deltaAmount !== null && r.deltaDirection
        ? r.deltaDirection === 'up'
          ? ` (↑ Rs ${r.deltaAmount})`
          : r.deltaDirection === 'down'
            ? ` (↓ Rs ${r.deltaAmount})`
            : ' (- Rs 0)'
        : '';
    const cadenceLabel = formatCadenceLabel(r.cadence);
    const dateTag = cadenceLabel ? `${r.dateText} · ${cadenceLabel}` : r.dateText;
    return r.available
      ? `• ${item.nameEn}: ${r.priceText} / ${item.unit}${delta} [${dateTag}]`
      : `• ${item.nameEn}: Not Available`;
  });

  return [
    `${heading} — ${headerLocation}`,
    'Apna Hisab Plus (Daily Rashan)',
    '',
    ...lines,
    '',
    'Check live rates: https://apnahisabplus.com',
  ].join('\n');
}

export function buildSabziShareText(
  city: RashanCity,
  items: RashanItem[] = RASHAN_ITEMS.filter((i) => i.category === 'sabzi'),
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> = RASHAN_RATES_BY_CITY
): string {
  return buildCategoryShareText('Sabzi ke Rates', city, items, ratesByCity);
}

export function buildPhalShareText(
  city: RashanCity,
  items: RashanItem[] = RASHAN_ITEMS.filter((i) => i.category === 'phal'),
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> = RASHAN_RATES_BY_CITY
): string {
  return buildCategoryShareText('Phal ke Rates', city, items, ratesByCity);
}

export function buildGasBijliShareText(
  city: RashanCity,
  items: RashanItem[] = RASHAN_ITEMS.filter((i) => i.category === 'gas_bijli'),
  ratesByCity: Record<RashanCity, Record<string, RashanRateRecord>> = RASHAN_RATES_BY_CITY
): string {
  return buildCategoryShareText(
    'Gas Bijli ke Rates',
    city,
    items,
    ratesByCity,
    'Pakistan National Reference Rates'
  );
}

export function loadSavedRashanCity(): RashanCity {
  try {
    const raw = window.localStorage.getItem(RASHAN_CITY_STORAGE_KEY);
    if (raw && (RASHAN_CITIES as readonly string[]).includes(raw)) {
      return raw as RashanCity;
    }
  } catch {
    // ignore storage errors
  }
  return 'Karachi';
}

export function saveRashanCity(city: RashanCity): void {
  try {
    window.localStorage.setItem(RASHAN_CITY_STORAGE_KEY, city);
  } catch {
    // ignore storage errors
  }
}

export function loadRashanFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(RASHAN_FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((v): v is string => typeof v === 'string')));
  } catch {
    return [];
  }
}

export function saveRashanFavorites(ids: string[]): void {
  try {
    window.localStorage.setItem(RASHAN_FAVORITES_STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // ignore storage errors
  }
}
