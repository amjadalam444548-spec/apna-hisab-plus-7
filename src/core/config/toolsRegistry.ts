import {
  Coins,
  DollarSign,
  Fuel,
  Landmark,
  ShoppingBasket,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import type { RouteId } from '../types/types';
import { isOwnerMode } from './owner';

export interface ToolRegistryEntry {
  id: RouteId;
  row: 1 | 2;
  icon: LucideIcon;
  titleEn: string;
  titleUr: string;
  subtitleEn: string;
  subtitleUr: string;
  pakistanOnly?: boolean;
}

/**
 * Declarative registry for the homepage tools:
 * 1. DAILY RASHAN — Pakistan only (replaces Business on the Home page, hidden for public users)
 * 2. GOLD — Sona
 * 3. PETROL — Petrol
 * 4. DOLLAR — Currency (+ Currency Exchange)
 * 5. DIESEL — High Speed Diesel (HSD) Price Tracker
 * 6. HAJJ WA ZAKAT — Islamic Calculators
 */
export const MAIN_TOOLS_REGISTRY: ToolRegistryEntry[] = ([
  {
    id: 'daily_rashan',
    row: 1,
    icon: ShoppingBasket,
    titleEn: 'Daily Rashan',
    titleUr: 'روزانہ راشن',
    subtitleEn: 'Daily essentials',
    subtitleUr: 'روزمرہ راشن',
    pakistanOnly: true,
  },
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
    row: 2,
    icon: DollarSign,
    titleEn: 'Dollar',
    titleUr: 'ڈالر',
    subtitleEn: 'Currency exchange',
    subtitleUr: 'کرنسی تبادلہ',
  },
  {
    id: 'diesel',
    row: 2,
    icon: Truck,
    titleEn: 'Diesel',
    titleUr: 'ڈیزل',
    subtitleEn: 'HSD · OGRA ref rate',
    subtitleUr: 'HSD · اوگرا ریفرنس ریٹ',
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
] as ToolRegistryEntry[]).filter((entry) => {
  if (entry.id === 'daily_rashan' && !isOwnerMode()) {
    return false;
  }
  return true;
});

