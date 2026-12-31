export type Language = 'ur' | 'en' | 'ar' | 'hi' | 'bn' | 'tr' | 'id' | 'ms' | 'fr' | 'es';
export type Country = 'PK' | 'US' | 'SA' | 'GB' | 'IN' | 'AE' | 'TR' | 'ID' | 'MY' | 'BD' | 'FR' | 'ES';
export type Currency =
  | 'PKR'
  | 'USD'
  | 'SAR'
  | 'GBP'
  | 'INR'
  | 'AED'
  | 'TRY'
  | 'IDR'
  | 'MYR'
  | 'BDT'
  | 'EUR'
  | 'KWD';
export type GoldUnit = 'tola' | 'masha' | 'ratti' | '10g' | 'gram' | 'troy_oz';
export type GoldKarat = 24 | 22 | 21 | 18 | 14 | 9;

export type RouteId =
  | 'home'
  | 'map'
  | 'business'
  | 'business_earning'
  | 'business_expense'
  | 'business_profit'
  | 'business_loan_given'
  | 'business_loan_taken'
  | 'business_cash'
  | 'insights'
  | 'insights_weekly'
  | 'insights_top_category'
  | 'insights_most_used_tool'
  | 'insights_budget_health'
  | 'insights_savings_progress'
  | 'insights_income_expense'
  | 'insights_category_breakdown'
  | 'history'
  | 'profile'
  | 'profile_account'
  | 'profile_backup'
  | 'profile_create_account'
  | 'profile_sign_in'
  | 'profile_cloud_backup'
  | 'profile_app_info'
  | 'profile_rate_app'
  | 'profile_privacy'
  | 'profile_about'
  | 'profile_contact'
  | 'profile_share_rates'
  | 'profile_whatsapp'
  | 'profile_intro'
  | 'gold'
  | 'petrol'
  | 'dollar'
  | 'currency_exchange'
  | 'diesel'
  | 'hajj_zakat'
  | 'hajj'
  | 'education'
  | 'savings'
  | 'home_hisab'
  | 'goal_detail'
  | 'my_maps'
  | 'daily_rashan'
  | 'rates_folder'
  | 'hajj_umrah_folder'
  | 'saving_folder';

export type HomeHisabPeriod = 'all' | 'daily' | 'weekly' | 'monthly';

export type BusinessSubPage =
  | 'hub'
  | 'earning'
  | 'expense'
  | 'profit'
  | 'loan_given'
  | 'loan_taken'
  | 'cash';

export type InsightsSection =
  | 'overview'
  | 'weekly'
  | 'top_category'
  | 'most_used_tool'
  | 'budget_health'
  | 'savings_progress'
  | 'income_expense'
  | 'category_breakdown';

export type ProfileSubPage =
  | 'main'
  | 'account'
  | 'backup'
  | 'create_account'
  | 'sign_in'
  | 'cloud_backup'
  | 'app_info'
  | 'rate_app'
  | 'about'
  | 'privacy'
  | 'contact'
  | 'whatsapp'
  | 'rate_sharing';

export type TransactionType =
  | 'income'
  | 'expense'
  | 'savings'
  | 'business_sale'
  | 'business_purchase'
  | 'business_income'
  | 'business_expense';

export type ToolCategory =
  | 'general'
  | 'gold'
  | 'petrol'
  | 'dollar'
  | 'business'
  | 'hajj'
  | 'education';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  tool: ToolCategory;
  date: string; // YYYY-MM-DD
  description: string;
  notes?: string;
  customerName?: string;
  paymentStatus?: 'cash' | 'credit';
  currency: Currency;
  createdAt: number;
  updatedAt?: number;
}

export type SavingsEntryType = 'deposit' | 'withdrawal';

export interface SavingsEntry {
  id: string;
  goalId: string;
  type: SavingsEntryType;
  amount: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24h local)
  note?: string;
  currency: Currency;
  createdAt: number;
  updatedAt?: number;
}

export interface SavingsGoal {
  id: string; // 'saving_money' | 'hajj' | 'umrah' | 'education' | 'gold' | 'petrol' | 'dollar' | 'business_goal' | 'custom_...'
  titleEn: string;
  titleUr: string;
  targetAmount: number;
  monthlyTarget?: number; // optional user-configured monthly savings target
  targetDate?: string; // YYYY-MM-DD
  initialSaved: number; // optional baseline entered before app usage
  currency: Currency;
  targetMonths?: number;
  isCustom?: boolean;
  updatedAt: number;
}

export interface FuelLog {
  id: string;
  date: string;
  city: string;
  country: Country;
  pricePerUnit: number;
  unit: 'litre' | 'gallon';
  units: number;
  totalCost: number;
  currency: Currency;
  odometer?: number;
  notes?: string;
  createdAt: number;
}

export interface GoldHistoryItem {
  id: string;
  date: string;
  mode: 'buy' | 'sell';
  karat: GoldKarat;
  weightGrams: number;
  weightLabel: string;
  ratePerGram: number;
  estimatedValue: number;
  currency: Currency;
  rateSourceLabel: string;
  city: string;
  createdAt: number;
}

export interface EducationProfile {
  studentName: string;
  institution: string;
  savingsTarget: number;
  currency: Currency;
  updatedAt: number;
}

export interface BusinessProfile {
  shopName: string;
  ownerName: string;
  address: string;
  openingCash?: number;
  updatedAt: number;
}

export type BusinessPeriod = 'all' | 'daily' | 'weekly' | 'monthly';
export type BusinessPaymentMethod = 'cash' | 'bank' | 'jazzcash' | 'easypaisa' | 'other';

export interface BusinessEntry {
  id: string;
  kind: 'earning' | 'expense';
  amount: number;
  date: string; // YYYY-MM-DD
  category?: string;
  customerName?: string;
  description: string;
  paymentMethod: BusinessPaymentMethod;
  currency: Currency;
  createdAt: number;
  updatedAt?: number;
}

export interface BusinessLoanRepayment {
  id: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
  paymentMethod: BusinessPaymentMethod;
  createdAt: number;
}

export interface BusinessLoan {
  id: string;
  direction: 'given' | 'taken';
  partyName: string;
  phone?: string;
  principalAmount: number;
  date: string; // YYYY-MM-DD
  dueDate?: string;
  description: string;
  currency: Currency;
  repayments: BusinessLoanRepayment[];
  createdAt: number;
  updatedAt?: number;
}

export interface BusinessBackupPayload {
  app: 'apna-hisab-plus-business';
  version: number;
  exportedAt: string;
  businessProfile: BusinessProfile;
  entries: BusinessEntry[];
  loans: BusinessLoan[];
}

export interface UserProfile {
  name: string;
  email: string;
  avatarDataUrl: string;
  phone: string;
  googleSignedIn?: boolean;
  contactEmail?: string;
  updatedAt: number;
}

export interface AppSettings {
  language: Language;
  country: Country;
  city: string;
  currency: Currency;
  hideBalances: boolean;
  goldRateCity: string;
  preferredGoldUnit?: GoldUnit;
  countryDetected?: boolean;
  manualLanguageSelected?: boolean;
  manualCountrySelected?: boolean;
}

export interface RateEntry<T = number> {
  value: T;
  fetchedAt: number; // epoch ms
  sourceUpdatedAt?: string;
  sourceName: string;
  sourceUrl?: string;
  isLive: boolean;
  isManual: boolean;
  isStale?: boolean;
  disclaimer?: string;
  sourceClassification?: string;
  dataStatus?: string;
  notificationId?: string;
  unavailableReason?: string;
}

export type PriceAssetKey =
  | 'gold_pkr_tola'
  | 'gold_usd_gram'
  | 'petrol_pkr'
  | 'diesel_pkr'
  | 'usd_pkr';

export interface PriceHistoryRecord {
  id: string; // `${asset}:${date}` prevents duplicate daily entries
  asset: PriceAssetKey;
  date: string; // YYYY-MM-DD
  price: number;
  sourceName: string;
  sourceUrl?: string;
  notificationId?: string;
  fetchedAt: number;
  isLive: boolean;
}

export interface DieselCheckMeta {
  lastVerifiedAt: number;
  lastAttemptAt: number;
  lastAttemptFailed?: boolean;
  discrepancy: string | null;
  ograDownloadId?: string;
  ograPdfUrl?: string;
  mirrorMatched?: boolean;
  primarySummary?: string;
  mirrorSummary?: string;
}

export interface RatesState {
  usdToPkr: RateEntry<number> | null;
  usdOpenMarketBuy?: RateEntry<number> | null;
  usdOpenMarketSell?: RateEntry<number> | null;
  fxRatesByCode: Record<string, number>;
  fxMeta: RateEntry<number> | null;
  fxMidMarketMeta?: RateEntry<number> | null;
  goldSpotUsdPerOz: RateEntry<number> | null;
  goldSarafa24kPkrPerTola?: RateEntry<number> | null;
  goldSarafa22kPkrPerTola?: RateEntry<number> | null;
  goldKarachiBoard24kPerTola?: RateEntry<number> | null;
  petrolPkr: RateEntry<number> | null;
  dieselPkr: RateEntry<number> | null;
  dieselCheck?: DieselCheckMeta | null;
  manualGold24kPerTolaPkr: RateEntry<number> | null;
  manualGold24kPerGramUsd: RateEntry<number> | null;
  manualPetrolByCity: Record<string, RateEntry<number>>;
  loading: boolean;
  error: string | null;
}

export interface BackupPayload {
  app: 'apna-hisab-plus';
  version: number;
  exportedAt: string;
  settings: AppSettings;
  profile: UserProfile;
  businessProfile: BusinessProfile;
  educationProfile: EducationProfile;
  transactions: Transaction[];
  goals: SavingsGoal[];
  savingsEntries?: SavingsEntry[];
  fuelLogs: FuelLog[];
  goldHistory: GoldHistoryItem[];
}

export const CITIES_BY_COUNTRY: Record<Country, { id: string; en: string; ur: string }[]> = {
  PK: [
    { id: 'Karachi', en: 'Karachi', ur: 'کراچی' },
    { id: 'Lahore', en: 'Lahore', ur: 'لاہور' },
    { id: 'Islamabad', en: 'Islamabad', ur: 'اسلام آباد' },
    { id: 'Rawalpindi', en: 'Rawalpindi', ur: 'راولپنڈی' },
    { id: 'Peshawar', en: 'Peshawar', ur: 'پشاور' },
    { id: 'Quetta', en: 'Quetta', ur: 'کوئٹہ' },
    { id: 'Multan', en: 'Multan', ur: 'ملتان' },
  ],
  US: [
    { id: 'New York', en: 'New York', ur: 'نیویارک' },
    { id: 'Los Angeles', en: 'Los Angeles', ur: 'لاس اینجلس' },
    { id: 'Chicago', en: 'Chicago', ur: 'شکاگو' },
    { id: 'Houston', en: 'Houston', ur: 'ہیوسٹن' },
    { id: 'Dallas', en: 'Dallas', ur: 'ڈیلاس' },
  ],
  SA: [
    { id: 'Riyadh', en: 'Riyadh', ur: 'ریاض' },
    { id: 'Jeddah', en: 'Jeddah', ur: 'جدہ' },
    { id: 'Makkah', en: 'Makkah', ur: 'مکہ مکرمہ' },
    { id: 'Madinah', en: 'Madinah', ur: 'مدینہ منورہ' },
    { id: 'Dammam', en: 'Dammam', ur: 'دمام' },
  ],
  GB: [
    { id: 'London', en: 'London', ur: 'لندن' },
    { id: 'Birmingham', en: 'Birmingham', ur: 'برمنگھم' },
    { id: 'Manchester', en: 'Manchester', ur: 'مانچسٹر' },
    { id: 'Leeds', en: 'Leeds', ur: 'لیڈز' },
  ],
  IN: [
    { id: 'Mumbai', en: 'Mumbai', ur: 'ممبئی' },
    { id: 'Delhi', en: 'Delhi', ur: 'دہلی' },
    { id: 'Bengaluru', en: 'Bengaluru', ur: 'بنگلورو' },
    { id: 'Hyderabad', en: 'Hyderabad', ur: 'حیدرآباد' },
    { id: 'Kolkata', en: 'Kolkata', ur: 'کولکتہ' },
  ],
  AE: [
    { id: 'Dubai', en: 'Dubai', ur: 'دبئی' },
    { id: 'Abu Dhabi', en: 'Abu Dhabi', ur: 'ابوظہبی' },
    { id: 'Sharjah', en: 'Sharjah', ur: 'شارجہ' },
  ],
  TR: [
    { id: 'Istanbul', en: 'Istanbul', ur: 'استنبول' },
    { id: 'Ankara', en: 'Ankara', ur: 'انقرہ' },
    { id: 'Izmir', en: 'Izmir', ur: 'ازمیر' },
  ],
  ID: [
    { id: 'Jakarta', en: 'Jakarta', ur: 'جکارتہ' },
    { id: 'Surabaya', en: 'Surabaya', ur: 'سورابایا' },
    { id: 'Bandung', en: 'Bandung', ur: 'باندونگ' },
  ],
  MY: [
    { id: 'Kuala Lumpur', en: 'Kuala Lumpur', ur: 'کوالالمپور' },
    { id: 'George Town', en: 'George Town', ur: 'جارج ٹاؤن' },
    { id: 'Johor Bahru', en: 'Johor Bahru', ur: 'جوہر بہرو' },
  ],
  BD: [
    { id: 'Dhaka', en: 'Dhaka', ur: 'ڈھاکہ' },
    { id: 'Chattogram', en: 'Chattogram', ur: 'چٹاگانگ' },
    { id: 'Sylhet', en: 'Sylhet', ur: 'سلہٹ' },
  ],
  FR: [
    { id: 'Paris', en: 'Paris', ur: 'پیرس' },
    { id: 'Lyon', en: 'Lyon', ur: 'لیون' },
    { id: 'Marseille', en: 'Marseille', ur: 'مارسیل' },
  ],
  ES: [
    { id: 'Madrid', en: 'Madrid', ur: 'میڈرڈ' },
    { id: 'Barcelona', en: 'Barcelona', ur: 'بارسلونا' },
    { id: 'Valencia', en: 'Valencia', ur: 'ویلنسیا' },
  ],
};
