import type { RouteId } from '../types';

/**
 * Pure SEO metadata registry and dynamic URL resolver for Apna Hisab Plus.
 * - Never invents a domain name or hardcoded canonical URL.
 * - Uses window.location.origin dynamically at runtime.
 * - Lists ONLY real, implemented routes.
 */
export interface RouteSeoMeta {
  route: RouteId;
  slug: string; // empty string for home ('/'), otherwise static guide path e.g. '/gold-calculator/'
  title: string;
  description: string;
}

export const ROUTE_SEO_META: Partial<Record<RouteId, RouteSeoMeta>> = {
  home: {
    route: 'home',
    slug: '/',
    title: 'Apna Hisab Plus – Gold, Petrol, Currency & Hisab App',
    description:
      'Manage daily personal and business accounts, live gold, petrol, and USD rates, Zakat, Hajj savings, and My Maps locally in your browser with zero ads.',
  },
  gold: {
    route: 'gold',
    slug: '/gold-calculator/',
    title: 'Gold Calculator (24K, 22K, 21K, 18K) – Apna Hisab Plus',
    description:
      'Calculate live gold value in Tola, Masha, Ratti, 10g, Gram, and Troy Oz for 24K, 22K, 21K, and 18K purity with saved local history.',
  },
  petrol: {
    route: 'petrol',
    slug: '/petrol-calculator/',
    title: 'Petrol Calculator & Fuel Log – Apna Hisab Plus',
    description:
      'Calculate petrol cost per trip using Pakistan OGRA rates or custom per-litre prices, and keep vehicle fuel logs stored locally.',
  },
  dollar: {
    route: 'dollar',
    slug: '/currency-converter/',
    title: 'USD & Currency Converter (12 Currencies) – Apna Hisab Plus',
    description:
      'Convert USD, PKR, SAR, AED, GBP, EUR, INR, TRY, IDR, MYR, BDT, and KWD with live mid-market reference exchange rates.',
  },
  currency_exchange: {
    route: 'currency_exchange',
    slug: '/currency-converter/',
    title: 'Currency Exchange Calculator – Apna Hisab Plus',
    description:
      'Compare live mid-market exchange rates across 12 global currencies directly in your browser without creating an account.',
  },
  diesel: {
    route: 'diesel',
    slug: '/diesel-calculator/',
    title: 'Diesel Price Tracker (HSD) & Calculator – Apna Hisab Plus',
    description:
      'Track Pakistan High Speed Diesel (HSD) reference prices cross-checked across third-party OGRA mirrors with official PDF notification links and cost calculator.',
  },
  business: {
    route: 'business',
    slug: '/business-hisab/',
    title: 'Business Hisab, Profit & Loan Ledger – Apna Hisab Plus',
    description:
      'Track daily shop earnings, expenses, net profit, Cash in Hand, loans given/taken, and partial repayments locally with JSON backup.',
  },
  home_hisab: {
    route: 'home_hisab',
    slug: '/personal-hisab/',
    title: 'Personal & Household Hisab Ledger – Apna Hisab Plus',
    description:
      'Record household income and daily expenses, track remaining budget percentages, and keep personal accounts strictly private on your device.',
  },
  hajj_zakat: {
    route: 'hajj_zakat',
    slug: '/zakat-calculator/',
    title: 'Zakat, Fitrana, Qurbani & Hajj Tools – Apna Hisab Plus',
    description:
      'Calculate Zakat (2.5% above Nisab), Fitrana, Qurbani 7-share estimates, Sadqa, and Hajj/Umrah budgets privately in your browser.',
  },
  hajj: {
    route: 'hajj',
    slug: '/zakat-calculator/',
    title: 'Hajj & Umrah Savings Planner – Apna Hisab Plus',
    description:
      'Plan Hajj and Umrah savings targets with progress tracking and isolated local records in your preferred currency.',
  },
  education: {
    route: 'education',
    slug: '/education-fund/',
    title: 'Education Savings & Budget Planner – Apna Hisab Plus',
    description:
      'Set tuition savings targets, track deposits and withdrawals, and monitor education fund progress privately on your device.',
  },
  map: {
    route: 'map',
    slug: '/savings-goals/',
    title: 'Savings Goals & Total Saved Map – Apna Hisab Plus',
    description:
      'Track six primary savings goals alongside positive business profit with isolated currency balances and progress bars.',
  },
  my_maps: {
    route: 'my_maps',
    slug: '/my-maps/',
    title: 'My Maps Saving Grid Planner – Apna Hisab Plus',
    description:
      'Create custom multi-day saving challenge grids with mixed deposit amounts that sum exactly to your target goal.',
  },
  profile: {
    route: 'profile',
    slug: '/',
    title: 'Profile, Settings & Privacy Policy – Apna Hisab Plus',
    description:
      'Choose language (10 languages including Urdu and Arabic RTL), currency, gold unit, local JSON backup/restore, and WhatsApp rate sharing.',
  },
};

const QUERY_TO_ROUTE: Record<string, RouteId> = {
  home: 'home',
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
  my_maps: 'my_maps',
  savings: 'savings',
  insights: 'insights',
  history: 'history',
  profile: 'profile',
};

/**
 * Resolve an initial RouteId when a user clicks an internal link from a static SEO guide page
 * (e.g. `/?tool=gold`). Returns null when no valid query parameter is present.
 */
export function resolveInitialRouteFromUrl(): RouteId | null {
  if (typeof window === 'undefined') return null;
  try {
    const tool = new URLSearchParams(window.location.search).get('tool');
    if (tool && tool in QUERY_TO_ROUTE) {
      return QUERY_TO_ROUTE[tool];
    }
  } catch {
    return null;
  }
  return null;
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
 * Synchronize document title, meta description, OpenGraph/Twitter tags, and dynamic
 * canonical URL without inventing a production domain.
 */
export function applyRouteSeoMetadata(route: RouteId): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const meta = ROUTE_SEO_META[route] ?? ROUTE_SEO_META.home!;
  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);

  const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
  upsertMeta('property', 'og:url', canonicalUrl);

  let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);
}
