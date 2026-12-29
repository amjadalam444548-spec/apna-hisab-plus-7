import type { RouteId } from '../types';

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
  priority?: string;
  changefreq?: 'daily' | 'weekly' | 'monthly';
}

export const SITE_ORIGIN = 'https://apnahisabplus.com';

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
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  home_hisab: {
    route: 'home_hisab',
    path: '/ghar',
    title: 'Ghar Ka Hisab Kitab | Apna Hisab Plus',
    description:
      'Record daily household income and expenses (Ghar Ka Hisab) and track your accurate monthly home budget.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  business: {
    route: 'business',
    path: '/business',
    title: 'Business Hisab & Shop Ledger | Apna Hisab Plus',
    description:
      'Manage shop sales, purchases, expenses, net profit, cash in hand, and customer credit loans privately.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  map: {
    route: 'map',
    path: '/goals',
    title: 'Savings Goals & Targets | Apna Hisab Plus',
    description:
      'Track Gold, Petrol, Dollar, Business, Education, and Saving Money goals and total saved balance in one place.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  my_maps: {
    route: 'my_maps',
    path: '/maps',
    title: 'My Maps Saving Challenge | Apna Hisab Plus',
    description:
      'Create interactive saving maps challenge grids for your personal goals and check off deposits step by step.',
    includeInSitemap: true,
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
  },
  insights: {
    route: 'insights',
    path: '/insights',
    title: 'Financial Insights & Summary | Apna Hisab Plus',
    description:
      'View charts, monthly summaries, and spending insights across your household and business accounts.',
    includeInSitemap: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  history: {
    route: 'history',
    path: '/history',
    title: 'Transaction History | Apna Hisab Plus',
    description:
      'Search and filter all recorded income, expense, and savings transactions in your local history.',
    includeInSitemap: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  profile: {
    route: 'profile',
    path: '/profile',
    title: 'Profile, Settings & Backup | Apna Hisab Plus',
    description:
      'Manage language, currency, JSON backup, WhatsApp rate sharing, and privacy settings in Apna Hisab Plus.',
    includeInSitemap: false,
    priority: '0.5',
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
  '/goals': 'map',
  '/savings-goals': 'map',
  '/maps': 'my_maps',
  '/saving-maps': 'my_maps',
  '/my-maps': 'my_maps',
  '/insights': 'insights',
  '/history': 'history',
  '/profile': 'profile',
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
  history: 'history',
  profile: 'profile',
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
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);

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
