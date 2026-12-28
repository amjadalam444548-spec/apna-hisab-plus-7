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
    title: 'Apna Hisab Plus – Gold, Petrol, Dollar aur Rashan',
    description:
      'Apna Hisab Plus par aaj Sone, Petrol, Dollar, Diesel aur Daily Rashan ke live rates dekhein aur apna ghar wa business hisab rakhein.',
    includeInSitemap: true,
    priority: '1.0',
    changefreq: 'daily',
  },
  daily_rashan: {
    route: 'daily_rashan',
    path: '/rashan',
    title: 'Aaj Rashan Ka Rate Pakistan | Apna Hisab Plus',
    description:
      'Pakistan ke 8 shehron ke liye aaj Sabzi, Phal, Atta, Cheeni, Gas aur Bijli ka taza Rashan rate check karein.',
    includeInSitemap: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  gold: {
    route: 'gold',
    path: '/gold',
    title: 'Aaj Sone Ka Rate Pakistan | Apna Hisab Plus',
    description:
      'Pakistan mein aaj 24K, 22K, 21K aur 18K Sone (Gold) ka live rate Tola, Gram aur Masha calculator ke sath check karein.',
    includeInSitemap: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  petrol: {
    route: 'petrol',
    path: '/petrol',
    title: 'Aaj Petrol Ka Rate Pakistan | Apna Hisab Plus',
    description:
      'Aaj Petrol ka rate Pakistan mein check karein, safar ka fuel kharch calculate karein aur gaari ka petrol log save rakhein.',
    includeInSitemap: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  dollar: {
    route: 'dollar',
    path: '/dollar',
    title: 'Aaj Dollar Ka Rate Pakistan | Apna Hisab Plus',
    description:
      'Aaj Dollar (USD to PKR) aur 12 global currencies ka live exchange rate check karein aur foran currency convert karein.',
    includeInSitemap: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  currency_exchange: {
    route: 'currency_exchange',
    path: '/currency-exchange',
    title: 'Currency Exchange Rate Today | Apna Hisab Plus',
    description:
      '12 currencies ke live exchange rates compare karein — USD, PKR, SAR, AED, GBP aur EUR ko aasani se convert karein.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'daily',
  },
  diesel: {
    route: 'diesel',
    path: '/diesel',
    title: 'Aaj Diesel Ka Rate Pakistan | Apna Hisab Plus',
    description:
      'Pakistan mein aaj High Speed Diesel (HSD) ka OGRA reference rate check karein aur diesel trip kharch calculate karein.',
    includeInSitemap: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  hajj_zakat: {
    route: 'hajj_zakat',
    path: '/hajj-zakat',
    title: 'Zakat aur Hajj Calculator | Apna Hisab Plus',
    description:
      'Apna Zakat (2.5% Nisab), Fitrana, Qurbani shares, Sadqa aur Hajj budget aasani aur privacy ke sath calculate karein.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  hajj: {
    route: 'hajj',
    path: '/hajj',
    title: 'Hajj aur Umrah Planner | Apna Hisab Plus',
    description:
      'Hajj aur Umrah ke liye apna bachat target set karein, deposits track karein aur complete savings plan banayein.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  education: {
    route: 'education',
    path: '/education',
    title: 'Education Fund aur Fees Planner | Apna Hisab Plus',
    description:
      'Bachon ki school, college ya university fees ke liye Education Fund savings target set karein aur monthly bachat track karein.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  savings: {
    route: 'savings',
    path: '/savings',
    title: 'Saving Money Tracker | Apna Hisab Plus',
    description:
      'Apni rozana ki bachat (Saving Money) track karein, deposits aur withdrawals ka record rakhein aur target poora karein.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  home_hisab: {
    route: 'home_hisab',
    path: '/home-hisab',
    title: 'Ghar Ka Hisab Kitab | Apna Hisab Plus',
    description:
      'Apne ghar ki rozana aamdani aur kharche (Home Hisab) record karein aur monthly budget ka accurate balance dekhein.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  business: {
    route: 'business',
    path: '/business',
    title: 'Karobar aur Business Hisab | Apna Hisab Plus',
    description:
      'Apni dukaan ya karobar ka sale, kharcha, munafa (Profit), Cash in Hand aur udhaar loan ka mukammal Business Hisab rakhein.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  map: {
    route: 'map',
    path: '/goals',
    title: 'Savings Goals aur Targets | Apna Hisab Plus',
    description:
      'Gold, Petrol, Dollar, Business, Education aur Saving Money ke tamam Savings Goals aur Total Saved ek jagah dekhein.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  my_maps: {
    route: 'my_maps',
    path: '/saving-maps',
    title: 'My Maps Saving Challenge | Apna Hisab Plus',
    description:
      'Apni pasand ke target ke liye interactive Saving Maps challenge grid banayein aur rozana ki bachat mark karein.',
    includeInSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  goal_detail: {
    route: 'goal_detail',
    path: '/goals',
    title: 'Goal Details aur Savings | Apna Hisab Plus',
    description:
      'Apne selected goal ki bachat progress, deposits, withdrawals aur target deadline ki tafseel ek jagah check karein.',
    includeInSitemap: false,
  },
  insights: {
    route: 'insights',
    path: '/insights',
    title: 'Hisab Insights aur Summary | Apna Hisab Plus',
    description:
      'Apne ghar aur business hisab ke charts, monthly summary aur kharchon ka mukammal financial insight dekhein.',
    includeInSitemap: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  history: {
    route: 'history',
    path: '/history',
    title: 'Transaction History | Apna Hisab Plus',
    description:
      'Apni tamam aamdani, kharche aur bachat transactions ki purani history search aur filter ke sath check karein.',
    includeInSitemap: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  profile: {
    route: 'profile',
    path: '/profile',
    title: 'Settings aur Backup | Apna Hisab Plus',
    description:
      'Apna Hisab Plus ki language, currency, JSON backup, WhatsApp rate sharing aur privacy settings manage karein.',
    includeInSitemap: true,
    priority: '0.6',
    changefreq: 'monthly',
  },
};

const PATH_ALIASES: Record<string, RouteId> = {
  '/': 'home',
  '/rashan': 'daily_rashan',
  '/daily-rashan': 'daily_rashan',
  '/gold': 'gold',
  '/gold-calculator': 'gold',
  '/petrol': 'petrol',
  '/petrol-calculator': 'petrol',
  '/dollar': 'dollar',
  '/currency-converter': 'dollar',
  '/currency-exchange': 'currency_exchange',
  '/diesel': 'diesel',
  '/diesel-calculator': 'diesel',
  '/hajj-zakat': 'hajj_zakat',
  '/zakat-calculator': 'hajj_zakat',
  '/hajj': 'hajj',
  '/education': 'education',
  '/education-fund': 'education',
  '/savings': 'savings',
  '/home-hisab': 'home_hisab',
  '/personal-hisab': 'home_hisab',
  '/business': 'business',
  '/business-hisab': 'business',
  '/goals': 'map',
  '/savings-goals': 'map',
  '/saving-maps': 'my_maps',
  '/my-maps': 'my_maps',
  '/insights': 'insights',
  '/history': 'history',
  '/profile': 'profile',
};

const QUERY_TO_ROUTE: Record<string, RouteId> = {
  home: 'home',
  daily_rashan: 'daily_rashan',
  rashan: 'daily_rashan',
  gold: 'gold',
  petrol: 'petrol',
  dollar: 'dollar',
  currency_exchange: 'currency_exchange',
  diesel: 'diesel',
  business: 'business',
  home_hisab: 'home_hisab',
  hajj_zakat: 'hajj_zakat',
  hajj: 'hajj',
  education: 'education',
  map: 'map',
  goals: 'map',
  my_maps: 'my_maps',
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
