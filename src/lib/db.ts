import type {
  AppSettings,
  BackupPayload,
  BusinessBackupPayload,
  BusinessEntry,
  BusinessLoan,
  BusinessProfile,
  EducationProfile,
  FuelLog,
  GoldHistoryItem,
  PriceAssetKey,
  PriceHistoryRecord,
  SavingsEntry,
  SavingsGoal,
  Transaction,
  UserProfile,
} from '../types';

/**
 * Local-only browser LocalStorage persistence engine.
 * - Zero Firebase / Firestore / cloud database / backend uploads.
 * - All user records remain strictly on this device.
 * - Includes strict JSON backup validation before restoring so invalid files cannot corrupt existing data.
 */

const SETTINGS_KEY = 'ahp_settings_v1';
const STORAGE_KEYS = {
  transactions: 'ahp_ls_transactions_v1',
  goals: 'ahp_ls_goals_v1',
  savingsEntries: 'ahp_ls_savings_entries_v1',
  fuelLogs: 'ahp_ls_fuel_logs_v1',
  goldHistory: 'ahp_ls_gold_history_v1',
  businessEntries: 'ahp_ls_business_entries_v1',
  businessLoans: 'ahp_ls_business_loans_v1',
  priceHistory: 'ahp_ls_price_history_v1',
  profile: 'ahp_ls_profile_v1',
  businessProfile: 'ahp_ls_business_profile_v1',
  educationProfile: 'ahp_ls_education_profile_v1',
} as const;

export const AD_CONSENT_KEY = 'ahp_ad_consent_v1';

export type AdConsentChoice = 'unset' | 'granted' | 'denied';

export function loadAdConsent(): AdConsentChoice {
  try {
    const raw = localStorage.getItem(AD_CONSENT_KEY);
    if (raw === 'granted' || raw === 'denied') return raw;
    return 'unset';
  } catch {
    return 'unset';
  }
}

export function saveAdConsent(choice: AdConsentChoice): void {
  try {
    if (choice === 'unset') localStorage.removeItem(AD_CONSENT_KEY);
    else localStorage.setItem(AD_CONSENT_KEY, choice);
  } catch {
    // Ignore storage quota errors
  }
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'ur',
  country: 'PK',
  city: 'Karachi',
  currency: 'PKR',
  hideBalances: false,
  goldRateCity: 'Karachi',
};

export const DEFAULT_PROFILE: UserProfile = {
  name: '',
  email: '',
  avatarDataUrl: '',
  phone: '',
  googleSignedIn: false,
  updatedAt: 0,
};

export const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  shopName: '',
  ownerName: '',
  address: '',
  openingCash: 0,
  updatedAt: 0,
};

export const DEFAULT_EDUCATION_PROFILE: EducationProfile = {
  studentName: '',
  institution: '',
  savingsTarget: 0,
  currency: 'PKR',
  updatedAt: 0,
};

export const DEFAULT_GOALS: SavingsGoal[] = [
  { id: 'gold', titleEn: 'Gold Goal', titleUr: 'سونے کا ہدف', targetAmount: 0, monthlyTarget: 0, initialSaved: 0, currency: 'PKR', targetMonths: 12, updatedAt: 0 },
  { id: 'petrol', titleEn: 'Petrol Goal', titleUr: 'پیٹرول ہدف', targetAmount: 0, monthlyTarget: 0, initialSaved: 0, currency: 'PKR', targetMonths: 12, updatedAt: 0 },
  { id: 'dollar', titleEn: 'Dollar Goal', titleUr: 'ڈالر ہدف', targetAmount: 0, monthlyTarget: 0, initialSaved: 0, currency: 'PKR', targetMonths: 12, updatedAt: 0 },
  { id: 'business_goal', titleEn: 'Business Goal', titleUr: 'کاروباری بچت ہدف', targetAmount: 0, monthlyTarget: 0, initialSaved: 0, currency: 'PKR', targetMonths: 12, updatedAt: 0 },
  { id: 'saving_money', titleEn: 'Saving Money', titleUr: 'بچت رقم', targetAmount: 0, monthlyTarget: 0, initialSaved: 0, currency: 'PKR', targetMonths: 12, updatedAt: 0 },
  { id: 'education', titleEn: 'Education Goal', titleUr: 'تعلیمی فنڈ', targetAmount: 0, monthlyTarget: 0, initialSaved: 0, currency: 'PKR', targetMonths: 12, updatedAt: 0 },
  { id: 'hajj', titleEn: 'Hajj Savings', titleUr: 'حج بچت', targetAmount: 0, monthlyTarget: 0, initialSaved: 0, currency: 'PKR', targetMonths: 24, updatedAt: 0 },
  { id: 'umrah', titleEn: 'Umrah Savings', titleUr: 'عمرہ بچت', targetAmount: 0, monthlyTarget: 0, initialSaved: 0, currency: 'PKR', targetMonths: 12, updatedAt: 0 },
];

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof localStorage === 'undefined') {
    throw new Error('LocalStorage is not available in this browser.');
  }
  localStorage.setItem(key, JSON.stringify(value));
}

function readArray<T>(key: string): T[] {
  const val = safeReadJson<unknown>(key, []);
  return Array.isArray(val) ? (val as T[]) : [];
}

function upsertById<T extends { id: string }>(key: string, item: T): void {
  const list = readArray<T>(key);
  const idx = list.findIndex((existing) => existing.id === item.id);
  const next = idx >= 0 ? list.map((existing, i) => (i === idx ? item : existing)) : [...list, item];
  safeWriteJson(key, next);
}

function removeById<T extends { id: string }>(key: string, id: string): void {
  const list = readArray<T>(key);
  safeWriteJson(
    key,
    list.filter((existing) => existing.id !== id)
  );
}

export function loadSettings(): AppSettings {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_SETTINGS;
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalStorageUsageBytes(): number {
  try {
    if (typeof localStorage === 'undefined') return 0;
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('ahp_')) {
        total += k.length + (localStorage.getItem(k)?.length ?? 0);
      }
    }
    return total * 2; // approximate UTF-16 byte count
  } catch {
    return 0;
  }
}

const VALID_TX_TYPES = new Set([
  'income',
  'expense',
  'savings',
  'business_sale',
  'business_purchase',
  'business_income',
  'business_expense',
]);

const VALID_TOOLS = new Set([
  'general',
  'gold',
  'petrol',
  'dollar',
  'business',
  'hajj',
  'education',
]);

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  normalized?: BackupPayload & {
    businessEntries: BusinessEntry[];
    businessLoans: BusinessLoan[];
  };
  stats?: {
    transactions: number;
    goals: number;
    savingsEntries: number;
    businessEntries: number;
    businessLoans: number;
    fuelLogs: number;
    goldHistory: number;
  };
}

/**
 * Strictly validates an imported JSON backup payload before modifying any existing LocalStorage data.
 * Rejects wrong apps, malformed objects, invalid numeric amounts, or missing IDs.
 */
export function validateBackupPayload(raw: unknown): BackupValidationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'Backup file must be a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.app !== 'apna-hisab-plus') {
    return { valid: false, error: 'Unrecognized backup format (missing apna-hisab-plus header).' };
  }
  if (!Array.isArray(obj.transactions)) {
    return { valid: false, error: 'Invalid backup: transactions list is missing or corrupted.' };
  }

  const validTransactions: Transaction[] = [];
  for (const item of obj.transactions) {
    if (!item || typeof item !== 'object') {
      return { valid: false, error: 'Invalid transaction entry detected in backup.' };
    }
    const tx = item as Record<string, unknown>;
    const amt = Number(tx.amount);
    if (
      typeof tx.id !== 'string' ||
      !tx.id.trim() ||
      typeof tx.type !== 'string' ||
      !VALID_TX_TYPES.has(tx.type) ||
      !Number.isFinite(amt) ||
      amt <= 0 ||
      typeof tx.date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(tx.date) ||
      typeof tx.currency !== 'string' ||
      !/^[A-Z]{3}$/.test(tx.currency)
    ) {
      return { valid: false, error: 'One or more transactions have invalid fields or amounts.' };
    }
    validTransactions.push({
      ...(tx as unknown as Transaction),
      amount: amt,
      tool: typeof tx.tool === 'string' && VALID_TOOLS.has(tx.tool) ? (tx.tool as Transaction['tool']) : 'general',
      description: typeof tx.description === 'string' ? tx.description : '',
      category: typeof tx.category === 'string' ? tx.category : 'General',
    });
  }

  if (typeof obj.goals !== 'undefined' && !Array.isArray(obj.goals)) {
    return { valid: false, error: 'Invalid backup: goals field must be a list.' };
  }
  const validGoals: SavingsGoal[] = [];
  for (const g of (obj.goals as unknown[] | undefined) ?? []) {
    if (!g || typeof g !== 'object') {
      return { valid: false, error: 'Invalid savings goal entry detected in backup.' };
    }
    const rec = g as Record<string, unknown>;
    const target = Number(rec.targetAmount ?? 0);
    const initial = Number(rec.initialSaved ?? 0);
    if (typeof rec.id !== 'string' || !rec.id.trim() || !Number.isFinite(target) || target < 0 || !Number.isFinite(initial) || initial < 0) {
      return { valid: false, error: 'One or more savings goals have invalid values.' };
    }
    validGoals.push({ ...(rec as unknown as SavingsGoal), targetAmount: target, initialSaved: initial });
  }

  if (typeof obj.savingsEntries !== 'undefined' && !Array.isArray(obj.savingsEntries)) {
    return { valid: false, error: 'Invalid backup: savingsEntries field must be a list.' };
  }
  const validSavingsEntries: SavingsEntry[] = [];
  for (const se of (obj.savingsEntries as unknown[] | undefined) ?? []) {
    if (!se || typeof se !== 'object') {
      return { valid: false, error: 'Invalid savings record detected in backup.' };
    }
    const rec = se as Record<string, unknown>;
    const amt = Number(rec.amount);
    if (
      typeof rec.id !== 'string' ||
      !rec.id.trim() ||
      typeof rec.goalId !== 'string' ||
      !rec.goalId.trim() ||
      (rec.type !== 'deposit' && rec.type !== 'withdrawal') ||
      !Number.isFinite(amt) ||
      amt <= 0
    ) {
      return { valid: false, error: 'One or more savings records have invalid amounts or types.' };
    }
    validSavingsEntries.push({ ...(rec as unknown as SavingsEntry), amount: amt });
  }

  if (typeof obj.fuelLogs !== 'undefined' && !Array.isArray(obj.fuelLogs)) {
    return { valid: false, error: 'Invalid backup: fuelLogs field must be a list.' };
  }
  const validFuelLogs: FuelLog[] = ((obj.fuelLogs as unknown[] | undefined) ?? []).filter(
    (f): f is FuelLog => Boolean(f && typeof f === 'object' && typeof (f as FuelLog).id === 'string')
  );

  if (typeof obj.goldHistory !== 'undefined' && !Array.isArray(obj.goldHistory)) {
    return { valid: false, error: 'Invalid backup: goldHistory field must be a list.' };
  }
  const validGoldHistory: GoldHistoryItem[] = ((obj.goldHistory as unknown[] | undefined) ?? []).filter(
    (g): g is GoldHistoryItem => Boolean(g && typeof g === 'object' && typeof (g as GoldHistoryItem).id === 'string')
  );

  if (typeof obj.businessEntries !== 'undefined' && !Array.isArray(obj.businessEntries)) {
    return { valid: false, error: 'Invalid backup: businessEntries field must be a list.' };
  }
  const validBusinessEntries: BusinessEntry[] = [];
  for (const be of (obj.businessEntries as unknown[] | undefined) ?? []) {
    if (!be || typeof be !== 'object') {
      return { valid: false, error: 'Invalid business entry detected in backup.' };
    }
    const rec = be as Record<string, unknown>;
    const amt = Number(rec.amount);
    if (typeof rec.id !== 'string' || !rec.id.trim() || (rec.kind !== 'earning' && rec.kind !== 'expense') || !Number.isFinite(amt) || amt <= 0) {
      return { valid: false, error: 'One or more business entries have invalid amounts or types.' };
    }
    validBusinessEntries.push({ ...(rec as unknown as BusinessEntry), amount: amt });
  }

  if (typeof obj.businessLoans !== 'undefined' && !Array.isArray(obj.businessLoans)) {
    return { valid: false, error: 'Invalid backup: businessLoans field must be a list.' };
  }
  const validBusinessLoans: BusinessLoan[] = [];
  for (const bl of (obj.businessLoans as unknown[] | undefined) ?? []) {
    if (!bl || typeof bl !== 'object') {
      return { valid: false, error: 'Invalid business loan record detected in backup.' };
    }
    const rec = bl as Record<string, unknown>;
    const principal = Number(rec.principalAmount);
    if (typeof rec.id !== 'string' || !rec.id.trim() || !Number.isFinite(principal) || principal <= 0) {
      return { valid: false, error: 'One or more business loan records have invalid principal amounts.' };
    }
    validBusinessLoans.push({
      ...(rec as unknown as BusinessLoan),
      principalAmount: principal,
      repayments: Array.isArray(rec.repayments) ? (rec.repayments as BusinessLoan['repayments']) : [],
    });
  }

  return {
    valid: true,
    normalized: {
      app: 'apna-hisab-plus',
      version: Number(obj.version) || 4,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      settings: obj.settings && typeof obj.settings === 'object' ? { ...DEFAULT_SETTINGS, ...(obj.settings as Partial<AppSettings>) } : DEFAULT_SETTINGS,
      profile: obj.profile && typeof obj.profile === 'object' ? { ...DEFAULT_PROFILE, ...(obj.profile as Partial<UserProfile>), googleSignedIn: false } : DEFAULT_PROFILE,
      businessProfile: obj.businessProfile && typeof obj.businessProfile === 'object' ? { ...DEFAULT_BUSINESS_PROFILE, ...(obj.businessProfile as Partial<BusinessProfile>) } : DEFAULT_BUSINESS_PROFILE,
      educationProfile: obj.educationProfile && typeof obj.educationProfile === 'object' ? { ...DEFAULT_EDUCATION_PROFILE, ...(obj.educationProfile as Partial<EducationProfile>) } : DEFAULT_EDUCATION_PROFILE,
      transactions: validTransactions,
      goals: validGoals,
      savingsEntries: validSavingsEntries,
      fuelLogs: validFuelLogs,
      goldHistory: validGoldHistory,
      businessEntries: validBusinessEntries,
      businessLoans: validBusinessLoans,
    },
    stats: {
      transactions: validTransactions.length,
      goals: validGoals.length,
      savingsEntries: validSavingsEntries.length,
      businessEntries: validBusinessEntries.length,
      businessLoans: validBusinessLoans.length,
      fuelLogs: validFuelLogs.length,
      goldHistory: validGoldHistory.length,
    },
  };
}

export async function loadAllData() {
  const transactions = readArray<Transaction>(STORAGE_KEYS.transactions);
  const goals = readArray<SavingsGoal>(STORAGE_KEYS.goals);
  const savingsEntries = readArray<SavingsEntry>(STORAGE_KEYS.savingsEntries);
  const fuelLogs = readArray<FuelLog>(STORAGE_KEYS.fuelLogs);
  const goldHistory = readArray<GoldHistoryItem>(STORAGE_KEYS.goldHistory);
  const businessEntries = readArray<BusinessEntry>(STORAGE_KEYS.businessEntries);
  const businessLoans = readArray<BusinessLoan>(STORAGE_KEYS.businessLoans);
  const profile = { ...DEFAULT_PROFILE, ...safeReadJson<Partial<UserProfile>>(STORAGE_KEYS.profile, {}), googleSignedIn: false };
  const businessProfile = { ...DEFAULT_BUSINESS_PROFILE, ...safeReadJson<Partial<BusinessProfile>>(STORAGE_KEYS.businessProfile, {}) };
  const educationProfile = { ...DEFAULT_EDUCATION_PROFILE, ...safeReadJson<Partial<EducationProfile>>(STORAGE_KEYS.educationProfile, {}) };

  const mergedDefaults = DEFAULT_GOALS.map((def) => {
    const existing = goals.find((g) => g.id === def.id);
    return existing ? { ...def, ...existing } : def;
  });
  const defaultIds = new Set(DEFAULT_GOALS.map((d) => d.id));
  const customGoals = goals.filter((g) => !defaultIds.has(g.id));

  return {
    transactions: [...transactions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    goals: [...mergedDefaults, ...customGoals],
    savingsEntries: [...savingsEntries].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    fuelLogs: [...fuelLogs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    goldHistory: [...goldHistory].sort((a, b) => b.createdAt - a.createdAt),
    businessEntries: [...businessEntries].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    businessLoans: [...businessLoans].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    profile,
    businessProfile,
    educationProfile,
  };
}

export const dbApi = {
  saveTransaction: async (tx: Transaction) => upsertById(STORAGE_KEYS.transactions, tx),
  deleteTransaction: async (id: string) => removeById<Transaction>(STORAGE_KEYS.transactions, id),

  saveGoal: async (goal: SavingsGoal) => upsertById(STORAGE_KEYS.goals, goal),
  deleteGoal: async (id: string) => removeById<SavingsGoal>(STORAGE_KEYS.goals, id),

  saveSavingsEntry: async (entry: SavingsEntry) => upsertById(STORAGE_KEYS.savingsEntries, entry),
  deleteSavingsEntry: async (id: string) => removeById<SavingsEntry>(STORAGE_KEYS.savingsEntries, id),

  async getPriceHistory(asset: PriceAssetKey): Promise<PriceHistoryRecord[]> {
    return readArray<PriceHistoryRecord>(STORAGE_KEYS.priceHistory)
      .filter((r) => r && r.asset === asset)
      .sort((a, b) => a.date.localeCompare(b.date));
  },

  async savePriceHistoryBatch(records: PriceHistoryRecord[]): Promise<void> {
    if (records.length === 0) return;
    const byId = new Map<string, PriceHistoryRecord>();
    for (const existing of readArray<PriceHistoryRecord>(STORAGE_KEYS.priceHistory)) {
      if (existing && existing.id) byId.set(existing.id, existing);
    }
    for (const rec of records) {
      if (rec.id && rec.date && Number.isFinite(rec.price) && rec.price > 0) {
        byId.set(rec.id, rec);
      }
    }
    // Keep at most 400 recent price points so LocalStorage stays lightweight
    const trimmed = Array.from(byId.values())
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 400);
    safeWriteJson(STORAGE_KEYS.priceHistory, trimmed);
  },

  saveFuelLog: async (log: FuelLog) => upsertById(STORAGE_KEYS.fuelLogs, log),
  deleteFuelLog: async (id: string) => removeById<FuelLog>(STORAGE_KEYS.fuelLogs, id),

  saveGoldHistory: async (item: GoldHistoryItem) => upsertById(STORAGE_KEYS.goldHistory, item),
  deleteGoldHistory: async (id: string) => removeById<GoldHistoryItem>(STORAGE_KEYS.goldHistory, id),

  saveBusinessEntry: async (entry: BusinessEntry) => upsertById(STORAGE_KEYS.businessEntries, entry),
  deleteBusinessEntry: async (id: string) => removeById<BusinessEntry>(STORAGE_KEYS.businessEntries, id),

  saveBusinessLoan: async (loan: BusinessLoan) => upsertById(STORAGE_KEYS.businessLoans, loan),
  deleteBusinessLoan: async (id: string) => removeById<BusinessLoan>(STORAGE_KEYS.businessLoans, id),

  saveProfile: async (profile: UserProfile) =>
    safeWriteJson(STORAGE_KEYS.profile, { ...profile, googleSignedIn: false }),
  saveBusinessProfile: async (bp: BusinessProfile) => safeWriteJson(STORAGE_KEYS.businessProfile, bp),
  saveEducationProfile: async (ep: EducationProfile) => safeWriteJson(STORAGE_KEYS.educationProfile, ep),

  async exportBusinessBackup(): Promise<BusinessBackupPayload> {
    const data = await loadAllData();
    return {
      app: 'apna-hisab-plus-business',
      version: 1,
      exportedAt: new Date().toISOString(),
      businessProfile: data.businessProfile,
      entries: data.businessEntries,
      loans: data.businessLoans,
    };
  },

  async importBusinessBackup(payload: BusinessBackupPayload): Promise<void> {
    if (
      !payload ||
      payload.app !== 'apna-hisab-plus-business' ||
      !Array.isArray(payload.entries) ||
      !Array.isArray(payload.loans)
    ) {
      throw new Error('Invalid business backup file.');
    }
    const entries = payload.entries.filter(
      (e) => e && e.id && typeof e.amount === 'number' && Number.isFinite(e.amount) && e.amount > 0
    );
    const loans = payload.loans
      .filter(
        (l) =>
          l &&
          l.id &&
          typeof l.principalAmount === 'number' &&
          Number.isFinite(l.principalAmount) &&
          l.principalAmount > 0
      )
      .map((l) => ({ ...l, repayments: Array.isArray(l.repayments) ? l.repayments : [] }));

    // Commit atomically only after validation completes
    safeWriteJson(STORAGE_KEYS.businessEntries, entries);
    safeWriteJson(STORAGE_KEYS.businessLoans, loans);
    if (payload.businessProfile) {
      safeWriteJson(STORAGE_KEYS.businessProfile, payload.businessProfile);
    }
  },

  async exportBackup(settings: AppSettings): Promise<BackupPayload & { businessEntries: BusinessEntry[]; businessLoans: BusinessLoan[] }> {
    const data = await loadAllData();
    return {
      app: 'apna-hisab-plus',
      version: 4,
      exportedAt: new Date().toISOString(),
      settings,
      ...data,
    };
  },

  /**
   * Validates backup completely BEFORE overwriting any key in LocalStorage,
   * preventing invalid or partial backup files from corrupting existing records.
   */
  async importBackup(rawPayload: unknown): Promise<NonNullable<BackupValidationResult['stats']>> {
    const check = validateBackupPayload(rawPayload);
    if (!check.valid || !check.normalized || !check.stats) {
      throw new Error(check.error || 'Invalid backup file format.');
    }
    const n = check.normalized;
    safeWriteJson(STORAGE_KEYS.transactions, n.transactions);
    safeWriteJson(STORAGE_KEYS.goals, n.goals);
    safeWriteJson(STORAGE_KEYS.savingsEntries, n.savingsEntries ?? []);
    safeWriteJson(STORAGE_KEYS.fuelLogs, n.fuelLogs);
    safeWriteJson(STORAGE_KEYS.goldHistory, n.goldHistory);
    safeWriteJson(STORAGE_KEYS.businessEntries, n.businessEntries);
    safeWriteJson(STORAGE_KEYS.businessLoans, n.businessLoans);
    safeWriteJson(STORAGE_KEYS.profile, n.profile);
    safeWriteJson(STORAGE_KEYS.businessProfile, n.businessProfile);
    safeWriteJson(STORAGE_KEYS.educationProfile, n.educationProfile);
    if (n.settings) saveSettings(n.settings);
    return check.stats;
  },

  async wipeAllData(): Promise<void> {
    if (typeof localStorage === 'undefined') return;
    for (const k of Object.values(STORAGE_KEYS)) {
      localStorage.removeItem(k);
    }
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(AD_CONSENT_KEY);
  },
};
