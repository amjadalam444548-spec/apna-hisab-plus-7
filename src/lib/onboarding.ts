import type { Language } from '../types';

/**
 * Local-only onboarding completion flag.
 * Stores strictly '1' when the visitor completes or skips the introduction.
 * Contains zero personal information, zero account data, and zero financial records.
 */
export const ONBOARDING_DONE_KEY = 'ahp_onboarding_done_v1';
export const ONBOARDING_TOTAL_STEPS = 5;

export function hasCompletedOnboarding(): boolean {
  try {
    if (typeof localStorage === 'undefined') return true;
    return localStorage.getItem(ONBOARDING_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markOnboardingCompleted(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(ONBOARDING_DONE_KEY, '1');
  } catch {
    // Non-fatal: do not block access to the website if storage is unavailable
  }
}

export function resetOnboardingCompletion(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(ONBOARDING_DONE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function nextOnboardingStep(current: number): number {
  return Math.min(ONBOARDING_TOTAL_STEPS - 1, Math.max(0, current + 1));
}

export function prevOnboardingStep(current: number): number {
  return Math.max(0, Math.min(ONBOARDING_TOTAL_STEPS - 1, current - 1));
}

export type OnboardingSlideId =
  | 'gold'
  | 'petrol'
  | 'diesel'
  | 'hisab'
  | 'all_tools';

export interface OnboardingCopy {
  id: OnboardingSlideId;
  badge?: string;
  title: string;
  subtitle: string;
  bullets: string[];
  note?: string;
}

export interface OnboardingUIStrings {
  stepLabel: (current: number, total: number) => string;
  back: string;
  next: string;
  skip: string;
  getStarted: string;
  slides: OnboardingCopy[];
}

const EN_UI: OnboardingUIStrings = {
  stepLabel: (c, t) => `${c} of ${t}`,
  back: 'Back',
  next: 'Next',
  skip: 'Skip',
  getStarted: 'Get Started',
  slides: [
    {
      id: 'gold',
      title: 'Gold Calculator',
      subtitle: 'Accurate gold weight and value estimates with live reference rates.',
      bullets: [
        'Live international spot gold reference rate (updated automatically when online).',
        'Supports 24K, 22K, 21K, and 18K purity options (plus 14K/9K by region).',
        'Convert Tola, Masha, Ratti, 10g, Gram, and Troy Oz for buy/sell calculations.',
        'Save gold calculations locally and view historical price trends.',
      ],
    },
    {
      id: 'petrol',
      title: 'Petrol Calculator',
      subtitle: 'Plan fuel trips and track daily vehicle petrol expenses.',
      bullets: [
        'Official Pakistan OGRA petrol price per litre (with manual rate entry anywhere).',
        'Calculate trip distance, fuel needed, and total cost instantly.',
        'Record and review vehicle fuel logs saved on your device.',
        'Follow real Pakistan petrol price history with no fabricated rates.',
      ],
    },
    {
      id: 'diesel',
      badge: 'Not Yet Included',
      title: 'Diesel Calculator',
      subtitle: 'Honest status notice for diesel rate tracking and logs.',
      bullets: [
        'A dedicated Diesel Calculator and live diesel rate feed are not yet included in this release.',
        'No invented or placeholder diesel prices are displayed.',
        'Until a diesel module is added, you can manually enter your own per-litre price in the existing Petrol / Fuel tool to calculate fuel expenses.',
      ],
      note: 'Want a dedicated Diesel Calculator? It can be added separately once approved with a verified data source.',
    },
    {
      id: 'hisab',
      title: 'Personal & Business Hisab',
      subtitle: 'Keep daily household and shop accounts simple, private, and separate.',
      bullets: [
        'Track personal income, daily expenses, and household budgets.',
        'Manage savings goals with deposits, withdrawals, and target dates.',
        'Record business earnings, expenses, profit & loss, and Cash in Hand.',
        'Track loans given/taken and partial repayments separately from profit.',
      ],
      note: 'All financial records remain strictly inside your own browser on this device.',
    },
    {
      id: 'all_tools',
      title: 'All-in-One Financial Tools',
      subtitle: 'Everything you need in one fast, ad-free, local-first web app.',
      bullets: [
        'Live Dollar & multi-currency converter across 12 currencies.',
        'Crypto / USDT reference rates cached locally via CoinGecko.',
        'Zakat, Fitrana, Qurbani, Sadqa, and Hajj/Umrah planning calculators.',
        'My Maps interactive saving grids and flexible savings goals.',
      ],
      note: 'No login, no ads, no cloud database. Export manual JSON backups regularly from Profile & Settings to protect your data.',
    },
  ],
};

const UR_UI: OnboardingUIStrings = {
  stepLabel: (c, t) => `${t} میں سے ${c}`,
  back: 'پیچھے',
  next: 'آگے',
  skip: 'چھوڑ دیں',
  getStarted: 'شروع کریں',
  slides: [
    {
      id: 'gold',
      title: 'گولڈ کیلکولیٹر',
      subtitle: 'لائیو ریفرنس ریٹس کے ساتھ سونے کے وزن اور قیمت کا درست حساب۔',
      bullets: [
        'بین الاقوامی اسپاٹ گولڈ کا لائیو ریفرنس ریٹ (آن لائن ہونے پر خودکار اپڈیٹ)۔',
        '24K، 22K، 21K اور 18K قیراط کے اختیارات (علاقے کے مطابق 14K/9K بھی)۔',
        'تولہ، ماشہ، رتی، 10 گرام، گرام اور ٹرائے اونس میں خرید و فروخت کا حساب۔',
        'سونے کی تاریخ محفوظ کریں اور قیمتوں کا ریکارڈ دیکھیں۔',
      ],
    },
    {
      id: 'petrol',
      title: 'پیٹرول کیلکولیٹر',
      subtitle: 'سفر کے ایندھن اور گاڑی کے روزانہ پیٹرول اخراجات کا آسان حساب۔',
      bullets: [
        'پاکستان میں سرکاری اوگرا پیٹرول ریٹ فی لیٹر (ہر ملک میں دستی ریٹ کی سہولت)۔',
        'فاصلہ، درکار پیٹرول اور کل خرچ فوراً معلوم کریں۔',
        'گاڑی کے ایندھن کے لاگز اپنے ڈیوائس پر محفوظ کریں۔',
        'فرضی ریٹس کے بغیر حقیقی پیٹرول ہسٹری دیکھیں۔',
      ],
    },
    {
      id: 'diesel',
      badge: 'ابھی شامل نہیں',
      title: 'ڈیزل کیلکولیٹر',
      subtitle: 'ڈیزل ریٹس اور لاگز کے حوالے سے واضح اور شفاف اطلاع۔',
      bullets: [
        'اس ورژن میں علیحدہ ڈیزل کیلکولیٹر اور لائیو ڈیزل ریٹ فیڈ ابھی شامل نہیں ہے۔',
        'کوئی فرضی یا غیر مصدقہ ڈیزل ریٹ ظاہر نہیں کیا جاتا۔',
        'جب تک ڈیزل ٹول شامل نہ ہو، آپ موجودہ پیٹرول / فیول ٹول میں فی لیٹر قیمت خود درج کر کے خرچ کا حساب لگا سکتے ہیں۔',
      ],
      note: 'مصدقہ ڈیٹا سورس کی منظوری کے بعد علیحدہ ڈیزل کیلکولیٹر شامل کیا جا سکتا ہے۔',
    },
    {
      id: 'hisab',
      title: 'ذاتی اور کاروباری حساب',
      subtitle: 'گھر اور دکان کے روزانہ حساب کو سادہ، محفوظ اور الگ رکھیں۔',
      bullets: [
        'ذاتی آمدنی، روزمرہ اخراجات اور گھریلو بجٹ کا حساب رکھیں۔',
        'بچت کے اہداف، جمع اور نکلوانے کی مکمل تفصیل۔',
        'کاروباری آمدن، اخراجات، نفع و نقصان اور نقد رقم (Cash in Hand)۔',
        'دیے گئے اور لیے گئے قرضوں اور قسط وار واپسی کا الگ ریکارڈ۔',
      ],
      note: 'آپ کا تمام مالیاتی ڈیٹا صرف آپ کے اسی ڈیوائس کے براؤزر میں محفوظ رہتا ہے۔',
    },
    {
      id: 'all_tools',
      title: 'تمام مالیاتی ٹولز ایک جگہ',
      subtitle: 'تیز، اشتہارات سے پاک اور مکمل لوکل فرسٹ ویب ایپ۔',
      bullets: [
        'ڈالر اور 12 کرنسیوں کا لائیو کنورٹر۔',
        'کوائن گیکو سے کرپٹو / USDT ریفرنس ریٹس (مقامی کیش کے ساتھ)۔',
        'زکوٰۃ، فطرانہ، قربانی، صدقہ اور حج و عمرہ کے کیلکولیٹر۔',
        'میرے نقشے (My Maps) انٹرایکٹو سیونگ گرڈ اور بچت اہداف۔',
      ],
      note: 'کوئی لاگ ان نہیں، کوئی اشتہار نہیں، کوئی کلاؤڈ ڈیٹابیس نہیں۔ ڈیٹا محفوظ رکھنے کے لیے پروفائل و سیٹنگز سے JSON بیک اپ لیتے رہیں۔',
    },
  ],
};

const AR_UI: OnboardingUIStrings = {
  stepLabel: (c, t) => `${c} من ${t}`,
  back: 'السابق',
  next: 'التالي',
  skip: 'تخطي',
  getStarted: 'ابدأ الآن',
  slides: [
    {
      id: 'gold',
      title: 'حاسبة الذهب',
      subtitle: 'تقديرات دقيقة لوزن وقيمة الذهب مع أسعار مرجعية مباشرة.',
      bullets: [
        'سعر الذهب العالمي المرجعي المباشر (يتحدث تلقائياً عند الاتصال).',
        'يدعم عيارات 24 و22 و21 و18 قيراط (و14/9 حسب البلد).',
        'تحويل الوحدات: تولا، ماشا، راتي، 10 جرام، جرام، وأونصة.',
        'حفظ حسابات الذهب محلياً ومراجعة سجل الأسعار.',
      ],
    },
    {
      id: 'petrol',
      title: 'حاسبة البنزين',
      subtitle: 'احسب تكلفة الوقود وسجل مصروفات السيارة بسهولة.',
      bullets: [
        'سعر البنزين الرسمي في باكستان مع إمكانية الإدخال اليدوي في أي بلد.',
        'حساب فوري للمسافة والكمية والتكلفة الإجمالية للرحلة.',
        'حفظ سجلات الوقود على جهازك مباشرة.',
        'عرض تاريخ الأسعار الحقيقي دون أي أسعار وهمية.',
      ],
    },
    {
      id: 'diesel',
      badge: 'غير متوفر حالياً',
      title: 'حاسبة الديزل',
      subtitle: 'ملاحظة شفافة حول دعم أسعار وحسابات الديزل.',
      bullets: [
        'حاسبة الديزل المخصصة وتغذية أسعار الديزل المباشرة غير مضافة في هذا الإصدار.',
        'لا يتم عرض أي أسعار ديزل تقديرية أو غير موثقة.',
        'يمكنك حالياً إدخال سعر اللتر يدوياً في أداة البنزين/الوقود الحالية لحساب المصروفات.',
      ],
      note: 'يمكن إضافة أداة ديزل مخصصة لاحقاً بعد اعتماد مصدر بيانات موثوق.',
    },
    {
      id: 'hisab',
      title: 'الحساب الشخصي والتجاري',
      subtitle: 'أدر ميزانية المنزل والمتجر بسهولة وخصوصية تامة.',
      bullets: [
        'تتبع الدخل والمصروفات الشخصية والميزانية المنزلية.',
        'إدارة أهداف الادخار مع الإيداعات والسحوبات والتواريخ المستهدفة.',
        'تسجيل إيرادات ومصروفات العمل والأرباح والخسائر والرصيد النقدي.',
        'فصل القروض والسداد الجزئي تماماً عن صافي الأرباح.',
      ],
      note: 'تبقى جميع سجلاتك المالية محلياً داخل متصفحك على هذا الجهاز فقط.',
    },
    {
      id: 'all_tools',
      title: 'أدوات مالية متكاملة',
      subtitle: 'كل ما تحتاجه في تطبيق ويب سريع وخالٍ تماماً من الإعلانات.',
      bullets: [
        'محول الدولار والعملات لـ 12 عملة عالمية.',
        'أسعار العملات الرقمية / USDT المرجعية من CoinGecko.',
        'حاسبات الزكاة والفطرة والأضحية والصدقة والحج والعمرة.',
        'خرائط الادخار التفاعلية (My Maps) وأهداف التوفير.',
      ],
      note: 'بدون تسجيل دخول أو إعلانات أو خوادم سحابية. احتفظ بنسخ احتياطية JSON يدوياً من الإعدادات.',
    },
  ],
};

export function getOnboardingStrings(lang: Language): OnboardingUIStrings {
  if (lang === 'ur') return UR_UI;
  if (lang === 'ar') return AR_UI;
  return EN_UI;
}
