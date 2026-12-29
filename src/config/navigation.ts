import {
  BarChart3,
  Briefcase,
  CircleDollarSign,
  Coins,
  Compass,
  DollarSign,
  Fuel,
  GraduationCap,
  History,
  Home,
  Landmark,
  Map as MapIcon,
  PiggyBank,
  ShoppingBasket,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import type { RouteId } from '../types';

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

/**
 * Exact file-folder navigation order requested for Apna Hisab Plus:
 * 1. Dashboard (handled as root item at top of FileFolderMenu)
 * 2. Rate Update
 * 3. Hajj and Umrah
 * 4. Saving Money Tools
 * 5. Business
 * 6. Insights
 * 7. Ghar
 * 8. My Maps
 */
export const NAVIGATION_FOLDERS: NavFolderDef[] = [
  {
    id: 'rates',
    route: 'rates_folder',
    labelEn: 'Rate Update',
    labelUr: 'ریٹ اپڈیٹ',
    descriptionEn: 'Official Gold, Dollar, Petrol, Diesel, Rashan & Currency rates',
    descriptionUr: 'سونا، ڈالر، پیٹرول، ڈیزل، راشن اور کرنسی کے تازہ ریٹس',
    children: [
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
    ],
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
    descriptionEn: 'Saving Money tracker, Savings Goals & Education Fund',
    descriptionUr: 'بچت ٹریکر، بچت اہداف اور تعلیمی فنڈ پلانر',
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
        route: 'map',
        labelEn: 'Savings Goals',
        labelUr: 'بچت اہداف',
        descriptionEn: 'Track all your goals and total saved balance',
        descriptionUr: 'تمام اہداف اور کل بچت ایک جگہ دیکھیں',
        icon: Compass,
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
        descriptionEn: 'Visual breakdown of income, spending & savings',
        descriptionUr: 'آمدنی، اخراجات اور بچت کا تفصیلی جائزہ',
        icon: BarChart3,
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

export function getFolderByRoute(route: RouteId): NavFolderDef | undefined {
  return NAVIGATION_FOLDERS.find((folder) => folder.route === route);
}
