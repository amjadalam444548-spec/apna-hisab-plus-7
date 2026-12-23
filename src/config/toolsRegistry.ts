import {
  Bitcoin,
  Briefcase,
  Coins,
  DollarSign,
  Fuel,
  Landmark,
  type LucideIcon,
} from 'lucide-react';
import type { RouteId } from '../types';

export interface ToolRegistryEntry {
  id: RouteId;
  row: 1 | 2;
  icon: LucideIcon;
  titleEn: string;
  titleUr: string;
  subtitleEn: string;
  subtitleUr: string;
}

/**
 * Declarative registry for the six homepage tools:
 * 1. GOLD — Sona
 * 2. PETROL — Petrol
 * 3. DOLLAR — Currency (+ Currency Exchange)
 * 4. CRYPTO / USDT — Live Crypto Rates
 * 5. HAJJ WA ZAKAT — Islamic Calculators
 * 6. BUSINESS HISAB — Daily Hisab
 */
export const MAIN_TOOLS_REGISTRY: ToolRegistryEntry[] = [
  {
    id: 'gold',
    row: 1,
    icon: Coins,
    titleEn: 'Gold',
    titleUr: 'سونا',
    subtitleEn: 'Sona · Live rate',
    subtitleUr: 'سونا · لائیو ریٹ',
  },
  {
    id: 'petrol',
    row: 1,
    icon: Fuel,
    titleEn: 'Petrol',
    titleUr: 'پیٹرول',
    subtitleEn: 'Fuel rate & calc',
    subtitleUr: 'لیٹر اور خرچ حساب',
  },
  {
    id: 'dollar',
    row: 1,
    icon: DollarSign,
    titleEn: 'Dollar',
    titleUr: 'ڈالر',
    subtitleEn: 'Currency exchange',
    subtitleUr: 'کرنسی تبادلہ',
  },
  {
    id: 'crypto',
    row: 2,
    icon: Bitcoin,
    titleEn: 'Crypto / USDT',
    titleUr: 'کرپٹو / USDT',
    subtitleEn: 'BTC, ETH, USDT live',
    subtitleUr: 'BTC / ETH / USDT ریٹ',
  },
  {
    id: 'hajj_zakat',
    row: 2,
    icon: Landmark,
    titleEn: 'Hajj wa Zakat',
    titleUr: 'حج و زکوٰۃ',
    subtitleEn: 'Zakat, Fitrana, Qurbani',
    subtitleUr: 'زکوٰۃ، فطرانہ، قربانی',
  },
  {
    id: 'business',
    row: 2,
    icon: Briefcase,
    titleEn: 'Business Hisab',
    titleUr: 'کاروبار حساب',
    subtitleEn: 'Daily Hisab & P&L',
    subtitleUr: 'روزانہ حساب و نفع نقصان',
  },
];
