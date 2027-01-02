import type { Language } from '../types/types';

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
  | 'welcome'
  | 'gold'
  | 'petrol'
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
      id: 'welcome',
      title: 'Welcome to Apna Hisab Plus',
      subtitle:
        'Your daily companion for financial information, market updates, and smarter everyday decisions.',
      bullets: [
        'Track live Gold, Petrol, Diesel, and Dollar reference rates in one place.',
        'Keep personal household budgets and business accounts separate and organized.',
        'Plan Zakat, Hajj, Umrah, education, and custom savings goals with clarity.',
        'Fast, ad-free, and local-first — your records stay private in your browser.',
      ],
    },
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
        'Official Pakistan OGRA petrol price per litre (with regional rate notices).',
        'Calculate trip distance, fuel needed, and total cost instantly.',
        'Record and review vehicle fuel logs saved on your device.',
        'Follow real Pakistan petrol price history with no fabricated rates.',
      ],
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
        'High Speed Diesel (HSD) Price Tracker with OGRA notification PDF links.',
        'Zakat, Fitrana, Qurbani, Sadqa, and Hajj/Umrah planning calculators.',
        'My Maps interactive saving grids and flexible savings goals.',
      ],
      note: 'Ad-free with no visitor login required. Personal financial records stay in your browser LocalStorage, while public market rates use external APIs and Firestore. Export JSON backups regularly from Profile & Settings.',
    },
  ],
};

export function getOnboardingStrings(_lang: Language = 'en'): OnboardingUIStrings {
  // Onboarding screens are always presented in English per approved update requirements.
  return EN_UI;
}
