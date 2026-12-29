import type { RouteId } from '../types/types';

/**
 * Single-source-of-truth URL path & SEO metadata registry for Apna Hisab Plus.
 * Every tool has its own clean, indexable URL (e.g. /rashan, /gold, /dollar, /petrol),
 * a unique page title, and a unique 1-line description combining Urdu and English words.
 */
export interface RouteSeoMeta {
  route: RouteId;
  path: string; // clean browser URL path e.g. '/gold' (home is '/')
  title: string;
  description: string;
  includeInSitemap?: boolean;
  noindex?: boolean;
  priority?: string;
  changefreq?: 'daily' | 'weekly' | 'monthly';
}

export const SITE_ORIGIN = 'https://apnahisabplus.com';
export const OG_IMAGE_URL = `${SITE_ORIGIN}/og-image.png`;

export const ROUTE_SEO_META: Record<RouteId, RouteSeoMeta> = {
  home: {
    route: 'home',
    path: '/',
    title: 'Apna Hisab Plus – Gold, Petrol, Dollar & Rashan Rate Today',
    description:
      'Check today Gold, Petrol, Dollar, Diesel, and Rashan rates in Pakistan and manage your Ghar, Business, Saving, Hajj and Zakat hisab.',
    includeInSitemap: true,
    priority: '1.0',
    changefreq: 'daily',
  },
  rates_folder: {
    route: 'rates_folder',
    path: '/rates',
    title: 'Rate Update in Pakistan Today | Apna Hisab Plus',
    description:
      'Browse today official Gold, Dollar, Petrol, Diesel, Rashan Rate, and Currency Exchange rates in Pakistan in one folder.',
    includeInSitemap: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  daily_rashan: {
    route: 'daily_rashan',
    path: '/rashan-rate',
    title: 'Rashan Rate in Pakistan Today | Apna Hisab Plus',
    description:
      'Check today Sabzi, Phal, Atta, Cheeni, Gas and Bijli rashan rates across 8 Pakistani cities on Apna Hisab Plus.',
    includeInSitemap: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  gold: {
    route: 'gold',
    path: '/gold-rate',
    title: 'Gold Rate in Pakistan Today | Apna Hisab Plus',
    description:
      'Check today 24K, 22K, 21K and 18K Gold rate in Pakistan per tola, gram, and masha with an accurate gold calculator.',
    includeInSitemap: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  petrol: {
    route: 'petrol',
    path: '/petrol-rate',
    title: 'Petrol Rate in Pakistan Today | Apna Hisab Plus',
    description:
      'Check today official OGRA Petrol rate in Pakistan per litre, calculate trip fuel cost, and keep your petrol log.',
    includeInSitemap: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  dollar: {
    route: 'dollar',
    path: '/dollar-rate',
    title: 'Dollar Rate in Pakistan Today | Apna Hisab Plus',
    description:
      'Check today USD to PKR Dollar rate in Pakistan from SBP sources and convert 12 major currencies instantly.',
    includeInSitemap: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  currency_exchange: {
    route: 'currency_exchange',
    path: '/currency-exchange',
    title: 'Currency Exchange Rate in Pakistan Today | Apna Hisab Plus',
    description:
      'Compare live exchange rates for USD, PKR, SAR, AED, GBP, EUR and 12 currencies with an easy converter.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'daily',
  },
  diesel: {
    route: 'diesel',
    path: '/diesel-rate',
    title: 'Diesel Rate in Pakistan Today | Apna Hisab Plus',
    description:
      'Check today official OGRA High Speed Diesel (HSD) rate in Pakistan per litre and calculate diesel trip expenses.',
    includeInSitemap: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  hajj_umrah_folder: {
    route: 'hajj_umrah_folder',
    path: '/hajj-umrah',
    title: 'Hajj, Umrah, Zakat & Qurbani Tools | Apna Hisab Plus',
    description:
      'Open Hajj and Umrah savings planner plus Zakat, Fitrana, Qurbani, Sadqa and Hajj cost calculators in one folder.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  hajj_zakat: {
    route: 'hajj_zakat',
    path: '/hajj-zakat',
    title: 'Zakat, Fitrana, Qurbani & Hajj Calculator | Apna Hisab Plus',
    description:
      'Calculate Zakat (2.5% Nisab), Fitrana, Qurbani shares, Sadqa, and Hajj expenses privately on your device.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  hajj: {
    route: 'hajj',
    path: '/hajj',
    title: 'Hajj and Umrah Planner | Apna Hisab Plus',
    description:
      'Set your Hajj and Umrah savings target, track deposits, and manage your complete pilgrimage savings plan.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  saving_folder: {
    route: 'saving_folder',
    path: '/saving',
    title: 'Saving Money Tools | Apna Hisab Plus',
    description:
      'Access Saving Money Tracker, Savings Goals, and Education Fund planner together in one clean folder.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  education: {
    route: 'education',
    path: '/education',
    title: 'Education Fund & Fees Planner | Apna Hisab Plus',
    description:
      'Plan school, college, and university fees with an Education Fund savings goal and monthly deposit tracker.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  savings: {
    route: 'savings',
    path: '/savings',
    title: 'Saving Money Tracker | Apna Hisab Plus',
    description:
      'Track daily savings deposits and withdrawals, monitor targets, and build consistent saving habits.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  home_hisab: {
    route: 'home_hisab',
    path: '/ghar',
    title: 'Ghar Ka Hisab Kitab | Apna Hisab Plus',
    description:
      'Record daily household income and expenses (Ghar Ka Hisab) and track your accurate monthly home budget.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  business: {
    route: 'business',
    path: '/business',
    title: 'Business Hisab & Shop Ledger | Apna Hisab Plus',
    description:
      'Manage shop sales, purchases, expenses, net profit, cash in hand, and customer credit loans privately.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  business_earning: {
    route: 'business_earning',
    path: '/business/earning',
    title: "Today's Earning – Business Hisab | Apna Hisab Plus",
    description:
      'Record and track daily business sales and earnings in your private local shop ledger.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  business_expense: {
    route: 'business_expense',
    path: '/business/expense',
    title: "Today's Expense – Business Hisab | Apna Hisab Plus",
    description:
      'Track daily shop purchases, bills, and business expenses privately on your device.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  business_profit: {
    route: 'business_profit',
    path: '/business/profit',
    title: "Today's Profit – Business Hisab | Apna Hisab Plus",
    description:
      'Review net profit and loss calculations across your business earnings and expenses.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  business_loan_given: {
    route: 'business_loan_given',
    path: '/business/loan-given',
    title: 'Loan Given (Udhar Diya) – Business Hisab | Apna Hisab Plus',
    description:
      'Track customer credit, loans given, and repayments received inside Business Hisab.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  business_loan_taken: {
    route: 'business_loan_taken',
    path: '/business/loan-taken',
    title: 'Loan Taken (Udhar Liya) – Business Hisab | Apna Hisab Plus',
    description:
      'Track supplier credit, loans taken, and repayments made inside Business Hisab.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  business_cash: {
    route: 'business_cash',
    path: '/business/cash',
    title: 'How Much Money? – Cash Balance | Apna Hisab Plus',
    description:
      'Check your live business cash balance combining opening cash, earnings, expenses, and loans.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  map: {
    route: 'map',
    path: '/goals',
    title: 'Savings Goals & Targets | Apna Hisab Plus',
    description:
      'Track Gold, Petrol, Dollar, Business, Education, and Saving Money goals and total saved balance in one place.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  my_maps: {
    route: 'my_maps',
    path: '/maps',
    title: 'My Maps Saving Challenge | Apna Hisab Plus',
    description:
      'Create interactive saving maps challenge grids for your personal goals and check off deposits step by step.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  goal_detail: {
    route: 'goal_detail',
    path: '/goals',
    title: 'Goal Details & Savings | Apna Hisab Plus',
    description:
      'View detailed savings progress, deposits, withdrawals, and target deadline for your selected goal.',
    includeInSitemap: false,
    noindex: true,
  },
  insights: {
    route: 'insights',
    path: '/insights',
    title: 'Financial Insights & Summary | Apna Hisab Plus',
    description:
      'View charts, monthly summaries, and spending insights across your household and business accounts.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  insights_weekly: {
    route: 'insights_weekly',
    path: '/insights/weekly-spending',
    title: 'Weekly Spending – Insights | Apna Hisab Plus',
    description:
      'See your last 7 days spending breakdown calculated privately from your recorded entries.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.6',
    changefreq: 'weekly',
  },
  insights_top_category: {
    route: 'insights_top_category',
    path: '/insights/top-category',
    title: 'Top Category – Insights | Apna Hisab Plus',
    description:
      'Identify your highest expense category and percentage share of total spending.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.6',
    changefreq: 'weekly',
  },
  insights_most_used_tool: {
    route: 'insights_most_used_tool',
    path: '/insights/most-used-tool',
    title: 'Most Used Tool – Insights | Apna Hisab Plus',
    description:
      'Check which Apna Hisab Plus tool has the most recorded entries on your device.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.6',
    changefreq: 'weekly',
  },
  insights_budget_health: {
    route: 'insights_budget_health',
    path: '/insights/budget-health',
    title: 'Budget Health – Insights | Apna Hisab Plus',
    description:
      'Review income versus spending and savings ratios to keep your budget balanced.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.6',
    changefreq: 'weekly',
  },
  insights_savings_progress: {
    route: 'insights_savings_progress',
    path: '/insights/savings-goal-progress',
    title: 'Savings Goal Progress – Insights | Apna Hisab Plus',
    description:
      'Track percentage completion and total deposits across every active savings goal.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.6',
    changefreq: 'weekly',
  },
  insights_income_expense: {
    route: 'insights_income_expense',
    path: '/insights/income-vs-expense',
    title: 'Income vs Expense – Insights | Apna Hisab Plus',
    description:
      'Compare 6-month income, expense, and savings trends in a clean chart.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.6',
    changefreq: 'weekly',
  },
  insights_category_breakdown: {
    route: 'insights_category_breakdown',
    path: '/insights/category-breakdown',
    title: 'Category Breakdown – Insights | Apna Hisab Plus',
    description:
      'See every expense category ranked by amount and share of your total spending.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.6',
    changefreq: 'weekly',
  },
  history: {
    route: 'history',
    path: '/history',
    title: 'Transaction History | Apna Hisab Plus',
    description:
      'Search and filter all recorded income, expense, and savings transactions in your local history.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  profile: {
    route: 'profile',
    path: '/profile',
    title: 'Profile & Settings | Apna Hisab Plus',
    description:
      'Open My Account, My Maps, Account & Backup, and App Info inside Apna Hisab Plus.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.5',
    changefreq: 'monthly',
  },
  profile_account: {
    route: 'profile_account',
    path: '/profile/my-account',
    title: 'My Account & Region Settings | Apna Hisab Plus',
    description:
      'Change country, language, currency, city, gold unit, and optional local display preferences.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.5',
    changefreq: 'monthly',
  },
  profile_backup: {
    route: 'profile_backup',
    path: '/profile/backup',
    title: 'Account & Backup (Local JSON) | Apna Hisab Plus',
    description:
      'Export and restore local JSON backups safely with no cloud database or login required.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.5',
    changefreq: 'monthly',
  },
  profile_create_account: {
    route: 'profile_create_account',
    path: '/profile/backup/create-account',
    title: 'Create Account (No Login Required) | Apna Hisab Plus',
    description:
      'Apna Hisab Plus works immediately on your device without creating an account or password.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.4',
    changefreq: 'monthly',
  },
  profile_sign_in: {
    route: 'profile_sign_in',
    path: '/profile/backup/sign-in',
    title: 'Sign In (No Login Required) | Apna Hisab Plus',
    description:
      'Apna Hisab Plus keeps all records locally with zero login or remote authentication required.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.4',
    changefreq: 'monthly',
  },
  profile_cloud_backup: {
    route: 'profile_cloud_backup',
    path: '/profile/backup/cloud-backup',
    title: 'Cloud Backup & Local JSON Export | Apna Hisab Plus',
    description:
      'Learn how backup works on Apna Hisab Plus and export or restore your local JSON backup file.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.4',
    changefreq: 'monthly',
  },
  profile_app_info: {
    route: 'profile_app_info',
    path: '/profile/app-info',
    title: 'App Info & Support | Apna Hisab Plus',
    description:
      'Access Rate App, Privacy Policy, About Us, Contact Us, Share Current Rates, and WhatsApp Share.',
    includeInSitemap: true,
    priority: '0.5',
    changefreq: 'monthly',
  },
  profile_rate_app: {
    route: 'profile_rate_app',
    path: '/profile/app-info/rate-app',
    title: 'Rate Apna Hisab Plus | Apna Hisab Plus',
    description:
      'Share feedback or rate your experience using Apna Hisab Plus via direct support email.',
    includeInSitemap: true,
    priority: '0.4',
    changefreq: 'monthly',
  },
  profile_privacy: {
    route: 'profile_privacy',
    path: '/profile/app-info/privacy-policy',
    title: 'Privacy Policy | Apna Hisab Plus',
    description:
      'Read how Apna Hisab Plus stores records strictly on your device with no ads or cloud database.',
    includeInSitemap: true,
    priority: '0.5',
    changefreq: 'monthly',
  },
  profile_about: {
    route: 'profile_about',
    path: '/profile/app-info/about',
    title: 'About Us | Apna Hisab Plus',
    description:
      'Learn about Apna Hisab Plus — personal, household, business, and Pakistan market rate tools.',
    includeInSitemap: true,
    priority: '0.5',
    changefreq: 'monthly',
  },
  profile_contact: {
    route: 'profile_contact',
    path: '/profile/app-info/contact',
    title: 'Contact Us | Apna Hisab Plus',
    description:
      'Save your preferred contact email or reach Apna Hisab Plus support directly.',
    includeInSitemap: true,
    priority: '0.5',
    changefreq: 'monthly',
  },
  profile_share_rates: {
    route: 'profile_share_rates',
    path: '/profile/app-info/share-rates',
    title: 'Share Current Rates on WhatsApp | Apna Hisab Plus',
    description:
      'Share today official Gold, Dollar, Petrol, Diesel, and market rates on WhatsApp.',
    includeInSitemap: true,
    priority: '0.5',
    changefreq: 'daily',
  },
  profile_whatsapp: {
    route: 'profile_whatsapp',
    path: '/profile/app-info/whatsapp',
    title: 'WhatsApp Share Summary | Apna Hisab Plus',
    description:
      'Copy or share your selected account summary directly on WhatsApp.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.4',
    changefreq: 'monthly',
  },
  profile_intro: {
    route: 'profile_intro',
    path: '/profile/app-info/intro',
    title: 'View Introduction Again | Apna Hisab Plus',
    description:
      'Replay the quick welcome guide for Apna Hisab Plus tools and privacy settings.',
    includeInSitemap: false,
    noindex: true,
    priority: '0.4',
    changefreq: 'monthly',
  },
};

const PATH_ALIASES: Record<string, RouteId> = {
  '/': 'home',
  '/dashboard': 'home',
  '/rates': 'rates_folder',
  '/rate-update': 'rates_folder',
  '/rashan-rate': 'daily_rashan',
  '/rashan': 'daily_rashan',
  '/daily-rashan': 'daily_rashan',
  '/gold-rate': 'gold',
  '/gold': 'gold',
  '/gold-calculator': 'gold',
  '/petrol-rate': 'petrol',
  '/petrol': 'petrol',
  '/petrol-calculator': 'petrol',
  '/dollar-rate': 'dollar',
  '/dollar': 'dollar',
  '/currency-converter': 'dollar',
  '/currency-exchange': 'currency_exchange',
  '/diesel-rate': 'diesel',
  '/diesel': 'diesel',
  '/diesel-calculator': 'diesel',
  '/hajj-umrah': 'hajj_umrah_folder',
  '/hajj-and-umrah': 'hajj_umrah_folder',
  '/hajj-zakat': 'hajj_zakat',
  '/zakat-calculator': 'hajj_zakat',
  '/qurbani': 'hajj_zakat',
  '/hajj': 'hajj',
  '/umrah': 'hajj',
  '/saving': 'saving_folder',
  '/saving-tools': 'saving_folder',
  '/saving-money-tools': 'saving_folder',
  '/education': 'education',
  '/education-fund': 'education',
  '/savings': 'savings',
  '/ghar': 'home_hisab',
  '/home-hisab': 'home_hisab',
  '/personal-hisab': 'home_hisab',
  '/business': 'business',
  '/business-hisab': 'business',
  '/business/earning': 'business_earning',
  '/business/expense': 'business_expense',
  '/business/profit': 'business_profit',
  '/business/loan-given': 'business_loan_given',
  '/business/loan-taken': 'business_loan_taken',
  '/business/cash': 'business_cash',
  '/goals': 'map',
  '/savings-goals': 'map',
  '/maps': 'my_maps',
  '/saving-maps': 'my_maps',
  '/my-maps': 'my_maps',
  '/insights': 'insights',
  '/insights/weekly-spending': 'insights_weekly',
  '/insights/top-category': 'insights_top_category',
  '/insights/most-used-tool': 'insights_most_used_tool',
  '/insights/budget-health': 'insights_budget_health',
  '/insights/savings-goal-progress': 'insights_savings_progress',
  '/insights/income-vs-expense': 'insights_income_expense',
  '/insights/category-breakdown': 'insights_category_breakdown',
  '/history': 'history',
  '/profile': 'profile',
  '/profile/my-account': 'profile_account',
  '/profile/backup': 'profile_backup',
  '/profile/backup/create-account': 'profile_create_account',
  '/profile/backup/sign-in': 'profile_sign_in',
  '/profile/backup/cloud-backup': 'profile_cloud_backup',
  '/profile/app-info': 'profile_app_info',
  '/profile/app-info/rate-app': 'profile_rate_app',
  '/profile/app-info/privacy-policy': 'profile_privacy',
  '/profile/app-info/about': 'profile_about',
  '/profile/app-info/contact': 'profile_contact',
  '/profile/app-info/share-rates': 'profile_share_rates',
  '/profile/app-info/whatsapp': 'profile_whatsapp',
  '/profile/app-info/intro': 'profile_intro',
};

const QUERY_TO_ROUTE: Record<string, RouteId> = {
  home: 'home',
  rates: 'rates_folder',
  rates_folder: 'rates_folder',
  daily_rashan: 'daily_rashan',
  rashan: 'daily_rashan',
  gold: 'gold',
  petrol: 'petrol',
  dollar: 'dollar',
  currency_exchange: 'currency_exchange',
  diesel: 'diesel',
  business: 'business',
  business_earning: 'business_earning',
  business_expense: 'business_expense',
  business_profit: 'business_profit',
  business_loan_given: 'business_loan_given',
  business_loan_taken: 'business_loan_taken',
  business_cash: 'business_cash',
  home_hisab: 'home_hisab',
  ghar: 'home_hisab',
  hajj_umrah: 'hajj_umrah_folder',
  hajj_umrah_folder: 'hajj_umrah_folder',
  hajj_zakat: 'hajj_zakat',
  hajj: 'hajj',
  saving: 'saving_folder',
  saving_folder: 'saving_folder',
  education: 'education',
  map: 'map',
  goals: 'map',
  my_maps: 'my_maps',
  maps: 'my_maps',
  savings: 'savings',
  insights: 'insights',
  insights_weekly: 'insights_weekly',
  insights_top_category: 'insights_top_category',
  insights_most_used_tool: 'insights_most_used_tool',
  insights_budget_health: 'insights_budget_health',
  insights_savings_progress: 'insights_savings_progress',
  insights_income_expense: 'insights_income_expense',
  insights_category_breakdown: 'insights_category_breakdown',
  history: 'history',
  profile: 'profile',
  profile_account: 'profile_account',
  profile_backup: 'profile_backup',
  profile_create_account: 'profile_create_account',
  profile_sign_in: 'profile_sign_in',
  profile_cloud_backup: 'profile_cloud_backup',
  profile_app_info: 'profile_app_info',
  profile_rate_app: 'profile_rate_app',
  profile_privacy: 'profile_privacy',
  profile_about: 'profile_about',
  profile_contact: 'profile_contact',
  profile_share_rates: 'profile_share_rates',
  profile_whatsapp: 'profile_whatsapp',
  profile_intro: 'profile_intro',
};

export interface ResolvedRouteLocation {
  route: RouteId;
  goalId?: string;
  isLegacyQuery?: boolean;
}

function normalizePathname(raw: string): string {
  const cleaned = raw.trim().replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned.toLowerCase();
}

/**
 * Returns the canonical URL pathname for any app route (e.g. '/rashan', '/gold', '/goals/hajj').
 */
export function getRoutePath(route: RouteId, goalId?: string): string {
  if (route === 'goal_detail' && goalId) {
    return `/goals/${encodeURIComponent(goalId)}`;
  }
  return ROUTE_SEO_META[route]?.path ?? '/';
}

/**
 * Resolves the active route (and optional goalId) from a URL pathname or legacy `/?tool=...` query.
 * Returns null only when on the bare root `/` with no query parameter.
 */
export function resolveRouteLocationFromUrl(
  pathname?: string,
  search?: string
): ResolvedRouteLocation | null {
  if (typeof window === 'undefined' && pathname === undefined) return null;
  try {
    const rawPath = pathname ?? window.location.pathname;
    const rawSearch = search ?? window.location.search;
    const tool = new URLSearchParams(rawSearch).get('tool');

    if (tool && tool in QUERY_TO_ROUTE) {
      return { route: QUERY_TO_ROUTE[tool], isLegacyQuery: true };
    }

    const norm = normalizePathname(rawPath);
    if (norm === '/') return null;

    if (norm.startsWith('/goals/')) {
      const id = decodeURIComponent(rawPath.replace(/\/+$/, '').slice('/goals/'.length)).trim();
      if (id) {
        return { route: 'goal_detail', goalId: id };
      }
      return { route: 'map' };
    }

    const matched = PATH_ALIASES[norm];
    if (matched) {
      return { route: matched };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Backward-compatible helper returning only the RouteId from the current URL.
 */
export function resolveInitialRouteFromUrl(): RouteId | null {
  return resolveRouteLocationFromUrl()?.route ?? null;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Synchronize document title, 1-line Urdu+English meta description, OpenGraph/Twitter tags,
 * and canonical URL whenever the active tool/page route changes.
 */
export function applyRouteSeoMetadata(route: RouteId, goalId?: string): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const meta = ROUTE_SEO_META[route] ?? ROUTE_SEO_META.home;
  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'robots', meta.noindex ? 'noindex, nofollow' : 'index, follow');
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:image', OG_IMAGE_URL);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);
  upsertMeta('name', 'twitter:image', OG_IMAGE_URL);

  const canonicalPath = getRoutePath(route, goalId);
  const canonicalUrl = `${window.location.origin}${canonicalPath}`;
  upsertMeta('property', 'og:url', canonicalUrl);

  let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);
}
