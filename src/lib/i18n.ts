import type { Language } from '../types';

export interface LanguageOption {
  code: Language;
  label: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'ur', label: 'Urdu', nativeName: 'اردو', dir: 'rtl' },
  { code: 'en', label: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeName: 'العربية', dir: 'rtl' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr' },
  { code: 'bn', label: 'Bengali', nativeName: 'বাংলা', dir: 'ltr' },
  { code: 'tr', label: 'Turkish', nativeName: 'Türkçe', dir: 'ltr' },
  { code: 'id', label: 'Indonesian', nativeName: 'Bahasa Indonesia', dir: 'ltr' },
  { code: 'ms', label: 'Malay', nativeName: 'Bahasa Melayu', dir: 'ltr' },
  { code: 'fr', label: 'French', nativeName: 'Français', dir: 'ltr' },
  { code: 'es', label: 'Spanish', nativeName: 'Español', dir: 'ltr' },
];

export function isRtlLanguage(lang: Language): boolean {
  return lang === 'ur' || lang === 'ar';
}

export interface Translations {
  appName: string;
  appNameUrdu: string;
  greetingMorning: string;
  greetingAfternoon: string;
  greetingEvening: string;
  rateBannerPk: string;
  rateBannerUs: string;
  availableBalance: string;
  totalSaved: string;
  totalSpent: string;
  cashInHand: string;
  addTransaction: string;
  history: string;
  showBalances: string;
  hideBalances: string;
  refreshRates: string;
  loading: string;
  cachedStaleWarning: string;
  manualRateBadge: string;
  liveRateBadge: string;
  unavailable: string;
  setRate: string;
  save: string;
  cancel: string;
  delete: string;
  edit: string;
  confirmDelete: string;
  exportCsv: string;
  exportBackup: string;
  importBackup: string;
  search: string;
  all: string;
  income: string;
  expense: string;
  savings: string;
  business: string;
  navHome: string;
  navMap: string;
  navBusiness: string;
  navInsights: string;
  navHistory: string;
  navProfile: string;
  toolsHeading: string;
  toolGold: string;
  toolPetrol: string;
  toolDollar: string;
  toolBusiness: string;
  toolHajj: string;
  toolEducation: string;
  toolGoldSub: string;
  toolPetrolSub: string;
  toolDollarSub: string;
  toolBusinessSub: string;
  toolHajjSub: string;
  toolEducationSub: string;
  country: string;
  city: string;
  language: string;
  currency: string;
  pakistan: string;
  unitedStates: string;
  english: string;
  urdu: string;
  source: string;
  lastUpdated: string;
  noTransactions: string;
  totalIncome: string;
  totalExpenses: string;
  netBalance: string;
  monthlySummary: string;
  thisMonth: string;
  allTime: string;
  filterByCategory: string;
  filterByDate: string;
  resetFilters: string;
  type: string;
  amount: string;
  category: string;
  date: string;
  description: string;
  notes: string;
  relatedTool: string;
  customerName: string;
  paymentMethod: string;
  cash: string;
  credit: string;
  goldTitle: string;
  goldBuy: string;
  goldSell: string;
  goldTola: string;
  goldMasha: string;
  goldRatti: string;
  goldGram: string;
  goldEstimatedValue: string;
  goldKarat: string;
  goldLocalOverride: string;
  goldLocalDisclaimer: string;
  goldSaveCalculation: string;
  goldSavedHistory: string;
  goldUseLiveSpot: string;
  petrolTitle: string;
  petrolPricePerLitre: string;
  petrolPricePerGallon: string;
  petrolCalcByAmount: string;
  petrolCalcByLitres: string;
  petrolLitres: string;
  petrolGallons: string;
  petrolTotalCost: string;
  petrolLogFillup: string;
  petrolSavingsCalc: string;
  petrolMonthlyBudget: string;
  petrolFuelHistory: string;
  petrolNoApiNote: string;
  dollarTitle: string;
  dollarUsdToPkr: string;
  dollarPkrToUsd: string;
  dollarExchangeRate: string;
  dollarEnterAmount: string;
  dollarConverted: string;
  dollarSaveManual: string;
  businessTitle: string;
  businessShopName: string;
  businessSale: string;
  businessPurchase: string;
  businessIncome: string;
  businessExpense: string;
  businessProfitLoss: string;
  businessCashBalance: string;
  businessCreditPending: string;
  businessRecords: string;
  hajjTitle: string;
  hajjTarget: string;
  umrahTarget: string;
  alreadySaved: string;
  remainingAmount: string;
  monthlySavingsPlan: string;
  monthsToGoal: string;
  requiredPerMonth: string;
  addSavingsEntry: string;
  educationTitle: string;
  studentName: string;
  institutionName: string;
  feeRecord: string;
  booksStationery: string;
  transport: string;
  otherEducation: string;
  educationSavingsTarget: string;
  remainingBudget: string;
  mapTitle: string;
  mapSubtitle: string;
  insightsTitle: string;
  insightsSubtitle: string;
  incomeVsExpense: string;
  savingsProgress: string;
  categoryBreakdown: string;
  profileTitle: string;
  myProfile: string;
  aboutUs: string;
  privacyPolicy: string;
  contactUs: string;
  whatsappShare: string;
  localDataNotice: string;
  noLoginTitle: string;
  noLoginNote: string;
  fullName: string;
  email: string;
  phone: string;
  back: string;
  // Global additions
  ratePetrolLabel: string;
  rateGoldLabel: string;
  rateDollarLabel: string;
  homeHisabTitle: string;
  savingMoneyTitle: string;
  disclaimerTitle: string;
  disclaimerText: string;
  localOnly: string;
  goldUnitLabel: string;
  detectedByIp: string;
  changeRegionHint: string;
  noLocalFuelApi: string;
  daily: string;
  weekly: string;
  monthly: string;
  addIncome: string;
  addExpense: string;
  remaining: string;
  savedTransactions: string;
  regionSettings: string;
  toolCrypto: string;
  toolCryptoSub: string;
  toolHajjZakat: string;
  toolHajjZakatSub: string;
  toolCurrencyExchange: string;
  toolCurrencyExchangeSub: string;
  homeTempNotice: string;
  sixGoalsTotalLabel: string;
}

const en: Translations = {
  appName: 'Apna Hisab Plus',
  appNameUrdu: 'اپنا حساب پلس',
  greetingMorning: 'Hi Good Morning',
  greetingAfternoon: 'Hi Good Afternoon',
  greetingEvening: 'Hi Good Evening',
  rateBannerPk: 'Today’s Market Rates',
  rateBannerUs: 'Today’s Reference Rates & Personal Ledger',
  availableBalance: 'Available Balance',
  totalSaved: 'Total Saved',
  totalSpent: 'Total Spent',
  cashInHand: 'Cash in Hand',
  addTransaction: 'Add Transaction',
  history: 'History',
  showBalances: 'Show balances',
  hideBalances: 'Hide balances',
  refreshRates: 'Refresh rates',
  loading: 'Updating...',
  cachedStaleWarning: 'Showing cached rate — live update failed',
  manualRateBadge: 'Manual Rate (Not Live)',
  liveRateBadge: 'Live Reference',
  unavailable: 'Unavailable',
  setRate: 'Set Rate',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  edit: 'Edit',
  confirmDelete: 'Are you sure you want to delete this record?',
  exportCsv: 'Export CSV',
  exportBackup: 'Export Backup (JSON)',
  importBackup: 'Import Backup (JSON)',
  search: 'Search',
  all: 'All',
  income: 'Income',
  expense: 'Expense',
  savings: 'Savings',
  business: 'Business',
  navHome: 'Home',
  navMap: 'Goals',
  navBusiness: 'Business',
  navInsights: 'Insights',
  navHistory: 'History',
  navProfile: 'Profile',
  toolsHeading: 'Main Tools',
  toolGold: 'Gold',
  toolPetrol: 'Petrol',
  toolDollar: 'Dollar',
  toolBusiness: 'Business',
  toolHajj: 'Hajj & Umrah',
  toolEducation: 'Education',
  toolGoldSub: '24K / 22K / 21K / 18K',
  toolPetrolSub: 'Fuel cost & logs',
  toolDollarSub: 'Live FX converter',
  toolBusinessSub: 'Sales, cash & P&L',
  toolHajjSub: 'Savings targets',
  toolEducationSub: 'Fees & student budget',
  country: 'Country',
  city: 'City',
  language: 'Language',
  currency: 'Currency',
  pakistan: 'Pakistan',
  unitedStates: 'United States',
  english: 'English',
  urdu: 'Urdu (اردو)',
  source: 'Source',
  lastUpdated: 'Updated',
  noTransactions: 'No transactions recorded yet.',
  totalIncome: 'Total Income',
  totalExpenses: 'Total Expenses',
  netBalance: 'Net Balance',
  monthlySummary: 'Monthly Summary',
  thisMonth: 'This Month',
  allTime: 'All Time',
  filterByCategory: 'Category',
  filterByDate: 'Month',
  resetFilters: 'Reset',
  type: 'Transaction Type',
  amount: 'Amount',
  category: 'Category',
  date: 'Date',
  description: 'Description',
  notes: 'Notes (optional)',
  relatedTool: 'Related Tool',
  customerName: 'Customer / Party (optional)',
  paymentMethod: 'Payment Method',
  cash: 'Cash',
  credit: 'Credit',
  goldTitle: 'Gold Calculator',
  goldBuy: 'Buy Estimate',
  goldSell: 'Sell Estimate',
  goldTola: 'Tola',
  goldMasha: 'Masha',
  goldRatti: 'Ratti',
  goldGram: 'Grams',
  goldEstimatedValue: 'Estimated Value',
  goldKarat: 'Purity (Karat)',
  goldLocalOverride: 'Local Market Rate',
  goldLocalDisclaimer:
    'International spot-derived estimate — NOT a verified local jewellery market quote. Local rates may differ.',
  goldSaveCalculation: 'Save Calculation',
  goldSavedHistory: 'Saved Gold Calculations',
  goldUseLiveSpot: 'Use Live Spot Reference',
  petrolTitle: 'Petrol Calculator',
  petrolPricePerLitre: 'Price per Litre',
  petrolPricePerGallon: 'Price per Gallon',
  petrolCalcByAmount: 'Amount to Fuel',
  petrolCalcByLitres: 'Fuel to Cost',
  petrolLitres: 'Litres',
  petrolGallons: 'Gallons',
  petrolTotalCost: 'Total Cost',
  petrolLogFillup: 'Save Fuel Expense',
  petrolSavingsCalc: 'Fuel Savings Estimator',
  petrolMonthlyBudget: 'Monthly Fuel Spend',
  petrolFuelHistory: 'Fuel History',
  petrolNoApiNote: 'Live official fuel API is available for Pakistan (OGRA). Local pump prices for this country are not invented.',
  dollarTitle: 'Dollar Converter',
  dollarUsdToPkr: 'USD to Local',
  dollarPkrToUsd: 'Local to USD',
  dollarExchangeRate: 'Exchange Rate',
  dollarEnterAmount: 'Enter Amount',
  dollarConverted: 'Converted Amount',
  dollarSaveManual: 'Save Rate',
  businessTitle: 'Business Ledger',
  businessShopName: 'Shop / Business Name',
  businessSale: 'Sale',
  businessPurchase: 'Purchase',
  businessIncome: 'Other Income',
  businessExpense: 'Expense',
  businessProfitLoss: 'Profit & Loss',
  businessCashBalance: 'Cash in Hand',
  businessCreditPending: 'Credit Entries',
  businessRecords: 'Business Records',
  hajjTitle: 'Hajj & Umrah Savings',
  hajjTarget: 'Hajj Savings Target',
  umrahTarget: 'Umrah Savings Target',
  alreadySaved: 'Saved so far',
  remainingAmount: 'Remaining',
  monthlySavingsPlan: 'Monthly Savings Calculator',
  monthsToGoal: 'Target Months',
  requiredPerMonth: 'Save per month',
  addSavingsEntry: 'Add Savings',
  educationTitle: 'Education Tracker',
  studentName: 'Student Name',
  institutionName: 'School / College / University',
  feeRecord: 'Tuition & Fees',
  booksStationery: 'Books & Stationery',
  transport: 'Transport',
  otherEducation: 'Other Education',
  educationSavingsTarget: 'Education Savings Target',
  remainingBudget: 'Remaining Budget',
  mapTitle: 'Goals & Categories Map',
  mapSubtitle: 'Track progress across household savings, gold, pilgrimage, education, and business accounts.',
  insightsTitle: 'Financial Insights',
  insightsSubtitle: 'Monthly overview, income vs expenses, savings progress, and business profit & loss.',
  incomeVsExpense: 'Income vs Expenses',
  savingsProgress: 'Savings Goals Progress',
  categoryBreakdown: 'Expense Breakdown',
  profileTitle: 'Profile & Settings',
  myProfile: 'My Profile',
  aboutUs: 'About Us',
  privacyPolicy: 'Privacy Policy',
  contactUs: 'Contact Us',
  whatsappShare: 'Share Summary on WhatsApp',
  localDataNotice:
    'All financial records are stored locally in this browser (LocalStorage). No login, Firebase, or cloud database is used. Clearing browser data or uninstalling this browser may permanently delete your records — export JSON backups regularly.',
  noLoginTitle: 'No Login Required — Local Device Only',
  noLoginNote:
    'Apna Hisab Plus opens directly without accounts, passwords, or cloud sync. Your financial records stay privately inside this browser.',
  fullName: 'Full Name',
  email: 'Email',
  phone: 'Phone (optional)',
  back: 'Back',
  ratePetrolLabel: 'Petrol',
  rateGoldLabel: 'Gold',
  rateDollarLabel: 'Dollar',
  homeHisabTitle: 'Home Hisab',
  savingMoneyTitle: 'Saving Money',
  disclaimerTitle: 'Disclaimer',
  disclaimerText:
    'Disclaimer: Financial calculations, currency rates, gold prices, and fuel prices shown on Apna Hisab Plus are provided for informational purposes only and may differ from official market rates. Please verify important financial decisions with local banks, markets, or official sources.',
  localOnly: 'LocalStorage Only',
  goldUnitLabel: 'Gold Weight Unit',
  detectedByIp: 'Detected automatically by IP (no GPS required)',
  changeRegionHint: 'You can manually change country, language, currency, or gold units anytime.',
  noLocalFuelApi: 'No free official fuel API for this country',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  addIncome: 'Add Income',
  addExpense: 'Add Expense',
  remaining: 'Remaining',
  savedTransactions: 'Saved Transactions',
  regionSettings: 'Country, Language & Currency',
  toolCrypto: 'Crypto / USDT',
  toolCryptoSub: 'BTC, ETH, USDT live',
  toolHajjZakat: 'Hajj wa Zakat',
  toolHajjZakatSub: 'Zakat, Fitrana, Qurbani',
  toolCurrencyExchange: 'Currency Exchange',
  toolCurrencyExchangeSub: '8-currency converter',
  homeTempNotice: 'Home tools show live rates & temporary calculations only — they never change your Goals or saved balances.',
  sixGoalsTotalLabel: 'Total Saved (6 Goals)',
};

const ur: Translations = {
  ...en,
  greetingMorning: 'السلام علیکم! صبح بخیر',
  greetingAfternoon: 'السلام علیکم! دوپہر بخیر',
  greetingEvening: 'السلام علیکم! شام بخیر',
  rateBannerPk: 'آج کے مارکیٹ ریٹس',
  rateBannerUs: 'آج کے ریفرنس ریٹس اور ذاتی حساب',
  availableBalance: 'موجودہ بیلنس',
  totalSaved: 'کل بچت',
  totalSpent: 'کل خرچ',
  cashInHand: 'ہاتھ میں نقد',
  addTransaction: 'نیا اندراج',
  history: 'ہسٹری',
  showBalances: 'بیلنس دکھائیں',
  hideBalances: 'بیلنس چھپائیں',
  refreshRates: 'ریٹ تازہ کریں',
  loading: 'اپڈیٹ ہو رہا ہے...',
  cachedStaleWarning: 'پرانا محفوظ ریٹ دکھایا جا رہا ہے — لائیو اپڈیٹ ناکام',
  manualRateBadge: 'دستی ریٹ',
  liveRateBadge: 'لائیو ریفرنس',
  unavailable: 'دستیاب نہیں',
  setRate: 'ریٹ درج کریں',
  save: 'محفوظ کریں',
  cancel: 'منسوخ کریں',
  delete: 'حذف کریں',
  edit: 'ترمیم کریں',
  confirmDelete: 'کیا آپ واقعی یہ ریکارڈ حذف کرنا چاہتے ہیں؟',
  exportCsv: 'CSV ڈاؤن لوڈ',
  exportBackup: 'بیک اپ محفوظ کریں (JSON)',
  importBackup: 'بیک اپ بحال کریں (JSON)',
  search: 'تلاش کریں',
  all: 'سب',
  income: 'آمدنی',
  expense: 'خرچ',
  savings: 'بچت',
  business: 'کاروبار',
  navHome: 'ہوم',
  navMap: 'اہداف',
  navBusiness: 'کاروبار',
  navInsights: 'تجزیہ',
  navHistory: 'ہسٹری',
  navProfile: 'پروفائل',
  toolsHeading: 'اہم ٹولز',
  toolGold: 'سونا',
  toolPetrol: 'پیٹرول',
  toolDollar: 'ڈالر',
  toolBusiness: 'کاروبار',
  toolHajj: 'حج اور عمرہ',
  toolEducation: 'تعلیم',
  toolGoldSub: '24K / 22K / 21K / 18K',
  toolPetrolSub: 'ایندھن حساب اور لاگز',
  toolDollarSub: 'لائیو کرنسی تبادلہ',
  toolBusinessSub: 'سیلز، نقد اور نفع نقصان',
  toolHajjSub: 'بچت کے اہداف',
  toolEducationSub: 'فیس اور تعلیمی بجٹ',
  country: 'ملک',
  city: 'شہر',
  language: 'زبان',
  currency: 'کرنسی',
  pakistan: 'پاکستان',
  unitedStates: 'امریکہ',
  english: 'English',
  urdu: 'اردو',
  source: 'ذریعہ',
  lastUpdated: 'آخری اپڈیٹ',
  noTransactions: 'ابھی کوئی اندراج موجود نہیں ہے۔',
  totalIncome: 'کل آمدنی',
  totalExpenses: 'کل اخراجات',
  netBalance: 'خالص بیلنس',
  monthlySummary: 'ماہانہ خلاصہ',
  thisMonth: 'اس ماہ',
  allTime: 'مکمل وقت',
  filterByCategory: 'کیٹیگری',
  filterByDate: 'مہینہ',
  resetFilters: 'صاف کریں',
  type: 'اندراج کی قسم',
  amount: 'رقم',
  category: 'کیٹیگری',
  date: 'تاریخ',
  description: 'تفصیل',
  notes: 'نوٹس (اختیاری)',
  relatedTool: 'متعلقہ ٹول',
  customerName: 'گاہک / پارٹی (اختیاری)',
  paymentMethod: 'ادائیگی کا طریقہ',
  cash: 'نقد',
  credit: 'ادھار',
  goldTitle: 'سونا کیلکولیٹر',
  goldBuy: 'خریداری اندازہ',
  goldSell: 'فروخت اندازہ',
  goldTola: 'تولہ',
  goldMasha: 'ماشہ',
  goldRatti: 'رتی',
  goldGram: 'گرام',
  goldEstimatedValue: 'اندازاً مالیت',
  goldKarat: 'خالص پن (قیراط)',
  goldLocalDisclaimer:
    'عالمی اسپاٹ ریٹ سے اخذ کردہ تخمینہ — یہ تصدیق شدہ مقامی صرافہ ریٹ نہیں ہے، شہر اور میکنگ چارجز کا فرق ہو سکتا ہے۔',
  goldSaveCalculation: 'حساب محفوظ کریں',
  goldSavedHistory: 'محفوظ شدہ سونے کے حساب',
  goldUseLiveSpot: 'لائیو اسپاٹ ریفرنس استعمال کریں',
  petrolTitle: 'پیٹرول کیلکولیٹر',
  petrolPricePerLitre: 'فی لیٹر قیمت',
  petrolPricePerGallon: 'فی گیلن قیمت',
  petrolCalcByAmount: 'رقم سے لیٹر',
  petrolCalcByLitres: 'لیٹر سے رقم',
  petrolLitres: 'لیٹر',
  petrolGallons: 'گیلن',
  petrolTotalCost: 'کل لاگت',
  petrolLogFillup: 'پیٹرول خرچ محفوظ کریں',
  petrolSavingsCalc: 'ایندھن بچت اندازہ',
  petrolMonthlyBudget: 'ماہانہ پیٹرول خرچ',
  petrolFuelHistory: 'پیٹرول ہسٹری',
  petrolNoApiNote: 'سرکاری پیٹرول API صرف پاکستان (OGRA) کے لیے دستیاب ہے۔ دیگر ممالک کے لیے فرضی قیمتیں ظاہر نہیں کی جاتیں۔',
  dollarTitle: 'ڈالر کنورٹر',
  dollarUsdToPkr: 'ڈالر تا مقامی',
  dollarPkrToUsd: 'مقامی تا ڈالر',
  dollarExchangeRate: 'شرح مبادلہ',
  dollarEnterAmount: 'رقم درج کریں',
  dollarConverted: 'تبدیل شدہ رقم',
  businessTitle: 'کاروباری کھاتہ',
  businessShopName: 'دکان / کاروبار کا نام',
  businessSale: 'فروخت',
  businessPurchase: 'خریداری',
  businessIncome: 'دیگر آمدنی',
  businessExpense: 'کاروباری خرچ',
  businessProfitLoss: 'نفع و نقصان',
  businessCashBalance: 'ہاتھ میں نقد',
  businessCreditPending: 'ادھار اندراجات',
  businessRecords: 'کاروباری ریکارڈ',
  hajjTitle: 'حج اور عمرہ بچت',
  hajjTarget: 'حج کا ہدف',
  umrahTarget: 'عمرہ کا ہدف',
  alreadySaved: 'اب تک بچت',
  remainingAmount: 'باقی رقم',
  monthlySavingsPlan: 'ماہانہ بچت کیلکولیٹر',
  monthsToGoal: 'مطلوبہ مہینے',
  requiredPerMonth: 'ماہانہ بچت درکار',
  addSavingsEntry: 'بچت شامل کریں',
  educationTitle: 'تعلیم ٹریکر',
  studentName: 'طالب علم کا نام',
  institutionName: 'اسکول / کالج / یونیورسٹی',
  feeRecord: 'فیس ریکارڈ',
  booksStationery: 'کتابیں اور اسٹیشنری',
  transport: 'ٹرانسپورٹ',
  otherEducation: 'دیگر تعلیمی خرچ',
  educationSavingsTarget: 'تعلیمی بچت ہدف',
  remainingBudget: 'باقی بجٹ',
  mapTitle: 'مالی اہداف اور کیٹیگری نقشہ',
  mapSubtitle: 'سونا، حج، عمرہ، تعلیم اور کاروباری بچت کے تمام اہداف کا ایک جگہ جائزہ لیں۔',
  insightsTitle: 'مالی تجزیہ',
  insightsSubtitle: 'ماہانہ جائزہ، آمدنی بمقابلہ اخراجات، بچت کی پیش رفت اور کاروباری نفع نقصان۔',
  incomeVsExpense: 'آمدنی بمقابلہ اخراجات',
  savingsProgress: 'بچت کے اہداف کی پیش رفت',
  categoryBreakdown: 'اخراجات کی تقسیم',
  profileTitle: 'پروفائل اور ترتیبات',
  myProfile: 'میری پروفائل',
  aboutUs: 'ہمارے بارے میں',
  privacyPolicy: 'پرائیویسی پالیسی',
  contactUs: 'ہم سے رابطہ کریں',
  whatsappShare: 'واٹس ایپ پر حساب بھیجیں',
  localDataNotice:
    'آپ کا تمام مالی ڈیٹا صرف اسی براؤزر (LocalStorage) میں محفوظ ہوتا ہے۔ کوئی لاگ ان، فائر بیس یا کلاؤڈ ڈیٹا بیس استعمال نہیں ہوتا۔ براؤزر ڈیٹا صاف کرنے یا براؤزر ان انسٹال کرنے سے ریکارڈ مستقل طور پر حذف ہو سکتے ہیں — باقاعدگی سے JSON بیک اپ ڈاؤن لوڈ کریں۔',
  noLoginTitle: 'لاگ ان کے بغیر — صرف مقامی ڈیوائس',
  noLoginNote:
    'اپنا حساب پلس بغیر کسی اکاؤنٹ، پاس ورڈ یا کلاؤڈ سنک کے براہِ راست کھلتا ہے۔ آپ کا مالی ڈیٹا صرف اسی براؤزر میں محفوظ رہتا ہے۔',
  fullName: 'پورا نام',
  email: 'ای میل',
  phone: 'فون نمبر (اختیاری)',
  back: 'واپس',
  ratePetrolLabel: 'آج پیٹرول',
  rateGoldLabel: 'آج سونا',
  rateDollarLabel: 'آج ڈالر',
  homeHisabTitle: 'گھر کا حساب',
  savingMoneyTitle: 'بچت رقم',
  disclaimerTitle: 'انتباہ',
  disclaimerText:
    'انتباہ: اپنا حساب پلس پر دکھائے گئے مالی حسابات، کرنسی ریٹس، سونے کی قیمتیں اور پیٹرول کی قیمتیں صرف معلوماتی مقصد کے لیے ہیں اور سرکاری مارکیٹ ریٹس سے مختلف ہو سکتی ہیں۔ کسی بھی اہم مالی فیصلے سے پہلے مقامی بینکوں، مارکیٹوں یا سرکاری ذرائع سے تصدیق کریں۔',
  localOnly: 'صرف LocalStorage',
  goldUnitLabel: 'سونے کے وزن کی اکائی',
  detectedByIp: 'IP کے ذریعے خودکار شناخت (GPS کی ضرورت نہیں)',
  changeRegionHint: 'آپ کسی بھی وقت ملک، زبان، کرنسی یا سونے کی اکائی دستی طور پر تبدیل کر سکتے ہیں۔',
  noLocalFuelApi: 'اس ملک کے لیے مفت سرکاری پیٹرول API دستیاب نہیں',
  daily: 'روزانہ',
  weekly: 'ہفتہ وار',
  monthly: 'ماہانہ',
  addIncome: 'آمدنی شامل کریں',
  addExpense: 'خرچ شامل کریں',
  remaining: 'بقیہ رقم',
  savedTransactions: 'محفوظ لین دین',
  regionSettings: 'ملک، زبان اور کرنسی',
  toolCrypto: 'کرپٹو / USDT',
  toolCryptoSub: 'BTC / ETH / USDT ریٹ',
  toolHajjZakat: 'حج و زکوٰۃ',
  toolHajjZakatSub: 'زکوٰۃ، فطرانہ، قربانی',
  toolCurrencyExchange: 'کرنسی ایکسچینج',
  toolCurrencyExchangeSub: '8 کرنسیوں کا تبادلہ',
  homeTempNotice: 'ہوم ٹولز صرف لائیو ریٹس اور عارضی حسابات دکھاتے ہیں — یہ آپ کے اہداف یا بچت بیلنس کو تبدیل نہیں کرتے۔',
  sixGoalsTotalLabel: 'کل بچت (6 اہداف)',
};

const ar: Translations = {
  ...en,
  availableBalance: 'الرصيد المتاح',
  totalSaved: 'إجمالي المدخرات',
  totalSpent: 'إجمالي المصروفات',
  cashInHand: 'النقد المتوفر',
  addTransaction: 'إضافة عملية',
  history: 'السجل',
  showBalances: 'إظهار الرصيد',
  hideBalances: 'إخفاء الرصيد',
  refreshRates: 'تحديث الأسعار',
  loading: 'جاري التحديث...',
  unavailable: 'غير متاح',
  save: 'حفظ',
  cancel: 'إلغاء',
  delete: 'حذف',
  edit: 'تعديل',
  confirmDelete: 'هل أنت متأكد من حذف هذا السجل؟',
  all: 'الكل',
  income: 'الدخل',
  expense: 'المصروف',
  savings: 'المدخرات',
  business: 'الأعمال',
  navHome: 'الرئيسية',
  navMap: 'الأهداف',
  navBusiness: 'الأعمال',
  navInsights: 'التقارير',
  navHistory: 'السجل',
  navProfile: 'الملف',
  toolsHeading: 'الأدوات الرئيسية',
  toolGold: 'الذهب',
  toolPetrol: 'الوقود',
  toolDollar: 'الدولار',
  toolBusiness: 'الأعمال',
  toolHajj: 'الحج والعمرة',
  toolEducation: 'التعليم',
  toolGoldSub: '24K / 22K / 21K / 18K',
  toolPetrolSub: 'حساب وسجل الوقود',
  toolDollarSub: 'محول العملات المباشر',
  toolBusinessSub: 'المبيعات والنقد والأرباح',
  toolHajjSub: 'أهداف الادخار',
  toolEducationSub: 'الرسوم وميزانية التعليم',
  country: 'الدولة',
  city: 'المدينة',
  language: 'اللغة',
  currency: 'العملة',
  totalIncome: 'إجمالي الدخل',
  totalExpenses: 'إجمالي المصروفات',
  goldTitle: 'حاسبة الذهب',
  goldBuy: 'تقدير الشراء',
  goldSell: 'تقدير البيع',
  goldTola: 'تولة',
  goldMasha: 'ماشا',
  goldRatti: 'راتي',
  goldGram: 'جرام',
  goldEstimatedValue: 'القيمة التقديرية',
  goldKarat: 'العيار',
  goldSaveCalculation: 'حفظ الحساب',
  goldSavedHistory: 'حسابات الذهب المحفوظة',
  petrolTitle: 'حاسبة الوقود',
  dollarTitle: 'محول العملات',
  dollarUsdToPkr: 'دولار إلى محلي',
  dollarPkrToUsd: 'محلي إلى دولار',
  dollarEnterAmount: 'أدخل المبلغ',
  dollarConverted: 'المبلغ المحول',
  profileTitle: 'الملف الشخصي والإعدادات',
  myProfile: 'ملفي الشخصي',
  aboutUs: 'من نحن',
  privacyPolicy: 'سياسة الخصوصية',
  contactUs: 'اتصل بنا',
  whatsappShare: 'مشاركة الملخص عبر واتساب',
  back: 'رجوع',
  ratePetrolLabel: 'الوقود',
  rateGoldLabel: 'الذهب',
  rateDollarLabel: 'الدولار',
  homeHisabTitle: 'حساب المنزل',
  savingMoneyTitle: 'توفير المال',
  disclaimerTitle: 'تنبيه',
  disclaimerText:
    'تنبيه: الحسابات المالية وأسعار العملات وأسعار الذهب وأسعار الوقود المعروضة في اپنا حساب پلس هي لأغراض إعلامية فقط وقد تختلف عن أسعار السوق الرسمية. يرجى التحقق من القرارات المالية المهمة لدى البنوك المحلية أو الأسواق أو المصادر الرسمية.',
  localOnly: 'LocalStorage فقط',
  goldUnitLabel: 'وحدة وزن الذهب',
  detectedByIp: 'تم التحديد تلقائياً عبر IP (بدون GPS)',
  changeRegionHint: 'يمكنك تغيير الدولة واللغة والعملة ووحدة الذهب يدوياً في أي وقت.',
  noLocalFuelApi: 'لا يتوفر مصدر رسمي مجاني لأسعار الوقود لهذه الدولة',
  daily: 'يومي',
  weekly: 'أسبوعي',
  monthly: 'شهري',
  addIncome: 'إضافة دخل',
  addExpense: 'إضافة مصروف',
  remaining: 'المتبقي',
  savedTransactions: 'المعاملات المحفوظة',
  regionSettings: 'الدولة واللغة والعملة',
};

const hi: Translations = {
  ...en,
  availableBalance: 'उपलब्ध शेष',
  totalSaved: 'कुल बचत',
  totalSpent: 'कुल खर्च',
  cashInHand: 'नकद शेष',
  addTransaction: 'नया लेनदेन',
  history: 'इतिहास',
  refreshRates: 'रेट अपडेट करें',
  loading: 'अपडेट हो रहा है...',
  unavailable: 'उपलब्ध नहीं',
  save: 'सहेजें',
  cancel: 'रद्द करें',
  delete: 'हटाएं',
  edit: 'संपादित करें',
  all: 'सभी',
  income: 'आय',
  expense: 'खर्च',
  savings: 'बचत',
  business: 'व्यवसाय',
  navHome: 'होम',
  navMap: 'लक्ष्य',
  navBusiness: 'व्यवसाय',
  navInsights: 'विश्लेषण',
  navHistory: 'इतिहास',
  navProfile: 'प्रोफ़ाइल',
  toolsHeading: 'मुख्य टूल',
  toolGold: 'सोना',
  toolPetrol: 'पेट्रोल',
  toolDollar: 'डॉलर',
  toolBusiness: 'व्यवसाय',
  toolHajj: 'हज और उमरा',
  toolEducation: 'शिक्षा',
  country: 'देश',
  city: 'शहर',
  language: 'भाषा',
  currency: 'मुद्रा',
  goldTitle: 'गोल्ड कैलकुलेटर',
  goldTola: 'तोला',
  goldGram: 'ग्राम',
  petrolTitle: 'पेट्रोल कैलकुलेटर',
  dollarTitle: 'करेंसी कन्वर्टर',
  profileTitle: 'प्रोफ़ाइल और सेटिंग्स',
  aboutUs: 'हमारे बारे में',
  privacyPolicy: 'गोपनीयता नीति',
  contactUs: 'संपर्क करें',
  back: 'वापस',
  ratePetrolLabel: 'पेट्रोल',
  rateGoldLabel: 'सोना',
  rateDollarLabel: 'डॉलर',
  homeHisabTitle: 'घरेलू हिसाब',
  savingMoneyTitle: 'बचत योजना',
  disclaimerTitle: 'अस्वीकरण',
  disclaimerText:
    'अस्वीकरण: Apna Hisab Plus पर दिखाए गए वित्तीय गणनाएँ, मुद्रा दरें, सोने की कीमतें और ईंधन की कीमतें केवल जानकारी के उद्देश्य से हैं और आधिकारिक बाजार दरों से भिन्न हो सकती हैं। किसी भी महत्वपूर्ण वित्तीय निर्णय से पहले स्थानीय बैंकों, बाजारों या आधिकारिक स्रोतों से पुष्टि करें।',
  localOnly: 'केवल LocalStorage',
  goldUnitLabel: 'सोने के वजन की इकाई',
  detectedByIp: 'IP द्वारा स्वचालित रूप से पहचाना गया (GPS आवश्यक नहीं)',
  changeRegionHint: 'आप कभी भी देश, भाषा, मुद्रा या सोने की इकाई बदल सकते हैं।',
  noLocalFuelApi: 'इस देश के लिए निःशुल्क आधिकारिक पेट्रोल API उपलब्ध नहीं है',
  daily: 'दैनिक',
  weekly: 'साप्ताहिक',
  monthly: 'मासिक',
  addIncome: 'आय जोड़ें',
  addExpense: 'खर्च जोड़ें',
  remaining: 'शेष',
  savedTransactions: 'सहेजे गए लेनदेन',
  regionSettings: 'देश, भाषा और मुद्रा',
};

const bn: Translations = {
  ...en,
  availableBalance: 'উপলব্ধ ব্যালেন্স',
  totalSaved: 'মোট সঞ্চয়',
  totalSpent: 'মোট খরচ',
  cashInHand: 'নগদ টাকা',
  addTransaction: 'নতুন এন্ট্রি',
  history: 'ইতিহাস',
  refreshRates: 'রেট রিফ্রেশ করুন',
  loading: 'আপডেট হচ্ছে...',
  unavailable: 'অনুপলব্ধ',
  save: 'সংরক্ষণ করুন',
  cancel: 'বাতিল করুন',
  delete: 'মুছুন',
  edit: 'সম্পাদনা',
  all: 'সব',
  income: 'আয়',
  expense: 'খরচ',
  savings: 'সঞ্চয়',
  business: 'ব্যবসা',
  navHome: 'হোম',
  navMap: 'লক্ষ্য',
  navBusiness: 'ব্যবসা',
  navInsights: 'বিশ্লেষণ',
  navHistory: 'ইতিহাস',
  navProfile: 'প্রোফাইল',
  toolsHeading: 'প্রধান টুলস',
  toolGold: 'সোনা',
  toolPetrol: 'পেট্রোল',
  toolDollar: 'ডলার',
  toolBusiness: 'ব্যবসা',
  toolHajj: 'হজ ও ওমরাহ',
  toolEducation: 'শিক্ষা',
  country: 'দেশ',
  city: 'শহর',
  language: 'ভাষা',
  currency: 'মুদ্রা',
  goldTitle: 'সোনা ক্যালকুলেটর',
  goldTola: 'তোলা',
  goldGram: 'গ্রাম',
  petrolTitle: 'পেট্রোল ক্যালকুলেটর',
  dollarTitle: 'মুদ্রা রূপান্তরকারী',
  profileTitle: 'প্রোফাইল ও সেটিংস',
  aboutUs: 'আমাদের সম্পর্কে',
  privacyPolicy: 'গোপনীয়তা নীতি',
  contactUs: 'যোগাযোগ করুন',
  back: 'পেছনে',
  ratePetrolLabel: 'পেট্রোল',
  rateGoldLabel: 'সোনা',
  rateDollarLabel: 'ডলার',
  homeHisabTitle: 'ঘরের হিসাব',
  savingMoneyTitle: 'সঞ্চয়',
  disclaimerTitle: 'সতর্কীকরণ',
  disclaimerText:
    'সতর্কীকরণ: Apna Hisab Plus-এ প্রদর্শিত আর্থিক হিসাব, মুদ্রার হার, সোনার দাম এবং জ্বালানির দাম শুধুমাত্র তথ্যের জন্য এবং আনুষ্ঠানিক বাজার হারের সাথে ভিন্ন হতে পারে। গুরুত্বপূর্ণ আর্থিক সিদ্ধান্তের আগে স্থানীয় ব্যাংক, বাজার বা সরকারি উৎসের সাথে যাচাই করুন।',
  localOnly: 'শুধু LocalStorage',
  goldUnitLabel: 'সোনার ওজনের একক',
  detectedByIp: 'IP দ্বারা স্বয়ংক্রিয়ভাবে শনাক্ত (GPS প্রয়োজন নেই)',
  changeRegionHint: 'আপনি যেকোনো সময় দেশ, ভাষা, মুদ্রা বা সোনার একক পরিবর্তন করতে পারেন।',
  noLocalFuelApi: 'এই দেশের জন্য বিনামূল্যে সরকারি পেট্রোল API নেই',
  daily: 'দৈনিক',
  weekly: 'সাপ্তাহিক',
  monthly: 'মাসিক',
  addIncome: 'আয় যোগ করুন',
  addExpense: 'খরচ যোগ করুন',
  remaining: 'অবশিষ্ট',
  savedTransactions: 'সংরক্ষিত লেনদেন',
  regionSettings: 'দেশ, ভাষা ও মুদ্রা',
};

const tr: Translations = {
  ...en,
  availableBalance: 'Kullanılabilir Bakiye',
  totalSaved: 'Toplam Birikim',
  totalSpent: 'Toplam Harcama',
  cashInHand: 'Eldeki Nakit',
  addTransaction: 'İşlem Ekle',
  history: 'Geçmiş',
  refreshRates: 'Kurları Yenile',
  loading: 'Güncelleniyor...',
  unavailable: 'Mevcut değil',
  save: 'Kaydet',
  cancel: 'İptal',
  delete: 'Sil',
  edit: 'Düzenle',
  all: 'Tümü',
  income: 'Gelir',
  expense: 'Gider',
  savings: 'Birikim',
  business: 'İşletme',
  navHome: 'Ana Sayfa',
  navMap: 'Hedefler',
  navBusiness: 'İşletme',
  navInsights: 'Analiz',
  navHistory: 'Geçmiş',
  navProfile: 'Profil',
  toolsHeading: 'Ana Araçlar',
  toolGold: 'Altın',
  toolPetrol: 'Akaryakıt',
  toolDollar: 'Dolar',
  toolBusiness: 'İşletme',
  toolHajj: 'Hac ve Umre',
  toolEducation: 'Eğitim',
  country: 'Ülke',
  city: 'Şehir',
  language: 'Dil',
  currency: 'Para Birimi',
  goldTitle: 'Altın Hesaplayıcı',
  petrolTitle: 'Akaryakıt Hesaplayıcı',
  dollarTitle: 'Döviz Çevirici',
  profileTitle: 'Profil ve Ayarlar',
  aboutUs: 'Hakkımızda',
  privacyPolicy: 'Gizlilik Politikası',
  contactUs: 'İletişim',
  back: 'Geri',
  ratePetrolLabel: 'Yakıt',
  rateGoldLabel: 'Altın',
  rateDollarLabel: 'Dolar',
  homeHisabTitle: 'Ev Bütçesi',
  savingMoneyTitle: 'Para Biriktirme',
  disclaimerTitle: 'Uyarı',
  disclaimerText:
    'Uyarı: Apna Hisab Plus üzerinde gösterilen finansal hesaplamalar, döviz kurları, altın fiyatları ve akaryakıt fiyatları yalnızca bilgilendirme amaçlıdır ve resmi piyasa kurlarından farklılık gösterebilir. Önemli finansal kararlar öncesinde yerel bankalar, piyasalar veya resmi kaynaklardan doğrulayınız.',
  localOnly: 'Yalnızca LocalStorage',
  goldUnitLabel: 'Altın Ağırlık Birimi',
  detectedByIp: 'IP ile otomatik algılandı (GPS gerekmez)',
  changeRegionHint: 'Ülke, dil, para birimi veya altın birimini istediğiniz zaman değiştirebilirsiniz.',
  noLocalFuelApi: 'Bu ülke için ücretsiz resmi akaryakıt API’si mevcut değil',
  daily: 'Günlük',
  weekly: 'Haftalık',
  monthly: 'Aylık',
  addIncome: 'Gelir Ekle',
  addExpense: 'Gider Ekle',
  remaining: 'Kalan',
  savedTransactions: 'Kayıtlı İşlemler',
  regionSettings: 'Ülke, Dil ve Para Birimi',
};

const id: Translations = {
  ...en,
  availableBalance: 'Saldo Tersedia',
  totalSaved: 'Total Tabungan',
  totalSpent: 'Total Pengeluaran',
  cashInHand: 'Tunai di Tangan',
  addTransaction: 'Tambah Transaksi',
  history: 'Riwayat',
  refreshRates: 'Perbarui Kurs',
  loading: 'Memperbarui...',
  unavailable: 'Tidak tersedia',
  save: 'Simpan',
  cancel: 'Batal',
  delete: 'Hapus',
  edit: 'Ubah',
  all: 'Semua',
  income: 'Pemasukan',
  expense: 'Pengeluaran',
  savings: 'Tabungan',
  business: 'Bisnis',
  navHome: 'Beranda',
  navMap: 'Target',
  navBusiness: 'Bisnis',
  navInsights: 'Wawasan',
  navHistory: 'Riwayat',
  navProfile: 'Profil',
  toolsHeading: 'Alat Utama',
  toolGold: 'Emas',
  toolPetrol: 'BBM',
  toolDollar: 'Dolar',
  toolBusiness: 'Bisnis',
  toolHajj: 'Haji & Umrah',
  toolEducation: 'Pendidikan',
  country: 'Negara',
  city: 'Kota',
  language: 'Bahasa',
  currency: 'Mata Uang',
  goldTitle: 'Kalkulator Emas',
  petrolTitle: 'Kalkulator BBM',
  dollarTitle: 'Konverter Mata Uang',
  profileTitle: 'Profil & Pengaturan',
  aboutUs: 'Tentang Kami',
  privacyPolicy: 'Kebijakan Privasi',
  contactUs: 'Hubungi Kami',
  back: 'Kembali',
  ratePetrolLabel: 'BBM',
  rateGoldLabel: 'Emas',
  rateDollarLabel: 'Dolar',
  homeHisabTitle: 'Catatan Rumah',
  savingMoneyTitle: 'Menabung',
  disclaimerTitle: 'Penafian',
  disclaimerText:
    'Penafian: Perhitungan keuangan, nilai tukar mata uang, harga emas, dan harga bahan bakar di Apna Hisab Plus disediakan hanya untuk tujuan informasi dan dapat berbeda dari kurs pasar resmi. Harap verifikasi keputusan keuangan penting dengan bank lokal, pasar, atau sumber resmi.',
  localOnly: 'Hanya LocalStorage',
  goldUnitLabel: 'Satuan Berat Emas',
  detectedByIp: 'Terdeteksi otomatis melalui IP (tanpa GPS)',
  changeRegionHint: 'Anda dapat mengubah negara, bahasa, mata uang, atau satuan emas kapan saja.',
  noLocalFuelApi: 'API harga BBM resmi gratis tidak tersedia untuk negara ini',
  daily: 'Harian',
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  addIncome: 'Tambah Pemasukan',
  addExpense: 'Tambah Pengeluaran',
  remaining: 'Sisa',
  savedTransactions: 'Transaksi Tersimpan',
  regionSettings: 'Negara, Bahasa & Mata Uang',
};

const ms: Translations = {
  ...en,
  availableBalance: 'Baki Tersedia',
  totalSaved: 'Jumlah Simpanan',
  totalSpent: 'Jumlah Perbelanjaan',
  cashInHand: 'Tunai di Tangan',
  addTransaction: 'Tambah Transaksi',
  history: 'Sejarah',
  refreshRates: 'Muat Semula Kadar',
  loading: 'Mengemas kini...',
  unavailable: 'Tidak tersedia',
  save: 'Simpan',
  cancel: 'Batal',
  delete: 'Padam',
  edit: 'Sunting',
  all: 'Semua',
  income: 'Pendapatan',
  expense: 'Perbelanjaan',
  savings: 'Simpanan',
  business: 'Perniagaan',
  navHome: 'Utama',
  navMap: 'Matlamat',
  navBusiness: 'Perniagaan',
  navInsights: 'Analisis',
  navHistory: 'Sejarah',
  navProfile: 'Profil',
  toolsHeading: 'Alat Utama',
  toolGold: 'Emas',
  toolPetrol: 'Petrol',
  toolDollar: 'Dolar',
  toolBusiness: 'Perniagaan',
  toolHajj: 'Haji & Umrah',
  toolEducation: 'Pendidikan',
  country: 'Negara',
  city: 'Bandar',
  language: 'Bahasa',
  currency: 'Mata Wang',
  goldTitle: 'Kalkulator Emas',
  petrolTitle: 'Kalkulator Petrol',
  dollarTitle: 'Penukar Mata Wang',
  profileTitle: 'Profil & Tetapan',
  aboutUs: 'Tentang Kami',
  privacyPolicy: 'Dasar Privasi',
  contactUs: 'Hubungi Kami',
  back: 'Kembali',
  ratePetrolLabel: 'Petrol',
  rateGoldLabel: 'Emas',
  rateDollarLabel: 'Dolar',
  homeHisabTitle: 'Akaun Rumah',
  savingMoneyTitle: 'Simpanan Wang',
  disclaimerTitle: 'Penafian',
  disclaimerText:
    'Penafian: Pengiraan kewangan, kadar mata wang, harga emas dan harga bahan api yang dipaparkan di Apna Hisab Plus disediakan untuk tujuan maklumat sahaja dan mungkin berbeza daripada kadar pasaran rasmi. Sila sahkan keputusan kewangan penting dengan bank tempatan, pasaran atau sumber rasmi.',
  localOnly: 'LocalStorage Sahaja',
  goldUnitLabel: 'Unit Berat Emas',
  detectedByIp: 'Dikesan secara automatik melalui IP (tiada GPS)',
  changeRegionHint: 'Anda boleh menukar negara, bahasa, mata wang atau unit emas pada bila-bila masa.',
  noLocalFuelApi: 'Tiada API harga bahan api rasmi percuma untuk negara ini',
  daily: 'Harian',
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  addIncome: 'Tambah Pendapatan',
  addExpense: 'Tambah Perbelanjaan',
  remaining: 'Baki',
  savedTransactions: 'Transaksi Disimpan',
  regionSettings: 'Negara, Bahasa & Mata Wang',
};

const fr: Translations = {
  ...en,
  availableBalance: 'Solde disponible',
  totalSaved: 'Total épargné',
  totalSpent: 'Total dépensé',
  cashInHand: 'Espèces en caisse',
  addTransaction: 'Ajouter une opération',
  history: 'Historique',
  refreshRates: 'Actualiser les taux',
  loading: 'Mise à jour...',
  unavailable: 'Indisponible',
  save: 'Enregistrer',
  cancel: 'Annuler',
  delete: 'Supprimer',
  edit: 'Modifier',
  all: 'Tout',
  income: 'Revenu',
  expense: 'Dépense',
  savings: 'Épargne',
  business: 'Entreprise',
  navHome: 'Accueil',
  navMap: 'Objectifs',
  navBusiness: 'Entreprise',
  navInsights: 'Analyses',
  navHistory: 'Historique',
  navProfile: 'Profil',
  toolsHeading: 'Outils principaux',
  toolGold: 'Or',
  toolPetrol: 'Carburant',
  toolDollar: 'Dollar',
  toolBusiness: 'Entreprise',
  toolHajj: 'Hajj & Omra',
  toolEducation: 'Éducation',
  country: 'Pays',
  city: 'Ville',
  language: 'Langue',
  currency: 'Devise',
  goldTitle: 'Calculateur d’or',
  petrolTitle: 'Calculateur de carburant',
  dollarTitle: 'Convertisseur de devises',
  profileTitle: 'Profil et paramètres',
  aboutUs: 'À propos',
  privacyPolicy: 'Politique de confidentialité',
  contactUs: 'Contact',
  back: 'Retour',
  ratePetrolLabel: 'Carburant',
  rateGoldLabel: 'Or',
  rateDollarLabel: 'Dollar',
  homeHisabTitle: 'Budget du foyer',
  savingMoneyTitle: 'Épargne',
  disclaimerTitle: 'Avertissement',
  disclaimerText:
    'Avertissement : les calculs financiers, taux de change, prix de l’or et prix du carburant affichés sur Apna Hisab Plus sont fournis à titre informatif uniquement et peuvent différer des taux officiels du marché. Veuillez vérifier toute décision financière importante auprès des banques locales, marchés ou sources officielles.',
  localOnly: 'LocalStorage uniquement',
  goldUnitLabel: 'Unité de poids de l’or',
  detectedByIp: 'Détecté automatiquement par IP (sans GPS)',
  changeRegionHint: 'Vous pouvez modifier le pays, la langue, la devise ou l’unité d’or à tout moment.',
  noLocalFuelApi: 'Aucune API carburant officielle gratuite pour ce pays',
  daily: 'Quotidien',
  weekly: 'Hebdomadaire',
  monthly: 'Mensuel',
  addIncome: 'Ajouter un revenu',
  addExpense: 'Ajouter une dépense',
  remaining: 'Restant',
  savedTransactions: 'Opérations enregistrées',
  regionSettings: 'Pays, langue et devise',
};

const es: Translations = {
  ...en,
  availableBalance: 'Saldo disponible',
  totalSaved: 'Total ahorrado',
  totalSpent: 'Total gastado',
  cashInHand: 'Efectivo en caja',
  addTransaction: 'Añadir movimiento',
  history: 'Historial',
  refreshRates: 'Actualizar tasas',
  loading: 'Actualizando...',
  unavailable: 'No disponible',
  save: 'Guardar',
  cancel: 'Cancelar',
  delete: 'Eliminar',
  edit: 'Editar',
  all: 'Todo',
  income: 'Ingreso',
  expense: 'Gasto',
  savings: 'Ahorro',
  business: 'Negocio',
  navHome: 'Inicio',
  navMap: 'Metas',
  navBusiness: 'Negocio',
  navInsights: 'Resumen',
  navHistory: 'Historial',
  navProfile: 'Perfil',
  toolsHeading: 'Herramientas principales',
  toolGold: 'Oro',
  toolPetrol: 'Gasolina',
  toolDollar: 'Dólar',
  toolBusiness: 'Negocio',
  toolHajj: 'Hajj y Umrah',
  toolEducation: 'Educación',
  country: 'País',
  city: 'Ciudad',
  language: 'Idioma',
  currency: 'Moneda',
  goldTitle: 'Calculadora de oro',
  petrolTitle: 'Calculadora de combustible',
  dollarTitle: 'Conversor de divisas',
  profileTitle: 'Perfil y ajustes',
  aboutUs: 'Acerca de',
  privacyPolicy: 'Política de privacidad',
  contactUs: 'Contacto',
  back: 'Volver',
  ratePetrolLabel: 'Combustible',
  rateGoldLabel: 'Oro',
  rateDollarLabel: 'Dólar',
  homeHisabTitle: 'Cuentas del hogar',
  savingMoneyTitle: 'Ahorro',
  disclaimerTitle: 'Aviso legal',
  disclaimerText:
    'Aviso: Los cálculos financieros, tipos de cambio, precios del oro y precios del combustible mostrados en Apna Hisab Plus se proporcionan únicamente con fines informativos y pueden diferir de las tasas oficiales del mercado. Verifique las decisiones financieras importantes con bancos locales, mercados o fuentes oficiales.',
  localOnly: 'Solo LocalStorage',
  goldUnitLabel: 'Unidad de peso del oro',
  detectedByIp: 'Detectado automáticamente por IP (sin GPS)',
  changeRegionHint: 'Puede cambiar el país, idioma, moneda o unidad de oro en cualquier momento.',
  noLocalFuelApi: 'No hay API oficial gratuita de combustible para este país',
  daily: 'Diario',
  weekly: 'Semanal',
  monthly: 'Mensual',
  addIncome: 'Añadir ingreso',
  addExpense: 'Añadir gasto',
  remaining: 'Restante',
  savedTransactions: 'Movimientos guardados',
  regionSettings: 'País, idioma y moneda',
};

const TRANSLATIONS_MAP: Record<Language, Translations> = {
  ur,
  en,
  ar,
  hi,
  bn,
  tr,
  id,
  ms,
  fr,
  es,
};

export function getTranslations(lang: Language): Translations {
  return TRANSLATIONS_MAP[lang] ?? en;
}
