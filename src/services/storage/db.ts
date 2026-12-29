import type {
  AppSettings,
  BackupPayload,
  BusinessBackupPayload,
  BusinessEntry,
  BusinessLoan,
  BusinessLoanRepayment,
  BusinessProfile,
  Currency,
  EducationProfile,
  FuelLog,
  GoldHistoryItem,
  GoldKarat,
  PriceAssetKey,
  PriceHistoryRecord,
  SavingsEntry,
  SavingsGoal,
  Transaction,
  UserProfile,
} from '../../core/types/types';
import { CURRENCY_LIST } from '../../core/config/countries';
import { parseDDMMYYYYToISO } from '../calculations/savingsAccounting';
import {
  loadSavingMaps,
  SAVING_MAPS_STORAGE_KEY,
  validateSavingMapsArray,
  type SavingMap,
} from './savingMaps';

/**
 * Local-only browser LocalStorage persistence engine.
 * - Zero Firebase / Firestore / cloud database / backend uploads.
 * - Zero advertising scripts or ad-consent storage.
 * - All user records remain strictly on this device (plain unencrypted JSON).
 * - Strict backup validation runs completely BEFORE writing any key.
 * - Multi-key restores use snapshot-and-rollback (note: browser LocalStorage does
 *   not provide true multi-key database transactions).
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

const SUPPORTED_CURRENCIES = new Set<string>(CURRENCY_LIST.map((c) => c.code));
const SUPPORTED_BACKUP_VERSIONS = new Set<number>([1, 2, 3, 4]);
const SUPPORTED_BUSINESS_BACKUP_VERSIONS = new Set<number>([1]);
const VALID_KARATS = new Set<GoldKarat>([24, 22, 21, 18, 14, 9]);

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

export function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; message?: string; code?: number };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014 ||
    (typeof e.message === 'string' && e.message.toLowerCase().includes('quota'))
  );
}

function formatStorageError(err: unknown, context: string): Error {
  if (isQuotaExceededError(err)) {
    return new Error(
      `Browser storage is full while ${context}. Existing records were not overwritten or were rolled back.`
    );
  }
  const detail = err instanceof Error ? err.message : String(err);
  return new Error(`Storage error while ${context}: ${detail}`);
}

/**
 * Snapshot-and-rollback writer for multi-key browser LocalStorage updates.
 * Note: Browser LocalStorage does not support true ACID multi-key transactions.
 * If any write fails, every snapshotted key is restored; if rollback itself fails,
 * an explicit error is thrown so the caller never reports a false success.
 */
function writeKeysWithRollback(writes: Array<{ key: string; value: string }>, context: string): void {
  if (typeof localStorage === 'undefined') {
    throw new Error(`LocalStorage is not available in this browser while ${context}.`);
  }

  // Snapshot all affected keys before modifying storage
  const snapshot = new Map<string, string | null>();
  for (const w of writes) {
    snapshot.set(w.key, localStorage.getItem(w.key));
  }

  let writtenCount = 0;
  try {
    for (const w of writes) {
      localStorage.setItem(w.key, w.value);
      writtenCount += 1;
    }
  } catch (writeErr) {
    const rollbackFailures: string[] = [];
    // Attempt to restore every affected key that may have been touched
    for (let i = 0; i < writtenCount + 1 && i < writes.length; i++) {
      const key = writes[i].key;
      const prev = snapshot.get(key) ?? null;
      try {
        if (prev === null) localStorage.removeItem(key);
        else localStorage.setItem(key, prev);
      } catch {
        rollbackFailures.push(key);
      }
    }

    const baseMessage = formatStorageError(writeErr, context).message;
    if (rollbackFailures.length > 0) {
      throw new Error(
        `${baseMessage} WARNING: Rollback could not restore key(s): ${rollbackFailures.join(', ')}. ` +
          `Because browser LocalStorage lacks true multi-key transactions, please verify or recover from your JSON backup.`
      );
    }
    throw new Error(`${baseMessage} Original local records were restored.`);
  }
}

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
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    throw formatStorageError(err, `saving ${key}`);
  }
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
  if (typeof localStorage === 'undefined') {
    throw new Error('LocalStorage is not available in this browser.');
  }
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    throw formatStorageError(err, 'saving settings');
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

function isValidCanonicalISODate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return parseDDMMYYYYToISO(value) === value;
}

function isSupportedCurrency(value: unknown): value is Currency {
  return typeof value === 'string' && SUPPORTED_CURRENCIES.has(value);
}

export interface FullBackupPayload extends BackupPayload {
  businessEntries: BusinessEntry[];
  businessLoans: BusinessLoan[];
  savingMaps?: SavingMap[];
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  normalized?: FullBackupPayload;
  hasSavingMaps?: boolean;
  stats?: {
    transactions: number;
    goals: number;
    savingsEntries: number;
    businessEntries: number;
    businessLoans: number;
    fuelLogs: number;
    goldHistory: number;
    savingMaps: number;
  };
}

function validateBusinessEntriesArray(
  raw: unknown
): { valid: boolean; error?: string; normalized?: BusinessEntry[] } {
  if (!Array.isArray(raw)) {
    return { valid: false, error: 'Invalid backup: businessEntries field must be a list.' };
  }
  const seenIds = new Set<string>();
  const validBusinessEntries: BusinessEntry[] = [];

  for (const be of raw) {
    if (!be || typeof be !== 'object' || Array.isArray(be)) {
      return { valid: false, error: 'Invalid business entry detected in backup.' };
    }
    const rec = be as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const amt = Number(rec.amount);
    if (!id) {
      return { valid: false, error: 'One or more business entries are missing a valid ID.' };
    }
    if (seenIds.has(id)) {
      return { valid: false, error: `Duplicate business entry ID detected in backup: ${id}` };
    }
    seenIds.add(id);

    if (
      (rec.kind !== 'earning' && rec.kind !== 'expense') ||
      !Number.isFinite(amt) ||
      amt <= 0 ||
      !isValidCanonicalISODate(rec.date) ||
      !isSupportedCurrency(rec.currency)
    ) {
      return {
        valid: false,
        error: `Business entry "${id}" has invalid kind, amount, date, or currency.`,
      };
    }
    validBusinessEntries.push({
      ...(rec as unknown as BusinessEntry),
      id,
      amount: amt,
    });
  }
  return { valid: true, normalized: validBusinessEntries };
}

function validateBusinessLoansArray(
  raw: unknown
): { valid: boolean; error?: string; normalized?: BusinessLoan[] } {
  if (!Array.isArray(raw)) {
    return { valid: false, error: 'Invalid backup: businessLoans field must be a list.' };
  }
  const seenLoanIds = new Set<string>();
  const validBusinessLoans: BusinessLoan[] = [];

  for (const bl of raw) {
    if (!bl || typeof bl !== 'object' || Array.isArray(bl)) {
      return { valid: false, error: 'Invalid business loan record detected in backup.' };
    }
    const rec = bl as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const principal = Number(rec.principalAmount);

    if (!id) {
      return { valid: false, error: 'One or more business loans are missing a valid ID.' };
    }
    if (seenLoanIds.has(id)) {
      return { valid: false, error: `Duplicate business loan ID detected in backup: ${id}` };
    }
    seenLoanIds.add(id);

    if (
      (rec.direction !== 'given' && rec.direction !== 'taken') ||
      !Number.isFinite(principal) ||
      principal <= 0 ||
      !isValidCanonicalISODate(rec.date) ||
      !isSupportedCurrency(rec.currency)
    ) {
      return {
        valid: false,
        error: `Business loan "${id}" has invalid direction, principal amount, date, or currency.`,
      };
    }
    if (rec.dueDate !== undefined && rec.dueDate !== '' && !isValidCanonicalISODate(rec.dueDate)) {
      return { valid: false, error: `Business loan "${id}" has an invalid due date.` };
    }

    const repaymentsRaw = rec.repayments === undefined ? [] : rec.repayments;
    if (!Array.isArray(repaymentsRaw)) {
      return { valid: false, error: `Business loan "${id}" repayments must be a list.` };
    }
    const seenRepayIds = new Set<string>();
    const validRepayments: BusinessLoanRepayment[] = [];
    for (const r of repaymentsRaw) {
      if (!r || typeof r !== 'object' || Array.isArray(r)) {
        return { valid: false, error: `Business loan "${id}" contains an invalid repayment.` };
      }
      const rep = r as Record<string, unknown>;
      const repId = typeof rep.id === 'string' ? rep.id.trim() : '';
      const repAmt = Number(rep.amount);
      if (!repId) {
        return { valid: false, error: `Business loan "${id}" has a repayment missing a valid ID.` };
      }
      if (seenRepayIds.has(repId)) {
        return { valid: false, error: `Duplicate repayment ID "${repId}" in loan "${id}".` };
      }
      seenRepayIds.add(repId);
      if (!Number.isFinite(repAmt) || repAmt <= 0 || !isValidCanonicalISODate(rep.date)) {
        return {
          valid: false,
          error: `Repayment "${repId}" in loan "${id}" has an invalid amount or date.`,
        };
      }
      validRepayments.push({ ...(rep as unknown as BusinessLoanRepayment), id: repId, amount: repAmt });
    }

    validBusinessLoans.push({
      ...(rec as unknown as BusinessLoan),
      id,
      principalAmount: principal,
      repayments: validRepayments,
    });
  }
  return { valid: true, normalized: validBusinessLoans };
}

/**
 * Strictly validates an isolated business backup payload before writing anything.
 * Never silently discards invalid entries or loans.
 */
export function validateBusinessBackupPayload(
  raw: unknown
): { valid: boolean; error?: string; normalized?: BusinessBackupPayload } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'Business backup file must be a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.app !== 'apna-hisab-plus-business') {
    return { valid: false, error: 'Unrecognized business backup format (invalid app header).' };
  }
  const version = Number(obj.version);
  if (!Number.isInteger(version) || !SUPPORTED_BUSINESS_BACKUP_VERSIONS.has(version)) {
    return { valid: false, error: `Incompatible business backup version: ${String(obj.version)}` };
  }
  const entriesCheck = validateBusinessEntriesArray(obj.entries);
  if (!entriesCheck.valid || !entriesCheck.normalized) {
    return { valid: false, error: entriesCheck.error };
  }
  const loansCheck = validateBusinessLoansArray(obj.loans);
  if (!loansCheck.valid || !loansCheck.normalized) {
    return { valid: false, error: loansCheck.error };
  }
  return {
    valid: true,
    normalized: {
      app: 'apna-hisab-plus-business',
      version,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      businessProfile:
        obj.businessProfile && typeof obj.businessProfile === 'object'
          ? { ...DEFAULT_BUSINESS_PROFILE, ...(obj.businessProfile as Partial<BusinessProfile>) }
          : DEFAULT_BUSINESS_PROFILE,
      entries: entriesCheck.normalized,
      loans: loansCheck.normalized,
    },
  };
}

/**
 * Strictly validates an imported JSON backup payload before modifying any existing LocalStorage data.
 * Rejects wrong apps, incompatible versions, unsupported currencies, impossible calendar dates,
 * empty or duplicate IDs, invalid numeric amounts, and malformed fuel/gold/business/map records.
 */
export function validateBackupPayload(raw: unknown): BackupValidationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'Backup file must be a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.app !== 'apna-hisab-plus') {
    return { valid: false, error: 'Unrecognized backup format (missing apna-hisab-plus header).' };
  }
  const version = Number(obj.version);
  if (!Number.isInteger(version) || !SUPPORTED_BACKUP_VERSIONS.has(version)) {
    return {
      valid: false,
      error: `Incompatible backup version (${String(obj.version)}). Supported versions: 1–4.`,
    };
  }
  if (!Array.isArray(obj.transactions)) {
    return { valid: false, error: 'Invalid backup: transactions list is missing or corrupted.' };
  }

  // Validate settings currency if provided
  if (obj.settings !== undefined) {
    if (!obj.settings || typeof obj.settings !== 'object' || Array.isArray(obj.settings)) {
      return { valid: false, error: 'Invalid backup: settings field must be an object.' };
    }
    const s = obj.settings as Record<string, unknown>;
    if (s.currency !== undefined && !isSupportedCurrency(s.currency)) {
      return { valid: false, error: `Unsupported currency in backup settings: ${String(s.currency)}` };
    }
  }

  // Transactions
  const seenTxIds = new Set<string>();
  const validTransactions: Transaction[] = [];
  for (const item of obj.transactions) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { valid: false, error: 'Invalid transaction entry detected in backup.' };
    }
    const tx = item as Record<string, unknown>;
    const id = typeof tx.id === 'string' ? tx.id.trim() : '';
    const amt = Number(tx.amount);
    if (!id) {
      return { valid: false, error: 'One or more transactions are missing a valid ID.' };
    }
    if (seenTxIds.has(id)) {
      return { valid: false, error: `Duplicate transaction ID detected in backup: ${id}` };
    }
    seenTxIds.add(id);

    if (typeof tx.type !== 'string' || !VALID_TX_TYPES.has(tx.type)) {
      return { valid: false, error: `Transaction "${id}" has an invalid type.` };
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      return { valid: false, error: `Transaction "${id}" has an invalid amount.` };
    }
    if (!isValidCanonicalISODate(tx.date)) {
      return { valid: false, error: `Transaction "${id}" has an invalid calendar date: ${String(tx.date)}` };
    }
    if (!isSupportedCurrency(tx.currency)) {
      return { valid: false, error: `Transaction "${id}" has an unsupported currency: ${String(tx.currency)}` };
    }
    validTransactions.push({
      ...(tx as unknown as Transaction),
      id,
      amount: amt,
      tool: typeof tx.tool === 'string' && VALID_TOOLS.has(tx.tool) ? (tx.tool as Transaction['tool']) : 'general',
      description: typeof tx.description === 'string' ? tx.description : '',
      category: typeof tx.category === 'string' ? tx.category : 'General',
    });
  }

  // Goals
  if (typeof obj.goals !== 'undefined' && !Array.isArray(obj.goals)) {
    return { valid: false, error: 'Invalid backup: goals field must be a list.' };
  }
  const seenGoalIds = new Set<string>();
  const validGoals: SavingsGoal[] = [];
  for (const g of (obj.goals as unknown[] | undefined) ?? []) {
    if (!g || typeof g !== 'object' || Array.isArray(g)) {
      return { valid: false, error: 'Invalid savings goal entry detected in backup.' };
    }
    const rec = g as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const target = Number(rec.targetAmount ?? 0);
    const initial = Number(rec.initialSaved ?? 0);
    if (!id) {
      return { valid: false, error: 'One or more savings goals are missing a valid ID.' };
    }
    if (seenGoalIds.has(id)) {
      return { valid: false, error: `Duplicate savings goal ID detected in backup: ${id}` };
    }
    seenGoalIds.add(id);
    if (!Number.isFinite(target) || target < 0 || !Number.isFinite(initial) || initial < 0) {
      return { valid: false, error: `Savings goal "${id}" has invalid target or initial amount.` };
    }
    if (rec.currency !== undefined && !isSupportedCurrency(rec.currency)) {
      return { valid: false, error: `Savings goal "${id}" has an unsupported currency: ${String(rec.currency)}` };
    }
    if (rec.targetDate !== undefined && rec.targetDate !== '' && !isValidCanonicalISODate(rec.targetDate)) {
      return { valid: false, error: `Savings goal "${id}" has an invalid target date.` };
    }
    if (rec.monthlyTarget !== undefined) {
      const mt = Number(rec.monthlyTarget);
      if (!Number.isFinite(mt) || mt < 0) {
        return { valid: false, error: `Savings goal "${id}" has an invalid monthly target.` };
      }
    }
    validGoals.push({ ...(rec as unknown as SavingsGoal), id, targetAmount: target, initialSaved: initial });
  }

  // Savings Entries
  if (typeof obj.savingsEntries !== 'undefined' && !Array.isArray(obj.savingsEntries)) {
    return { valid: false, error: 'Invalid backup: savingsEntries field must be a list.' };
  }
  const seenSavingsIds = new Set<string>();
  const validSavingsEntries: SavingsEntry[] = [];
  for (const se of (obj.savingsEntries as unknown[] | undefined) ?? []) {
    if (!se || typeof se !== 'object' || Array.isArray(se)) {
      return { valid: false, error: 'Invalid savings record detected in backup.' };
    }
    const rec = se as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const goalId = typeof rec.goalId === 'string' ? rec.goalId.trim() : '';
    const amt = Number(rec.amount);
    if (!id) {
      return { valid: false, error: 'One or more savings entries are missing a valid ID.' };
    }
    if (seenSavingsIds.has(id)) {
      return { valid: false, error: `Duplicate savings entry ID detected in backup: ${id}` };
    }
    seenSavingsIds.add(id);

    if (
      !goalId ||
      (rec.type !== 'deposit' && rec.type !== 'withdrawal') ||
      !Number.isFinite(amt) ||
      amt <= 0 ||
      !isValidCanonicalISODate(rec.date) ||
      !isSupportedCurrency(rec.currency)
    ) {
      return {
        valid: false,
        error: `Savings record "${id}" has invalid goalId, type, amount, date, or currency.`,
      };
    }
    validSavingsEntries.push({ ...(rec as unknown as SavingsEntry), id, goalId, amount: amt });
  }

  // Fuel Logs (strict validation)
  if (typeof obj.fuelLogs !== 'undefined' && !Array.isArray(obj.fuelLogs)) {
    return { valid: false, error: 'Invalid backup: fuelLogs field must be a list.' };
  }
  const seenFuelIds = new Set<string>();
  const validFuelLogs: FuelLog[] = [];
  for (const f of (obj.fuelLogs as unknown[] | undefined) ?? []) {
    if (!f || typeof f !== 'object' || Array.isArray(f)) {
      return { valid: false, error: 'Invalid fuel log record detected in backup.' };
    }
    const rec = f as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const pricePerUnit = Number(rec.pricePerUnit);
    const units = Number(rec.units);
    const totalCost = Number(rec.totalCost);
    if (!id) {
      return { valid: false, error: 'One or more fuel logs are missing a valid ID.' };
    }
    if (seenFuelIds.has(id)) {
      return { valid: false, error: `Duplicate fuel log ID detected in backup: ${id}` };
    }
    seenFuelIds.add(id);

    if (
      !isValidCanonicalISODate(rec.date) ||
      !isSupportedCurrency(rec.currency) ||
      (rec.unit !== 'litre' && rec.unit !== 'gallon') ||
      !Number.isFinite(pricePerUnit) ||
      pricePerUnit <= 0 ||
      !Number.isFinite(units) ||
      units <= 0 ||
      !Number.isFinite(totalCost) ||
      totalCost <= 0
    ) {
      return {
        valid: false,
        error: `Fuel log "${id}" has invalid date, currency, unit, price, units, or total cost.`,
      };
    }
    if (rec.odometer !== undefined) {
      const odo = Number(rec.odometer);
      if (!Number.isFinite(odo) || odo < 0) {
        return { valid: false, error: `Fuel log "${id}" has an invalid odometer value.` };
      }
    }
    validFuelLogs.push({ ...(rec as unknown as FuelLog), id, pricePerUnit, units, totalCost });
  }

  // Gold History (strict validation)
  if (typeof obj.goldHistory !== 'undefined' && !Array.isArray(obj.goldHistory)) {
    return { valid: false, error: 'Invalid backup: goldHistory field must be a list.' };
  }
  const seenGoldIds = new Set<string>();
  const validGoldHistory: GoldHistoryItem[] = [];
  for (const g of (obj.goldHistory as unknown[] | undefined) ?? []) {
    if (!g || typeof g !== 'object' || Array.isArray(g)) {
      return { valid: false, error: 'Invalid gold history record detected in backup.' };
    }
    const rec = g as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const weightGrams = Number(rec.weightGrams);
    const ratePerGram = Number(rec.ratePerGram);
    const estimatedValue = Number(rec.estimatedValue);
    const karat = Number(rec.karat) as GoldKarat;
    if (!id) {
      return { valid: false, error: 'One or more gold history records are missing a valid ID.' };
    }
    if (seenGoldIds.has(id)) {
      return { valid: false, error: `Duplicate gold history ID detected in backup: ${id}` };
    }
    seenGoldIds.add(id);

    if (
      !isValidCanonicalISODate(rec.date) ||
      !isSupportedCurrency(rec.currency) ||
      (rec.mode !== 'buy' && rec.mode !== 'sell') ||
      !VALID_KARATS.has(karat) ||
      !Number.isFinite(weightGrams) ||
      weightGrams <= 0 ||
      !Number.isFinite(ratePerGram) ||
      ratePerGram <= 0 ||
      !Number.isFinite(estimatedValue) ||
      estimatedValue < 0
    ) {
      return {
        valid: false,
        error: `Gold history record "${id}" has invalid date, currency, mode, karat, weight, rate, or value.`,
      };
    }
    validGoldHistory.push({
      ...(rec as unknown as GoldHistoryItem),
      id,
      karat,
      weightGrams,
      ratePerGram,
      estimatedValue,
    });
  }

  // Business Entries & Loans (shared strict validators)
  const bizEntriesCheck =
    obj.businessEntries === undefined
      ? { valid: true, normalized: [] as BusinessEntry[] }
      : validateBusinessEntriesArray(obj.businessEntries);
  if (!bizEntriesCheck.valid || !bizEntriesCheck.normalized) {
    return { valid: false, error: bizEntriesCheck.error };
  }

  const bizLoansCheck =
    obj.businessLoans === undefined
      ? { valid: true, normalized: [] as BusinessLoan[] }
      : validateBusinessLoansArray(obj.businessLoans);
  if (!bizLoansCheck.valid || !bizLoansCheck.normalized) {
    return { valid: false, error: bizLoansCheck.error };
  }

  // Saving Maps (optional for backward compatibility with older backups)
  const hasSavingMaps = obj.savingMaps !== undefined;
  let validSavingMaps: SavingMap[] | undefined;
  if (hasSavingMaps) {
    const mapsCheck = validateSavingMapsArray(obj.savingMaps);
    if (!mapsCheck.valid || !mapsCheck.normalized) {
      return { valid: false, error: mapsCheck.error };
    }
    validSavingMaps = mapsCheck.normalized;
  }

  return {
    valid: true,
    hasSavingMaps,
    normalized: {
      app: 'apna-hisab-plus',
      version,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      settings:
        obj.settings && typeof obj.settings === 'object'
          ? { ...DEFAULT_SETTINGS, ...(obj.settings as Partial<AppSettings>) }
          : DEFAULT_SETTINGS,
      profile:
        obj.profile && typeof obj.profile === 'object'
          ? { ...DEFAULT_PROFILE, ...(obj.profile as Partial<UserProfile>), googleSignedIn: false }
          : DEFAULT_PROFILE,
      businessProfile:
        obj.businessProfile && typeof obj.businessProfile === 'object'
          ? { ...DEFAULT_BUSINESS_PROFILE, ...(obj.businessProfile as Partial<BusinessProfile>) }
          : DEFAULT_BUSINESS_PROFILE,
      educationProfile:
        obj.educationProfile && typeof obj.educationProfile === 'object'
          ? { ...DEFAULT_EDUCATION_PROFILE, ...(obj.educationProfile as Partial<EducationProfile>) }
          : DEFAULT_EDUCATION_PROFILE,
      transactions: validTransactions,
      goals: validGoals,
      savingsEntries: validSavingsEntries,
      fuelLogs: validFuelLogs,
      goldHistory: validGoldHistory,
      businessEntries: bizEntriesCheck.normalized,
      businessLoans: bizLoansCheck.normalized,
      ...(hasSavingMaps ? { savingMaps: validSavingMaps } : {}),
    },
    stats: {
      transactions: validTransactions.length,
      goals: validGoals.length,
      savingsEntries: validSavingsEntries.length,
      businessEntries: bizEntriesCheck.normalized.length,
      businessLoans: bizLoansCheck.normalized.length,
      fuelLogs: validFuelLogs.length,
      goldHistory: validGoldHistory.length,
      savingMaps: validSavingMaps?.length ?? 0,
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

  async importBusinessBackup(rawPayload: unknown): Promise<void> {
    const check = validateBusinessBackupPayload(rawPayload);
    if (!check.valid || !check.normalized) {
      throw new Error(check.error || 'Invalid business backup file.');
    }
    const n = check.normalized;
    const writes: Array<{ key: string; value: string }> = [
      { key: STORAGE_KEYS.businessEntries, value: JSON.stringify(n.entries) },
      { key: STORAGE_KEYS.businessLoans, value: JSON.stringify(n.loans) },
      { key: STORAGE_KEYS.businessProfile, value: JSON.stringify(n.businessProfile) },
    ];
    writeKeysWithRollback(writes, 'restoring business backup');
  },

  async exportBackup(settings: AppSettings): Promise<FullBackupPayload> {
    const data = await loadAllData();
    const savingMaps = loadSavingMaps();
    return {
      app: 'apna-hisab-plus',
      version: 4,
      exportedAt: new Date().toISOString(),
      settings,
      ...data,
      savingMaps,
    };
  },

  /**
   * Validates the entire backup and serializes every replacement payload BEFORE
   * touching LocalStorage, then writes using snapshot-and-rollback.
   * Preserves existing My Maps when importing older backups that omit `savingMaps`.
   */
  async importBackup(rawPayload: unknown): Promise<NonNullable<BackupValidationResult['stats']>> {
    const check = validateBackupPayload(rawPayload);
    if (!check.valid || !check.normalized || !check.stats) {
      throw new Error(check.error || 'Invalid backup file format.');
    }
    const n = check.normalized;

    // Prepare every serialized value completely before touching LocalStorage
    const writes: Array<{ key: string; value: string }> = [
      { key: STORAGE_KEYS.transactions, value: JSON.stringify(n.transactions) },
      { key: STORAGE_KEYS.goals, value: JSON.stringify(n.goals) },
      { key: STORAGE_KEYS.savingsEntries, value: JSON.stringify(n.savingsEntries ?? []) },
      { key: STORAGE_KEYS.fuelLogs, value: JSON.stringify(n.fuelLogs) },
      { key: STORAGE_KEYS.goldHistory, value: JSON.stringify(n.goldHistory) },
      { key: STORAGE_KEYS.businessEntries, value: JSON.stringify(n.businessEntries) },
      { key: STORAGE_KEYS.businessLoans, value: JSON.stringify(n.businessLoans) },
      { key: STORAGE_KEYS.profile, value: JSON.stringify(n.profile) },
      { key: STORAGE_KEYS.businessProfile, value: JSON.stringify(n.businessProfile) },
      { key: STORAGE_KEYS.educationProfile, value: JSON.stringify(n.educationProfile) },
      { key: SETTINGS_KEY, value: JSON.stringify(n.settings) },
    ];
    if (check.hasSavingMaps) {
      writes.push({ key: SAVING_MAPS_STORAGE_KEY, value: JSON.stringify(n.savingMaps ?? []) });
    }

    writeKeysWithRollback(writes, 'restoring full backup');
    return check.stats;
  },

  async wipeAllData(): Promise<void> {
    if (typeof localStorage === 'undefined') {
      throw new Error('LocalStorage is not available in this browser.');
    }
    const keysToRemove = [
      ...Object.values(STORAGE_KEYS),
      SETTINGS_KEY,
      SAVING_MAPS_STORAGE_KEY,
    ];
    const failedKeys: string[] = [];
    for (const k of keysToRemove) {
      try {
        localStorage.removeItem(k);
      } catch {
        failedKeys.push(k);
      }
    }
    if (failedKeys.length > 0) {
      throw new Error(`Could not remove all local storage keys: ${failedKeys.join(', ')}`);
    }
  },
};
