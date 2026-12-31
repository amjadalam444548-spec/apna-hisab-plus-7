import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  BarChart3,
  Briefcase,
  CalendarDays,
  CircleDollarSign,
  Cloud,
  Coins,
  Compass,
  DollarSign,
  Fuel,
  GraduationCap,
  HardDrive,
  History,
  Home,
  Info,
  Landmark,
  LogIn,
  Mail,
  Map as MapIcon,
  MessageCircle,
  PieChart,
  PiggyBank,
  Share2,
  Shield,
  ShoppingBasket,
  Star,
  Target,
  TrendingDown,
  TrendingUp,
  Truck,
  User,
  UserPlus,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { RouteId } from '../types/types';
import { isOwnerMode } from './owner';

export interface NavItemDef {
  route: RouteId;
  labelEn: string;
  labelUr: string;
  descriptionEn: string;
  descriptionUr: string;
  icon: LucideIcon;
  pakistanOnly?: boolean;
}

export interface NavFolderDef {
  id: 'rates' | 'hajj_umrah' | 'saving' | 'business' | 'insights' | 'ghar' | 'maps';
  route: RouteId;
  labelEn: string;
  labelUr: string;
  descriptionEn: string;
  descriptionUr: string;
  children: NavItemDef[];
}

export type NavCategoryId = 'rates_services' | 'money_management' | 'reports_account';

export type NavFolderKey = NavFolderDef['id'] | 'goals' | 'profile';

export interface NavCategoryDef {
  id: NavCategoryId;
  labelEn: string;
  labelUr: string;
  folderIds: NavFolderKey[];
}

export interface ProfileSubFolderDef {
  id: 'account' | 'backup' | 'app_info';
  route: RouteId;
  labelEn: string;
  labelUr: string;
  descriptionEn: string;
  descriptionUr: string;
  icon: LucideIcon;
  children?: NavItemDef[];
}

/**
 * Three-category enterprise navigation hierarchy for Apna Hisab Plus:
 * - Dashboard (standalone root item at top of FileFolderMenu)
 * 1. Rates & Services -> Rate Update, Hajj and Umrah
 * 2. Money Management -> Ghar, Business, Saving Money Tools, Goals, My Maps
 * 3. Reports & Account -> Insights, Profile
 */
export const NAVIGATION_CATEGORIES: NavCategoryDef[] = [
  {
    id: 'rates_services',
    labelEn: 'Rates & Services',
    labelUr: 'ریٹس اور سروسز',
    folderIds: ['rates', 'hajj_umrah'],
  },
  {
    id: 'money_management',
    labelEn: 'Money Management',
    labelUr: 'مالی انتظام',
    folderIds: ['ghar', 'business', 'saving', 'goals', 'maps'],
  },
  {
    id: 'reports_account',
    labelEn: 'Reports & Account',
    labelUr: 'رپورٹس اور اکاؤنٹ',
    folderIds: ['insights', 'profile'],
  },
];

export const NAVIGATION_FOLDERS: NavFolderDef[] = [
  {
    id: 'rates',
    route: 'rates_folder',
    labelEn: 'Rate Update',
    labelUr: 'ریٹ اپڈیٹ',
    descriptionEn: 'Official Gold, Dollar, Petrol, Diesel, Rashan & Currency rates',
    descriptionUr: 'سونا، ڈالر، پیٹرول، ڈیزل، راشن اور کرنسی کے تازہ ریٹس',
    children: ([
      {
        route: 'gold',
        labelEn: 'Gold',
        labelUr: 'سونا (Gold)',
        descriptionEn: '24K, 22K, 21K & 18K rate per tola, gram and calculator',
        descriptionUr: '24K، 22K، 21K اور 18K سونے کا ریٹ اور کیلکولیٹر',
        icon: Coins,
      },
      {
        route: 'dollar',
        labelEn: 'Dollar',
        labelUr: 'ڈالر (Dollar)',
        descriptionEn: 'USD to PKR rate and quick currency converter',
        descriptionUr: 'ڈالر سے پاکستانی روپے کا ریٹ اور کنورٹر',
        icon: DollarSign,
      },
      {
        route: 'petrol',
        labelEn: 'Petrol',
        labelUr: 'پیٹرول (Petrol)',
        descriptionEn: 'OGRA petrol rate per litre, trip calculator and fuel log',
        descriptionUr: 'اوگرا پیٹرول ریٹ، سفر کا خرچ اور فیول لاگ',
        icon: Fuel,
      },
      {
        route: 'diesel',
        labelEn: 'Diesel',
        labelUr: 'ڈیزل (Diesel)',
        descriptionEn: 'High Speed Diesel (HSD) rate and trip calculator',
        descriptionUr: 'ڈیزل ریٹ اور سفر کا خرچ کیلکولیٹر',
        icon: Truck,
      },
      {
        route: 'daily_rashan',
        labelEn: 'Rashan Rate',
        labelUr: 'راشن ریٹ',
        descriptionEn: 'Daily Sabzi, Phal, Atta, Cheeni, Gas & Bijli rates',
        descriptionUr: 'سبزی، پھل، آٹا، چینی، گیس اور بجلی کے روزانہ ریٹس',
        icon: ShoppingBasket,
        pakistanOnly: true,
      },
      {
        route: 'currency_exchange',
        labelEn: 'Currency Exchange',
        labelUr: 'کرنسی ایکسچینج',
        descriptionEn: 'Compare 12 global currencies live',
        descriptionUr: '12 عالمی کرنسیوں کے ریٹس کا موازنہ کریں',
        icon: CircleDollarSign,
      },
    ] as NavItemDef[]).filter((child) => {
      if (child.route === 'daily_rashan' && !isOwnerMode()) {
        return false;
      }
      return true;
    }),
  },
  {
    id: 'hajj_umrah',
    route: 'hajj_umrah_folder',
    labelEn: 'Hajj and Umrah',
    labelUr: 'حج اور عمرہ',
    descriptionEn: 'Hajj, Umrah, Zakat, Fitrana, Qurbani & Sadqa tools',
    descriptionUr: 'حج، عمرہ، زکوٰۃ، فطرانہ، قربانی اور صدقہ کے ٹولز',
    children: [
      {
        route: 'hajj',
        labelEn: 'Hajj & Umrah Planner',
        labelUr: 'حج اور عمرہ پلانر',
        descriptionEn: 'Track deposits and build your Hajj & Umrah savings plan',
        descriptionUr: 'حج اور عمرہ کے لیے بچت کا منصوبہ اور ریکارڈ رکھیں',
        icon: Landmark,
      },
      {
        route: 'hajj_zakat',
        labelEn: 'Zakat, Qurbani & Hajj Calc',
        labelUr: 'زکوٰۃ، قربانی اور حج کیلکولیٹر',
        descriptionEn: 'Zakat (2.5%), Fitrana, Qurbani shares, Sadqa & Hajj budget',
        descriptionUr: 'زکوٰۃ، فطرانہ، قربانی، صدقہ اور حج بجٹ کیلکولیٹر',
        icon: Landmark,
      },
    ],
  },
  {
    id: 'saving',
    route: 'saving_folder',
    labelEn: 'Saving Money Tools',
    labelUr: 'بچت کے ٹولز',
    descriptionEn: 'Saving Money tracker & Education Fund',
    descriptionUr: 'بچت ٹریکر اور تعلیمی فنڈ پلانر',
    children: [
      {
        route: 'savings',
        labelEn: 'Saving Money',
        labelUr: 'بچت رقم',
        descriptionEn: 'Daily savings deposits, withdrawals & targets',
        descriptionUr: 'روزانہ بچت، جمع اور نکاسی کا حساب',
        icon: PiggyBank,
      },
      {
        route: 'education',
        labelEn: 'Education Fund',
        labelUr: 'تعلیمی فنڈ',
        descriptionEn: 'Plan school, college and university fees',
        descriptionUr: 'اسکول، کالج اور یونیورسٹی فیس کا بچت منصوبہ',
        icon: GraduationCap,
      },
    ],
  },
  {
    id: 'business',
    route: 'business',
    labelEn: 'Business',
    labelUr: 'کاروبار',
    descriptionEn: 'Shop sales, expenses, profit, cash in hand & credit loans',
    descriptionUr: 'دکان کی فروخت، خرچ، منافع، کیش اور ادھار کا حساب',
    children: [
      {
        route: 'business',
        labelEn: 'Business Hisab',
        labelUr: 'کاروباری حساب',
        descriptionEn: 'Full shop & business ledger',
        descriptionUr: 'مکمل کاروباری کھاتہ اور منافع',
        icon: Briefcase,
      },
      {
        route: 'business_earning',
        labelEn: "Today's Earning",
        labelUr: 'آج کی کمائی',
        descriptionEn: 'Record and view business earnings',
        descriptionUr: 'کاروباری کمائی اور فروخت کا ریکارڈ',
        icon: TrendingUp,
      },
      {
        route: 'business_expense',
        labelEn: "Today's Expense",
        labelUr: 'آج کا خرچہ',
        descriptionEn: 'Record and view business expenses',
        descriptionUr: 'کاروباری اخراجات اور خریداری کا ریکارڈ',
        icon: TrendingDown,
      },
      {
        route: 'business_profit',
        labelEn: "Today's Profit",
        labelUr: 'آج کا منافع',
        descriptionEn: 'Net profit and loss calculation',
        descriptionUr: 'منافع اور نقصان کا تفصیلی حساب',
        icon: Coins,
      },
      {
        route: 'business_loan_given',
        labelEn: 'Loan Given',
        labelUr: 'ادھار دیا',
        descriptionEn: 'Track customer credit & repayments',
        descriptionUr: 'گاہکوں کو دیا گیا ادھار اور وصولی',
        icon: ArrowUpRight,
      },
      {
        route: 'business_loan_taken',
        labelEn: 'Loan Taken',
        labelUr: 'ادھار لیا',
        descriptionEn: 'Track supplier credit & payments',
        descriptionUr: 'لیا گیا ادھار اور ادائیگیاں',
        icon: ArrowDownLeft,
      },
      {
        route: 'business_cash',
        labelEn: 'How Much Money?',
        labelUr: 'کتنے پیسے ہیں؟',
        descriptionEn: 'Current cash balance & opening cash',
        descriptionUr: 'موجودہ کیش اور اوپننگ بیلنس',
        icon: Wallet,
      },
    ],
  },
  {
    id: 'insights',
    route: 'insights',
    labelEn: 'Insights',
    labelUr: 'جائزہ اور ہسٹری',
    descriptionEn: 'Charts, summaries & complete transaction history',
    descriptionUr: 'چارٹس، ماہانہ خلاصہ اور لین دین کی مکمل تاریخ',
    children: [
      {
        route: 'insights',
        labelEn: 'Insights',
        labelUr: 'خلاصہ اور چارٹس',
        descriptionEn: 'Overview of income, spending & savings',
        descriptionUr: 'آمدنی، اخراجات اور بچت کا تفصیلی جائزہ',
        icon: BarChart3,
      },
      {
        route: 'insights_weekly',
        labelEn: 'Weekly Spending',
        labelUr: 'ہفتہ وار خرچ',
        descriptionEn: 'Last 7 days spending breakdown',
        descriptionUr: 'پچھلے 7 دن کے اخراجات کا جائزہ',
        icon: CalendarDays,
      },
      {
        route: 'insights_top_category',
        labelEn: 'Top Category',
        labelUr: 'سب سے بڑا خرچ',
        descriptionEn: 'Your highest expense category',
        descriptionUr: 'سب سے زیادہ خرچ ہونے والی قسم',
        icon: Award,
      },
      {
        route: 'insights_most_used_tool',
        labelEn: 'Most Used Tool',
        labelUr: 'زیادہ استعمال شدہ ٹول',
        descriptionEn: 'Tool with the most recorded entries',
        descriptionUr: 'سب سے زیادہ استعمال ہونے والا ٹول',
        icon: Wrench,
      },
      {
        route: 'insights_budget_health',
        labelEn: 'Budget Health',
        labelUr: 'بجٹ کی حالت',
        descriptionEn: 'Income vs spent and savings ratio',
        descriptionUr: 'آمدنی کے مقابلے میں خرچ اور بچت کا تناسب',
        icon: Activity,
      },
      {
        route: 'insights_savings_progress',
        labelEn: 'Savings Goal Progress',
        labelUr: 'بچت اہداف کی پیش رفت',
        descriptionEn: 'Completion percentage for all goals',
        descriptionUr: 'تمام بچت اہداف کی موجودہ صورتحال',
        icon: Target,
      },
      {
        route: 'insights_income_expense',
        labelEn: 'Income vs Expense',
        labelUr: 'آمدنی بمقابلہ خرچ',
        descriptionEn: '6-month comparison bar chart',
        descriptionUr: 'چھ ماہ کی آمدنی اور اخراجات کا چارٹ',
        icon: BarChart3,
      },
      {
        route: 'insights_category_breakdown',
        labelEn: 'Category Breakdown',
        labelUr: 'اخراجات کی اقسام',
        descriptionEn: 'Spending ranked by category',
        descriptionUr: 'مختلف اقسام کے لحاظ سے اخراجات',
        icon: PieChart,
      },
      {
        route: 'history',
        labelEn: 'History',
        labelUr: 'لین دین کی تاریخ',
        descriptionEn: 'Search and filter past transactions',
        descriptionUr: 'پرانے لین دین تلاش اور فلٹر کریں',
        icon: History,
      },
    ],
  },
  {
    id: 'ghar',
    route: 'home_hisab',
    labelEn: 'Ghar',
    labelUr: 'گھر کا حساب',
    descriptionEn: 'Household income, expenses & monthly budget',
    descriptionUr: 'گھر کی آمدنی، اخراجات اور ماہانہ بجٹ',
    children: [
      {
        route: 'home_hisab',
        labelEn: 'Ghar Ka Hisab',
        labelUr: 'گھر کا حساب کتاب',
        descriptionEn: 'Manage personal & home daily ledger',
        descriptionUr: 'گھر کا روزانہ آمد و خرچ ریکارڈ کریں',
        icon: Home,
      },
    ],
  },
  {
    id: 'maps',
    route: 'my_maps',
    labelEn: 'My Maps',
    labelUr: 'میرے نقشے',
    descriptionEn: 'Interactive saving challenge grids',
    descriptionUr: 'انٹرایکٹو بچت چیلنج گرڈز',
    children: [
      {
        route: 'my_maps',
        labelEn: 'My Maps',
        labelUr: 'میرے نقشے',
        descriptionEn: 'Open your existing My Maps section',
        descriptionUr: 'اپنے تمام بچت نقشے کھولیں',
        icon: MapIcon,
      },
    ],
  },
];

export const PROFILE_FOLDER_TREE: ProfileSubFolderDef[] = [
  {
    id: 'account',
    route: 'profile_account',
    labelEn: 'My Account',
    labelUr: 'میرا اکاؤنٹ',
    descriptionEn: 'Country, language, currency & optional local display settings',
    descriptionUr: 'ملک، زبان، کرنسی اور اختیاری مقامی ترتیبات',
    icon: User,
  },
  {
    id: 'backup',
    route: 'profile_backup',
    labelEn: 'Account & Backup',
    labelUr: 'اکاؤنٹ اور بیک اپ',
    descriptionEn: 'Local JSON backup, restore & no-login status',
    descriptionUr: 'مقامی JSON بیک اپ، بحالی اور اکاؤنٹ کی معلومات',
    icon: HardDrive,
    children: [
      {
        route: 'profile_create_account',
        labelEn: 'Create Account',
        labelUr: 'اکاؤنٹ بنائیں',
        descriptionEn: 'No login required — works directly on your device',
        descriptionUr: 'لاگ ان کی ضرورت نہیں — براہ راست استعمال کریں',
        icon: UserPlus,
      },
      {
        route: 'profile_sign_in',
        labelEn: 'Sign In',
        labelUr: 'سائن ان',
        descriptionEn: 'No password or sign-in needed for local records',
        descriptionUr: 'مقامی ریکارڈ کے لیے سائن ان ضروری نہیں',
        icon: LogIn,
      },
      {
        route: 'profile_cloud_backup',
        labelEn: 'Cloud Backup',
        labelUr: 'کلاؤڈ بیک اپ',
        descriptionEn: 'Local-only JSON export & restore details',
        descriptionUr: 'مقامی JSON بیک اپ اور بحالی کی تفصیل',
        icon: Cloud,
      },
    ],
  },
  {
    id: 'app_info',
    route: 'profile_app_info',
    labelEn: 'App Info',
    labelUr: 'ایپ کی معلومات',
    descriptionEn: 'Rate App, Privacy Policy, About, Contact & Sharing',
    descriptionUr: 'ایپ ریٹنگ، پرائیویسی پالیسی، تعارف اور رابطہ',
    icon: Info,
    children: [
      {
        route: 'profile_rate_app',
        labelEn: 'Rate App',
        labelUr: 'ایپ کو ریٹ کریں',
        descriptionEn: 'Send feedback or rating to support',
        descriptionUr: 'اپنی رائے یا فیڈ بیک ای میل کریں',
        icon: Star,
      },
      {
        route: 'profile_privacy',
        labelEn: 'Privacy Policy',
        labelUr: 'پرائیویسی پالیسی',
        descriptionEn: 'How your data stays strictly on your device',
        descriptionUr: 'آپ کا ڈیٹا کس طرح صرف آپ کے فون میں محفوظ رہتا ہے',
        icon: Shield,
      },
      {
        route: 'profile_about',
        labelEn: 'About Us',
        labelUr: 'ہمارے بارے میں',
        descriptionEn: 'About Apna Hisab Plus',
        descriptionUr: 'اپنا حساب پلس کا تعارف',
        icon: Info,
      },
      {
        route: 'profile_contact',
        labelEn: 'Contact Us',
        labelUr: 'ہم سے رابطہ کریں',
        descriptionEn: 'Preferred contact email & support',
        descriptionUr: 'رابطہ ای میل اور سپورٹ',
        icon: Mail,
      },
      {
        route: 'profile_share_rates',
        labelEn: 'Share Current Rates',
        labelUr: 'موجودہ ریٹس شیئر کریں',
        descriptionEn: 'Share Gold, Dollar, Petrol & Diesel rates on WhatsApp',
        descriptionUr: 'واٹس ایپ پر تازہ ریٹس شیئر کریں',
        icon: Share2,
      },
      {
        route: 'profile_whatsapp',
        labelEn: 'WhatsApp Share',
        labelUr: 'واٹس ایپ شیئر',
        descriptionEn: 'Copy or share account summary on WhatsApp',
        descriptionUr: 'اپنے اکاؤنٹ کا خلاصہ واٹس ایپ پر شیئر کریں',
        icon: MessageCircle,
      },
      {
        route: 'profile_intro',
        labelEn: 'View Introduction Again',
        labelUr: 'تعارف دوبارہ دیکھیں',
        descriptionEn: 'Replay the welcome introduction',
        descriptionUr: 'تعارفی گائیڈ دوبارہ دیکھیں',
        icon: Compass,
      },
    ],
  },
];

export function getFolderByRoute(route: RouteId): NavFolderDef | undefined {
  return NAVIGATION_FOLDERS.find((folder) => folder.route === route);
}

export function getCategoryForRoute(route: RouteId): NavCategoryId | undefined {
  if (route === 'map' || route === 'goal_detail') {
    return 'money_management';
  }
  if (route === 'profile' || route.startsWith('profile_')) {
    return 'reports_account';
  }
  const matchingFolder = NAVIGATION_FOLDERS.find(
    (folder) => folder.route === route || folder.children.some((child) => child.route === route)
  );
  if (!matchingFolder) return undefined;
  return NAVIGATION_CATEGORIES.find((category) =>
    category.folderIds.includes(matchingFolder.id)
  )?.id;
}
