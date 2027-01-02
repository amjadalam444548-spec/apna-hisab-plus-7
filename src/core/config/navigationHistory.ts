import type { RouteId } from '../types/types';

export interface AhpHistoryMeta {
  depth: number;
  route: RouteId;
  goalId?: string;
}

export interface AppHistoryState {
  __ahp?: AhpHistoryMeta;
  rashanTab?: string;
  rashanCategory?: string;
}

/**
 * Logical parent route for every Apna Hisab Plus route.
 * Used as a safe fallback ONLY when the user lands directly on a nested URL
 * (browser history depth === 0) so clicking Back moves up cleanly without
 * leaving the website or causing navigation loops.
 */
const ROUTE_PARENT_FALLBACK: Record<RouteId, RouteId> = {
  home: 'home',
  rates_folder: 'home',
  daily_rashan: 'rates_folder',
  gold: 'rates_folder',
  petrol: 'rates_folder',
  dollar: 'rates_folder',
  currency_exchange: 'rates_folder',
  diesel: 'rates_folder',
  hajj_umrah_folder: 'home',
  hajj_zakat: 'hajj_umrah_folder',
  hajj: 'hajj_umrah_folder',
  saving_folder: 'home',
  education: 'saving_folder',
  savings: 'saving_folder',
  home_hisab: 'home',
  business: 'home',
  business_earning: 'business',
  business_expense: 'business',
  business_profit: 'business',
  business_loan_given: 'business',
  business_loan_taken: 'business',
  business_cash: 'business',
  map: 'home',
  my_maps: 'home',
  goal_detail: 'map',
  insights: 'home',
  insights_weekly: 'insights',
  insights_top_category: 'insights',
  insights_most_used_tool: 'insights',
  insights_budget_health: 'insights',
  insights_savings_progress: 'insights',
  insights_income_expense: 'insights',
  insights_category_breakdown: 'insights',
  history: 'home',
  profile: 'home',
  profile_account: 'profile',
  profile_backup: 'profile',
  profile_create_account: 'profile_backup',
  profile_sign_in: 'profile_backup',
  profile_cloud_backup: 'profile_backup',
  profile_app_info: 'profile',
  profile_rate_app: 'profile_app_info',
  profile_privacy: 'profile_app_info',
  profile_about: 'profile_app_info',
  profile_contact: 'profile_app_info',
  profile_share_rates: 'profile_app_info',
  profile_whatsapp: 'profile_app_info',
  profile_intro: 'profile_app_info',
};

export function getParentRouteFallback(route: RouteId): RouteId {
  return ROUTE_PARENT_FALLBACK[route] ?? 'home';
}

export function readAhpDepthFromState(state: unknown, fallbackDepth: number): number {
  if (
    state &&
    typeof state === 'object' &&
    '__ahp' in state &&
    state.__ahp &&
    typeof state.__ahp === 'object' &&
    'depth' in state.__ahp &&
    typeof (state.__ahp as AhpHistoryMeta).depth === 'number'
  ) {
    return (state.__ahp as AhpHistoryMeta).depth;
  }
  return fallbackDepth;
}
